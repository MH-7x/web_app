import { GeminiKeyBanner } from "@/components/gemini-key-banner"
import type { Metadata } from "next"
import { cookies } from "next/headers"
import { Suspense } from "react"

import { PageHeader } from "@/components/page-header"
import { HumanizerSkeleton } from "@/components/skeletons"
import { HumanizerWorkspace } from "@/components/humanizer/workspace"
import { getClientOptions } from "@/lib/clients"
import { ACTIVE_CLIENT_COOKIE } from "@/lib/constants"

export const metadata: Metadata = { title: "Humanizer" }

export default function HumanizerPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-4 md:space-y-6">
      <PageHeader title="Content Humanizer" description="Remove AI patterns from your content" />
      <Suspense fallback={null}>
        <GeminiKeyBanner />
      </Suspense>
      <Suspense fallback={<HumanizerSkeleton />}>
        <ActiveClientHumanizer />
      </Suspense>
    </div>
  )
}

async function ActiveClientHumanizer() {
  const id = (await cookies()).get(ACTIVE_CLIENT_COOKIE)?.value
  const client = id ? (await getClientOptions()).find((c) => c.id === id) : undefined
  return <HumanizerWorkspace key={client?.id ?? "none"} client={client ? { id: client.id, name: client.name } : null} />
}
