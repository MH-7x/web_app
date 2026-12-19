import { NextResponse } from "next/server"

import { logActivity } from "@/lib/client-activity"
import { getClient } from "@/lib/clients"
import { BadRequestError } from "@/lib/content-types"
import { db } from "@/lib/db"
import { dateKey, isDateKey, toStoredDate } from "@/lib/gbp-posts-types"
import { GeminiError } from "@/lib/gemini"
import { generateSocialCalendarV2, type GenerationProgress } from "@/lib/generators/social-posts"
import { toPostDTO } from "@/lib/social"
import { fail, handleError, readJson, requireSession } from "@/lib/social-api"
import {
  DEFAULT_POSTING_DAYS,
  MAX_KEYWORDS,
  MAX_MONTHS,
  MAX_POSTS,
  MAX_POSTS_PER_WEEK,
  MIN_MONTHS,
  MIN_POSTS_PER_WEEK,
  countScheduledPosts,
  defaultPostingDaysFor,
  isSocialLanguage,
  nextSunday,
  type ScrapedPageSummary,
  type SocialLanguage,
} from "@/lib/social-types"

export const maxDuration = 300

function cleanKeywords(v: unknown): string[] {
  if (!Array.isArray(v)) return []
  const seen = new Set<string>()
  return v
    .filter((k): k is string => typeof k === "string")
    .map((k) => k.trim().slice(0, 100))
    .filter((k) => k && !seen.has(k.toLowerCase()) && seen.add(k.toLowerCase()))
    .slice(0, MAX_KEYWORDS)
}

function cleanPages(v: unknown): ScrapedPageSummary[] {
  if (!Array.isArray(v)) return []
  const out: ScrapedPageSummary[] = []
  for (const item of v.slice(0, 100)) {
    if (!item || typeof item !== "object") continue
    const obj = item as Record<string, unknown>
    const url = typeof obj.url === "string" ? obj.url.trim() : ""
    const metaTitle = typeof obj.metaTitle === "string" ? obj.metaTitle.trim() : ""
    if (!url) continue
    out.push({
      url,
      metaTitle,
      h1: Array.isArray(obj.h1) ? obj.h1.filter((x): x is string => typeof x === "string") : undefined,
      h2: Array.isArray(obj.h2) ? obj.h2.filter((x): x is string => typeof x === "string") : undefined,
      h3: Array.isArray(obj.h3) ? obj.h3.filter((x): x is string => typeof x === "string") : undefined,
    })
  }
  return out
}

/**
 * Generate a complete Social Calendar v2 using Gemini + inline Humanizer,
 * then save SocialCalendar and all SocialPost records to the database.
 *
 * Supports:
 * - Standard JSON response: `{ calendarId, totalPosts, posts }`
 * - NDJSON progress stream when `Accept: application/x-ndjson` or `body.stream === true`
 */
