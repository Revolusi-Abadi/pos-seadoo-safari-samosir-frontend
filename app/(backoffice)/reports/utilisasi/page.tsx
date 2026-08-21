"use client"

import {
  ArrowClockwise,
  Gauge,
  Printer,
  WarningCircle,
  Waves,
} from "@phosphor-icons/react"
import { useEffect, useState } from "react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { StatusBadge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ColumnDef, DataTable } from "@/components/ui/data-table"
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
import { ApiError, getUtilizationReport, type JetskiUtilizationDTO } from "@/lib/api-client"
import { sectionHeroClass } from "@/lib/ui-style"
import { cn } from "@/lib/utils"

export default function LaporanUtilisasiPage() {
  const [startDate, setStartDate] = useState<string>(() => {
    const d = new Date()
    d.setDate(1)
    return d.toISOString().split("T")[0]
  })
  const [endDate, setEndDate] = useState<string>(() => {
    return new Date().toISOString().split("T")[0]
  })

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<JetskiUtilizationDTO[]>([])
  const [lastUpdated, setLastUpdated] = useState<string>("")

  function loadData(sDate: string, eDate: string, silent = false) {
    if (!silent) setIsLoading(true)
    setError(null)

    getUtilizationReport(sDate, eDate)
      .then((res) => {
        setData(res)
        setLastUpdated(
          new Date().toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        )
        if (silent) {
          toast.success("Laporan utilisasi jetski berhasil diperbarui.")
        }
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat laporan utilisasi jetski."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  useEffect(() => {
    loadData(startDate, endDate)
  }, [])

  function handleDateRangeChange(start: string, end: string) {
    setStartDate(start)
    setEndDate(end)
    loadData(start, end, false)
  }

  const totalRentals = data.reduce((acc, curr) => acc + (curr.total_rentals || 0), 0)
  const totalMinutes = data.reduce((acc, curr) => acc + (curr.total_duration_minutes || 0), 0)
  const totalEngineHours = data.reduce((acc, curr) => acc + (curr.total_engine_hours_used || 0), 0)

  const columns: ColumnDef<JetskiUtilizationDTO>[] = [
    {
      key: "jetski_code",
      header: "Kode Armada",
      accessorKey: "jetski_code",
      sortable: true,
      className: "font-mono font-semibold text-orange-600 dark:text-orange-400",
    },
    {
      key: "jetski_name",
      header: "Nama Unit",
      accessorKey: "jetski_name",
      sortable: true,
      cell: (item) => (
        <div className="flex items-center gap-1.5 font-medium text-foreground">
          <Waves className="size-4 text-orange-500" />
          <span>{item.jetski_name}</span>
        </div>
      ),
    },
    {
      key: "current_status",
      header: "Status Terkini",
      align: "center",
      sortable: true,
      cell: (item) => <StatusBadge status={item.current_status} />,
    },
    {
      key: "current_hour_meter",
      header: "Hour Meter",
      align: "right",
      sortable: true,
      cell: (item) => <span className="font-mono text-xs">{item.current_hour_meter?.toFixed(1) ?? 0} Jam</span>,
    },
    {
      key: "total_rentals",
      header: "Total Sewa",
      align: "center",
      sortable: true,
      cell: (item) => <span className="font-semibold text-foreground">{item.total_rentals}x</span>,
    },
    {
      key: "total_duration_minutes",
      header: "Total Durasi Operasi",
      align: "right",
      sortable: true,
      cell: (item) => (
        <span className="font-mono font-medium text-foreground">
          {item.total_duration_minutes} Menit ({(item.total_duration_minutes / 60).toFixed(1)} Jam)
        </span>
      ),
    },
    {
      key: "total_engine_hours_used",
      header: "Jam Mesin Terpakai",
      align: "right",
      sortable: true,
      cell: (item) => (
        <span className="font-semibold text-emerald-600 dark:text-emerald-400">
          {(item.total_engine_hours_used || 0).toFixed(1)} Jam
        </span>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className={sectionHeroClass}>
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">LAPORAN & AUDIT</p>
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Laporan Utilisasi Armada Jetski</h1>
            <p className="text-muted-foreground">
              Evaluasi produktivitas unit armada, total sewa, durasi operasional, dan jam mesin (hour meter).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadData(startDate, endDate, true)}
              disabled={isLoading}
              className="gap-1.5"
            >
              <ArrowClockwise className={cn("size-4", isLoading && "animate-spin")} />
              Segarkan
            </Button>
            <Button
              onClick={() => window.print()}
              variant="outline"
              size="sm"
              className="gap-1.5"
            >
              <Printer className="size-4" /> Cetak Laporan
            </Button>
          </div>
        </div>
      </div>

      {error ? (
        <Alert variant="destructive">
          <WarningCircle className="size-5" weight="fill" />
          <AlertTitle>Gagal Memuat Laporan</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* KPI Cards */}
      <MetricCardGrid cols={3}>
        <MetricCard
          title="Total Transaksi Sewa"
          value={`${totalRentals} Kali`}
          description="Akumulasi trip armada aktif"
          tone="orange"
          icon={<Gauge className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Total Jam Beroperasi"
          value={`${(totalMinutes / 60).toFixed(1)} Jam`}
          description={`${totalMinutes} menit durasi operasi`}
          tone="emerald"
          icon={<Gauge className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Total Jam Mesin"
          value={`${totalEngineHours.toFixed(1)} Jam`}
          description="Total akumulasi engine hours"
          tone="blue"
          icon={<Gauge className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
      </MetricCardGrid>

      {/* Data Table dengan Built-in Date Range Filter */}
      <DataTable
        title="Daftar Produktivitas & Utilisasi Jetski"
        lastUpdated={lastUpdated}
        icon={<Gauge className="size-5 text-orange-500" />}
        data={data}
        columns={columns}
        isLoading={isLoading}
        showDateFilter
        startDate={startDate}
        endDate={endDate}
        onDateRangeChange={handleDateRangeChange}
        searchPlaceholder="Cari kode atau nama jetski..."
        searchableKey={(item) => `${item.jetski_code} ${item.jetski_name}`}
        emptyTitle="Belum Ada Rekapitulasi Utilisasi"
        emptyDescription="Belum ada catatan aktivitas rental armada jetski pada rentang tanggal ini."
      />
    </div>
  )
}
