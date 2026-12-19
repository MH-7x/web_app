"use client"

import { Check, ChevronDown, ChevronUp, Copy, ExternalLink, Image as ImageIcon, Loader2, Pencil, Save, X } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"

import { PostStatusBadge } from "@/components/social/parts"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input, Label, Textarea } from "@/components/ui/input"
import { assembleFullCaption, type SocialPostDTO } from "@/lib/social-types"
import { cn } from "@/lib/utils"

interface PostCardProps {
  post: SocialPostDTO
  onUpdated: (updated: SocialPostDTO) => void
  defaultExpanded?: boolean
}

export function PostCard({ post, onUpdated, defaultExpanded = false }: PostCardProps) {
  const [captionExpanded, setCaptionExpanded] = useState(defaultExpanded)
  const [bannerExpanded, setBannerExpanded] = useState(false)
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [copiedField, setCopiedField] = useState<"caption" | "banner" | null>(null)

  // Draft edit fields
  const [headline, setHeadline] = useState(post.headline)
  const [overview, setOverview] = useState(post.overview)
  const [whyText, setWhyText] = useState(post.whyChooseUs.join("\n"))
  const [contactInfo, setContactInfo] = useState(post.contactInfo)
  const [hashtags, setHashtags] = useState(post.hashtags)
  const [fullCaption, setFullCaption] = useState(post.fullCaption)
  const [bannerPrompt, setBannerPrompt] = useState(post.bannerPrompt)
  const [imageName, setImageName] = useState(post.imageName)
  const [manualCaptionOverride, setManualCaptionOverride] = useState(false)

  const isAr = post.language === "ar"

  function openEdit() {
    setHeadline(post.headline)
    setOverview(post.overview)
    setWhyText(post.whyChooseUs.join("\n"))
    setContactInfo(post.contactInfo)
    setHashtags(post.hashtags)
    setFullCaption(post.fullCaption)
    setBannerPrompt(post.bannerPrompt)
    setImageName(post.imageName)
    setManualCaptionOverride(false)
    setEditing(true)
  }

  function rebuildCaption(next: {
    headline?: string
    overview?: string
    whyText?: string
    contactInfo?: string
    hashtags?: string
  }) {
    if (manualCaptionOverride) return
    const h = next.headline ?? headline
    const o = next.overview ?? overview
    const w = (next.whyText ?? whyText).split(/\r?\n/).map((s) => s.trim()).filter(Boolean)
    const c = next.contactInfo ?? contactInfo
    const tags = next.hashtags ?? hashtags
    setFullCaption(
      assembleFullCaption({
        headline: h,
        overview: o,
        whyChooseUs: w,
        contactInfo: c,
        hashtags: tags,
        primaryKeyword: post.primaryKeyword,
        language: post.language,
      })
    )
  }

  async function saveEdit() {
    if (!headline.trim()) {
      toast.error("Headline cannot be empty")
      return
    }
    if (!fullCaption.trim()) {
      toast.error("Post caption cannot be empty")
      return
    }
    setSaving(true)
    try {
      const whyChooseUs = whyText
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)

      const res = await fetch(`/api/social/posts/${post.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          headline: headline.trim(),
          overview: overview.trim(),
          whyChooseUs,
          contactInfo: contactInfo.trim(),
          hashtags: hashtags.trim(),
          fullCaption: fullCaption.trim(),
          bannerPrompt: bannerPrompt.trim(),
          imageName: imageName.trim(),
        }),
      })
      const body = (await res.json().catch(() => null)) as { post?: SocialPostDTO; error?: string } | null
      if (!res.ok || !body?.post) throw new Error(body?.error ?? `Failed to save (${res.status})`)
      onUpdated(body.post)
      setEditing(false)
      toast.success(`Post #${post.postNumber} saved`)
    } catch (error) {
      toast.error("Could not save changes", { description: error instanceof Error ? error.message : "Please try again." })
    } finally {
      setSaving(false)
    }
  }

  async function copyText(text: string, field: "caption" | "banner") {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedField(field)
      setTimeout(() => setCopiedField((prev) => (prev === field ? null : prev)), 1800)
      toast.success(field === "caption" ? "Post caption copied" : "Banner prompt copied")
    } catch {
      toast.error("Clipboard copy failed")
    }
  }

  return (
    <Card className="overflow-hidden border border-border ring-0">
      {/* Top Meta Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-muted/35 px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex h-6 min-w-7 items-center justify-center rounded-md bg-foreground/8 px-1.5 font-mono text-xs font-semibold tabular-nums">
            #{post.postNumber}
          </span>
          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {post.postDate} · {post.postTime}
          </span>
          <Badge variant="default" dir={isAr ? "rtl" : undefined}>
            {post.primaryKeyword}
          </Badge>
          <PostStatusBadge status={post.status} />
          {post.isEdited && (
            <Badge variant="outline" className="text-[11px] text-amber-700 dark:text-amber-300">
              Edited
            </Badge>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {!editing ? (
            <>
              <Button variant="ghost" size="xs" onClick={() => void copyText(post.fullCaption, "caption")}>
                {copiedField === "caption" ? <Check className="text-emerald-600" /> : <Copy />}
                Copy Post
              </Button>
              <Button variant="outline" size="xs" onClick={openEdit}>
                <Pencil />
                Edit
              </Button>
            </>
          ) : (
            <>
              <Button variant="ghost" size="xs" disabled={saving} onClick={() => setEditing(false)}>
                <X /> Cancel
              </Button>
              <Button size="xs" disabled={saving} onClick={() => void saveEdit()}>
                {saving ? <Loader2 className="animate-spin" /> : <Save />}
                Save
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="space-y-3 p-4">
        {editing ? (
          <div className="space-y-4">
            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor={`headline-${post.id}`}>Headline (60–70 chars SEO title)</Label>
                <Input
                  id={`headline-${post.id}`}
                  dir={isAr ? "rtl" : undefined}
                  value={headline}
                  onChange={(e) => {
                    setHeadline(e.target.value)
                    rebuildCaption({ headline: e.target.value })
                  }}
                />
                <p className="text-[11px] text-muted-foreground tabular-nums">{headline.length} characters</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor={`img-${post.id}`}>Image Name</Label>
                <Input id={`img-${post.id}`} className="font-mono text-xs" value={imageName} onChange={(e) => setImageName(e.target.value)} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`overview-${post.id}`}>Overview</Label>
              <Textarea
                id={`overview-${post.id}`}
                dir={isAr ? "rtl" : undefined}
                rows={3}
                value={overview}
                onChange={(e) => {
                  setOverview(e.target.value)
                  rebuildCaption({ overview: e.target.value })
                }}
              />
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor={`why-${post.id}`}>Why Choose Us (one bullet per line)</Label>
                <Textarea
                  id={`why-${post.id}`}
                  dir={isAr ? "rtl" : undefined}
                  rows={4}
                  value={whyText}
                  onChange={(e) => {
                    setWhyText(e.target.value)
                    rebuildCaption({ whyText: e.target.value })
                  }}
                />
              </div>
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor={`contact-${post.id}`}>Contact Info</Label>
                  <Textarea
                    id={`contact-${post.id}`}
                    dir={isAr ? "rtl" : undefined}
                    rows={2}
                    className="min-h-16"
                    value={contactInfo}
                    onChange={(e) => {
                      setContactInfo(e.target.value)
                      rebuildCaption({ contactInfo: e.target.value })
                    }}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor={`hashtags-${post.id}`}>Hashtags</Label>
                  <Input
                    id={`hashtags-${post.id}`}
                    dir={isAr ? "rtl" : undefined}
                    value={hashtags}
                    onChange={(e) => {
                      setHashtags(e.target.value)
                      rebuildCaption({ hashtags: e.target.value })
                    }}
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor={`full-${post.id}`}>Full Caption (exported to CSV)</Label>
                {manualCaptionOverride && (
                  <button
                    type="button"
                    className="text-xs text-primary hover:underline"
                    onClick={() => {
                      setManualCaptionOverride(false)
                      setFullCaption(
                        assembleFullCaption({
                          headline,
                          overview,
                          whyChooseUs: whyText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean),
                          contactInfo,
                          hashtags,
                          primaryKeyword: post.primaryKeyword,
                          language: post.language,
                        })
                      )
                    }}
                  >
                    Sync from fields above
                  </button>
                )}
              </div>
              <Textarea
                id={`full-${post.id}`}
                dir={isAr ? "rtl" : undefined}
                rows={8}
                className="font-sans leading-relaxed"
                value={fullCaption}
                onChange={(e) => {
                  setManualCaptionOverride(true)
                  setFullCaption(e.target.value)
                }}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor={`banner-${post.id}`}>Banner Design Prompt (1080×1080)</Label>
              <Textarea id={`banner-${post.id}`} rows={5} value={bannerPrompt} onChange={(e) => setBannerPrompt(e.target.value)} />
            </div>
          </div>
        ) : (
          <>
            {/* Headline */}
            <div dir={isAr ? "rtl" : undefined} className="space-y-2">
              <h3 className="text-sm font-semibold leading-snug text-foreground">{post.headline}</h3>

              {/* Expandable Full Caption */}
              <div
                className={cn(
                  "rounded-md border border-border bg-muted/20 px-3.5 py-3 text-sm leading-relaxed whitespace-pre-wrap text-foreground/90",
                  !captionExpanded && "line-clamp-4"
                )}
              >
                {post.fullCaption}
              </div>

              <button
                type="button"
                onClick={() => setCaptionExpanded((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
              >
                {captionExpanded ? (
                  <>
                    <ChevronUp className="size-3.5" /> Collapse caption
                  </>
                ) : (
                  <>
                    <ChevronDown className="size-3.5" /> Show full caption
                  </>
                )}
              </button>
            </div>

            {/* Image Name + Matched URL + Expandable Banner Prompt */}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/40 px-2 py-0.5 font-mono text-[11px] text-muted-foreground">
                  <ImageIcon className="size-3 text-foreground/60" />
                  {post.imageName}
                </span>
                {post.pageUrl && (
                  <a
                    href={post.pageUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex max-w-[280px] items-center gap-1 truncate text-muted-foreground hover:text-primary hover:underline"
                  >
                    <ExternalLink className="size-3 shrink-0" />
                    <span className="truncate">{post.pageUrl}</span>
                  </a>
                )}
              </div>

              <button
                type="button"
                onClick={() => setBannerExpanded((v) => !v)}
                className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground"
              >
                {bannerExpanded ? (
                  <>
                    <ChevronUp className="size-3.5" /> Hide banner prompt
                  </>
                ) : (
                  <>
                    <ChevronDown className="size-3.5" /> Banner prompt
                  </>
                )}
              </button>
            </div>

            {bannerExpanded && (
              <div className="space-y-2 rounded-md border border-border bg-muted/30 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
                    AI Banner Prompt · 1080×1080 (1:1)
                  </span>
                  <Button variant="ghost" size="xs" onClick={() => void copyText(post.bannerPrompt, "banner")}>
                    {copiedField === "banner" ? <Check className="text-emerald-600" /> : <Copy />}
                    Copy Prompt
                  </Button>
                </div>
                <p className="text-xs leading-relaxed whitespace-pre-wrap text-muted-foreground">{post.bannerPrompt}</p>
              </div>
            )}
          </>
        )}
      </div>
    </Card>
  )
}
