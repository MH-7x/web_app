import { NextResponse } from "next/server"

import { logActivity } from "@/lib/client-activity"
import { BadRequestError } from "@/lib/content-types"
import { db } from "@/lib/db"
import { getCalendarDetail } from "@/lib/social"
import { calendarGone, handleError, readJson, requireSession } from "@/lib/social-api"
import { isCalendarStatus } from "@/lib/social-types"

type Ctx = { params: Promise<{ id: string }> }

/** Update calendar status (draft | reviewing | approved | exported). */
export async function PATCH(request: Request, { params }: Ctx) {
  const denied = await requireSession()
  if (denied) return denied

  try {
    const { id } = await params
    const body = await readJson(request)
    if (!isCalendarStatus(body.status)) {
      throw new BadRequestError("Status must be draft, reviewing, approved, or exported.")
    }

    const existing = await db.socialCalendar.findUnique({ where: { id }, select: { id: true, clientId: true, status: true } })
    if (!existing) return calendarGone()

    const nextStatus = body.status

    await db.$transaction(async (tx) => {
      await tx.socialCalendar.update({ where: { id }, data: { status: nextStatus } })
      if (nextStatus === "approved") {
        await tx.socialPost.updateMany({ where: { calendarId: id, status: "draft" }, data: { status: "approved" } })
      } else if (nextStatus === "exported") {
        await tx.socialPost.updateMany({ where: { calendarId: id }, data: { status: "exported" } })
      } else if (nextStatus === "draft") {
        await tx.socialPost.updateMany({ where: { calendarId: id }, data: { status: "draft" } })
      }
    })

    await logActivity(existing.clientId, {
      type: "social",
      subtype: nextStatus,
      description: `Updated social calendar status to ${nextStatus}`,
      linkTo: `/social/${id}`,
      metadata: { calendarId: id, status: nextStatus },
    })

    const detail = await getCalendarDetail(id)
    return NextResponse.json({ calendar: detail?.calendar ?? null, status: nextStatus })
  } catch (error) {
    return handleError(error, "social/calendars/status")
  }
}
