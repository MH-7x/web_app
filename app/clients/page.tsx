import { Plus, SearchX, Users } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { connection } from "next/server"
import { Suspense } from "react"

import { CategoryBadge } from "@/components/category-badge"
import { ClientAvatar } from "@/components/client-avatar"
import { ClientRowActions } from "@/components/clients/row-actions"
import { SetupIndicator } from "@/components/clients/setup-indicator"
import { ClientsFilters } from "@/components/clients-filters"
import { EmptyState } from "@/components/empty-state"
import { PageHeader } from "@/components/page-header"
import { Pagination } from "@/components/pagination"
import { ClientsSkeleton } from "@/components/skeletons"
import { buttonVariants } from "@/components/ui/button"
import { getSession } from "@/lib/auth"
import { getEmirateCounts, listClients, type ClientSort } from "@/lib/clients"
import { PAGE_SIZE } from "@/lib/constants"
import { timeAgo } from "@/lib/format"

export const metadata: Metadata = { title: "Clients" }

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ""

export default function ClientsPage(props: PageProps<"/clients">) {
  return (
    <div className="mx-auto max-w-6xl space-y-4 md:space-y-6">
      <PageHeader title="Clients" description="Manage your client accounts">
        <Link href="/clients/new" className={buttonVariants()}>
          <Plus /> Add client
        </Link>
      </PageHeader>
      <Suspense fallback={<ClientsSkeleton />}>
        <ClientsContent searchParams={props.searchParams} />
      </Suspense>
    </div>
  )
}

async function ClientsContent({ searchParams }: { searchParams: PageProps<"/clients">["searchParams"] }) {
  await connection()
  const sp = await searchParams
  const q = first(sp.q)
  const emirate = first(sp.emirate)
  const category = first(sp.category)
  const sortParam = first(sp.sort)
  const sort: ClientSort = sortParam === "name" || sortParam === "category" ? sortParam : "recent"
  const requested = Math.max(1, Number.parseInt(first(sp.page), 10) || 1)

  const canDelete = (await getSession())?.role === "super_admin"
  const emirateCounts = await getEmirateCounts()
  const { items, total } = await listClients({ q, emirate, category }, requested, sort)
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const page = Math.min(requested, pages)
  const now = new Date()

  const pageHref = (p: number) => {
    const next = new URLSearchParams()
    if (q) next.set("q", q)
    if (emirate) next.set("emirate", emirate)
    if (category) next.set("category", category)
    if (sort !== "recent") next.set("sort", sort)
    if (p > 1) next.set("page", String(p))
    return next.size ? `/clients?${next}` : "/clients"
  }

  const filtering = Boolean(q || emirate || category)

  return (
    <>
      <Suspense>
        <ClientsFilters emirateCounts={emirateCounts} />
      </Suspense>

      {items.length === 0 ? (
        filtering ? (
          <EmptyState icon={SearchX} title="No matching clients" description="Try another search or clear the filters.">
            <Link href="/clients" className={buttonVariants()}>
              Clear filters
            </Link>
          </EmptyState>
        ) : (
          <EmptyState icon={Users} title="No clients yet" description="Add your first client to start creating content.">
            <Link href="/clients/new" className={buttonVariants()}>
              <Plus /> Add client
            </Link>
          </EmptyState>
        )
      ) : (
        <>
          <div className="overflow-x-auto rounded-xl border border-border bg-card">
            <table className="data-table w-full min-w-160 text-sm">
              <thead>
                <tr>
                  <th>Company name</th>
                  <th>Category</th>
                  <th>Setup</th>
                  <th>Last activity</th>
                  <th>
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {items.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link href={`/clients/${c.id}`} className="group flex items-center gap-3">
                        <ClientAvatar id={c.id} name={c.name} />
                        <span className="min-w-0">
                          <span className="block max-w-36 truncate font-semibold group-hover:text-primary md:max-w-72">{c.name}</span>
                          <span className="flex max-w-36 gap-1.5 text-xs text-muted-foreground md:max-w-72">
                            {c.nameAr && (
                              <bdi lang="ar" className="truncate">
                                {c.nameAr}
                              </bdi>
                            )}
                            {c.nameAr && <span aria-hidden>·</span>}
                            <span className="shrink-0">{c.emirate}</span>
                          </span>
                        </span>
                      </Link>
                    </td>
                    <td className="whitespace-nowrap">
                      <CategoryBadge category={c.category} />
                    </td>
                    <td className="whitespace-nowrap">
                      <SetupIndicator clientId={c.id} progress={c.checklist} />
                    </td>
                    <td className="whitespace-nowrap text-muted-foreground">{timeAgo(c.lastActivity, now)}</td>
                    <td>
                      <div className="flex justify-end">
                        <ClientRowActions client={{ id: c.id, name: c.name, website: c.website, contentCount: c.contentCount }} canDelete={canDelete} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              Showing {items.length} of {total} {total === 1 ? "client" : "clients"}
            </p>
            <Pagination page={page} pages={pages} href={pageHref} />
          </div>
        </>
      )}
    </>
  )
}
