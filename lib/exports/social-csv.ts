import { dateKey } from "@/lib/gbp-posts-types"

export interface SocialCsvPost {
  postNumber: number
  postDate: Date | string
  postTime: string
  fullCaption: string
  imageName: string
  bannerPrompt: string
}

const BOM = "\uFEFF"
const HEADERS = ["Date/Time", "Post Content", "Image Name", "Prompt"]

function escapeCSV(value: string): string {
  return '"' + value.replace(/"/g, '""') + '"'
}

function formatDateYmd(value: Date | string): string {
  if (typeof value === "string") {
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
    return dateKey(new Date(value))
  }
  return dateKey(value)
}

function postTimestamp(value: Date | string): number {
  if (typeof value === "string") {
    return /^\d{4}-\d{2}-\d{2}$/.test(value) ? Date.parse(`${value}T00:00:00Z`) : Date.parse(value)
  }
  return value.getTime()
}

/**
 * Generate the 4-column Social Calendar v2 CSV:
 * Date/Time | Post Content | Image Name | Prompt
 *
 * - UTF-8 with BOM (\uFEFF) for Arabic support in Excel
 * - All fields double-quoted; internal double quotes escaped as ""
 * - Line breaks inside Post Content preserved
 * - Sorted by postDate ascending, then postNumber ascending
 */
export function generateSocialCSV(posts: SocialCsvPost[]): string {
  const sorted = [...posts].sort(
    (a, b) => postTimestamp(a.postDate) - postTimestamp(b.postDate) || a.postNumber - b.postNumber
  )

  const rows = sorted.map((post) => {
    const dateTime = `${formatDateYmd(post.postDate)} ${post.postTime}`
    return [
      escapeCSV(dateTime),
      escapeCSV(post.fullCaption),
      escapeCSV(post.imageName),
      escapeCSV(post.bannerPrompt),
    ].join(",")
  })

  return BOM + [HEADERS.map(escapeCSV).join(","), ...rows].join("\n")
}

/** Build the standardized download filename: `{clientName}-social-calendar-{startDate}-to-{endDate}.csv`. */
export function socialCsvFilename(clientName: string, startDate: string, endDate: string): string {
  const safeClient = clientName
    .trim()
    .replace(/[^A-Za-z0-9\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/g, "") || "client"
  return `${safeClient}-social-calendar-${startDate}-to-${endDate}.csv`
}
