import { cva, type VariantProps } from "class-variance-authority"
import * as React from "react"

import { cn } from "@/lib/utils"

const badgeVariants = cva(
  "inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border border-transparent px-3 py-1 text-xs font-medium whitespace-nowrap [&_svg:not([class*='size-'])]:size-3",
  {
    variants: {
      variant: {
        default: "border-primary/20 bg-primary-light text-foreground",
        muted: "bg-muted text-muted-foreground",
        outline: "border-border text-foreground",
        success: "border-success/20 bg-success-light text-success-text",
        warning: "border-warning/20 bg-warning-light text-warning-text",
        destructive: "border-error/20 bg-error-light text-error-text",
        info: "border-info/20 bg-info-light text-info-text",
      },
    },
    defaultVariants: { variant: "default" },
  }
)

function Badge({ className, variant, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span data-slot="badge" className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
