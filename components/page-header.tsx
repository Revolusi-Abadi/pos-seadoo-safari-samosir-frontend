import type { ReactNode } from "react"

import { cn } from "@/lib/utils"
import { sectionHeroClass } from "@/lib/ui-style"

type PageHeaderProps = {
  children: ReactNode
  actions?: ReactNode
  className?: string
}

export function PageHeader({ children, actions, className }: PageHeaderProps) {
  return (
    <header className={cn(sectionHeroClass, className)}>
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div className="min-w-0 flex-1">{children}</div>
        {actions ? (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {actions}
          </div>
        ) : null}
      </div>
    </header>
  )
}
