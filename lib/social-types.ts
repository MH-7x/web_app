import { addDays, weekday } from "@/lib/gbp-posts-types"

/** Types, constants, and client-safe helpers for Social Calendar v2. */

export const SOCIAL_LANGUAGES = ["en", "ar"] as const
export type SocialLanguage = (typeof SOCIAL_LANGUAGES)[number]
export const isSocialLanguage = (v: unknown): v is SocialLanguage => (SOCIAL_LANGUAGES as readonly unknown[]).includes(v)
export const languageLabel = (l: string) => (l === "ar" ? "Arabic" : "English")

export const POST_STATUSES = ["draft", "approved", "exported"] as const
export type SocialPostStatus = (typeof POST_STATUSES)[number]
export const isPostStatus = (v: unknown): v is SocialPostStatus => (POST_STATUSES as readonly unknown[]).includes(v)

export const CALENDAR_STATUSES = ["draft", "reviewing", "approved", "exported"] as const
export type SocialCalendarStatus = (typeof CALENDAR_STATUSES)[number]
export const isCalendarStatus = (v: unknown): v is SocialCalendarStatus => (CALENDAR_STATUSES as readonly unknown[]).includes(v)

export const MIN_MONTHS = 1
export const MAX_MONTHS = 12
export const MIN_POSTS_PER_WEEK = 1
export const MAX_POSTS_PER_WEEK = 14
export const MAX_KEYWORDS = 100
export const MAX_POSTS = 250

export const DEFAULT_POSTING_DAYS = [0, 2, 4] // Sunday, Tuesday, Thursday
export const DEFAULT_POSTING_TIMES = ["10:00", "13:00", "18:00"]

export const WEEKDAYS = [
  { index: 0, short: "Sun", long: "Sunday" },
  { index: 1, short: "Mon", long: "Monday" },
  { index: 2, short: "Tue", long: "Tuesday" },
  { index: 3, short: "Wed", long: "Wednesday" },
  { index: 4, short: "Thu", long: "Thursday" },
  { index: 5, short: "Fri", long: "Friday" },
  { index: 6, short: "Sat", long: "Saturday" },
] as const

export const PLATFORM_LABEL: Record<string, string> = {
  both: "Facebook + Instagram",
  facebook: "Facebook",
  instagram: "Instagram",
}

/* ------------------------------------------------------------------- DTOs */

export type ScrapedPageSummary = {
  url: string
  metaTitle: string
  h1?: string[]
  h2?: string[]
  h3?: string[]
}

export type SocialPostDTO = {
  id: string
  calendarId: string
  clientId: string
  postNumber: number
  /** Dubai calendar day, YYYY-MM-DD */
  date: string
  postDate: string
  postTime: string
  platform: string
  language: SocialLanguage
  headline: string
  overview: string
  whyChooseUs: string[]
  contactInfo: string
  hashtags: string
  fullCaption: string
  primaryKeyword: string
  pageUrl: string | null
  bannerPrompt: string
  imageName: string
  status: SocialPostStatus
  isEdited: boolean
  updatedAt: string
}

export type CalendarCounts = {
  total: number
  draft: number
  approved: number
  exported: number
}

export type SocialCalendarDTO = {
  id: string
  clientId: string
  clientName: string
  language: SocialLanguage
  months: number
  postsPerWeek: number
  startDate: string
  endDate: string
  keywords: string[]
  websiteUrl: string | null
  postingDays: number[]
  status: SocialCalendarStatus
  createdAt: string
  counts: CalendarCounts
}

export type ScheduledSlot = {
  postNumber: number
  postDate: string
  postTime: string
  primaryKeyword: string
  pageUrl: string | null
}

export type GeneratedSocialPostV2 = {
  postNumber: number
  postDate: string
  postTime: string
  primaryKeyword: string
  pageUrl: string | null
  headline: string
  overview: string
  whyChooseUs: string[]
  contactInfo: string
  hashtags: string
  fullCaption: string
  bannerPrompt: string
  imageName: string
}

/* ---------------------------------------------------------------- helpers */

/** Last day of a calendar that runs `months` calendar months from `start`. */
export function calendarEnd(start: string, months: number): string {
  const [y, m, d] = start.split("-").map(Number)
  const end = new Date(Date.UTC(y, m - 1 + months, d))
  if (end.getUTCDate() !== d) end.setUTCDate(0)
  return addDays(end.toISOString().slice(0, 10), -1)
}

/** Next Sunday on or after `from` (YYYY-MM-DD). */
export function nextSunday(from: string): string {
  const wd = weekday(from)
  const delta = wd === 0 ? 7 : 7 - wd
  return addDays(from, delta)
}

/** Pre-selected weekday indices for a given posts-per-week count (UAE Sun–Thu workweek aware). */
export function defaultPostingDaysFor(postsPerWeek: number): number[] {
  if (postsPerWeek <= 1) return [0]
  if (postsPerWeek === 2) return [0, 3]
  if (postsPerWeek === 3) return [0, 2, 4]
  if (postsPerWeek === 4) return [0, 1, 3, 4]
  if (postsPerWeek === 5) return [0, 1, 2, 3, 4]
  if (postsPerWeek === 6) return [0, 1, 2, 3, 4, 6]
  return [0, 1, 2, 3, 4, 5, 6]
}

