import { NextResponse } from "next/server"

import { logActivity } from "@/lib/client-activity"
import { BadRequestError } from "@/lib/content-types"
import { db } from "@/lib/db"
import { dateKey } from "@/lib/gbp-posts-types"
import { postInclude, syncCalendarStatus, toPostDTO } from "@/lib/social"
import { findPost, handleError, postGone, readJson, requireSession } from "@/lib/social-api"
import { cleanHashtags, shortDay } from "@/lib/social-types"

type Ctx = { params: Promise<{ id: string }> }

const MAX_CAPTION = 5000
const MAX_IMAGE_PROMPT = 2000
const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length

export async function GET(_request: Request, { params }: Ctx) {
  const denied = await requireSession()
  if (denied) return denied
  try {
    const found = await findPost((await params).id)
    return found ? NextResponse.json({ post: found.dto }) : postGone()
  } catch (error) {
    return handleError(error, "social/posts/get")
  }
}

/**
 * Edit a post: caption, hashtags, headline, image prompt or primary keyword. Only the fields sent change, and the post is
 * marked as edited. A new caption makes the humanized version stale, so it is dropped and a humanized or exported post
 * goes back to approved.
 */
export async function PUT(request: Request, { params }: Ctx) {
  const denied = await requireSession()
  if (denied) return denied
  try {
    const { id } = await params
    const b = await readJson(request)
    const row = await db.socialPost.findUnique({ where: { id } })
    if (!row) return postGone()

    const data: Record<string, string | boolean | null> = {}
    const changed: string[] = []

    if (b.caption !== undefined) {
      const caption = typeof b.caption === "string" ? b.caption.trim() : ""
      if (!caption) throw new BadRequestError("The caption can't be empty.")
      if (caption.length > MAX_CAPTION) throw new BadRequestError(`Keep the caption under ${MAX_CAPTION} characters.`)
      if (caption !== row.caption) {
        data.caption = caption
        data.humanizedCaption = null
        if (row.status === "humanized" || row.status === "exported") data.status = "approved"
        changed.push("caption")
      }
    }
    if (b.hashtags !== undefined) {
      const tags = cleanHashtags(typeof b.hashtags === "string" ? b.hashtags : "")
      if (!tags.length) throw new BadRequestError("Add at least one hashtag.")
      if (tags.length > 30) throw new BadRequestError("Use 30 hashtags at most.")
      const hashtags = tags.join(" ")
      if (hashtags !== row.hashtags) {
        data.hashtags = hashtags
        changed.push("hashtags")
      }
    }
    if (b.headline !== undefined) {
      const headline = typeof b.headline === "string" ? b.headline.replace(/#\S+/g, "").replace(/\s+/g, " ").trim() : ""
      if (words(headline) < 3 || words(headline) > 8) throw new BadRequestError("The headline must be 3 to 8 words, with no hashtags.")
      if (headline !== row.headline) {
        data.headline = headline
        changed.push("headline")
      }
    }
    if (b.imagePrompt !== undefined) {
      const imagePrompt = typeof b.imagePrompt === "string" ? b.imagePrompt.trim() : ""
      if (!imagePrompt) throw new BadRequestError("The image prompt can't be empty.")
      if (imagePrompt.length > MAX_IMAGE_PROMPT) throw new BadRequestError(`Keep the image prompt under ${MAX_IMAGE_PROMPT} characters.`)
      if (imagePrompt !== row.imagePrompt) {
        data.imagePrompt = imagePrompt
        changed.push("image prompt")
      }
    }
    if (b.primaryKeyword !== undefined) {
      const keyword = typeof b.primaryKeyword === "string" ? b.primaryKeyword.trim().slice(0, 80) : ""
      if (!keyword) throw new BadRequestError("The primary keyword can't be empty.")
      if (keyword !== row.primaryKeyword) {
        data.primaryKeyword = keyword
        changed.push("primary keyword")
      }
    }

    if (!changed.length) {
      if (!Object.keys(b).length) throw new BadRequestError("Nothing to update.")
      // sent values equal the stored ones: nothing to save
      return NextResponse.json({ post: (await findPost(id))?.dto })
    }

    data.isEdited = true
    const updated = await db.socialPost.update({ where: { id }, data, include: postInclude })
    await syncCalendarStatus(row.calendarId)
    await logActivity(row.clientId, {
      type: "social",
      subtype: "edited",
      description: `Edited social post for ${shortDay(dateKey(updated.postDate))} — updated ${changed.join(", ")}`,
      linkTo: `/social?calendar=${row.calendarId}`,
      metadata: { postId: id, changed },
    })
    return NextResponse.json({ post: toPostDTO(updated) })
  } catch (error) {
    return handleError(error, "social/posts/put")
  }
}
