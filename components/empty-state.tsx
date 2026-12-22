import type { LucideIcon } from "lucide-react"

import { cn } from "@/lib/utils"

/** An empty module or list: what is missing, why, and the obvious next step (pass buttons or links as children). */
export function EmptyState({
  icon: Icon,
  title,
  description,
  children,
  className,
}: {
  icon: LucideIcon
  title: string
  description: React.ReactNode
  children?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("flex flex-col items-center gap-2 rounded-xl border border-border bg-card px-4 py-12 text-center md:px-6", className)}>
      <Icon aria-hidden className="size-12 text-subtle" />
      <h2 className="mt-2 text-lg font-semibold">{title}</h2>
      <p className="max-w-md text-sm text-muted-foreground">{description}</p>
      {children && <div className="mt-4 flex flex-wrap items-center justify-center gap-2">{children}</div>}
    </div>
  )
}
