"use client"

import { useEffect } from "react"

/**
 * Last-resort boundary for errors thrown by the root layout itself (app/error.tsx cannot catch those because it renders
 * inside the layout). It replaces the whole document, so it cannot use the app's components or the Tailwind theme and
 * carries its own minimal styles.
 */
export default function GlobalError({ error, retry }: { error: Error & { digest?: string }; retry: () => void }) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <html lang="en" style={{ colorScheme: "light dark" }}>
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", display: "grid", minHeight: "100vh", placeItems: "center", padding: "1.5rem" }}>
        <main style={{ maxWidth: "28rem", textAlign: "center" }}>
          <h1 style={{ fontSize: "1.25rem", fontWeight: 600, margin: "0 0 0.5rem" }}>The dashboard could not load</h1>
          <p style={{ margin: "0 0 1.25rem", opacity: 0.7, lineHeight: 1.5 }}>
            Try again. If it keeps happening, check the server log.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            style={{ minHeight: "40px", padding: "0 1rem", borderRadius: "0.5rem", border: "none", background: "#ff6b35", color: "#fff", font: "inherit", cursor: "pointer" }}
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  )
}
