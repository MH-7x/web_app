import { GeminiKeyBanner } from "@/components/gemini-key-banner"
import type { Metadata } from "next"
import { cookies } from "next/headers"
import { connection } from "next/server"
import { Suspense } from "react"

import { CalendarSkeleton } from "@/components/skeletons"
import { CalendarWorkspace } from "@/components/gbp/calendar-workspace"
import { PageHeader } from "@/components/page-header"
import { SelectClient } from "@/components/select-client"
import { formatPhone } from "@/lib/client-schema"
import { getClient } from "@/lib/clients"
import { ACTIVE_CLIENT_COOKIE } from "@/lib/constants"
import { getConnectionSummary } from "@/lib/gbp-api"
import { getActiveGbpJob } from "@/lib/gbp-jobs"
import { listPostsForMonth, listWizardClients } from "@/lib/gbp-posts"
import { dateKey, isMonthKey } from "@/lib/gbp-posts-types"
import { isLive } from "@/lib/live"

export const metadata: Metadata = { title: "GBP Posts" }

export default function GbpPostsPage(props: PageProps<"/gbp-posts">) {
  return (
    <div className="mx-auto max-w-6xl space-y-4 md:space-y-6">
      <PageHeader title="GBP Posts" description="Plan and approve Google Business Profile posts" />
      <Suspense fallback={null}>
        <GeminiKeyBanner />
      </Suspense>
      <Suspense fallback={<CalendarSkeleton />}>
        <ActiveClientPosts searchParams={props.searchParams} />
      </Suspense>
    </div>
  )
}

async function ActiveClientPosts({ searchParams }: { searchParams: PageProps<"/gbp-posts">["searchParams"] }) {
  await connection()
  const [sp, jar] = await Promise.all([searchParams, cookies()])
  const today = dateKey(new Date())
  const asked = Array.isArray(sp.month) ? sp.month[0] : sp.month
  const month = asked && isMonthKey(asked) ? asked : today.slice(0, 7)

  const id = jar.get(ACTIVE_CLIENT_COOKIE)?.value
  const client = id ? await getClient(id) : null

  if (!client) return <SelectClient description="Each client has their own posting calendar." />

  const [posts, wizardClients, gbp] = await Promise.all([listPostsForMonth(client.id, month), listWizardClients(), getConnectionSummary(client.id)])
  return (
    <CalendarWorkspace
      key={`${client.id}-${month}`}
      client={{ id: client.id, name: client.name, emirate: client.emirate, phone: formatPhone(client.phone), primaryColor: client.primaryColor, gbpLocation: gbp.connected ? gbp.locationName : null }}
      month={month}
      today={today}
      posts={posts}
      wizardClients={wizardClients}
      activeJob={getActiveGbpJob(client.id)}
      generationDisabled={isLive()}
    />
  )
}
