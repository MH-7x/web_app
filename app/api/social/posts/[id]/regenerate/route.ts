import { NextResponse } from "next/server"

import { logActivity } from "@/lib/client-activity"
import { getClient } from "@/lib/clients"
import { db } from "@/lib/db"
import { dateKey } from "@/lib/gbp-posts-types"
import { regenerateSocialPost, slotFromPost } from "@/lib/generators/social-posts"
import { parseStrings, postInclude, syncCalendarStatus, toPostDTO } from "@/lib/social"
import { fail, handleError, postGone, requireSession } from "@/lib/social-api"
import { shortDay } from "@/lib/social-types"

// one Gemini call, plus a repair call when the first draft breaks a rule
export const maxDuration = 120

const CTAS = ["whatsapp", "call", "dm", "link"] as const

/**
 * Write this post again with the same day, time, pillar and keyword. It avoids the openings of the calendar's other posts.
 * Edits are lost, the humanized version is dropped, and the post goes back to draft.
 */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireSession()
  if (denied) return denied
  try {
    const { id } = await params
    const row = await db.socialPost.findUnique({ where: { id }, include: { calendar: true, pillar: { select: { name: true, description: true } } } })
    if (!row) return postGone()
    const client = await getClient(row.clientId)
    if (!client) return fail("That client no longer exists.", 404)

    const calendar = row.calendar
    const pillarNames = parseStrings(calendar.pillars)
    const [pillarRows, others] = await Promise.all([
      db.contentPillar.findMany({ where: { clientId: row.clientId, name: { in: pillarNames } }, select: { name: true, description: true } }),
      db.socialPost.findMany({ where: { calendarId: row.calendarId, id: { not: id } }, select: { caption: true } }),
    ])
    const pillar = { name: row.pillar?.name ?? pillarNames[0] ?? "General", description: row.pillar?.description ?? "" }
    const pillars = pillarRows.length ? pillarRows.map((p) => ({ name: p.name, description: p.description ?? "" })) : [pillar]

    const language = calendar.language === "ar" ? "ar" : "en"
    const slot = slotFromPost({ weekNumber: row.weekNumber, date: dateKey(row.postDate), time: row.postTime, primaryKeyword: row.primaryKeyword }, pillar, CTAS[Date.now() % CTAS.length])
    const post = await regenerateSocialPost(
      client,
      {
        language,
        keywords: parseStrings(calendar.keywords),
        pillars,
        startDate: dateKey(calendar.startDate),
        endDate: dateKey(calendar.endDate),
        months: calendar.months,
        postingDays: JSON.parse(calendar.postingDays) as number[],
        postingTimes: [row.postTime],
      },
      slot,
      others.map((o) => o.caption)
    )

    const updated = await db.socialPost.update({
      where: { id },
      data: {
        caption: post.caption,
        hashtags: post.hashtags,
        headline: post.headline,
        imagePrompt: post.imagePrompt,
        primaryKeyword: post.primaryKeyword,
        locationKeywords: JSON.stringify(post.locationKeywords),
        humanizedCaption: null,
        isEdited: false,
        status: "draft",
      },
      include: postInclude,
    })
    await syncCalendarStatus(row.calendarId)
    await logActivity(row.clientId, {
      type: "social",
      subtype: "regenerated",
      description: `Regenerated social post for ${shortDay(dateKey(row.postDate))}`,
      linkTo: `/social?calendar=${row.calendarId}`,
      metadata: { postId: id },
    })
    return NextResponse.json({ post: toPostDTO(updated) })
  } catch (error) {
    return handleError(error, "social/posts/regenerate")
  }
}
