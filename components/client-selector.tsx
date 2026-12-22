"use client"

import { Check, ChevronDown, Plus, Search } from "lucide-react"
import Link from "next/link"
import { useOptimistic, useState, useTransition } from "react"

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { setActiveClientAction } from "@/lib/actions"
import { cn } from "@/lib/utils"

type Option = { id: string; name: string; nameAr: string; emirate: string }

export function ClientSelector({ clients, activeId, className }: { clients: Option[]; activeId: string | null; className?: string }) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [optimisticId, setOptimisticId] = useOptimistic(activeId)
  const [, startTransition] = useTransition()

  const active = clients.find((c) => c.id === optimisticId)
  const term = query.trim().toLowerCase()
  const filtered = term
    ? clients.filter((c) => [c.name, c.nameAr, c.emirate].some((v) => v.toLowerCase().includes(term)))
    : clients

  function select(id: string | null) {
    setOpen(false)
    startTransition(async () => {
      setOptimisticId(id)
      await setActiveClientAction(id)
    })
  }

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next)
        if (!next) setQuery("")
      }}
    >
      <PopoverTrigger
        aria-label="Select active client"
        className={cn("flex h-10 w-64 max-w-full items-center gap-2 rounded-lg border border-border bg-surface px-3 text-sm outline-none transition-colors hover:border-border-hover focus-visible:ring-2 focus-visible:ring-ring", className)}
      >
        <span className={cn("size-2 shrink-0 rounded-full", active ? "bg-primary" : "bg-border-hover")} />
        <span className={cn("flex-1 truncate text-left", !active && "text-muted-foreground")}>
          {active ? active.name : "All Clients"}
        </span>
        <ChevronDown className="size-4 shrink-0 text-muted-foreground" />
      </PopoverTrigger>

      <PopoverContent className="w-72 p-1.5">
        <div className="relative mb-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search clients…"
            aria-label="Search clients"
            className="h-10 w-full rounded-lg bg-muted pr-3 pl-9 text-sm outline-none placeholder:text-subtle focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>

        <ul role="listbox" aria-label="Clients" className="max-h-64 overflow-y-auto">
          {!term && (
            <li role="option" aria-selected={optimisticId === null}>
              <button
                type="button"
                onClick={() => select(null)}
                className="flex w-full items-center gap-2 min-h-10 rounded-lg px-2 py-2 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate">All clients</span>
                  <span className="block text-xs text-muted-foreground">Combined view where a page supports it</span>
                </span>
                {optimisticId === null && <Check className="size-4 text-primary" />}
              </button>
            </li>
          )}
          {filtered.map((c) => (
            <li key={c.id} role="option" aria-selected={c.id === optimisticId}>
              <button
                type="button"
                onClick={() => select(c.id)}
                className="flex w-full items-center gap-2 min-h-10 rounded-lg px-2 py-2 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{c.name}</span>
                  <span className="block text-xs text-muted-foreground">{c.emirate}</span>
                </span>
                {c.id === optimisticId && <Check className="size-4 text-primary" />}
              </button>
            </li>
          ))}
          {filtered.length === 0 && (
            <li className="px-2 py-3 text-center text-sm text-muted-foreground">
              {clients.length === 0 ? "No clients yet." : "No clients match your search."}
            </li>
          )}
        </ul>

        <div className="mt-1 flex items-center justify-between border-t border-border pt-1">
          <Link
            href="/clients/new"
            onClick={() => setOpen(false)}
            className="flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-medium text-primary hover:bg-muted"
          >
            <Plus className="size-3.5" /> Add client
          </Link>
        </div>
      </PopoverContent>
    </Popover>
  )
}
