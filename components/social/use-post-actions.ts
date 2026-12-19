"use client"

import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import type { SocialPostDTO } from "@/lib/social-types"

export type PostAction = "approve" | "regenerate" | "humanize" | "save"

const DONE: Record<PostAction, string> = { approve: "Post updated", regenerate: "Post rewritten", humanize: "Caption humanized", save: "Post saved" }

/** What the single-post buttons do, shared by the list, the detail panel and the edit dialog. Refreshes the page data after each. */
export function usePostActions() {
  const router = useRouter()
  const [busy, setBusy] = useState<{ id: string; action: PostAction } | null>(null)

  async function request(post: Pick<SocialPostDTO, "id">, action: PostAction, url: string, init: RequestInit = { method: "POST" }) {
    if (busy) return false
    setBusy({ id: post.id, action })
    try {
      const res = await fetch(url, { headers: { "Content-Type": "application/json" }, ...init })
      const body = (await res.json().catch(() => null)) as { error?: string; warnings?: string[] } | null
      if (!res.ok) throw new Error(body?.error ?? `Request failed (${res.status}).`)
      router.refresh()
      toast.success(DONE[action], body?.warnings?.length ? { description: body.warnings.join(" ") } : undefined)
      return true
    } catch (e) {
      toast.error("That didn't work", { description: e instanceof Error ? e.message : "Something went wrong. Please try again." })
      return false
    } finally {
      setBusy(null)
    }
  }

  return {
    busy,
    isBusy: (id: string, action?: PostAction) => busy?.id === id && (!action || busy.action === action),
    approve: (post: SocialPostDTO) => request(post, "approve", `/api/social/posts/${post.id}/approve`),
    regenerate: (post: SocialPostDTO) => request(post, "regenerate", `/api/social/posts/${post.id}/regenerate`),
    humanize: (post: SocialPostDTO) => request(post, "humanize", `/api/social/posts/${post.id}/humanize`),
    save: (post: SocialPostDTO, fields: Partial<Pick<SocialPostDTO, "caption" | "hashtags" | "headline" | "imagePrompt" | "primaryKeyword">>) =>
      request(post, "save", `/api/social/posts/${post.id}`, { method: "PUT", body: JSON.stringify(fields) }),
  }
}

/** Confirm before throwing away edits. */
export const confirmRegenerate = () => window.confirm("Replace this post with a new version? Your edits and any humanized version will be lost, and it goes back to draft.")
