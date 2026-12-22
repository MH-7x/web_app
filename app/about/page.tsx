import { ArrowRight, MapPin, MessageSquareText, Search, ShieldCheck } from "lucide-react"
import type { Metadata } from "next"
import Link from "next/link"

import { LegalShell, Section } from "@/components/legal/legal-shell"
import { buttonVariants } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { LEGAL_APP_NAME } from "@/lib/legal"
import pkg from "@/package.json"

export const metadata: Metadata = {
  title: { absolute: `About ${LEGAL_APP_NAME}` },
  description: `${LEGAL_APP_NAME} is a private workspace where a UAE marketing team manages the Google Business Profiles, reviews and online content of its moving, furniture and rental clients.`,
}

const FEATURES = [
  { icon: MapPin, title: "Google Business Profile posts", text: "Plan and publish updates to the Business Profile listings the team manages for its clients." },
  { icon: MessageSquareText, title: "Review replies", text: "Read the reviews of those listings and reply to them, with drafts a person checks before anything is posted." },
  { icon: Search, title: "Content and SEO", text: "Prepare website copy, social posts and search-engine audits for each client in English and Arabic." },
]

/** The public home page of the app: what it is, who uses it and how it handles Google data. No sign-in needed. */
export default function AboutPage() {
  return (
    <LegalShell>
      <div className="space-y-10">
        <div className="space-y-4">
          <h1 className="text-2xl font-bold tracking-tight">{LEGAL_APP_NAME}</h1>
          <p className="text-base leading-relaxed text-muted-foreground">
            {LEGAL_APP_NAME} is a private workspace used by a marketing team in the United Arab Emirates. The team looks after the online presence of
            moving, used-furniture and pickup-rental companies, and this is the one place where it keeps each client&apos;s listing, reviews, content and
            reports.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href="/login" className={buttonVariants()}>
              Team sign in <ArrowRight />
            </Link>
            <Link href="/privacy" className={buttonVariants({ variant: "outline" })}>
              Privacy Policy
            </Link>
          </div>
          <p className="text-sm text-muted-foreground">Access is by invitation. Accounts are created by the team&apos;s administrator, and there is no public sign-up.</p>
        </div>

        <Section title="What the dashboard does">
          <ul className="!list-none !space-y-3 !pl-0">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <Card className="flex items-start gap-3 p-4">
                  <Icon className="mt-0.5 size-5 shrink-0 text-primary" />
                  <div>
                    <p className="font-medium text-foreground">{title}</p>
                    <p>{text}</p>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        </Section>

        <Section title="How it uses your Google account">
          <p className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
            <span>
              A team member can connect a client&apos;s Google Business Profile by signing in with the Google account that manages that listing. The dashboard
              then reads the listing&apos;s reviews and can publish posts and replies to it, only when a team member asks it to. It does not read your email,
              contacts, files or any other Google data.
            </span>
          </p>
          <p>
            You can disconnect a listing at any time from the client&apos;s Settings page, or remove the app&apos;s access in your Google Account permissions.
            The <Link href="/privacy">Privacy Policy</Link> explains exactly what is stored, why, and how to have it deleted.
          </p>
        </Section>

        <dl className="grid gap-4 border-t border-border pt-6 text-sm sm:grid-cols-[8rem_1fr]">
          <dt className="text-muted-foreground">Version</dt>
          <dd className="tabular-nums">{pkg.version}</dd>
          <dt className="text-muted-foreground">Built with</dt>
          <dd>Next.js, TypeScript, Tailwind CSS, shadcn/ui, Prisma, PostgreSQL</dd>
        </dl>
      </div>
    </LegalShell>
  )
}
