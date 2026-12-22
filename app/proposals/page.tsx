import { GeminiKeyBanner } from "@/components/gemini-key-banner"
import { FileText, Plus } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { connection } from "next/server"
import { Suspense } from "react"

import { EmptyState } from "@/components/empty-state"
import { PageHeader } from "@/components/page-header"
import { RowActions } from "@/components/proposals/row-actions"
import { StatusBadge } from "@/components/proposals/status-badge"
import { ProposalsSkeleton } from "@/components/skeletons"
import { chipClass } from "@/components/tab-styles"
import { buttonVariants } from "@/components/ui/button"
import { formatDate } from "@/lib/format"
import { isStatus, listProjects } from "@/lib/proposals"
import { STATUSES, formatAed } from "@/lib/proposals-types"

export const metadata: Metadata = { title: "Proposals" }

export default function ProposalsPage(props: PageProps<"/proposals">) {
  return (
    <div className="mx-auto max-w-6xl space-y-4 md:space-y-6">
      <PageHeader title="Proposals" description="Create and track client proposals">
        <Link href="/proposals/new" className={buttonVariants()}>
          <Plus /> New proposal
        </Link>
      </PageHeader>
      <Suspense fallback={null}>
        <GeminiKeyBanner />
      </Suspense>
      <Suspense fallback={<ProposalsSkeleton />}>
        <List searchParams={props.searchParams} />
      </Suspense>
    </div>
  )
}

async function List({ searchParams }: { searchParams: PageProps<"/proposals">["searchParams"] }) {
  await connection()
  const sp = await searchParams
  const asked = Array.isArray(sp.status) ? sp.status[0] : sp.status
  const status = isStatus(asked) ? asked : undefined
  const [projects, all] = await Promise.all([listProjects(status), status ? listProjects() : null])
  const total = (all ?? projects).length

  return (
    <div className="space-y-4">
      <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
        {[{ value: "", label: "All" }, ...STATUSES].map((s) => (
          <Link key={s.value || "all"} href={s.value ? `/proposals?status=${s.value}` : "/proposals"} aria-current={(status ?? "") === s.value ? "true" : undefined} className={chipClass((status ?? "") === s.value)}>
            {s.label}
          </Link>
        ))}
      </div>

      {projects.length === 0 ? (
        <EmptyState icon={FileText} title={total === 0 ? "No proposals yet" : "No proposals with this status"} description={total === 0 ? "Create one from a client enquiry." : "Try another status."}>
          {total === 0 && (
            <Link href="/proposals/new" className={buttonVariants()}>
              New proposal
            </Link>
          )}
        </EmptyState>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-border bg-card">
          <table className="data-table min-w-180">
            <thead>
              <tr>
                <th>Title</th>
                <th>Client</th>
                <th>Created</th>
                <th>Status</th>
                <th className="text-right">Total</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p) => (
                <tr key={p.id}>
                  <td className="font-medium">
                    <Link href={`/proposals/${p.id}`} className="hover:text-primary">
                      {p.name}
                    </Link>
                    {!p.hasProposal && <span className="ml-2 text-xs font-normal text-muted-foreground">Not generated</span>}
                  </td>
                  <td>{p.clientName}</td>
                  <td className="whitespace-nowrap text-muted-foreground">{formatDate(new Date(p.createdAt))}</td>
                  <td>
                    <StatusBadge status={p.status} />
                  </td>
                  <td className="text-right whitespace-nowrap tabular-nums">{formatAed(p.totalCost)}</td>
                  <td>
                    <RowActions id={p.id} name={p.name} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
