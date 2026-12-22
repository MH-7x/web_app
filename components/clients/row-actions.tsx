"use client"

import { ExternalLink, Eye, MoreHorizontal, Pencil, Trash2 } from "lucide-react"
import Link from "next/link"
import { useState } from "react"

import { DeleteClientDialog } from "@/components/delete-client-dialog"
import { Button } from "@/components/ui/button"
import { Menu, MenuContent, MenuItem, MenuLinkItem, MenuTrigger } from "@/components/ui/menu"

/** The three-dot menu at the end of a client's row. */
export function ClientRowActions({
  client,
  canDelete,
}: {
  client: { id: string; name: string; website: string | null; contentCount: number }
  canDelete: boolean
}) {
  const [deleting, setDeleting] = useState(false)

  return (
    <>
      <Menu>
        <MenuTrigger render={<Button variant="ghost" size="icon" aria-label={`Actions for ${client.name}`} />}>
          <MoreHorizontal />
        </MenuTrigger>
        <MenuContent>
          <MenuLinkItem render={<Link href={`/clients/${client.id}`} />}>
            <Eye /> View
          </MenuLinkItem>
          <MenuLinkItem render={<Link href={`/clients/${client.id}/edit`} />}>
            <Pencil /> Edit
          </MenuLinkItem>
          {client.website && (
            <MenuLinkItem href={client.website} target="_blank" rel="noopener noreferrer">
              <ExternalLink /> Open website
            </MenuLinkItem>
          )}
          {canDelete && (
            <MenuItem onClick={() => setDeleting(true)} className="text-destructive [&_svg]:text-destructive">
              <Trash2 /> Delete
            </MenuItem>
          )}
        </MenuContent>
      </Menu>
      {canDelete && <DeleteClientDialog clientId={client.id} clientName={client.name} contentCount={client.contentCount} open={deleting} onOpenChange={setDeleting} />}
    </>
  )
}
