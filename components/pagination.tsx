import { ChevronLeft, ChevronRight } from "lucide-react"
import Link from "next/link"

import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"

/** The page numbers worth showing: first, last and the neighbours of the current one, with gaps as "…". */
function pageList(page: number, pages: number) {
  const wanted = [...new Set([1, page - 1, page, page + 1, pages])].filter((p) => p >= 1 && p <= pages).sort((a, b) => a - b)
  return wanted.flatMap((p, i) => (i > 0 && p - wanted[i - 1] > 1 ? ["…" as const, p] : [p]))
}

export function Pagination({ page, pages, href }: { page: number; pages: number; href: (page: number) => string }) {
  if (pages <= 1) return null
  const base = buttonVariants({ variant: "ghost" })

  const step = (target: number, disabled: boolean, label: string, children: React.ReactNode) =>
    disabled ? (
      <span aria-disabled="true" className={cn(base, "pointer-events-none opacity-40")}>
        {children}
      </span>
    ) : (
      <Link href={href(target)} aria-label={label} className={base}>
        {children}
      </Link>
    )

  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center gap-1">
      {step(page - 1, page <= 1, "Previous page", <><ChevronLeft className="rtl:rotate-180" /> <span className="max-md:sr-only">Previous</span></>)}
      {pageList(page, pages).map((p, i) =>
        p === "…" ? (
          <span key={`gap-${i}`} className="px-1 text-muted-foreground">
            …
          </span>
        ) : (
          <Link
            key={p}
            href={href(p)}
            aria-label={`Page ${p}`}
            aria-current={p === page ? "page" : undefined}
            className={cn(buttonVariants({ variant: p === page ? "default" : "ghost", size: "icon" }), "tabular-nums")}
          >
            {p}
          </Link>
        )
      )}
      {step(page + 1, page >= pages, "Next page", <><span className="max-md:sr-only">Next</span> <ChevronRight className="rtl:rotate-180" /></>)}
    </nav>
  )
}
