import { Badge } from "@/components/ui/badge"
import { splitHashtags, type SocialPostStatus } from "@/lib/social-types"
import { cn } from "@/lib/utils"

/** Small shared pieces of the Social Calendar: badges, the keyword highlight and the hashtag list. */

export const STATUS_STYLE: Record<SocialPostStatus, { label: string; dot: string; badge: string }> = {
  draft: { label: "Draft", dot: "bg-amber-500", badge: "bg-amber-500/15 text-amber-700 dark:text-amber-300" },
  approved: { label: "Approved", dot: "bg-sky-500", badge: "bg-sky-500/15 text-sky-700 dark:text-sky-300" },
  humanized: { label: "Humanized", dot: "bg-violet-500", badge: "bg-violet-500/15 text-violet-700 dark:text-violet-300" },
  exported: { label: "Exported", dot: "bg-emerald-600", badge: "bg-emerald-600/15 text-emerald-700 dark:text-emerald-300" },
}

export function StatusBadge({ status, className }: { status: SocialPostStatus; className?: string }) {
  const s = STATUS_STYLE[status] ?? STATUS_STYLE.draft
  return (
    <span className={cn("inline-flex w-fit shrink-0 items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium whitespace-nowrap", s.badge, className)}>
      <span className={cn("size-1.5 rounded-full", s.dot)} /> {s.label}
    </span>
  )
}

export function PillarDot({ color, className }: { color: string; className?: string }) {
  return <span aria-hidden className={cn("inline-block size-2 shrink-0 rounded-full", className)} style={{ backgroundColor: color }} />
}

export function PillarBadge({ name, color, className }: { name: string; color: string; className?: string }) {
  return (
    <span className={cn("inline-flex max-w-full items-center gap-1.5 rounded-md border border-border px-2 py-0.5 text-xs font-medium", className)}>
      <PillarDot color={color} />
      <span className="truncate">{name}</span>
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

const STOP = new Set(["in", "the", "a", "an", "of", "for", "and", "to", "near", "me"])
const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")

/**
 * The caption with the primary keyword picked out. The exact phrase is highlighted where it first appears; when the
 * wording differs a little (plural, word order) the keyword's words are highlighted in the first line instead.
 */
export function KeywordHighlight({ text, keyword, className }: { text: string; keyword: string; className?: string }) {
  const mark = (s: string) => <mark className="rounded-sm bg-primary/15 px-0.5 font-semibold text-primary [color:inherit] dark:bg-primary/40">{s}</mark>
  const phrase = keyword.trim()
  const exact = phrase ? new RegExp(escape(phrase), "i").exec(text) : null

  let parts: React.ReactNode[]
  if (exact) {
    parts = [text.slice(0, exact.index), mark(exact[0]), text.slice(exact.index + exact[0].length)]
  } else {
    const words = phrase
      .toLowerCase()
      .split(/[^\p{L}\p{N}]+/u)
      .filter((w) => w.length >= 3 && !STOP.has(w))
    const lineEnd = text.indexOf("\n") === -1 ? text.length : text.indexOf("\n")
    const line = text.slice(0, lineEnd)
    if (!words.length) parts = [text]
    else {
      const re = new RegExp(`(${words.map((w) => escape(w.length > 5 ? w.slice(0, 5) : w)).join("|")})[\\p{L}\\p{N}]*`, "giu")
      parts = []
      let last = 0
      for (const m of line.matchAll(re)) {
        parts.push(line.slice(last, m.index), mark(m[0]))
        last = m.index + m[0].length
      }
      parts.push(line.slice(last), text.slice(lineEnd))
    }
  }

  return (
    <p className={cn("leading-relaxed whitespace-pre-wrap", className)}>
      {parts.map((p, i) => (
        <span key={i}>{p}</span>
      ))}
    </p>
  )
}

export function HashtagList({ hashtags, className }: { hashtags: string; className?: string }) {
  const tags = splitHashtags(hashtags)
  if (!tags.length) return <p className="text-sm text-muted-foreground">No hashtags.</p>
  return (
    <ul className={cn("flex flex-wrap gap-1.5", className)}>
      {tags.map((tag) => (
        <li key={tag}>
          <Badge variant="muted" dir="auto" className="font-normal">
            {tag}
          </Badge>
        </li>
      ))}
    </ul>
  )
}
