"use client"

import { Check, ListFilter, Loader2, Pencil, RefreshCw, Undo2, Wand2 } from "lucide-react"
import { useMemo, useState } from "react"

import { EmptyState } from "@/components/empty-state"
import { CalendarActions } from "@/components/social/calendar-actions"
import { PillarBadge, StatusBadge } from "@/components/social/parts"
import { EditPostDialog } from "@/components/social/post-detail"
import { confirmRegenerate, usePostActions } from "@/components/social/use-post-actions"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Select } from "@/components/ui/input"
import { POST_STATUSES, timeLabel, type SocialCalendarDTO, type SocialPostDTO } from "@/lib/social-types"
import { cn } from "@/lib/utils"

const dayLabel = (key: string) => new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${key}T00:00:00Z`))

/** Every post of the calendar in a table, sorted by date, with filters and the per-post actions. */
export function ListView({ calendar, posts, onOpen }: { calendar: SocialCalendarDTO; posts: SocialPostDTO[]; onOpen: (id: string) => void }) {
  const actions = usePostActions()
  const [status, setStatus] = useState("all")
  const [pillar, setPillar] = useState("all")
  const [week, setWeek] = useState("all")
  const [editingId, setEditingId] = useState<string | null>(null)

  const pillars = useMemo(() => [...new Set(posts.map((p) => p.pillarName))], [posts])
  const weeks = useMemo(() => [...new Set(posts.map((p) => p.weekNumber))].sort((a, b) => a - b), [posts])
  const rows = posts.filter((p) => (status === "all" || p.status === status) && (pillar === "all" || p.pillarName === pillar) && (week === "all" || p.weekNumber === Number(week)))
  const editing = posts.find((p) => p.id === editingId) ?? null
  const filtered = status !== "all" || pillar !== "all" || week !== "all"

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-wrap items-end gap-3">
          <Filter label="Status" value={status} onChange={setStatus} options={[["all", "All statuses"], ...POST_STATUSES.map((s): [string, string] => [s, s[0].toUpperCase() + s.slice(1)])]} />
          <Filter label="Pillar" value={pillar} onChange={setPillar} options={[["all", "All pillars"], ...pillars.map((p): [string, string] => [p, p])]} />
          <Filter label="Week" value={week} onChange={setWeek} options={[["all", "All weeks"], ...weeks.map((w): [string, string] => [String(w), `Week ${w}`])]} />
        </div>
        <CalendarActions calendar={calendar} posts={posts} />
      </div>

      {rows.length === 0 ? (
        <EmptyState icon={ListFilter} title="No posts match these filters" description="Change or clear a filter to see the rest of the calendar.">
          {filtered && (
            <Button
              variant="outline"
              onClick={() => {
                setStatus("all")
                setPillar("all")
                setWeek("all")
              }}
            >
              Clear filters
            </Button>
          )}
        </EmptyState>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-sm">
            <thead>
              <tr className="border-b border-border text-start text-xs text-muted-foreground">
                {["Date", "Time", "Pillar", "Headline", "Primary keyword", "Status", "Actions"].map((h) => (
                  <th key={h} scope="col" className={cn("px-3 py-2.5 font-medium", h === "Actions" ? "text-end" : "text-start")}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((p) => {
                const busy = actions.isBusy(p.id)
                const approved = p.status !== "draft"
                return (
                  <tr key={p.id} className={cn("border-b border-border last:border-0 hover:bg-muted/40", busy && "opacity-60")}>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <span className="font-medium">{dayLabel(p.date)}</span>
                      <span className="block text-xs text-muted-foreground">Week {p.weekNumber}</span>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-muted-foreground tabular-nums">{timeLabel(p.time)}</td>
                    <td className="px-3 py-2.5">
                      <PillarBadge name={p.pillarName} color={p.pillarColor} />
                    </td>
                    <td className="max-w-[18rem] px-3 py-2.5">
                      <button type="button" onClick={() => onOpen(p.id)} dir="auto" className="block max-w-full truncate text-start font-semibold hover:text-primary hover:underline">
                        {p.headline}
                      </button>
                    </td>
                    <td dir="auto" className="max-w-[12rem] truncate px-3 py-2.5 text-muted-foreground">
                      {p.primaryKeyword}
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={p.status} />
                    </td>
                    <td className="px-3 py-2.5">
                      <div className="flex justify-end gap-1">
                        <Button variant="ghost" size="icon-sm" aria-label={`Edit post for ${dayLabel(p.date)}`} title="Edit" disabled={actions.busy !== null} onClick={() => setEditingId(p.id)}>
                          <Pencil />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Regenerate post for ${dayLabel(p.date)}`}
                          title="Regenerate"
                          disabled={actions.busy !== null}
                          onClick={() => {
                            if (confirmRegenerate()) void actions.regenerate(p)
                          }}
                        >
                          <RefreshCw className={cn(actions.isBusy(p.id, "regenerate") && "animate-spin")} />
                        </Button>
                        <Button variant="ghost" size="icon-sm" aria-label={`${approved ? "Unapprove" : "Approve"} post for ${dayLabel(p.date)}`} title={approved ? "Unapprove" : "Approve"} disabled={actions.busy !== null} onClick={() => void actions.approve(p)}>
                          {actions.isBusy(p.id, "approve") ? <Loader2 className="animate-spin" /> : approved ? <Undo2 /> : <Check />}
                        </Button>
                        <Button variant="ghost" size="icon-sm" aria-label={`Send post for ${dayLabel(p.date)} to the Humanizer`} title="Send to Humanizer" disabled={actions.busy !== null} onClick={() => void actions.humanize(p)}>
                          {actions.isBusy(p.id, "humanize") ? <Loader2 className="animate-spin" /> : <Wand2 />}
                        </Button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Card>
      )}

      <p className="text-xs text-muted-foreground">
        Showing {rows.length} of {posts.length} posts.
      </p>
      <EditPostDialog post={editing} onClose={() => setEditingId(null)} />
    </div>
  )
}

function Filter({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: [string, string][] }) {
  return (
    <label className="block space-y-1 text-xs font-medium text-muted-foreground">
      {label}
      <Select value={value} onChange={(e) => onChange(e.target.value)} className="block w-40 text-foreground">
        {options.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </Select>
    </label>
  )
}
