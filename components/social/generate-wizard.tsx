"use client"

import { ArrowLeft, ArrowRight, Check, CheckCircle2, Loader2, Plus, Sparkles, X } from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useCallback, useEffect, useRef, useState } from "react"
import { toast } from "sonner"

import { ErrorNote } from "@/components/content/parts"
import { PillarDot } from "@/components/social/parts"
import { Button } from "@/components/ui/button"
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Input, Label, Select, Textarea } from "@/components/ui/input"
import { addDays, longDayLabel } from "@/lib/gbp-posts-types"
import {
  DEFAULT_POSTING_DAYS,
  DEFAULT_POSTING_TIMES,
  MAX_KEYWORDS,
  MAX_MONTHS,
  MAX_PILLARS,
  MAX_POSTING_TIMES,
  MAX_POSTS,
  MIN_MONTHS,
  MIN_PILLARS,
  PILLAR_COLORS,
  STARTER_PILLARS,
  WEEKDAYS,
  calendarEnd,
  countPostingDays,
  timeLabel,
  type PillarDTO,
  type SocialJobSnapshot,
  type SocialLanguage,
} from "@/lib/social-types"
import { cn } from "@/lib/utils"

export type WizardClient = { id: string; name: string; emirate: string; services: string[]; areas: string[]; emiratesServed: string[]; hasProfile: boolean }

const STEPS = ["Business", "Pillars", "Keywords", "Settings", "Review"] as const

const LANGUAGES: { value: SocialLanguage; title: string; hint: string; lang?: string }[] = [
  { value: "en", title: "English", hint: "Every caption, headline and hashtag in English" },
  { value: "ar", title: "العربية", hint: "Every caption, headline and hashtag in Arabic", lang: "ar" },
]

/** One keyword per line; a repeat (ignoring case) keeps the first spelling. */
function parseKeywords(raw: string) {
  const seen = new Set<string>()
  return raw
    .split("\n")
    .map((k) => k.trim().slice(0, 80))
    .filter((k) => k && !seen.has(k.toLowerCase()) && seen.add(k.toLowerCase()))
}

type Props = {
  client: WizardClient
  pillars: PillarDTO[]
  /** today in Dubai, YYYY-MM-DD */
  today: string
  activeJob: SocialJobSnapshot | null
  /** true on the live site: writing a calendar runs for minutes, so it is done from the app on your computer */
  disabled: boolean
}

