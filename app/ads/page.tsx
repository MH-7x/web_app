import { GeminiKeyBanner } from "@/components/gemini-key-banner"
import type { Metadata } from "next"
import { cookies } from "next/headers"
import { Suspense } from "react"

import { WorkspaceSkeleton } from "@/components/skeletons"
import { AdsWorkspace } from "@/components/ads/workspace"
import { PageHeader } from "@/components/page-header"
import { SelectClient } from "@/components/select-client"
import { clientEmirates } from "@/lib/ads-api"
import { getClient } from "@/lib/clients"
import { ACTIVE_CLIENT_COOKIE } from "@/lib/constants"

export const metadata: Metadata = { title: "Facebook Ads" }

export default function AdsPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-4 md:space-y-6">
      <PageHeader title="Facebook Ads" description="Ad copy for Facebook and Instagram" />
      <Suspense fallback={null}>
        <GeminiKeyBanner />
      </Suspense>
      <Suspense fallback={<WorkspaceSkeleton />}>
        <ActiveClientAds />
      </Suspense>
    </div>
  )
}

async function ActiveClientAds() {
  const id = (await cookies()).get(ACTIVE_CLIENT_COOKIE)?.value
  const client = id ? await getClient(id) : null

  if (!client) return <SelectClient description="Ads are written from the client's profile." />

  return (
    <AdsWorkspace
      key={client.id}
      client={{ id: client.id, name: client.name, slug: client.slug, emirate: client.emirate, emirates: clientEmirates(client), website: client.website }}
    />
  )
}
