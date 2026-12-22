import { PageSkeleton, WorkspaceSkeleton } from "@/components/skeletons"

export default function Loading() {
  return (
    <PageSkeleton>
      <WorkspaceSkeleton />
    </PageSkeleton>
  )
}
