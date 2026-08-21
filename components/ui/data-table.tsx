"use client"

import * as React from "react"
import {
  CaretDown,
  CaretUp,
  CaretUpDown,
  MagnifyingGlass,
  Plus,
  Table as TableIcon,
} from "@phosphor-icons/react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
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

export type DataTableProps<T> = {
  title?: string
  description?: string
  lastUpdated?: string | Date
  icon?: React.ReactNode
  columns: ColumnDef<T>[]
  data: T[]
  isLoading?: boolean
  searchPlaceholder?: string
  searchableKey?: keyof T | ((item: T) => string)
  filterSlot?: React.ReactNode
  actionSlot?: React.ReactNode
  badgeCount?: React.ReactNode
  emptyTitle?: string
  emptyDescription?: string
  className?: string
  onRowClick?: (item: T) => void
  pageSize?: number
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
  filterSlot,
  actionSlot,
  badgeCount,
  emptyTitle = "Belum Ada Data",
  emptyDescription = "Data tidak ditemukan atau belum pernah ditambahkan.",
  className,
  onRowClick,
  pageSize = 10,
}: DataTableProps<T>) {
  const [searchQuery, setSearchQuery] = React.useState("")
  const [sortKey, setSortKey] = React.useState<string | null>(null)
  const [sortDirection, setSortDirection] = React.useState<"asc" | "desc">("asc")
  const [currentPage, setCurrentPage] = React.useState(1)
  const [internalLastUpdated, setInternalLastUpdated] = React.useState<string>("")

  React.useEffect(() => {
    if (!isLoading) {
      setInternalLastUpdated(
        new Date().toLocaleTimeString("id-ID", {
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
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    }
    return internalLastUpdated
  }, [lastUpdated, internalLastUpdated])

  // Filter Search
  const filteredData = React.useMemo(() => {
    if (!searchQuery.trim()) return data

    const q = searchQuery.toLowerCase()
    return data.filter((item) => {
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
  }, [data, searchQuery, searchableKey])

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
            {icon || <TableIcon className="size-5 text-orange-500" />}
            <div>
              <CardTitle className="text-base">{title}</CardTitle>
              {description ? (
                <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
              ) : formattedLastUpdated ? (
                <p className="text-xs text-muted-foreground mt-0.5">
                  Terakhir diperbarui: {formattedLastUpdated}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground mt-0.5">Memuat data...</p>
              )}
            </div>
          </div>
          <CardAction className="flex items-center gap-2">
            {badgeCount ? (
              <Badge className="bg-muted text-foreground font-mono">
                {badgeCount}
              </Badge>
            ) : null}
            {actionSlot}
          </CardAction>
        </CardHeader>
      ) : null}

      <CardContent className="space-y-3 px-4 sm:px-6 py-3.5">
        {/* Toolbar: Search and Custom Filters */}
        <div className="flex flex-col gap-2.5 md:flex-row md:items-center md:justify-between">
          <div className="relative flex-1 max-w-md">
            <MagnifyingGlass className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground pointer-events-none" />
            <Input
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value)
                setCurrentPage(1)
              }}
              placeholder={searchPlaceholder}
              className="pl-9 text-xs sm:text-sm h-9"
              aria-label="Cari data tabel"
            />
          </div>
          {filterSlot ? (
            <div className="flex flex-wrap items-center gap-2">{filterSlot}</div>
          ) : null}
        </div>

        {/* Standardized Table View */}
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
                        "inline-flex items-center gap-1.5",
                        col.align === "center" && "justify-center",
                        col.align === "right" && "justify-end"
                      )}
                    >
                      <span>{col.header}</span>
                      {col.sortable ? (
                        isSorted ? (
                          sortDirection === "asc" ? (
                            <CaretUp className="size-3.5 text-orange-500" weight="bold" />
                          ) : (
                            <CaretDown className="size-3.5 text-orange-500" weight="bold" />
                          )
                        ) : (
                          <CaretUpDown className="size-3 text-muted-foreground/50 opacity-0 group-hover:opacity-100 transition-opacity" />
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
              Array.from({ length: 5 }).map((_, rowIndex) => (
                <TableRow key={`skeleton-row-${rowIndex}`}>
                  {columns.map((col, colIndex) => (
                    <TableCell
                      key={`skeleton-cell-${rowIndex}-${colIndex}`}
                      className={cn(
                        col.align === "center" && "text-center",
                        col.align === "right" && "text-right",
                        col.className
                      )}
                    >
                      <Skeleton
                        className={cn(
                          "h-5 my-0.5 rounded",
                          col.align === "center"
                            ? "mx-auto w-16"
                            : col.align === "right"
                            ? "ml-auto w-20"
                            : colIndex === 0
                            ? "w-24"
                            : colIndex === 1
                            ? "w-36"
                            : "w-full max-w-[85%]"
                        )}
                      />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : sortedData.length === 0 ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="h-36 text-center text-sm text-muted-foreground"
                >
                  <div className="flex flex-col items-center justify-center gap-1 py-4">
                    <p className="font-semibold text-foreground">{emptyTitle}</p>
                    <p className="text-xs text-muted-foreground">{emptyDescription}</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              paginatedData.map((item, rowIndex) => {
                const globalIndex = (currentPage - 1) * pageSize + rowIndex
                return (
                  <TableRow
                    key={item.id ?? item[`${columns[0]?.key}_id`] ?? rowIndex}
                    onClick={() => onRowClick?.(item)}
                    className={cn(
                      onRowClick && "cursor-pointer hover:bg-muted/40 transition-colors"
                    )}
                  >
                    {columns.map((col) => {
                      const value = col.accessorKey ? item[col.accessorKey] : item[col.key]
                      return (
                        <TableCell
                          key={col.key}
                          className={cn(
                            col.align === "center" && "text-center",
                            col.align === "right" && "text-right font-mono",
                            col.className
                          )}
                        >
                          {col.cell ? col.cell(item, globalIndex) : value ?? "-"}
                        </TableCell>
                      )
                    })}
                  </TableRow>
                )
              })
            )}
          </TableBody>
        </Table>

        {/* Footer: Count and Pagination Controls */}
        {!isLoading && sortedData.length > 0 ? (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2 text-xs text-muted-foreground">
            <div>
              Menampilkan{" "}
              <span className="font-semibold text-foreground font-mono">
                {Math.min((currentPage - 1) * pageSize + 1, sortedData.length)}
              </span>{" "}
              -{" "}
              <span className="font-semibold text-foreground font-mono">
                {Math.min(currentPage * pageSize, sortedData.length)}
              </span>{" "}
              dari{" "}
              <span className="font-semibold text-foreground font-mono">
                {sortedData.length}
              </span>{" "}
              total data
            </div>

            {totalPages > 1 ? (
              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="xs"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  className="text-xs"
                >
                  Sebelumnya
                </Button>
                <span className="px-2 font-mono text-foreground font-medium">
                  {currentPage} / {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="xs"
                  disabled={currentPage >= totalPages}
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  className="text-xs"
                >
                  Berikutnya
                </Button>
              </div>
            ) : null}
          </div>
        ) : null}
      </CardContent>
    </Card>
  )
}
