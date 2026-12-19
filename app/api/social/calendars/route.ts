import { NextResponse } from "next/server"

import { BadRequestError } from "@/lib/content-types"
import { listCalendars } from "@/lib/social"
import { handleError, requireSession } from "@/lib/social-api"

/** A client's calendars, newest first, with post counts per status. Query: clientId. Calendars are created by POST /api/social/generate. */
export async function GET(request: Request) {
  const denied = await requireSession()
  if (denied) return denied
  try {
    const clientId = new URL(request.url).searchParams.get("clientId") ?? ""
    if (!clientId) throw new BadRequestError("Choose a client first.")
    return NextResponse.json({ calendars: await listCalendars(clientId) })
  } catch (error) {
    return handleError(error, "social/calendars")
  }
}