export function GenerateWizard({ client, pillars, today, activeJob, disabled }: Props) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [step, setStep] = useState(0)
  const [known, setKnown] = useState<{ name: string; description: string; color: string }[]>(pillars)
  const [chosen, setChosen] = useState<string[]>([])
  const [newPillar, setNewPillar] = useState("")
  const [addingPillar, setAddingPillar] = useState(false)
  const [keywordText, setKeywordText] = useState("")
  const [language, setLanguage] = useState<SocialLanguage>("en")
  const [months, setMonths] = useState(3)
  const [days, setDays] = useState<number[]>(DEFAULT_POSTING_DAYS)
  const [times, setTimes] = useState<string[]>(DEFAULT_POSTING_TIMES)
  const [timeDraft, setTimeDraft] = useState("")
  const [startDate, setStartDate] = useState(addDays(today, 1))
  const [error, setError] = useState<string | null>(null)
  const [starting, setStarting] = useState(false)
  const [job, setJob] = useState<SocialJobSnapshot | null>(activeJob)
  const handled = useRef<string | null>(null)
  const lastWritten = useRef(job?.written ?? 0)

  const keywords = parseKeywords(keywordText)
  const estimate = countPostingDays(startDate, months, days)
  const running = job?.status === "queued" || job?.status === "running"

  /* ---- follow the job: poll while it runs, refresh the calendar as posts land, open it when done ---- */

  const poll = useCallback(
    async (id: string) => {
      try {
        const res = await fetch(`/api/social/jobs/${id}`, { cache: "no-store" })
        const body = (await res.json().catch(() => null)) as { job?: SocialJobSnapshot; error?: string } | null
        if (!res.ok || !body?.job) {
          setJob(null)
          setError(body?.error ?? "Lost track of the job.")
          router.refresh()
          return
        }
        setJob(body.job)
      } catch {
        // a dropped request: the next tick tries again
      }
    },
    [router]
  )

  useEffect(() => {
    if (!job || !running) return
    const timer = setInterval(() => void poll(job.id), 2000)
    return () => clearInterval(timer)
  }, [job, running, poll])

  useEffect(() => {
    if (!job) return
    if (job.written !== lastWritten.current) {
      lastWritten.current = job.written
      router.refresh()
    }
    if ((job.status === "completed" || job.status === "failed") && handled.current !== job.id) {
      handled.current = job.id
      if (job.status === "completed") toast.success(`${job.written} posts generated`, { description: "Review them on the calendar." })
      else toast.error("Writing the calendar stopped", { description: job.error ?? undefined })
      if (job.written > 0) router.replace(`/social?calendar=${job.calendarId}`)
      router.refresh()
    }
  }, [job, router])

  /* ---- wizard ---- */

  function reset() {
    setStep(0)
    setKnown(pillars)
    setChosen([])
    setNewPillar("")
    setKeywordText("")
    setLanguage("en")
    setMonths(3)
    setDays(DEFAULT_POSTING_DAYS)
    setTimes(DEFAULT_POSTING_TIMES)
    setTimeDraft("")
    setStartDate(addDays(today, 1))
    setError(null)
  }

  const togglePillar = (name: string) => {
    setError(null)
    setChosen((cur) => {
      if (cur.includes(name)) return cur.filter((n) => n !== name)
      return cur.length >= MAX_PILLARS ? cur : [...cur, name]
    })
  }

  async function createPillar(name: string, description = "") {
    const trimmed = name.trim()
    if (!trimmed) return
    const existing = known.find((p) => p.name.toLowerCase() === trimmed.toLowerCase())
    if (existing) {
      if (!chosen.includes(existing.name)) togglePillar(existing.name)
      setNewPillar("")
      return
    }
    setAddingPillar(true)
    setError(null)
    try {
      const color = PILLAR_COLORS[known.length % PILLAR_COLORS.length]
      const res = await fetch("/api/social/pillars", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ clientId: client.id, name: trimmed, description, color }) })
      const body = (await res.json().catch(() => null)) as { pillar?: PillarDTO; error?: string } | null
      if (!res.ok || !body?.pillar) throw new Error(body?.error ?? `Request failed (${res.status}).`)
      setKnown((cur) => [...cur, body.pillar!])
      setChosen((cur) => (cur.length >= MAX_PILLARS ? cur : [...cur, body.pillar!.name]))
      setNewPillar("")
      router.refresh()
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't add the pillar.")
    } finally {
      setAddingPillar(false)
    }
  }

  function addTime() {
    const t = timeDraft
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(t)) return setError("Pick a time like 10:00.")
    if (times.includes(t)) return setError("That time is already in the list.")
    if (times.length >= MAX_POSTING_TIMES) return setError(`Use ${MAX_POSTING_TIMES} posting times at most.`)
    setError(null)
    setTimes([...times, t].sort())
    setTimeDraft("")
  }

  function next() {
    setError(null)
    if (step === 1 && chosen.length < MIN_PILLARS) return setError(`Choose at least ${MIN_PILLARS} content pillars (up to ${MAX_PILLARS}).`)
    if (step === 2) {
      if (!keywords.length) return setError("Add at least one keyword, one per line.")
      if (keywords.length > MAX_KEYWORDS) return setError(`Use ${MAX_KEYWORDS} keywords at most. You have ${keywords.length}.`)
    }
    if (step === 3) {
      if (!days.length) return setError("Choose at least one posting day.")
      if (!times.length) return setError("Add at least one posting time.")
      if (!startDate || startDate < today) return setError("The start date can't be in the past.")
      if (estimate > MAX_POSTS) return setError(`That would be ${estimate} posts. The limit is ${MAX_POSTS}: use fewer days or fewer months.`)
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1))
  }

  async function generate() {
    setStarting(true)
    setError(null)
    try {
      const res = await fetch("/api/social/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientId: client.id, keywords, pillars: chosen, language, months, postingDays: days, postingTimes: times, startDate }),
      })
      const body = (await res.json().catch(() => null)) as { job?: SocialJobSnapshot; error?: string } | null
      if (!res.ok || !body?.job) throw new Error(body?.error ?? `Request failed (${res.status}).`)
      lastWritten.current = 0
      handled.current = null
      setJob(body.job)
      router.refresh()
    } catch (e) {
      const message = e instanceof Error ? e.message : "Something went wrong. Please try again."
      setError(message)
      toast.error("Couldn't start the calendar", { description: message })
    } finally {
      setStarting(false)
    }
  }

  if (disabled) {
    return (
      <Button size="lg" disabled title="Writing a calendar runs from the app on your computer. The posts it saves appear here.">
        <Sparkles /> New calendar
      </Button>
    )
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (next && !job) reset()
      }}
    >
      <DialogTrigger render={<Button size="lg" id="social-generate-trigger" />}>
        {running ? <Loader2 className="animate-spin" /> : <Plus />}
        {running ? `Generating ${job!.written}/${job!.total}…` : "New calendar"}
      </DialogTrigger>

      <DialogContent className="max-w-2xl">
        {job ? (
          <ProgressView
            job={job}
            onDone={() => {
              setJob(null)
              setOpen(false)
              reset()
            }}
            onAnother={() => {
              setJob(null)
              reset()
            }}
          />
        ) : (
          <>
            <DialogTitle>New social calendar</DialogTitle>
            <DialogDescription>
              Step {step + 1} of {STEPS.length}: {STEPS[step]}
            </DialogDescription>

            <ol className="mt-4 flex gap-2" aria-label="Steps">
              {STEPS.map((s, i) => (
                <li key={s} aria-current={i === step ? "step" : undefined} className="flex-1">
                  <div className={cn("h-1 rounded-full transition-colors", i <= step ? "bg-primary" : "bg-muted")} />
                  <span className={cn("mt-1.5 block text-[11px] font-medium", i === step ? "text-foreground" : "text-muted-foreground")}>{s}</span>
                </li>
              ))}
            </ol>

            <div className="mt-5 min-h-72 space-y-4">
              {step === 0 && (
                <div className="space-y-4">
                  <div>
                    <p className="font-semibold">{client.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {client.emirate}
                      {client.emiratesServed.length > 0 && ` · also serves ${client.emiratesServed.join(", ")}`}
                    </p>
                  </div>
                  <ChipGroup title="Services" items={client.services} empty="No services on the client profile yet." />
                  <ChipGroup title="Areas served" items={client.areas} empty="No areas on the client profile yet." />
                  <p className="rounded-md border border-border bg-muted/40 p-3 text-sm text-muted-foreground">
                    The posts are written from this profile{client.hasProfile ? " and the company profile text" : ""}.{" "}
                    {(!client.services.length || !client.areas.length || !client.hasProfile) && (
                      <>
                        A fuller profile gives more specific posts:{" "}
                        <Link href={`/clients/${client.id}/edit`} className="text-primary hover:underline">
                          edit the client
                        </Link>
                        .
                      </>
                    )}
                  </p>
                </div>
              )}

              {step === 1 && (
                <div className="space-y-4">
                  <div className="flex items-baseline justify-between">
                    <p className="text-sm font-medium">Choose {MIN_PILLARS} to {MAX_PILLARS} content pillars</p>
                    <p className="text-xs text-muted-foreground tabular-nums">{chosen.length} selected</p>
                  </div>
                  {known.length > 0 && (
                    <ul className="grid gap-2 sm:grid-cols-2">
                      {known.map((p) => {
                        const on = chosen.includes(p.name)
                        const full = !on && chosen.length >= MAX_PILLARS
                        return (
                          <li key={p.name}>
                            <button
                              type="button"
                              aria-pressed={on}
                              disabled={full}
                              onClick={() => togglePillar(p.name)}
                              className={cn("flex w-full items-start gap-2.5 rounded-md border p-3 text-start transition-colors disabled:opacity-40", on ? "border-primary bg-primary/5" : "border-border hover:bg-muted")}
                            >
                              <PillarDot color={p.color} className="mt-1.5 size-3" />
                              <span className="min-w-0 flex-1">
                                <span className="block text-sm font-medium">{p.name}</span>
                                {p.description && <span className="line-clamp-2 text-xs text-muted-foreground">{p.description}</span>}
                              </span>
                              {on && <Check className="size-4 shrink-0 text-primary" />}
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  )}
                  <div className="space-y-1.5">
                    <Label htmlFor="w-pillar">Create a new pillar</Label>
                    <div className="flex gap-2">
                      <Input
                        id="w-pillar"
                        value={newPillar}
                        maxLength={60}
                        placeholder="e.g. Customer Stories"
                        onChange={(e) => setNewPillar(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault()
                            void createPillar(newPillar)
                          }
                        }}
                      />
                      <Button type="button" variant="outline" size="lg" disabled={!newPillar.trim() || addingPillar} onClick={() => void createPillar(newPillar)}>
                        {addingPillar ? <Loader2 className="animate-spin" /> : <Plus />} Add
                      </Button>
                    </div>
                  </div>
                  {STARTER_PILLARS.some((s) => !known.some((p) => p.name.toLowerCase() === s.name.toLowerCase())) && (
                    <div className="flex flex-wrap gap-1.5">
                      {STARTER_PILLARS.filter((s) => !known.some((p) => p.name.toLowerCase() === s.name.toLowerCase())).map((s) => (
                        <button key={s.name} type="button" title={s.description} disabled={addingPillar} onClick={() => void createPillar(s.name, s.description)} className="rounded-md border border-border px-2.5 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50">
                          + {s.name}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {step === 2 && (
                <div className="space-y-3">
                  <div className="flex items-baseline justify-between">
                    <Label htmlFor="w-keywords">Keywords to target, one per line</Label>
                    <span className={cn("font-mono text-xs tabular-nums", keywords.length > MAX_KEYWORDS ? "font-semibold text-destructive" : "text-muted-foreground")}>
                      {keywords.length} / {MAX_KEYWORDS}
                    </span>
                  </div>
                  <Textarea id="w-keywords" value={keywordText} onChange={(e) => { setKeywordText(e.target.value); setError(null) }} placeholder={"movers in Dubai\nvilla movers in Al Barsha\npacking services Dubai"} className="min-h-44 font-mono text-[13px]" />
                  <p className="text-xs text-muted-foreground">
                    Each keyword goes in the first line of a post, so every one is used. Duplicates are ignored.{" "}
                    <Link href="/keywords" className="text-primary hover:underline">
                      View saved keyword groups for this client
                    </Link>
                    .
                  </p>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-5">
                  <fieldset className="space-y-2">
                    <legend className="text-sm font-medium">Language (one per calendar)</legend>
                    <div role="radiogroup" aria-label="Language" className="grid gap-2 sm:grid-cols-2">
                      {LANGUAGES.map((l) => (
                        <button
                          key={l.value}
                          type="button"
                          role="radio"
                          aria-checked={language === l.value}
                          onClick={() => setLanguage(l.value)}
                          className={cn("flex flex-col gap-1 rounded-md border p-3 text-start transition-colors", language === l.value ? "border-primary bg-primary/5" : "border-border hover:bg-muted")}
                        >
                          <span className="flex items-center justify-between font-semibold" lang={l.lang}>
                            {l.title}
                            {language === l.value && <Check className="size-4 text-primary" />}
                          </span>
                          <span className="text-xs text-muted-foreground">{l.hint}</span>
                        </button>
                      ))}
                    </div>
                  </fieldset>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-1.5">
                      <Label htmlFor="w-months">Duration</Label>
                      <Select id="w-months" value={months} onChange={(e) => setMonths(Number(e.target.value))}>
                        {Array.from({ length: MAX_MONTHS - MIN_MONTHS + 1 }, (_, i) => i + MIN_MONTHS).map((m) => (
                          <option key={m} value={m}>
                            {m} {m === 1 ? "month" : "months"}
                          </option>
                        ))}
                      </Select>
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="w-start">First post on or after</Label>
                      <Input id="w-start" type="date" min={today} value={startDate} onChange={(e) => setStartDate(e.target.value)} />
                    </div>
                  </div>

                  <fieldset className="space-y-2">
                    <legend className="text-sm font-medium">Posting days</legend>
                    <div className="flex flex-wrap gap-1.5">
                      {WEEKDAYS.map((d) => {
                        const on = days.includes(d.index)
                        return (
                          <button key={d.index} type="button" aria-pressed={on} title={d.long} onClick={() => setDays((cur) => (on ? cur.filter((x) => x !== d.index) : [...cur, d.index].sort()))} className={cn("h-9 w-14 rounded-md border text-sm font-medium transition-colors", on ? "border-primary bg-primary text-primary-foreground" : "border-border hover:bg-muted")}>
                            {d.short}
                          </button>
                        )
                      })}
                    </div>
                  </fieldset>

                  <fieldset className="space-y-2">
                    <legend className="text-sm font-medium">Posting times (Dubai time, used in turn)</legend>
                    <ul className="flex flex-wrap gap-1.5">
                      {times.map((t) => (
                        <li key={t} className="flex items-center gap-1.5 rounded-md bg-primary/10 py-1 pr-1 pl-2.5 text-sm text-primary">
                          {timeLabel(t)}
                          <button type="button" aria-label={`Remove ${timeLabel(t)}`} onClick={() => setTimes((cur) => cur.filter((x) => x !== t))} className="rounded p-0.5 hover:bg-primary/15">
                            <X className="size-3.5" />
                          </button>
                        </li>
                      ))}
                    </ul>
                    <div className="flex gap-2">
                      <Input type="time" aria-label="Add a posting time" value={timeDraft} onChange={(e) => setTimeDraft(e.target.value)} className="w-36" />
                      <Button type="button" variant="outline" size="lg" onClick={addTime} disabled={!timeDraft}>
                        <Plus /> Add time
                      </Button>
                    </div>
                  </fieldset>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-4">
                  <dl className="space-y-1.5 rounded-md border border-border bg-muted/30 p-4 text-sm">
                    <Row label="Business" value={client.name} />
                    <Row label="Pillars" value={chosen.join(", ")} />
                    <Row label="Keywords" value={`${keywords.length}: ${keywords.slice(0, 4).join(", ")}${keywords.length > 4 ? "…" : ""}`} />
                    <Row label="Language" value={language === "ar" ? "Arabic" : "English"} />
                    <Row label="Period" value={`${months} ${months === 1 ? "month" : "months"}, ${longDayLabel(startDate)} to ${longDayLabel(calendarEnd(startDate, months))}`} />
                    <Row label="Schedule" value={`${days.map((d) => WEEKDAYS[d].short).join(", ")} at ${times.map(timeLabel).join(", ")}`} />
                  </dl>
                  <p className="rounded-md border border-primary/30 bg-primary/5 px-3 py-2.5 text-sm">
                    <span className="font-semibold">About {estimate} posts</span> will be generated, {days.length} a week.
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Each post has a caption with the keyword in the first line, 5 hashtags, a banner headline and an image prompt. Allow roughly a minute for every four posts. They appear in the calendar as they are written, and you can close this window meanwhile.
                  </p>
                </div>
              )}

              {error && <ErrorNote message={error} />}
            </div>

            <DialogFooter className="justify-between">
              {step > 0 ? (
                <Button variant="outline" size="lg" onClick={() => { setError(null); setStep(step - 1) }} disabled={starting}>
                  <ArrowLeft /> Back
                </Button>
              ) : (
                <DialogClose render={<Button variant="outline" size="lg" />}>Cancel</DialogClose>
              )}
              {step < STEPS.length - 1 ? (
                <Button size="lg" onClick={next}>
                  Next <ArrowRight />
                </Button>
              ) : (
                <Button size="lg" onClick={generate} disabled={starting || estimate === 0}>
                  {starting ? <Loader2 className="animate-spin" /> : <Sparkles />}
                  {starting ? "Starting…" : `Generate calendar (${estimate} posts)`}
                </Button>
              )}
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

function ChipGroup({ title, items, empty }: { title: string; items: string[]; empty: string }) {
  return (
    <div className="space-y-1.5">
      <p className="text-xs font-medium text-muted-foreground">{title}</p>
      {items.length ? (
        <ul className="flex flex-wrap gap-1.5">
          {items.map((i) => (
            <li key={i} className="rounded-md border border-border bg-muted/40 px-2 py-0.5 text-xs">
              {i}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{empty}</p>
      )}
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex gap-3">
      <dt className="w-20 shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 flex-1 font-medium break-words">{value}</dd>
    </div>
  )
}

function ProgressView({ job, onDone, onAnother }: { job: SocialJobSnapshot; onDone: () => void; onAnother: () => void }) {
  const running = job.status === "queued" || job.status === "running"
  const pct = job.total ? Math.round((job.written / job.total) * 100) : 0
  const current = Math.min(job.written + 1, job.total)
  return (
    <div aria-live="polite" className="space-y-5">
      <div className="space-y-1">
        <DialogTitle className="flex items-center gap-2">
          {running ? <Loader2 className="size-5 animate-spin text-primary" /> : job.status === "completed" ? <CheckCircle2 className="size-5 text-emerald-500" /> : null}
          {running ? "Generating your calendar" : job.status === "completed" ? "Calendar ready" : "Stopped early"}
        </DialogTitle>
        <DialogDescription>{running ? (job.status === "queued" ? job.message : `Generating post ${current} of ${job.total}…`) : job.message}</DialogDescription>
      </div>

      <div className="space-y-1.5">
        <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label="Posts generated" className="h-2 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>
        <p className="text-sm text-muted-foreground tabular-nums">
          {job.written} of {job.total} posts generated
        </p>
      </div>

      {job.error && <ErrorNote message={job.error} />}
      {running && <p className="text-xs text-muted-foreground">You can close this window. Posts keep appearing in the calendar as they are written.</p>}

      <DialogFooter>
        {running ? (
          <DialogClose render={<Button variant="outline" size="lg" />}>Close</DialogClose>
        ) : (
          <>
            <Button variant="outline" size="lg" onClick={onAnother}>
              {job.status === "failed" ? "Try again" : "New calendar"}
            </Button>
            <Button size="lg" onClick={onDone}>
              View calendar
            </Button>
          </>
        )}
      </DialogFooter>
    </div>
  )
}