/**
 * Compute every scheduled date + time between `startDate` and `months` later.
 * If `postsPerWeek` exceeds the number of selected `postingDays`, extra posts are distributed
 * across those selected days using rotating times (10:00, 13:00, 18:00).
 */
export function computeScheduleDates(
  startDate: string,
  months: number,
  postingDays: number[],
  postsPerWeek: number,
  postingTimes: string[] = DEFAULT_POSTING_TIMES
): { postNumber: number; postDate: string; postTime: string }[] {
  if (!startDate || !postingDays.length || months < 1) return []
  const uniqueDays = [...new Set(postingDays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort((a, b) => a - b)
  if (!uniqueDays.length) return []

  const times = postingTimes.length ? postingTimes : DEFAULT_POSTING_TIMES
  const end = calendarEnd(startDate, months)
  const daySet = new Set(uniqueDays)

  const matchingDays: string[] = []
  for (let day = startDate; day <= end; day = addDays(day, 1)) {
    if (daySet.has(weekday(day))) matchingDays.push(day)
  }
  if (!matchingDays.length) return []

  // When postsPerWeek > uniqueDays.length (e.g. custom 10/week across 5 days), assign multiple slots per selected day.
  const perDayBase = Math.max(1, Math.floor(postsPerWeek / uniqueDays.length))
  const perDayExtra = postsPerWeek > uniqueDays.length ? postsPerWeek % uniqueDays.length : 0

  const slots: { postNumber: number; postDate: string; postTime: string }[] = []
  let n = 0
  for (let i = 0; i < matchingDays.length; i++) {
    const day = matchingDays[i]
    const countToday = perDayBase + (i % uniqueDays.length < perDayExtra ? 1 : 0)
    for (let k = 0; k < countToday; k++) {
      n++
      slots.push({
        postNumber: n,
        postDate: day,
        postTime: times[(n - 1) % times.length],
      })
    }
  }
  return slots
}

/** Count posts that will be generated for the given schedule configuration. */
export function countScheduledPosts(startDate: string, months: number, postingDays: number[], postsPerWeek: number): number {
  return computeScheduleDates(startDate, months, postingDays, postsPerWeek).length
}

/** Clean slug for imageName: "{postNumber}_{keyword-slug}.png". */
export function slugifyKeyword(keyword: string): string {
  const ascii = keyword
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
  return ascii || "post"
}

export function makeImageName(postNumber: number, primaryKeyword: string): string {
  return `${postNumber}_${slugifyKeyword(primaryKeyword)}.png`
}

/** Clean a hashtag string: one # each, no punctuation or spaces inside a tag, no duplicates. */
export function cleanHashtags(raw: string): string[] {
  const seen = new Set<string>()
  const tags: string[] = []
  for (const part of raw.split(/[\s,]+/)) {
    const body = part.replace(/^#+/, "").replace(/[^\p{L}\p{N}_]/gu, "")
    if (!body || seen.has(body.toLowerCase())) continue
    seen.add(body.toLowerCase())
    tags.push(`#${body}`)
  }
  return tags
}

export const splitHashtags = (hashtags: string) => hashtags.split(/\s+/).filter(Boolean)

/** Assemble the exact v2 fullCaption structure from its constituent parts. */
export function assembleFullCaption(parts: {
  headline: string
  overview: string
  whyChooseUs: string[]
  contactInfo: string
  hashtags: string
  primaryKeyword: string
  language: SocialLanguage
}): string {
  const bullets = parts.whyChooseUs
    .map((b) => b.trim())
    .filter(Boolean)
    .map((b) => (b.startsWith("✅") ? b : `✅ ${b.replace(/^[-•*]\s*/, "")}`))

  const whyHeader =
    parts.language === "ar"
      ? `لماذا تختارنا لـ ${parts.primaryKeyword}:`
      : `Why Choose Us for ${parts.primaryKeyword}:`

  const sections: string[] = []
  if (parts.headline.trim()) sections.push(parts.headline.trim())
  if (parts.overview.trim()) sections.push(parts.overview.trim())
  if (bullets.length) sections.push(`${whyHeader}\n${bullets.join("\n")}`)
  if (parts.contactInfo.trim()) sections.push(parts.contactInfo.trim())
  if (parts.hashtags.trim()) sections.push(parts.hashtags.trim())

  return sections.join("\n\n")
}

/** "Dec 5, 2027" */
export const formatShortDate = (key: string) =>
  new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${key}T00:00:00Z`))

/** "10:00" -> "10:00 AM" */
export function timeLabel(time: string): string {
  const [h, m] = time.split(":").map(Number)
  if (!Number.isFinite(h) || !Number.isFinite(m)) return time
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`
}
