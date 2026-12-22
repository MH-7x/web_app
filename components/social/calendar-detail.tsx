"use client"

import { CheckCircle2, Download, Globe, Loader2, Search, Trash2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useMemo, useState } from "react"
import { toast } from "sonner"

import { PageHeader } from "@/components/page-header"
import { downloadCalendarCsv } from "@/components/social/download-calendar"
import { CalendarStatusBadge, LanguageBadge } from "@/components/social/parts"
import { PostTable } from "@/components/social/post-table"
import { chipClass } from "@/components/tab-styles"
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
      await downloadCalendarCsv(calendar.id, `${calendar.clientName}-social-calendar-${calendar.startDate}-to-${calendar.endDate}.csv`)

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
      <PageHeader title={calendar.clientName} description={`${formatShortDate(calendar.startDate)} – ${formatShortDate(calendar.endDate)} · ${posts.length} posts · ${calendar.postsPerWeek} a week`}>
        <Button onClick={() => void handleExportCSV()} disabled={exporting || posts.length === 0}>
          {exporting ? <Loader2 className="animate-spin" /> : <Download />}
          Export CSV
        </Button>
        <Button variant="outline" size="icon" aria-label="Delete calendar" className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive" onClick={() => setDeleteOpen(true)}>
          <Trash2 />
        </Button>
      </PageHeader>

      {/* Status Workflow + Metadata Card */}
      <Card className="space-y-4 p-4 md:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="flex items-center gap-2 text-sm font-medium">
              Status <CalendarStatusBadge status={calendar.status} /> <LanguageBadge language={calendar.language} />
            </p>
            <p className="text-xs text-muted-foreground">Changing the status updates every post.</p>
            <div className="flex flex-wrap items-center gap-2">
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
                    className={chipClass(active)}
                  >
                    {busy ? (
                      <Loader2 className="size-4 animate-spin" />
                    ) : passed || active ? (
                      <CheckCircle2 className="size-4" />
                    ) : (
                      <span className="size-2 rounded-full bg-current opacity-50" />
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
              className="inline-flex min-h-10 max-w-full items-center gap-2 text-sm break-all text-muted-foreground hover:text-primary"
            >
              <Globe className="size-4 shrink-0" />
              {calendar.websiteUrl}
            </a>
          )}
        </div>

        {calendar.keywords.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-border pt-3">
            <span className="mr-1 text-xs font-medium tracking-wider text-muted-foreground uppercase">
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
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search posts..."
            aria-label="Search posts"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <p className="text-xs text-muted-foreground tabular-nums">
          Showing {filteredPosts.length} of {posts.length} posts
        </p>
      </div>

      {filteredPosts.length === 0 ? (
        <p className="rounded-xl border border-border bg-card p-10 text-center text-sm text-muted-foreground">No posts match &ldquo;{query}&rdquo;</p>
      ) : (
        <PostTable posts={filteredPosts} onUpdated={(updated) => setPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))} />
      )}

      {/* Delete Confirmation */}
      <AlertDialog open={deleteOpen} onOpenChange={(open) => !deleting && setDeleteOpen(open)}>
        <AlertDialogContent>
          <AlertDialogTitle>Delete this calendar?</AlertDialogTitle>
          <AlertDialogDescription>
            This permanently deletes the {calendar.clientName} calendar and all {posts.length} posts. This cannot be undone.
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogClose disabled={deleting} className={buttonVariants({ variant: "outline" })}>
              Cancel
            </AlertDialogClose>
            <Button variant="destructive" disabled={deleting} onClick={() => void handleDelete()}>
              {deleting ? <Loader2 className="animate-spin" /> : <Trash2 />}
              Delete calendar
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
