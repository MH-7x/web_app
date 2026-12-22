import { Activity, ArrowRight, ArrowUp, CalendarDays, FileSignature, Plus, Sparkles, TrendingUp, Wand2 } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { connection } from "next/server"
import { Suspense } from "react"

import { ActivityList } from "@/components/dashboard/activity-list"
import { ContentChart } from "@/components/dashboard/content-chart"
import { EmptyState } from "@/components/empty-state"
import { PageHeader } from "@/components/page-header"
import { DashboardSkeleton } from "@/components/skeletons"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getRecentActivity } from "@/lib/activity"
import { getDashboardData, longDate } from "@/lib/dashboard"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Dashboard" }

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <Dashboard />
    </Suspense>
  )
}

const QUICK_ACTIONS = [
  { href: "/gbp-posts", title: "Generate GBP posts", icon: CalendarDays },
  { href: "/social/new", title: "New social calendar", icon: Sparkles },
  { href: "/proposals/new", title: "Create proposal", icon: FileSignature },
  { href: "/seo", title: "Run SEO audit", icon: TrendingUp },
  { href: "/humanizer", title: "Humanize content", icon: Wand2 },
]

async function Dashboard() {
  await connection()
  const now = new Date()
  const [data, activity] = await Promise.all([getDashboardData(now), getRecentActivity(8)])

  return (
    <div className="mx-auto max-w-6xl space-y-4 md:space-y-6">
      <PageHeader title="Dashboard" description={longDate(now)}>
        <Link href="/clients/new" className={buttonVariants()}>
          <Plus /> New client
        </Link>
      </PageHeader>

      <section aria-label="Key numbers" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat accent href="/clients" label="Total clients" value={data.clients} up={data.newClients > 0} note={data.newClients > 0 ? `${data.newClients} new this month` : "No new clients this month"} />
        <Stat href="/content" label="Content generated" value={data.thisMonth} note={`This month · ${data.total} all time`} />
        <Stat href="/reviews?status=none" label="Pending reviews" value={data.pendingReviews} attention={data.pendingReviews > 0} note={data.pendingReviews > 0 ? "Need a reply" : "All answered"} />
        <Stat href="/social" label="Active calendars" value={data.activeCalendars} note="Running now or scheduled" />
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <ContentChart series={data.series} />
        <Card>
          <CardHeader>
            <CardTitle>Quick actions</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-1">
              {QUICK_ACTIONS.map(({ href, title, icon: Icon }) => (
                <li key={href}>
                  <Link href={href} className="group flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors hover:bg-primary-light hover:text-primary">
                    <Icon aria-hidden className="size-5 text-muted-foreground group-hover:text-primary" />
                    <span className="flex-1">{title}</span>
                    <ArrowRight aria-hidden className="size-4" />
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="min-w-0 lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent activity</CardTitle>
            <Link href="/activity" className="flex min-h-10 items-center gap-1 text-sm font-medium text-primary hover:underline">
              See all <ArrowRight aria-hidden className="size-4" />
            </Link>
          </CardHeader>
          <CardContent>
            {activity.length === 0 ? (
              <EmptyState icon={Activity} title="No activity yet" description="Content, posts, audits and proposals show up here as they are made." className="border-0 py-8">
                <Link href="/content" className={buttonVariants()}>
                  Generate content
                </Link>
              </EmptyState>
            ) : (
              <ActivityList items={activity} now={now} />
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Needs attention</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="divide-y divide-border">
              <Row href="/reviews?rating=negative&status=none" label="Negative reviews without a reply" value={data.negativeReviews} attention={data.negativeReviews > 0} />
              <Row href="/citations" label="Listings with wrong details" value={data.napIssues} attention={data.napIssues > 0} />
              <Row href="/clients" label="Clients with no content in 30 days" value={data.idle} attention={data.idle > 0} />
              <Row href="/clients" label="Average onboarding progress" value={`${data.onboardingAverage}%`} />
              {data.topClient?.client && <Row href={`/clients/${data.topClient.client.id}`} label={`Most active: ${data.topClient.client.name}`} value={data.topClient.count} />}
            </dl>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function Stat({ label, value, note, href, accent, up, attention }: { label: string; value: number; note: string; href: string; accent?: boolean; up?: boolean; attention?: boolean }) {
  return (
    <Link href={href} className={cn("block rounded-xl border p-4 transition-colors duration-150 hover:border-border-hover md:p-6", accent ? "border-primary/20 bg-primary-light" : "border-border bg-card")}>
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-2 text-2xl font-bold tracking-tight tabular-nums md:text-3xl">{value.toLocaleString()}</p>
      <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
        {up && <ArrowUp aria-hidden className="size-4 text-success" />}
        {attention && <span aria-hidden className="size-2 rounded-full bg-primary" />}
        {note}
      </p>
    </Link>
  )
}

function Row({ href, label, value, attention }: { href: string; label: string; value: number | string; attention?: boolean }) {
  return (
    <div className="relative flex min-h-11 items-center justify-between gap-3 py-2">
      <dt className="min-w-0 text-sm text-muted-foreground">
        {/* the link covers the whole row */}
        <Link href={href} className="after:absolute after:inset-0 hover:text-primary">
          {label}
        </Link>
      </dt>
      <dd className="flex items-center gap-2 text-sm font-semibold tabular-nums">
        {attention && <span aria-hidden className="size-2 rounded-full bg-primary" />}
        {value}
      </dd>
    </div>
  )
}
