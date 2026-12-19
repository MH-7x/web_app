import { PillarDot, STATUS_STYLE } from "@/components/social/parts"
import { timeLabel, type SocialPostDTO } from "@/lib/social-types"
import { cn } from "@/lib/utils"

/** The small card for a day cell of the calendar grid: pillar colour, headline, time and status. */
export function PostCard({ post, selected, onSelect }: { post: SocialPostDTO; selected: boolean; onSelect: () => void }) {
  const status = STATUS_STYLE[post.status]
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      aria-label={`${post.headline}, ${post.pillarName}, ${status.label}, ${timeLabel(post.time)}`}
      title={post.headline}
      className={cn(
        "flex w-full min-w-0 flex-col gap-0.5 rounded-md border border-border bg-card px-1.5 py-1 text-start text-[11px] leading-tight transition-colors hover:bg-muted",
        selected && "border-primary bg-primary/5"
      )}
      style={{ borderInlineStartWidth: 3, borderInlineStartColor: post.pillarColor }}
    >
      <span dir="auto" className="truncate font-semibold">
        {post.headline}
      </span>
      <span className="flex items-center justify-between gap-1 text-muted-foreground">
        <span className="flex items-center gap-1 tabular-nums">
          <PillarDot color={post.pillarColor} className="size-1.5" />
          {timeLabel(post.time)}
        </span>
        <span className="flex items-center gap-1" title={status.label}>
          <span className={cn("size-1.5 rounded-full", status.dot)} />
          <span className="max-xl:sr-only">{status.label}</span>
        </span>
      </span>
    </button>
  )
}
