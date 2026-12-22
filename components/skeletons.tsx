import { cn } from "@/lib/utils"

/** Placeholder shapes shown while a page's data loads. Server-safe, no client JS. */

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("animate-pulse rounded-lg bg-muted", className)} />
}

function Panel({ className, children }: { className?: string; children?: React.ReactNode }) {
  return (
    <div aria-hidden className={cn("rounded-xl border border-border bg-card", !children && "animate-pulse", className)}>
      {children}
    </div>
  )
}

const Wrap = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div role="status" aria-label="Loading" className={cn("mx-auto space-y-4 md:space-y-6", className)}>
    {children}
  </div>
)

/** A card holding a heading line and a few text lines. */
function TextPanel({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <Panel className={cn("space-y-3 p-4 md:p-6", className)}>
      <Skeleton className="h-4 w-1/3" />
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} className={cn("h-3", i === lines - 1 ? "w-2/3" : "w-full")} />
      ))}
    </Panel>
  )
}

/** Title, one line of description and, on most pages, the primary button. */
function HeaderSkeleton({ action }: { action?: boolean }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="space-y-2">
        <Skeleton className="h-7 w-40" />
        <Skeleton className="h-4 w-56" />
      </div>
      {action && <Skeleton className="h-10 w-36" />}
    </div>
  )
}

/** A whole page while its route loads: header plus the shape of its body. */
export function PageSkeleton({ action, className = "max-w-6xl", children }: { action?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <div aria-busy="true" className={cn("mx-auto space-y-4 md:space-y-6", className)}>
      <HeaderSkeleton action={action} />
      {children}
    </div>
  )
}

function TabsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="flex gap-4 overflow-hidden border-b border-border pb-3">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className="h-5 w-24 shrink-0" />
      ))}
    </div>
  )
}

function ChipsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="flex flex-wrap gap-2">
      {Array.from({ length: count }, (_, i) => (
        <Skeleton key={i} className="h-10 w-20" />
      ))}
    </div>
  )
}

/** Search box beside its filters, as above a list. */
export function FiltersSkeleton() {
  return (
    <div className="flex flex-col gap-2 sm:flex-row">
      <Skeleton className="h-10 w-full sm:max-w-sm" />
      <Skeleton className="h-10 w-full sm:w-40" />
      <Skeleton className="h-10 w-full sm:w-40" />
    </div>
  )
}

/** Content, Ads: client selector, tabs, then a form card beside the output area. */
export function WorkspaceSkeleton() {
  return (
    <Wrap>
      <Panel className="h-16" />
      <TabsSkeleton count={5} />
      <div className="grid gap-4 lg:grid-cols-[22rem_1fr]">
        <Panel className="space-y-4 p-4 md:p-6">
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-10 w-full" />
          <Skeleton className="h-4 w-1/3" />
          <ChipsSkeleton count={4} />
          <Skeleton className="h-10 w-full" />
        </Panel>
        <Panel className="min-h-80" />
      </div>
    </Wrap>
  )
}

export function DashboardSkeleton() {
  return (
    <PageSkeleton>
      <div role="status" aria-label="Loading" className="space-y-4 md:space-y-6">
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Panel key={i} className="h-32" />
          ))}
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <Panel className="h-64 md:h-80 lg:col-span-2" />
          <TextPanel lines={5} />
        </div>
        <div className="grid gap-4 lg:grid-cols-3">
          <TextPanel lines={6} className="lg:col-span-2" />
          <TextPanel lines={3} />
        </div>
      </div>
    </PageSkeleton>
  )
}

export function TableSkeleton({ rows = 6 }: { rows?: number }) {
  return (
    <Panel className="overflow-hidden">
      <div className="h-11 animate-pulse bg-surface-raised" />
      <div className="animate-pulse divide-y divide-border">
        {Array.from({ length: rows }, (_, i) => (
          <div key={i} className="flex items-center gap-4 p-4">
            <Skeleton className="size-8 shrink-0" />
            <Skeleton className="h-3.5 w-1/4" />
            <Skeleton className="h-3.5 flex-1" />
            <Skeleton className="h-6 w-16 rounded-full" />
          </div>
        ))}
      </div>
    </Panel>
  )
}

export function ClientsSkeleton() {
  return (
    <Wrap className="max-w-6xl">
      <FiltersSkeleton />
      <TableSkeleton rows={8} />
    </Wrap>
  )
}

