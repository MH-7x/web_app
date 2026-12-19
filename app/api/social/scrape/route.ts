import { NextResponse } from "next/server"

import { BadRequestError } from "@/lib/content-types"
import { scrapeWebsite } from "@/lib/scrapers/website-scraper"
import { handleError, readJson, requireSession } from "@/lib/social-api"

export const maxDuration = 60

/**
 * Scrape a client's website via sitemap.xml and extract pages (metaTitle, h1, h2, h3) and cleaned keywords.
 * Body: { url: string }
 */
export async function POST(request: Request) {
  const denied = await requireSession()
  if (denied) return denied

  try {
    const body = await readJson(request)
    const url = typeof body.url === "string" ? body.url.trim() : ""
    if (!url) throw new BadRequestError("Enter a website URL to scrape.")

    const result = await scrapeWebsite(url)
    return NextResponse.json(result)
  } catch (error) {
    return handleError(error, "social/scrape")
  }
}
