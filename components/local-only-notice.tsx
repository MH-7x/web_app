import { Laptop } from "lucide-react"
import type { ReactNode } from "react"

/** Shown on the live site in place of a feature that only runs from the app on your own computer (see lib/live.ts). */
export function LocalOnlyNotice({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div role="note" className="flex items-start gap-3 rounded-xl border border-info/20 bg-info-light px-4 py-4 text-sm">
      <Laptop className="mt-0.5 size-5 shrink-0 text-info-text" aria-hidden="true" />
      <div className="space-y-1">
        <p className="font-medium">{title} runs from the app on your computer</p>
        <p className="text-muted-foreground">
          Start the app on your computer to run it. Results also appear here.
        </p>
        {children}
      </div>
    </div>
  )
}
