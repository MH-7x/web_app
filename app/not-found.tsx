import { SearchX } from "lucide-react"
import Link from "next/link"

import { EmptyState } from "@/components/empty-state"
import { buttonVariants } from "@/components/ui/button"

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl py-10">
      <EmptyState icon={SearchX} title="Page not found" description="It doesn't exist or was deleted.">
        <Link href="/" className={buttonVariants()}>
          Go Home
        </Link>
        <Link href="/clients" className={buttonVariants({ variant: "outline" })}>
          Clients
        </Link>
      </EmptyState>
    </div>
  )
}
