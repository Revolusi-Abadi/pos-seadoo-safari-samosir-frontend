import * as React from "react"

import { Badge } from "@/components/ui/badge"
import { getStatusTone, getToneBadgeClass, type StatusTone } from "@/lib/ui-style"
import { cn } from "@/lib/utils"

export type StatusBadgeProps = React.ComponentProps<typeof Badge> & {
  active?: boolean
  status?: string
  activeLabel?: string
  inactiveLabel?: string
  tone?: StatusTone
}

export function StatusBadge({
  active,
  status,
  activeLabel = "Aktif",
  inactiveLabel = "Nonaktif",
  tone,
  children,
  className,
  ...props
}: StatusBadgeProps) {
  if (typeof active === "boolean") {
    return (
      <Badge
        variant={active ? "active" : "inactive"}
        className={className}
        {...props}
      >
        {children ?? (active ? activeLabel : inactiveLabel)}
      </Badge>
    )
  }

  if (status) {
    const computedTone = tone ?? getStatusTone(status)
    return (
      <Badge
        className={cn("border-none", getToneBadgeClass(computedTone), className)}
        {...props}
      >
        {children ?? status}
      </Badge>
    )
  }

  return (
    <Badge className={className} {...props}>
      {children}
    </Badge>
  )
}
