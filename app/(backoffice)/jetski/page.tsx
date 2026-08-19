"use client"

import {
  ArrowClockwise,
  CaretDown,
  CaretUp,
  CheckCircle,
  Clock,
  MagnifyingGlass,
  Plus,
  Warning,
  WarningCircle,
  Waves,
  Wrench,
  XCircle,
} from "@phosphor-icons/react"
import { type FormEvent, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { PermissionGate } from "@/components/permission-gate"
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
  getJetskis,
  getOutlets,
  type Jetski,
  type JetskiStatus,
  type Outlet,
} from "@/lib/api-client"
import { metricCardClass, sectionCardClass, sectionHeroClass } from "@/lib/ui-style"
import { cn } from "@/lib/utils"

const statusFilterOptions = [
  { value: "ALL", label: "Semua Status" },
  { value: "AVAILABLE", label: "Tersedia" },
  { value: "RESERVED", label: "Dipesan" },
  { value: "IN_USE", label: "Digunakan" },
  { value: "MAINTENANCE", label: "Maintenance" },
  { value: "OUT_OF_SERVICE", label: "Out of Service" },
] as const

const statusLabels: Record<JetskiStatus, string> = {
  AVAILABLE: "Tersedia",
  RESERVED: "Dipesan",
  IN_USE: "Digunakan",
  MAINTENANCE: "Maintenance",
  OUT_OF_SERVICE: "Out of Service",
}

type SortKey = "jetski_code" | "jetski_name" | "registration_number" | "hour_meter" | "status"
type SortDirection = "asc" | "desc"

