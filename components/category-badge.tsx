import { Badge } from "@/components/ui/badge"
import { CATEGORY_INFO, type ClientCategory } from "@/lib/constants"
import { cn } from "@/lib/utils"

const TONE = { moving: "default", used_furniture: "info", pickup_rental: "success" } as const satisfies Record<ClientCategory, string>

/** `label` replaces the category name, e.g. to show a client's name in its category colour. */
export function CategoryBadge({ category, label, className }: { category: ClientCategory; label?: string; className?: string }) {
  return (
    <Badge variant={TONE[category]} className={cn(category === "moving" && "text-primary", className)}>
      {label ?? CATEGORY_INFO[category].short}
    </Badge>
  )
}
