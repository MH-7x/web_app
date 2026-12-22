"use client"

import Link from "next/link"

import { FacebookPanel } from "@/components/ads/facebook-panel"

export type AdsClient = {
  id: string
  name: string
  slug: string
  emirate: string
  /** where the client is based plus the other emirates it serves */
  emirates: string[]
  website: string | null
}

export function AdsWorkspace({ client }: { client: AdsClient }) {
  return (
    <div className="space-y-4">
      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
        <span>
          Generating for <span className="font-semibold text-foreground">{client.name}</span>, {client.emirate}
        </span>
        <Link href={`/clients/${client.id}`} className="font-medium text-primary hover:underline">
          View profile
        </Link>
      </p>

      <FacebookPanel client={client} />
    </div>
  )
}