export default function JetskiPage() {
  const [units, setUnits] = useState<Jetski[]>([])
  const [outlets, setOutlets] = useState<Outlet[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchInput, setSearchInput] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<(typeof statusFilterOptions)[number]["value"]>("ALL")
  const [sortKey, setSortKey] = useState<SortKey>("jetski_code")
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc")

  function loadData() {
    setIsLoading(true)
    setError(null)

    Promise.all([getJetskis(), getOutlets().catch(() => [])])
      .then(([jetskiData, outletData]) => {
        setUnits(jetskiData)
        setOutlets(outletData)
        toast.success("Data armada jetski berhasil diperbarui.")
      })
      .catch((requestError) => {
        const msg = requestError instanceof ApiError ? requestError.message : "Gagal memuat data jetski."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  useEffect(() => {
    Promise.all([getJetskis(), getOutlets().catch(() => [])])
      .then(([jetskiData, outletData]) => {
        setUnits(jetskiData)
        setOutlets(outletData)
      })
      .catch((requestError) => {
        const msg = requestError instanceof ApiError ? requestError.message : "Gagal memuat data jetski."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }, [])

  const outletMap = useMemo(() => {
    return new Map(outlets.map((o) => [o.outlet_id, o.outlet_name]))
  }, [outlets])

  // Count per status
  const counts = useMemo(() => {
    return {
      AVAILABLE: units.filter((u) => u.status === "AVAILABLE").length,
      RESERVED: units.filter((u) => u.status === "RESERVED").length,
      IN_USE: units.filter((u) => u.status === "IN_USE").length,
      MAINTENANCE: units.filter((u) => u.status === "MAINTENANCE").length,
      OUT_OF_SERVICE: units.filter((u) => u.status === "OUT_OF_SERVICE").length,
    }
  }, [units])

  const visibleUnits = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase()

    const filtered = units.filter((unit) => {
      const outletName = unit.outlet_id ? (outletMap.get(unit.outlet_id) ?? "") : ""
      const matchesKeyword =
        keyword.length === 0 ||
        unit.jetski_name.toLowerCase().includes(keyword) ||
        unit.jetski_code.toLowerCase().includes(keyword) ||
        (unit.registration_number?.toLowerCase().includes(keyword) ?? false) ||
        outletName.toLowerCase().includes(keyword)

      const matchesStatus = statusFilter === "ALL" || unit.status === statusFilter
      return matchesKeyword && matchesStatus
    })

    return [...filtered].sort((a, b) => {
      if (sortKey === "hour_meter") {
        const valA = a.hour_meter ?? 0
        const valB = b.hour_meter ?? 0
        return sortDirection === "asc" ? valA - valB : valB - valA
      }

      const valA = a[sortKey] ?? ""
      const valB = b[sortKey] ?? ""
      const result = valA.localeCompare(valB)
      return sortDirection === "asc" ? result : -result
    })
  }, [units, searchTerm, statusFilter, sortKey, sortDirection, outletMap])

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSearchTerm(searchInput)
  }

  function toggleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDirection((direction) => (direction === "asc" ? "desc" : "asc"))
      return
    }
    setSortKey(key)
    setSortDirection("asc")
  }

  function renderSortIcon(key: SortKey) {
    if (key !== sortKey) return null
    return sortDirection === "asc" ? <CaretUp className="size-3" /> : <CaretDown className="size-3" />
  }

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className={sectionHeroClass}>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">MASTER DATA</p>
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Jetski</h1>
            <p className="text-muted-foreground">Kelola armada jetski, status ketersediaan, dan jam mesin operasi.</p>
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
          <AlertTitle>Gagal Memuat Data Jetski</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* 5 Status Metric Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <Card className={cn(metricCardClass, "border-l-4 border-l-emerald-500")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Tersedia</CardTitle>
            <CheckCircle className="size-5 text-emerald-500" weight="duotone" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-foreground">{counts.AVAILABLE}</p>
            <p className="text-xs text-muted-foreground">Siap disewakan</p>
          </CardContent>
        </Card>

        <Card className={cn(metricCardClass, "border-l-4 border-l-amber-500")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Dipesan</CardTitle>
            <Clock className="size-5 text-amber-500" weight="duotone" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-foreground">{counts.RESERVED}</p>
            <p className="text-xs text-muted-foreground">Ada jadwal booking</p>
          </CardContent>
        </Card>

        <Card className={cn(metricCardClass, "border-l-4 border-l-sky-500")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Digunakan</CardTitle>
            <Waves className="size-5 text-sky-500" weight="duotone" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-foreground">{counts.IN_USE}</p>
            <p className="text-xs text-muted-foreground">Sedang jalan</p>
          </CardContent>
        </Card>

        <Card className={cn(metricCardClass, "border-l-4 border-l-orange-500")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Maintenance</CardTitle>
            <Wrench className="size-5 text-orange-500" weight="duotone" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-foreground">{counts.MAINTENANCE}</p>
            <p className="text-xs text-muted-foreground">Perawatan rutin</p>
          </CardContent>
        </Card>

        <Card className={cn(metricCardClass, "border-l-4 border-l-rose-500")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Out of Service</CardTitle>
            <XCircle className="size-5 text-rose-500" weight="duotone" />
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold text-foreground">{counts.OUT_OF_SERVICE}</p>
            <p className="text-xs text-muted-foreground">Rusak/tidak beroperasi</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Table Card */}
      <Card className={sectionCardClass}>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Waves className="size-5 text-orange-500" />
            <CardTitle>Daftar Armada Jetski</CardTitle>
          </div>
          <PermissionGate permission="MASTER_MANAGE">
            <CardAction>
              <Button render={<Link href="/jetski/create" />} nativeButton={false} className="bg-orange-500 text-white hover:bg-orange-600">
                <Plus className="size-4" /> Tambah Jetski
              </Button>
            </CardAction>
          </PermissionGate>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Search & Filter */}
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <form onSubmit={handleSearchSubmit} className="flex flex-1 gap-2">
              <Input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Cari nama, kode unit, atau outlet..."
                aria-label="Cari armada jetski"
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
              <SelectTrigger className="w-full md:w-48" aria-label="Filter status jetski">
                <SelectValue placeholder="Pilih status" />
              </SelectTrigger>
              <SelectContent>
                {statusFilterOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {isLoading ? (
            <p className="text-sm text-muted-foreground">Memuat armada jetski...</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <button type="button" onClick={() => toggleSort("jetski_code")} className="flex items-center gap-1">
                      Kode {renderSortIcon("jetski_code")}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button type="button" onClick={() => toggleSort("jetski_name")} className="flex items-center gap-1">
                      Nama Unit {renderSortIcon("jetski_name")}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button type="button" onClick={() => toggleSort("registration_number")} className="flex items-center gap-1">
                      No. Registrasi {renderSortIcon("registration_number")}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button type="button" onClick={() => toggleSort("hour_meter")} className="flex items-center gap-1">
                      Jam Mesin {renderSortIcon("hour_meter")}
                    </button>
                  </TableHead>
                  <TableHead>Outlet</TableHead>
                  <TableHead>
                    <button type="button" onClick={() => toggleSort("status")} className="flex items-center gap-1">
                      Status {renderSortIcon("status")}
                    </button>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleUnits.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-sm text-muted-foreground">
                      Tidak ada data jetski yang cocok.
                    </TableCell>
                  </TableRow>
                ) : (
                  visibleUnits.map((unit) => {
                    const outletName = unit.outlet_id
                      ? (outletMap.get(unit.outlet_id) ?? `Outlet #${unit.outlet_id}`)
                      : "-"

                    return (
                      <TableRow key={unit.jetski_id}>
                        <TableCell className="font-semibold text-orange-600">{unit.jetski_code}</TableCell>
                        <TableCell>{unit.jetski_name}</TableCell>
                        <TableCell>{unit.registration_number || "-"}</TableCell>
                        <TableCell>{unit.hour_meter != null ? `${Number(unit.hour_meter)} jam` : "-"}</TableCell>
                        <TableCell>{outletName}</TableCell>
                        <TableCell>
                          <StatusBadge status={statusLabels[unit.status] ?? unit.status} />
                        </TableCell>
                      </TableRow>
                    )
                  })
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
