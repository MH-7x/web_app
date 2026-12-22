import { db } from "@/lib/db"
import { checklistProgress } from "@/lib/onboarding-checklist-types"
import { parseChecklist } from "@/lib/onboarding-checklist"
import { NEGATIVE_MAX_RATING } from "@/lib/reviews-types"

const DAY = 24 * 60 * 60 * 1000
const TZ = "Asia/Dubai"

/** Start of the given calendar day in Dubai (UTC+4, no DST). */
export function dubaiDayStart(date: Date) {
  const shifted = new Date(date.getTime() + 4 * 60 * 60 * 1000)
  shifted.setUTCHours(0, 0, 0, 0)
  return new Date(shifted.getTime() - 4 * 60 * 60 * 1000)
}

export function dubaiHour(date: Date) {
  return Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: TZ }).format(date)) % 24
}

export function greeting(date: Date) {
  const h = dubaiHour(date)
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"
}

export function longDate(date: Date) {
  return new Intl.DateTimeFormat("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: TZ }).format(date)
}

export type ChartPoint = { label: string; count: number }
export type ChartPeriod = "6m" | "month" | "quarter" | "year"

const pad = (n: number) => String(n).padStart(2, "0")
/** Midnight in Dubai on the 1st of a month. `month` is 1-based and may run past either end of the year. */
function monthAt(year: number, month: number) {
  const index = year * 12 + month - 1
  return new Date(`${Math.floor(index / 12)}-${pad((((index % 12) + 12) % 12) + 1)}-01T00:00:00+04:00`)
}

const monthName = new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: TZ })

/** How much content was made in each bucket of the chart's periods, from one list of creation times. */
function contentSeries(created: Date[], year: number, month: number): Record<ChartPeriod, ChartPoint[]> {
  const between = (start: Date, end: Date) => created.filter((d) => d >= start && d < end).length
  const months = (first: number, count: number) =>
    Array.from({ length: count }, (_, i) => {
      const start = monthAt(year, first + i)
      return { label: monthName.format(start), count: between(start, monthAt(year, first + i + 1)) }
    })

  const monthStart = monthAt(year, month)
  const monthEnd = monthAt(year, month + 1)
  const weeks = Math.ceil((monthEnd.getTime() - monthStart.getTime()) / (7 * DAY))

  return {
    "6m": months(month - 5, 6),
    month: Array.from({ length: weeks }, (_, i) => {
      const start = new Date(monthStart.getTime() + i * 7 * DAY)
      const end = new Date(Math.min(start.getTime() + 7 * DAY, monthEnd.getTime()))
      return { label: `Week ${i + 1}`, count: between(start, end) }
    }),
    quarter: months(month - ((month - 1) % 3), ((month - 1) % 3) + 1),
    year: months(1, month),
  }
}

export async function getDashboardData(now: Date) {
  const todayStart = dubaiDayStart(now)
  const [year, month] = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", timeZone: TZ }).format(now).split("-").map(Number)
  const monthStart = monthAt(year, month)
  const thirtyDaysAgo = new Date(now.getTime() - 30 * DAY)
  // far enough back for both "last 6 months" and "this year"
  const seriesStart = monthAt(year, Math.min(1, month - 5))

  const [clients, newClients, thisMonth, total, idle, createdRows, topGroup, pendingReviews, negativeReviews, activeCalendars, napIssues, checklists] = await Promise.all([
    db.client.count(),
    db.client.count({ where: { createdAt: { gte: monthStart } } }),
    db.generatedContent.count({ where: { createdAt: { gte: monthStart } } }),
    db.generatedContent.count(),
    db.client.count({ where: { content: { none: { createdAt: { gte: thirtyDaysAgo } } } } }),
    db.generatedContent.findMany({ where: { createdAt: { gte: seriesStart } }, select: { createdAt: true } }),
    db.generatedContent.groupBy({
      by: ["clientId"],
      where: { createdAt: { gte: monthStart } },
      _count: { _all: true },
      orderBy: { _count: { clientId: "desc" } },
      take: 1,
    }),
    db.review.count({ where: { replyStatus: "none" } }),
    db.review.count({ where: { rating: { lte: NEGATIVE_MAX_RATING }, replyStatus: "none" } }),
    db.socialCalendar.count({ where: { endDate: { gte: todayStart } } }),
    db.clientCitation.count({ where: { status: "issues_found" } }),
    db.client.findMany({ select: { onboardingChecklist: true } }),
  ])

  // a client whose checklist hasn't been created yet has nothing ticked, so it counts as 0%
  const percents = checklists.map((c) => checklistProgress(parseChecklist(c.onboardingChecklist)).percent)
  const onboardingAverage = percents.length ? Math.round(percents.reduce((sum, p) => sum + p, 0) / percents.length) : 0

  const topClient = topGroup[0]
    ? {
        count: topGroup[0]._count._all,
        client: await db.client.findUnique({ where: { id: topGroup[0].clientId }, select: { id: true, name: true, emirate: true } }),
      }
    : null

  const series = contentSeries(createdRows.map((r) => r.createdAt), year, month)

  return { clients, newClients, thisMonth, total, idle, series, topClient, pendingReviews, negativeReviews, activeCalendars, napIssues, onboardingAverage }
}
