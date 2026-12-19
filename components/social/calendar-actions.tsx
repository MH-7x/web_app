"use client"

import { Check, Download, Loader2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { Button, buttonVariants } from "@/components/ui/button"
import { exportableCount, type SocialCalendarDTO, type SocialPostDTO } from "@/lib/social-types"
import { cn } from "@/lib/utils"

/** Approve All and Export CSV for a calendar: the bulk actions shared by the calendar view and the list view. */
export function CalendarActions({ calendar, posts, className }: { calendar: SocialCalendarDTO; posts: SocialPostDTO[]; className?: string }) {
  const router = useRouter()
  const [approving, setApproving] = useState(false)
  const drafts = posts.filter((p) => p.status === "draft").length
  const exportable = exportableCount(posts)

  async function approveAll() {
    setApproving(true)
    try {
      const res = await fetch(`/api/social/calendars/${calendar.id}/approve`, { method: "POST" })
      const body = (await res.json().catch(() => null)) as { error?: string; approved?: number } | null
      if (!res.ok) throw new Error(body?.error ?? `Request failed (${res.status}).`)
      router.refresh()
      toast.success(`${body?.approved ?? 0} ${body?.approved === 1 ? "post" : "posts"} approved`)
    } catch (e) {
      toast.error("Couldn't approve", { description: e instanceof Error ? e.message : "Something went wrong. Please try again." })
    } finally {
      setApproving(false)
    }
  }

  return (
    <div className={cn("flex flex-wrap items-center gap-2", className)}>
      <Button variant="outline" size="lg" disabled={drafts === 0 || approving} onClick={() => void approveAll()}>
        {approving ? <Loader2 className="animate-spin" /> : <Check />} Approve all{drafts > 0 ? ` (${drafts})` : ""}
      </Button>
      {exportable > 0 ? (
        <a
          href={`/api/social/calendars/${calendar.id}/export`}
          // the download marks the posts as exported, so reload their status once it has been sent
          onClick={() => setTimeout(() => router.refresh(), 1500)}
          className={buttonVariants({ size: "lg" })}
        >
          <Download /> Export {exportable} approved {exportable === 1 ? "post" : "posts"}
        </a>
      ) : (
        <Button size="lg" disabled title="Approve at least one post to export a CSV">
          <Download /> Export CSV
        </Button>
      )}
    </div>
  )
}
