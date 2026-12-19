import { NextResponse } from "next/server"

import { logActivity } from "@/lib/client-activity"
import { db } from "@/lib/db"
import { dateKey } from "@/lib/gbp-posts-types"
import { postInclude, syncCalendarStatus, toPostDTO } from "@/lib/social"
import { handleError, postGone, readJson, requireSession } from "@/lib/social-api"
import { shortDay } from "@/lib/social-types"

/**
 * Toggle a post between draft and approved. A draft becomes approved (or humanized, when it already has a humanized
 * caption); anything else goes back to draft. Optional body {approved: boolean} sets the state instead of toggling.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireSession()
  if (denied) return denied
  try {
    const { id } = await params
    const row = await db.socialPost.findUnique({ where: { id } })
    if (!row) return postGone()
    const body = await readJson(request).catch(() => ({}) as Record<string, unknown>)

    const approve = typeof body.approved === "boolean" ? body.approved : row.status === "draft"
    const status = approve ? (row.humanizedCaption ? "humanized" : "approved") : "draft"
    const updated = await db.socialPost.update({ where: { id }, data: { status }, include: postInclude })
    await syncCalendarStatus(row.calendarId)
    await logActivity(row.clientId, {
      type: "social",
      subtype: approve ? "approved" : "unapproved",
      description: approve ? `Approved social post for ${shortDay(dateKey(row.postDate))}` : `Moved social post for ${shortDay(dateKey(row.postDate))} back to draft`,
      linkTo: `/social?calendar=${row.calendarId}`,
      metadata: { postId: id },
    })
    return NextResponse.json({ post: toPostDTO(updated) })
  } catch (error) {
    return handleError(error, "social/posts/approve")
  }
}
