"use client"

import * as React from "react"
import {
  ArrowCounterClockwise,
  CalendarBlank,
  CaretDown,
  CaretUp,
  CaretUpDown,
  Funnel,
  MagnifyingGlass,
  Plus,
  SquaresFour,
  Table as TableIcon,
  X,
} from "@phosphor-icons/react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DatePicker } from "@/components/ui/date-picker"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { sectionCardClass } from "@/lib/ui-style"
import { cn } from "@/lib/utils"

export type ColumnDef<T> = {
  key: string
  header: React.ReactNode
  accessorKey?: keyof T
  cell?: (item: T, index: number) => React.ReactNode
  sortable?: boolean
  align?: "left" | "center" | "right"
  className?: string
  headClassName?: string
}

export type DataTableFilterOption = {
  label: string
  value: string
  badgeCount?: number
  icon?: React.ReactNode
}

export type DataTableFilterConfig = {
  key: string
  label?: string
  icon?: React.ReactNode
  value: string
  onChange: (value: string) => void
  options: DataTableFilterOption[]
  width?: string
  className?: string
  ariaLabel?: string
}

export type DataTableProps<T> = {
  title?: string
  description?: React.ReactNode | null
  lastUpdated?: string | Date
  icon?: React.ReactNode | null
  columns: ColumnDef<T>[]
  data: T[]
  isLoading?: boolean
  searchPlaceholder?: string
  searchableKey?: keyof T | ((item: T) => string)
  filters?: DataTableFilterConfig[]
  filterSlot?: React.ReactNode
  onResetFilters?: () => void
  actionSlot?: React.ReactNode
  badgeCount?: React.ReactNode
  emptyTitle?: string
  emptyDescription?: string
  className?: string
  onRowClick?: (item: T) => void
  pageSize?: number

  // Multi-View Support (Table vs Grid Cards)
  allowViewSwitch?: boolean
  defaultViewMode?: "table" | "grid"
  viewMode?: "table" | "grid"
  onViewModeChange?: (mode: "table" | "grid") => void
  renderCard?: (item: T, index: number) => React.ReactNode
  gridClassName?: string

  // Built-in Date Range Filter
  showDateFilter?: boolean
  dateFilterLabel?: string
  startDateLabel?: string
  endDateLabel?: string
  dateKey?: keyof T | ((item: T) => string | Date | undefined | null)
  startDate?: string
  endDate?: string
  onDateRangeChange?: (startDate: string, endDate: string) => void
  searchLabel?: string
  getRowKey?: (item: T, index: number) => string | number
  rowClassName?: (item: T, index: number) => string | undefined
}

/**
 * Komponen Dropdown Filter Terstandarisasi untuk DataTable & Toolbar dengan Desain Notched Top-Border Label
 */
