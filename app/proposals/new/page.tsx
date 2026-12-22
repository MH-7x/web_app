import type { Metadata } from "next"

import { PageHeader } from "@/components/page-header"
import { ProjectForm } from "@/components/proposals/project-form"

export const metadata: Metadata = { title: "New proposal" }

export default function NewProjectPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-4 md:space-y-6">
      <PageHeader title="New proposal" description="Nothing is sent to the client" />
      <ProjectForm mode="create" />
    </div>
  )
}
