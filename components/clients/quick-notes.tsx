"use client"

import { Loader2, Pin, PinOff, Plus, StickyNote, X } from "lucide-react"
import { usePathname } from "next/navigation"
import { useEffect, useId, useRef, useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/input"
import { MAX_NOTE_LENGTH, type QuickNote } from "@/lib/client-notes-types"
import { cn } from "@/lib/utils"

type Change = { action: "add"; text: string } | { action: "pin"; id: string } | { action: "delete"; id: string }
type NotesResponse = { notes?: QuickNote[]; clientName?: string; error?: string }

/** "Oct 25 at 3:14 PM" in the viewer's time zone. */
function stamp(iso: string) {
  const d = new Date(iso)
  return `${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })} at ${d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`
}

const TOKEN = /(\*\*[^*\n]+\*\*|https?:\/\/[^\s<]+)/g

/** **bold** and bare http(s) links, as React nodes: never raw HTML. */
function Formatted({ text }: { text: string }) {
  return (
    <>
      {text.split(TOKEN).map((part, i) => {
        if (part.startsWith("**") && part.endsWith("**") && part.length > 4) return <strong key={i}>{part.slice(2, -2)}</strong>
        if (/^https?:\/\//.test(part)) {
          const url = part.replace(/[.,;:!?)]+$/, "")
          return (
            <span key={i}>
              <a href={url} target="_blank" rel="noopener noreferrer" className="break-all text-primary hover:underline">
                {url}
              </a>
              {part.slice(url.length)}
            </span>
          )
        }
        return part
      })}
    </>
  )
}

/** /clients/<id>, /clients/<id>/edit: the client whose page is open. "new" and "export" are not clients. */
function clientIdFromPath(pathname: string) {
  const id = /^\/clients\/([^/]+)/.exec(pathname)?.[1]
  return id && id !== "new" && id !== "export" ? decodeURIComponent(id) : null
}

/**
 * Sticky notes for one client, as a drawer on the right edge of every page.
 *
 * Which client: the one whose page is open (/clients/<id>), otherwise the client picked in the top bar. With "All Clients"
 * picked there is nothing to show and the drawer is hidden. The open/closed state lives here, above the per-client part,
 * so switching client keeps the drawer open and just swaps the notes.
 */
export function QuickNotes({ activeClientId }: { activeClientId: string | null }) {
  const clientId = clientIdFromPath(usePathname()) ?? activeClientId
  const [open, setOpen] = useState(false)
  if (!clientId) return null
  return <ClientNotes key={clientId} clientId={clientId} open={open} onOpenChange={setOpen} />
}

/**
 * The notes of one client. Loaded from the API (this lives in the root layout, which does not re-render when the route
 * changes). The server owns the order (pinned first, newest first), so every change just takes the list it sends back.
 */
