"use client"

import { Check, Download, Loader2, RefreshCw, Save } from "lucide-react"
import type { ReactNode } from "react"

import type { SaveState } from "@/components/content/use-generator"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** Live character counter: green while within the limit, red once over it. */
export function LimitCounter({ value, max, className }: { value: number; max: number; className?: string }) {
  const over = value > max
  return (
    <span
      aria-label={`${value} of ${max} characters${over ? ", over the limit" : ""}`}
      className={cn("font-mono text-xs tabular-nums", over ? "font-semibold text-destructive" : "text-success-text", className)}
    >
      {value}/{max}
    </span>
  )
}

export function BatchToggle({ checked, onChange, disabled }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) {
  return (
    <label className="flex min-h-10 cursor-pointer items-center gap-3 text-sm font-medium">
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors after:absolute after:-inset-2 disabled:opacity-50", checked ? "bg-primary" : "bg-border-hover")}
      >
        <span className={cn("absolute start-0.5 top-0.5 size-5 rounded-full bg-white transition-transform", checked && "translate-x-5 rtl:-translate-x-5")} />
      </button>
      All emirates served
    </label>
  )
}

export function AdsActionBar({
  dirty,
  saveState,
  loading,
  exportLabel,
  onExport,
  onSave,
  onRegenerate,
  children,
}: {
  dirty: boolean
  saveState: SaveState
  loading: boolean
  exportLabel: string
  onExport: () => void
  onSave: () => void
  onRegenerate: () => void
  children?: ReactNode
}) {
  const saved = !dirty && saveState !== "saving"
  return (
    <div className="sticky bottom-19 z-10 flex flex-wrap items-center gap-2 rounded-xl border border-border bg-card p-3 md:bottom-3">
      <Button type="button" onClick={onExport}>
        <Download /> {exportLabel}
      </Button>
      <Button type="button" variant="outline"  onClick={onSave} disabled={!dirty || saveState === "saving"}>
        {saveState === "saving" ? <Loader2 className="animate-spin" /> : saved ? <Check /> : <Save />}
        {saved ? "Saved to history" : "Save changes"}
      </Button>
      <Button type="button" variant="ghost" onClick={onRegenerate} disabled={loading}>
        <RefreshCw className={cn(loading && "animate-spin")} /> Regenerate
      </Button>
      {children}
      {saveState === "error" && (
        <span role="alert" className="text-sm text-destructive">
          Couldn&apos;t save. Try again.
        </span>
      )}
    </div>
  )
}

export const langName = (l: "en" | "ar") => (l === "ar" ? "Arabic" : "English")
