import { NextResponse } from "next/server"

import { getSession } from "@/lib/auth"
import { db } from "@/lib/db"
import { fail } from "@/lib/gbp-posts-api"
import { postInclude, toPostDTO } from "@/lib/social"

export { asObject, fail, handleError, readJson } from "@/lib/gbp-posts-api"

/** Null when signed in, otherwise the 401 to return. Every social route starts with this. */
export async function requireSession() {
  return (await getSession()) ? null : NextResponse.json({ error: "Unauthorized" }, { status: 401 })
}

/** A post with its pillar, or a 404 response. */
export async function findPost(id: string) {
  const row = await db.socialPost.findUnique({ where: { id }, include: postInclude })
  return row ? { row, dto: toPostDTO(row) } : null
}

export const postGone = () => fail("That post no longer exists.", 404)
export const calendarGone = () => fail("That calendar no longer exists.", 404)
