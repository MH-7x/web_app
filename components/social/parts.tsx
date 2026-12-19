import { Badge } from "@/components/ui/badge"
import type { SocialCalendarStatus, SocialPostStatus } from "@/lib/social-types"
import { cn } from "@/lib/utils"

/** Shared badges for Social Calendar v2. */

export const CALENDAR_STATUS_STYLE: Record<SocialCalendarStatus, { label: string; dot: string; badge: string }> = {
  draft: { label: "Draft", dot: "bg-stone-400", badge: "bg-muted text-muted-foreground" },
  reviewing: { label: "Reviewing", dot: "bg-amber-500", badge: "bg-amber-500/15 text-amber-700 dark:text-amber-300" },
  approved: { label: "Approved", dot: "bg-teal-600", badge: "bg-primary/15 text-primary dark:bg-primary/30 dark:text-chart-1" },
  exported: { label: "Exported", dot: "bg-emerald-600", badge: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
}

export const POST_STATUS_STYLE: Record<SocialPostStatus, { label: string; dot: string; badge: string }> = {
  draft: { label: "Draft", dot: "bg-stone-400", badge: "bg-muted text-muted-foreground" },
  approved: { label: "Approved", dot: "bg-teal-600", badge: "bg-primary/15 text-primary dark:bg-primary/30 dark:text-chart-1" },
  exported: { label: "Exported", dot: "bg-emerald-600", badge: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300" },
}

export function CalendarStatusBadge({ status, className }: { status: SocialCalendarStatus; className?: string }) {
  const s = CALENDAR_STATUS_STYLE[status] ?? CALENDAR_STATUS_STYLE.draft
  return (
    <span className={cn("inline-flex w-fit shrink-0 items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap", s.badge, className)}>
      <span className={cn("size-1.5 rounded-full", s.dot)} />
      {s.label}
    </span>
  )
}

export function PostStatusBadge({ status, className }: { status: SocialPostStatus; className?: string }) {
  const s = POST_STATUS_STYLE[status] ?? POST_STATUS_STYLE.draft
  return (
    <span className={cn("inline-flex w-fit shrink-0 items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap", s.badge, className)}>
      <span className={cn("size-1.5 rounded-full", s.dot)} />
      {s.label}
    </span>
  )
}

export function LanguageBadge({ language }: { language: string }) {
  return (
    <Badge variant={language === "ar" ? "default" : "muted"} lang={language === "ar" ? "ar" : undefined}>
      {language === "ar" ? "AR" : "EN"}
    </Badge>
  )
}
