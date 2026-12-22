import { ExternalLink, FileSignature, FileText, Globe, MapPin, MessageCircle, Pencil, Phone, Search, Trash2 } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { connection } from "next/server"
import { Suspense } from "react"

import { CategoryBadge } from "@/components/category-badge"
import { ClientAvatar } from "@/components/client-avatar"
import { ActivityTimeline } from "@/components/clients/activity-timeline"
import { MessageBuilder } from "@/components/clients/message-builder"
import { OnboardingChecklist } from "@/components/clients/onboarding-checklist"
import { OpenForClient } from "@/components/clients/open-for-client"
import { DeleteClientDialog } from "@/components/delete-client-dialog"
import { EmptyState } from "@/components/empty-state"
import { DisconnectGbpButton } from "@/components/gbp/disconnect-button"
import { HistoryItem } from "@/components/history-item"
import { StatusBadge } from "@/components/proposals/status-badge"
import { ScoreRing } from "@/components/seo/score-ring"
import { ClientDetailSkeleton, TableSkeleton } from "@/components/skeletons"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle, Eyebrow } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { getSession } from "@/lib/auth"
import { getClientCounts, getClientProposals, getClientSeo } from "@/lib/client-overview"
import { displayDomain, formatPhone, normalizeUaeNumber } from "@/lib/client-schema"
import { getClient, getClientContentStats, listClientContent, type ClientDetail } from "@/lib/clients"
import { CONTENT_TYPES, INITIAL_SETUP_OPTIONS } from "@/lib/constants"
import { formatDate, timeAgo } from "@/lib/format"
import { getConnectionSummary } from "@/lib/gbp-api"
import { ensureChecklist } from "@/lib/onboarding-checklist"
import { STATUSES, type ProjectStatus } from "@/lib/proposals-types"
import { cn } from "@/lib/utils"

export const metadata: Metadata = { title: "Client Details" }

const isProjectStatus = (value: string): value is ProjectStatus => STATUSES.some((s) => s.value === value)

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ""

export default function ClientPage(props: PageProps<"/clients/[id]">) {
  return (
    <Suspense fallback={<ClientDetailSkeleton />}>
      <ClientDetailContent params={props.params} searchParams={props.searchParams} />
    </Suspense>
  )
}

