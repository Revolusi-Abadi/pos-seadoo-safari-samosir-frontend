"use client"

import {
  ArrowClockwise,
  Buildings,
  CheckCircle,
  PencilSimple,
  Plus,
  XCircle,
} from "@phosphor-icons/react"
import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"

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
import { StatusBadge } from "@/components/ui/status-badge"
import { ApiError, getOutlets, type Outlet } from "@/lib/api-client"
import { sectionHeroClass } from "@/lib/ui-style"
import { cn } from "@/lib/utils"

const statusOptions = [
  { value: "ALL", label: "Semua Status" },
  { value: "ACTIVE", label: "Aktif" },
  { value: "INACTIVE", label: "Nonaktif" },
] as const

export default function OutletsPage() {
  const [outlets, setOutlets] = useState<Outlet[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [statusFilter, setStatusFilter] = useState<(typeof statusOptions)[number]["value"]>("ALL")

  function loadData(isManual = false) {
    setIsLoading(true)
    getOutlets()
      .then((data) => {
        setOutlets(data)
        if (isManual) {
          toast.success("Data outlet berhasil diperbarui.")
        }
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat outlet."
        toast.error(msg)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  useEffect(() => {
    loadData()
  }, [])

  const counts = useMemo(() => {
    const total = outlets.length
    const active = outlets.filter((item) => item.is_active).length
    const inactive = outlets.filter((item) => !item.is_active).length
    return { total, active, inactive }
  }, [outlets])

  const filteredOutlets = useMemo(() => {
    if (statusFilter === "ALL") return outlets
    if (statusFilter === "ACTIVE") return outlets.filter((item) => item.is_active)
    return outlets.filter((item) => !item.is_active)
  }, [outlets, statusFilter])

  const columns: ColumnDef<Outlet>[] = [
    {
      key: "outlet_code",
      header: "Kode Outlet",
      accessorKey: "outlet_code",
      sortable: true,
      className: "font-semibold text-orange-600 dark:text-orange-400 font-mono",
    },
    {
      key: "outlet_name",
      header: "Nama Outlet",
      accessorKey: "outlet_name",
      sortable: true,
      className: "font-medium text-foreground",
    },
    {
      key: "address",
      header: "Alamat",
      accessorKey: "address",
      cell: (o) => o.address || "-",
    },
    {
      key: "phone_number",
      header: "Telepon",
      accessorKey: "phone_number",
      sortable: true,
      className: "font-mono text-muted-foreground",
      cell: (o) => o.phone_number || "-",
    },
    {
      key: "is_active",
      header: "Status",
      align: "center",
      cell: (o) => <StatusBadge active={o.is_active} />,
    },
    {
      key: "action",
      header: "Aksi",
      align: "center",
      cell: (o) => (
        <PermissionGate permission="MASTER_MANAGE">
          <Button
            size="sm"
            variant="outline"
            render={<Link href={`/outlets/${o.outlet_id}/edit`} />}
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
      <div className={sectionHeroClass}>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">
              MASTER DATA
            </p>
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Outlet</h1>
            <p className="text-muted-foreground">
              Kelola cabang operasional, pos dermaga, dan lokasi rental Seadoo Safari Samosir.
            </p>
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

      <MetricCardGrid cols={3}>
        <MetricCard
          title="Total Outlet"
          value={counts.total}
          description="Semua cabang terdaftar"
          tone="neutral"
          icon={<Buildings className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Outlet Aktif"
          value={counts.active}
          description="Beroperasi normal"
          tone="emerald"
          icon={<CheckCircle className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Nonaktif"
          value={counts.inactive}
          description="Tidak aktif"
          tone="rose"
          icon={<XCircle className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
      </MetricCardGrid>

      <DataTable
        title="Daftar Outlet"
        icon={<Buildings className="size-5 text-orange-500" />}
        columns={columns}
        data={filteredOutlets}
        isLoading={isLoading}
        searchPlaceholder="Cari nama, kode, atau alamat..."
        filterSlot={
          <Select
            value={statusFilter}
            onValueChange={(val) => {
              if (val) setStatusFilter(val as (typeof statusOptions)[number]["value"])
            }}
          >
            <SelectTrigger className="w-full md:w-48" aria-label="Filter status outlet">
              <SelectValue placeholder="Pilih status" />
            </SelectTrigger>
            <SelectContent>
              {statusOptions.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        }
        actionSlot={
          <PermissionGate permission="MASTER_MANAGE">
            <Button render={<Link href="/outlets/create" />} className="bg-orange-500 text-white hover:bg-orange-600">
              <Plus className="size-4" /> Tambah Outlet
            </Button>
          </PermissionGate>
        }
      />
    </div>
  )
}
