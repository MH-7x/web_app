"use client"

import { Check, ChevronDown, Loader2, Pencil, RefreshCw, Undo2, Wand2, X } from "lucide-react"
import { useState } from "react"

import { CopyButton } from "@/components/copy-button"
import { HashtagList, KeywordHighlight, LanguageBadge, PillarBadge, StatusBadge } from "@/components/social/parts"
import { confirmRegenerate, usePostActions } from "@/components/social/use-post-actions"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog"
import { Input, Label, Textarea } from "@/components/ui/input"
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet"
import { longDayLabel } from "@/lib/gbp-posts-types"
import { PLATFORM_LABEL, cleanHashtags, timeLabel, type SocialPostDTO } from "@/lib/social-types"
import { cn } from "@/lib/utils"

const words = (s: string) => s.trim().split(/\s+/).filter(Boolean).length
const stamp = (iso: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Dubai" }).format(new Date(iso))

/* ------------------------------------------------------------------ editor */

/** Inline form for every editable field of a post, with the same limits the API enforces. */
export function PostEditor({ post, saving, onSave, onCancel }: { post: SocialPostDTO; saving: boolean; onSave: (fields: Partial<SocialPostDTO>) => void; onCancel: () => void }) {
  const [draft, setDraft] = useState({ headline: post.headline, caption: post.caption, primaryKeyword: post.primaryKeyword, hashtags: post.hashtags, imagePrompt: post.imagePrompt })
  const dir = post.language === "ar" ? "rtl" : "ltr"
  const set = (key: keyof typeof draft) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setDraft((d) => ({ ...d, [key]: e.target.value }))

  const headlineWords = words(draft.headline.replace(/#\S+/g, ""))
  const tags = cleanHashtags(draft.hashtags).length
  const problems = [
    !draft.caption.trim() && "The caption can't be empty.",
    (headlineWords < 3 || headlineWords > 8) && "The headline must be 3 to 8 words.",
    !draft.primaryKeyword.trim() && "Add the primary keyword.",
    tags < 1 && "Add at least one hashtag.",
    tags > 30 && "Use 30 hashtags at most.",
    !draft.imagePrompt.trim() && "The image prompt can't be empty.",
  ].filter(Boolean) as string[]

  const changed = (Object.keys(draft) as (keyof typeof draft)[]).filter((k) => draft[k].trim() !== post[k])

  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault()
        if (problems.length || !changed.length) return
        onSave(Object.fromEntries(changed.map((k) => [k, draft[k].trim()])))
      }}
    >
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="sp-headline">Headline</Label>
          <span className={cn("font-mono text-xs tabular-nums", headlineWords < 3 || headlineWords > 8 ? "font-semibold text-destructive" : "text-muted-foreground")}>{headlineWords} / 3-8 words</span>
        </div>
        <Input id="sp-headline" dir={dir} value={draft.headline} onChange={set("headline")} />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="sp-caption">Caption</Label>
          <span className="font-mono text-xs text-muted-foreground tabular-nums">{words(draft.caption)} words</span>
        </div>
        <Textarea id="sp-caption" dir={dir} value={draft.caption} onChange={set("caption")} className="field-sizing-content min-h-48 leading-relaxed" />
        {post.humanizedCaption && draft.caption.trim() !== post.caption && <p className="text-xs text-amber-700 dark:text-amber-300">Changing the caption removes the humanized version. Send it to the Humanizer again afterwards.</p>}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="sp-keyword">Primary keyword</Label>
        <Input id="sp-keyword" dir={dir} value={draft.primaryKeyword} onChange={set("primaryKeyword")} maxLength={80} />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <Label htmlFor="sp-hashtags">Hashtags</Label>
          <span className="font-mono text-xs text-muted-foreground tabular-nums">{tags} tags</span>
        </div>
        <Input id="sp-hashtags" dir={dir} value={draft.hashtags} onChange={set("hashtags")} placeholder="#Brand #CityService" />
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="sp-image">Image prompt</Label>
        <Textarea id="sp-image" value={draft.imagePrompt} onChange={set("imagePrompt")} className="field-sizing-content min-h-24" />
      </div>

      {problems.length > 0 && (
        <ul role="alert" className="space-y-0.5 text-xs text-destructive">
          {problems.map((p) => (
            <li key={p}>{p}</li>
          ))}
        </ul>
      )}

      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" size="lg" onClick={onCancel} disabled={saving}>
          <X /> Cancel
        </Button>
        <Button type="submit" size="lg" disabled={saving || problems.length > 0 || changed.length === 0}>
          {saving ? <Loader2 className="animate-spin" /> : <Check />} Save changes
        </Button>
      </div>
    </form>
  )
}

