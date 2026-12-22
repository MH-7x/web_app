"use client"

import { useSyncExternalStore } from "react"
import { Toaster as Sonner, type ToasterProps } from "sonner"

/** The theme is the "dark" class on <html>, so the toasts follow the top bar toggle and Settings. */
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] })
  return () => observer.disconnect()
}
const current = () => (document.documentElement.classList.contains("dark") ? "dark" : "light")

export function Toaster(props: ToasterProps) {
  const theme = useSyncExternalStore(subscribe, current, () => "light" as const)
  return (
    <Sonner
      theme={theme}
      position="top-right"
      closeButton
      duration={4000}
      toastOptions={{ classNames: { toast: "font-sans", success: "border-l-4! border-l-success!", error: "border-l-4! border-l-error!" } }}
      style={
        {
          "--normal-bg": "var(--card)",
          "--normal-text": "var(--card-foreground)",
          "--normal-border": "var(--border)",
          "--success-bg": "var(--card)",
          "--success-text": "var(--card-foreground)",
          "--success-border": "var(--border)",
          "--error-bg": "var(--card)",
          "--error-text": "var(--card-foreground)",
          "--error-border": "var(--border)",
          "--border-radius": "0.75rem",
        } as React.CSSProperties
      }
      {...props}
    />
  )
}
