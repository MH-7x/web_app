import { Plus, Users } from "lucide-react"
import Link from "next/link"

import { ClientSelector } from "@/components/client-selector"
import { EmptyState } from "@/components/empty-state"
import { buttonVariants } from "@/components/ui/button"
import { getClientOptions } from "@/lib/clients"

/** Shown by the modules that work on one client at a time, until one is picked. */
export async function SelectClient({ description }: { description: string }) {
  const clients = await getClientOptions()

  if (clients.length === 0) {
    return (
      <EmptyState icon={Users} title="No clients yet" description="Add your first client to use this module.">
        <Link href="/clients/new" className={buttonVariants()}>
          <Plus /> Add client
        </Link>
      </EmptyState>
    )
  }

  return (
    <EmptyState icon={Users} title="Select a client" description={description}>
      <ClientSelector clients={clients} activeId={null} />
    </EmptyState>
  )
}
