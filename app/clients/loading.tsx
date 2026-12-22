import { ClientsSkeleton, PageSkeleton } from "@/components/skeletons"

export default function Loading() {
  return (
    <PageSkeleton action>
      <ClientsSkeleton />
    </PageSkeleton>
  )
}
