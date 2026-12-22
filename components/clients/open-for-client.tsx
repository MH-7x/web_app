"use client"

import { Loader2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useTransition } from "react"

import { Button } from "@/components/ui/button"
import { setActiveClientAction } from "@/lib/actions"

/** Opens a module with this client already picked: the modules read the active client from a cookie. */
export function OpenForClient({
  clientId,
  href,
  variant = "outline",
  children,
}: {
  clientId: string
  href: string
  variant?: "default" | "outline" | "ghost"
  children: React.ReactNode
}) {
  const [pending, startTransition] = useTransition()
  const router = useRouter()

  return (
    <Button
      variant={variant}
      disabled={pending}
      onClick={() =>
        startTransition(async () => {
          await setActiveClientAction(clientId)
          router.push(href)
        })
      }
    >
      {pending && <Loader2 className="animate-spin" />}
      {children}
    </Button>
  )
}
