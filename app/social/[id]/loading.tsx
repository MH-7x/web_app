import { PageSkeleton, TableSkeleton } from "@/components/skeletons"

export default function Loading() {
  return (
    <PageSkeleton action className="max-w-5xl">
      <TableSkeleton rows={8} />
    </PageSkeleton>
  )
}
