import { cookies } from "next/headers"
import { cache, Suspense } from "react"

import { ClientSelector } from "@/components/client-selector"
import { QuickNotes } from "@/components/clients/quick-notes"
import { ClientRow } from "@/components/shell/client-row"
import { HeaderTitle } from "@/components/shell/header-title"
import { MobileMenu } from "@/components/shell/mobile-nav"
import { Notifications } from "@/components/shell/notifications"
import { SearchPalette } from "@/components/shell/search-palette"
import { ThemeToggle } from "@/components/theme-toggle"
import { UserMenu, type MenuUser } from "@/components/user-menu"
import { ACTIVE_CLIENT_COOKIE } from "@/lib/constants"
import { getClientOptions } from "@/lib/clients"

// the selector (twice: desktop and phone) and the search read the same list once per request
const clientOptions = cache(getClientOptions)

async function ActiveClientSelector({ className }: { className?: string }) {
  const [jar, clients] = await Promise.all([cookies(), clientOptions()])
  const cookieId = jar.get(ACTIVE_CLIENT_COOKIE)?.value ?? null
  // a cookie can outlive its client (deleted elsewhere) - fall back to "none"
  const activeId = clients.some((c) => c.id === cookieId) ? cookieId : null
  return <ClientSelector clients={clients} activeId={activeId} className={className} />
}

async function Search() {
  return <SearchPalette clients={await clientOptions()} />
}

/** Notes for the client whose page is open, else the one picked in the top bar (see the component). */
async function ActiveNotes() {
  const jar = await cookies()
  return <QuickNotes activeClientId={jar.get(ACTIVE_CLIENT_COOKIE)?.value ?? null} />
}

const SelectorFallback = ({ className }: { className: string }) => <div className={`h-10 animate-pulse rounded-lg bg-muted ${className}`} />

export function Topbar({ user }: { user: MenuUser }) {
  return (
    <header className="sticky top-0 z-50 border-b border-border bg-surface md:ml-(--sidebar-w) print:hidden">
      <div className="flex h-16 items-center gap-2 px-2 md:gap-3 md:px-6">
        <Suspense fallback={<span className="size-10 md:hidden" />}>
          <MobileMenu />
        </Suspense>
        <Suspense fallback={<div className="flex-1" />}>
          <HeaderTitle name={user.name} />
        </Suspense>

        <div className="max-md:hidden">
          <Suspense fallback={<SelectorFallback className="w-44 lg:w-56" />}>
            <ActiveClientSelector className="w-44 lg:w-56" />
          </Suspense>
        </div>
        <div className="flex items-center gap-1">
          <Suspense fallback={<span className="size-10" />}>
            <Search />
          </Suspense>
          <Suspense fallback={null}>
            <ActiveNotes />
          </Suspense>
          <Notifications />
          <ThemeToggle />
          <UserMenu user={user} />
        </div>
      </div>
      <Suspense fallback={null}>
        <ClientRow>
          <Suspense fallback={<SelectorFallback className="w-full" />}>
            <ActiveClientSelector className="w-full" />
          </Suspense>
        </ClientRow>
      </Suspense>
    </header>
  )
}
