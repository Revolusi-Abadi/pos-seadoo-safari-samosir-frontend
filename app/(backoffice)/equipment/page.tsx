"use client"

import {
  ArrowClockwise,
  CaretDown,
  CaretUp,
  CheckCircle,
  Lifebuoy,
  MagnifyingGlass,
  Plus,
  WarningCircle,
  XCircle,
} from "@phosphor-icons/react"
import { type FormEvent, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { StatusBadge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  ApiError,
  getEquipments,
  type Equipment,
} from "@/lib/api-client"
import { sectionCardClass, sectionHeroClass } from "@/lib/ui-style"
import { cn, formatRupiah } from "@/lib/utils"

const statusFilterOptions = [
  { value: "ALL", label: "Semua Status" },
  { value: "ACTIVE", label: "Aktif (Tersedia)" },
  { value: "INACTIVE", label: "Nonaktif" },
  { value: "MAINTENANCE", label: "Dalam Perawatan" },
] as const

type SortKey = "equipment_code" | "equipment_name" | "rental_price" | "status"
type SortDirection = "asc" | "desc"

export default function EquipmentPage() {
  const [equipments, setEquipments] = useState<Equipment[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchInput, setSearchInput] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<(typeof statusFilterOptions)[number]["value"]>("ALL")
  const [sortKey, setSortKey] = useState<SortKey>("equipment_code")
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc")

  function loadData() {
    setIsLoading(true)
    setError(null)

    getEquipments()
      .then((data) => {
        setEquipments(data)
        toast.success("Data equipment berhasil diperbarui.")
      })
      .catch((requestError) => {
        const msg = requestError instanceof ApiError ? requestError.message : "Gagal memuat data equipment."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  useEffect(() => {
    getEquipments()
      .then(setEquipments)
      .catch((requestError) => {
        const msg = requestError instanceof ApiError ? requestError.message : "Gagal memuat data equipment."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }, [])

  const stats = useMemo(() => {
    const total = equipments.length
    const active = equipments.filter((e) => e.status === "ACTIVE").length
    const inactive = equipments.filter((e) => e.status === "INACTIVE" || e.status === "MAINTENANCE").length
    return { total, active, inactive }
  }, [equipments])

  const visibleEquipments = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase()

    const filtered = equipments.filter((item) => {
      const matchesKeyword =
        keyword.length === 0 ||
        item.equipment_name.toLowerCase().includes(keyword) ||
        (item.equipment_code && item.equipment_code.toLowerCase().includes(keyword)) ||
        (item.equipment_type?.type_name && item.equipment_type.type_name.toLowerCase().includes(keyword))

      const matchesStatus = statusFilter === "ALL" || item.status === statusFilter
      return matchesKeyword && matchesStatus
    })

    return [...filtered].sort((a, b) => {
      let result = 0
      if (sortKey === "rental_price") {
        result = a.rental_price - b.rental_price
      } else {
        const valA = a[sortKey] || ""
        const valB = b[sortKey] || ""
        result = String(valA).localeCompare(String(valB))
      }
      return sortDirection === "asc" ? result : -result
    })
  }, [equipments, searchTerm, statusFilter, sortKey, sortDirection])

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSearchTerm(searchInput)
  }

  function toggleSort(column: SortKey) {
    if (sortKey === column) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"))
    } else {
      setSortKey(column)
      setSortDirection("asc")
    }
  }

  function renderSortIcon(column: SortKey) {
    if (sortKey !== column) return null
    return sortDirection === "asc" ? <CaretUp className="size-3" /> : <CaretDown className="size-3" />
  }

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className={sectionHeroClass}>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">MASTER DATA</p>
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Equipment & Aksesoris</h1>
            <p className="text-muted-foreground">
              Kelola perlengkapan sewa pendukung seperti life jacket, kacamata goggle, dan aksesoris keselamatan.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={loadData}
              disabled={isLoading}
              className="gap-1.5"
            >
              <ArrowClockwise className={cn("size-4", isLoading && "animate-spin")} />
              Segarkan Data
            </Button>
          </div>
        </div>
      </div>

      {error ? (
        <Alert variant="destructive">
          <WarningCircle className="size-5" weight="fill" />
          <AlertTitle>Gagal Memuat Data Equipment</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* Metric Cards */}
      <MetricCardGrid cols={3}>
        <MetricCard
          title="Total Equipment"
          value={stats.total}
          description="Item terdaftar"
          tone="orange"
          icon={<Lifebuoy className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Status Aktif"
          value={stats.active}
          description="Siap disewakan / add-on"
          tone="emerald"
          icon={<CheckCircle className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Nonaktif / Perawatan"
          value={stats.inactive}
          description="Tidak disewakan"
          tone="rose"
          icon={<XCircle className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
      </MetricCardGrid>

      {/* Main Table Card */}
      <Card className={sectionCardClass}>
        <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border/80">
          <div className="flex items-center gap-2">
            <Lifebuoy className="size-5 text-orange-500" />
            <CardTitle>Daftar Equipment</CardTitle>
          </div>
          <CardAction>
            <Button render={<Link href="/equipment/create" />} className="bg-orange-500 text-white hover:bg-orange-600">
              <Plus className="size-4" /> Tambah Equipment
            </Button>
          </CardAction>
        </CardHeader>

        <CardContent className="space-y-4 pt-5">
          {/* Filter Bar */}
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <form onSubmit={handleSearchSubmit} className="flex flex-1 gap-2">
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari kode, nama, atau tipe equipment..."
                aria-label="Cari equipment"
              />
              <Button type="submit" variant="outline">
                <MagnifyingGlass className="size-4" /> Cari
              </Button>
            </form>

            <Select
              items={statusFilterOptions}
              value={statusFilter}
              onValueChange={(val) => {
                if (val) setStatusFilter(val as (typeof statusFilterOptions)[number]["value"])
              }}
            >
              <SelectTrigger className="w-full md:w-56" aria-label="Filter status equipment">
                <SelectValue placeholder="Pilih status" />
              </SelectTrigger>
              <SelectContent>
                {statusFilterOptions.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {isLoading ? (
            <p className="text-sm text-muted-foreground py-4">Memuat data equipment...</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <button type="button" onClick={() => toggleSort("equipment_code")} className="flex items-center gap-1">
                      Kode {renderSortIcon("equipment_code")}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button type="button" onClick={() => toggleSort("equipment_name")} className="flex items-center gap-1">
                      Nama Equipment {renderSortIcon("equipment_name")}
                    </button>
                  </TableHead>
                  <TableHead>Tipe</TableHead>
                  <TableHead className="text-right">
                    <button type="button" onClick={() => toggleSort("rental_price")} className="flex items-center gap-1 ml-auto">
                      Harga Sewa {renderSortIcon("rental_price")}
                    </button>
                  </TableHead>
                  <TableHead>Satuan</TableHead>
                  <TableHead>
                    <button type="button" onClick={() => toggleSort("status")} className="flex items-center gap-1">
                      Status {renderSortIcon("status")}
                    </button>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleEquipments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">
                      Tidak ada equipment yang cocok.
                    </TableCell>
                  </TableRow>
                ) : (
                  visibleEquipments.map((item) => (
                    <TableRow key={item.equipment_id}>
                      <TableCell className="font-semibold text-orange-600 dark:text-orange-400 font-mono">
                        {item.equipment_code}
                      </TableCell>
                      <TableCell className="font-medium text-foreground">
                        {item.equipment_name}
                      </TableCell>
                      <TableCell>
                        {item.equipment_type?.type_name ?? item.equipment_type?.type_code ?? "-"}
                      </TableCell>
                      <TableCell className="text-right font-medium font-mono text-foreground">
                        {formatRupiah(item.rental_price)}
                      </TableCell>
                      <TableCell className="text-xs uppercase text-muted-foreground">
                        {item.uom?.uom_name ?? item.uom?.uom_code ?? "PCS"}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={item.status} />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
