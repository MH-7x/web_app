import { NextResponse } from "next/server"

import { logActivity } from "@/lib/client-activity"
import { db } from "@/lib/db"
import { syncCalendarStatus } from "@/lib/social"
import { calendarGone, handleError, requireSession } from "@/lib/social-api"

/** Approve every draft post in the calendar. Posts already approved, humanized or exported are left as they are. */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireSession()
  if (denied) return denied
  try {
    const { id } = await params
    const calendar = await db.socialCalendar.findUnique({ where: { id }, select: { clientId: true } })
    if (!calendar) return calendarGone()

    const { count } = await db.socialPost.updateMany({ where: { calendarId: id, status: "draft" }, data: { status: "approved" } })
    const status = await syncCalendarStatus(id)
    if (count > 0) {
      await logActivity(calendar.clientId, {
        type: "social",
        subtype: "approved",
        description: `Approved ${count} social media ${count === 1 ? "post" : "posts"} for export`,
        linkTo: `/social?calendar=${id}`,
        metadata: { calendarId: id, count },
      })
    }
    return NextResponse.json({ approved: count, status })
  } catch (error) {
    return handleError(error, "social/calendars/approve")
  }
}
