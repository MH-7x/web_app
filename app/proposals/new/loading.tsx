import { FormSkeleton, PageSkeleton } from "@/components/skeletons"

export default function Loading() {
  return (
    <PageSkeleton className="max-w-4xl">
      <FormSkeleton />
    </PageSkeleton>
  )
}
