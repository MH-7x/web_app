import Papa from "papaparse"

import { logActivity } from "@/lib/client-activity"
import { db } from "@/lib/db"
import { getCalendarDetail, syncCalendarStatus } from "@/lib/social"
import { calendarGone, fail, handleError, requireSession } from "@/lib/social-api"
import { PLATFORM_LABEL, finalCaption, isExportable } from "@/lib/social-types"

const COLUMNS = ["Date", "Time", "Platform", "Pillar", "Primary Keyword", "Caption", "Hashtags", "Headline", "Image Prompt", "Status"]

/**
 * CSV of the calendar's approved and humanized posts (and ones already exported, so a second download is the same file),
 * ready for Meta Business Suite: one row per post, the humanized caption in place of the original when there is one.
 * UTF-8 with a byte-order mark so Excel reads Arabic correctly. Downloading marks the posts as exported.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireSession()
  if (denied) return denied
  try {
    const { id } = await params
    const detail = await getCalendarDetail(id)
    if (!detail) return calendarGone()
    const posts = detail.posts.filter((p) => isExportable(p.status))
    if (!posts.length) return fail("There are no approved posts to export yet. Approve some posts first.", 409)

    const client = await db.client.findUnique({ where: { id: detail.calendar.clientId }, select: { name: true } })
    const clientName = client?.name ?? "client"

    const csv = Papa.unparse(
      {
        fields: COLUMNS,
        data: posts.map((p) => [p.date, p.time, PLATFORM_LABEL[p.platform] ?? p.platform, p.pillarName, p.primaryKeyword, finalCaption(p), p.hashtags, p.headline, p.imagePrompt, p.status]),
      },
      // a cell that starts with = + - @ would run as a formula when opened in Excel
      { escapeFormulae: true, newline: "\r\n" }
    )

    // the posts count as exported from here on; the file above was built from their state before this
    await db.socialPost.updateMany({ where: { calendarId: id, status: { in: ["approved", "humanized"] } }, data: { status: "exported" } })
    await syncCalendarStatus(id)
    await logActivity(detail.calendar.clientId, {
      type: "social",
      subtype: "exported",
      description: `Exported social media calendar CSV (${posts.length} ${posts.length === 1 ? "post" : "posts"})`,
      linkTo: `/social?calendar=${id}`,
      metadata: { calendarId: id, count: posts.length },
    })

    const base = `${clientName}_social_calendar_${detail.calendar.startDate}_to_${detail.calendar.endDate}.csv`
    const ascii = base.replace(/[^A-Za-z0-9._-]+/g, "_")
    return new Response(`﻿${csv}`, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(base.replace(/\s+/g, "_"))}`,
        "Cache-Control": "no-store",
      },
    })
  } catch (error) {
    return handleError(error, "social/calendars/export")
  }
}
