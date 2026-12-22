"use client"

import { Loader2, Trash2 } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState, useTransition, type ReactElement } from "react"

import {
  AlertDialog,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { deleteClientAction } from "@/lib/actions"

export function DeleteClientDialog({
  clientId,
  clientName,
  contentCount,
  redirectTo,
  trigger,
  open: controlledOpen,
  onOpenChange,
}: {
  clientId: string
  clientName: string
  contentCount: number
  redirectTo?: "/clients"
  /** The button that opens the dialog. Leave it out to control the dialog with `open`. */
  trigger?: ReactElement
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const [ownOpen, setOwnOpen] = useState(false)
  const open = controlledOpen ?? ownOpen
  const setOpen = onOpenChange ?? setOwnOpen
  const [pending, startTransition] = useTransition()
  const router = useRouter()

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      {trigger && <AlertDialogTrigger render={trigger} />}
      <AlertDialogContent>
        <AlertDialogTitle>Delete {clientName}?</AlertDialogTitle>
        <AlertDialogDescription>
          This permanently removes the client
          {contentCount > 0 ? ` and its ${contentCount} generated content ${contentCount === 1 ? "item" : "items"}` : ""}.
          This cannot be undone.
        </AlertDialogDescription>
        <AlertDialogFooter>
          <AlertDialogClose render={<Button variant="outline" disabled={pending} />}>Cancel</AlertDialogClose>
          <Button
            variant="destructive"
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                try {
                  const result = await deleteClientAction(clientId)
                  if (result && !result.ok) {
                    toast.error(result.message)
                    return
                  }
                  toast.success("Client deleted", { description: clientName })
                  setOpen(false)
                  if (redirectTo) router.push(redirectTo)
                } catch {
                  toast.error("Couldn't delete the client. Try again.")
                }
              })
            }
          >
            {pending ? <Loader2 className="animate-spin" /> : <Trash2 />} Delete client
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
