"use client"

import { CalendarDays, Download, Loader2, Plus, Trash2 } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMemo, useState } from "react"
import { toast } from "sonner"

import { EmptyState } from "@/components/empty-state"
import { downloadCalendarCsv } from "@/components/social/download-calendar"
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
import { Card } from "@/components/ui/card"
import { Select } from "@/components/ui/input"
import { chipClass } from "@/components/tab-styles"
import { formatShortDate, WEEKDAYS, type SocialCalendarDTO } from "@/lib/social-types"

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
  const [exportingId, setExportingId] = useState<string | null>(null)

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

  async function exportCsv(cal: SocialCalendarDTO) {
    setExportingId(cal.id)
    try {
      await downloadCalendarCsv(cal.id, `${cal.clientName}-social-calendar-${cal.startDate}-to-${cal.endDate}.csv`)
      setCalendars((prev) => prev.map((c) => (c.id === cal.id ? { ...c, status: "exported" } : c)))
      toast.success(`Exported ${cal.counts.total} posts to CSV`)
    } catch (error) {
      toast.error("Export failed", { description: error instanceof Error ? error.message : "Please try again." })
    } finally {
      setExportingId(null)
    }
  }

  return (
    <div className="space-y-4">
      {calendars.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <Select aria-label="Filter by client" value={clientFilter} onChange={(e) => setClientFilter(e.target.value)} className="w-full md:w-60">
            <option value="">All clients</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
          <div role="group" aria-label="Filter by language" className="flex gap-2">
            {(
              [
                { value: "all", label: "All" },
                { value: "en", label: "EN" },
                { value: "ar", label: "AR" },
              ] as const
            ).map((opt) => (
              <button key={opt.value} type="button" aria-pressed={langFilter === opt.value} onClick={() => setLangFilter(opt.value)} className={chipClass(langFilter === opt.value)}>
                {opt.label}
              </button>
            ))}
          </div>
          <p className="ms-auto text-sm text-muted-foreground tabular-nums">
            {filtered.length} {filtered.length === 1 ? "calendar" : "calendars"}
          </p>
        </div>
      )}

      {filtered.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title={calendars.length === 0 ? "No calendars yet" : "No matching calendars"}
          description={calendars.length === 0 ? "Create a calendar to plan a client's posts." : "Try another client or language."}
        >
          <Link href="/social/new" className={buttonVariants()}>
            <Plus /> New calendar
          </Link>
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {filtered.map((cal) => (
            <li key={cal.id}>
              <Card className="flex flex-col gap-4 p-4 md:flex-row md:items-center md:p-6">
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/social/${cal.id}`} className="font-semibold hover:text-primary">
                      {cal.clientName}
                    </Link>
                    <CalendarStatusBadge status={cal.status} />
                    <LanguageBadge language={cal.language} />
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {formatShortDate(cal.startDate)} – {formatShortDate(cal.endDate)} · {cal.counts.total} posts
                  </p>
                  <p className="text-xs text-subtle">{WEEKDAYS.filter((d) => cal.postingDays.includes(d.index)).map((d) => d.short).join(", ")}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href={`/social/${cal.id}`} className={buttonVariants({ variant: "outline" })}>
                    View
                  </Link>
                  <Button variant="ghost" disabled={exportingId !== null || cal.counts.total === 0} onClick={() => void exportCsv(cal)}>
                    {exportingId === cal.id ? <Loader2 className="animate-spin" /> : <Download />} Export CSV
                  </Button>
                  <Button variant="ghost" size="icon" aria-label={`Delete calendar for ${cal.clientName}`} className="text-muted-foreground hover:bg-destructive/10 hover:text-destructive" onClick={() => setPendingDelete(cal)}>
                    <Trash2 />
                  </Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!pendingDelete} onOpenChange={(open) => !open && !deleting && setPendingDelete(null)}>
        <AlertDialogContent>
          <AlertDialogTitle>Delete calendar?</AlertDialogTitle>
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
              Delete calendar
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