function ClientNotes({ clientId, open, onOpenChange }: { clientId: string; open: boolean; onOpenChange: (open: boolean) => void }) {
  const [notes, setNotes] = useState<QuickNote[] | null>(null)
  const [clientName, setClientName] = useState("")
  const [loadError, setLoadError] = useState<string | null>(null)
  /** the client was deleted (a stale selection): show nothing */
  const [gone, setGone] = useState(false)
  const [draft, setDraft] = useState("")
  const [busy, setBusy] = useState(false)
  const panelId = useId()
  const inputRef = useRef<HTMLTextAreaElement>(null)

  /** bumped by "Try again" to run the load effect once more */
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    fetch(`/api/clients/${encodeURIComponent(clientId)}/notes`, { signal: controller.signal, cache: "no-store" })
      .then(async (res) => {
        const data = (await res.json().catch(() => ({}))) as NotesResponse
        if (res.status === 404) return setGone(true)
        if (!res.ok || !data.notes) return setLoadError(data.error ?? "Couldn't load the notes.")
        setNotes(data.notes)
        setClientName(data.clientName ?? "")
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadError("Couldn't reach the server. Check your connection.")
      })
    return () => controller.abort()
  }, [clientId, attempt])

  function retry() {
    setLoadError(null)
    setAttempt((a) => a + 1)
  }

  async function send(change: Change) {
    setBusy(true)
    try {
      const res = await fetch(`/api/clients/${encodeURIComponent(clientId)}/notes`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(change),
      })
      const data = (await res.json().catch(() => ({}))) as NotesResponse
      if (!res.ok || !data.notes) {
        toast.error(data.error ?? "Couldn't update the notes. Please try again.")
        return false
      }
      setNotes(data.notes)
      return true
    } catch {
      toast.error("Couldn't reach the server. Check your connection and try again.")
      return false
    } finally {
      setBusy(false)
    }
  }

  async function add() {
    const text = draft.trim()
    if (!text || busy) return
    if (await send({ action: "add", text })) {
      toast.success("Note added")
      setDraft("")
      inputRef.current?.focus()
    }
  }

  if (gone) return null

  const count = notes?.length ?? 0
  const pinned = notes?.filter((n) => n.pinned).length ?? 0
  const label = clientName ? `Quick notes for ${clientName}` : "Quick notes"

  return (
    <>
      {/* z-30: the reviews reply drawer (z-40) slides over this tab instead of hiding behind it */}
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={label}
        title={label}
        onClick={() => onOpenChange(!open)}
        className={cn(
          "fixed top-1/2 right-0 z-30 flex -translate-y-1/2 flex-col items-center gap-1.5 rounded-l-xl bg-card px-2 py-3 text-xs font-medium shadow-md ring-1 ring-foreground/10 transition-colors hover:bg-muted print:hidden",
          open && "hidden"
        )}
      >
        <StickyNote className="size-4 text-muted-foreground" />
        <span className="[writing-mode:vertical-rl]">Notes</span>
        {count > 0 && <span className="rounded-full bg-primary px-1.5 py-0.5 text-[10px] text-primary-foreground tabular-nums">{count}</span>}
      </button>

      {open && (
        <aside
          id={panelId}
          aria-label={label}
          onKeyDown={(e) => e.key === "Escape" && onOpenChange(false)}
          className="fixed top-18 right-4 bottom-4 z-40 flex w-[min(22rem,calc(100vw-2rem))] flex-col rounded-xl bg-card shadow-xl ring-1 ring-foreground/10 print:hidden"
        >
          <header className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
            <div className="min-w-0">
              <h2 className="flex items-center gap-2 text-sm font-semibold">
                <StickyNote className="size-4 shrink-0 text-muted-foreground" /> Quick Notes
                {count > 0 && (
                  <span className="text-xs font-normal text-muted-foreground">
                    {count}
                    {pinned > 0 && ` · ${pinned} pinned`}
                  </span>
                )}
              </h2>
              {clientName && <p className="mt-0.5 truncate text-xs text-muted-foreground">{clientName}</p>}
            </div>
            <Button type="button" variant="ghost" size="icon-sm" aria-label="Close notes" onClick={() => onOpenChange(false)}>
              <X />
            </Button>
          </header>

          <div className="space-y-2 border-b border-border p-3">
            <Textarea
              ref={inputRef}
              aria-label="New note"
              value={draft}
              maxLength={MAX_NOTE_LENGTH}
              rows={2}
              placeholder="Add a note. Enter to save, Shift+Enter for a new line."
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                  e.preventDefault()
                  void add()
                }
              }}
              className="min-h-16 resize-none"
            />
            <Button type="button" size="sm" className="w-full" disabled={busy || notes === null || !draft.trim()} onClick={() => void add()}>
              <Plus /> Add Note
            </Button>
          </div>

          {loadError ? (
            <div className="flex flex-col items-center gap-3 p-6 text-center text-sm text-muted-foreground">
              <p>{loadError}</p>
              <Button type="button" variant="outline" size="sm" onClick={retry}>
                Try again
              </Button>
            </div>
          ) : notes === null ? (
            <div role="status" aria-label="Loading notes" className="flex flex-1 items-start justify-center p-6 text-muted-foreground">
              <Loader2 className="size-5 animate-spin" />
            </div>
          ) : notes.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">No notes yet. Jot down client requests, deadlines and reminders.</p>
          ) : (
            <ul className="min-h-0 flex-1 divide-y divide-border overflow-y-auto">
              {notes.map((note) => (
                <li key={note.id} className={cn("group space-y-1.5 px-4 py-3", note.pinned && "bg-primary/5")}>
                  <p dir="auto" className="text-sm wrap-break-word whitespace-pre-wrap">
                    <Formatted text={note.text} />
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <time dateTime={note.createdAt} className="text-xs text-muted-foreground">
                      {stamp(note.createdAt)}
                    </time>
                    <div className="flex gap-0.5">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        disabled={busy}
                        aria-label={note.pinned ? "Unpin note" : "Pin note"}
                        aria-pressed={note.pinned}
                        onClick={() => void send({ action: "pin", id: note.id })}
                        className={note.pinned ? "text-primary" : "text-muted-foreground"}
                      >
                        {note.pinned ? <PinOff /> : <Pin />}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        disabled={busy}
                        aria-label="Delete note"
                        onClick={() => void send({ action: "delete", id: note.id })}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <X />
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </aside>
      )}
    </>
  )
}
