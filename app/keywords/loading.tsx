import { KeywordsSkeleton, PageSkeleton } from "@/components/skeletons"

export default function Loading() {
  return (
    <PageSkeleton>
      <KeywordsSkeleton />
    </PageSkeleton>
  )
}
