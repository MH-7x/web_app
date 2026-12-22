"use client"

import { Loader2, LogOut } from "lucide-react"
import { useState } from "react"

import { goTo } from "@/components/auth/auth-api"
import { cn } from "@/lib/utils"

export function useLogout() {
  const [leaving, setLeaving] = useState(false)

  async function logout() {
    setLeaving(true)
    try {
      await fetch("/api/auth/logout", { method: "POST" })
    } finally {
      // even if the request failed, leave: proxy.ts sends a signed-out visitor to /login anyway
      goTo("/login")
    }
  }

  return { leaving, logout }
}

export function LogoutButton({ className }: { className?: string }) {
  const { leaving, logout } = useLogout()
  return (
    <button
      type="button"
      onClick={logout}
      disabled={leaving}
      aria-label="Log out"
      title="Log out"
      className={cn("flex size-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-60", className)}
    >
      {leaving ? <Loader2 className="size-5 animate-spin" /> : <LogOut className="size-5" />}
    </button>
  )
}
