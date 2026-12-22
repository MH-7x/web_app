import { Badge } from "@/components/ui/badge"
import type { SocialCalendarStatus, SocialPostStatus } from "@/lib/social-types"

type BadgeTone = "muted" | "warning" | "success" | "info"

/** Shared badges for Social Calendar v2. */

export const CALENDAR_STATUS_STYLE: Record<SocialCalendarStatus, { label: string; badge: BadgeTone }> = {
  draft: { label: "Draft", badge: "muted" },
  reviewing: { label: "Reviewing", badge: "warning" },
  approved: { label: "Approved", badge: "success" },
  exported: { label: "Exported", badge: "info" },
}

export const POST_STATUS_STYLE: Record<SocialPostStatus, { label: string; badge: BadgeTone }> = {
  draft: { label: "Draft", badge: "muted" },
  approved: { label: "Approved", badge: "success" },
  exported: { label: "Exported", badge: "info" },
}

export function CalendarStatusBadge({ status, className }: { status: SocialCalendarStatus; className?: string }) {
  const s = CALENDAR_STATUS_STYLE[status] ?? CALENDAR_STATUS_STYLE.draft
  return (
    <Badge variant={s.badge} className={className}>
      {s.label}
    </Badge>
  )
}

export function PostStatusBadge({ status, className }: { status: SocialPostStatus; className?: string }) {
  const s = POST_STATUS_STYLE[status] ?? POST_STATUS_STYLE.draft
  return (
    <Badge variant={s.badge} className={className}>
      {s.label}
    </Badge>
  )
}

export function LanguageBadge({ language }: { language: string }) {
  return (
    <Badge variant={language === "ar" ? "default" : "muted"} lang={language === "ar" ? "ar" : undefined}>
      {language === "ar" ? "AR" : "EN"}
    </Badge>
  )
}
