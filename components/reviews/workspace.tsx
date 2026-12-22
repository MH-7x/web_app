"use client"

import { MessageCircle, TriangleAlert, Users } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"

import { AddReviewDialog } from "@/components/reviews/add-review-dialog"
import { CategoryBadge } from "@/components/category-badge"
import { EmptyState } from "@/components/empty-state"
import { PageHeader } from "@/components/page-header"
import { Avatar, LanguageTag, ReplyStatusBadge, Stars } from "@/components/reviews/parts"
import { ReplyPanel } from "@/components/reviews/reply-panel"
import { Button, buttonVariants } from "@/components/ui/button"
import { Select } from "@/components/ui/input"
import { setActiveClientAction } from "@/lib/actions"
import type { RatingFilter, ReplyStatus, ReviewDTO, ReviewSummary } from "@/lib/reviews-types"
import { cn } from "@/lib/utils"

/** `clientId` comes from the top bar's client selector ("" for all clients); only rating and status live in the URL. */
export type ReviewFilterState = { clientId: string; rating: RatingFilter; status: ReplyStatus | "all" }
type ClientOption = { id: string; name: string }

const COLLAPSED_LENGTH = 220

function filterHref(next: ReviewFilterState) {
  const params = new URLSearchParams()
  if (next.rating !== "all") params.set("rating", next.rating)
  if (next.status !== "all") params.set("status", next.status)
  const query = params.toString()
  return query ? `/reviews?${query}` : "/reviews"
}

