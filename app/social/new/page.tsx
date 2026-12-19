import type { Metadata } from "next"
import { cookies } from "next/headers"
import { connection } from "next/server"
import { Suspense } from "react"

import { GeminiKeyBanner } from "@/components/gemini-key-banner"
import { FormSkeleton } from "@/components/skeletons"
import { NewCalendarWizard, type WizardClientOption } from "@/components/social/new-calendar-wizard"
import { asRecord } from "@/lib/client-schema"
import { ACTIVE_CLIENT_COOKIE, DEFAULT_CATEGORY, isCategory, type ClientCategory } from "@/lib/constants"
import { db } from "@/lib/db"
import { dateKey } from "@/lib/gbp-posts-types"

export const metadata: Metadata = { title: "New Social Calendar" }

export default function NewSocialCalendarPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Suspense fallback={null}>
        <GeminiKeyBanner />
      </Suspense>
      <Suspense fallback={<FormSkeleton />}>
        <LoadedWizard />
      </Suspense>
    </div>
  )
}

async function LoadedWizard() {
  await connection()
  const [jar, rows] = await Promise.all([
    cookies(),
    db.client.findMany({
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        nameAr: true,
        category: true,
        emirate: true,
        phone: true,
        whatsapp: true,
        website: true,
        brandColors: true,
      },
    }),
  ])

  const clients: WizardClientOption[] = rows.map((c) => {
    const colors = asRecord(c.brandColors)
    return {
      id: c.id,
      name: c.name,
      nameAr: c.nameAr,
      category: (isCategory(c.category) ? c.category : DEFAULT_CATEGORY) as ClientCategory,
      emirate: c.emirate,
      phone: c.phone,
      whatsapp: c.whatsapp,
      website: c.website,
      primaryColor: typeof colors.primary === "string" ? colors.primary : null,
      secondaryColor: typeof colors.secondary === "string" ? colors.secondary : null,
    }
  })

  const activeClientId = jar.get(ACTIVE_CLIENT_COOKIE)?.value
  return <NewCalendarWizard clients={clients} defaultClientId={activeClientId} today={dateKey(new Date())} />
}
