"use client"

import {
  ArrowClockwise,
  CheckCircle,
  Clock,
  PencilSimple,
  Prohibit,
  Plus,
  Waves,
  WarningCircle,
  Wrench,
} from "@phosphor-icons/react"
import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ColumnDef, DataTable } from "@/components/ui/data-table"
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
import { PermissionGate } from "@/components/permission-gate"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  ApiError,
  getJetskis,
  getOutlets,
  type Jetski,
  type Outlet,
} from "@/lib/api-client"
import { getStatusBadgeClass, sectionHeroClass } from "@/lib/ui-style"
import { cn } from "@/lib/utils"

const statusLabels: Record<string, string> = {
  AVAILABLE: "Tersedia",
  RESERVED: "Dipesan",
  IN_USE: "Digunakan",
  MAINTENANCE: "Maintenance",
  OUT_OF_SERVICE: "Tidak Aktif",
}

const statusFilterOptions = [
  { value: "ALL", label: "Semua Status" },
  { value: "AVAILABLE", label: "Tersedia" },
  { value: "RESERVED", label: "Dipesan" },
  { value: "IN_USE", label: "Digunakan" },
  { value: "MAINTENANCE", label: "Maintenance" },
  { value: "OUT_OF_SERVICE", label: "Tidak Aktif" },
] as const

export default function JetskiPage() {
  const [units, setUnits] = useState<Jetski[]>([])
  const [outlets, setOutlets] = useState<Outlet[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<(typeof statusFilterOptions)[number]["value"]>("ALL")

  function loadData(isManual = false) {
    setIsLoading(true)
    setError(null)

    Promise.all([getJetskis(), getOutlets()])
      .then(([jetskiData, outletData]) => {
        setUnits(jetskiData)
        setOutlets(outletData)
        if (isManual) {
          toast.success("Data armada jetski berhasil diperbarui.")
        }
      })
      .catch((requestError) => {
        const msg = requestError instanceof ApiError ? requestError.message : "Gagal memuat data armada jetski."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => setIsLoading(false))
  }

  useEffect(() => {
    loadData()
  }, [])

  const outletMap = useMemo(() => {
    const map = new Map<number, string>()
    outlets.forEach((o) => map.set(o.outlet_id, o.outlet_name))
    return map
  }, [outlets])

  const counts = useMemo(() => {
    const map: Record<string, number> = {
      AVAILABLE: 0,
      RESERVED: 0,
      IN_USE: 0,
      MAINTENANCE: 0,
      OUT_OF_SERVICE: 0,
    }
    units.forEach((u) => {
      if (map[u.status] !== undefined) map[u.status]++
    })
    return map
  }, [units])

  const filteredUnits = useMemo(() => {
    if (statusFilter === "ALL") return units
    return units.filter((unit) => unit.status === statusFilter)
  }, [units, statusFilter])

  const columns: ColumnDef<Jetski>[] = [
    {
      key: "jetski_code",
      header: "Kode Unit",
      accessorKey: "jetski_code",
      sortable: true,
      className: "font-semibold text-orange-600 dark:text-orange-400 font-mono",
    },
    {
      key: "jetski_name",
      header: "Nama Unit / Model",
      accessorKey: "jetski_name",
      sortable: true,
      className: "font-medium text-foreground",
    },
    {
      key: "registration_number",
      header: "No. Registrasi / Lambung",
      accessorKey: "registration_number",
      sortable: true,
      className: "font-mono text-muted-foreground",
      cell: (j) => j.registration_number || "-",
    },
    {
      key: "hour_meter",
      header: "Jam Mesin (HM)",
      accessorKey: "hour_meter",
      sortable: true,
      align: "right",
      className: "font-mono text-foreground font-semibold",
      cell: (j) => (j.hour_meter != null ? `${Number(j.hour_meter)} jam` : "-"),
    },
    {
      key: "outlet_id",
      header: "Pos Dermaga / Outlet",
      cell: (j) => (j.outlet_id ? outletMap.get(j.outlet_id) ?? `Outlet #${j.outlet_id}` : "-"),
    },
    {
      key: "status",
      header: "Status Kesiapan",
      align: "center",
      cell: (j) => (
        <Badge className={getStatusBadgeClass(j.status)}>
          {statusLabels[j.status] ?? j.status}
        </Badge>
      ),
    },
    {
      key: "action",
      header: "Aksi",
      align: "center",
      cell: (j) => (
        <PermissionGate permission="MASTER_MANAGE">
          <Button
            size="sm"
            variant="outline"
            render={<Link href={`/jetski/${j.jetski_id}/edit`} />}
            className="h-8 gap-1 px-2.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <PencilSimple className="size-3.5" /> Edit
          </Button>
        </PermissionGate>
      ),
    },
  ]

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
              onClick={() => loadData(true)}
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
      <MetricCardGrid cols={5}>
        <MetricCard
          title="Tersedia"
          value={counts.AVAILABLE}
          description="Siap disewakan"
          tone="emerald"
          icon={<CheckCircle className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Dipesan"
          value={counts.RESERVED}
          description="Ada jadwal booking"
          tone="amber"
          icon={<Clock className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Digunakan"
          value={counts.IN_USE}
          description="Sedang jalan"
          tone="sky"
          icon={<Waves className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Maintenance"
          value={counts.MAINTENANCE}
          description="Perawatan rutin"
          tone="orange"
          icon={<Wrench className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Tidak Aktif"
          value={counts.OUT_OF_SERVICE}
          description="Nonaktif / Rusak"
          tone="rose"
          icon={<Prohibit className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
      </MetricCardGrid>

      <DataTable
        title="Daftar Armada Jetski"
        icon={<Waves className="size-5 text-orange-500" />}
        columns={columns}
        data={filteredUnits}
        isLoading={isLoading}
        searchPlaceholder="Cari kode, nama model, atau no. lambung..."
        filterSlot={
          <Select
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
        }
        actionSlot={
          <PermissionGate permission="OPERATION_EXECUTE">
            <Button render={<Link href="/jetski/create" />} className="bg-orange-500 text-white hover:bg-orange-600">
              <Plus className="size-4" /> Tambah Jetski
            </Button>
          </PermissionGate>
        }
      />
    </div>
  )
}
