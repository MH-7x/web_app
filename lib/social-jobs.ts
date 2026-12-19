import type { ClientDetail } from "@/lib/clients"
import { logActivity } from "@/lib/client-activity"
import { db } from "@/lib/db"
import { toStoredDate } from "@/lib/gbp-posts-types"
import { generateSocialCalendar, type SocialContext, type SocialSlot } from "@/lib/generators/social-posts"
import { GeminiError } from "@/lib/gemini"
import { syncCalendarStatus } from "@/lib/social"
import type { GeneratedSocialPost, SocialJobSnapshot } from "@/lib/social-types"

/**
 * In-memory jobs for writing a calendar. A few months of posts takes minutes, so it runs in the background: each batch is
 * saved as soon as it is written (posts appear in the calendar as they arrive) and the page polls for progress. Jobs live
 * in this server process and one runs at a time, to stay inside Gemini's rate limits. Same pattern as lib/gbp-jobs.ts.
 */

type Job = SocialJobSnapshot & { finishedAt?: number }
type Store = { jobs: Map<string, Job>; tail: Promise<unknown> }

const g = globalThis as unknown as { __socialJobs?: Store }
const store: Store = (g.__socialJobs ??= { jobs: new Map(), tail: Promise.resolve() })

const KEEP_MS = 60 * 60 * 1000
const snapshot = (j: Job): SocialJobSnapshot => ({ id: j.id, calendarId: j.calendarId, clientId: j.clientId, status: j.status, total: j.total, written: j.written, message: j.message, error: j.error, firstDate: j.firstDate })

export type StartInput = {
  client: ClientDetail
  calendarId: string
  context: SocialContext
  slots: SocialSlot[]
  /** pillar name -> pillar row id */
  pillarIds: Map<string, string>
}

function save(input: StartInput, posts: GeneratedSocialPost[]) {
  return db.$transaction(
    posts.map((p) =>
      db.socialPost.create({
        data: {
          calendarId: input.calendarId,
          clientId: input.client.id,
          pillarId: input.pillarIds.get(p.pillar) ?? null,
          weekNumber: p.weekNumber,
          postDate: toStoredDate(p.postDate),
          postTime: p.postTime,
          platform: "both",
          language: input.context.language,
          caption: p.caption,
          hashtags: p.hashtags,
          headline: p.headline,
          imagePrompt: p.imagePrompt,
          primaryKeyword: p.primaryKeyword,
          locationKeywords: JSON.stringify(p.locationKeywords),
        },
      })
    )
  )
}

async function run(job: Job, input: StartInput) {
  job.status = "running"
  job.message = "Writing the first posts"
  try {
    await generateSocialCalendar({ client: input.client, ...input.context, slots: input.slots }, async (posts, done) => {
      await save(input, posts)
      job.written = done
      job.message = done >= job.total ? "Finishing up" : `Generating post ${done + 1} of ${job.total}…`
    })
    job.status = "completed"
    job.message = `${job.written} posts added as drafts`
  } catch (error) {
    console.error("[social job]", error)
    job.status = "failed"
    job.error = (error instanceof GeminiError ? error.message : "Something went wrong while writing the posts.") + (job.written > 0 ? ` ${job.written} of ${job.total} posts were saved before it stopped.` : "")
    job.message = "Stopped"
  } finally {
    job.finishedAt = Date.now()
  }

  try {
    if (job.written === 0) {
      // nothing to show for it: do not leave an empty calendar behind
      await db.socialCalendar.deleteMany({ where: { id: input.calendarId } })
      return
    }
    await syncCalendarStatus(input.calendarId)
    const months = input.context.months
    await logActivity(input.client.id, {
      type: "social",
      subtype: "generated",
      description: `Generated ${months}-month social media calendar (${job.written} posts)${job.status === "failed" ? `, stopped early of ${job.total} planned` : ""}`,
      linkTo: `/social?calendar=${input.calendarId}`,
      metadata: { calendarId: input.calendarId, posts: job.written, months },
    })
  } catch (error) {
    console.error("[social job] wrap-up failed", error)
  }
}

export function getSocialJob(id: string) {
  const job = store.jobs.get(id)
  return job ? snapshot(job) : null
}

export function getActiveSocialJob(clientId: string) {
  for (const job of store.jobs.values()) if (job.clientId === clientId && (job.status === "queued" || job.status === "running")) return snapshot(job)
  return null
}

/** True while posts are still being written into this calendar. */
export function isCalendarBeingWritten(calendarId: string) {
  for (const job of store.jobs.values()) if (job.calendarId === calendarId && (job.status === "queued" || job.status === "running")) return true
  return false
}

/** Start writing in the background. Returns the job to poll. The calendar row must already exist. */
export function startSocialJob(input: StartInput): SocialJobSnapshot {
  const now = Date.now()
  for (const [id, j] of store.jobs) if (j.finishedAt && now - j.finishedAt > KEEP_MS) store.jobs.delete(id)

  const job: Job = {
    id: crypto.randomUUID(),
    calendarId: input.calendarId,
    clientId: input.client.id,
    status: "queued",
    total: input.slots.length,
    written: 0,
    message: "Waiting for another job to finish",
    error: null,
    firstDate: input.slots[0]?.date ?? null,
  }
  store.jobs.set(job.id, job)
  store.tail = store.tail.then(() => run(job, input)).catch(() => {})
  return snapshot(job)
}
