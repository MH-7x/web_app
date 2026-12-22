"use client"

import { ChevronDown } from "lucide-react"
import { Fragment, useState } from "react"

import { PostStatusBadge } from "@/components/social/parts"
import { PostCard } from "@/components/social/post-card"
import { Button } from "@/components/ui/button"
import { formatShortDate, type SocialPostDTO } from "@/lib/social-types"
import { cn } from "@/lib/utils"

/** One row per post. A row opens to the full post, where it can be copied and edited. */
export function PostTable({ posts, onUpdated }: { posts: SocialPostDTO[]; onUpdated: (post: SocialPostDTO) => void }) {
  const [open, setOpen] = useState<Set<string>>(new Set())

  const toggle = (id: string) =>
    setOpen((cur) => {
      const next = new Set(cur)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  return (
    <div className="rounded-xl border border-border bg-card">
      <table className="data-table w-full text-sm">
        <thead>
          <tr>
            <th>#</th>
            <th className="max-md:hidden">Date</th>
            <th className="max-md:hidden">Time</th>
            <th>Headline</th>
            <th className="max-md:hidden">Status</th>
            <th>
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {posts.map((post) => {
            const expanded = open.has(post.id)
            return (
              <Fragment key={post.id}>
                <tr className="cursor-pointer" onClick={() => toggle(post.id)}>
                  <td className="font-semibold tabular-nums">{post.postNumber}</td>
                  <td className="whitespace-nowrap text-muted-foreground max-md:hidden">{formatShortDate(post.postDate)}</td>
                  <td className="whitespace-nowrap text-muted-foreground max-md:hidden">{post.postTime}</td>
                  <td className="w-full">
                    <p dir="auto" className="line-clamp-2">
                      {post.headline}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted-foreground md:hidden">
                      {formatShortDate(post.postDate)} {post.postTime}
                      <PostStatusBadge status={post.status} />
                    </p>
                  </td>
                  <td className="max-md:hidden">
                    <PostStatusBadge status={post.status} />
                  </td>
                  <td>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-expanded={expanded}
                      aria-label={`${expanded ? "Close" : "Open"} post ${post.postNumber}`}
                      onClick={(e) => {
                        e.stopPropagation()
                        toggle(post.id)
                      }}
                    >
                      <ChevronDown className={cn("transition-transform", expanded && "rotate-180")} />
                    </Button>
                  </td>
                </tr>
                {expanded && (
                  <tr>
                    <td colSpan={6}>
                      <PostCard post={post} defaultExpanded onUpdated={onUpdated} />
                    </td>
                  </tr>
                )}
              </Fragment>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
