import { CardListSkeleton, PageSkeleton } from "@/components/skeletons"

export default function Loading() {
  return (
    <PageSkeleton action>
      <CardListSkeleton />
    </PageSkeleton>
  )
}
