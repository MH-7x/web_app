import { assertPublicUrl, safeFetch } from "@/lib/audit/net"
import { parseRobots } from "@/lib/audit/robots"

export interface ScrapedPage {
  url: string
  metaTitle: string
  h1: string[]
  h2: string[]
  h3: string[]
}

export interface ScrapeResult {
  pages: ScrapedPage[]
  keywords: string[]
  error?: string
}

const USER_AGENT = "Mozilla/5.0 (compatible; UAEMarketingHub/2.0; +https://uaemarketinghub.local)"
const TOTAL_TIMEOUT_MS = 30_000
const PER_PAGE_TIMEOUT_MS = 5_000
const MAX_PAGES = 100
const MAX_CHILD_SITEMAPS = 10
const CONCURRENCY = 6

const NON_PAGE_EXT = /\.(?:jpe?g|png|gif|webp|svg|ico|pdf|xml|zip|rar|mp4|mp3|webm|woff2?|ttf|eot|css|js|json)(?:[?#]|$)/i

const GENERIC_HEADINGS = new Set([
  "home",
  "about",
  "about us",
  "who we are",
  "contact",
  "contact us",
  "get in touch",
  "reach us",
  "services",
  "our services",
  "all services",
  "products",
  "our products",
  "blog",
  "our blog",
  "latest posts",
  "recent posts",
  "latest news",
  "faq",
  "faqs",
  "frequently asked questions",
  "privacy policy",
  "terms and conditions",
  "terms of service",
  "terms of use",
  "cookie policy",
  "disclaimer",
  "sitemap",
  "quick links",
  "useful links",
  "follow us",
  "why choose us",
  "our team",
  "meet the team",
  "testimonials",
  "client testimonials",
  "customer reviews",
  "reviews",
  "gallery",
  "our gallery",
  "portfolio",
  "read more",
  "learn more",
  "book now",
  "call now",
  "request a quote",
  "get a quote",
  "free quote",
  "free quotation",
  "areas we cover",
  "areas we serve",
  "locations",
  "our locations",
  "how it works",
  "our process",
  "pricing",
  "our pricing",
  "careers",
  "work with us",
  "newsletter",
  "subscribe",
  "search",
  "menu",
  "navigation",
])

const ENTITY_MAP: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  rsquo: "'",
  lsquo: "'",
  rdquo: '"',
  ldquo: '"',
  hellip: "...",
  copy: "©",
  reg: "®",
  trade: "™",
}

function decodeHtml(raw: string): string {
  return raw
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (full, ent: string) => {
      if (ent.startsWith("#x") || ent.startsWith("#X")) {
        const code = Number.parseInt(ent.slice(2), 16)
        return Number.isFinite(code) ? String.fromCodePoint(code) : full
      }
      if (ent.startsWith("#")) {
        const code = Number.parseInt(ent.slice(1), 10)
        return Number.isFinite(code) ? String.fromCodePoint(code) : full
      }
      return ENTITY_MAP[ent.toLowerCase()] ?? full
    })
}

function cleanText(raw: string): string {
  return decodeHtml(raw.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim()
}

function extractTagTexts(html: string, tag: "title" | "h1" | "h2" | "h3"): string[] {
  const regex = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)<\\/${tag}>`, "gi")
  const items: string[] = []
  const seen = new Set<string>()
  for (const match of html.matchAll(regex)) {
    const text = cleanText(match[1])
    if (!text) continue
    const key = text.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    items.push(text)
  }
  return items
}

function extractLocs(xml: string): string[] {
  const urls: string[] = []
  for (const match of xml.matchAll(/<loc\b[^>]*>([\s\S]*?)<\/loc>/gi)) {
    const loc = decodeHtml(match[1]).trim()
    if (loc && /^https?:\/\//i.test(loc)) urls.push(loc)
  }
  return urls
}

function isSitemapIndex(xml: string): boolean {
  return /<sitemapindex\b/i.test(xml)
}

function normalizeUrlInput(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) throw new Error("Enter a website URL.")
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`
}

