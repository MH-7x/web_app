import { logActivity } from "@/lib/client-activity"
import { db } from "@/lib/db"
import { generateSocialCSV, socialCsvFilename } from "@/lib/exports/social-csv"
import { getCalendarDetail } from "@/lib/social"
import { calendarGone, fail, handleError, requireSession } from "@/lib/social-api"

/** Direct GET download alias for exporting a calendar as 4-column CSV. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireSession()
  if (denied) return denied

  try {
    const { id } = await params
    const detail = await getCalendarDetail(id)
    if (!detail) return calendarGone()
    if (!detail.posts.length) return fail("This calendar has no posts to export.", 409)

    const csv = generateSocialCSV(detail.posts)

    await db.$transaction([
      db.socialPost.updateMany({ where: { calendarId: id }, data: { status: "exported" } }),
      db.socialCalendar.update({ where: { id }, data: { status: "exported" } }),
    ])

    await logActivity(detail.calendar.clientId, {
      type: "social",
      subtype: "exported",
      description: `Exported social calendar CSV (${detail.posts.length} ${detail.posts.length === 1 ? "post" : "posts"})`,
      linkTo: `/social/${id}`,
      metadata: { calendarId: id, count: detail.posts.length },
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
    return handleError(error, "social/calendars/export")
  }
}
