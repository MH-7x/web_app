"use client"

import { Building2, CornerDownLeft, Search } from "lucide-react"
import { useRouter } from "next/navigation"
import { useEffect, useState } from "react"

import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { ALL_PAGES } from "@/lib/nav"
import { cn } from "@/lib/utils"

type ClientHit = { id: string; name: string; nameAr: string; emirate: string }

/** Cmd/Ctrl+K: jump to any page or client. */
export function SearchPalette({ clients }: { clients: ClientHit[] }) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState("")
  const [index, setIndex] = useState(0)

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault()
        setOpen((o) => !o)
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const term = query.trim().toLowerCase()
  const match = (...values: string[]) => !term || values.some((v) => v.toLowerCase().includes(term))
  const results = [
    ...ALL_PAGES.filter((p) => match(p.label)).map((p) => ({ key: p.href, href: p.href, label: p.label, hint: "Page", icon: p.icon })),
    ...clients
      .filter((c) => match(c.name, c.nameAr, c.emirate))
      .slice(0, term ? 8 : 4)
      .map((c) => ({ key: c.id, href: `/clients/${c.id}`, label: c.name, hint: c.emirate, icon: Building2 })),
  ]
  const active = Math.min(index, Math.max(0, results.length - 1))

  function change(next: boolean) {
    setOpen(next)
    setQuery("")
    setIndex(0)
  }

  function go(href: string) {
    change(false)
    router.push(href)
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault()
      if (results.length) setIndex((active + (e.key === "ArrowDown" ? 1 : results.length - 1)) % results.length)
    } else if (e.key === "Enter" && results[active]) {
      e.preventDefault()
      go(results[active].href)
    }
  }

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogTrigger aria-label="Search (Ctrl+K)" title="Search (Ctrl+K)" className="flex size-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground">
        <Search className="size-5" />
      </DialogTrigger>
      <DialogContent className="top-16 translate-y-0 p-0 max-md:top-2 max-md:bottom-auto max-md:left-2 max-md:w-[calc(100vw-1rem)] max-md:rounded-xl max-md:pb-0">
        <DialogTitle className="sr-only">Search pages and clients</DialogTitle>
        <div className="flex items-center gap-3 border-b border-border py-2 ps-4 pe-14">
          <Search aria-hidden className="size-5 shrink-0 text-subtle" />
          <input
            autoFocus
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setIndex(0)
            }}
            onKeyDown={onKeyDown}
            role="combobox"
            aria-expanded="true"
            aria-controls="search-results"
            aria-activedescendant={results[active] ? `search-${results[active].key}` : undefined}
            aria-label="Search pages and clients"
            placeholder="Search pages and clients"
            className="h-10 w-full bg-transparent text-base outline-none placeholder:text-subtle md:text-sm"
          />
        </div>
        <ul id="search-results" role="listbox" aria-label="Results" className="max-h-80 overflow-y-auto p-2">
          {results.map(({ key, href, label, hint, icon: Icon }, i) => (
            <li
              key={key}
              id={`search-${key}`}
              role="option"
              aria-selected={i === active}
              onMouseMove={() => setIndex(i)}
              onClick={() => go(href)}
              ref={i === active ? (el) => el?.scrollIntoView({ block: "nearest" }) : undefined}
              className={cn("flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-3 text-sm", i === active && "bg-primary-light text-primary")}
            >
              <Icon aria-hidden className="size-4 shrink-0" />
              <span className="min-w-0 flex-1 truncate">{label}</span>
              <span className="text-xs text-subtle">{hint}</span>
              {i === active && <CornerDownLeft aria-hidden className="size-4" />}
            </li>
          ))}
          {results.length === 0 && <li className="px-3 py-6 text-center text-sm text-muted-foreground">Nothing matches &quot;{query}&quot;.</li>}
        </ul>
      </DialogContent>
    </Dialog>
  )
}
