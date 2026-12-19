"use client"

import { Check, Layers, Loader2, Pencil, Plus, Trash2, X } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"

import { EmptyState } from "@/components/empty-state"
import { PillarDot } from "@/components/social/parts"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input, Label, Textarea } from "@/components/ui/input"
import { MAX_PILLAR_DESCRIPTION, MAX_PILLAR_NAME, PILLAR_COLORS, STARTER_PILLARS, type PillarDTO } from "@/lib/social-types"
import { cn } from "@/lib/utils"

type Fields = { name: string; description: string; color: string }

async function send(url: string, method: "POST" | "PUT" | "DELETE", body?: object) {
  const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined })
  const data = (await res.json().catch(() => null)) as { error?: string } | null
  if (!res.ok) throw new Error(data?.error ?? `Request failed (${res.status}).`)
}

/** Create, edit and delete a client's content pillars. Each card shows how many posts use the pillar. */
export function PillarsTab({ clientId, pillars }: { clientId: string; pillars: PillarDTO[] }) {
  const router = useRouter()
  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)

  async function run(key: string, work: () => Promise<void>, done: string) {
    setBusy(key)
    try {
      await work()
      router.refresh()
      toast.success(done)
      return true
    } catch (e) {
      toast.error("That didn't work", { description: e instanceof Error ? e.message : "Something went wrong. Please try again." })
      return false
    } finally {
      setBusy(null)
    }
  }

  const create = (f: Fields) => run("new", () => send("/api/social/pillars", "POST", { clientId, ...f }), "Pillar added")
  const unusedStarters = STARTER_PILLARS.filter((s) => !pillars.some((p) => p.name.toLowerCase() === s.name.toLowerCase()))

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-muted-foreground">Pillars are the themes your posts rotate through. A calendar uses between 2 and 5 of them, and each pillar gets its own colour on the calendar.</p>
        {!adding && (
          <Button size="lg" onClick={() => setAdding(true)}>
            <Plus /> Add pillar
          </Button>
        )}
      </div>

      {adding && (
        <Card className="p-4">
          <PillarForm
            initial={{ name: "", description: "", color: PILLAR_COLORS[pillars.length % PILLAR_COLORS.length] }}
            busy={busy === "new"}
            submitLabel="Add pillar"
            onCancel={() => setAdding(false)}
            onSubmit={async (f) => {
              if (await create(f)) setAdding(false)
            }}
          />
        </Card>
      )}

      {pillars.length === 0 && !adding ? (
        <EmptyState icon={Layers} title="No content pillars yet" description="Start from the usual themes for a UAE service business, or add your own.">
          <Button onClick={() => setAdding(true)}>
            <Plus /> Add pillar
          </Button>
        </EmptyState>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {pillars.map((p) => (
            <li key={p.id}>
              <Card className="h-full space-y-3 p-4">
                {editingId === p.id ? (
                  <PillarForm
                    initial={{ name: p.name, description: p.description, color: p.color }}
                    busy={busy === p.id}
                    submitLabel="Save"
                    onCancel={() => setEditingId(null)}
                    onSubmit={async (f) => {
                      if (await run(p.id, () => send(`/api/social/pillars/${p.id}`, "PUT", f), "Pillar saved")) setEditingId(null)
                    }}
                  />
                ) : (
                  <>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="flex min-w-0 items-center gap-2 font-semibold">
                        <PillarDot color={p.color} className="size-3" />
                        <span className="truncate">{p.name}</span>
                      </h3>
                      <div className="flex shrink-0 gap-1">
                        <Button variant="ghost" size="icon-sm" aria-label={`Edit ${p.name}`} onClick={() => setEditingId(p.id)} disabled={busy !== null}>
                          <Pencil />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Delete ${p.name}`}
                          disabled={busy !== null}
                          onClick={() => {
                            const used = p.postCount > 0 ? ` ${p.postCount} ${p.postCount === 1 ? "post uses" : "posts use"} it and will show as "No pillar".` : ""
                            if (window.confirm(`Delete the pillar "${p.name}"?${used}`)) void run(p.id, () => send(`/api/social/pillars/${p.id}`, "DELETE"), "Pillar deleted")
                          }}
                        >
                          {busy === p.id ? <Loader2 className="animate-spin" /> : <Trash2 />}
                        </Button>
                      </div>
                    </div>
                    <p className="min-h-10 text-sm text-muted-foreground">{p.description || "No description."}</p>
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {p.postCount} {p.postCount === 1 ? "post" : "posts"}
                    </p>
                  </>
                )}
              </Card>
            </li>
          ))}
        </ul>
      )}

      {unusedStarters.length > 0 && (
        <div className="space-y-2">
          <p className="text-xs font-medium text-muted-foreground">Quick add</p>
          <div className="flex flex-wrap gap-1.5">
            {unusedStarters.map((s) => (
              <button
                key={s.name}
                type="button"
                title={s.description}
                disabled={busy !== null}
                onClick={() => void create({ name: s.name, description: s.description, color: PILLAR_COLORS[pillars.length % PILLAR_COLORS.length] })}
                className="rounded-md border border-border px-2.5 py-1 text-xs text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-50"
              >
                + {s.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function PillarForm({ initial, busy, submitLabel, onSubmit, onCancel }: { initial: Fields; busy: boolean; submitLabel: string; onSubmit: (f: Fields) => void; onCancel: () => void }) {
  const [f, setF] = useState(initial)
  const valid = f.name.trim().length > 0

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault()
        if (valid) onSubmit({ name: f.name.trim(), description: f.description.trim(), color: f.color })
      }}
    >
      <div className="space-y-1.5">
        <Label htmlFor="pillar-name">Name</Label>
        <Input id="pillar-name" value={f.name} maxLength={MAX_PILLAR_NAME} autoFocus placeholder="e.g. Tips & Education" onChange={(e) => setF({ ...f, name: e.target.value })} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="pillar-description">Description</Label>
        <Textarea id="pillar-description" value={f.description} maxLength={MAX_PILLAR_DESCRIPTION} placeholder="What kind of posts fall here?" onChange={(e) => setF({ ...f, description: e.target.value })} className="min-h-16" />
      </div>
      <fieldset className="space-y-1.5">
        <legend className="text-sm font-medium">Colour</legend>
        <div className="flex flex-wrap items-center gap-1.5">
          {PILLAR_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Colour ${c}`}
              aria-pressed={f.color.toLowerCase() === c}
              onClick={() => setF({ ...f, color: c })}
              className={cn("flex size-6 items-center justify-center rounded-full ring-offset-2 ring-offset-card", f.color.toLowerCase() === c && "ring-2 ring-foreground/60")}
              style={{ backgroundColor: c }}
            >
              {f.color.toLowerCase() === c && <Check className="size-3.5 text-white" />}
            </button>
          ))}
          <input type="color" aria-label="Custom colour" value={f.color} onChange={(e) => setF({ ...f, color: e.target.value })} className="size-7 cursor-pointer rounded border border-border bg-transparent p-0.5" />
        </div>
      </fieldset>
      <div className="flex justify-end gap-2">
        <Button type="button" variant="outline" size="lg" onClick={onCancel} disabled={busy}>
          <X /> Cancel
        </Button>
        <Button type="submit" size="lg" disabled={!valid || busy}>
          {busy ? <Loader2 className="animate-spin" /> : <Check />} {submitLabel}
        </Button>
      </div>
    </form>
  )
}
