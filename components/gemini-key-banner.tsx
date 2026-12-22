import { TriangleAlert } from "lucide-react"
import Link from "next/link"
import { connection } from "next/server"

import { getGeminiApiKey } from "@/lib/app-config"

/** Persistent notice on every Gemini-powered module while no API key is configured. Read per request so a key saved in Settings clears it at once. */
export async function GeminiKeyBanner() {
  await connection()
  if (await getGeminiApiKey()) return null
  return (
    <div role="alert" className="flex items-center gap-3 rounded-xl border border-primary/20 bg-primary-light px-4 py-3 text-sm">
      <TriangleAlert className="size-4 shrink-0 text-primary" aria-hidden="true" />
      <span>
        Set your Gemini API key in{" "}
        <Link href="/settings" className="font-medium underline underline-offset-2">
          Settings
        </Link>{" "}
        to use this feature.
      </span>
    </div>
  )
}
