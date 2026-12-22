import { PageSkeleton, SettingsSkeleton } from "@/components/skeletons"

export default function Loading() {
  return (
    <PageSkeleton>
      <SettingsSkeleton />
    </PageSkeleton>
  )
}