async function fetchText(url: string, timeoutMs: number): Promise<{ ok: boolean; status: number; contentType: string; text: string } | null> {
  try {
    const res = await safeFetch(url, {
      method: "GET",
      headers: {
        "user-agent": USER_AGENT,
        accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      },
      timeoutMs,
    })
    const contentType = res.headers.get("content-type") ?? ""
    if (!res.ok) {
      await res.body?.cancel().catch(() => {})
      return { ok: false, status: res.status, contentType, text: "" }
    }
    const text = await res.text()
    return { ok: true, status: res.status, contentType, text }
  } catch {
    return null
  }
}

async function collectSitemapUrls(origin: string, deadline: number): Promise<string[]> {
  const candidates: string[] = [`${origin}/sitemap.xml`, `${origin}/sitemap_index.xml`]

  // Check robots.txt for explicit Sitemap entries if primary sitemap fails
  const visitedSitemaps = new Set<string>()
  const pageUrls: string[] = []
  const seenPages = new Set<string>()

  const remaining = () => Math.max(500, deadline - Date.now())

  async function processSitemap(sitemapUrl: string, depth: number): Promise<boolean> {
    if (depth > 2 || visitedSitemaps.has(sitemapUrl) || Date.now() >= deadline || pageUrls.length >= MAX_PAGES) return false
    visitedSitemaps.add(sitemapUrl)

    const res = await fetchText(sitemapUrl, Math.min(PER_PAGE_TIMEOUT_MS, remaining()))
    if (!res?.ok || !res.text) return false

    const locs = extractLocs(res.text)
    if (!locs.length) return false

    if (isSitemapIndex(res.text)) {
      let foundAny = false
      for (const child of locs.slice(0, MAX_CHILD_SITEMAPS)) {
        if (Date.now() >= deadline || pageUrls.length >= MAX_PAGES) break
        const ok = await processSitemap(child, depth + 1)
        if (ok) foundAny = true
      }
      return foundAny
    }

    for (const loc of locs) {
      if (pageUrls.length >= MAX_PAGES) break
      if (NON_PAGE_EXT.test(loc)) continue
      const key = loc.replace(/\/+$/, "").toLowerCase()
      if (seenPages.has(key)) continue
      seenPages.add(key)
      pageUrls.push(loc)
    }
    return pageUrls.length > 0
  }

  for (const candidate of candidates) {
    if (await processSitemap(candidate, 0)) return pageUrls
  }

  // Fallback: inspect robots.txt for custom sitemap URLs
  if (Date.now() < deadline) {
    const robots = await fetchText(`${origin}/robots.txt`, Math.min(PER_PAGE_TIMEOUT_MS, remaining()))
    if (robots?.ok && robots.text) {
      const parsed = parseRobots(robots.text)
      for (const sm of parsed.sitemaps.slice(0, 5)) {
        if (await processSitemap(sm, 0)) return pageUrls
      }
    }
  }

  return pageUrls
}

/** Infer likely brand / domain words to strip from meta titles. */
function brandTokensFrom(hostname: string, pages: ScrapedPage[]): Set<string> {
  const tokens = new Set<string>()
  const host = hostname.replace(/^www\./i, "").split(".")[0] ?? ""
  if (host.length >= 3) tokens.add(host.toLowerCase())

  // Segments after a separator that appear on 3+ pages are almost always the site/brand name
  const suffixCounts = new Map<string, number>()
  for (const p of pages) {
    const parts = p.metaTitle.split(/\s*(?:\||—|–| - )\s*/).map((s) => s.trim()).filter(Boolean)
    if (parts.length >= 2) {
      const tail = parts[parts.length - 1].toLowerCase()
      suffixCounts.set(tail, (suffixCounts.get(tail) ?? 0) + 1)
    }
  }
  for (const [seg, count] of suffixCounts) {
    if (count >= 2) tokens.add(seg)
  }
  return tokens
}