async function ClientDetailContent({
  params,
  searchParams,
}: {
  params: PageProps<"/clients/[id]">["params"]
  searchParams: PageProps<"/clients/[id]">["searchParams"]
}) {
  await connection()
  const [{ id }, sp] = await Promise.all([params, searchParams])
  const [client, stats, session] = await Promise.all([getClient(id), getClientContentStats(id), getSession()])
  if (!client) notFound()
  const canDelete = session?.role === "super_admin"

  const tabParam = first(sp.tab)
  // "activity" and "onboarding" used to be tabs of their own; both are part of the overview now
  const tab = (["history", "seo", "proposals", "settings"] as const).find((t) => t === tabParam) ?? "overview"
  const now = new Date()
  const counts = await getClientCounts(client.id)
  const base = `/clients/${client.id}`
  const tabs = [
    { key: "overview", label: "Overview", href: base },
    { key: "history", label: "Content", href: `${base}?tab=history` },
    { key: "seo", label: "SEO", href: `${base}?tab=seo` },
    { key: "proposals", label: "Proposals", href: `${base}?tab=proposals` },
    { key: "settings", label: "Settings", href: `${base}?tab=settings` },
  ]

  return (
    <div className="mx-auto max-w-6xl space-y-4 md:space-y-6">
      <div className="flex flex-wrap items-center gap-4">
        <ClientAvatar id={client.id} name={client.name} color={client.primaryColor} className="size-14 rounded-xl text-lg" />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight md:text-2xl">{client.name}</h1>
            <CategoryBadge category={client.category} />
            {client.checklist.total > 0 && (
              <Badge variant={client.checklist.percent >= 100 ? "success" : "warning"}>
                {client.checklist.percent >= 100 ? "Set up" : `Setup ${client.checklist.percent}%`}
              </Badge>
            )}
          </div>
          <p className="flex flex-wrap gap-x-2 text-sm text-muted-foreground">
            {client.nameAr && <bdi lang="ar">{client.nameAr}</bdi>}
            <span>{client.emirate}</span>
            <span>Added {formatDate(client.createdAt)}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`${base}/edit`} className={buttonVariants()}>
            <Pencil /> Edit
          </Link>
          {client.website && (
            <a href={client.website} target="_blank" rel="noopener noreferrer" className={buttonVariants({ variant: "outline" })}>
              <ExternalLink /> Website
            </a>
          )}
          {canDelete && (
            <DeleteClientDialog
              clientId={client.id}
              clientName={client.name}
              contentCount={stats.total}
              redirectTo="/clients"
              trigger={
                <Button variant="destructive">
                  <Trash2 /> Delete
                </Button>
              }
            />
          )}
        </div>
      </div>

      <dl className="grid grid-cols-3 gap-2 md:gap-4">
        <QuickStat label="Total content" value={counts.content} />
        <QuickStat label="Active calendars" value={counts.activeCalendars} />
        <QuickStat label="Pending reviews" value={counts.pendingReviews} />
      </dl>

      <nav aria-label="Client sections" className="flex gap-1 overflow-x-auto border-b border-border">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={t.href}
            aria-current={tab === t.key ? "page" : undefined}
            className={cn(
              "flex min-h-11 shrink-0 items-center border-b-2 px-4 text-sm font-medium transition-colors",
              tab === t.key ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {t.label}
          </Link>
        ))}
      </nav>

      {tab === "overview" ? (
        <Overview client={client} focusOnboarding={tabParam === "onboarding"} />
      ) : tab === "seo" ? (
        <SeoSection clientId={client.id} now={now} />
      ) : tab === "proposals" ? (
        <ProposalsSection clientId={client.id} />
      ) : tab === "settings" ? (
        <GbpSection clientId={client.id} result={first(sp.gbp)} message={first(sp.message)} />
      ) : (
        <ContentSection client={client} stats={stats} type={first(sp.type)} q={first(sp.q)} now={now} />
      )}
    </div>
  )
}

function QuickStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col-reverse justify-end rounded-xl border border-border bg-card p-3 md:p-4">
      <dt className="text-xs text-muted-foreground md:text-sm">{label}</dt>
      <dd className="text-xl font-bold tabular-nums md:text-2xl">{value.toLocaleString()}</dd>
    </div>
  )
}

/* ---------------------------------------------------------------- overview */

