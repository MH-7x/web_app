import type { Metadata } from "next"
import Link from "next/link"

import { LegalShell, Section } from "@/components/legal/legal-shell"
import { LEGAL_APP_NAME, PRIVACY_LAST_UPDATED, getLegalContact } from "@/lib/legal"

export const metadata: Metadata = {
  title: { absolute: `Privacy Policy · ${LEGAL_APP_NAME}` },
  description: `How ${LEGAL_APP_NAME} collects, uses, stores and deletes information, including data received from Google APIs.`,
}

const GOOGLE_PERMISSIONS = "https://myaccount.google.com/permissions"
const GOOGLE_API_POLICY = "https://developers.google.com/terms/api-services-user-data-policy"

/**
 * The public privacy policy. Every statement here must stay true of the code: if the app starts storing something new or
 * sending data somewhere new, change this page in the same commit and bump PRIVACY_LAST_UPDATED in lib/legal.ts.
 */
export default function PrivacyPage() {
  const { operator, email } = getLegalContact()
  const who = operator ?? "the team that operates this dashboard"

  return (
    <LegalShell>
      <div className="space-y-9">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold tracking-tight">Privacy Policy</h1>
          <p className="text-sm text-muted-foreground">Last updated {PRIVACY_LAST_UPDATED}</p>
          <p className="text-sm leading-relaxed text-muted-foreground">
            This policy explains what information {LEGAL_APP_NAME} (&quot;the dashboard&quot;) collects, how it is used and how you can have it removed. The
            dashboard is run by {operator ? <strong className="font-medium text-foreground">{operator}</strong> : who} for its own marketing work. It is a
            private tool for invited team members, not a service offered to the public.
          </p>
        </div>

        <Section title="1. Information we collect">
          <p>
            <strong>Team accounts.</strong> For each team member: name, email address, a password (stored only as a one-way hash, never in readable form),
            an optional security question with its answer (also hashed), and a sign-in log with the time, IP address and browser of each sign-in, sign-out,
            failed attempt and password reset.
          </p>
          <p>
            <strong>Client business information.</strong> The team enters details about the companies it works for: business names in English and Arabic,
            phone and WhatsApp numbers, addresses and areas served, services, website and social links, notes and generated marketing content. This is
            business information, not personal information about the team&apos;s own users.
          </p>
          <p>
            <strong>Data received from Google.</strong> When a team member connects a client&apos;s Google Business Profile, Google gives the dashboard:
          </p>
          <ul>
            <li>an access token and a refresh token, which let the dashboard act on that listing until it is disconnected;</li>
            <li>the name of the Business Profile account and of the listing (location) that was connected;</li>
            <li>the listing&apos;s reviews: the reviewer&apos;s display name, star rating, review text, date and any reply already published.</li>
          </ul>
          <p>
            The only Google permission requested is <strong>Manage your Business Profile</strong> (<code>business.manage</code>). The dashboard does not
            request or read your email, contacts, calendar, Drive files, location history or any other Google data.
          </p>
          <p>
            <strong>Public business information.</strong> Public details of a business (name, address, rating, review count) can be looked up through
            Google Maps Platform to help link a client to its listing.
          </p>
        </Section>

        <Section title="2. How we use it">
          <ul>
            <li>To sign team members in and keep the dashboard secure, including limiting repeated failed sign-ins.</li>
            <li>To show a client&apos;s listing reviews so the team can reply, and to publish posts and replies to a connected listing when a team member asks.</li>
            <li>To prepare and store marketing content, reports and proposals for the team&apos;s clients.</li>
          </ul>
          <p>We do not sell personal information, use it for advertising, or build profiles of people from it.</p>
        </Section>

        <Section title="3. Google user data and Limited Use">
          <p>
            The use and transfer to any other app of information received from Google APIs will adhere to the{" "}
            <a href={GOOGLE_API_POLICY} target="_blank" rel="noopener noreferrer">
              Google API Services User Data Policy
            </a>
            , including the Limited Use requirements.
          </p>
          <ul>
            <li>Data from your Google account is used only to provide the review and posting features described above.</li>
            <li>It is not transferred to others except as needed to provide those features, to comply with law, or as part of a security investigation.</li>
            <li>It is not used for advertising, and it is not sold.</li>
            <li>Nobody reads it by hand except team members who are authorised to manage that client.</li>
          </ul>
        </Section>

        <Section title="4. AI-assisted drafting">
          <p>
            To draft review replies, posts and other copy, the dashboard sends the relevant text (for example a review&apos;s text and star rating, plus the
            client&apos;s business description) to Google&apos;s Gemini API and shows the result to a team member. A person reviews a draft before it is used.
            The dashboard does not use Google user data to train its own models.
          </p>
        </Section>

        <Section title="5. Who else handles the data">
          <p>The dashboard relies on a few service providers, each of which processes data only to run the service:</p>
          <ul>
            <li>
              <strong>Vercel</strong>: hosts the application.
            </li>
            <li>
              <strong>Supabase</strong>: hosts the database that stores the information described above.
            </li>
            <li>
              <strong>Google</strong>: Business Profile, Maps Platform and Gemini APIs, as described in sections 3 and 4.
            </li>
          </ul>
          <p>We do not share information with anyone else unless the law requires it.</p>
        </Section>

        <Section title="6. Security">
          <p>
            The dashboard is served over HTTPS. Passwords are stored as hashes, sign-in sessions use secure, HTTP-only cookies, and every page and
            endpoint that holds client data requires a signed-in, active team member. Google tokens are stored in the application&apos;s database and are
            only used by the server; they are never sent to a web browser. No system is perfectly secure, and we cannot promise absolute security.
          </p>
        </Section>

        <Section title="7. Retention and deletion">
          <ul>
            <li>
              <strong>Disconnect a listing:</strong> use <em>Disconnect</em> on the client&apos;s Settings page. The dashboard revokes its access at Google and
              deletes the stored tokens.
            </li>
            <li>
              <strong>Delete a client:</strong> removing a client from the dashboard also deletes its stored reviews, generated content and Google connection.
            </li>
            <li>
              <strong>Revoke access yourself:</strong> remove the app at any time in your{" "}
              <a href={GOOGLE_PERMISSIONS} target="_blank" rel="noopener noreferrer">
                Google Account permissions
              </a>
              . The stored tokens then stop working.
            </li>
            <li>
              <strong>Team accounts:</strong> an administrator can deactivate a team member, who can then no longer sign in. The account record and its sign-in
              log entries are kept for security purposes until deletion is requested using the contact details below.
            </li>
          </ul>
          <p>To ask for any information to be deleted, contact us using the details below.</p>
        </Section>

        <Section title="8. Children">
          <p>The dashboard is a business tool and is not directed at children. We do not knowingly collect information from anyone under 18.</p>
        </Section>

        <Section title="9. Changes to this policy">
          <p>If the dashboard starts handling information differently, this page is updated and the date at the top changes.</p>
        </Section>

        <Section title="10. Contact">
          <p>
            Questions about this policy, or requests to access or delete information, can be sent to{" "}
            {email ? <a href={`mailto:${email}`}>{email}</a> : "the administrator who invited you to the dashboard"}.
          </p>
          <p>
            <Link href="/about">About the dashboard</Link>
          </p>
        </Section>
      </div>
    </LegalShell>
  )
}
