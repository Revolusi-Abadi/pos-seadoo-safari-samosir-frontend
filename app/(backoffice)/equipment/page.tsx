"use client"

import {
  CaretDown,
  CaretUp,
  CheckCircle,
  Info,
  Lifebuoy,
  MagnifyingGlass,
  Plus,
  Tag,
  XCircle,
} from "@phosphor-icons/react"
import { type FormEvent, useEffect, useMemo, useState } from "react"
import Link from "next/link"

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
import { metricCardClass, sectionCardClass, sectionHeroClass } from "@/lib/ui-style"
import { formatRupiah } from "@/lib/utils"

export type Equipment = {
  equipment_id: number
  equipment_code: string
  equipment_name: string
  equipment_type: string | null
  price: number
  uom: string
  status: "ACTIVE" | "INACTIVE"
  created_at: string
}

// Initial demo dataset based on TSD specs
const mockEquipments: Equipment[] = [
  {
    equipment_id: 1,
    equipment_code: "EQ-001",
    equipment_name: "Life Jacket Pelampung Sea-Doo Adult (L)",
    equipment_type: "VEST",
    price: 35000,
    uom: "PCS",
    status: "ACTIVE",
    created_at: "2026-08-18T10:00:00Z",
  },
  {
    equipment_id: 2,
    equipment_code: "EQ-002",
    equipment_name: "Kacamata Air / Goggles Polarized",
    equipment_type: "GOGGLES",
    price: 25000,
    uom: "PCS",
    status: "ACTIVE",
    created_at: "2026-08-18T10:05:00Z",
  },
  {
    equipment_id: 3,
    equipment_code: "EQ-003",
    equipment_name: "Action Cam Mount & Case Waterproof",
    equipment_type: "ACC",
    price: 50000,
    uom: "SET",
    status: "ACTIVE",
    created_at: "2026-08-18T10:10:00Z",
  },
  {
    equipment_id: 4,
    equipment_code: "EQ-004",
    equipment_name: "Wetsuit Neoprene Full Body",
    equipment_type: "SUIT",
    price: 75000,
    uom: "PCS",
    status: "INACTIVE",
    created_at: "2026-08-18T10:15:00Z",
  },
]

const statusFilterOptions = [
  { value: "ALL", label: "Semua Status" },
  { value: "ACTIVE", label: "Aktif" },
  { value: "INACTIVE", label: "Nonaktif" },
] as const

type SortKey = "equipment_code" | "equipment_name" | "price" | "status"
type SortDirection = "asc" | "desc"

export default function EquipmentPage() {
  const [equipments, setEquipments] = useState<Equipment[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchInput, setSearchInput] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<(typeof statusFilterOptions)[number]["value"]>("ALL")
  const [sortKey, setSortKey] = useState<SortKey>("equipment_code")
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc")

  useEffect(() => {
    // Simulated load from mock dataset until backend REST API is available
    const timer = setTimeout(() => {
      setEquipments(mockEquipments)
      setIsLoading(false)
    }, 200)
    return () => clearTimeout(timer)
  }, [])

  const stats = useMemo(() => {
    const total = equipments.length
    const active = equipments.filter((e) => e.status === "ACTIVE").length
    const inactive = equipments.filter((e) => e.status === "INACTIVE").length
    return { total, active, inactive }
  }, [equipments])

  const visibleEquipments = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase()

    const filtered = equipments.filter((item) => {
      const matchesKeyword =
        keyword.length === 0 ||
        item.equipment_name.toLowerCase().includes(keyword) ||
        item.equipment_code.toLowerCase().includes(keyword) ||
        (item.equipment_type?.toLowerCase().includes(keyword) ?? false)
      const matchesStatus = statusFilter === "ALL" || item.status === statusFilter
      return matchesKeyword && matchesStatus
    })

    return [...filtered].sort((a, b) => {
      let result = 0
      if (sortKey === "price") {
        result = a.price - b.price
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
      {/* REST API Status Alert */}
      <Alert variant="info" className="border-sky-500/30 bg-sky-500/10 text-sky-950 dark:text-sky-200">
        <Info className="size-5 text-sky-600 dark:text-sky-400" />
        <div>
          <AlertTitle className="font-semibold text-sky-900 dark:text-sky-100">
            Status Integrasi API: Mock Data Mode
          </AlertTitle>
          <AlertDescription className="text-sky-800 dark:text-sky-300">
            REST API untuk Master Equipment (<code className="font-mono text-xs">/api/backoffice/equipment</code>) belum dibuat di server backend Golang. Halaman ini menggunakan skema dan spesifikasi teknis TSD v0.1 (Section 3.1).
          </AlertDescription>
        </div>
      </Alert>

      {/* Hero Header */}
      <div className={sectionHeroClass}>
        <div>
          <p className="text-xs font-semibold tracking-[0.16em] text-orange-500">MASTER DATA</p>
          <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Equipment & Aksesoris</h1>
          <p className="text-muted-foreground">
            Kelola perlengkapan sewa pendukung seperti life jacket, kacamata goggle, dan aksesoris keselamatan.
          </p>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className={metricCardClass}>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total Equipment</p>
              <h3 className="mt-1 text-2xl font-bold text-foreground">{stats.total}</h3>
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
              <h3 className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">{stats.active}</h3>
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
              <p className="text-xs font-medium text-muted-foreground">Nonaktif / Rusak</p>
              <h3 className="mt-1 text-2xl font-bold text-rose-600 dark:text-rose-400">{stats.inactive}</h3>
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
                onValueChange={(val) => setStatusFilter(val as (typeof statusFilterOptions)[number]["value"])}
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
                  <TableHead className="cursor-pointer text-right" onClick={() => handleSort("price")}>
                    Harga Sewa / Beli {renderSortIcon("price")}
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
                    <TableRow key={item.equipment_id} className="hover:bg-muted/40">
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
                          {item.equipment_type ?? "-"}
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-medium text-foreground">
                        {formatRupiah(item.price)}
                      </TableCell>
                      <TableCell className="text-xs uppercase text-muted-foreground">
                        {item.uom}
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
