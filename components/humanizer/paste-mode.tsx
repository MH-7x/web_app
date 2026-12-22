"use client"

import { Check, Loader2, RefreshCw, Save, Wand2 } from "lucide-react"
import { useMemo, useState } from "react"

import { toast } from "sonner"
import { ErrorNote } from "@/components/content/parts"
import { CopyButton } from "@/components/copy-button"
import { DiffPair } from "@/components/humanizer/parts"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Label, Select, Textarea } from "@/components/ui/input"
import { isArabic } from "@/lib/format"
import { findPatterns } from "@/lib/humanizer-patterns"
import { PASTE_MAX_CHARS, STRICTNESS, type Strictness } from "@/lib/humanizer-types"
import { cn } from "@/lib/utils"

type Outcome = { original: string; humanized: string; beforeScore: number; afterScore: number; warnings: string[]; strictness: Strictness }

export function PasteMode({ clientId, strictness, onStrictness }: { clientId: string | null; strictness: Strictness; onStrictness: (s: Strictness) => void }) {
  const [text, setText] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [save, setSave] = useState<"idle" | "saving" | "saved" | "error">("idle")

  async function run(source = text) {
    const input = source.trim()
    if (!input) return
    setLoading(true)
    setError(null)
    try {
      const res = await fetch("/api/humanizer/process", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: input, strictness }),
      })
      const body = (await res.json().catch(() => null)) as { humanized?: string; beforeScore?: number; afterScore?: number; warnings?: string[]; error?: string } | null
      if (!res.ok || typeof body?.humanized !== "string") throw new Error(body?.error ?? `Request failed (${res.status}).`)
      setOutcome({ original: input, humanized: body.humanized, beforeScore: body.beforeScore ?? 0, afterScore: body.afterScore ?? 0, warnings: body.warnings ?? [], strictness })
      setSave("idle")
      toast.success("Humanized", { description: `AI score ${body.beforeScore ?? 0} → ${body.afterScore ?? 0}` })
    } catch (e) {
      const message = e instanceof Error ? e.message : "Something went wrong. Please try again."
      setError(message)
      toast.error("Couldn't humanize", { description: message })
    } finally {
      setLoading(false)
    }
  }

  async function saveToHistory() {
    if (!outcome || !clientId) return
    setSave("saving")
    try {
      const res = await fetch("/api/humanizer/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ clientId, original: outcome.original, humanized: outcome.humanized, strictness: outcome.strictness, beforeScore: outcome.beforeScore, afterScore: outcome.afterScore }),
      })
      if (!res.ok) throw new Error()
      setSave("saved")
      toast.success("Saved to history")
    } catch {
      setSave("error")
      toast.error("Couldn't save to history. Try again.")
    }
  }

  const tooLong = text.trim().length > PASTE_MAX_CHARS
  const patterns = useMemo(() => (outcome ? findPatterns(outcome.original) : []), [outcome])

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end gap-3">
        <div className="w-44 space-y-1.5">
          <Label htmlFor="hz-strictness">Tone strength</Label>
          <Select id="hz-strictness" value={strictness} onChange={(e) => onStrictness(e.target.value as Strictness)} disabled={loading}>
            {STRICTNESS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </Select>
        </div>
        <Button onClick={() => run()} disabled={loading || !text.trim() || tooLong}>
          {loading ? <Loader2 className="animate-spin" /> : <Wand2 />}
          Humanize
        </Button>
        {tooLong && <span className="text-sm text-destructive">Over the {PASTE_MAX_CHARS.toLocaleString()} character limit</span>}
      </div>

      {error && <ErrorNote message={error} onRetry={() => run()} />}

      <div className="grid gap-4 md:grid-cols-2">
        <div className="min-w-0 space-y-1.5">
          <Label htmlFor="hz-input">Input</Label>
          <Textarea
            id="hz-input"
            dir={isArabic(text) ? "rtl" : "ltr"}
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={loading}
            placeholder="Paste text here"
            className="field-sizing-content min-h-64 py-3 leading-relaxed"
          />
          <p className="text-end text-xs text-muted-foreground tabular-nums">{text.length.toLocaleString()} characters</p>
        </div>

        <div className="min-w-0 space-y-1.5">
          <Label htmlFor="hz-output">Output</Label>
          {loading ? (
            <div role="status" aria-label="Rewriting" className="min-h-64 space-y-3 rounded-lg border border-border bg-surface p-4">
              {["w-full", "w-11/12", "w-full", "w-4/5", "w-full", "w-2/3"].map((width, i) => (
                <div key={i} aria-hidden className={cn("h-4 animate-pulse rounded bg-muted", width)} />
              ))}
            </div>
          ) : (
            <Textarea
              id="hz-output"
              readOnly
              dir={isArabic(outcome?.humanized ?? "") ? "rtl" : "ltr"}
              value={outcome?.humanized ?? ""}
              placeholder="The rewrite appears here"
              className="field-sizing-content min-h-64 py-3 leading-relaxed"
            />
          )}
          <div className="flex flex-wrap items-center gap-2">
            {outcome && !loading && (
              <>
                <CopyButton text={outcome.humanized} label="Copy output" />
                <Button variant="ghost" onClick={saveToHistory} disabled={!clientId || save === "saving" || save === "saved"}>
                  {save === "saving" ? <Loader2 className="animate-spin" /> : save === "saved" ? <Check /> : <Save />}
                  {save === "saved" ? "Saved to history" : "Save to history"}
                </Button>
                <Button variant="ghost" onClick={() => run(outcome.original)}>
                  <RefreshCw /> Regenerate
                </Button>
              </>
            )}
          </div>
          {save === "error" && (
            <p role="alert" className="text-sm text-destructive">
              Couldn&apos;t save. Try again.
            </p>
          )}
          {outcome && !clientId && <p className="text-xs text-muted-foreground">Select a client to save to history.</p>}
        </div>
      </div>

      {outcome && !loading && (
        <div className="space-y-4">
          {outcome.warnings.length > 0 && <p className="rounded-lg bg-warning-light px-3 py-2 text-sm text-warning-text">Check before using: {outcome.warnings.join(" ")}</p>}
          {patterns.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs text-muted-foreground">Patterns in the original:</span>
              {patterns.map((p) => (
                <Badge key={p.id} variant="muted" className="font-normal">
                  {p.label} ×{p.count}
                </Badge>
              ))}
            </div>
          )}
          <DiffPair before={outcome.original} after={outcome.humanized} beforeScore={outcome.beforeScore} afterScore={outcome.afterScore} />
          <p className="text-xs text-muted-foreground">AI scores are an estimate of style, not the result of a detector.</p>
        </div>
      )}
    </div>
  )
}
