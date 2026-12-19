import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"

import { TableSkeleton } from "@/components/skeletons"
import { CalendarDetail } from "@/components/social/calendar-detail"
import { getCalendarDetail } from "@/lib/social"

export const metadata: Metadata = { title: "Calendar Details" }

export default function SocialCalendarDetailPage(props: PageProps<"/social/[id]">) {
  return (
    <div className="mx-auto max-w-5xl space-y-5">
      <Suspense fallback={<TableSkeleton rows={8} />}>
        <LoadedCalendar params={props.params} />
      </Suspense>
    </div>
  )
}

async function LoadedCalendar({ params }: { params: PageProps<"/social/[id]">["params"] }) {
  await connection()
  const { id } = await params
  const detail = await getCalendarDetail(id)
  if (!detail) notFound()
  return <CalendarDetail key={detail.calendar.id} initialCalendar={detail.calendar} initialPosts={detail.posts} />
}
