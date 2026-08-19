"use client"

import {
  CalendarCheck,
  CaretDown,
  CaretUp,
  CheckCircle,
  Clock,
  MagnifyingGlass,
  Plus,
  Waves,
  WarningCircle,
  Wrench,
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
    const map = new Map<number, string>()
    for (const outlet of outlets) {
      map.set(outlet.outlet_id, outlet.outlet_name)
    }
    return map
  }, [outlets])

  const summary = useMemo(() => {
    return {
      available: units.filter((u) => u.status === "AVAILABLE").length,
      reserved: units.filter((u) => u.status === "RESERVED").length,
      inUse: units.filter((u) => u.status === "IN_USE").length,
      maintenance: units.filter((u) => u.status === "MAINTENANCE").length,
      outOfService: units.filter((u) => u.status === "OUT_OF_SERVICE").length,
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
        Boolean(unit.registration_number && unit.registration_number.toLowerCase().includes(keyword)) ||
        outletName.toLowerCase().includes(keyword)

      const matchesStatus = statusFilter === "ALL" || unit.status === statusFilter
      return matchesKeyword && matchesStatus
    })

    return [...filtered].sort((a, b) => {
      if (sortKey === "hour_meter") {
        const diff = Number(a.hour_meter ?? 0) - Number(b.hour_meter ?? 0)
        return sortDirection === "asc" ? diff : -diff
      }

      const valA = String(a[sortKey] ?? "").toLowerCase()
      const valB = String(b[sortKey] ?? "").toLowerCase()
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
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500">MASTER DATA</p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Jetski</h1>
        <p className="text-muted-foreground">Kelola armada jetski, status ketersediaan, dan jam mesin operasi.</p>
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
            <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <CheckCircle className="size-4" weight="duotone" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400">
              {summary.available}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Siap disewa / berlayar</p>
          </CardContent>
        </Card>

        <Card className={cn(metricCardClass, "border-l-4 border-l-sky-500")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Dipesan</CardTitle>
            <div className="flex size-8 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
              <CalendarCheck className="size-4" weight="duotone" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold tracking-tight text-sky-600 dark:text-sky-400">
              {summary.reserved}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Sudah di-booking</p>
          </CardContent>
        </Card>

        <Card className={cn(metricCardClass, "border-l-4 border-l-amber-500")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Digunakan</CardTitle>
            <div className="flex size-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Clock className="size-4" weight="duotone" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold tracking-tight text-amber-600 dark:text-amber-400">
              {summary.inUse}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Sedang di atas air</p>
          </CardContent>
        </Card>

        <Card className={cn(metricCardClass, "border-l-4 border-l-rose-500")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Maintenance</CardTitle>
            <div className="flex size-8 items-center justify-center rounded-lg bg-rose-500/10 text-rose-600 dark:text-rose-400">
              <Wrench className="size-4" weight="duotone" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold tracking-tight text-rose-600 dark:text-rose-400">
              {summary.maintenance}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Dalam servis / perbaikan</p>
          </CardContent>
        </Card>

        <Card className={cn(metricCardClass, "border-l-4 border-l-zinc-500 dark:border-l-zinc-400")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Out of Service</CardTitle>
            <div className="flex size-8 items-center justify-center rounded-lg bg-zinc-500/10 text-zinc-600 dark:text-zinc-400">
              <XCircle className="size-4" weight="duotone" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold tracking-tight text-zinc-600 dark:text-zinc-400">
              {summary.outOfService}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Tidak beroperasi</p>
          </CardContent>
        </Card>
      </div>

      <Card className={sectionCardClass}>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Waves className="size-5 text-orange-500" />
            <CardTitle>Daftar Jetski</CardTitle>
          </div>
          <CardAction>
            <Button render={<Link href="/jetski/create" />} nativeButton={false} className="bg-orange-500 text-white hover:bg-orange-600">
              <Plus className="size-4" /> Tambah Jetski
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <form onSubmit={handleSearchSubmit} className="flex flex-1 gap-2">
              <Input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Cari kode, nama, no. registrasi, atau outlet..."
                aria-label="Cari jetski"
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