export function ClientDetailSkeleton() {
  return (
    <Wrap className="max-w-6xl">
      <div className="flex items-center gap-4">
        <Skeleton className="size-14 shrink-0 rounded-xl" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-6 w-56 max-w-full" />
          <Skeleton className="h-4 w-40" />
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2 md:gap-4">
        {Array.from({ length: 3 }, (_, i) => (
          <Panel key={i} className="h-24" />
        ))}
      </div>
      <TabsSkeleton count={5} />
      <div className="grid gap-4 lg:grid-cols-3">
        <TextPanel lines={6} className="lg:col-span-2" />
        <TextPanel lines={5} />
      </div>
    </Wrap>
  )
}

/** A stepper card above the fields. */
export function FormSkeleton() {
  return (
    <Wrap className="max-w-4xl">
      <Panel className="h-24" />
      <Panel className="space-y-5 p-4 md:p-6">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="space-y-2">
            <Skeleton className="h-3.5 w-40" />
            <Skeleton className="h-10 w-full" />
          </div>
        ))}
      </Panel>
      <div className="flex justify-end gap-2">
        <Skeleton className="h-10 w-24" />
        <Skeleton className="h-10 w-24" />
      </div>
    </Wrap>
  )
}

/** GBP posts: toolbar, the posts table and the two cards under it. */
export function CalendarSkeleton() {
  return (
    <Wrap className="max-w-6xl">
      <Panel className="h-20" />
      <TableSkeleton rows={6} />
      <div className="grid gap-4 md:grid-cols-2">
        <TextPanel lines={3} />
        <TextPanel lines={3} />
      </div>
    </Wrap>
  )
}

export function CardListSkeleton({ rows = 3 }: { rows?: number }) {
  return (
    <Wrap className="max-w-6xl">
      {Array.from({ length: rows }, (_, i) => (
        <TextPanel key={i} lines={2} />
      ))}
    </Wrap>
  )
}

export function AuditSkeleton() {
  return (
    <Wrap className="max-w-6xl">
      <Panel className="h-24" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Panel key={i} className="h-36" />
        ))}
      </div>
      <TableSkeleton rows={4} />
    </Wrap>
  )
}

export function ReviewsSkeleton() {
  return (
    <Wrap className="max-w-6xl">
      <div className="grid grid-cols-3 gap-2 md:gap-4">
        {Array.from({ length: 3 }, (_, i) => (
          <Panel key={i} className="h-24" />
        ))}
      </div>
      <FiltersSkeleton />
      <TextPanel lines={3} />
      <TextPanel lines={3} />
    </Wrap>
  )
}

export function SettingsSkeleton() {
  return (
    <Wrap className="max-w-6xl">
      <TabsSkeleton count={5} />
      <TextPanel lines={2} className="max-w-2xl" />
      <TextPanel lines={6} className="max-w-2xl" />
    </Wrap>
  )
}

export function HumanizerSkeleton() {
  return (
    <Wrap className="max-w-6xl">
      <TabsSkeleton count={2} />
      <ChipsSkeleton count={4} />
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel className="h-64" />
        <Panel className="h-64" />
      </div>
    </Wrap>
  )
}

export function KeywordsSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="grid gap-4 md:grid-cols-[240px_1fr]">
      <div className="space-y-3">
        <Skeleton className="h-10 w-full" />
        <TextPanel lines={5} />
      </div>
      <div className="min-w-0 space-y-4">
        <Panel className="h-20" />
        <TableSkeleton rows={6} />
      </div>
    </div>
  )
}

export function ProposalsSkeleton() {
  return (
    <Wrap className="max-w-6xl">
      <ChipsSkeleton count={5} />
      <TableSkeleton rows={5} />
    </Wrap>
  )
}

export function ProposalSkeleton() {
  return (
    <PageSkeleton action>
      <div role="status" aria-label="Loading" className="space-y-4">
        <Panel className="h-20" />
        <Panel className="h-96" />
      </div>
    </PageSkeleton>
  )
}

export function AuthSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="flex min-h-screen items-center justify-center p-4">
      <Panel className="w-full max-w-sm space-y-4 p-6">
        <Skeleton className="mx-auto size-12" />
        <Skeleton className="mx-auto h-6 w-48" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </Panel>
    </div>
  )
}

export function DocumentSkeleton() {
  return (
    <div role="status" aria-label="Loading" className="mx-auto w-full max-w-3xl px-4 py-10">
      <TextPanel lines={8} />
    </div>
  )
}
