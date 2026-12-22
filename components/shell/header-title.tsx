"use client"

import { usePathname } from "next/navigation"
import { useSyncExternalStore } from "react"

import { headingFor } from "@/lib/nav"

const never = () => () => {}
const greeting = () => {
  const h = new Date().getHours()
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"
}

/** Desktop: a greeting by the reader's own clock, with a line about the page. Phone: just the page name. */
export function HeaderTitle({ name }: { name: string }) {
  const { title, subtitle } = headingFor(usePathname())
  // the server does not know the reader's time zone, so it renders a neutral greeting
  const hello = useSyncExternalStore(never, greeting, () => "Welcome")

  return (
    <div className="min-w-0 flex-1">
      <p className="truncate text-base font-semibold md:hidden">{title}</p>
      <div className="max-md:hidden">
        <p className="truncate text-base font-semibold">
          {hello}, {name.split(/\s+/)[0]}
        </p>
        <p className="truncate text-sm text-muted-foreground">{subtitle}</p>
      </div>
    </div>
  )
}
