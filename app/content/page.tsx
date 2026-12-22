import { GeminiKeyBanner } from "@/components/gemini-key-banner"
import type { Metadata } from "next"
import { cookies } from "next/headers"
import { Suspense } from "react"

import { WorkspaceSkeleton } from "@/components/skeletons"
import { ContentWorkspace } from "@/components/content/workspace"
import { PageHeader } from "@/components/page-header"
import { SelectClient } from "@/components/select-client"
import { getClient } from "@/lib/clients"
import { ACTIVE_CLIENT_COOKIE } from "@/lib/constants"
import { isLive } from "@/lib/live"

export const metadata: Metadata = { title: "Content" }

export default function ContentPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-4 md:space-y-6">
      <PageHeader title="Content" description="Listings, FAQs, blog posts, meta tags and landing pages" />
      <Suspense fallback={null}>
        <GeminiKeyBanner />
      </Suspense>
      <Suspense fallback={<WorkspaceSkeleton />}>
        <ActiveClientWorkspace />
      </Suspense>
    </div>
  )
}

async function ActiveClientWorkspace() {
  const id = (await cookies()).get(ACTIVE_CLIENT_COOKIE)?.value
  const client = id ? await getClient(id) : null

  if (!client) return <SelectClient description="Content is written from the client's profile." />

  // key resets every tab's output when the active client changes
  return (
    <ContentWorkspace
      key={client.id}
      landingPageDisabled={isLive()}
      client={{
        id: client.id,
        name: client.name,
        slug: client.slug,
        emirate: client.emirate,
        emirates: [client.emirate, ...client.emiratesServed],
        areas: client.areas,
        services: client.services,
        phone: client.phone,
        whatsapp: client.whatsapp,
        primaryColor: client.primaryColor ?? "#FF6B35",
        hasCompanyProfile: client.companyProfile.trim().length > 0,
      }}
    />
  )
}
