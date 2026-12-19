import { db } from "@/lib/db"
import type { Prisma } from "@/lib/generated/prisma/client"
import { dateKey } from "@/lib/gbp-posts-types"
import {
  isCalendarStatus,
  isPostStatus,
  isSocialLanguage,
  type CalendarCounts,
  type SocialCalendarDTO,
  type SocialCalendarStatus,
  type SocialLanguage,
  type SocialPostDTO,
  type SocialPostStatus,
} from "@/lib/social-types"

/** Server-side reads and DTO mappers for Social Calendar v2. */

export function parseStrings(value: string | null | undefined): string[] {
  try {
    const parsed: unknown = JSON.parse(value ?? "[]")
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string") : []
  } catch {
    return []
  }
}

export function parseNumbers(value: string | null | undefined): number[] {
  try {
    const parsed: unknown = JSON.parse(value ?? "[]")
    return Array.isArray(parsed) ? parsed.filter((v): v is number => typeof v === "number") : []
  } catch {
    return []
  }
}

const language = (v: string): SocialLanguage => (isSocialLanguage(v) ? v : "en")
const postStatus = (v: string): SocialPostStatus => (isPostStatus(v) ? v : "draft")
const calendarStatus = (v: string): SocialCalendarStatus => (isCalendarStatus(v) ? v : "draft")

export type PostRow = Prisma.SocialPostGetPayload<object>
export type CalendarWithClient = Prisma.SocialCalendarGetPayload<{ include: { client: { select: { name: true } } } }>

export function toPostDTO(row: PostRow): SocialPostDTO {
  const day = dateKey(row.postDate)
  return {
    id: row.id,
    calendarId: row.calendarId,
    clientId: row.clientId,
    postNumber: row.postNumber,
    date: day,
    postDate: day,
    postTime: row.postTime,
    platform: row.platform,
    language: language(row.language),
    headline: row.headline,
    overview: row.overview,
    whyChooseUs: parseStrings(row.whyChooseUs),
    contactInfo: row.contactInfo,
    hashtags: row.hashtags,
    fullCaption: row.fullCaption,
    primaryKeyword: row.primaryKeyword,
    pageUrl: row.pageUrl,
    bannerPrompt: row.bannerPrompt,
    imageName: row.imageName,
    status: postStatus(row.status),
    isEdited: row.isEdited,
    updatedAt: row.updatedAt.toISOString(),
  }
}

const emptyCounts = (): CalendarCounts => ({ total: 0, draft: 0, approved: 0, exported: 0 })

export function toCalendarDTO(row: CalendarWithClient, counts: CalendarCounts = emptyCounts()): SocialCalendarDTO {
  return {
    id: row.id,
    clientId: row.clientId,
    clientName: row.client.name,
    language: language(row.language),
    months: row.months,
    postsPerWeek: row.postsPerWeek,
    startDate: dateKey(row.startDate),
    endDate: dateKey(row.endDate),
    keywords: parseStrings(row.keywords),
    websiteUrl: row.websiteUrl,
    postingDays: parseNumbers(row.postingDays),
    status: calendarStatus(row.status),
    createdAt: row.createdAt.toISOString(),
    counts,
  }
}

async function countsFor(calendarIds: string[]) {
  const map = new Map<string, CalendarCounts>(calendarIds.map((id) => [id, emptyCounts()]))
  if (!calendarIds.length) return map
  const groups = await db.socialPost.groupBy({
    by: ["calendarId", "status"],
    where: { calendarId: { in: calendarIds } },
    _count: { _all: true },
  })
  for (const g of groups) {
    const c = map.get(g.calendarId)
    if (!c) continue
    c.total += g._count._all
    c[postStatus(g.status)] += g._count._all
  }
  return map
}

/** List calendars (all clients, or filtered by `clientId`), newest first, with post counts. */
export async function listCalendars(clientId?: string): Promise<SocialCalendarDTO[]> {
  const rows = await db.socialCalendar.findMany({
    where: clientId ? { clientId } : undefined,
    include: { client: { select: { name: true } } },
    orderBy: { createdAt: "desc" },
  })
  const counts = await countsFor(rows.map((r) => r.id))
  return rows.map((r) => toCalendarDTO(r, counts.get(r.id)))
}

/** One calendar with every post, sorted by postDate asc then postNumber asc. */
export async function getCalendarDetail(id: string) {
  const row = await db.socialCalendar.findUnique({
    where: { id },
    include: {
      client: { select: { name: true } },
      posts: { orderBy: [{ postDate: "asc" }, { postNumber: "asc" }] },
    },
  })
  if (!row) return null
  const posts = row.posts.map(toPostDTO)
  const counts = emptyCounts()
  for (const p of posts) {
    counts.total++
    counts[p.status]++
  }
  return { calendar: toCalendarDTO(row, counts), posts }
}
