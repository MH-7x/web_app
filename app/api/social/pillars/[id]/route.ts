import { NextResponse } from "next/server"

import { BadRequestError } from "@/lib/content-types"
import { db } from "@/lib/db"
import { toPillarDTO } from "@/lib/social"
import { fail, handleError, readJson, requireSession } from "@/lib/social-api"
import { MAX_PILLAR_DESCRIPTION, MAX_PILLAR_NAME, isHexColor } from "@/lib/social-types"

type Ctx = { params: Promise<{ id: string }> }

/** Update a pillar's name, description or colour. Only the fields sent change. */
export async function PUT(request: Request, { params }: Ctx) {
  const denied = await requireSession()
  if (denied) return denied
  try {
    const { id } = await params
    const b = await readJson(request)
    const row = await db.contentPillar.findUnique({ where: { id } })
    if (!row) return fail("That pillar no longer exists.", 404)

    const data: { name?: string; description?: string | null; color?: string } = {}
    if (b.name !== undefined) {
      const name = typeof b.name === "string" ? b.name.trim() : ""
      if (!name) throw new BadRequestError("Give the pillar a name.")
      if (name.length > MAX_PILLAR_NAME) throw new BadRequestError(`Keep the pillar name under ${MAX_PILLAR_NAME} characters.`)
      const others = await db.contentPillar.findMany({ where: { clientId: row.clientId, id: { not: id } }, select: { name: true } })
      if (others.some((p) => p.name.toLowerCase() === name.toLowerCase())) return fail(`There is already a pillar called "${name}".`, 409)
      data.name = name
    }
    if (b.description !== undefined) {
      const description = typeof b.description === "string" ? b.description.trim() : ""
      if (description.length > MAX_PILLAR_DESCRIPTION) throw new BadRequestError(`Keep the description under ${MAX_PILLAR_DESCRIPTION} characters.`)
      data.description = description || null
    }
    if (b.color !== undefined) {
      if (!isHexColor(b.color)) throw new BadRequestError("Use a hex colour like #0f766e.")
      data.color = b.color
    }
    if (!Object.keys(data).length) throw new BadRequestError("Nothing to update.")

    const updated = await db.contentPillar.update({ where: { id }, data, include: { _count: { select: { posts: true } } } })
    return NextResponse.json({ pillar: toPillarDTO(updated, updated._count.posts) })
  } catch (error) {
    return handleError(error, "social/pillars/put")
  }
}

/** Delete a pillar. Posts that used it stay, shown as "No pillar". */
export async function DELETE(_request: Request, { params }: Ctx) {
  const denied = await requireSession()
  if (denied) return denied
  try {
    const { id } = await params
    await db.contentPillar.deleteMany({ where: { id } })
    return NextResponse.json({ ok: true })
  } catch (error) {
    return handleError(error, "social/pillars/delete")
  }
}
