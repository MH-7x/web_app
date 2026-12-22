import { db } from "@/lib/db"
import { dubaiDayStart } from "@/lib/dashboard"

/** The three figures at the top of a client's page. */
export async function getClientCounts(clientId: string) {
  const [content, activeCalendars, pendingReviews] = await Promise.all([
    db.generatedContent.count({ where: { clientId } }),
    db.socialCalendar.count({ where: { clientId, endDate: { gte: dubaiDayStart(new Date()) } } }),
    db.review.count({ where: { clientId, replyStatus: "none" } }),
  ])
  return { content, activeCalendars, pendingReviews }
}

function keywordCount(raw: string) {
  try {
    const list: unknown = JSON.parse(raw)
    return Array.isArray(list) ? list.length : 0
  } catch {
    return 0
  }
}

/** The latest audit, the keyword groups and the listing statuses of one client. */
export async function getClientSeo(clientId: string) {
  const [audit, groups, citations] = await Promise.all([
    db.audit.findFirst({ where: { clientId }, orderBy: { createdAt: "desc" }, select: { url: true, scores: true, createdAt: true } }),
    db.keywordGroup.findMany({ where: { clientId }, orderBy: { updatedAt: "desc" }, select: { id: true, name: true, keywords: true, updatedAt: true } }),
    db.clientCitation.groupBy({ by: ["status"], where: { clientId }, _count: { _all: true } }),
  ])
  const score = (audit?.scores as { overall?: unknown } | null)?.overall
  return {
    audit: audit ? { url: audit.url, createdAt: audit.createdAt, score: typeof score === "number" ? score : null } : null,
    groups: groups.map((g) => ({ id: g.id, name: g.name, count: keywordCount(g.keywords), updatedAt: g.updatedAt })),
    citations: Object.fromEntries(citations.map((c) => [c.status, c._count._all])) as Record<string, number>,
  }
}

export async function getClientProposals(clientId: string) {
  return db.project.findMany({
    where: { clientId },
    orderBy: { createdAt: "desc" },
    select: { id: true, name: true, status: true, totalCost: true, createdAt: true },
  })
}
