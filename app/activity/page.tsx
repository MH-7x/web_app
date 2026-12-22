import { Activity } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { connection } from "next/server"
import { Suspense } from "react"

import { ActivityList } from "@/components/dashboard/activity-list"
import { EmptyState } from "@/components/empty-state"
import { PageHeader } from "@/components/page-header"
import { TableSkeleton } from "@/components/skeletons"
import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { getRecentActivity } from "@/lib/activity"

export const metadata: Metadata = { title: "Activity" }

export default function ActivityPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-4 md:space-y-6">
      <PageHeader title="Activity" description="The latest content, posts, calendars, audits and proposals across all clients" />
      <Suspense fallback={<TableSkeleton rows={8} />}>
        <Feed />
      </Suspense>
    </div>
  )
}

async function Feed() {
  await connection()
  const items = await getRecentActivity(50)

  if (items.length === 0) {
    return (
      <EmptyState icon={Activity} title="No activity yet" description="Content, posts, audits and proposals show up here as they are made.">
        <Link href="/content" className={buttonVariants()}>
          Generate content
        </Link>
      </EmptyState>
    )
  }

  return (
    <Card className="px-4 py-1 md:px-6">
      <ActivityList items={items} now={new Date()} />
    </Card>
  )
}
