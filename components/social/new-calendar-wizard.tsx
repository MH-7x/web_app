"use client"

import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckSquare,
  Globe,
  Loader2,
  Plus,
  Save,
  Sparkles,
  Square,
  X,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useMemo, useState } from "react"
import { toast } from "sonner"

import { PageHeader } from "@/components/page-header"
import { PostCard } from "@/components/social/post-card"
import { Stepper } from "@/components/stepper"
import { chipClass } from "@/components/tab-styles"
import { Skeleton } from "@/components/skeletons"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input, Label, Select } from "@/components/ui/input"
import { CATEGORY_INFO, type ClientCategory } from "@/lib/constants"
import {
  DEFAULT_POSTING_DAYS,
  MAX_KEYWORDS,
  MAX_MONTHS,
  MAX_POSTS,
  MAX_POSTS_PER_WEEK,
  MIN_MONTHS,
  MIN_POSTS_PER_WEEK,
  WEEKDAYS,
  calendarEnd,
  countScheduledPosts,
  defaultPostingDaysFor,
  formatShortDate,
  nextSunday,
  type ScrapedPageSummary,
  type SocialLanguage,
  type SocialPostDTO,
} from "@/lib/social-types"
import { cn } from "@/lib/utils"

export interface WizardClientOption {
  id: string
  name: string
  nameAr: string
  category: ClientCategory
  emirate: string
  phone: string
  whatsapp: string
  website: string | null
  primaryColor: string | null
  secondaryColor: string | null
}

interface NewCalendarWizardProps {
  clients: WizardClientOption[]
  defaultClientId?: string
  today: string
}

const STEPS = ["Client & settings", "Keywords & schedule", "Review", "Results"] as const