function Overview({ client, focusOnboarding }: { client: ClientDetail; focusOnboarding: boolean }) {
  const whatsappDigits = `971${normalizeUaeNumber(client.whatsapp)}`

  return (
    <div className="grid items-start gap-4 md:gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
      <div className="min-w-0 space-y-4 md:space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Client information</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
              <Info label="Company name">{client.name}</Info>
              <Info label="Arabic name">
                <bdi lang="ar">{client.nameAr}</bdi>
              </Info>
              <Info label="Emirate">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="size-4 text-muted-foreground" /> {client.emirate}
                </span>
              </Info>
              <Info label="Phone">
                <a href={`tel:${client.phone}`} dir="ltr" className="inline-flex items-center gap-1.5 hover:text-primary">
                  <Phone className="size-4 text-muted-foreground" /> {formatPhone(client.phone)}
                </a>
              </Info>
              <Info label="Website">
                {client.website ? (
                  <a href={client.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-primary hover:underline">
                    <Globe className="size-4" /> {displayDomain(client.website)}
                  </a>
                ) : (
                  <span className="text-muted-foreground">Not set</span>
                )}
              </Info>
              <Info label="WhatsApp">
                <a href={`https://wa.me/${whatsappDigits}`} dir="ltr" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 hover:text-primary">
                  <MessageCircle className="size-4 text-muted-foreground" /> {formatPhone(client.whatsapp)}
                </a>
              </Info>
            </dl>

            <Chips label="Other emirates served" items={client.emiratesServed} empty="Home emirate only" />
            <Chips label="Areas served" items={client.areas} empty="None added" />
            <Chips label="Services" items={client.services} tone="primary" empty="None selected" />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Brand</CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
              <Info label="Colors">
                {client.primaryColor || client.secondaryColor ? (
                  <span className="flex flex-wrap gap-3">
                    {[client.primaryColor, client.secondaryColor].map((hex, i) =>
                      hex ? (
                        <span key={i} className="inline-flex items-center gap-2">
                          <span aria-hidden className="size-6 rounded-lg border border-border" style={{ backgroundColor: hex }} />
                          <span className="font-mono text-xs uppercase">{hex}</span>
                        </span>
                      ) : null
                    )}
                  </span>
                ) : (
                  <span className="text-muted-foreground">Not set</span>
                )}
              </Info>
              <Info label="Tone of voice">{client.tones.length ? client.tones.join(", ") : <span className="text-muted-foreground">Not set</span>}</Info>
              <Info label="Truck type">{client.truckType || <span className="text-muted-foreground">Not set</span>}</Info>
              <Info label="Staff uniform">{client.uniform || <span className="text-muted-foreground">Not set</span>}</Info>
            </dl>
            <div className="space-y-1 border-t border-border pt-4">
              <Eyebrow>Internal notes</Eyebrow>
              <p dir="auto" className="text-sm whitespace-pre-wrap">
                {client.notes || <span className="text-muted-foreground">No notes yet</span>}
              </p>
            </div>
          </CardContent>
        </Card>

        <ActivityTimeline clientId={client.id} />
      </div>

      <div className={cn("min-w-0 space-y-4 md:space-y-6", focusOnboarding && "max-lg:order-first")}>
        <Suspense fallback={<TableSkeleton rows={4} />}>
          <OnboardingSection clientId={client.id} />
        </Suspense>
        <Card>
          <CardHeader>
            <CardTitle>WhatsApp message</CardTitle>
          </CardHeader>
          <CardContent>
            <MessageBuilder
              clientName={client.name}
              whatsapp={whatsappDigits}
              website={client.website}
              facebookUrl={client.facebookUrl}
              instagramUrl={client.instagramUrl}
              driveLink={client.driveLink}
              otherLinks={client.otherLinks}
            />
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

function Info({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <dt>
        <Eyebrow>{label}</Eyebrow>
      </dt>
      <dd className="text-sm font-medium">{children}</dd>
    </div>
  )
}

function Chips({ label, items, tone, empty }: { label: string; items: string[]; tone?: "primary"; empty: string }) {
  return (
    <div className="space-y-2 border-t border-border pt-4">
      <Eyebrow>{label}</Eyebrow>
      {items.length ? (
        <ul className="flex flex-wrap gap-2">
          {items.map((item) => (
            <li key={item}>
              <Badge variant={tone === "primary" ? "default" : "muted"}>
                {item}
              </Badge>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">{empty}</p>
      )}
    </div>
  )
}

/* -------------------------------------------------------------- onboarding */

async function OnboardingSection({ clientId }: { clientId: string }) {
  // clients created before the checklist existed get their default list the first time it is opened
  const items = await ensureChecklist(clientId)
  if (!items) notFound()
  return <OnboardingChecklist clientId={clientId} initialItems={items} />
}

/* ---------------------------------------------------------------- settings */

async function GbpSection({ clientId, result, message }: { clientId: string; result: string; message: string }) {
  const gbp = await getConnectionSummary(clientId)

  return (
    <Card>
      <CardHeader>
        <CardTitle>Google Business Profile</CardTitle>
        <Badge variant={gbp.connected ? "success" : "muted"}>{gbp.connected ? "Connected" : "Not connected"}</Badge>
      </CardHeader>
      <CardContent className="space-y-4">
        {result === "connected" && <p role="status" className="rounded-lg bg-success-light px-4 py-3 text-sm text-success-text">Google Business Profile connected.</p>}
        {result === "error" && (
          <p role="alert" className="rounded-lg bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {message || "Couldn't connect Google Business Profile. Please try again."}
          </p>
        )}

        {gbp.connected ? (
          <>
            <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
              <Info label="Location">{gbp.locationName || <span className="text-muted-foreground">Unnamed location</span>}</Info>
              <Info label="Connected on">{formatDate(gbp.connectedAt)}</Info>
            </dl>
                        <div className="flex flex-wrap gap-2">
              <OpenForClient clientId={clientId} href="/gbp-posts" variant="default">
                Open GBP posts
              </OpenForClient>
              <DisconnectGbpButton clientId={clientId} />
            </div>
          </>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              Sign in with the Google account that manages this listing to publish approved posts.
            </p>
            {/* a plain link: the route sets the security cookie and redirects to Google */}
            <a href={`/api/gbp-connect?clientId=${encodeURIComponent(clientId)}&redirect=1`} className={buttonVariants()}>
              <MapPin /> Connect GBP
            </a>
          </>
        )}
      </CardContent>
    </Card>
  )
}

/* ----------------------------------------------------------------- content */

async function ContentSection({
  client,
  stats,
  type,
  q,
  now,
}: {
  client: ClientDetail
  stats: Awaited<ReturnType<typeof getClientContentStats>>
  type: string
  q: string
  now: Date
}) {
  const items = await listClientContent(client.id, { type: type in CONTENT_TYPES ? type : undefined, q })
  const base = `/clients/${client.id}?tab=history`
  const search = q ? `&q=${encodeURIComponent(q)}` : ""
  const queued = INITIAL_SETUP_OPTIONS.filter((o) => client.initialSetup.includes(o.value))

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Content type" className="flex flex-wrap gap-2">
          {[["", "All"], ...Object.entries(CONTENT_TYPES).map(([k, v]) => [k, v.label])].map(([key, label]) => {
            const on = (type || "") === key
            return (
              <Link
                key={key || "all"}
                href={key ? `${base}&type=${key}${search}` : `${base}${search}`}
                aria-current={on ? "true" : undefined}
                className={cn(
                  "flex h-10 items-center gap-2 rounded-lg border px-3 text-sm transition-colors",
                  on ? "border-primary bg-primary-light font-medium text-primary" : "border-border bg-surface hover:border-border-hover"
                )}
              >
                {label}
                <span className="text-xs text-muted-foreground tabular-nums">{key ? (stats.byType[key] ?? 0) : stats.total}</span>
              </Link>
            )
          })}
        </nav>
        <OpenForClient clientId={client.id} href="/content" variant="default">
          Generate content
        </OpenForClient>
      </div>

      <form action={`/clients/${client.id}`} role="search" className="relative max-w-sm">
        <input type="hidden" name="tab" value="history" />
        {type && <input type="hidden" name="type" value={type} />}
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input name="q" defaultValue={q} placeholder="Search content..." aria-label="Search content" className="pl-9" />
      </form>

      {queued.length > 0 && <p className="text-sm text-muted-foreground">Initial setup: {queued.map((o) => o.label).join(", ")}</p>}

      {items.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={stats.total === 0 ? "No content yet" : "No matching content"}
          description={stats.total === 0 ? "Everything you generate for this client is saved here." : "Try another type or search term."}
        />
      ) : (
        <Card className="py-1">
          <CardContent>
            <ul className="divide-y divide-border">
              {items.map((item) => (
                <HistoryItem
                  key={item.id}
                  now={now}
                  row={{
                    id: item.id,
                    type: item.type,
                    subtype: item.subtype,
                    language: item.language,
                    content: item.content,
                    contentAr: item.contentAr,
                    humanized: item.humanized,
                    createdAt: item.createdAt,
                    edited: Boolean(item.metadata && typeof item.metadata === "object" && "edited" in item.metadata),
                  }}
                />
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  )
}

/* --------------------------------------------------------------------- seo */

const CITATION_STATUSES = [
  { key: "listed", label: "Listed" },
  { key: "issues_found", label: "Wrong details" },
  { key: "not_listed", label: "Not listed" },
  { key: "unchecked", label: "Unchecked" },
]

async function SeoSection({ clientId, now }: { clientId: string; now: Date }) {
  const { audit, groups, citations } = await getClientSeo(clientId)
  const tracked = Object.values(citations).reduce((sum, n) => sum + n, 0)

  return (
    <div className="grid items-start gap-4 md:gap-6 lg:grid-cols-3">
      <Card>
        <CardHeader>
          <CardTitle>Latest audit</CardTitle>
          {audit && <span className="text-xs text-subtle">{timeAgo(audit.createdAt, now)}</span>}
        </CardHeader>
        <CardContent className="space-y-4">
          {audit ? (
            <div className="flex items-center gap-4">
              <ScoreRing score={audit.score} label="Overall score" />
              <p className="min-w-0 text-sm break-all text-muted-foreground">{audit.url}</p>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No audit yet</p>
          )}
          <OpenForClient clientId={clientId} href="/seo">
            {audit ? "Open audit" : "Run audit"}
          </OpenForClient>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Keywords</CardTitle>
          <span className="text-xs text-subtle">
            {groups.length} {groups.length === 1 ? "group" : "groups"}
          </span>
        </CardHeader>
        <CardContent className="space-y-4">
          {groups.length ? (
            <ul className="divide-y divide-border">
              {groups.slice(0, 6).map((g) => (
                <li key={g.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span dir="auto" className="min-w-0 truncate">
                    {g.name}
                  </span>
                  <span className="shrink-0 text-muted-foreground tabular-nums">{g.count}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted-foreground">No keyword groups yet</p>
          )}
          <OpenForClient clientId={clientId} href="/keywords">
            Open keywords
          </OpenForClient>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Citations</CardTitle>
          <span className="text-xs text-subtle">{tracked} tracked</span>
        </CardHeader>
        <CardContent className="space-y-4">
          {tracked ? (
            <dl className="divide-y divide-border">
              {CITATION_STATUSES.map((s) => (
                <div key={s.key} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <dt>{s.label}</dt>
                  <dd className="text-muted-foreground tabular-nums">{citations[s.key] ?? 0}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="text-sm text-muted-foreground">No listings checked yet</p>
          )}
          <OpenForClient clientId={clientId} href="/citations">
            Open citations
          </OpenForClient>
        </CardContent>
      </Card>
    </div>
  )
}

/* --------------------------------------------------------------- proposals */

async function ProposalsSection({ clientId }: { clientId: string }) {
  const proposals = await getClientProposals(clientId)

  if (proposals.length === 0) {
    return (
      <EmptyState icon={FileSignature} title="No proposals yet" description="Proposals converted into this client are listed here.">
        <Link href="/proposals/new" className={buttonVariants()}>
          New proposal
        </Link>
      </EmptyState>
    )
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-card">
      <table className="data-table w-full min-w-120 text-sm">
        <thead>
          <tr>
            <th>Title</th>
            <th>Created</th>
            <th>Total</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {proposals.map((p) => (
            <tr key={p.id}>
              <td>
                <Link href={`/proposals/${p.id}`} className="font-semibold hover:text-primary">
                  {p.name}
                </Link>
              </td>
              <td className="whitespace-nowrap text-muted-foreground">{formatDate(p.createdAt)}</td>
              <td className="whitespace-nowrap tabular-nums">AED {p.totalCost.toLocaleString("en-US")}</td>
              <td>
                <StatusBadge status={isProjectStatus(p.status) ? p.status : "draft"} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
