import { PageSkeleton, ReviewsSkeleton } from "@/components/skeletons"

export default function Loading() {
  return (
    <PageSkeleton action>
      <ReviewsSkeleton />
    </PageSkeleton>
  )
}
