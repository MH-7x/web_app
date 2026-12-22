import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"

import { PageHeader } from "@/components/page-header"
import { ProjectForm } from "@/components/proposals/project-form"
import { FormSkeleton } from "@/components/skeletons"
import { getProject } from "@/lib/proposals"

export const metadata: Metadata = { title: "Edit proposal" }

export default function EditProjectPage(props: PageProps<"/proposals/[id]/edit">) {
  return (
    <div className="mx-auto max-w-4xl space-y-4 md:space-y-6">
      <PageHeader title="Edit proposal" description="Regenerate afterwards to update the text" />
      <Suspense fallback={<FormSkeleton />}>
        <Loaded params={props.params} />
      </Suspense>
    </div>
  )
}

async function Loaded({ params }: { params: PageProps<"/proposals/[id]/edit">["params"] }) {
  await connection()
  const project = await getProject((await params).id)
  if (!project) notFound()
  return <ProjectForm mode="edit" projectId={project.id} initial={project} />
}
