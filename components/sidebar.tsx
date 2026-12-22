"use client"

import { PanelLeftClose, PanelLeftOpen, Truck } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useSyncExternalStore } from "react"

import { Avatar } from "@/components/shell/avatar"
import { LogoutButton } from "@/components/shell/logout-button"
import { NavList } from "@/components/shell/nav-list"
import { roleLabel } from "@/lib/roles"

export type SidebarUser = { name: string; role: string }

export function Brand({ rail = false, onNavigate }: { rail?: boolean; onNavigate?: () => void }) {
  return (
    <Link href="/" onClick={onNavigate} className={rail ? "flex min-w-0 items-center gap-3 rail:justify-center" : "flex min-w-0 items-center gap-3"}>
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
        <Truck aria-hidden className="size-5" />
      </span>
      <span className={rail ? "text-sm leading-tight font-bold rail:sr-only" : "text-sm leading-tight font-bold"}>
        Movers
        <br />
        Marketing Hub
      </span>
    </Link>
  )
}

/* The collapsed state is a class on <html> (set before paint by the script in the layout), so CSS does the resizing. */
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
  return () => observer.disconnect()
}
const isCollapsed = () => document.documentElement.classList.contains("sidebar-collapsed")

function CollapseButton() {
  const collapsed = useSyncExternalStore(subscribe, isCollapsed, () => false)
  const Icon = collapsed ? PanelLeftOpen : PanelLeftClose

  function toggle() {
    const next = document.documentElement.classList.toggle("sidebar-collapsed")
    try {
      localStorage.setItem("sidebar", next ? "collapsed" : "open")
    } catch {
      // storage unavailable (private mode): the choice just will not persist
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-expanded={!collapsed}
      aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      className="hidden size-10 shrink-0 items-center justify-center rounded-lg text-subtle transition-colors hover:bg-muted hover:text-foreground lg:flex"
    >
      <Icon className="size-5" />
    </button>
  )
}

/** usePathname() is runtime data, so the live sidebar streams in behind a static one. */
export function Sidebar({ user }: { user: SidebarUser }) {
  return <SidebarView pathname={usePathname()} user={user} />
}

export function SidebarFallback({ user }: { user: SidebarUser }) {
  return <SidebarView pathname="" user={user} />
}

function SidebarView({ pathname, user }: { pathname: string; user: SidebarUser }) {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-(--sidebar-w) flex-col border-r border-border bg-sidebar md:flex print:hidden">
      <div className="flex min-h-16 shrink-0 items-center justify-between gap-2 border-b border-border px-4 py-2 rail:flex-col rail:justify-center rail:px-2">
        <Brand rail />
        <CollapseButton />
      </div>

      <nav aria-label="Main navigation" className="min-h-0 flex-1 overflow-y-auto py-2">
        <NavList pathname={pathname} rail />
      </nav>

      <div className="flex shrink-0 items-center gap-3 border-t border-border p-3 rail:flex-col rail:gap-1 rail:px-2">
        <Avatar name={user.name} />
        <div className="min-w-0 flex-1 rail:hidden">
          <p className="truncate text-sm font-semibold">{user.name}</p>
          <p className="truncate text-xs text-subtle">{roleLabel(user.role)}</p>
        </div>
        <LogoutButton />
      </div>
    </aside>
  )
}
