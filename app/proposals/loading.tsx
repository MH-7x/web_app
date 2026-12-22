import { PageSkeleton, ProposalsSkeleton } from "@/components/skeletons"

export default function Loading() {
  return (
    <PageSkeleton action>
      <ProposalsSkeleton />
    </PageSkeleton>
  )
}
