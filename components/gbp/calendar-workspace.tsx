"use client"

import { CalendarDays, Check, CheckCircle2, ChevronLeft, ChevronRight, CircleDashed, Clock, Download, List, Loader2, Sparkles } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useRef, useState } from "react"

import { toast } from "sonner"
import { ErrorNote } from "@/components/content/parts"
import { EmptyState } from "@/components/empty-state"
import { GenerateWizard, type WizardClient } from "@/components/gbp/generate-wizard"
import { PostDetail, STATUS_STYLE } from "@/components/gbp/post-detail"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import type { GbpJobSnapshot } from "@/lib/gbp-jobs"
import { POST_TYPES, addDays, categoryLabel, longDayLabel, monthGrid, monthLabel, scheduleLabel, shiftMonth, type PostDTO } from "@/lib/gbp-posts-types"
import { chipClass } from "@/components/tab-styles"
import { cn } from "@/lib/utils"

export type GbpClient = { id: string; name: string; emirate: string; phone: string; primaryColor: string | null; gbpLocation: string | null }

const DOW = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]

export function CalendarWorkspace({
  client,
  month,
  today,
  posts,
  wizardClients,
  activeJob,
  generationDisabled,
}: {
  client: GbpClient
  month: string
  today: string
  posts: PostDTO[]
  wizardClients: WizardClient[]
  activeJob: GbpJobSnapshot | null
  /** true on the live site: writing posts runs for minutes, so it is done from the app on your computer (lib/live.ts) */
  generationDisabled: boolean
}) {
  const router = useRouter()
  const [selectedId, setSelectedId] = useState<string | null>(posts[0]?.id ?? null)
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [approving, setApproving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [view, setView] = useState<"list" | "calendar">("list")
  const detail = useRef<HTMLDivElement>(null)

  function togglePicked(id: string) {
    setPicked((cur) => {
      const next = new Set(cur)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  /** Shows a post from the list in the panel underneath. */
  function open(id: string) {
    setSelectedId(id)
    requestAnimationFrame(() => detail.current?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }))
  }

  const byDate = new Map(posts.map((p) => [p.date, p]))
  const selected = posts.find((p) => p.id === selectedId) ?? null
  const drafts = posts.filter((p) => p.status === "draft")
  const pickedDrafts = drafts.filter((p) => picked.has(p.id))
  const allPicked = drafts.length > 0 && pickedDrafts.length === drafts.length
  const approvedCount = posts.filter((p) => p.status === "approved").length
  const exportable = posts.filter((p) => p.status !== "draft").length
  // a published post's schedule is history, so only the ones still waiting count
  const scheduled = posts.filter((p) => p.scheduledFor && p.status !== "published")

  const cells = monthGrid(month)
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7))
  // a week needs at least one post; weeks already over are not flagged
  const emptyWeeks = weeks.filter((w) => w.some((c) => c.inMonth) && w[6].key >= today && !w.some((c) => byDate.has(c.key)))

  const isCurrentMonth = today.startsWith(month)
  const baseDate = isCurrentMonth ? today : `${month}-01`

  async function approve(ids: string[]) {
    setApproving(true)
    setError(null)
    try {
      const res = await fetch("/api/gbp-posts/approve", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clientId: client.id, ids }) })
      const body = (await res.json().catch(() => null)) as { error?: string } | null
      if (!res.ok) throw new Error(body?.error ?? `Request failed (${res.status}).`)
      setPicked(new Set())
      router.refresh()
      toast.success(`${ids.length} ${ids.length === 1 ? "post" : "posts"} approved`)
    } catch (e) {
      const message = e instanceof Error ? e.message : "Something went wrong. Please try again."
      setError(message)
      toast.error("Couldn't approve", { description: message })
    } finally {
      setApproving(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center rounded-lg border border-border bg-surface">
          <Link href={`/gbp-posts?month=${shiftMonth(month, -1)}`} aria-label="Previous month" className={buttonVariants({ variant: "ghost", size: "icon" })}>
            <ChevronLeft className="rtl:rotate-180" />
          </Link>
          <span className="min-w-32 text-center text-sm font-medium">{monthLabel(month)}</span>
          <Link href={`/gbp-posts?month=${shiftMonth(month, 1)}`} aria-label="Next month" className={buttonVariants({ variant: "ghost", size: "icon" })}>
            <ChevronRight className="rtl:rotate-180" />
          </Link>
        </div>
        <div role="group" aria-label="View" className="flex gap-2">
          {(["list", "calendar"] as const).map((v) => (
            <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={chipClass(view === v)}>
              {v === "list" ? <List aria-hidden className="size-4" /> : <CalendarDays aria-hidden className="size-4" />}
              {v === "list" ? "List" : "Calendar"}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2 md:ms-auto">
          {exportable > 0 ? (
            <a href={`/api/gbp-posts/export?clientId=${client.id}&month=${month}`} className={buttonVariants({ variant: "outline" })}>
              <Download /> Export XLSX
            </a>
          ) : (
            <Button variant="outline" disabled title="Approve at least one post to export the month">
              <Download /> Export XLSX
            </Button>
          )}
          {generationDisabled ? (
            <Button disabled title="Writing posts runs from the app on your computer. The posts it saves appear here.">
              <Sparkles /> Generate posts
            </Button>
          ) : (
            <GenerateWizard clients={wizardClients} activeClientId={client.id} baseDate={baseDate} activeJob={activeJob} />
          )}
        </div>
      </div>

      {posts.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-border bg-card px-4 py-2">
          <label className="flex min-h-10 cursor-pointer items-center gap-2 text-sm font-medium">
            <input
              type="checkbox"
              className="size-4"
              checked={allPicked}
              disabled={drafts.length === 0}
              onChange={() => setPicked(allPicked ? new Set() : new Set(drafts.map((p) => p.id)))}
            />
            Select all drafts
          </label>
          <span className="text-sm text-muted-foreground">
            {drafts.length} {drafts.length === 1 ? "draft" : "drafts"} to approve
          </span>
          <Button className="ms-auto" disabled={pickedDrafts.length === 0 || approving} onClick={() => approve(pickedDrafts.map((p) => p.id))}>
            {approving ? <Loader2 className="animate-spin" /> : <Check />} {allPicked ? "Approve all" : "Approve selected"}
            {pickedDrafts.length > 0 && ` (${pickedDrafts.length})`}
          </Button>
        </div>
      )}
      {error && <ErrorNote message={error} />}

      {view === "list" && posts.length > 0 && (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="data-table w-full min-w-160 text-sm">
            <thead>
              <tr>
                <th>Post #</th>
                <th>Date</th>
                <th>Content</th>
                <th>Status</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {posts.map((post, i) => {
                const style = STATUS_STYLE[post.status] ?? STATUS_STYLE.draft
                const text = post.textEn || post.textAr
                return (
                  <tr key={post.id} aria-current={post.id === selectedId || undefined}>
                    <td className="whitespace-nowrap">
                      <span className="flex items-center gap-3">
                        {post.status === "draft" ? (
                          <input type="checkbox" className="size-4" aria-label={`Select post ${i + 1}`} checked={picked.has(post.id)} onChange={() => togglePicked(post.id)} />
                        ) : (
                          <span className="w-4" />
                        )}
                        <span className={cn("tabular-nums", post.id === selectedId && "font-semibold text-primary")}>{i + 1}</span>
                      </span>
                    </td>
                    <td className="whitespace-nowrap text-muted-foreground">{longDayLabel(post.date)}</td>
                    <td>
                      <p dir="auto" className="line-clamp-2 max-w-md min-w-48">
                        {text}
                      </p>
                    </td>
                    <td className="whitespace-nowrap">
                      <Badge variant={style.badge}>{style.label}</Badge>
                    </td>
                    <td>
                      <div className="flex justify-end">
                        <Button variant="ghost" onClick={() => open(post.id)} aria-label={`View post ${i + 1}`}>
                          View
                        </Button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}

      {view === "calendar" && (
        <Card className="min-w-0 p-4 md:p-6">
          <ul className="mb-4 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
            {(["approved", "draft", "published"] as const).map((s) => (
              <li key={s} className="flex items-center gap-1.5">
                <span className={cn("size-2 rounded-full", STATUS_STYLE[s].dot)} /> {STATUS_STYLE[s].label} ({posts.filter((p) => p.status === s).length})
              </li>
            ))}
            {client.gbpLocation !== null && (
              <li className="flex items-center gap-1.5">
                <Clock className="size-4" /> Scheduled ({scheduled.length})
              </li>
            )}
            <li className="flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-destructive" /> Empty week ({emptyWeeks.length})
            </li>
          </ul>

          <div role="grid" aria-label={`${monthLabel(month)} posts`} className="overflow-x-auto">
            <div className="min-w-160">
              <div role="row" className="mb-1 grid grid-cols-7 gap-1.5">
                {DOW.map((d) => (
                  <div key={d} role="columnheader" className="py-1.5 text-center text-xs font-medium text-muted-foreground">
                    {d}
                  </div>
                ))}
              </div>
              <div className="space-y-1.5">
                {weeks.map((week) => {
                  const flagged = emptyWeeks.includes(week)
                  return (
                    <div key={week[0].key} role="row" className={cn("grid grid-cols-7 gap-1.5 rounded-lg", flagged && "bg-destructive/5 p-1 border border-destructive/25")}>
                      {week.map(({ key, inMonth }) => {
                        const post = byDate.get(key)
                        const day = Number(key.slice(8))
                        const isToday = key === today
                        if (!post) {
                          return (
                            <div key={key} role="gridcell" className={cn("min-h-22 rounded-lg p-2 text-xs", inMonth ? "text-muted-foreground" : "text-muted-foreground/40", isToday && "border border-primary/50")}>
                              <span className={cn(isToday && "font-semibold text-primary")}>{day}</span>
                            </div>
                          )
                        }
                        const style = STATUS_STYLE[post.status] ?? STATUS_STYLE.draft
                        const isSelected = post.id === selectedId
                        const pickable = post.status === "draft"
                        const waiting = Boolean(post.scheduledFor) && post.status !== "published"
                        return (
                          <div key={key} role="gridcell" className="relative">
                            <button
                              type="button"
                              onClick={() => setSelectedId(post.id)}
                              aria-pressed={isSelected}
                              aria-label={`${longDayLabel(key)}: ${POST_TYPES[post.postType] ?? post.postType}, ${categoryLabel(post.category)}, ${style.label}${waiting ? `, scheduled for ${scheduleLabel(post.scheduledFor!)}` : ""}`}
                              className={cn(
                                "flex min-h-22 w-full flex-col gap-1 rounded-lg bg-muted/50 p-2 text-start text-xs transition-colors hover:bg-muted",
                                !inMonth && "opacity-50",
                                isSelected && "bg-primary/10 border-primary ring-1 ring-primary",
                                isToday && !isSelected && "border border-primary/50"
                              )}
                            >
                              <span className="flex items-center justify-between">
                                <span className={cn("font-medium", isToday && "text-primary")}>{day}</span>
                                <span className="flex items-center gap-1.5">
                                  {isToday && <span className="rounded bg-primary px-1 text-xs font-semibold text-primary-foreground">TODAY</span>}
                                  {/* room for the checkbox that sits over this corner */}
                                  {pickable && <span className="w-4" />}
                                  {waiting && <Clock aria-hidden className="size-3 text-warning-text" />}
                                  <span className={cn("size-2 rounded-full", style.dot)} />
                                </span>
                              </span>
                              <span className={cn("truncate rounded px-1.5 py-0.5 font-medium", post.postType === "offer" ? "bg-warning-light text-warning-text" : "bg-primary/10 text-primary")}>{POST_TYPES[post.postType] ?? post.postType}</span>
                              <span className="truncate text-muted-foreground">{categoryLabel(post.category)}</span>
                              {waiting && <span className="truncate text-xs text-warning-text">Scheduled for {scheduleLabel(post.scheduledFor!)}</span>}
                            </button>
                            {pickable && (
                              <input
                                type="checkbox"
                                aria-label={`Select draft for ${longDayLabel(key)}`}
                                checked={picked.has(post.id)}
                                onChange={() => togglePicked(post.id)}
                                className="absolute end-6 top-1.5 size-4"
                              />
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </Card>
      )}

      <div ref={detail} className="scroll-mt-20">
        {selected ? (
          <PostDetail key={selected.id} post={selected} clientName={client.name} phone={client.phone} brandColor={client.primaryColor} gbpLocation={client.gbpLocation} onDeleted={() => setSelectedId(null)} />
        ) : posts.length === 0 ? (
          <EmptyState icon={CalendarDays} title={`No posts in ${monthLabel(month)}`} description={generationDisabled ? "Posts are written from the app on your computer and appear here." : "Draft a few weeks of posts in one go."}>
            {!generationDisabled && (
              <Button onClick={() => document.getElementById("gbp-generate-trigger")?.click()}>
                <Sparkles /> Generate posts
              </Button>
            )}
          </EmptyState>
        ) : (
          <p className="rounded-xl border border-border bg-card px-6 py-12 text-center text-sm text-muted-foreground">Select a post to read, edit or approve it.</p>
        )}
      </div>

      <div className="grid items-start gap-4 md:grid-cols-2">
        <Card className="space-y-4 p-4 md:p-6">
          <h3 className="font-semibold">Listing health</h3>
          <ul className="space-y-3 text-sm">
            <HealthRow ok={emptyWeeks.length === 0} label="Weekly coverage" value={emptyWeeks.length === 0 ? "Every week" : `${emptyWeeks.length} empty`} />
            <HealthRow ok={drafts.length === 0} label="Pending approval" value={drafts.length === 0 ? "None" : `${drafts.length} ${drafts.length === 1 ? "post" : "posts"}`} />
            <HealthRow ok={approvedCount > 0} label="Approved this month" value={`${approvedCount} ${approvedCount === 1 ? "post" : "posts"}`} />
          </ul>
          {emptyWeeks.length > 0 && <p className="text-xs text-muted-foreground">Empty weeks: {emptyWeeks.map((w) => weekLabel(w[0].key)).join(", ")}</p>}
        </Card>
        <Card className="space-y-2 p-4 text-sm md:p-6">
          <h3 className="text-base font-semibold">Publishing</h3>
          {client.gbpLocation !== null ? (
            <p className="text-muted-foreground">
              Connected to <span className="font-medium text-foreground">{client.gbpLocation || "Google Business Profile"}</span>. Scheduled posts are not sent automatically. Publish them when their time comes.
            </p>
          ) : (
            <p className="text-muted-foreground">
              Export approved posts to publish them on Google, or{" "}
              <Link href={`/clients/${client.id}?tab=settings`} className="font-medium text-primary hover:underline">
                connect Google Business Profile
              </Link>{" "}
              to publish from here.
            </p>
          )}
        </Card>
      </div>
    </div>
  )
}

const weekLabel = (sunday: string) => `${Number(sunday.slice(8))}–${Number(addDays(sunday, 6).slice(8))} ${new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" }).format(new Date(`${sunday}T00:00:00Z`))}`

function HealthRow({ ok, label, value }: { ok: boolean; label: string; value: string }) {
  return (
    <li className="flex items-center gap-2.5">
      {ok ? <CheckCircle2 className="size-4 shrink-0 text-success" /> : <CircleDashed className="size-4 shrink-0 text-warning" />}
      <span className="flex-1">{label}</span>
      <Badge variant={ok ? "success" : "muted"}>{value}</Badge>
    </li>
  )
}