function cleanKeyword(raw: string, brandTokens: Set<string>): string | null {
  let text = raw.replace(/\s+/g, " ").trim()
  // Strip leading/trailing punctuation or bullets
  text = text.replace(/^[\d.\-–—•*✅📞🌐:#|]+/, "").replace(/[|\-–—:;.,!?]+$/, "").trim()
  if (!text || text.length < 3 || text.length > 80) return null

  const lower = text.toLowerCase()
  if (GENERIC_HEADINGS.has(lower)) return null
  if (brandTokens.has(lower)) return null

  // Remove trailing brand name if attached after a separator
  for (const brand of brandTokens) {
    if (brand.length >= 3 && lower.endsWith(` ${brand}`)) {
      text = text.slice(0, text.length - brand.length).replace(/[\s\-–—|:]+$/, "").trim()
    }
  }

  if (!text || text.length < 3) return null
  const finalLower = text.toLowerCase()
  if (GENERIC_HEADINGS.has(finalLower) || brandTokens.has(finalLower)) return null
  // Skip pure numbers, phone numbers, URLs, or emails
  if (/^[\d\s+\-()]+$/.test(text) || /https?:\/\/|@/.test(text)) return null

  return text
}

function extractKeywords(hostname: string, pages: ScrapedPage[]): string[] {
  const brandTokens = brandTokensFrom(hostname, pages)
  const dedup = new Map<string, string>()

  const add = (candidate: string | null) => {
    if (!candidate) return
    const key = candidate.toLowerCase()
    if (!dedup.has(key)) dedup.set(key, candidate)
  }

  for (const page of pages) {
    // 1. Meta title: split on |, —, –, - separators, take first segment
    if (page.metaTitle) {
      const segments = page.metaTitle.split(/\s*(?:\||—|–| - )\s*/).map((s) => s.trim()).filter(Boolean)
      const primary = segments[0] ?? ""
      if (primary) {
        const words = primary.split(/\s+/).filter(Boolean)
        if (words.length >= 2 && words.length <= 10) {
          add(cleanKeyword(primary, brandTokens))
        }
      }
    }

    // 2. H1, H2, H3: keep service-focused 2-6 word headings
    for (const heading of [...page.h1, ...page.h2, ...page.h3]) {
      const words = heading.split(/\s+/).filter(Boolean)
      if (words.length < 2 || words.length > 6) continue
      // Skip question headings in H2/H3 (usually FAQ questions, not target keywords)
      if (heading.endsWith("?") || heading.endsWith("؟")) continue
      add(cleanKeyword(heading, brandTokens))
    }
  }

  return [...dedup.values()].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" }))
}

/**
 * Fetch a website's sitemap.xml, crawl up to 100 pages (5s per page, 30s total),
 * extract meta titles and H1/H2/H3 headings, and return cleaned, deduplicated keywords.
 */
export async function scrapeWebsite(rawUrl: string): Promise<ScrapeResult> {
  let targetUrl: URL
  try {
    targetUrl = await assertPublicUrl(normalizeUrlInput(rawUrl))
  } catch (error) {
    return {
      pages: [],
      keywords: [],
      error: error instanceof Error ? error.message : "Invalid website URL. Enter keywords manually instead.",
    }
  }

  const deadline = Date.now() + TOTAL_TIMEOUT_MS
  const origin = targetUrl.origin

  const urls = await collectSitemapUrls(origin, deadline)
  if (!urls.length) {
    return {
      pages: [],
      keywords: [],
      error: `No sitemap.xml found at ${origin}. You can enter keywords manually below.`,
    }
  }

  const pages: ScrapedPage[] = []
  let cursor = 0

  async function worker() {
    while (cursor < urls.length && Date.now() < deadline) {
      const pageUrl = urls[cursor++]
      const remaining = deadline - Date.now()
      if (remaining < 400) break

      const res = await fetchText(pageUrl, Math.min(PER_PAGE_TIMEOUT_MS, remaining))
      if (!res?.ok || !res.text) continue
      if (res.contentType && !/html|xml|text/i.test(res.contentType)) continue

      // Strip scripts, styles, and comments before parsing headings
      const stripped = res.text
        .replace(/<!--[\s\S]*?-->/g, "")
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "")
        .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "")

      const metaTitle = extractTagTexts(stripped, "title")[0] ?? ""
      const h1 = extractTagTexts(stripped, "h1")
      const h2 = extractTagTexts(stripped, "h2")
      const h3 = extractTagTexts(stripped, "h3")

      if (metaTitle || h1.length || h2.length || h3.length) {
        pages.push({ url: pageUrl, metaTitle, h1, h2, h3 })
      }
    }
  }

  await Promise.all(Array.from({ length: Math.min(CONCURRENCY, urls.length) }, () => worker()))

  if (!pages.length) {
    return {
      pages: [],
      keywords: [],
      error: "Found a sitemap, but none of its pages could be read in time. You can enter keywords manually.",
    }
  }

  const keywords = extractKeywords(targetUrl.hostname, pages)
  return { pages, keywords }
}
