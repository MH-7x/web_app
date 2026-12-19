import { NextResponse } from "next/server"

import { getClient } from "@/lib/clients"
import { BadRequestError } from "@/lib/content-types"
import { db } from "@/lib/db"
import { addDays, dateKey, isDateKey, toStoredDate } from "@/lib/gbp-posts-types"
import { planSocialSlots } from "@/lib/generators/social-posts"
import { isLive, liveDisabled } from "@/lib/live"
import { ensurePillars } from "@/lib/social"
import { fail, handleError, readJson, requireSession } from "@/lib/social-api"
import { getActiveSocialJob, startSocialJob } from "@/lib/social-jobs"
import {
  DEFAULT_POSTING_DAYS,
  DEFAULT_POSTING_TIMES,
  MAX_KEYWORDS,
  MAX_MONTHS,
  MAX_PILLARS,
  MAX_PILLAR_NAME,
  MAX_POSTING_TIMES,
  MAX_POSTS,
  MIN_MONTHS,
  MIN_PILLARS,
  calendarEnd,
  countPostingDays,
  isSocialLanguage,
  isTime,
} from "@/lib/social-types"

/** Trimmed, non-empty strings with repeats removed (ignoring case, first spelling wins), capped at `limit`. */
function strings(v: unknown, max: number, limit: number) {
  if (!Array.isArray(v)) return []
  const seen = new Set<string>()
  return v
    .filter((k): k is string => typeof k === "string")
    .map((k) => k.trim().slice(0, max))
    .filter((k) => k && !seen.has(k.toLowerCase()) && seen.add(k.toLowerCase()))
    .slice(0, limit)
}

/**
 * Start writing a calendar. Body: {clientId, keywords[], pillars[] (names), language, months (1-6), postingDays[] (0 = Sunday),
 * postingTimes[] ("HH:MM"), startDate? (YYYY-MM-DD, default tomorrow)}. The calendar row is created at once and the posts
 * are written in the background; poll /api/social/jobs/[jobId]. Posts are saved as drafts as they arrive.
 */
export async function POST(request: Request) {
  const denied = await requireSession()
  if (denied) return denied
  // writing a calendar runs for minutes, so like GBP post writing it is done from the app on your computer
  if (isLive()) return liveDisabled("Writing a social calendar")
  try {
    const b = await readJson(request)
    if (typeof b.clientId !== "string" || !b.clientId) throw new BadRequestError("Choose a client first.")

    const keywords = strings(b.keywords, 80, MAX_KEYWORDS)
    if (!keywords.length) throw new BadRequestError("Add at least one keyword to target.")

    const pillarNames = strings(b.pillars, MAX_PILLAR_NAME, 50)
    if (pillarNames.length < MIN_PILLARS || pillarNames.length > MAX_PILLARS) throw new BadRequestError(`Choose between ${MIN_PILLARS} and ${MAX_PILLARS} content pillars.`)

    if (!isSocialLanguage(b.language)) throw new BadRequestError("Choose English or Arabic.")
    const months = Number(b.months)
    if (!Number.isInteger(months) || months < MIN_MONTHS || months > MAX_MONTHS) throw new BadRequestError(`Choose between ${MIN_MONTHS} and ${MAX_MONTHS} months.`)

    const postingDays = b.postingDays === undefined ? DEFAULT_POSTING_DAYS : Array.isArray(b.postingDays) ? [...new Set(b.postingDays)].sort() : []
    if (!postingDays.length || postingDays.some((d) => !Number.isInteger(d) || d < 0 || d > 6)) throw new BadRequestError("Choose at least one posting day.")
    const times = b.postingTimes === undefined ? DEFAULT_POSTING_TIMES : Array.isArray(b.postingTimes) ? [...new Set(b.postingTimes)].sort() : []
    if (!times.length || times.length > MAX_POSTING_TIMES || times.some((t) => !isTime(t))) throw new BadRequestError(`Add between 1 and ${MAX_POSTING_TIMES} posting times, like 10:00.`)

    const today = dateKey(new Date())
    const startDate = b.startDate === undefined || b.startDate === "" ? addDays(today, 1) : b.startDate
    if (typeof startDate !== "string" || !isDateKey(startDate)) throw new BadRequestError("Choose a valid start date.")
    if (startDate < today) throw new BadRequestError("The start date can't be in the past.")

    const client = await getClient(b.clientId)
    if (!client) return fail("That client no longer exists.", 404)

    const active = getActiveSocialJob(client.id)
    if (active) return NextResponse.json({ error: "A calendar is already being written for this client. Wait for it to finish.", jobId: active.id, calendarId: active.calendarId }, { status: 409 })

    // validate the size before anything is written, so a rejected request leaves no pillars or calendar behind
    const count = countPostingDays(startDate, months, postingDays as number[])
    if (!count) throw new BadRequestError("No posts fall in that period. Pick other posting days or a different start date.")
    if (count > MAX_POSTS) throw new BadRequestError(`That would be ${count} posts. The limit is ${MAX_POSTS}: use fewer posting days or fewer months.`)

    const pillars = await ensurePillars(client.id, pillarNames)
    const planned = planSocialSlots({ startDate, months, postingDays: postingDays as number[], postingTimes: times as string[], pillars, keywords })

    const calendar = await db.socialCalendar.create({
      data: {
        clientId: client.id,
        language: b.language,
        months,
        startDate: toStoredDate(planned[0].date),
        endDate: toStoredDate(planned[planned.length - 1].date),
        keywords: JSON.stringify(keywords),
        pillars: JSON.stringify(pillars.map((p) => p.name)),
        postingDays: JSON.stringify(postingDays),
      },
    })

    const job = startSocialJob({
      client,
      calendarId: calendar.id,
      context: { language: b.language, keywords, pillars, startDate, endDate: calendarEnd(startDate, months), months, postingDays: postingDays as number[], postingTimes: times as string[] },
      slots: planned,
      pillarIds: new Map(pillars.map((p) => [p.name, p.id])),
    })
    return NextResponse.json({ calendarId: calendar.id, jobId: job.id, totalPosts: planned.length, job })
  } catch (error) {
    return handleError(error, "social/generate")
  }
}
