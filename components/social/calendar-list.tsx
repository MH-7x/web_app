"use client"

import { CalendarDays, ExternalLink, Loader2, Plus, Trash2 } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMemo, useState } from "react"
import { toast } from "sonner"

import { EmptyState } from "@/components/empty-state"
import { CalendarStatusBadge, LanguageBadge } from "@/components/social/parts"
import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button, buttonVariants } from "@/components/ui/button"
import { Select } from "@/components/ui/input"
import { formatShortDate, type SocialCalendarDTO } from "@/lib/social-types"
import { cn } from "@/lib/utils"

interface CalendarListProps {
  initialCalendars: SocialCalendarDTO[]
  clients: { id: string; name: string }[]
  defaultClientId?: string
}

type LangFilter = "all" | "en" | "ar"

export function CalendarList({ initialCalendars, clients, defaultClientId = "" }: CalendarListProps) {
  const router = useRouter()
  const [calendars, setCalendars] = useState(initialCalendars)
  const [clientFilter, setClientFilter] = useState(defaultClientId)
  const [langFilter, setLangFilter] = useState<LangFilter>("all")
  const [pendingDelete, setPendingDelete] = useState<SocialCalendarDTO | null>(null)
  const [deleting, setDeleting] = useState(false)

  const filtered = useMemo(() => {
    return calendars.filter((c) => {
      if (clientFilter && c.clientId !== clientFilter) return false
      if (langFilter !== "all" && c.language !== langFilter) return false
      return true
    })
  }, [calendars, clientFilter, langFilter])

  async function confirmDelete() {
    if (!pendingDelete) return
    const target = pendingDelete
    setDeleting(true)
    try {
      const res = await fetch(`/api/social/calendars/${target.id}`, { method: "DELETE" })
      const body = (await res.json().catch(() => null)) as { error?: string } | null
      if (!res.ok) throw new Error(body?.error ?? `Failed to delete (${res.status})`)
      setCalendars((prev) => prev.filter((c) => c.id !== target.id))
      setPendingDelete(null)
      toast.success("Calendar deleted")
      router.refresh()
    } catch (error) {
      toast.error("Could not delete calendar", { description: error instanceof Error ? error.message : "Please try again." })
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Select
            aria-label="Filter by client"
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            className="h-8 w-56 text-xs"
          >
            <option value="">All clients ({clients.length})</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>

          <div role="group" aria-label="Filter by language" className="flex rounded-md border border-border p-0.5">
            {(
              [
                { value: "all", label: "All" },
                { value: "en", label: "EN" },
                { value: "ar", label: "AR" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.value}
                type="button"
                aria-pressed={langFilter === opt.value}
                onClick={() => setLangFilter(opt.value)}
                className={cn(
                  "rounded px-2.5 py-1 text-xs font-medium transition-colors",
                  langFilter === opt.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <p className="text-xs text-muted-foreground tabular-nums">
          {filtered.length} {filtered.length === 1 ? "calendar" : "calendars"}
        </p>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={calendars.length === 0 ? "No social calendars yet" : "No matching calendars"}
          description={
            calendars.length === 0
              ? "Scrape a client's sitemap for keywords, set a posting schedule, and generate parasite-SEO Facebook & Instagram posts with 1:1 banner prompts."
              : "Try clearing the client or language filter above, or create a new calendar."
          }
        >
          <Link href="/social/new" className={buttonVariants()}>
            <Plus /> New Calendar
          </Link>
        </EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border bg-card">
          <table className="w-full min-w-[700px] text-sm">
            <thead className="border-b border-border bg-muted/50 text-left text-[11px] tracking-wider text-muted-foreground uppercase">
              <tr>
                <th className="px-4 py-3 font-medium">Client</th>
                <th className="px-4 py-3 font-medium">Date Range</th>
                <th className="px-4 py-3 font-medium">Posts</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Language</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((cal) => (
                <tr key={cal.id} className="transition-colors hover:bg-muted/30">
                  <td className="px-4 py-3">
                    <Link href={`/social/${cal.id}`} className="font-medium text-foreground hover:text-primary hover:underline">
                      {cal.clientName}
                    </Link>
                    {cal.websiteUrl && (
                      <p className="max-w-[260px] truncate text-xs text-muted-foreground">{cal.websiteUrl}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <Link href={`/social/${cal.id}`} className="block hover:text-primary">
                      <span className="font-medium tabular-nums">
                        {formatShortDate(cal.startDate)} – {formatShortDate(cal.endDate)}
                      </span>
                      <span className="block text-xs text-muted-foreground">
                        {cal.months} {cal.months === 1 ? "month" : "months"} · {cal.postsPerWeek}/week
                      </span>
                    </Link>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap tabular-nums">
                    <span className="font-medium">{cal.counts.total}</span>
                    <span className="text-xs text-muted-foreground"> posts</span>
                  </td>
                  <td className="px-4 py-3">
                    <CalendarStatusBadge status={cal.status} />
                  </td>
                  <td className="px-4 py-3">
                    <LanguageBadge language={cal.language} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <Link href={`/social/${cal.id}`} className={buttonVariants({ variant: "outline", size: "xs" })}>
                        <ExternalLink /> Open
                      </Link>
                      <Button
                        variant="ghost"
                        size="icon-xs"
                        aria-label={`Delete calendar for ${cal.clientName}`}
                        className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => setPendingDelete(cal)}
                      >
                        <Trash2 />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!pendingDelete} onOpenChange={(open) => !open && !deleting && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogTitle>Delete social calendar?</AlertDialogTitle>
          <AlertDialogDescription>
            {pendingDelete
              ? `This will permanently delete the ${pendingDelete.clientName} calendar (${pendingDelete.counts.total} posts) from ${pendingDelete.startDate} to ${pendingDelete.endDate}. This action cannot be undone.`
              : ""}
          </AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogClose disabled={deleting} className={buttonVariants({ variant: "outline" })}>
              Cancel
            </AlertDialogClose>
            <Button variant="destructive" disabled={deleting} onClick={() => void confirmDelete()}>
              {deleting ? <Loader2 className="animate-spin" /> : <Trash2 />}
              Delete Calendar
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
