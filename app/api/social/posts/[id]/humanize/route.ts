import { NextResponse } from "next/server"

import { logActivity } from "@/lib/client-activity"
import { db } from "@/lib/db"
import { dateKey } from "@/lib/gbp-posts-types"
import { humanizeMany } from "@/lib/generators/humanizer"
import { keywordInFirstLine } from "@/lib/generators/social-posts"
import { postInclude, syncCalendarStatus, toPostDTO } from "@/lib/social"
import { handleError, postGone, requireSession } from "@/lib/social-api"
import { shortDay } from "@/lib/social-types"

// the Humanizer rewrites, checks and may retry: a few Gemini calls
export const maxDuration = 120

/** Instagram's caption limit; the Humanizer is told not to go over it. */
const CAPTION_LIMIT = 2200

/**
 * Send the post's caption through the Humanizer and keep the result in humanizedCaption (the original stays). The post
 * becomes "humanized", and the export uses the humanized text from then on. Runs the same rewrite as
 * /api/humanizer/process, called directly rather than over HTTP.
 */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireSession()
  if (denied) return denied
  try {
    const { id } = await params
    const row = await db.socialPost.findUnique({ where: { id }, include: { client: { select: { category: true } } } })
    if (!row) return postGone()

    const [result] = await humanizeMany([{ text: row.caption, maxChars: Math.max(CAPTION_LIMIT, row.caption.length) }], "medium", row.client.category)
    // the rewrite may have reworded the keyword out of the first line, which is what the post is optimised for
    if (keywordInFirstLine(row.caption, row.primaryKeyword) && !keywordInFirstLine(result.text, row.primaryKeyword)) {
      result.warnings.push(`The first line no longer contains the keyword "${row.primaryKeyword}". Edit the caption to put it back if you want it there.`)
    }
    const updated = await db.socialPost.update({ where: { id }, data: { humanizedCaption: result.text, status: "humanized" }, include: postInclude })
    await syncCalendarStatus(row.calendarId)
    await logActivity(row.clientId, {
      type: "social",
      subtype: "humanized",
      description: `Sent social post (${shortDay(dateKey(row.postDate))}) through Humanizer`,
      linkTo: `/social?calendar=${row.calendarId}`,
      metadata: { postId: id },
    })
    return NextResponse.json({ post: toPostDTO(updated), warnings: result.warnings })
  } catch (error) {
    return handleError(error, "social/posts/humanize")
  }
}
