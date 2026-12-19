import { logActivity } from "@/lib/client-activity"
import { BadRequestError } from "@/lib/content-types"
import { db } from "@/lib/db"
import { generateSocialCSV, socialCsvFilename } from "@/lib/exports/social-csv"
import { getCalendarDetail } from "@/lib/social"
import { calendarGone, fail, handleError, readJson, requireSession } from "@/lib/social-api"

/**
 * Export a calendar's posts as a 4-column CSV (UTF-8 with BOM for Arabic Excel compatibility).
 * Body: { calendarId: string }
 */
export async function POST(request: Request) {
  const denied = await requireSession()
  if (denied) return denied

  try {
    const body = await readJson(request)
    const calendarId = typeof body.calendarId === "string" ? body.calendarId.trim() : ""
    if (!calendarId) throw new BadRequestError("calendarId is required.")

    const detail = await getCalendarDetail(calendarId)
    if (!detail) return calendarGone()
    if (!detail.posts.length) return fail("This calendar has no posts to export.", 409)

    const csv = generateSocialCSV(detail.posts)

    await db.$transaction([
      db.socialPost.updateMany({ where: { calendarId }, data: { status: "exported" } }),
      db.socialCalendar.update({ where: { id: calendarId }, data: { status: "exported" } }),
    ])

    await logActivity(detail.calendar.clientId, {
      type: "social",
      subtype: "exported",
      description: `Exported social calendar CSV (${detail.posts.length} ${detail.posts.length === 1 ? "post" : "posts"})`,
      linkTo: `/social/${calendarId}`,
      metadata: { calendarId, count: detail.posts.length },
    })

    const filename = socialCsvFilename(detail.calendar.clientName, detail.calendar.startDate, detail.calendar.endDate)
    const ascii = filename.replace(/[^A-Za-z0-9._-]+/g, "-")

    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(filename)}`,
        "Cache-Control": "no-store",
      },
    })
  } catch (error) {
    return handleError(error, "social/export")
  }
}
