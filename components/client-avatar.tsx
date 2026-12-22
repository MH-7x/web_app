import { cn } from "@/lib/utils"

// Tints come from the theme tokens so they follow light and dark.
const TINTS = [
  "bg-primary-light text-primary",
  "bg-info-light text-info-text",
  "bg-success-light text-success-text",
  "bg-warning-light text-warning-text",
  "bg-muted text-muted-foreground",
]

function hash(value: string) {
  let h = 0
  for (const ch of value) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return h
}

export function initials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean)
  return ((words[0]?.[0] ?? "") + (words[1]?.[0] ?? "")).toUpperCase() || "?"
}

export function ClientAvatar({
  id,
  name,
  className,
  color,
}: {
  id: string
  name: string
  className?: string
  color?: string | null
}) {
  return (
    <span
      aria-hidden
      style={color ? { backgroundColor: color, color: "white" } : undefined}
      className={cn(
        "flex size-9 shrink-0 items-center justify-center rounded-lg text-xs font-semibold",
        !color && TINTS[hash(id) % TINTS.length],
        className
      )}
    >
      {initials(name)}
    </span>
  )
}