export function NewCalendarWizard({ clients, defaultClientId, today }: NewCalendarWizardProps) {
  const router = useRouter()
  const [step, setStep] = useState<1 | 2 | 3>(1)

  // Step 1: Client
  const initialClientId = clients.some((c) => c.id === defaultClientId) ? defaultClientId! : (clients[0]?.id ?? "")
  const [clientId, setClientId] = useState(initialClientId)
  const selectedClient = useMemo(() => clients.find((c) => c.id === clientId) ?? null, [clients, clientId])

  // Step 2: Website Scraper & Keywords
  const [websiteUrl, setWebsiteUrl] = useState(selectedClient?.website ?? "")
  const [manualMode, setManualMode] = useState(false)
  const [scraping, setScraping] = useState(false)
  const [scrapePhase, setScrapePhase] = useState("")
  const [scrapeError, setScrapeError] = useState<string | null>(null)
  const [scrapedPages, setScrapedPages] = useState<ScrapedPageSummary[]>([])
  const [keywords, setKeywords] = useState<string[]>([])
  const [selectedKeywords, setSelectedKeywords] = useState<Set<string>>(new Set())
  const [newKeyword, setNewKeyword] = useState("")

  // Step 3: Schedule Settings
  const [language, setLanguage] = useState<SocialLanguage>("en")
  const [durationMode, setDurationMode] = useState<"1" | "2" | "3" | "custom">("1")
  const [customMonths, setCustomMonths] = useState(4)
  const [freqMode, setFreqMode] = useState<"3" | "5" | "7" | "custom">("3")
  const [customPostsPerWeek, setCustomPostsPerWeek] = useState(4)
  const [startDate, setStartDate] = useState(() => nextSunday(today))
  const [postingDays, setPostingDays] = useState<number[]>(DEFAULT_POSTING_DAYS)

  // Step 4: Generation & Review
  const [generating, setGenerating] = useState(false)
  const [progress, setProgress] = useState({ done: 0, total: 0, phase: "generating", message: "" })
  const [generateError, setGenerateError] = useState<string | null>(null)
  const [calendarId, setCalendarId] = useState<string | null>(null)
  const [generatedPosts, setGeneratedPosts] = useState<SocialPostDTO[]>([])

  const months = durationMode === "custom" ? Math.min(MAX_MONTHS, Math.max(MIN_MONTHS, customMonths || 1)) : Number(durationMode)
  const postsPerWeek =
    freqMode === "custom" ? Math.min(MAX_POSTS_PER_WEEK, Math.max(MIN_POSTS_PER_WEEK, customPostsPerWeek || 1)) : Number(freqMode)

  const activeKeywords = useMemo(() => keywords.filter((k) => selectedKeywords.has(k)), [keywords, selectedKeywords])
  const endDate = useMemo(() => (startDate ? calendarEnd(startDate, months) : ""), [startDate, months])
  const plannedCount = useMemo(
    () => (startDate && postingDays.length ? countScheduledPosts(startDate, months, postingDays, postsPerWeek) : 0),
    [startDate, months, postingDays, postsPerWeek]
  )

  function handleClientChange(nextId: string) {
    setClientId(nextId)
    const nextClient = clients.find((c) => c.id === nextId)
    setWebsiteUrl(nextClient?.website ?? "")
    // Reset scraped results when switching client
    setScrapedPages([])
    setKeywords([])
    setSelectedKeywords(new Set())
    setScrapeError(null)
    setManualMode(false)
  }

  async function handleScrape() {
    const url = websiteUrl.trim()
    if (!url) {
      toast.error("Enter a website URL first, or choose 'Enter keywords manually'")
      return
    }
    setScraping(true)
    setScrapeError(null)
    setManualMode(false)
    setScrapePhase("Scanning sitemap...")

    const timer = setTimeout(() => {
      setScrapePhase("Extracting keywords from pages...")
    }, 1800)

    try {
      const res = await fetch("/api/social/scrape", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      })
      const body = (await res.json().catch(() => null)) as {
        pages?: ScrapedPageSummary[]
        keywords?: string[]
        error?: string
      } | null
      if (!res.ok) throw new Error(body?.error ?? `Scrape failed (${res.status})`)

      const pages = body?.pages ?? []
      const found = body?.keywords ?? []
      setScrapedPages(pages)

      if (body?.error) {
        setScrapeError(body.error)
      }

      if (found.length) {
        // Merge any manually added keywords with newly scraped ones
        const mergedMap = new Map<string, string>()
        for (const k of [...keywords, ...found]) {
          const key = k.toLowerCase()
          if (!mergedMap.has(key)) mergedMap.set(key, k)
        }
        const merged = [...mergedMap.values()].slice(0, MAX_KEYWORDS)
        setKeywords(merged)
        setSelectedKeywords(new Set(merged))
        toast.success(`Extracted ${found.length} keywords from ${pages.length} pages`)
      } else if (!body?.error) {
        setScrapeError("No keywords were extracted from the sitemap pages. Add keywords manually below.")
      }
    } catch (error) {
      setScrapeError(error instanceof Error ? error.message : "Could not scrape website. Enter keywords manually below.")
    } finally {
      clearTimeout(timer)
      setScraping(false)
      setScrapePhase("")
    }
  }

  function addManualKeywords() {
    const raw = newKeyword.trim()
    if (!raw) return
    const parts = raw
      .split(/[\n,]+/)
      .map((s) => s.trim())
      .filter(Boolean)
    if (!parts.length) return

    const existingLower = new Set(keywords.map((k) => k.toLowerCase()))
    const added: string[] = []
    for (const part of parts) {
      if (keywords.length + added.length >= MAX_KEYWORDS) break
      const lower = part.toLowerCase()
      if (existingLower.has(lower)) continue
      existingLower.add(lower)
      added.push(part)
    }

    if (added.length) {
      setKeywords((prev) => [...prev, ...added])
      setSelectedKeywords((prev) => new Set([...prev, ...added]))
    }
    setNewKeyword("")
  }

  function toggleKeyword(kw: string) {
    setSelectedKeywords((prev) => {
      const next = new Set(prev)
      if (next.has(kw)) next.delete(kw)
      else next.add(kw)
      return next
    })
  }

  function removeKeyword(kw: string) {
    setKeywords((prev) => prev.filter((k) => k !== kw))
    setSelectedKeywords((prev) => {
      const next = new Set(prev)
      next.delete(kw)
      return next
    })
  }

  function toggleAllKeywords() {
    if (activeKeywords.length === keywords.length) {
      setSelectedKeywords(new Set())
    } else {
      setSelectedKeywords(new Set(keywords))
    }
  }

  function selectFreqPreset(mode: "3" | "5" | "7" | "custom") {
    setFreqMode(mode)
    if (mode !== "custom") {
      setPostingDays(defaultPostingDaysFor(Number(mode)))
    } else {
      setPostingDays(defaultPostingDaysFor(customPostsPerWeek))
    }
  }

  function handleCustomFreqChange(val: number) {
    const clamped = Math.min(MAX_POSTS_PER_WEEK, Math.max(MIN_POSTS_PER_WEEK, val || 1))
    setCustomPostsPerWeek(clamped)
    setPostingDays(defaultPostingDaysFor(clamped))
  }

  function toggleDay(dayIdx: number) {
    setPostingDays((prev) => {
      const next = prev.includes(dayIdx) ? prev.filter((d) => d !== dayIdx) : [...prev, dayIdx].sort((a, b) => a - b)
      return next
    })
  }

  async function handleGenerate() {
    if (!selectedClient || !activeKeywords.length || !plannedCount) return
    if (plannedCount > MAX_POSTS) {
      toast.error(`Maximum ${MAX_POSTS} posts per calendar. Reduce duration or posts per week.`)
      return
    }

    setGenerating(true)
    setGenerateError(null)
    setCalendarId(null)
    setGeneratedPosts([])
    setProgress({ done: 0, total: plannedCount, phase: "generating", message: `Generating post 1 of ${plannedCount}...` })

    try {
      const res = await fetch("/api/social/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/x-ndjson",
        },
        body: JSON.stringify({
          clientId: selectedClient.id,
          keywords: activeKeywords,
          websiteUrl: websiteUrl.trim() || selectedClient.website || null,
          pages: scrapedPages,
          months,
          postsPerWeek,
          startDate,
          postingDays,
          language,
          stream: true,
        }),
      })

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as { error?: string } | null
        throw new Error(body?.error ?? `Generation failed (${res.status})`)
      }

      const contentType = res.headers.get("content-type") ?? ""
      if (contentType.includes("application/json")) {
        const data = (await res.json()) as { calendarId: string; totalPosts: number; posts: SocialPostDTO[] }
        setCalendarId(data.calendarId)
        setGeneratedPosts(data.posts)
        setProgress({ done: data.totalPosts, total: data.totalPosts, phase: "done", message: `Generated ${data.totalPosts} posts` })
        toast.success(`Generated ${data.totalPosts} humanized social posts`)
        return
      }

      const reader = res.body?.getReader()
      if (!reader) throw new Error("Empty response stream from server.")

      const decoder = new TextDecoder()
      let buffer = ""
      let completed = false

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split("\n")
        buffer = lines.pop() ?? ""

        for (const line of lines) {
          const trimmed = line.trim()
          if (!trimmed) continue
          const evt = JSON.parse(trimmed) as {
            type: "progress" | "done" | "error"
            phase?: string
            done?: number
            total?: number
            message?: string
            calendarId?: string
            totalPosts?: number
            posts?: SocialPostDTO[]
            error?: string
          }

          if (evt.type === "progress") {
            setProgress({
              done: evt.done ?? 0,
              total: evt.total ?? plannedCount,
              phase: evt.phase ?? "generating",
              message: evt.message ?? "Working...",
            })
          } else if (evt.type === "error") {
            throw new Error(evt.error ?? "Generation failed.")
          } else if (evt.type === "done") {
            completed = true
            setCalendarId(evt.calendarId ?? null)
            setGeneratedPosts(evt.posts ?? [])
            setProgress({
              done: evt.totalPosts ?? 0,
              total: evt.totalPosts ?? plannedCount,
              phase: "done",
              message: `Generated ${evt.totalPosts ?? 0} posts`,
            })
            toast.success(`Generated ${evt.totalPosts ?? 0} humanized social posts`)
          }
        }
      }

      if (!completed) {
        throw new Error("Generation stopped before completing. Please try again.")
      }
    } catch (error) {
      const msg = error instanceof Error ? error.message : "Something went wrong while generating posts."
      setGenerateError(msg)
      toast.error("Generation failed", { description: msg })
    } finally {
      setGenerating(false)
    }
  }

  function handleFinishSave() {
    if (!calendarId) return
    toast.success("Calendar saved")
    router.push(`/social/${calendarId}`)
    router.refresh()
  }

  const progressPercent = useMemo(() => {
    if (!progress.total) return 0
    if (progress.phase === "done") return 100
    // Generating = 0–55%, Humanizing = 55–92%, Saving = 95%
    if (progress.phase === "generating") {
      return Math.max(8, Math.round((progress.done / progress.total) * 55))
    }
    if (progress.phase === "humanizing") {
      return 55 + Math.round((progress.done / progress.total) * 37)
    }
    return 95
  }, [progress])

  // results replace the review step as soon as there are posts to look at
  const shownStep = generatedPosts.length ? 4 : step
  const canProceedStep1 = !!selectedClient
  const canProceedStep2 = activeKeywords.length > 0
  const canProceedStep3 = !!startDate && postingDays.length > 0 && plannedCount > 0 && plannedCount <= MAX_POSTS

  return (
    <div className="space-y-4 md:space-y-6">
      <PageHeader title="New social calendar" description="Set up, generate and review a month or more of posts" />

      <Stepper steps={STEPS} current={shownStep - 1} onSelect={generating || generatedPosts.length ? undefined : (i) => setStep((i + 1) as 1 | 2 | 3)} />

      {shownStep === 1 && (
        <Card className="space-y-5 p-4 md:p-6">
          {clients.length === 0 ? (
            <div className="rounded-lg border border-border bg-muted/30 p-6 text-center text-sm text-muted-foreground">
              No clients yet.{" "}
              <Link href="/clients/new" className="font-medium text-primary hover:underline">
                Add a client first
              </Link>{" "}
              to generate a social calendar.
            </div>
          ) : (
            <>
              <div className="max-w-md space-y-1.5">
                <Label htmlFor="wizard-client">Client</Label>
                <Select id="wizard-client" value={clientId} onChange={(e) => handleClientChange(e.target.value)}>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.emirate})
                    </option>
                  ))}
                </Select>
              </div>

              {selectedClient && (
                <div className="grid gap-4 rounded-lg border border-border bg-muted/25 p-4 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="space-y-0.5">
                    <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">Company</p>
                    <p className="text-sm font-semibold">{selectedClient.name}</p>
                    {selectedClient.nameAr && (
                      <p dir="rtl" className="text-xs text-muted-foreground">
                        {selectedClient.nameAr}
                      </p>
                    )}
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">Category &amp; Emirate</p>
                    <p className="text-sm font-medium">{CATEGORY_INFO[selectedClient.category]?.label ?? selectedClient.category}</p>
                    <p className="text-xs text-muted-foreground">{selectedClient.emirate}</p>
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">Phone / WhatsApp</p>
                    <p className="font-mono text-xs">{selectedClient.whatsapp || selectedClient.phone || "Not set"}</p>
                    {selectedClient.primaryColor && (
                      <div className="mt-1 flex items-center gap-1.5">
                        <span
                          className="inline-block size-3.5 rounded-sm border border-border"
                          style={{ backgroundColor: selectedClient.primaryColor }}
                          title={`Primary: ${selectedClient.primaryColor}`}
                        />
                        {selectedClient.secondaryColor && (
                          <span
                            className="inline-block size-3.5 rounded-sm border border-border"
                            style={{ backgroundColor: selectedClient.secondaryColor }}
                            title={`Secondary: ${selectedClient.secondaryColor}`}
                          />
                        )}
                        <span className="text-xs text-muted-foreground">Brand colors</span>
                      </div>
                    )}
                  </div>
                  <div className="space-y-0.5">
                    <p className="text-xs font-medium tracking-wider text-muted-foreground uppercase">Website</p>
                    {selectedClient.website ? (
                      <a
                        href={selectedClient.website}
                        target="_blank"
                        rel="noreferrer"
                        className="block truncate text-xs text-primary hover:underline"
                      >
                        {selectedClient.website}
                      </a>
                    ) : (
                      <p className="text-xs text-muted-foreground">No website saved</p>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          <div className="grid gap-5 md:grid-cols-2">
            {/* Language Toggle */}
            <div className="space-y-2">
              <Label>Language</Label>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { value: "en", label: "English" },
                    { value: "ar", label: "العربية" },
                  ] as const
                ).map((opt) => (
                  <button key={opt.value} type="button" lang={opt.value} aria-pressed={language === opt.value} onClick={() => setLanguage(opt.value)} className={chipClass(language === opt.value)}>
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Duration */}
            <div className="space-y-2">
              <Label>Duration</Label>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { value: "1", label: "1 month" },
                    { value: "2", label: "2 months" },
                    { value: "3", label: "3 months" },
                    { value: "custom", label: "Custom" },
                  ] as const
                ).map((opt) => (
                  <button key={opt.value} type="button" aria-pressed={durationMode === opt.value} onClick={() => setDurationMode(opt.value)} className={chipClass(durationMode === opt.value)}>
                    {opt.label}
                  </button>
                ))}
              </div>
              {durationMode === "custom" && (
                <div className="flex items-center gap-2 pt-1">
                  <Input
                    type="number"
                    min={MIN_MONTHS}
                    max={MAX_MONTHS}
                    value={customMonths}
                    onChange={(e) => setCustomMonths(Number(e.target.value))}
                    className="w-24"
                  />
                  <span className="text-xs text-muted-foreground">months ({MIN_MONTHS}–{MAX_MONTHS})</span>
                </div>
              )}
            </div>

            {/* Posts Per Week */}
            <div className="space-y-2">
              <Label>Posts per week</Label>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { value: "3", label: "3 / week" },
                    { value: "5", label: "5 / week" },
                    { value: "7", label: "Daily (7)" },
                    { value: "custom", label: "Custom" },
                  ] as const
                ).map((opt) => (
                  <button key={opt.value} type="button" aria-pressed={freqMode === opt.value} onClick={() => selectFreqPreset(opt.value)} className={chipClass(freqMode === opt.value)}>
                    {opt.label}
                  </button>
                ))}
              </div>
              {freqMode === "custom" && (
                <div className="flex items-center gap-2 pt-1">
                  <Input
                    type="number"
                    min={MIN_POSTS_PER_WEEK}
                    max={MAX_POSTS_PER_WEEK}
                    value={customPostsPerWeek}
                    onChange={(e) => handleCustomFreqChange(Number(e.target.value))}
                    className="w-24"
                  />
                  <span className="text-xs text-muted-foreground">posts / week ({MIN_POSTS_PER_WEEK}–{MAX_POSTS_PER_WEEK})</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Link href="/social" className={buttonVariants({ variant: "ghost" })}>
              Cancel
            </Link>
            <Button disabled={!canProceedStep1} onClick={() => setStep(2)}>
              Next <ArrowRight className="rtl:rotate-180" />
            </Button>
          </div>
        </Card>
      )}

      {shownStep === 2 && (
        <Card className="space-y-5 p-4 md:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold">Keywords</h2>
            <Button
              variant="ghost"
              onClick={() => {
                setManualMode((v) => !v)
                setScrapeError(null)
              }}
            >
              {manualMode ? "Read from website" : "Enter manually"}
            </Button>
          </div>

          {!manualMode && (
            <div className="space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <Globe className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    type="url"
                    placeholder="https://example.ae"
                    value={websiteUrl}
                    onChange={(e) => setWebsiteUrl(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), void handleScrape())}
                    className="pl-8"
                  />
                </div>
                <Button onClick={() => void handleScrape()} disabled={scraping} className="sm:w-auto">
                  {scraping ? <Loader2 className="animate-spin" /> : <Globe />}
                  Read keywords
                </Button>
              </div>

              {scraping && (
                <div className="space-y-3 rounded-lg border border-border bg-muted/25 p-4">
                  <div className="flex items-center gap-2 text-xs font-medium text-primary">
                    <Loader2 className="size-3.5 animate-spin" />
                    {scrapePhase || "Reading sitemap"}
                  </div>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {Array.from({ length: 6 }, (_, i) => (
                      <Skeleton key={i} className="h-8 w-full" />
                    ))}
                  </div>
                </div>
              )}

              {scrapeError && (
                <div className="flex items-start gap-2 rounded-lg border border-warning/20 bg-warning-light p-3 text-xs text-warning-text">
                  <AlertCircle className="mt-0.5 size-4 shrink-0" />
                  <span>{scrapeError}</span>
                </div>
              )}

              {scrapedPages.length > 0 && !scraping && (
                <p className="text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">{scrapedPages.length}</span> pages found in sitemap.xml
                </p>
              )}
            </div>
          )}

          {/* Keywords List */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Label>Target keywords</Label>
                <Badge variant="default" className="tabular-nums">
                  {activeKeywords.length} selected
                </Badge>
              </div>
              {keywords.length > 0 && (
                <Button variant="ghost" size="xs" onClick={toggleAllKeywords}>
                  {activeKeywords.length === keywords.length ? <Square /> : <CheckSquare />}
                  {activeKeywords.length === keywords.length ? "Deselect all" : "Select all"}
                </Button>
              )}
            </div>

            {keywords.length > 0 ? (
              <div className="max-h-72 overflow-y-auto rounded-lg border border-border bg-muted/15 p-3">
                <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {keywords.map((kw) => {
                    const checked = selectedKeywords.has(kw)
                    return (
                      <div
                        key={kw}
                        className={cn(
                          "flex min-h-10 items-center justify-between gap-2 rounded-lg border px-3 text-sm transition-colors",
                          checked ? "border-primary/40 bg-primary/5 text-foreground" : "border-border bg-background text-muted-foreground"
                        )}
                      >
                        <label className="flex min-w-0 flex-1 items-center gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleKeyword(kw)}
                            className="size-4 shrink-0"
                          />
                          <span className="truncate" title={kw}>
                            {kw}
                          </span>
                        </label>
                        <button
                          type="button"
                          aria-label={`Remove ${kw}`}
                          onClick={() => removeKeyword(kw)}
                          className="flex size-8 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                        >
                          <X className="size-3.5" />
                        </button>
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-border p-6 text-center text-xs text-muted-foreground">
                No keywords yet. Read them from the website or add them below.
              </div>
            )}

            {/* Add Keyword Manually */}
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                placeholder="Add keywords, separated by commas"
                aria-label="Add keywords"
                value={newKeyword}
                onChange={(e) => setNewKeyword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    addManualKeywords()
                  }
                }}
              />
              <Button variant="outline" type="button" onClick={addManualKeywords}>
                <Plus /> Add
              </Button>
            </div>
          </div>

          <div className="space-y-5 border-t border-border pt-5">
            <h2 className="text-base font-semibold">Schedule</h2>
          {/* Posting Days Checkboxes */}
          <div className="space-y-2">
            <Label>Posting days</Label>
            <div className="flex flex-wrap gap-2">
              {WEEKDAYS.map((day) => {
                const checked = postingDays.includes(day.index)
                return (
                  <label key={day.index} className={cn(chipClass(checked), "cursor-pointer")}>
                    <input type="checkbox" checked={checked} onChange={() => toggleDay(day.index)} className="size-4" />
                    {day.short}
                  </label>
                )
              })}
            </div>
          </div>

            <div className="max-w-xs">
            {/* Start Date */}
            <div className="space-y-2">
              <Label htmlFor="wizard-start-date">Start date</Label>
              <Input
                id="wizard-start-date"
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
              <p className="text-xs text-muted-foreground">Times rotate between 10:00, 13:00 and 18:00 GST.</p>
            </div>

            </div>
          {/* Summary Line */}
          <div
            className={cn(
              "flex items-center gap-3 rounded-lg border px-4 py-3 text-sm",
              plannedCount > MAX_POSTS
                ? "border-destructive/40 bg-destructive/10 text-destructive"
                : "border-primary/30 bg-primary/5 text-foreground"
            )}
          >
            <CalendarDays className="size-4 shrink-0 text-primary" />
            {plannedCount > 0 && endDate ? (
              <span>
                <strong className="tabular-nums">{plannedCount} posts</strong> from{" "}
                <strong>{formatShortDate(startDate)}</strong> to <strong>{formatShortDate(endDate)}</strong>
                {plannedCount > MAX_POSTS ? ` (exceeds ${MAX_POSTS}-post limit)` : ""}.
              </span>
            ) : (
              <span>Select a start date and at least one posting day to calculate the schedule.</span>
            )}
          </div>

          </div>

          <div className="flex justify-between gap-2 border-t border-border pt-4">
            <Button variant="outline" onClick={() => setStep(1)}>
              <ArrowLeft className="rtl:rotate-180" /> Back
            </Button>
            <Button disabled={!canProceedStep2 || !canProceedStep3} onClick={() => setStep(3)}>
              Next <ArrowRight className="rtl:rotate-180" />
            </Button>
          </div>
        </Card>
      )}

      {shownStep === 3 && (
        <Card className="space-y-4 p-4 md:p-6">
          <h2 className="text-base font-semibold">Review</h2>

            {/* Recap Strip */}
            <div className="grid gap-4 rounded-lg border border-border p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <span className="block text-muted-foreground">Client</span>
                <span className="font-semibold">{selectedClient?.name}</span>
              </div>
              <div>
                <span className="block text-muted-foreground">Keywords</span>
                <span className="font-semibold tabular-nums">{activeKeywords.length} selected</span>
              </div>
              <div>
                <span className="block text-muted-foreground">Language and frequency</span>
                <span className="font-semibold">
                  {language === "ar" ? "Arabic (RTL)" : "English"} · {postsPerWeek}/week · {months}m
                </span>
              </div>
              <div>
                <span className="block text-muted-foreground">Total posts</span>
                <span className="font-semibold tabular-nums">
                  {plannedCount} posts ({formatShortDate(startDate)} – {formatShortDate(endDate)})
                </span>
              </div>
            </div>

            {/* Progress Bar */}
            {generating && (
              <div className="space-y-2 rounded-lg border border-border bg-muted/20 p-4">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-2 font-medium text-foreground">
                    <Loader2 className="size-3.5 animate-spin text-primary" />
                    {progress.message || `Generating post ${progress.done + 1} of ${progress.total}...`}
                  </span>
                  <span className="font-mono text-muted-foreground tabular-nums">{progressPercent}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all duration-500"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Keep this tab open until it finishes.
                </p>
              </div>
            )}

            {generateError && (
              <div className="flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
                <AlertCircle className="mt-0.5 size-4 shrink-0" />
                <div>
                  <p className="font-medium">Could not complete generation</p>
                  <p className="mt-0.5 opacity-90">{generateError}</p>
                </div>
              </div>
            )}

            {!generating && (
              <div className="flex justify-between gap-2 border-t border-border pt-4">
                <Button variant="outline" onClick={() => setStep(2)}>
                  <ArrowLeft className="rtl:rotate-180" /> Back
                </Button>
                <Button onClick={() => void handleGenerate()}>
                  <Sparkles /> Generate posts
                </Button>
              </div>
            )}
        </Card>
      )}

      {shownStep === 4 && (
        <>
          {/* Scrollable Generated Posts Preview with Inline Edit */}
          {generatedPosts.length > 0 && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold">
                    Results ({generatedPosts.length})
                  </h3>
                  <p className="text-xs text-muted-foreground">
                    Edit anything that needs changing, then save.
                  </p>
                </div>
                <Button onClick={handleFinishSave}>
                  <Save /> Save & close
                </Button>
              </div>

              <div className="space-y-3">
                {generatedPosts.map((post) => (
                  <PostCard
                    key={post.id}
                    post={post}
                    defaultExpanded={post.postNumber <= 2}
                    onUpdated={(updated) =>
                      setGeneratedPosts((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
                    }
                  />
                ))}
              </div>

              <div className="flex items-center justify-end border-t border-border pt-4">
                <Button onClick={handleFinishSave}>
                  <Save /> Save & close
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  )
}