export async function POST(request: Request) {
  const denied = await requireSession()
  if (denied) return denied

  try {
    const b = await readJson(request)
    const clientId = typeof b.clientId === "string" ? b.clientId.trim() : ""
    if (!clientId) throw new BadRequestError("Choose a client first.")

    const keywords = cleanKeywords(b.keywords)
    if (!keywords.length) throw new BadRequestError("Add at least one keyword to target.")

    const language: SocialLanguage = isSocialLanguage(b.language) ? b.language : "en"
    const months = Number(b.months ?? 1)
    if (!Number.isInteger(months) || months < MIN_MONTHS || months > MAX_MONTHS) {
      throw new BadRequestError(`Duration must be between ${MIN_MONTHS} and ${MAX_MONTHS} months.`)
    }

    const postsPerWeek = Number(b.postsPerWeek ?? 3)
    if (!Number.isInteger(postsPerWeek) || postsPerWeek < MIN_POSTS_PER_WEEK || postsPerWeek > MAX_POSTS_PER_WEEK) {
      throw new BadRequestError(`Posts per week must be between ${MIN_POSTS_PER_WEEK} and ${MAX_POSTS_PER_WEEK}.`)
    }

    const rawDays = Array.isArray(b.postingDays)
      ? [...new Set(b.postingDays.map(Number).filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort((a, b) => a - b)
      : defaultPostingDaysFor(postsPerWeek)
    const postingDays = rawDays.length ? rawDays : DEFAULT_POSTING_DAYS

    const today = dateKey(new Date())
    const startDate = typeof b.startDate === "string" && b.startDate.trim() ? b.startDate.trim() : nextSunday(today)
    if (!isDateKey(startDate)) throw new BadRequestError("Choose a valid start date (YYYY-MM-DD).")

    const totalPlanned = countScheduledPosts(startDate, months, postingDays, postsPerWeek)
    if (!totalPlanned) throw new BadRequestError("No posts fall in that period. Adjust your start date or posting days.")
    if (totalPlanned > MAX_POSTS) {
      throw new BadRequestError(`That schedule creates ${totalPlanned} posts. Keep a single calendar at ${MAX_POSTS} posts or fewer.`)
    }

    const client = await getClient(clientId)
    if (!client) return fail("That client no longer exists.", 404)

    const websiteUrl = typeof b.websiteUrl === "string" && b.websiteUrl.trim() ? b.websiteUrl.trim() : client.website ?? null
    const pages = cleanPages(b.pages)
    const wantsStream = b.stream === true || (request.headers.get("accept") ?? "").includes("application/x-ndjson")

    const runAndPersist = async (onProgress?: (p: GenerationProgress) => void) => {
      const generated = await generateSocialCalendarV2(
        {
          client,
          keywords,
          websiteUrl,
          pages,
          months,
          postsPerWeek,
          startDate,
          postingDays,
          language,
        },
        onProgress
      )

      const firstDate = generated[0].postDate
      const lastDate = generated[generated.length - 1].postDate

      const created = await db.$transaction(
        async (tx) => {
          const cal = await tx.socialCalendar.create({
            data: {
              clientId: client.id,
              language,
              months,
              postsPerWeek,
              startDate: toStoredDate(firstDate),
              endDate: toStoredDate(lastDate),
              keywords: JSON.stringify(keywords),
              websiteUrl,
              postingDays: JSON.stringify(postingDays),
              status: "draft",
            },
          })

          const rows = await tx.socialPost.createManyAndReturn({
            data: generated.map((p) => ({
              calendarId: cal.id,
              clientId: client.id,
              postNumber: p.postNumber,
              postDate: toStoredDate(p.postDate),
              postTime: p.postTime,
              platform: "both",
              language,
              headline: p.headline,
              overview: p.overview,
              whyChooseUs: JSON.stringify(p.whyChooseUs),
              contactInfo: p.contactInfo,
              hashtags: p.hashtags,
              fullCaption: p.fullCaption,
              primaryKeyword: p.primaryKeyword,
              pageUrl: p.pageUrl,
              bannerPrompt: p.bannerPrompt,
              imageName: p.imageName,
              status: "draft",
              isEdited: false,
            })),
          })

          rows.sort((a, b) => a.postDate.getTime() - b.postDate.getTime() || a.postNumber - b.postNumber)
          const savedPosts = rows.map(toPostDTO)

          return { calendarId: cal.id, totalPosts: savedPosts.length, posts: savedPosts }
        },
        { maxWait: 10_000, timeout: 30_000 }
      )

      await logActivity(client.id, {
        type: "social",
        subtype: "generated",
        description: `Generated ${months}-month social calendar (${created.totalPosts} posts, ${language.toUpperCase()})`,
        linkTo: `/social/${created.calendarId}`,
        metadata: { calendarId: created.calendarId, posts: created.totalPosts, months, postsPerWeek, language },
      })

      return created
    }

    if (!wantsStream) {
      const result = await runAndPersist()
      return NextResponse.json(result)
    }

    const encoder = new TextEncoder()
    const stream = new ReadableStream({
      async start(controller) {
        const send = (payload: Record<string, unknown>) => {
          controller.enqueue(encoder.encode(JSON.stringify(payload) + "\n"))
        }
        try {
          send({ type: "progress", phase: "generating", done: 0, total: totalPlanned, message: `Starting generation of ${totalPlanned} posts...` })
          const result = await runAndPersist((progress) => {
            send({ type: "progress", ...progress })
          })
          send({ type: "done", ...result })
        } catch (error) {
          console.error("[social/generate stream]", error)
          const msg =
            error instanceof GeminiError || error instanceof BadRequestError
              ? error.message
              : "Something went wrong while generating the calendar."
          send({ type: "error", error: msg })
        } finally {
          controller.close()
        }
      },
    })

    return new Response(stream, {
      headers: {
        "Content-Type": "application/x-ndjson; charset=utf-8",
        "Cache-Control": "no-store",
      },
    })
  } catch (error) {
    return handleError(error, "social/generate")
  }
}
