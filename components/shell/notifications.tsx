"use client"

import { Bell } from "lucide-react"

import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"

/** A place for notifications; nothing sends any yet. */
export function Notifications() {
  return (
    <Popover>
      <PopoverTrigger aria-label="Notifications" className="flex size-10 shrink-0 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground max-md:hidden">
        <Bell className="size-5" />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-72 p-4">
        <p className="text-sm font-semibold">Notifications</p>
        <p className="mt-1 text-sm text-muted-foreground">You have no notifications.</p>
      </PopoverContent>
    </Popover>
  )
}