export function DataTableSelectFilter({
  label,
  icon,
  value,
  onChange,
  options,
  width = "w-44",
  className,
  ariaLabel,
}: {
  label?: string
  icon?: React.ReactNode
  value: string
  onChange: (val: string) => void
  options: DataTableFilterOption[]
  width?: string
  className?: string
  ariaLabel?: string
}) {
  return (
    <div className={cn("relative inline-flex flex-col pt-1.5", width, className)}>
      {label ? (
        <span className="absolute top-0 left-2.5 z-10 px-1 text-[10px] font-medium tracking-tight text-muted-foreground bg-card pointer-events-none select-none rounded-xs">
          {label}
        </span>
      ) : null}
      <Select
        value={value}
        onValueChange={(val) => {
          if (val !== undefined && val !== null) {
            onChange(String(val))
          }
        }}
      >
        <SelectTrigger
          className="h-9.5 text-xs font-medium bg-card border-border/80 rounded-lg shadow-2xs hover:bg-muted/30 focus:border-primary focus:ring-1 focus:ring-primary/40 transition-colors gap-1.5 w-full"
          aria-label={ariaLabel || label || "Filter data"}
        >
          <div className="flex items-center gap-1.5 truncate">
            {icon ? <span className="shrink-0 text-muted-foreground">{icon}</span> : null}
            <SelectValue placeholder={label || "Pilih filter"} />
          </div>
        </SelectTrigger>
        <SelectContent className="text-xs min-w-[200px]">
          {options.map((opt) => (
            <SelectItem key={opt.value} value={opt.value} className="text-xs py-1.5 cursor-pointer">
              <span className="truncate text-left">{opt.label}</span>
              {opt.badgeCount !== undefined ? (
                <span className="inline-flex items-center justify-center min-w-[1.35rem] h-5 px-1.5 text-[10px] font-mono font-medium rounded-full bg-muted/80 text-muted-foreground border border-border/60 shrink-0 tabular-nums ml-2">
                  {opt.badgeCount}
                </span>
              ) : null}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

export function DataTable<T extends Record<string, any>>({
  title,
  description,
  lastUpdated,
  icon,
  columns,
  data,
  isLoading = false,
  searchPlaceholder = "Cari data...",
  searchableKey,
  searchLabel,
  filters,
  filterSlot,
  onResetFilters,
  actionSlot,
  badgeCount,
  emptyTitle = "Belum Ada Data",
  emptyDescription = "Data tidak ditemukan atau belum pernah ditambahkan.",
  className,
  onRowClick,
  pageSize = 10,

  // Multi-View Props
  allowViewSwitch,
  defaultViewMode = "table",
  viewMode: controlledViewMode,
  onViewModeChange,
  renderCard,
  gridClassName = "grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 pt-1",

  showDateFilter = false,
  dateFilterLabel,
  startDateLabel,
  endDateLabel,
  dateKey,
  startDate: externalStartDate,
  endDate: externalEndDate,
  onDateRangeChange,
  getRowKey,
  rowClassName,
}: DataTableProps<T>) {
  const [searchQuery, setSearchQuery] = React.useState("")
  const [sortKey, setSortKey] = React.useState<string | null>(null)
  const [sortDirection, setSortDirection] = React.useState<"asc" | "desc">("asc")
  const [currentPage, setCurrentPage] = React.useState(1)
  const [internalLastUpdated, setInternalLastUpdated] = React.useState<string>("")
  const [uncontrolledViewMode, setUncontrolledViewMode] = React.useState<"table" | "grid">(defaultViewMode)

  const activeViewMode = controlledViewMode !== undefined ? controlledViewMode : uncontrolledViewMode

  function handleToggleViewMode(mode: "table" | "grid") {
    if (controlledViewMode === undefined) {
      setUncontrolledViewMode(mode)
    }
    onViewModeChange?.(mode)
  }

  // Helper ekstraksi string YYYY-MM-DD berbasis zona waktu WIB (Asia/Jakarta)
  function getWibIsoDateString(d: Date = new Date()): string {
    return d.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" })
  }

  // Internal Date Range State if not controlled externally
  const [internalStartDate, setInternalStartDate] = React.useState<string>(() => {
    if (externalStartDate) return externalStartDate
    const d = new Date()
    d.setDate(1)
    return getWibIsoDateString(d)
  })
  const [internalEndDate, setInternalEndDate] = React.useState<string>(() => {
    if (externalEndDate) return externalEndDate
    return getWibIsoDateString(new Date())
  })

  // Sync external dates if provided
  React.useEffect(() => {
    if (externalStartDate !== undefined) setInternalStartDate(externalStartDate)
  }, [externalStartDate])

  React.useEffect(() => {
    if (externalEndDate !== undefined) setInternalEndDate(externalEndDate)
  }, [externalEndDate])

  React.useEffect(() => {
    if (!isLoading) {
      setInternalLastUpdated(
        new Date().toLocaleTimeString("id-ID", {
          timeZone: "Asia/Jakarta",
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      )
    }
  }, [data, isLoading])

  const formattedLastUpdated = React.useMemo(() => {
    if (lastUpdated) {
      if (typeof lastUpdated === "string") return lastUpdated
      return lastUpdated.toLocaleTimeString("id-ID", {
        timeZone: "Asia/Jakarta",
        hour: "2-digit",
        minute: "2-digit",
      })
    }
    return internalLastUpdated
  }, [lastUpdated, internalLastUpdated])

  // Helper mengubah objek Date lokal menjadi format "YYYY-MM-DD"
  function formatDateToYmd(d: Date): string {
    const year = d.getFullYear()
    const month = String(d.getMonth() + 1).padStart(2, "0")
    const day = String(d.getDate()).padStart(2, "0")
    return `${year}-${month}-${day}`
  }

  // Handle Date Selection Change
  function handleStartDateChange(date: Date | undefined) {
    if (!date) {
      setInternalStartDate("")
      if (onDateRangeChange) onDateRangeChange("", internalEndDate)
      return
    }
    const formatted = formatDateToYmd(date)
    setInternalStartDate(formatted)
    setCurrentPage(1)
    if (onDateRangeChange) onDateRangeChange(formatted, internalEndDate)
  }

  function handleEndDateChange(date: Date | undefined) {
    if (!date) {
      setInternalEndDate("")
      if (onDateRangeChange) onDateRangeChange(internalStartDate, "")
      return
    }
    const formatted = formatDateToYmd(date)
    setInternalEndDate(formatted)
    setCurrentPage(1)
    if (onDateRangeChange) onDateRangeChange(internalStartDate, formatted)
  }

  function handleResetDates() {
    const d = new Date()
    d.setDate(1)
    const s = formatDateToYmd(d)
    const e = formatDateToYmd(new Date())
    setInternalStartDate(s)
    setInternalEndDate(e)
    setCurrentPage(1)
    if (onDateRangeChange) onDateRangeChange(s, e)
  }

  // Filter by Date (Client-Side filtering if dateKey is given and no onDateRangeChange callback)
  const dateFilteredData = React.useMemo(() => {
    if (!showDateFilter || !dateKey || onDateRangeChange) return data

    return data.filter((item) => {
      let rawVal: any
      if (typeof dateKey === "function") {
        rawVal = dateKey(item)
      } else {
        rawVal = item[dateKey]
      }

      if (!rawVal) return true

      try {
        const itemDate = new Date(rawVal)
        if (isNaN(itemDate.getTime())) {
          if (typeof rawVal === "string" && rawVal.includes("-")) {
            const rawStr = rawVal.split("T")[0]
            if (internalStartDate && rawStr < internalStartDate) return false
            if (internalEndDate && rawStr > internalEndDate) return false
          }
          return true
        }

        // Ekstraksi tanggal item dalam zona waktu WIB (Asia/Jakarta)
        const itemDateStr = getWibIsoDateString(itemDate)

        if (internalStartDate && itemDateStr < internalStartDate) return false
        if (internalEndDate && itemDateStr > internalEndDate) return false
        return true
      } catch {
        return true
      }
    })
  }, [data, showDateFilter, dateKey, onDateRangeChange, internalStartDate, internalEndDate])

  // Filter Search
  const filteredData = React.useMemo(() => {
    if (!searchQuery.trim()) return dateFilteredData

    const q = searchQuery.toLowerCase()
    return dateFilteredData.filter((item) => {
      if (typeof searchableKey === "function") {
        return searchableKey(item).toLowerCase().includes(q)
      } else if (searchableKey) {
        const val = item[searchableKey]
        return val !== undefined && val !== null && String(val).toLowerCase().includes(q)
      } else {
        // Search across all string/number fields of item
        return Object.values(item).some((v) =>
          v !== undefined && v !== null && String(v).toLowerCase().includes(q)
        )
      }
    })
  }, [dateFilteredData, searchQuery, searchableKey])

  // Sorting
  const sortedData = React.useMemo(() => {
    if (!sortKey) return filteredData

    const col = columns.find((c) => c.key === sortKey)
    if (!col) return filteredData

    return [...filteredData].sort((a, b) => {
      const aVal = col.accessorKey ? a[col.accessorKey] : a[col.key]
      const bVal = col.accessorKey ? b[col.accessorKey] : b[col.key]

      if (aVal === bVal) return 0
      if (aVal === null || aVal === undefined) return 1
      if (bVal === null || bVal === undefined) return -1

      if (typeof aVal === "number" && typeof bVal === "number") {
        return sortDirection === "asc" ? aVal - bVal : bVal - aVal
      }

      const aStr = String(aVal).toLowerCase()
      const bStr = String(bVal).toLowerCase()
      return sortDirection === "asc" ? aStr.localeCompare(bStr) : bStr.localeCompare(aStr)
    })
  }, [filteredData, sortKey, sortDirection, columns])

  // Pagination
  const totalPages = Math.ceil(sortedData.length / pageSize) || 1
  const paginatedData = React.useMemo(() => {
    if (!pageSize || pageSize <= 0) return sortedData
    const start = (currentPage - 1) * pageSize
    return sortedData.slice(start, start + pageSize)
  }, [sortedData, currentPage, pageSize])

  function handleSort(key: string, sortable?: boolean) {
    if (!sortable) return

    if (sortKey === key) {
      if (sortDirection === "asc") {
        setSortDirection("desc")
      } else {
        setSortKey(null)
        setSortDirection("asc")
      }
    } else {
      setSortKey(key)
      setSortDirection("asc")
    }
    setCurrentPage(1)
  }

  return (
    <Card className={cn(sectionCardClass, "gap-0 py-0 overflow-hidden", className)}>
      {title ? (
        <CardHeader className="flex flex-row items-center justify-between gap-3 border-b border-border/80 px-4 sm:px-6 py-3.5">
          <div className="flex items-center gap-2.5">
            {icon !== null && (icon ? icon : <TableIcon className="size-5 text-orange-500" />)}
            <div>
              <CardTitle className="text-base">{title}</CardTitle>
              {description !== null && (
                description ? (
                  <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
                ) : formattedLastUpdated ? (
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Terakhir diperbarui: {formattedLastUpdated}
                  </p>
                ) : null
              )}
            </div>
          </div>
          <CardAction className="flex items-center gap-2">
            {badgeCount ? (
              <Badge className="bg-muted text-foreground font-mono">
                {badgeCount}
              </Badge>
            ) : null}

            {/* View Mode Toggle Button */}
            {(allowViewSwitch || renderCard) ? (
              <div className="flex items-center rounded-lg border border-border/80 bg-muted/40 p-0.5 shadow-2xs">
                <button
                  type="button"
                  onClick={() => handleToggleViewMode("table")}
                  className={cn(
                    "flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer",
                    activeViewMode === "table"
                      ? "bg-primary text-primary-foreground shadow-xs font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                  title="Tampilan Tabel"
                  aria-label="Tampilan Tabel"
                >
                  <TableIcon className="size-3.5" weight={activeViewMode === "table" ? "bold" : "regular"} />
                  <span className="hidden sm:inline">Tabel</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleViewMode("grid")}
                  className={cn(
                    "flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-all cursor-pointer",
                    activeViewMode === "grid"
                      ? "bg-primary text-primary-foreground shadow-xs font-bold"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                  title="Tampilan Grid Kartu"
                  aria-label="Tampilan Grid Kartu"
                >
                  <SquaresFour className="size-3.5" weight={activeViewMode === "grid" ? "bold" : "regular"} />
                  <span className="hidden sm:inline">Kartu</span>
                </button>
              </div>
            ) : null}

            {actionSlot}
          </CardAction>
        </CardHeader>
      ) : null}

      <CardContent className="space-y-3.5 px-4 sm:px-6 py-3.5">
        {/* Toolbar: Search, Date Filter, and Custom Filters */}
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md pt-1.5">
            {searchLabel ? (
              <span className="absolute top-0 left-2.5 z-10 px-1 text-[10px] font-medium tracking-tight text-muted-foreground bg-card pointer-events-none select-none rounded-xs">
                {searchLabel}
              </span>
            ) : null}
            <div className="relative">
              <MagnifyingGlass className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
              <Input
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value)
                  setCurrentPage(1)
                }}
                placeholder={searchPlaceholder}
                className="pl-9 pr-8 text-xs sm:text-sm h-9.5 bg-card border-border/80 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary/40 rounded-lg shadow-2xs w-full"
                aria-label="Cari data tabel"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5 rounded-full cursor-pointer"
                  title="Bersihkan pencarian"
                >
                  <X className="size-3.5" />
                </button>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Built-in Date Range Filter (Terpisah menjadi 2 Filter Mandiri dengan Notched Label) */}
            {showDateFilter ? (
              <>
                {/* Filter Periode Awal */}
                <div className="relative inline-flex flex-col pt-1.5 w-44">
                  <span className="absolute top-0 left-2.5 z-10 px-1 text-[10px] font-medium tracking-tight text-muted-foreground bg-card pointer-events-none select-none rounded-xs">
                    {startDateLabel || "Periode Awal"}
                  </span>
                  <DatePicker
                    value={internalStartDate ? new Date(internalStartDate + "T00:00:00") : undefined}
                    onChange={handleStartDateChange}
                    placeholder="Pilih Tanggal Mulai"
                    className="h-9.5 text-xs bg-card border-border/80 hover:bg-muted/30 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary/40 rounded-lg shadow-2xs"
                  />
                </div>

                {/* Filter Periode Akhir */}
                <div className="relative inline-flex flex-col pt-1.5 w-44">
                  <span className="absolute top-0 left-2.5 z-10 px-1 text-[10px] font-medium tracking-tight text-muted-foreground bg-card pointer-events-none select-none rounded-xs">
                    {endDateLabel || "Periode Akhir"}
                  </span>
                  <DatePicker
                    value={internalEndDate ? new Date(internalEndDate + "T00:00:00") : undefined}
                    onChange={handleEndDateChange}
                    placeholder="Pilih Tanggal Selesai"
                    className="h-9.5 text-xs bg-card border-border/80 hover:bg-muted/30 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary/40 rounded-lg shadow-2xs"
                  />
                </div>
              </>
            ) : null}

            {/* Standardized Declarative Select Filters */}
            {filters?.map((f) => (
              <DataTableSelectFilter
                key={f.key}
                label={f.label}
                icon={f.icon}
                value={f.value}
                onChange={f.onChange}
                options={f.options}
                width={f.width}
                className={f.className}
                ariaLabel={f.ariaLabel}
              />
            ))}

            {/* Custom Filter Slot */}
            {filterSlot}

            {/* Global Unified Reset Filter Button */}
            {(onResetFilters || (showDateFilter && (internalStartDate || internalEndDate))) ? (
              <div className="pt-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    if (showDateFilter && (internalStartDate || internalEndDate)) {
                      handleResetDates()
                    }
                    onResetFilters?.()
                  }}
                  className="h-9.5 px-3 text-xs text-muted-foreground hover:text-foreground gap-1.5 border-dashed border-border/80 hover:border-orange-500/50 bg-card rounded-lg shadow-2xs"
                  title="Reset seluruh filter & periode"
                >
                  <ArrowCounterClockwise className="size-3.5 text-muted-foreground" />
                  <span>Reset Filter</span>
                </Button>
              </div>
            ) : null}
          </div>
        </div>

        {/* Content Render: Grid Cards vs Table View */}
        {activeViewMode === "grid" && renderCard ? (
          <div className="space-y-4">
            {isLoading ? (
              <div className={gridClassName}>
                {Array.from({ length: Math.min(pageSize, 8) }).map((_, idx) => (
                  <div
                    key={`grid-skeleton-${idx}`}
                    className="flex flex-col justify-between space-y-3.5 rounded-xl border border-border bg-card p-4 shadow-xs"
                  >
                    <div className="space-y-2.5">
                      <Skeleton className="h-5 w-24" />
                      <Skeleton className="h-4 w-36" />
                      <Skeleton className="h-16 w-full rounded-lg" />
                    </div>
                    <Skeleton className="h-8 w-full rounded-md" />
                  </div>
                ))}
              </div>
            ) : sortedData.length === 0 ? (
              <div className="py-16 text-center text-sm text-muted-foreground flex flex-col items-center justify-center gap-2">
                <TableIcon className="size-8 text-muted-foreground/40" />
                <p className="font-semibold text-foreground text-sm">{emptyTitle}</p>
                <p className="text-xs">{emptyDescription}</p>
              </div>
            ) : (
              <div className={gridClassName}>
                {paginatedData.map((item, index) => renderCard(item, index))}
              </div>
            )}
          </div>
        ) : (
          <Table>
            <TableHeader className="bg-muted/80 dark:bg-muted/50 border-y border-border/80">
              <TableRow className="hover:bg-transparent border-b-0">
                {columns.map((col) => {
                  const isSorted = sortKey === col.key
                  return (
                    <TableHead
                      key={col.key}
                      onClick={() => handleSort(col.key, col.sortable)}
                      className={cn(
                        "h-9.5 py-2 font-semibold text-xs text-foreground/80 select-none",
                        col.sortable && "cursor-pointer hover:text-foreground transition-colors",
                        col.align === "center" && "text-center",
                        col.align === "right" && "text-right",
                        col.headClassName
                      )}
                    >
                      <div
                        className={cn(
                          "flex items-center gap-1",
                          col.align === "center" && "justify-center",
                          col.align === "right" && "justify-end"
                        )}
                      >
                        <span>{col.header}</span>
                        {col.sortable ? (
                          isSorted ? (
                            sortDirection === "asc" ? (
                              <CaretUp className="size-3.5 text-orange-500 font-bold" />
                            ) : (
                              <CaretDown className="size-3.5 text-orange-500 font-bold" />
                            )
                          ) : (
                            <CaretUpDown className="size-3 text-muted-foreground/60 opacity-0 group-hover:opacity-100 transition-opacity" />
                          )
                        ) : null}
                      </div>
                    </TableHead>
                  )
                })}
              </TableRow>
            </TableHeader>

            <TableBody>
              {isLoading ? (
                Array.from({ length: Math.min(pageSize, 5) }).map((_, idx) => (
                  <TableRow key={`skeleton-${idx}`}>
                    {columns.map((col, cIdx) => (
                      <TableCell key={`skeleton-cell-${cIdx}`} className="py-3">
                        <Skeleton className="h-4 w-full max-w-[120px]" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : sortedData.length === 0 ? (
                <TableRow>
                  <TableCell
                    colSpan={columns.length}
                    className="h-48 text-center py-8"
                  >
                    <div className="flex flex-col items-center justify-center gap-2 max-w-sm mx-auto text-muted-foreground">
                      <TableIcon className="size-8 text-muted-foreground/40" />
                      <p className="font-semibold text-foreground text-sm">{emptyTitle}</p>
                      <p className="text-xs">{emptyDescription}</p>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                paginatedData.map((item, index) => {
                  let itemKey: string | number
                  if (getRowKey) {
                    itemKey = getRowKey(item, index)
                  } else {
                    const rawKey =
                      item.id ??
                      item.request_id ??
                      item.duty_id ??
                      item.payment_id ??
                      item.booking_id ??
                      item.log_id ??
                      item.customer_id ??
                      item.user_id ??
                      item.rate_id ??
                      item.key ??
                      item.uuid

                    itemKey =
                      rawKey !== undefined && rawKey !== null
                        ? String(rawKey)
                        : `${item[String(columns[0]?.accessorKey || "row")] ?? "item"}-${index}`
                  }

                  return (
                    <TableRow
                      key={String(itemKey)}
                      onClick={() => onRowClick?.(item)}
                      className={cn(
                        "transition-colors",
                        onRowClick && "cursor-pointer hover:bg-muted/40",
                        rowClassName?.(item, index)
                      )}
                    >
                      {columns.map((col) => (
                        <TableCell
                          key={col.key}
                          className={cn(
                            "py-2.5 text-xs text-foreground",
                            col.align === "center" && "text-center",
                            col.align === "right" && "text-right",
                            col.className
                          )}
                        >
                          {col.cell
                            ? col.cell(item, index)
                            : col.accessorKey
                            ? String(item[col.accessorKey] ?? "-")
                            : "-"}
                        </TableCell>
                      ))}
                    </TableRow>
                  )
                })
              )}
            </TableBody>
          </Table>
        )}

        {/* Footer: Pagination */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 pb-3 border-t border-border/80">
          <div className="text-xs text-muted-foreground">
            Menampilkan{" "}
            <span className="font-medium text-foreground">
              {sortedData.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}
            </span>{" "}
            -{" "}
            <span className="font-medium text-foreground">
              {Math.min(currentPage * pageSize, sortedData.length)}
            </span>{" "}
            dari{" "}
            <span className="font-medium text-foreground">{sortedData.length}</span> data
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage <= 1 || isLoading}
              className="h-8 px-2.5 text-xs"
            >
              Sebelumnya
            </Button>

            <div className="flex items-center gap-1 px-1">
              <span className="text-xs text-muted-foreground">
                Halaman <span className="font-medium text-foreground">{currentPage}</span> dari{" "}
                <span className="font-medium text-foreground">{totalPages}</span>
              </span>
            </div>

            <Button
              variant="outline"
              size="sm"
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages || isLoading}
              className="h-8 px-2.5 text-xs"
            >
              Selanjutnya
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
