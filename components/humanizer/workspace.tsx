"use client"

import { useState } from "react"

import { BatchMode } from "@/components/humanizer/batch-mode"
import { PasteMode } from "@/components/humanizer/paste-mode"
import { tabClass, tabListClass } from "@/components/tab-styles"
import type { Strictness } from "@/lib/humanizer-types"

const TABS = [
  { id: "paste", label: "Paste text" },
  { id: "batch", label: "Saved content" },
] as const

export function HumanizerWorkspace({ client }: { client: { id: string; name: string } | null }) {
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("paste")
  const [strictness, setStrictness] = useState<Strictness>("medium")

  return (
    <div className="space-y-4">
      <div role="tablist" aria-label="Humanizer mode" className={tabListClass}>
        {TABS.map((t) => (
          <button key={t.id} id={`hz-tab-${t.id}`} role="tab" type="button" aria-selected={tab === t.id} aria-controls={`hz-panel-${t.id}`} onClick={() => setTab(t.id)} className={tabClass(tab === t.id)}>
            {t.label}
          </button>
        ))}
      </div>

      {/* both stay mounted so switching modes keeps the pasted text and the batch results */}
      <div id="hz-panel-paste" role="tabpanel" aria-labelledby="hz-tab-paste" hidden={tab !== "paste"}>
        <PasteMode clientId={client?.id ?? null} strictness={strictness} onStrictness={setStrictness} />
      </div>
      <div id="hz-panel-batch" role="tabpanel" aria-labelledby="hz-tab-batch" hidden={tab !== "batch"}>
        <BatchMode client={client} strictness={strictness} onStrictness={setStrictness} />
      </div>
    </div>
  )
}
