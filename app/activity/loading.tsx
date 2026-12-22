import { PageSkeleton, TableSkeleton } from "@/components/skeletons"

export default function Loading() {
  return (
    <PageSkeleton className="max-w-4xl">
      <TableSkeleton rows={8} />
    </PageSkeleton>
  )
}
