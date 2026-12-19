"use client"

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react"
import { useMemo, useState } from "react"

import { CalendarActions } from "@/components/social/calendar-actions"
import { PillarDot } from "@/components/social/parts"
import { PostCard } from "@/components/social/post-card"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { monthGrid, monthLabel, shiftMonth } from "@/lib/gbp-posts-types"
import { weekNumberFor, type SocialCalendarDTO, type SocialPostDTO } from "@/lib/social-types"
import { cn } from "@/lib/utils"

const DOW = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"]

/** The month the calendar opens on: this month when it is inside the calendar's range, otherwise the first month. */
function openingMonth(calendar: SocialCalendarDTO, today: string) {
  return today >= calendar.startDate && today <= calendar.endDate ? today.slice(0, 7) : calendar.startDate.slice(0, 7)
}

/** Monthly grid of the calendar's posts. Week numbers run down the left edge; a post's colour is its pillar's. */
export function CalendarView({ calendar, posts, today, selectedId, onSelect }: { calendar: SocialCalendarDTO; posts: SocialPostDTO[]; today: string; selectedId: string | null; onSelect: (id: string) => void }) {
  const [month, setMonth] = useState(() => openingMonth(calendar, today))
  const firstMonth = calendar.startDate.slice(0, 7)
  const lastMonth = calendar.endDate.slice(0, 7)

  const byDate = useMemo(() => {
    const map = new Map<string, SocialPostDTO[]>()
    for (const p of posts) map.set(p.date, [...(map.get(p.date) ?? []), p])
    for (const list of map.values()) list.sort((a, b) => a.time.localeCompare(b.time))
    return map
  }, [posts])

  const pillars = useMemo(() => [...new Map(posts.map((p) => [p.pillarName, p.pillarColor])).entries()], [posts])
  const cells = monthGrid(month)
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7))
  const lastWeek = weekNumberFor(calendar.endDate, calendar.startDate)
  const inMonth = posts.filter((p) => p.date.startsWith(month)).length

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center rounded-md border border-border">
          <Button variant="ghost" size="icon-lg" aria-label="Previous month" disabled={month <= firstMonth} onClick={() => setMonth(shiftMonth(month, -1))}>
            <ChevronLeft />
          </Button>
          <span className="flex min-w-44 items-center justify-center gap-2 px-2 text-sm font-medium">
            <CalendarDays className="size-4 text-muted-foreground" /> {monthLabel(month)}
          </span>
          <Button variant="ghost" size="icon-lg" aria-label="Next month" disabled={month >= lastMonth} onClick={() => setMonth(shiftMonth(month, 1))}>
            <ChevronRight />
          </Button>
        </div>
        <CalendarActions calendar={calendar} posts={posts} />
      </div>

      <Card className="space-y-3 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <ul className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground" aria-label="Pillars">
            {pillars.map(([name, color]) => (
              <li key={name} className="flex items-center gap-1.5">
                <PillarDot color={color} /> {name}
              </li>
            ))}
          </ul>
          <p className="text-xs text-muted-foreground">
            {inMonth} {inMonth === 1 ? "post" : "posts"} in {monthLabel(month)}
          </p>
        </div>

        <div role="grid" aria-label={`${monthLabel(month)} social posts`} className="overflow-x-auto">
          <div className="min-w-[760px]">
            <div role="row" className="mb-1 grid grid-cols-[2rem_repeat(7,minmax(0,1fr))] gap-1">
              <span role="columnheader" className="py-1.5 text-center text-[10px] font-medium text-muted-foreground">
                WK
              </span>
              {DOW.map((d) => (
                <div key={d} role="columnheader" className="py-1.5 text-center text-xs font-medium text-muted-foreground">
                  {d}
                </div>
              ))}
            </div>
            <div className="space-y-1">
              {weeks.map((week) => {
                const n = weekNumberFor(week[0].key, calendar.startDate)
                return (
                  <div key={week[0].key} role="row" className="grid grid-cols-[2rem_repeat(7,minmax(0,1fr))] gap-1">
                    <span role="rowheader" aria-label={n >= 1 && n <= lastWeek ? `Week ${n}` : undefined} className="flex items-start justify-center pt-2 text-[11px] font-medium text-muted-foreground tabular-nums">
                      {n >= 1 && n <= lastWeek ? n : ""}
                    </span>
                    {week.map(({ key, inMonth: here }) => {
                      const dayPosts = byDate.get(key) ?? []
                      const inRange = key >= calendar.startDate && key <= calendar.endDate
                      const isToday = key === today
                      return (
                        <div
                          key={key}
                          role="gridcell"
                          className={cn("min-h-[5.5rem] space-y-1 rounded-md border p-1", isToday ? "border-primary/60" : "border-border", !here && "opacity-40", !inRange && !dayPosts.length && "bg-muted/30")}
                        >
                          <span className={cn("block px-0.5 text-[11px]", isToday ? "font-semibold text-primary" : "text-muted-foreground")}>{Number(key.slice(8))}</span>
                          {dayPosts.map((p) => (
                            <PostCard key={p.id} post={p} selected={p.id === selectedId} onSelect={() => onSelect(p.id)} />
                          ))}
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
    </div>
  )
}
