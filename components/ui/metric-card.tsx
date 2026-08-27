"use client"

import * as React from "react"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"

export type MetricCardTone =
  | "emerald"
  | "amber"
  | "sky"
  | "orange"
  | "rose"
  | "purple"
  | "indigo"
  | "blue"
  | "neutral"
  | "default"

const toneBorderMap: Record<MetricCardTone, string> = {
  emerald: "border-l-4 border-l-emerald-500",
  amber: "border-l-4 border-l-amber-500",
  sky: "border-l-4 border-l-sky-500",
  orange: "border-l-4 border-l-orange-500",
  rose: "border-l-4 border-l-rose-500",
  purple: "border-l-4 border-l-purple-500",
  indigo: "border-l-4 border-l-indigo-500",
  blue: "border-l-4 border-l-blue-500",
  neutral: "border-l-4 border-l-muted-foreground",
  default: "border-l-4 border-l-primary",
}

const toneIconColorMap: Record<MetricCardTone, string> = {
  emerald: "text-emerald-500 dark:text-emerald-400",
  amber: "text-amber-500 dark:text-amber-400",
  sky: "text-sky-500 dark:text-sky-400",
  orange: "text-orange-500 dark:text-orange-400",
  rose: "text-rose-500 dark:text-rose-400",
  purple: "text-purple-500 dark:text-purple-400",
  indigo: "text-indigo-500 dark:text-indigo-400",
  blue: "text-blue-500 dark:text-blue-400",
  neutral: "text-muted-foreground",
  default: "text-primary",
}

const toneIconBgMap: Record<MetricCardTone, string> = {
  emerald: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  sky: "bg-sky-500/10 text-sky-600 dark:text-sky-400",
  orange: "bg-orange-500/10 text-orange-600 dark:text-orange-400",
  rose: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
  purple: "bg-purple-500/10 text-purple-600 dark:text-purple-400",
  indigo: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
  blue: "bg-blue-500/10 text-blue-600 dark:text-blue-400",
  neutral: "bg-muted text-muted-foreground",
  default: "bg-primary/10 text-primary",
}

export type MetricCardProps = {
  title: string
  value: React.ReactNode
  description?: React.ReactNode
  icon?: React.ReactNode
  tone?: MetricCardTone
  variant?: "accent-left" | "icon-box"
  isLoading?: boolean
  className?: string
}

export function MetricCard({
  title,
  value,
  description,
  icon,
  tone = "default",
  variant = "accent-left",
  isLoading = false,
  className,
}: MetricCardProps) {
  if (variant === "icon-box") {
    return (
      <div
        className={cn(
          "rounded-xl border border-border bg-card p-5 shadow-xs transition-all hover:border-border/80",
          className
        )}
      >
        <div className="flex items-center justify-between">
          <div className="space-y-1 flex-1">
            <p className="text-xs font-medium text-muted-foreground">{title}</p>
            {isLoading ? (
              <div className="py-1 space-y-1">
                <Skeleton className="h-7 w-20 rounded" />
                <Skeleton className="h-3 w-28 rounded" />
              </div>
            ) : (
              <>
                <h3 className="text-2xl font-bold font-heading text-foreground">
                  {value}
                </h3>
                {description ? (
                  <p className="text-[11px] text-muted-foreground">{description}</p>
                ) : null}
              </>
            )}
          </div>
          {icon ? (
            <div
              className={cn(
                "flex size-11 shrink-0 items-center justify-center rounded-xl",
                toneIconBgMap[tone]
              )}
            >
              {icon}
            </div>
          ) : null}
        </div>
      </div>
    )
  }

  // Default "accent-left" variant
  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-card p-4 shadow-xs transition-all hover:border-border/80",
        toneBorderMap[tone],
        className
      )}
    >
      <div className="flex items-center justify-between pb-2">
        <p className="text-sm font-medium text-muted-foreground">{title}</p>
        {icon ? (
          <div className={cn("size-5 shrink-0 flex items-center justify-center", toneIconColorMap[tone])}>
            {icon}
          </div>
        ) : null}
      </div>
      <div>
        {isLoading ? (
          <div className="space-y-1.5 py-0.5">
            <Skeleton className="h-7 w-20 rounded" />
            <Skeleton className="h-3 w-28 rounded" />
          </div>
        ) : (
          <>
            <h3 className="text-2xl font-bold font-heading text-foreground">
              {value}
            </h3>
            {description ? (
              <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
            ) : null}
          </>
        )}
      </div>
    </div>
  )
}

export type MetricCardGridProps = {
  children: React.ReactNode
  cols?: 2 | 3 | 4 | 5 | 6
  className?: string
}

export function MetricCardGrid({
  children,
  cols = 3,
  className,
}: MetricCardGridProps) {
  const colClass = {
    2: "grid-cols-1 sm:grid-cols-2",
    3: "grid-cols-1 sm:grid-cols-3",
    4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
    5: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5",
    6: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6",
  }[cols]

  return <div className={cn("grid gap-4", colClass, className)}>{children}</div>
}
