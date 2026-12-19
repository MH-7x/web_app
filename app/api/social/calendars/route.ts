import { NextResponse } from "next/server"

import { listCalendars } from "@/lib/social"
import { handleError, requireSession } from "@/lib/social-api"

/** List social calendars (all clients, or filtered by `?clientId=X`), newest first, with post counts. */
export async function GET(request: Request) {
  const denied = await requireSession()
  if (denied) return denied
  try {
    const clientId = new URL(request.url).searchParams.get("clientId")?.trim() || undefined
    return NextResponse.json({ calendars: await listCalendars(clientId) })
  } catch (error) {
    return handleError(error, "social/calendars")
  }
}
