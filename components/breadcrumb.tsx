"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"

const LABELS: Record<string, string> = {
  clients: "Clients",
  social: "Social Calendar",
  proposals: "Proposals",
  ads: "Facebook Ads",
  edit: "Edit",
}
const NEW: Record<string, string> = { clients: "New client", proposals: "New proposal", social: "New calendar" }
const ITEM: Record<string, string> = { clients: "Client", proposals: "Proposal", social: "Calendar" }

/** Shown above pages that sit inside a module (a client, a proposal, a calendar), not on the module pages themselves. */
export function Breadcrumb() {
  const segments = usePathname().split("/").filter(Boolean)
  if (segments.length < 2) return null

  const [root] = segments
  const crumbs = segments.map((segment, i) => ({
    href: `/${segments.slice(0, i + 1).join("/")}`,
    // the second part of /clients/<id> and friends is an opaque id
    label: i === 1 ? (segment === "new" ? (NEW[root] ?? "New") : (ITEM[root] ?? "Details")) : (LABELS[segment] ?? segment),
  }))

  return (
    <nav aria-label="Breadcrumb" className="mb-4 print:hidden">
      <ol className="flex flex-wrap items-center gap-2 text-sm text-subtle">
        {crumbs.map((crumb, i) => (
          <li key={crumb.href} className="flex items-center gap-2">
            {i > 0 && <span aria-hidden>/</span>}
            {i === crumbs.length - 1 ? (
              <span aria-current="page" className="text-foreground">
                {crumb.label}
              </span>
            ) : (
              <Link href={crumb.href} className="hover:text-foreground">
                {crumb.label}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  )
}
