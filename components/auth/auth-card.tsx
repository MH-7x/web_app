import { TriangleAlert, Truck } from "lucide-react"
import Link from "next/link"
import type { ReactNode } from "react"

import { Card } from "@/components/ui/card"

/** The branded frame for the login and setup pages: no sidebar, just a centred card. */
export function AuthCard({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <span className="flex size-12 items-center justify-center rounded-xl bg-primary text-primary-foreground">
            <Truck aria-hidden className="size-6" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Movers Marketing Hub</h1>
            <p className="mt-1 text-sm text-muted-foreground">{subtitle ?? title}</p>
          </div>
        </div>
        <Card className="p-4 md:p-6">
          <h2 className="mb-5 text-base font-semibold">{title}</h2>
          {children}
        </Card>
        <nav aria-label="Legal" className="flex justify-center gap-4 text-xs text-muted-foreground">
          <Link href="/about" className="hover:text-foreground hover:underline">
            About
          </Link>
          <Link href="/privacy" className="hover:text-foreground hover:underline">
            Privacy Policy
          </Link>
        </nav>
      </div>
    </div>
  )
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <p role="alert" className="flex items-start gap-2 text-sm text-destructive">
      <TriangleAlert className="mt-0.5 size-4 shrink-0" />
      <span>{message}</span>
    </p>
  )
}

export function PageLoading() {
  return (
    <div className="flex min-h-dvh items-center justify-center px-4" role="status" aria-label="Loading">
      <div aria-hidden className="w-full max-w-md animate-pulse space-y-4 rounded-xl border border-border bg-card p-6">
        <div className="h-4 w-1/3 rounded-lg bg-muted" />
        <div className="h-10 rounded-lg bg-muted" />
        <div className="h-10 rounded-lg bg-muted" />
        <div className="h-10 rounded-lg bg-muted" />
      </div>
    </div>
  )
}
