import { NextResponse } from "next/server"

import { logActivity } from "@/lib/client-activity"
import { db } from "@/lib/db"
import { dateKey } from "@/lib/gbp-posts-types"
import { getCalendarDetail } from "@/lib/social"
import { calendarGone, fail, handleError, requireSession } from "@/lib/social-api"
import { isCalendarBeingWritten } from "@/lib/social-jobs"

type Ctx = { params: Promise<{ id: string }> }

/** A calendar with all its posts, by date. */
export async function GET(_request: Request, { params }: Ctx) {
  const denied = await requireSession()
  if (denied) return denied
  try {
    const { id } = await params
    const detail = await getCalendarDetail(id)
    return detail ? NextResponse.json(detail) : calendarGone()
  } catch (error) {
    return handleError(error, "social/calendars/get")
  }
}

/** Delete a calendar and every post in it. */
export async function DELETE(_request: Request, { params }: Ctx) {
  const denied = await requireSession()
  if (denied) return denied
  try {
    const { id } = await params
    const row = await db.socialCalendar.findUnique({ where: { id }, select: { clientId: true, startDate: true, endDate: true, _count: { select: { posts: true } } } })
    if (!row) return calendarGone()
    if (isCalendarBeingWritten(id)) return fail("This calendar is still being written. Wait for it to finish, then delete it.", 409)
    await db.socialCalendar.deleteMany({ where: { id } })
    await logActivity(row.clientId, {
      type: "social",
      subtype: "deleted",
      description: `Deleted social media calendar ${dateKey(row.startDate)} to ${dateKey(row.endDate)} (${row._count.posts} posts)`,
      linkTo: "/social",
    })
    return NextResponse.json({ ok: true })
  } catch (error) {
    return handleError(error, "social/calendars/delete")
  }
}
