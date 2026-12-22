"use client"

import { Loader2, LogOut, Settings } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { Avatar } from "@/components/shell/avatar"
import { useLogout } from "@/components/shell/logout-button"
import { Badge } from "@/components/ui/badge"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { roleLabel } from "@/lib/roles"

export type MenuUser = { name: string; email: string; role: string }

const itemClass = "flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm hover:bg-muted"

/** The avatar in the top bar: who is signed in, a way to Settings, and Log out. */
export function UserMenu({ user }: { user: MenuUser }) {
  const [open, setOpen] = useState(false)
  const { leaving, logout } = useLogout()

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger aria-label={`Account menu for ${user.name}`} className="flex size-10 shrink-0 items-center justify-center rounded-full">
        <Avatar name={user.name} />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 p-2">
        <div className="space-y-1 px-3 py-2">
          <p className="truncate text-sm font-semibold">{user.name}</p>
          <p className="truncate text-xs text-muted-foreground">{user.email}</p>
          <Badge variant={user.role === "super_admin" ? "default" : "muted"} className="mt-1">
            {roleLabel(user.role)}
          </Badge>
        </div>
        <div className="my-1 h-px bg-border" role="separator" />
        <Link href="/settings" onClick={() => setOpen(false)} className={itemClass}>
          <Settings className="size-5" /> Settings
        </Link>
        <button type="button" onClick={logout} disabled={leaving} className={`${itemClass} disabled:opacity-60`}>
          {leaving ? <Loader2 className="size-5 animate-spin" /> : <LogOut className="size-5" />} Log out
        </button>
      </PopoverContent>
    </Popover>
  )
}
