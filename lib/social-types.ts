import { addDays, weekStart, weekday } from "@/lib/gbp-posts-types"

/** Types and constants for the Social Calendar. No server imports, so the UI can use them too. */

export const SOCIAL_LANGUAGES = ["en", "ar"] as const
export type SocialLanguage = (typeof SOCIAL_LANGUAGES)[number]
export const isSocialLanguage = (v: unknown): v is SocialLanguage => (SOCIAL_LANGUAGES as readonly unknown[]).includes(v)
export const languageLabel = (l: string) => (l === "ar" ? "Arabic" : "English")

export const POST_STATUSES = ["draft", "approved", "humanized", "exported"] as const
export type SocialPostStatus = (typeof POST_STATUSES)[number]
export const CALENDAR_STATUSES = ["draft", "reviewing", "approved", "exported"] as const
export type SocialCalendarStatus = (typeof CALENDAR_STATUSES)[number]

/** Posts in these states go into the CSV. */
export const EXPORTABLE = ["approved", "humanized", "exported"] as const
export const isExportable = (status: string) => (EXPORTABLE as readonly string[]).includes(status)

export const MAX_PILLAR_NAME = 60
export const MAX_PILLAR_DESCRIPTION = 300
export const MIN_PILLARS = 2
export const MAX_PILLARS = 5
export const MIN_MONTHS = 1
export const MAX_MONTHS = 6
export const MAX_KEYWORDS = 30
export const MAX_POSTING_TIMES = 5
/** A hard stop on how many posts one calendar may hold (6 months x 7 days a week would be ~180). */
export const MAX_POSTS = 200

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

export const PLATFORM_LABEL: Record<string, string> = { both: "Facebook + Instagram", facebook: "Facebook", instagram: "Instagram" }

/** Colours handed to new pillars in turn; picked to stay readable on both the light and the dark theme. */
export const PILLAR_COLORS = ["#0f766e", "#d97706", "#2563eb", "#9333ea", "#dc2626", "#0891b2", "#65a30d"]
export const NO_PILLAR_COLOR = "#78716c"
export const isHexColor = (v: unknown): v is string => typeof v === "string" && /^#[0-9a-fA-F]{6}$/.test(v)

/** One-click starting points for a client with no pillars yet. */
export const STARTER_PILLARS: { name: string; description: string }[] = [
  { name: "Tips & Education", description: "Practical advice that helps the audience and shows expertise." },
  { name: "Service Highlight", description: "Spotlights one service: what is included and who it suits." },
  { name: "Social Proof", description: "Reassurance from how the team works, results and customer experience." },
  { name: "Behind the Scenes", description: "The crew, the fleet and the day-to-day work." },
  { name: "Seasonal & Offers", description: "Timely posts tied to UAE seasons, holidays and moving peaks." },
]

/* ------------------------------------------------------------------ times */

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/
export const isTime = (v: unknown): v is string => typeof v === "string" && TIME.test(v)

/* ------------------------------------------------------------------- DTOs */

export type PillarDTO = {
  id: string
  clientId: string
  name: string
  description: string
  color: string
  /** posts that use this pillar, across every calendar of the client */
  postCount: number
}

export type SocialPostDTO = {
  id: string
  calendarId: string
  clientId: string
  pillarId: string | null
  pillarName: string
  pillarColor: string
  weekNumber: number
  /** Dubai calendar day, YYYY-MM-DD */
  date: string
  time: string
  platform: string
  language: SocialLanguage
  caption: string
  hashtags: string
  headline: string
  imagePrompt: string
  primaryKeyword: string
  locationKeywords: string[]
  status: SocialPostStatus
  humanizedCaption: string | null
  isEdited: boolean
  updatedAt: string
}

export type CalendarCounts = { total: number; draft: number; approved: number; humanized: number; exported: number }

export type SocialCalendarDTO = {
  id: string
  clientId: string
  language: SocialLanguage
  months: number
  startDate: string
  endDate: string
  keywords: string[]
  pillars: string[]
  postingDays: number[]
  status: SocialCalendarStatus
  createdAt: string
  counts: CalendarCounts
}

export type SocialJobSnapshot = {
  id: string
  calendarId: string
  clientId: string
  status: "queued" | "running" | "completed" | "failed"
  total: number
  written: number
  message: string
  error: string | null
  firstDate: string | null
}

/** What the generator hands back for one post, before it is saved. */
export type GeneratedSocialPost = {
  weekNumber: number
  postDate: string
  postTime: string
  pillar: string
  primaryKeyword: string
  caption: string
  hashtags: string
  headline: string
  imagePrompt: string
  locationKeywords: string[]
}

/* ---------------------------------------------------------------- helpers */

/** Number of exportable posts, for the "Export 24 approved posts" label. */
export const exportableCount = (posts: { status: string }[]) => posts.filter((p) => isExportable(p.status)).length

/** The week a day falls in, counted from the week (Sunday-first) that holds the calendar's first day. 1-based. */
export function weekNumberFor(day: string, calendarStart: string) {
  const diff = Math.round((Date.parse(`${weekStart(day)}T00:00:00Z`) - Date.parse(`${weekStart(calendarStart)}T00:00:00Z`)) / (7 * 24 * 60 * 60 * 1000))
  return diff + 1
}

/** Last day of a calendar that runs `months` calendar months from `start`. */
export function calendarEnd(start: string, months: number) {
  const [y, m, d] = start.split("-").map(Number)
  const end = new Date(Date.UTC(y, m - 1 + months, d))
  // a start on the 31st can spill into the following month (Jan 31 + 1 month = Mar 3); stay inside the month asked for
  if (end.getUTCDate() !== d) end.setUTCDate(0)
  return addDays(end.toISOString().slice(0, 10), -1)
}

/** How many posts a calendar will have: every chosen weekday from `start` to `months` calendar months later. */
export function countPostingDays(start: string, months: number, postingDays: number[]) {
  if (!start || !postingDays.length) return 0
  const days = new Set(postingDays)
  const end = calendarEnd(start, months)
  let count = 0
  for (let day = start; day <= end; day = addDays(day, 1)) if (days.has(weekday(day))) count++
  return count
}

/** "Dec 5" */
export const shortDay = (key: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${key}T00:00:00Z`)).replace(/^(\d+) (\w+)$/, "$2 $1")

/** "10:00" -> "10:00 AM" */
export function timeLabel(time: string) {
  const [h, m] = time.split(":").map(Number)
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`
}

/** Clean a hashtag string: one # each, no punctuation or spaces inside a tag, no duplicates. Does not force a count. */
export function cleanHashtags(raw: string) {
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

export const splitHashtags =(hashtags: string) => hashtags.split(/\s+/).filter(Boolean)

/** The caption that is exported and shown first: the humanized version when there is one. */
export const finalCaption = (p: { caption: string; humanizedCaption: string | null }) => p.humanizedCaption?.trim() || p.caption
