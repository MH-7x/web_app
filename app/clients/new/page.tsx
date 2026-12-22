import type { Metadata } from "next"

import { ClientForm } from "@/components/client-form"
import { PageHeader } from "@/components/page-header"

export const metadata: Metadata = { title: "Add Client" }

export default function NewClientPage() {
  return (
    <div className="mx-auto max-w-160 space-y-4 md:space-y-6">
      <PageHeader title="New client" description="Company details, brand and starter content" />
      <ClientForm mode="create" />
    </div>
  )
}
