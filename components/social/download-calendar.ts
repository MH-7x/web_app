/** Asks the server for a calendar's CSV and saves it. The server marks the calendar as exported. */
export async function downloadCalendarCsv(calendarId: string, fallbackName: string) {
  const res = await fetch("/api/social/export", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ calendarId }),
  })
  if (!res.ok) {
    const body = (await res.json().catch(() => null)) as { error?: string } | null
    throw new Error(body?.error ?? `Export failed (${res.status})`)
  }

  const blob = await res.blob()
  const disposition = res.headers.get("content-disposition") ?? ""
  const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(disposition)
  const asciiMatch = /filename="([^"]+)"/i.exec(disposition)
  const filename = utf8Match ? decodeURIComponent(utf8Match[1]) : (asciiMatch?.[1] ?? fallbackName)

  const url = URL.createObjectURL(blob)
  const a = document.createElement("a")
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