/** The edit form in a dialog, for the list view. */
export function EditPostDialog({ post, onClose }: { post: SocialPostDTO | null; onClose: () => void }) {
  const actions = usePostActions()
  return (
    <Dialog open={post !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-w-2xl">
        {post && (
          <>
            <DialogTitle>Edit post</DialogTitle>
            <DialogDescription>
              {longDayLabel(post.date)} at {timeLabel(post.time)}
            </DialogDescription>
            <div className="mt-4">
              <PostEditor
                key={post.id}
                post={post}
                saving={actions.isBusy(post.id, "save")}
                onCancel={onClose}
                onSave={async (fields) => {
                  if (await actions.save(post, fields)) onClose()
                }}
              />
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

/* ------------------------------------------------------------------- sheet */

/** The side panel for one post: read it, edit it, regenerate it, approve it, humanize it. */
export function PostDetailSheet({ post, onClose }: { post: SocialPostDTO | null; onClose: () => void }) {
  return (
    <Sheet open={post !== null} onOpenChange={(open) => !open && onClose()}>
      <SheetContent>{post && <PostDetail key={post.id} post={post} />}</SheetContent>
    </Sheet>
  )
}

function PostDetail({ post }: { post: SocialPostDTO }) {
  const actions = usePostActions()
  const [editing, setEditing] = useState(false)
  const [view, setView] = useState<"humanized" | "original">("humanized")
  const ar = post.language === "ar"
  const dir = ar ? "rtl" : "ltr"
  const humanized = post.humanizedCaption?.trim() ?? ""
  const showing = humanized && view === "humanized" ? humanized : post.caption
  const busy = actions.busy !== null
  const approved = post.status !== "draft"

  return (
    <div className="space-y-5 pr-8">
      <div className="space-y-2">
        <SheetTitle>{longDayLabel(post.date)}</SheetTitle>
        <SheetDescription>
          {timeLabel(post.time)} GST · Week {post.weekNumber} · {PLATFORM_LABEL[post.platform] ?? post.platform}
        </SheetDescription>
        <div className="flex flex-wrap items-center gap-2">
          <PillarBadge name={post.pillarName} color={post.pillarColor} />
          <StatusBadge status={post.status} />
          <LanguageBadge language={post.language} />
          {post.humanizedCaption && post.status !== "humanized" && <Badge variant="outline">Humanized</Badge>}
          {post.isEdited && <Badge variant="outline">Edited</Badge>}
        </div>
      </div>

      {editing ? (
        <PostEditor
          post={post}
          saving={actions.isBusy(post.id, "save")}
          onCancel={() => setEditing(false)}
          onSave={async (fields) => {
            if (await actions.save(post, fields)) setEditing(false)
          }}
        />
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setEditing(true)} disabled={busy}>
              <Pencil /> Edit
            </Button>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => {
                if (confirmRegenerate()) void actions.regenerate(post)
              }}
            >
              <RefreshCw className={cn(actions.isBusy(post.id, "regenerate") && "animate-spin")} /> {actions.isBusy(post.id, "regenerate") ? "Regenerating…" : "Regenerate"}
            </Button>
            <Button variant={approved ? "secondary" : "default"} disabled={busy} onClick={() => void actions.approve(post)}>
              {actions.isBusy(post.id, "approve") ? <Loader2 className="animate-spin" /> : approved ? <Undo2 /> : <Check />} {approved ? "Unapprove" : "Approve"}
            </Button>
            <Button variant="outline" disabled={busy} onClick={() => void actions.humanize(post)}>
              {actions.isBusy(post.id, "humanize") ? <Loader2 className="animate-spin" /> : <Wand2 />} {actions.isBusy(post.id, "humanize") ? "Humanizing…" : humanized ? "Humanize again" : "Send to Humanizer"}
            </Button>
          </div>

          <h3 dir="auto" className="text-2xl leading-snug font-bold tracking-tight">
            {post.headline}
          </h3>

          <section className="space-y-2" aria-label="Caption">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                Caption · keyword <span className="font-semibold text-primary normal-case" dir="auto">{post.primaryKeyword}</span>
              </p>
              <div className="flex items-center gap-2">
                {humanized && (
                  <div role="group" aria-label="Which caption" className="flex rounded-md border border-border p-0.5 text-xs">
                    {(["humanized", "original"] as const).map((v) => (
                      <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)} className={cn("rounded px-2 py-0.5 capitalize", view === v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}>
                        {v}
                      </button>
                    ))}
                  </div>
                )}
                <CopyButton text={showing} label="Copy" />
              </div>
            </div>
            <div dir={dir} lang={post.language} className="rounded-md border border-border bg-muted/30 p-3 text-[15px]">
              <KeywordHighlight text={showing} keyword={post.primaryKeyword} />
            </div>
            {humanized && <p className="text-xs text-muted-foreground">The CSV export uses the humanized caption.</p>}
          </section>

          <section className="space-y-2" aria-label="Hashtags">
            <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Hashtags</p>
            <HashtagList hashtags={post.hashtags} />
          </section>

          {post.locationKeywords.length > 0 && (
            <section className="space-y-2" aria-label="Location keywords">
              <p className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">Location keywords</p>
              <ul className="flex flex-wrap gap-1.5">
                {post.locationKeywords.map((k) => (
                  <li key={k}>
                    <Badge variant="outline" dir="auto">
                      {k}
                    </Badge>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <details className="group rounded-md border border-border">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-sm font-medium">
              Image prompt
              <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" />
            </summary>
            <div className="space-y-2 border-t border-border p-3">
              <p className="text-sm text-muted-foreground">{post.imagePrompt}</p>
              <CopyButton text={post.imagePrompt} label="Copy prompt" />
            </div>
          </details>

          <p className="flex items-center gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
            <StatusBadge status={post.status} /> Last updated {stamp(post.updatedAt)} (Dubai time)
          </p>
        </>
      )}
    </div>
  )
}
