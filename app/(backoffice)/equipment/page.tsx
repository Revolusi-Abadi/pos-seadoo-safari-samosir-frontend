"use client"

import {
  ArrowClockwise,
  CaretDown,
  CaretUp,
  CheckCircle,
  Lifebuoy,
  MagnifyingGlass,
  Plus,
  Tag,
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
import { metricCardClass, sectionCardClass, sectionHeroClass } from "@/lib/ui-style"
import { cn, formatRupiah } from "@/lib/utils"

const statusFilterOptions = [
  { value: "ALL", label: "Semua Status" },
  { value: "ACTIVE", label: "Aktif" },
  { value: "INACTIVE", label: "Nonaktif" },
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
        toast.success("Data equipment berhasil dimuat.")
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat data equipment."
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
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat data equipment."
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
      const typeName = item.equipment_type?.type_name ?? ""
      const matchesKeyword =
        keyword.length === 0 ||
        item.equipment_name.toLowerCase().includes(keyword) ||
        item.equipment_code.toLowerCase().includes(keyword) ||
        typeName.toLowerCase().includes(keyword)
      const matchesStatus = statusFilter === "ALL" || item.status === statusFilter
      return matchesKeyword && matchesStatus
    })

    return [...filtered].sort((a, b) => {
      let result = 0
      if (sortKey === "rental_price") {
        result = a.rental_price - b.rental_price
      } else {
        result = String(a[sortKey] ?? "").localeCompare(String(b[sortKey] ?? ""))
      }
      return sortDirection === "asc" ? result : -result
    })
  }, [equipments, searchTerm, statusFilter, sortKey, sortDirection])

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSearchTerm(searchInput)
  }

  function handleSort(column: SortKey) {
    if (sortKey === column) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"))
    } else {
      setSortKey(column)
      setSortDirection("asc")
    }
  }

  function renderSortIcon(column: SortKey) {
    if (sortKey !== column) return null
    return sortDirection === "asc" ? (
      <CaretUp className="inline size-3.5 ml-1" />
    ) : (
      <CaretDown className="inline size-3.5 ml-1" />
    )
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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className={metricCardClass}>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total Equipment</p>
              <h3 className="mt-1 text-2xl font-bold text-foreground">
                {isLoading ? "..." : stats.total}
              </h3>
              <p className="mt-1 text-[11px] text-muted-foreground">Item terdaftar</p>
            </div>
            <div className="flex size-11 items-center justify-center rounded-xl bg-orange-500/10 text-orange-500">
              <Lifebuoy className="size-6" weight="duotone" />
            </div>
          </CardContent>
        </Card>

        <Card className={metricCardClass}>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Status Aktif</p>
              <h3 className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {isLoading ? "..." : stats.active}
              </h3>
              <p className="mt-1 text-[11px] text-muted-foreground">Siap disewakan / add-on</p>
            </div>
            <div className="flex size-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
              <CheckCircle className="size-6" weight="duotone" />
            </div>
          </CardContent>
        </Card>

        <Card className={metricCardClass}>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Nonaktif / Perawatan</p>
              <h3 className="mt-1 text-2xl font-bold text-rose-600 dark:text-rose-400">
                {isLoading ? "..." : stats.inactive}
              </h3>
              <p className="mt-1 text-[11px] text-muted-foreground">Tidak disewakan</p>
            </div>
            <div className="flex size-11 items-center justify-center rounded-xl bg-rose-500/10 text-rose-500">
              <XCircle className="size-6" weight="duotone" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Table Card */}
      <Card className={sectionCardClass}>
        <CardHeader className="gap-3 border-b border-border/80">
          <div>
            <CardTitle className="text-lg font-semibold text-foreground">Daftar Equipment</CardTitle>
            <p className="text-xs text-muted-foreground">
              Total {visibleEquipments.length} item ditemukan
            </p>
          </div>
          <CardAction>
            <Button render={<Link href="/equipment/create" />} className="bg-orange-500 text-white hover:bg-orange-600">
              <Plus className="size-4" weight="bold" /> Tambah Equipment
            </Button>
          </CardAction>
        </CardHeader>

        <CardContent className="space-y-4 pt-5">
          {/* Filter Bar */}
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <form onSubmit={handleSearchSubmit} className="flex flex-1 items-center gap-2">
              <div className="relative flex-1">
                <MagnifyingGlass className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Cari kode, nama, atau tipe equipment..."
                  className="pl-9"
                />
              </div>
              <Button type="submit" variant="secondary" className="shrink-0">
                Cari
              </Button>
            </form>

            <div className="w-full md:w-52 shrink-0">
              <Select
                value={statusFilter}
                onValueChange={(val) => {
                  if (val) setStatusFilter(val as (typeof statusFilterOptions)[number]["value"])
                }}
              >
                <SelectTrigger>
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
          </div>

          {/* Table */}
          <div className="rounded-xl border border-border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12 text-center">#</TableHead>
                  <TableHead className="cursor-pointer" onClick={() => handleSort("equipment_code")}>
                    Kode {renderSortIcon("equipment_code")}
                  </TableHead>
                  <TableHead className="cursor-pointer" onClick={() => handleSort("equipment_name")}>
                    Nama Equipment {renderSortIcon("equipment_name")}
                  </TableHead>
                  <TableHead>Tipe</TableHead>
                  <TableHead className="cursor-pointer text-right" onClick={() => handleSort("rental_price")}>
                    Harga Sewa / Add-on {renderSortIcon("rental_price")}
                  </TableHead>
                  <TableHead>Satuan (UOM)</TableHead>
                  <TableHead className="cursor-pointer text-center" onClick={() => handleSort("status")}>
                    Status {renderSortIcon("status")}
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                      Memuat data equipment...
                    </TableCell>
                  </TableRow>
                ) : visibleEquipments.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                      Tidak ada equipment yang sesuai kriteria filter.
                    </TableCell>
                  </TableRow>
                ) : (
                  visibleEquipments.map((item, index) => (
                    <TableRow key={item.equipment_id}>
                      <TableCell className="text-center text-xs text-muted-foreground">{index + 1}</TableCell>
                      <TableCell className="font-mono text-xs font-semibold text-orange-600 dark:text-orange-400">
                        {item.equipment_code}
                      </TableCell>
                      <TableCell className="font-medium text-foreground">
                        <div className="flex items-center gap-2">
                          <Tag className="size-4 text-muted-foreground shrink-0" />
                          <span>{item.equipment_name}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                          {item.equipment_type?.type_name ?? item.equipment_type?.type_code ?? "-"}
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-medium text-foreground">
                        {formatRupiah(item.rental_price)}
                      </TableCell>
                      <TableCell className="text-xs uppercase text-muted-foreground">
                        {item.uom?.uom_name ?? item.uom?.uom_code ?? "PCS"}
                      </TableCell>
                      <TableCell className="text-center">
                        <StatusBadge status={item.status} />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
