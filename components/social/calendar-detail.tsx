"use client"

import { ArrowLeft, CheckCircle2, Download, Globe, Loader2, Search, Trash2 } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMemo, useState } from "react"
import { toast } from "sonner"

import { CalendarStatusBadge, LanguageBadge } from "@/components/social/parts"
import { PostCard } from "@/components/social/post-card"
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  CALENDAR_STATUSES,
  formatShortDate,
  type SocialCalendarDTO,
  type SocialCalendarStatus,
  type SocialPostDTO,
} from "@/lib/social-types"
import { cn } from "@/lib/utils"

interface CalendarDetailProps {
  initialCalendar: SocialCalendarDTO
  initialPosts: SocialPostDTO[]
}

const WORKFLOW_STEPS: { value: SocialCalendarStatus; label: string }[] = [
  { value: "draft", label: "Draft" },
  { value: "reviewing", label: "Reviewing" },
  { value: "approved", label: "Approved" },
  { value: "exported", label: "Exported" },
]

export function CalendarDetail({ initialCalendar, initialPosts }: CalendarDetailProps) {
  const router = useRouter()
  const [calendar, setCalendar] = useState(initialCalendar)
  const [posts, setPosts] = useState(initialPosts)
  const [query, setQuery] = useState("")
  const [updatingStatus, setUpdatingStatus] = useState<SocialCalendarStatus | null>(null)
  const [exporting, setExporting] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return posts
    return posts.filter(
      (p) =>
        p.headline.toLowerCase().includes(q) ||
        p.primaryKeyword.toLowerCase().includes(q) ||
        p.fullCaption.toLowerCase().includes(q) ||
        p.imageName.toLowerCase().includes(q) ||
        p.postDate.includes(q)
    )
  }, [posts, query])

  async function changeStatus(next: SocialCalendarStatus) {
    if (next === calendar.status) return
    setUpdatingStatus(next)
    try {
      const res = await fetch(`/api/social/calendars/${calendar.id}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      })
      const body = (await res.json().catch(() => null)) as { calendar?: SocialCalendarDTO; error?: string } | null
      if (!res.ok) throw new Error(body?.error ?? `Failed to update status (${res.status})`)
      if (body?.calendar) setCalendar(body.calendar)
      else setCalendar((prev) => ({ ...prev, status: next }))

      // Reflect synced post statuses locally
      if (next === "approved") {
        setPosts((prev) => prev.map((p) => (p.status === "draft" ? { ...p, status: "approved" } : p)))
      } else if (next === "exported") {
        setPosts((prev) => prev.map((p) => ({ ...p, status: "exported" })))
      } else if (next === "draft") {
        setPosts((prev) => prev.map((p) => ({ ...p, status: "draft" })))
      }

      toast.success(`Calendar marked as ${next}`)
    } catch (error) {
      toast.error("Could not update status", { description: error instanceof Error ? error.message : "Please try again." })
    } finally {
      setUpdatingStatus(null)
    }
  }

  async function handleExportCSV() {
    setExporting(true)
    try {
      const res = await fetch("/api/social/export", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ calendarId: calendar.id }),
      })
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null
        throw new Error(body?.error ?? `Export failed (${res.status})`)
      }

      const blob = await res.blob()
      const disposition = res.headers.get("content-disposition") ?? ""
      const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(disposition)
      const asciiMatch = /filename="([^"]+)"/i.exec(disposition)
      const filename = utf8Match
        ? decodeURIComponent(utf8Match[1])
        : asciiMatch?.[1] ?? `${calendar.clientName}-social-calendar-${calendar.startDate}-to-${calendar.endDate}.csv`

      const url = URL.createObjectURL(blob)
      const a = document.createElement("a")
      a.href = url
      a.download = filename
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)

      setCalendar((prev) => ({ ...prev, status: "exported" }))
      setPosts((prev) => prev.map((p) => ({ ...p, status: "exported" })))
      toast.success(`Exported ${posts.length} posts to CSV`)
    } catch (error) {
      toast.error("Export failed", { description: error instanceof Error ? error.message : "Please try again." })
    } finally {
      setExporting(false)
    }
  }

  async function handleDelete() {
    setDeleting(true)
    try {
      const res = await fetch(`/api/social/calendars/${calendar.id}`, { method: "DELETE" })
      const body = (await res.json().catch(() => null)) as { error?: string } | null
      if (!res.ok) throw new Error(body?.error ?? `Delete failed (${res.status})`)
      toast.success("Calendar deleted")
      router.push("/social")
      router.refresh()
    } catch (error) {
      toast.error("Could not delete calendar", { description: error instanceof Error ? error.message : "Please try again." })
      setDeleting(false)
    }
  }

  const currentIdx = CALENDAR_STATUSES.indexOf(calendar.status)

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <Link href="/social" className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-3.5" /> Back to Social Calendars
          </Link>
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight">{calendar.clientName}</h1>
            <CalendarStatusBadge status={calendar.status} />
            <LanguageBadge language={calendar.language} />
          </div>
          <p className="text-sm text-muted-foreground">
            {formatShortDate(calendar.startDate)} – {formatShortDate(calendar.endDate)} · {posts.length} posts · {calendar.postsPerWeek}/week ·{" "}
            {calendar.months} {calendar.months === 1 ? "month" : "months"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={() => void handleExportCSV()} disabled={exporting || posts.length === 0}>
            {exporting ? <Loader2 className="animate-spin" /> : <Download />}
            Export CSV
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Delete calendar"
            className="text-muted-foreground hover:border-destructive/40 hover:bg-destructive/10 hover:text-destructive"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 />
          </Button>
        </div>
      </div>

      {/* Status Workflow + Metadata Card */}
      <Card className="space-y-4 border border-border p-4 ring-0">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Workflow Status</p>
            <div className="flex flex-wrap items-center gap-1.5">
              {WORKFLOW_STEPS.map((step, i) => {
                const active = calendar.status === step.value
                const passed = i < currentIdx
                const busy = updatingStatus === step.value
                return (
                  <button
                    key={step.value}
                    type="button"
                    disabled={updatingStatus !== null}
                    onClick={() => void changeStatus(step.value)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors",
                      active
                        ? "border-primary bg-primary text-primary-foreground"
                        : passed
                          ? "border-border bg-muted/60 text-foreground hover:bg-muted"
                          : "border-border bg-background text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                    )}
                  >
                    {busy ? (
                      <Loader2 className="size-3 animate-spin" />
                    ) : passed || active ? (
                      <CheckCircle2 className="size-3" />
                    ) : (
                      <span className="size-1.5 rounded-full bg-current opacity-50" />
                    )}
                    {step.label}
                  </button>
                )
              })}
            </div>
          </div>

          {calendar.websiteUrl && (
            <a
              href={calendar.websiteUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/30 px-2.5 py-1.5 text-xs text-muted-foreground hover:text-primary"
            >
              <Globe className="size-3.5" />
              {calendar.websiteUrl}
            </a>
          )}
        </div>

        {calendar.keywords.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-3">
            <span className="mr-1 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
              Keywords ({calendar.keywords.length}):
            </span>
            {calendar.keywords.slice(0, 12).map((kw) => (
              <Badge key={kw} variant="muted" className="font-normal">
                {kw}
              </Badge>
            ))}
            {calendar.keywords.length > 12 && (
              <span className="text-xs text-muted-foreground">+{calendar.keywords.length - 12} more</span>
            )}
          </div>
        )}
      </Card>

      {/* Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search posts by keyword, headline, caption, or date..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-8 pl-8 text-xs"
          />
        </div>
        <p className="text-xs text-muted-foreground tabular-nums">
          Showing {filteredPosts.length} of {posts.length} posts
        </p>
      </div>

      {/* Posts List */}
      <div className="space-y-3">
        {filteredPosts.map((post) => (
          <PostCard
            key={post.id}
            post={post}
            onUpdated={(updated) => setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))}
          />
        ))}
        {filteredPosts.length === 0 && (
          <Card className="border border-border p-10 text-center text-sm text-muted-foreground ring-0">
            No posts match &ldquo;{query}&rdquo;.
          </Card>
        )}
      </div>

      {/* Delete Confirmation */}
      <AlertDialog open={deleteOpen} onOpenChange={(open) => !deleting && setDeleteOpen(open)}>
        <AlertDialogContent>
          <AlertDialogTitle>Delete this social calendar?</AlertDialogTitle>
          <AlertDialogDescription>
            This permanently deletes the {calendar.clientName} calendar and all {posts.length} posts. This cannot be undone.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogClose disabled={deleting} className={buttonVariants({ variant: "outline" })}>
              Cancel
            </AlertDialogClose>
            <Button variant="destructive" disabled={deleting} onClick={() => void handleDelete()}>
              {deleting ? <Loader2 className="animate-spin" /> : <Trash2 />}
              Delete Calendar
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
