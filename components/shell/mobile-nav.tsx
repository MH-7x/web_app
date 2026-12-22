"use client"

import { Ellipsis, FileSignature, LayoutDashboard, Menu, Share2, Users } from "lucide-react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { useState } from "react"

import { Brand } from "@/components/sidebar"
import { LogoutButton } from "@/components/shell/logout-button"
import { NavList } from "@/components/shell/nav-list"
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { ALL_PAGES, isActivePath } from "@/lib/nav"
import { cn } from "@/lib/utils"

/** The hamburger in the phone header: the whole menu in a drawer from the left. */
export function MobileMenu() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger aria-label="Open menu" className="flex size-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted md:hidden">
        <Menu className="size-5" />
      </DialogTrigger>
      <DialogContent className="top-0 left-0 flex h-dvh max-h-none w-72 max-w-none translate-x-0 translate-y-0 flex-col rounded-none border-y-0 border-l-0 bg-sidebar p-0 data-ending-style:-translate-x-4 data-ending-style:scale-100 data-starting-style:-translate-x-4 data-starting-style:scale-100 max-md:top-0 max-md:w-72 max-md:rounded-none max-md:pb-0 max-md:data-ending-style:translate-y-0 max-md:data-starting-style:translate-y-0">
        <DialogTitle className="sr-only">Menu</DialogTitle>
        <div className="flex min-h-16 shrink-0 items-center border-b border-border px-4">
          <Brand onNavigate={close} />
        </div>
        <nav aria-label="Main navigation" className="min-h-0 flex-1 overflow-y-auto py-2">
          <NavList pathname={pathname} onNavigate={close} />
        </nav>
        <div className="flex shrink-0 items-center justify-between border-t border-border px-4 py-2 text-sm font-medium">
          Log out
          <LogoutButton />
        </div>
      </DialogContent>
    </Dialog>
  )
}

const TABS = [
  { href: "/", label: "Home", icon: LayoutDashboard },
  { href: "/proposals", label: "Proposals", icon: FileSignature },
  { href: "/social", label: "Social", icon: Share2 },
  { href: "/clients", label: "Clients", icon: Users },
]

const tabClass = (active: boolean) => cn("flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium", active ? "text-primary" : "text-subtle")

/** The bottom bar on phones: the four most used places, and everything else under More. */
export function BottomNav() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const rest = ALL_PAGES.filter((p) => !TABS.some((t) => t.href === p.href))
  const moreActive = rest.some((p) => isActivePath(pathname, p.href))

  return (
    <nav aria-label="Quick navigation" className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-border bg-surface pb-[env(safe-area-inset-bottom)] md:hidden print:hidden">
      {TABS.map(({ href, label, icon: Icon }) => {
        const active = isActivePath(pathname, href)
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined} className={tabClass(active)}>
            <Icon aria-hidden className="size-5" />
            {label}
          </Link>
        )
      })}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogTrigger className={tabClass(moreActive)}>
          <Ellipsis aria-hidden className="size-5" />
          More
        </DialogTrigger>
        <DialogContent className="p-4">
          <DialogTitle>More</DialogTitle>
          <ul className="mt-4 grid grid-cols-3 gap-2">
            {rest.map(({ href, label, icon: Icon }) => {
              const active = isActivePath(pathname, href)
              return (
                <li key={href}>
                  <Link
                    href={href}
                    onClick={() => setOpen(false)}
                    aria-current={active ? "page" : undefined}
                    className={cn("flex h-full min-h-20 flex-col items-center justify-center gap-2 rounded-xl border p-2 text-center text-xs font-medium", active ? "border-primary bg-primary-light text-primary" : "border-border")}
                  >
                    <Icon aria-hidden className="size-6" />
                    {label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </DialogContent>
      </Dialog>
    </nav>
  )
}
