import { cn } from "@/lib/utils"

/** The row that holds a page's tabs. Scrolls sideways on a phone. */
export const tabListClass = "flex gap-1 overflow-x-auto border-b border-border"

export const tabClass = (active: boolean) =>
  cn(
    "flex min-h-11 shrink-0 items-center gap-2 border-b-2 px-4 text-sm font-medium whitespace-nowrap transition-colors [&_svg]:size-4",
    active ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
  )

/** A selectable filter or option chip. */
export const chipClass = (active: boolean) =>
  cn(
    "inline-flex h-10 items-center justify-center gap-2 rounded-lg border px-3 text-sm whitespace-nowrap transition-colors disabled:pointer-events-none disabled:opacity-50",
    active ? "border-primary bg-primary-light font-medium text-primary" : "border-border bg-surface hover:border-border-hover"
  )
