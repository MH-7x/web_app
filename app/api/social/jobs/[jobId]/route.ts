import { NextResponse } from "next/server"

import { requireSession } from "@/lib/social-api"
import { getSocialJob } from "@/lib/social-jobs"

/** Poll a calendar-writing job: {status, written, total}. 404 means the server restarted since it began (jobs are in memory). */
export async function GET(_request: Request, { params }: { params: Promise<{ jobId: string }> }) {
  const denied = await requireSession()
  if (denied) return denied
  const { jobId } = await params
  const job = getSocialJob(jobId)
  if (!job) return NextResponse.json({ error: "This job is no longer running (the server may have restarted). Posts already written are in the calendar." }, { status: 404 })
  return NextResponse.json({ job, status: job.status, postsGenerated: job.written, totalPosts: job.total })
}
