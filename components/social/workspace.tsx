"use client"

import { CalendarDays, KeyRound, Layers, List, Loader2, Trash2 } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { toast } from "sonner"

import { EmptyState } from "@/components/empty-state"
import { CalendarView } from "@/components/social/calendar-view"
import { GenerateWizard, type WizardClient } from "@/components/social/generate-wizard"
import { ListView } from "@/components/social/list-view"
import { LanguageBadge } from "@/components/social/parts"
import { PillarsTab } from "@/components/social/pillars-tab"
import { PostDetailSheet } from "@/components/social/post-detail"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Select } from "@/components/ui/input"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import type { PillarDTO, SocialCalendarDTO, SocialJobSnapshot, SocialPostDTO } from "@/lib/social-types"
import { cn } from "@/lib/utils"

export type SocialSelection = { calendar: SocialCalendarDTO; posts: SocialPostDTO[] }
type LanguageFilter = "all" | "en" | "ar"

const FILTERS: { value: LanguageFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "en", label: "EN" },
  { value: "ar", label: "AR" },
]

const monthYear = (key: string) => new Intl.DateTimeFormat("en-GB", { month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${key}T00:00:00Z`))
const calendarLabel = (c: SocialCalendarDTO) => `${monthYear(c.startDate)} – ${monthYear(c.endDate)} · ${c.language.toUpperCase()} · ${c.counts.total} posts · ${c.status}`

export function SocialWorkspace({
  client,
  calendars,
  selected,
  pillars,
  today,
  activeJob,
  generationDisabled,
}: {
  client: WizardClient
  calendars: SocialCalendarDTO[]
  selected: SocialSelection | null
  pillars: PillarDTO[]
  today: string
  activeJob: SocialJobSnapshot | null
  /** true on the live site: writing a calendar runs for minutes, so it is done from the app on your computer (lib/live.ts) */
  generationDisabled: boolean
}) {
  const router = useRouter()
  const [pending, startTransition] = useTransition()
  const [tab, setTab] = useState("calendar")
  const [filter, setFilter] = useState<LanguageFilter>("all")
  const [openId, setOpenId] = useState<string | null>(null)
  const [deleting, setDeleting] = useState(false)

  const visible = calendars.filter((c) => filter === "all" || c.language === filter)
  const shown = selected && (filter === "all" || selected.calendar.language === filter) ? selected : null
  const openPost = shown?.posts.find((p) => p.id === openId) ?? null

  const choose = (id: string) => startTransition(() => router.replace(`/social?calendar=${id}`))

  function changeFilter(next: LanguageFilter) {
    setFilter(next)
    setOpenId(null)
    // the calendar on screen is in the other language: move to the newest one that matches
    if (selected && next !== "all" && selected.calendar.language !== next) {
      const first = calendars.find((c) => c.language === next)
      if (first) choose(first.id)
    }
  }

  async function deleteCalendar(calendar: SocialCalendarDTO) {
    if (!window.confirm(`Delete this calendar and its ${calendar.counts.total} posts? This cannot be undone.`)) return
    setDeleting(true)
    try {
      const res = await fetch(`/api/social/calendars/${calendar.id}`, { method: "DELETE" })
      const body = (await res.json().catch(() => null)) as { error?: string } | null
      if (!res.ok) throw new Error(body?.error ?? `Request failed (${res.status}).`)
      toast.success("Calendar deleted")
      startTransition(() => {
        router.replace("/social")
        router.refresh()
      })
    } catch (e) {
      toast.error("Couldn't delete the calendar", { description: e instanceof Error ? e.message : "Something went wrong. Please try again." })
    } finally {
      setDeleting(false)
    }
  }

  const noCalendar = (
    <EmptyState
      icon={CalendarDays}
      title={calendars.length && filter !== "all" ? `No ${filter === "ar" ? "Arabic" : "English"} calendars yet` : "No social calendar yet"}
      description={
        generationDisabled
          ? "Calendars are written from the app on your computer. They are saved to the shared database and appear here."
          : "Generate weeks of Facebook and Instagram posts for this client: captions with the keyword in the first line, hashtags, banner headlines and image prompts."
      }
    >
      {!generationDisabled && (
        <Button onClick={() => document.getElementById("social-generate-trigger")?.click()}>
          <CalendarDays /> New calendar
        </Button>
      )}
    </EmptyState>
  )

  return (
    <div className="space-y-5">
      <Card className="space-y-4 p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
              Social media studio · <span className="text-primary">{client.name}</span>
            </p>
            <h2 className="text-xl font-semibold tracking-tight">Facebook + Instagram content calendar</h2>
            <p className="max-w-xl text-sm text-muted-foreground">SEO-optimised posts scheduled across the weeks, with UAE seasons built in.</p>
            <Link href="/keywords" className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline">
              <KeyRound className="size-3.5" /> View saved keyword groups for this client
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div role="group" aria-label="Language filter" className="flex rounded-md border border-border p-0.5">
              {FILTERS.map((f) => (
                <button key={f.value} type="button" aria-pressed={filter === f.value} onClick={() => changeFilter(f.value)} className={cn("rounded px-2.5 py-1 text-xs font-medium", filter === f.value ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
                  {f.label}
                </button>
              ))}
            </div>
            <GenerateWizard client={client} pillars={pillars} today={today} activeJob={activeJob} disabled={generationDisabled} />
          </div>
        </div>

        {visible.length > 0 && (
          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-4">
            <label className="flex min-w-0 flex-1 items-center gap-2 text-sm font-medium sm:max-w-xl">
              <span className="shrink-0">Calendar</span>
              <Select value={shown?.calendar.id ?? ""} onChange={(e) => choose(e.target.value)} className="min-w-0 flex-1">
                {!shown && <option value="">Choose a calendar…</option>}
                {visible.map((c) => (
                  <option key={c.id} value={c.id}>
                    {calendarLabel(c)}
                  </option>
                ))}
              </Select>
            </label>
            {pending && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
            {shown && (
              <>
                <Badge variant={shown.calendar.status === "draft" ? "muted" : "success"} className="capitalize">
                  {shown.calendar.status}
                </Badge>
                <LanguageBadge language={shown.calendar.language} />
                <span className="text-xs text-muted-foreground tabular-nums">
                  {shown.calendar.counts.total} posts · {shown.calendar.counts.draft} draft · {shown.calendar.counts.approved + shown.calendar.counts.humanized} approved · {shown.calendar.counts.exported} exported
                </span>
                <Button variant="destructive" size="icon" className="ml-auto" aria-label="Delete this calendar" disabled={deleting} onClick={() => void deleteCalendar(shown.calendar)}>
                  {deleting ? <Loader2 className="animate-spin" /> : <Trash2 />}
                </Button>
              </>
            )}
          </div>
        )}
      </Card>

      <Tabs value={tab} onValueChange={(v) => setTab(String(v))}>
        <TabsList>
          <TabsTrigger value="calendar">
            <CalendarDays /> Calendar view
          </TabsTrigger>
          <TabsTrigger value="list">
            <List /> List view
          </TabsTrigger>
          <TabsTrigger value="pillars">
            <Layers /> Content pillars <span className="text-xs text-muted-foreground tabular-nums">{pillars.length}</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="calendar" className="pt-5">
          {shown ? <CalendarView key={shown.calendar.id} calendar={shown.calendar} posts={shown.posts} today={today} selectedId={openId} onSelect={setOpenId} /> : noCalendar}
        </TabsContent>
        <TabsContent value="list" className="pt-5">
          {shown ? <ListView key={shown.calendar.id} calendar={shown.calendar} posts={shown.posts} onOpen={setOpenId} /> : noCalendar}
        </TabsContent>
        <TabsContent value="pillars" className="pt-5">
          <PillarsTab clientId={client.id} pillars={pillars} />
        </TabsContent>
      </Tabs>

      <PostDetailSheet post={openPost} onClose={() => setOpenId(null)} />
    </div>
  )
}
