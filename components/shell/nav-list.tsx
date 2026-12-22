"use client"

import { ChevronDown, Download, Plus, Sparkles } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { MAIN_NAV, OTHER_NAV, isActivePath, type NavEntry, type NavPage } from "@/lib/nav"
import { cn } from "@/lib/utils"

/**
 * The menu itself, shared by the desktop sidebar and the phone drawer. `rail` lets it shrink to icons;
 * the drawer leaves it off because it is always full width.
 */
export function NavList({ pathname, rail = false, onNavigate }: { pathname: string; rail?: boolean; onNavigate?: () => void }) {
  return (
    <>
      <SectionLabel rail={rail} className="mt-2">
        Main menu
      </SectionLabel>
      <ul className="space-y-0.5">
        {MAIN_NAV.map((entry) => (
          <li key={entry.label}>
            {entry.children ? <Group entry={entry} pathname={pathname} rail={rail} onNavigate={onNavigate} /> : <Item {...entry} active={isActivePath(pathname, entry.href)} rail={rail} onNavigate={onNavigate} />}
          </li>
        ))}
      </ul>

      <SectionLabel rail={rail} className="mt-6">
        Other
      </SectionLabel>
      <ul className="space-y-0.5">
        {OTHER_NAV.map((entry) => (
          <li key={entry.href}>
            <Item {...entry} active={isActivePath(pathname, entry.href)} rail={rail} onNavigate={onNavigate} />
          </li>
        ))}
      </ul>

      <QuickActions rail={rail} onNavigate={onNavigate} />
    </>
  )
}

function SectionLabel({ rail, className, children }: { rail: boolean; className?: string; children: React.ReactNode }) {
  return (
    <>
      <p className={cn("mb-2 px-6 text-xs font-medium tracking-wider text-subtle uppercase", rail && "rail:hidden", className)}>{children}</p>
      {rail && <div role="separator" className="mx-4 my-2 hidden h-px bg-border rail:block" />}
    </>
  )
}

const itemClass = (active: boolean) =>
  cn(
    "mx-2 flex min-h-10 items-center gap-3 rounded-lg border-l-3 py-2 ps-3 pe-4 text-sm transition-colors",
    active ? "border-primary bg-sidebar-active font-semibold text-primary" : "border-transparent font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
  )

function Item({ href, label, icon: Icon, active, rail, sub, onNavigate }: NavPage & { active: boolean; rail: boolean; sub?: boolean; onNavigate?: () => void }) {
  return (
    <Link href={href} onClick={onNavigate} aria-current={active ? "page" : undefined} title={label} className={cn(itemClass(active), sub && "ps-10", rail && "rail:justify-center rail:px-0")}>
      <Icon aria-hidden className="size-5 shrink-0" />
      <span className={cn("truncate", rail && "rail:sr-only")}>{label}</span>
    </Link>
  )
}

function Group({ entry, pathname, rail, onNavigate }: { entry: NavEntry; pathname: string; rail: boolean; onNavigate?: () => void }) {
  const { href, label, icon: Icon, page = true, children = [] } = entry
  const childActive = children.some((c) => isActivePath(pathname, c.href))
  const selfActive = page && isActivePath(pathname, href)
  const [toggled, setToggled] = useState<boolean | null>(null)
  const open = toggled ?? (childActive || selfActive)
  const listId = `nav-${label.toLowerCase()}`

  return (
    <>
      <div className={cn("relative", rail && !page && "rail:hidden")}>
        <Link href={href} onClick={onNavigate} aria-current={selfActive ? "page" : undefined} title={label} className={cn(itemClass(selfActive), childActive && "text-foreground", rail && "rail:justify-center rail:px-0")}>
          <Icon aria-hidden className="size-5 shrink-0" />
          <span className={cn("truncate", rail && "rail:sr-only")}>{label}</span>
        </Link>
        <button
          type="button"
          onClick={() => setToggled(!open)}
          aria-expanded={open}
          aria-controls={listId}
          aria-label={`${open ? "Hide" : "Show"} ${label} pages`}
          className={cn("absolute top-0 right-2 flex size-10 items-center justify-center rounded-lg text-subtle hover:text-foreground", rail && "rail:hidden")}
        >
          <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
        </button>
      </div>
      {/* as an icon rail there is no room to open and close, so the children are always listed */}
      <ul id={listId} className={cn("space-y-0.5", !open && "hidden", !open && rail && "rail:block", page ? "mt-0.5" : "mt-0.5")}>
        {children.map((c) => (
          <li key={c.href}>
            <Item {...c} active={isActivePath(pathname, c.href)} rail={rail} sub onNavigate={onNavigate} />
          </li>
        ))}
      </ul>
    </>
  )
}

const quickClass = "flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm font-medium text-foreground transition-colors hover:bg-surface hover:text-primary"

function QuickActions({ rail, onNavigate }: { rail: boolean; onNavigate?: () => void }) {
  return (
    <div className={cn("mx-4 mt-6 rounded-xl border border-primary/20 bg-primary-light p-2", rail && "rail:hidden")}>
      <p className="px-2 pt-1 pb-1 text-xs font-medium tracking-wider text-muted-foreground uppercase">Quick actions</p>
      <Link href="/clients/new" onClick={onNavigate} className={quickClass}>
        <Plus aria-hidden className="size-4 text-primary" /> New client
      </Link>
      <Link href="/gbp-posts" onClick={onNavigate} className={quickClass}>
        <Sparkles aria-hidden className="size-4 text-primary" /> Generate posts
      </Link>
      {/* a file download from a route handler, so a plain link: nothing to prefetch or navigate to */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a download, not a page */}
      <a href="/clients/export" onClick={onNavigate} className={quickClass}>
        <Download aria-hidden className="size-4 text-primary" /> Export CSV
      </a>
    </div>
  )
}
