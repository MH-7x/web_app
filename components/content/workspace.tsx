"use client"

import { Code2, FileText, HelpCircle, LayoutTemplate, Store } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { BlogPanel } from "@/components/content/blog-panel"
import { FaqPanel } from "@/components/content/faq-panel"
import { GbpPanel } from "@/components/content/gbp-panel"
import { LandingPagePanel } from "@/components/content/landing-page-panel"
import { LocalOnlyNotice } from "@/components/local-only-notice"
import { MetaPanel } from "@/components/content/meta-panel"
import { TYPE_TITLES } from "@/components/content/parts"
import { tabClass, tabListClass } from "@/components/tab-styles"
import type { ContentType } from "@/lib/content-types"

export type WorkspaceClient = {
  id: string
  name: string
  slug: string
  emirate: string
  /** the primary emirate first, then the others served */
  emirates: string[]
  areas: string[]
  services: string[]
  phone: string
  whatsapp: string
  primaryColor: string
  hasCompanyProfile: boolean
}

type TabId = ContentType | "landing"

const TITLES: Record<TabId, string> = { ...TYPE_TITLES, landing: "Landing Page" }

const TABS: { id: TabId; icon: typeof Store }[] = [
  { id: "gbp", icon: Store },
  { id: "faq", icon: HelpCircle },
  { id: "blog", icon: FileText },
  { id: "meta", icon: Code2 },
  { id: "landing", icon: LayoutTemplate },
]

/** landingPageDisabled: the live site. Landing pages (and competitor insights) are generated from the app on your computer. */
export function ContentWorkspace({ client, landingPageDisabled }: { client: WorkspaceClient; landingPageDisabled: boolean }) {
  const [tab, setTab] = useState<TabId>("gbp")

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

      <div role="tablist" aria-label="Content type" className={tabListClass}>
        {TABS.map(({ id, icon: Icon }) => (
          <button
            key={id}
            id={`tab-${id}`}
            role="tab"
            type="button"
            aria-selected={tab === id}
            aria-controls={`panel-${id}`}
            tabIndex={tab === id ? 0 : -1}
            onClick={() => setTab(id)}
            onKeyDown={(e) => {
              const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0
              if (!dir) return
              const next = TABS[(TABS.findIndex((t) => t.id === id) + dir + TABS.length) % TABS.length].id
              setTab(next)
              document.getElementById(`tab-${next}`)?.focus()
            }}
            className={tabClass(tab === id)}
          >
            <Icon />
            {TITLES[id]}
          </button>
        ))}
      </div>

      {/* every panel stays mounted so switching tabs never loses generated output */}
      <div id="panel-gbp" role="tabpanel" aria-labelledby="tab-gbp" hidden={tab !== "gbp"}>
        <GbpPanel client={client} />
      </div>
      <div id="panel-faq" role="tabpanel" aria-labelledby="tab-faq" hidden={tab !== "faq"}>
        <FaqPanel client={client} />
      </div>
      <div id="panel-blog" role="tabpanel" aria-labelledby="tab-blog" hidden={tab !== "blog"}>
        <BlogPanel client={client} />
      </div>
      <div id="panel-meta" role="tabpanel" aria-labelledby="tab-meta" hidden={tab !== "meta"}>
        <MetaPanel client={client} />
      </div>
      <div id="panel-landing" role="tabpanel" aria-labelledby="tab-landing" hidden={tab !== "landing"}>
        {landingPageDisabled ? (
          <LocalOnlyNotice title="The landing page generator">
            <p className="text-muted-foreground">Landing pages you save from there are listed in this client&apos;s Content History.</p>
          </LocalOnlyNotice>
        ) : (
          <LandingPagePanel client={client} />
        )}
      </div>
    </div>
  )
}
