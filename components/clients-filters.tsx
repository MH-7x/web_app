"use client"

import { Download, RotateCcw, Search } from "lucide-react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useEffect, useRef, useState } from "react"

import { Button, buttonVariants } from "@/components/ui/button"
import { Input, Select } from "@/components/ui/input"
import { CATEGORIES, CATEGORY_INFO, EMIRATES } from "@/lib/constants"

export function ClientsFilters({ emirateCounts }: { emirateCounts: Record<string, number> }) {
  const router = useRouter()
  const pathname = usePathname()
  const params = useSearchParams()
  const urlQuery = params.get("q") ?? ""
  const emirate = params.get("emirate") ?? ""
  const category = params.get("category") ?? ""
  const sort = params.get("sort") ?? ""

  const [query, setQuery] = useState(urlQuery)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  useEffect(() => () => clearTimeout(timer.current), [])

  function push(next: { q?: string; emirate?: string; category?: string; sort?: string }) {
    const sp = new URLSearchParams(params.toString())
    for (const [key, value] of Object.entries(next)) {
      if (value) sp.set(key, value)
      else sp.delete(key)
    }
    sp.delete("page")
    const qs = sp.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname)
  }

  const total = Object.values(emirateCounts).reduce((a, b) => a + b, 0)
  const exportQs = new URLSearchParams()
  if (urlQuery) exportQs.set("q", urlQuery)
  if (emirate) exportQs.set("emirate", emirate)
  if (category) exportQs.set("category", category)

  return (
    <div className="grid grid-cols-2 gap-2 lg:flex lg:items-center">
      <div className="relative col-span-2 lg:min-w-56 lg:flex-1">
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          value={query}
          onChange={(e) => {
            const value = e.target.value
            setQuery(value)
            clearTimeout(timer.current)
            timer.current = setTimeout(() => push({ q: value.trim() }), 300)
          }}
          placeholder="Search clients..."
          aria-label="Search clients"
          className="pl-9"
        />
      </div>
      <Select value={category} onChange={(e) => push({ category: e.target.value })} aria-label="Filter by category" className="lg:w-40">
        <option value="">All categories</option>
        {CATEGORIES.map((c) => (
          <option key={c} value={c}>
            {CATEGORY_INFO[c].short}
          </option>
        ))}
      </Select>
      <Select value={emirate} onChange={(e) => push({ emirate: e.target.value })} aria-label="Filter by emirate" className="lg:w-48">
        <option value="">All emirates ({total})</option>
        {EMIRATES.map((e) => (
          <option key={e} value={e}>
            {e} ({emirateCounts[e] ?? 0})
          </option>
        ))}
      </Select>
      <Select value={sort} onChange={(e) => push({ sort: e.target.value })} aria-label="Sort by" className="col-span-2 lg:w-44">
        <option value="">Most recent</option>
        <option value="name">Alphabetical</option>
        <option value="category">By category</option>
      </Select>
      {(urlQuery || emirate || category || sort || query) && (
        <Button
          variant="ghost"
          onClick={() => {
            clearTimeout(timer.current)
            setQuery("")
            router.replace(pathname)
          }}
        >
          <RotateCcw /> Reset
        </Button>
      )}
      <a href={`/clients/export${exportQs.size ? `?${exportQs}` : ""}`} className={buttonVariants({ variant: "outline" })}>
        <Download /> Export CSV
      </a>
    </div>
  )
}
