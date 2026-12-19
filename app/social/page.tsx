import { Users } from "lucide-react"
import type { Metadata } from "next"
import { cookies } from "next/headers"
import Link from "next/link"
import { connection } from "next/server"
import { Suspense } from "react"

import { GeminiKeyBanner } from "@/components/gemini-key-banner"
import { CalendarSkeleton } from "@/components/skeletons"
import { SocialWorkspace } from "@/components/social/workspace"
import { buttonVariants } from "@/components/ui/button"
import { getClient } from "@/lib/clients"
import { ACTIVE_CLIENT_COOKIE } from "@/lib/constants"
import { dateKey } from "@/lib/gbp-posts-types"
import { isLive } from "@/lib/live"
import { getCalendarDetail, listCalendars, listPillars } from "@/lib/social"
import { getActiveSocialJob } from "@/lib/social-jobs"

export const metadata: Metadata = { title: "Social Calendar" }

export default function SocialPage(props: PageProps<"/social">) {
  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <h1 className="text-2xl font-semibold tracking-tight">Social Calendar</h1>
      <Suspense fallback={null}>
        <GeminiKeyBanner />
      </Suspense>
      <Suspense fallback={<CalendarSkeleton />}>
        <ActiveClientSocial searchParams={props.searchParams} />
      </Suspense>
    </div>
  )
}

async function ActiveClientSocial({ searchParams }: { searchParams: PageProps<"/social">["searchParams"] }) {
  await connection()
  const [sp, jar] = await Promise.all([searchParams, cookies()])
  const id = jar.get(ACTIVE_CLIENT_COOKIE)?.value
  const client = id ? await getClient(id) : null

  if (!client) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-xl bg-card px-6 py-20 text-center ring-1 ring-foreground/10">
        <Users className="size-8 text-muted-foreground/60" />
        <p className="font-medium">Select a client to see their social calendar</p>
        <p className="max-w-md text-sm text-muted-foreground">Select a client from the dropdown above to use this module. Each client has their own calendars and content pillars.</p>
        <Link href="/clients/new" className={buttonVariants({ variant: "outline", size: "lg" })}>
          Add a client
        </Link>
      </div>
    )
  }

  const [calendars, pillars] = await Promise.all([listCalendars(client.id), listPillars(client.id)])
  // ?calendar= picks one (only among this client's own calendars); otherwise the newest
  const asked = Array.isArray(sp.calendar) ? sp.calendar[0] : sp.calendar
  const calendarId = calendars.find((c) => c.id === asked)?.id ?? calendars[0]?.id
  const detail = calendarId ? await getCalendarDetail(calendarId) : null

  return (
    <SocialWorkspace
      key={client.id}
      client={{
        id: client.id,
        name: client.name,
        emirate: client.emirate,
        services: client.services,
        areas: client.areas,
        emiratesServed: client.emiratesServed,
        hasProfile: client.companyProfile.trim().length > 0,
      }}
      calendars={calendars}
      selected={detail}
      pillars={pillars}
      today={dateKey(new Date())}
      activeJob={getActiveSocialJob(client.id)}
      generationDisabled={isLive()}
    />
  )
}
