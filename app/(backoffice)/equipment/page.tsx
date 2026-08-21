"use client"

import {
  ArrowClockwise,
  CheckCircle,
  Lifebuoy,
  PencilSimple,
  Plus,
  WarningCircle,
  Wrench,
  XCircle,
} from "@phosphor-icons/react"
import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ColumnDef, DataTable } from "@/components/ui/data-table"
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { StatusBadge } from "@/components/ui/status-badge"
import { ApiError, getEquipments, type Equipment } from "@/lib/api-client"
import { getStatusBadgeClass, sectionHeroClass } from "@/lib/ui-style"
import { cn, formatRupiah } from "@/lib/utils"

const statusFilterOptions = [
  { value: "ALL", label: "Semua Status" },
  { value: "ACTIVE", label: "Aktif" },
  { value: "INACTIVE", label: "Nonaktif" },
  { value: "MAINTENANCE", label: "Perawatan" },
] as const

export default function EquipmentPage() {
  const [equipments, setEquipments] = useState<Equipment[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<(typeof statusFilterOptions)[number]["value"]>("ALL")

  function loadEquipments(isManual = false) {
    setIsLoading(true)
    setError(null)
    getEquipments()
      .then((data) => {
        setEquipments(data)
        if (isManual) {
          toast.success("Data equipment berhasil diperbarui.")
        }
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
    loadEquipments()
  }, [])

  // Stats for Metric Cards
  const stats = useMemo(() => {
    const total = equipments.length
    const active = equipments.filter((e) => e.status === "ACTIVE").length
    const inactive = equipments.filter((e) => e.status === "INACTIVE").length
    const maintenance = equipments.filter((e) => e.status === "MAINTENANCE").length
    return { total, active, inactive, maintenance }
  }, [equipments])

  // Filtered dataset
  const filteredEquipments = useMemo(() => {
    if (statusFilter === "ALL") return equipments
    return equipments.filter((e) => e.status === statusFilter)
  }, [equipments, statusFilter])

  const columns: ColumnDef<Equipment>[] = [
    {
      key: "equipment_code",
      header: "Kode Equipment",
      accessorKey: "equipment_code",
      sortable: true,
      className: "font-semibold text-orange-600 dark:text-orange-400 font-mono",
    },
    {
      key: "equipment_name",
      header: "Nama Equipment",
      accessorKey: "equipment_name",
      sortable: true,
      className: "font-medium text-foreground",
    },
    {
      key: "equipment_type",
      header: "Tipe",
      cell: (e) => (
        <span className="rounded bg-muted px-2 py-0.5 text-xs text-foreground">
          {e.equipment_type?.type_name || "-"}
        </span>
      ),
    },
    {
      key: "rental_price",
      header: "Harga Sewa",
      accessorKey: "rental_price",
      sortable: true,
      align: "right",
      className: "font-mono font-semibold text-foreground",
      cell: (e) => formatRupiah(e.rental_price),
    },
    {
      key: "uom",
      header: "Satuan (UOM)",
      cell: (e) => (
        <span className="text-muted-foreground text-xs">
          {e.uom?.uom_name || e.uom?.uom_code || "-"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      align: "center",
      cell: (e) => (
        <Badge className={getStatusBadgeClass(e.status)}>
          {e.status}
        </Badge>
      ),
    },
    {
      key: "action",
      header: "Aksi",
      align: "center",
      cell: (e) => (
        <Button
          size="sm"
          variant="outline"
          render={<Link href={`/equipment/${e.equipment_id}/edit`} />}
          className="h-8 gap-1 px-2.5 text-xs text-muted-foreground hover:text-foreground"
        >
          <PencilSimple className="size-3.5" /> Edit
        </Button>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className={sectionHeroClass}>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">
              MASTER DATA
            </p>
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Equipment</h1>
            <p className="text-muted-foreground">
              Kelola katalog perlengkapan pelampung, helm, add-on, dan peralatan pendukung penyewaan jetski.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadEquipments(true)}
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
      <MetricCardGrid cols={4}>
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
          title="Dalam Perawatan"
          value={stats.maintenance}
          description="Sedang diservis/dicek"
          tone="amber"
          icon={<Wrench className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Nonaktif"
          value={stats.inactive}
          description="Tidak disewakan"
          tone="rose"
          icon={<XCircle className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
      </MetricCardGrid>

      {/* Standardized DataTable */}
      <DataTable
        title="Daftar Equipment"
        icon={<Lifebuoy className="size-5 text-orange-500" />}
        columns={columns}
        data={filteredEquipments}
        isLoading={isLoading}
        searchPlaceholder="Cari kode, nama, atau tipe equipment..."
        filterSlot={
          <Select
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
        }
        actionSlot={
          <Button render={<Link href="/equipment/create" />} className="bg-orange-500 text-white hover:bg-orange-600">
            <Plus className="size-4" /> Tambah Equipment
          </Button>
        }
      />
    </div>
  )
}
