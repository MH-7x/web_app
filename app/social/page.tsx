import { Plus } from "lucide-react"
import type { Metadata } from "next"
import { cookies } from "next/headers"
import Link from "next/link"
import { connection } from "next/server"
import { Suspense } from "react"

import { GeminiKeyBanner } from "@/components/gemini-key-banner"
import { PageHeader } from "@/components/page-header"
import { CardListSkeleton } from "@/components/skeletons"
import { CalendarList } from "@/components/social/calendar-list"
import { buttonVariants } from "@/components/ui/button"
import { getClientOptions } from "@/lib/clients"
import { ACTIVE_CLIENT_COOKIE } from "@/lib/constants"
import { listCalendars } from "@/lib/social"

export const metadata: Metadata = { title: "Social Calendar" }

export default function SocialPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-4 md:space-y-6">
      <PageHeader title="Social Calendars" description="Plan and manage social media content">
        <Link href="/social/new" className={buttonVariants()}>
          <Plus /> New calendar
        </Link>
      </PageHeader>

      <Suspense fallback={null}>
        <GeminiKeyBanner />
      </Suspense>

      <Suspense fallback={<CardListSkeleton />}>
        <LoadedCalendarList />
      </Suspense>
    </div>
  )
}

async function LoadedCalendarList() {
  await connection()
  const [jar, clients, calendars] = await Promise.all([cookies(), getClientOptions(), listCalendars()])
  const cookieClientId = jar.get(ACTIVE_CLIENT_COOKIE)?.value ?? ""
  // Only pre-filter if the active client actually has calendars; otherwise show all so the user sees everything immediately
  const hasForActive = cookieClientId && calendars.some((c) => c.clientId === cookieClientId)

  return (
    <CalendarList
      initialCalendars={calendars}
      clients={clients.map((c) => ({ id: c.id, name: c.name }))}
      defaultClientId={hasForActive ? cookieClientId : ""}
    />
  )
}
