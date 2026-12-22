import Link from "next/link"

import type { ActivityItem } from "@/lib/activity"
import { timeAgo } from "@/lib/format"
import { cn } from "@/lib/utils"

const DOT: Record<ActivityItem["kind"], string> = {
  content: "bg-primary",
  "gbp-posts": "bg-info",
  calendar: "bg-success",
  audit: "bg-warning",
  proposal: "bg-subtle",
}

/** Recent work as a timeline: a coloured dot per kind, what was made, and when. */
export function ActivityList({ items, now }: { items: ActivityItem[]; now: Date }) {
  return (
    <ol className="divide-y divide-border">
      {items.map((item) => (
        <li key={item.id}>
          <Link href={item.href} className="group flex items-start gap-3 py-3">
            <span aria-hidden className={cn("mt-1.5 size-2 shrink-0 rounded-full", DOT[item.kind])} />
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm group-hover:text-primary">
                <span className="font-semibold">{item.label}</span> · {item.clientName}
              </span>
              <span dir="auto" className="block truncate text-sm text-muted-foreground">
                {item.summary}
              </span>
            </span>
            <time dateTime={item.createdAt.toISOString()} className="shrink-0 text-xs text-subtle">
              {timeAgo(item.createdAt, now)}
            </time>
          </Link>
        </li>
      ))}
    </ol>
  )
}
