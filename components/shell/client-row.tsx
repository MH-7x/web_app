"use client"

import { usePathname } from "next/navigation"

import { CLIENT_SCOPED, isActivePath } from "@/lib/nav"

/** Phone header's second line: the client picker, only on the pages that work on one client. */
export function ClientRow({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  if (!CLIENT_SCOPED.some((p) => isActivePath(pathname, p))) return null
  return <div className="px-4 pb-3 md:hidden">{children}</div>
}