export function ReviewsWorkspace({
  reviews: initial,
  summary,
  clients,
  filters,
}: {
  reviews: ReviewDTO[]
  summary: ReviewSummary
  clients: ClientOption[]
  filters: ReviewFilterState
}) {
  const router = useRouter()
  const [reviews, setReviews] = useState(initial)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [navigating, startNavigation] = useTransition()

  // the server list changes after adding a review or a filter change; local edits (a saved draft) stay in `reviews` until then
  const [seen, setSeen] = useState(initial)
  if (seen !== initial) {
    setSeen(initial)
    setReviews(initial)
  }

  const selected = reviews.find((r) => r.id === selectedId) ?? null
  const filtered = filters.rating !== "all" || filters.status !== "all"

  function setFilter(patch: Partial<ReviewFilterState>) {
    setSelectedId(null)
    startNavigation(() => router.push(filterHref({ ...filters, ...patch })))
  }

  function setClient(id: string) {
    setSelectedId(null)
    startNavigation(async () => {
      await setActiveClientAction(id || null)
    })
  }

  function patchReview(id: string, patch: Partial<ReviewDTO>) {
    setReviews((list) => list.map((r) => (r.id === id ? { ...r, ...patch } : r)))
    // the banner count comes from the server
    router.refresh()
  }

  function removeReview(id: string) {
    setReviews((list) => list.filter((r) => r.id !== id))
    setSelectedId(null)
    router.refresh()
  }

  return (
    <div className="space-y-4 md:space-y-6">
      <PageHeader title="Reviews" description="Monitor and manage client reviews">
        <AddReviewDialog clients={clients} defaultClientId={filters.clientId} onAdded={(id) => { setSelectedId(id); router.refresh() }} onImported={() => router.refresh()} />
      </PageHeader>

      <dl className="grid grid-cols-3 gap-2 md:gap-4">
        <Stat label="Total reviews" value={summary.total.toLocaleString()} />
        <Stat label="Average rating" value={summary.average === null ? "–" : summary.average.toFixed(1)} />
        <Stat label="Response rate" value={summary.total === 0 ? "–" : `${Math.round((summary.replied / summary.total) * 100)}%`} />
      </dl>

      {summary.needsAttention > 0 && (
        <div role="status" className="flex flex-wrap items-center gap-3 rounded-xl bg-destructive/10 px-4 py-2 text-sm text-destructive">
          <TriangleAlert className="size-4 shrink-0" />
          <p className="flex-1 font-medium">
            {summary.needsAttention} negative {summary.needsAttention === 1 ? "review needs" : "reviews need"} a reply
          </p>
          <Button variant="ghost" onClick={() => setFilter({ rating: "negative", status: "none" })}>
            Show
          </Button>
        </div>
      )}

      <div className="grid grid-cols-2 items-center gap-2 md:flex" role="group" aria-label="Filter reviews">
        <Select aria-label="Client" value={filters.clientId} onChange={(e) => setClient(e.target.value)} className="col-span-2 md:w-56">
          <option value="">All clients</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
        <Select aria-label="Reply status" value={filters.status} onChange={(e) => setFilter({ status: e.target.value as ReviewFilterState["status"] })} className="md:w-44">
          <option value="all">All statuses</option>
          <option value="none">Needs reply</option>
          <option value="drafted">Draft ready</option>
          <option value="replied">Replied</option>
        </Select>
        <Select aria-label="Rating" value={filters.rating} onChange={(e) => setFilter({ rating: e.target.value as RatingFilter })} className="md:w-44">
          <option value="all">All ratings</option>
          <option value="positive">4 to 5 stars</option>
          <option value="negative">1 to 3 stars</option>
        </Select>
        {filtered && (
          <Button variant="ghost" onClick={() => setFilter({ rating: "all", status: "all" })}>
            Clear filters
          </Button>
        )}
        <p className="col-span-2 ms-auto text-sm text-muted-foreground tabular-nums" aria-live="polite">
          {reviews.length} {reviews.length === 1 ? "review" : "reviews"}
        </p>
      </div>

      {reviews.length === 0 ? (
        <Empty summary={summary} filtered={filtered} clients={clients} defaultClientId={filters.clientId} onAdded={(id) => { setSelectedId(id); router.refresh() }} onImported={() => router.refresh()} />
      ) : (
        <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_26rem]">
          <ul aria-label="Reviews" className={cn("space-y-3 transition-opacity", navigating && "opacity-60")}>
            {reviews.map((review) => (
              <li key={review.id}>
                <ReviewCard review={review} active={review.id === selectedId} onSelect={() => setSelectedId(review.id)} />
              </li>
            ))}
          </ul>

          <aside
            aria-label="Reply"
            className={cn(
              "z-50 overflow-y-auto border border-border bg-card p-4 shadow-lg md:p-5",
              // below xl the panel slides over the list; at xl it sits beside it
              "fixed inset-y-0 right-0 w-full max-w-md xl:sticky xl:top-20 xl:z-auto xl:block xl:h-[calc(100dvh-6rem)] xl:max-w-none xl:rounded-xl xl:shadow-none",
              !selected && "hidden"
            )}
          >
            {selected ? (
              <ReplyPanel key={selected.id} review={selected} onChange={patchReview} onDelete={removeReview} onClose={() => setSelectedId(null)} />
            ) : (
              <div className="flex h-full flex-col items-center justify-center gap-2 text-center text-sm text-muted-foreground">
                <MessageCircle className="size-6 text-subtle" />
                <p>Select a review to read it and draft a reply.</p>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col-reverse justify-end rounded-xl border border-border bg-card p-3 md:p-4">
      <dt className="text-xs text-muted-foreground md:text-sm">{label}</dt>
      <dd className="text-xl font-bold tabular-nums md:text-2xl">{value}</dd>
    </div>
  )
}

function ReviewCard({ review, active, onSelect }: { review: ReviewDTO; active: boolean; onSelect: () => void }) {
  const [expanded, setExpanded] = useState(false)
  const long = review.text.length > COLLAPSED_LENGTH
  const shown = long && !expanded ? `${review.text.slice(0, COLLAPSED_LENGTH).trimEnd()}…` : review.text

  return (
    <article className={cn("rounded-xl border bg-card transition-colors", active ? "border-primary ring-1 ring-primary" : "border-border hover:border-border-hover")}>
      <button type="button" onClick={onSelect} aria-pressed={active} className="flex w-full items-start gap-3 rounded-t-xl p-4 pb-2 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <Avatar name={review.authorName} />
        <span className="min-w-0 flex-1 space-y-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-medium">{review.authorName}</span>
            <Stars rating={review.rating} />
            <span className="text-xs text-muted-foreground" title={new Date(review.publishedAt).toUTCString()}>
              Google · {review.dateLabel}
            </span>
          </span>
          <span className="flex flex-wrap items-center gap-1.5">
            <CategoryBadge category={review.clientCategory} label={review.clientName} />
            <LanguageTag language={review.language} />
            <ReplyStatusBadge status={review.replyStatus} rating={review.rating} />
          </span>
        </span>
      </button>

      <div className="px-4 pb-4 md:ps-16">
        <p dir="auto" onClick={onSelect} className="cursor-pointer text-sm leading-relaxed whitespace-pre-line">
          {shown || <span className="text-muted-foreground">Rating only, no text</span>}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {long && (
            <Button variant="ghost" onClick={() => setExpanded((v) => !v)} aria-expanded={expanded}>
              {expanded ? "Show less" : "Read more"}
            </Button>
          )}
          <Button variant="outline" onClick={onSelect}>
            {review.replyStatus === "replied" ? "View reply" : "Reply"}
          </Button>
        </div>
      </div>
    </article>
  )
}

function Empty({ summary, filtered, clients, defaultClientId, onAdded, onImported }: { summary: ReviewSummary; filtered: boolean; clients: ClientOption[]; defaultClientId: string; onAdded: (id: string) => void; onImported: () => void }) {
  if (summary.totalClients === 0) {
    return (
      <EmptyState icon={Users} title="No clients yet" description="Add a client, then import their Google reviews.">
        <Link href="/clients/new" className={buttonVariants()}>
          Add client
        </Link>
      </EmptyState>
    )
  }
  if (filtered && summary.total > 0) {
    return <EmptyState icon={MessageCircle} title="No reviews match these filters" description="Try a different rating or status." />
  }
  return (
    <EmptyState icon={MessageCircle} title="No reviews yet" description="Import reviews or paste one from Google Maps.">
      <AddReviewDialog clients={clients} defaultClientId={defaultClientId} onAdded={onAdded} onImported={onImported} />
    </EmptyState>
  )
}
