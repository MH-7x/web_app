import { db } from "@/lib/db"
import type { Prisma } from "@/lib/generated/prisma/client"
import { dateKey } from "@/lib/gbp-posts-types"
import {
  NO_PILLAR_COLOR,
  PILLAR_COLORS,
  isSocialLanguage,
  type CalendarCounts,
  type PillarDTO,
  type SocialCalendarDTO,
  type SocialCalendarStatus,
  type SocialLanguage,
  type SocialPostDTO,
  type SocialPostStatus,
} from "@/lib/social-types"

/** Server-side reads and mappers for the Social Calendar. */

export const postInclude = { pillar: { select: { name: true, color: true } } } satisfies Prisma.SocialPostInclude
export type PostRow = Prisma.SocialPostGetPayload<{ include: typeof postInclude }>

/** A JSON-array column -> strings; anything malformed -> []. */
export function parseStrings(value: string | null | undefined): string[] {
  try {
    const parsed: unknown = JSON.parse(value ?? "[]")
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : []
  } catch {
    return []
  }
}

function parseNumbers(value: string): number[] {
  try {
    const parsed: unknown = JSON.parse(value)
    return Array.isArray(parsed) ? parsed.filter((v): v is number => typeof v === "number") : []
  } catch {
    return []
  }
}

const language = (v: string): SocialLanguage => (isSocialLanguage(v) ? v : "en")
const postStatus = (v: string): SocialPostStatus => (v === "approved" || v === "humanized" || v === "exported" ? v : "draft")
const calendarStatus = (v: string): SocialCalendarStatus => (v === "reviewing" || v === "approved" || v === "exported" ? v : "draft")

export function toPostDTO(row: PostRow): SocialPostDTO {
  return {
    id: row.id,
    calendarId: row.calendarId,
    clientId: row.clientId,
    pillarId: row.pillarId,
    pillarName: row.pillar?.name ?? "No pillar",
    pillarColor: row.pillar?.color || NO_PILLAR_COLOR,
    weekNumber: row.weekNumber,
    date: dateKey(row.postDate),
    time: row.postTime,
    platform: row.platform,
    language: language(row.language),
    caption: row.caption,
    hashtags: row.hashtags,
    headline: row.headline,
    imagePrompt: row.imagePrompt,
    primaryKeyword: row.primaryKeyword,
    locationKeywords: parseStrings(row.locationKeywords),
    status: postStatus(row.status),
    humanizedCaption: row.humanizedCaption,
    isEdited: row.isEdited,
    updatedAt: row.updatedAt.toISOString(),
  }
}

type CalendarRow = Prisma.SocialCalendarGetPayload<object>

const emptyCounts = (): CalendarCounts => ({ total: 0, draft: 0, approved: 0, humanized: 0, exported: 0 })

export function toCalendarDTO(row: CalendarRow, counts: CalendarCounts = emptyCounts()): SocialCalendarDTO {
  return {
    id: row.id,
    clientId: row.clientId,
    language: language(row.language),
    months: row.months,
    startDate: dateKey(row.startDate),
    endDate: dateKey(row.endDate),
    keywords: parseStrings(row.keywords),
    pillars: parseStrings(row.pillars),
    postingDays: parseNumbers(row.postingDays),
    status: calendarStatus(row.status),
    createdAt: row.createdAt.toISOString(),
    counts,
  }
}

async function countsFor(calendarIds: string[]) {
  const map = new Map<string, CalendarCounts>(calendarIds.map((id) => [id, emptyCounts()]))
  if (!calendarIds.length) return map
  const groups = await db.socialPost.groupBy({ by: ["calendarId", "status"], where: { calendarId: { in: calendarIds } }, _count: { _all: true } })
  for (const g of groups) {
    const c = map.get(g.calendarId)
    if (!c) continue
    c.total += g._count._all
    const s = postStatus(g.status)
    c[s] += g._count._all
  }
  return map
}

/** A client's calendars, newest first. */
export async function listCalendars(clientId: string): Promise<SocialCalendarDTO[]> {
  const rows = await db.socialCalendar.findMany({ where: { clientId }, orderBy: { createdAt: "desc" } })
  const counts = await countsFor(rows.map((r) => r.id))
  return rows.map((r) => toCalendarDTO(r, counts.get(r.id)))
}

/** One calendar with every post, by date. Null when it does not exist. */
export async function getCalendarDetail(id: string) {
  const row = await db.socialCalendar.findUnique({ where: { id }, include: { posts: { include: postInclude, orderBy: [{ postDate: "asc" }, { postTime: "asc" }] } } })
  if (!row) return null
  const posts = row.posts.map(toPostDTO)
  const counts = emptyCounts()
  for (const p of posts) {
    counts.total++
    counts[p.status]++
  }
  return { calendar: toCalendarDTO(row, counts), posts }
}

/** A client's pillars with how many posts use each. */
export async function listPillars(clientId: string): Promise<PillarDTO[]> {
  const rows = await db.contentPillar.findMany({ where: { clientId }, orderBy: { createdAt: "asc" }, include: { _count: { select: { posts: true } } } })
  return rows.map((r, i) => toPillarDTO(r, r._count.posts, i))
}

export function toPillarDTO(row: { id: string; clientId: string; name: string; description: string | null; color: string | null }, postCount: number, position = 0): PillarDTO {
  return { id: row.id, clientId: row.clientId, name: row.name, description: row.description ?? "", color: row.color || PILLAR_COLORS[position % PILLAR_COLORS.length], postCount }
}

/**
 * The pillar rows for these names, creating the ones the client does not have yet (each with the next colour in turn).
 * Names match without regard to case, so "tips & education" reuses "Tips & Education".
 */
export async function ensurePillars(clientId: string, names: string[]) {
  const existing = await db.contentPillar.findMany({ where: { clientId }, orderBy: { createdAt: "asc" } })
  const result: { id: string; name: string; description: string }[] = []
  let created = existing.length
  for (const name of names) {
    const found = existing.find((p) => p.name.toLowerCase() === name.toLowerCase())
    if (found) {
      result.push({ id: found.id, name: found.name, description: found.description ?? "" })
      continue
    }
    const row = await db.contentPillar.create({ data: { clientId, name, color: PILLAR_COLORS[created % PILLAR_COLORS.length] } })
    existing.push(row)
    created++
    result.push({ id: row.id, name: row.name, description: "" })
  }
  return result
}

/**
 * Recompute a calendar's status from its posts: exported when every post went out, approved when none is a draft,
 * reviewing when some are approved, draft otherwise.
 */
export async function syncCalendarStatus(calendarId: string) {
  const counts = (await countsFor([calendarId])).get(calendarId) ?? emptyCounts()
  let status: SocialCalendarStatus = "draft"
  if (counts.total > 0) {
    if (counts.exported === counts.total) status = "exported"
    else if (counts.draft === 0) status = "approved"
    else if (counts.draft < counts.total) status = "reviewing"
  }
  await db.socialCalendar.update({ where: { id: calendarId }, data: { status } }).catch(() => {})
  return status
}
