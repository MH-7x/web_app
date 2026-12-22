import { AuditSkeleton, PageSkeleton } from "@/components/skeletons"

export default function Loading() {
  return (
    <PageSkeleton>
      <AuditSkeleton />
    </PageSkeleton>
  )
}
