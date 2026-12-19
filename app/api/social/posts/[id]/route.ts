import { NextResponse } from "next/server"

import { logActivity } from "@/lib/client-activity"
import { BadRequestError } from "@/lib/content-types"
import { db } from "@/lib/db"
import { dateKey, isDateKey, toStoredDate } from "@/lib/gbp-posts-types"
import { parseStrings, toPostDTO } from "@/lib/social"
import { findPost, handleError, postGone, readJson, requireSession } from "@/lib/social-api"
import { assembleFullCaption, cleanHashtags, isPostStatus, type SocialLanguage } from "@/lib/social-types"

type Ctx = { params: Promise<{ id: string }> }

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

async function updatePost(request: Request, { params }: Ctx) {
  const denied = await requireSession()
  if (denied) return denied

  try {
    const { id } = await params
    const b = await readJson(request)
    const row = await db.socialPost.findUnique({ where: { id } })
    if (!row) return postGone()

    const data: Record<string, unknown> = {}
    const changed: string[] = []
    let contentPartEdited = false

    if (b.headline !== undefined) {
      const headline = typeof b.headline === "string" ? b.headline.trim() : ""
      if (!headline) throw new BadRequestError("Headline cannot be empty.")
      if (headline !== row.headline) {
        data.headline = headline
        changed.push("headline")
        contentPartEdited = true
      }
    }

    if (b.overview !== undefined) {
      const overview = typeof b.overview === "string" ? b.overview.trim() : ""
      if (overview !== row.overview) {
        data.overview = overview
        changed.push("overview")
        contentPartEdited = true
      }
    }

    if (b.whyChooseUs !== undefined) {
      const bullets = Array.isArray(b.whyChooseUs)
        ? b.whyChooseUs.filter((x): x is string => typeof x === "string").map((x) => x.trim()).filter(Boolean)
        : typeof b.whyChooseUs === "string"
          ? b.whyChooseUs.split(/\r?\n/).map((x) => x.trim()).filter(Boolean)
          : []
      const normalized = bullets.map((x) => (x.startsWith("✅") ? x : `✅ ${x.replace(/^[-•*]\s*/, "")}`))
      const serialized = JSON.stringify(normalized)
      if (serialized !== row.whyChooseUs) {
        data.whyChooseUs = serialized
        changed.push("why choose us")
        contentPartEdited = true
      }
    }

    if (b.contactInfo !== undefined) {
      const contactInfo = typeof b.contactInfo === "string" ? b.contactInfo.trim() : ""
      if (contactInfo !== row.contactInfo) {
        data.contactInfo = contactInfo
        changed.push("contact info")
        contentPartEdited = true
      }
    }

    if (b.hashtags !== undefined) {
      const tags = cleanHashtags(typeof b.hashtags === "string" ? b.hashtags : "")
      const hashtags = tags.join(" ")
      if (hashtags !== row.hashtags) {
        data.hashtags = hashtags
        changed.push("hashtags")
        contentPartEdited = true
      }
    }

    if (b.primaryKeyword !== undefined) {
      const kw = typeof b.primaryKeyword === "string" ? b.primaryKeyword.trim().slice(0, 100) : ""
      if (!kw) throw new BadRequestError("Primary keyword cannot be empty.")
      if (kw !== row.primaryKeyword) {
        data.primaryKeyword = kw
        changed.push("primary keyword")
        contentPartEdited = true
      }
    }

    if (b.pageUrl !== undefined) {
      const pageUrl = typeof b.pageUrl === "string" && b.pageUrl.trim() ? b.pageUrl.trim() : null
      if (pageUrl !== row.pageUrl) {
        data.pageUrl = pageUrl
        changed.push("page URL")
      }
    }

    if (b.bannerPrompt !== undefined) {
      const bannerPrompt = typeof b.bannerPrompt === "string" ? b.bannerPrompt.trim() : ""
      if (!bannerPrompt) throw new BadRequestError("Banner prompt cannot be empty.")
      if (bannerPrompt !== row.bannerPrompt) {
        data.bannerPrompt = bannerPrompt
        changed.push("banner prompt")
      }
    }

    if (b.imageName !== undefined) {
      const imageName = typeof b.imageName === "string" ? b.imageName.trim() : ""
      if (!imageName) throw new BadRequestError("Image name cannot be empty.")
      if (imageName !== row.imageName) {
        data.imageName = imageName
        changed.push("image name")
      }
    }

    if (b.postDate !== undefined && typeof b.postDate === "string" && isDateKey(b.postDate)) {
      if (b.postDate !== dateKey(row.postDate)) {
        data.postDate = toStoredDate(b.postDate)
        changed.push("date")
      }
    }

    if (b.postTime !== undefined && typeof b.postTime === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(b.postTime.trim())) {
      const t = b.postTime.trim()
      if (t !== row.postTime) {
        data.postTime = t
        changed.push("time")
      }
    }

    if (b.status !== undefined && isPostStatus(b.status) && b.status !== row.status) {
      data.status = b.status
      changed.push("status")
    }

    if (b.fullCaption !== undefined) {
      const fullCaption = typeof b.fullCaption === "string" ? b.fullCaption.trim() : ""
      if (!fullCaption) throw new BadRequestError("Post caption cannot be empty.")
      if (fullCaption !== row.fullCaption) {
        data.fullCaption = fullCaption
        changed.push("caption")
      }
    } else if (contentPartEdited) {
      // Rebuild fullCaption automatically when structured parts change
      const lang: SocialLanguage = row.language === "ar" ? "ar" : "en"
      data.fullCaption = assembleFullCaption({
        headline: (data.headline as string | undefined) ?? row.headline,
        overview: (data.overview as string | undefined) ?? row.overview,
        whyChooseUs: data.whyChooseUs ? parseStrings(data.whyChooseUs as string) : parseStrings(row.whyChooseUs),
        contactInfo: (data.contactInfo as string | undefined) ?? row.contactInfo,
        hashtags: (data.hashtags as string | undefined) ?? row.hashtags,
        primaryKeyword: (data.primaryKeyword as string | undefined) ?? row.primaryKeyword,
        language: lang,
      })
    }

    if (!changed.length) {
      return NextResponse.json({ post: toPostDTO(row) })
    }

    data.isEdited = true
    const updated = await db.socialPost.update({ where: { id }, data })

    await logActivity(row.clientId, {
      type: "social",
      subtype: "edited",
      description: `Edited social post #${updated.postNumber} (${dateKey(updated.postDate)}) — updated ${changed.join(", ")}`,
      linkTo: `/social/${row.calendarId}`,
      metadata: { postId: id, changed },
    })

    return NextResponse.json({ post: toPostDTO(updated) })
  } catch (error) {
    return handleError(error, "social/posts/patch")
  }
}

export async function PATCH(request: Request, ctx: Ctx) {
  return updatePost(request, ctx)
}

export async function PUT(request: Request, ctx: Ctx) {
  return updatePost(request, ctx)
}
