import { Check } from "lucide-react"

import { cn } from "@/lib/utils"

/** Numbered circles joined by a line. Finished steps can be clicked to go back when `onSelect` is given. */
export function Stepper({ steps, current, onSelect }: { steps: readonly string[]; current: number; onSelect?: (index: number) => void }) {
  return (
    <ol aria-label="Progress" className="flex">
      {steps.map((title, i) => {
        const done = i < current
        const active = i === current
        return (
          <li key={title} aria-current={active ? "step" : undefined} className="relative flex min-w-0 flex-1 flex-col items-center gap-2 text-center">
            {i > 0 && <span aria-hidden className={cn("absolute end-1/2 top-5 h-0.5 w-full -translate-y-1/2", i <= current ? "bg-primary" : "bg-border")} />}
            <button
              type="button"
              disabled={!done || !onSelect}
              onClick={() => onSelect?.(i)}
              aria-label={`Step ${i + 1}: ${title}`}
              className={cn(
                "relative z-1 flex size-10 items-center justify-center rounded-full border-2 text-sm font-semibold transition-colors",
                done || active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-surface text-muted-foreground",
                active && "ring-4 ring-primary/20"
              )}
            >
              {done ? <Check aria-hidden className="size-5" /> : i + 1}
            </button>
            <span aria-hidden className={cn("px-1 text-xs md:text-sm", active ? "font-semibold" : "text-muted-foreground")}>
              {title}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
