"use client"

import { useCallback, useRef, useState, type ReactNode } from "react"

import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Button } from "@/components/ui/button"

export type ConfirmOptions = {
  title: string
  description?: ReactNode
  /** Label of the action button. Name the action ("Delete post"), never just "OK". */
  confirmLabel: string
  cancelLabel?: string
  /** Styles the action button as destructive. Use it when the action removes or overwrites data. */
  destructive?: boolean
}

/**
 * Promise-based replacement for `window.confirm`, built on the app's AlertDialog.
 *
 * ```tsx
 * const { confirm, confirmDialog } = useConfirm()
 * if (!(await confirm({ title: "Delete post?", confirmLabel: "Delete post", destructive: true }))) return
 * // ...render {confirmDialog} once anywhere in the component's JSX
 * ```
 *
 * Resolves `true` only when the action button is pressed. Cancel and Escape resolve `false`.
 * Calling `confirm` while another dialog from the same hook is open resolves the earlier one as `false`.
 */
export function useConfirm() {
  const [open, setOpen] = useState(false)
  // kept after closing so the text does not vanish while the dialog fades out
  const [options, setOptions] = useState<ConfirmOptions | null>(null)
  const resolver = useRef<((confirmed: boolean) => void) | null>(null)

  const settle = useCallback((confirmed: boolean) => {
    resolver.current?.(confirmed)
    resolver.current = null
    setOpen(false)
  }, [])

  const confirm = useCallback((next: ConfirmOptions) => {
    resolver.current?.(false)
    return new Promise<boolean>((resolve) => {
      resolver.current = resolve
      setOptions(next)
      setOpen(true)
    })
  }, [])

  const confirmDialog = (
    <AlertDialog open={open} onOpenChange={(next) => !next && settle(false)}>
      <AlertDialogContent>
        <AlertDialogTitle>{options?.title}</AlertDialogTitle>
        {options?.description && <AlertDialogDescription>{options.description}</AlertDialogDescription>}
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="outline" />}>{options?.cancelLabel ?? "Cancel"}</AlertDialogClose>
          <Button variant={options?.destructive ? "destructive" : "default"} onClick={() => settle(true)}>
            {options?.confirmLabel}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )

  return { confirm, confirmDialog }
}

const DISCARD_EDITS: ConfirmOptions = {
  title: "Replace your edits?",
  description: "You have unsaved edits that will be replaced by the new version.",
  confirmLabel: "Generate anyway",
  destructive: true,
}

/** Asks before a generator overwrites unsaved edits. Resolves `true` at once when nothing is dirty. Render `confirmDialog` once. */
export function useConfirmDiscard() {
  const { confirm, confirmDialog } = useConfirm()
  const confirmDiscard = useCallback(async (dirty: boolean) => !dirty || (await confirm(DISCARD_EDITS)), [confirm])
  return { confirmDiscard, confirmDialog }
}
