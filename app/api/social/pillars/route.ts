import { NextResponse } from "next/server"

import { BadRequestError } from "@/lib/content-types"
import { db } from "@/lib/db"
import { listPillars, toPillarDTO } from "@/lib/social"
import { fail, handleError, readJson, requireSession } from "@/lib/social-api"
import { MAX_PILLAR_DESCRIPTION, MAX_PILLAR_NAME, PILLAR_COLORS, isHexColor } from "@/lib/social-types"

/** A client's content pillars, with how many posts use each. Query: clientId. */
export async function GET(request: Request) {
  const denied = await requireSession()
  if (denied) return denied
  try {
    const clientId = new URL(request.url).searchParams.get("clientId") ?? ""
    if (!clientId) throw new BadRequestError("Choose a client first.")
    return NextResponse.json({ pillars: await listPillars(clientId) })
  } catch (error) {
    return handleError(error, "social/pillars")
  }
}

/** Create a pillar: {clientId, name, description?, color?}. Names are unique per client, ignoring case. */
export async function POST(request: Request) {
  const denied = await requireSession()
  if (denied) return denied
  try {
    const b = await readJson(request)
    const clientId = typeof b.clientId === "string" ? b.clientId : ""
    const name = typeof b.name === "string" ? b.name.trim() : ""
    if (!clientId) throw new BadRequestError("Choose a client first.")
    if (!name) throw new BadRequestError("Give the pillar a name.")
    if (name.length > MAX_PILLAR_NAME) throw new BadRequestError(`Keep the pillar name under ${MAX_PILLAR_NAME} characters.`)
    const description = typeof b.description === "string" ? b.description.trim() : ""
    if (description.length > MAX_PILLAR_DESCRIPTION) throw new BadRequestError(`Keep the description under ${MAX_PILLAR_DESCRIPTION} characters.`)
    if (b.color !== undefined && b.color !== null && b.color !== "" && !isHexColor(b.color)) throw new BadRequestError("Use a hex colour like #0f766e.")

    if (!(await db.client.findUnique({ where: { id: clientId }, select: { id: true } }))) return fail("That client no longer exists.", 404)
    const existing = await db.contentPillar.findMany({ where: { clientId }, select: { name: true } })
    if (existing.some((p) => p.name.toLowerCase() === name.toLowerCase())) return fail(`There is already a pillar called "${name}".`, 409)

    const row = await db.contentPillar.create({
      data: { clientId, name, description: description || null, color: typeof b.color === "string" && b.color ? b.color : PILLAR_COLORS[existing.length % PILLAR_COLORS.length] },
    })
    return NextResponse.json({ pillar: toPillarDTO(row, 0) }, { status: 201 })
  } catch (error) {
    return handleError(error, "social/pillars")
  }
}
