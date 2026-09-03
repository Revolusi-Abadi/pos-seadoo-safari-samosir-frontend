"use client"

import {
  ArrowClockwise,
  Drop,
  FileXls,
  Printer,
  WarningCircle,
  Waves,
} from "@phosphor-icons/react"
import { useEffect, useState } from "react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { ColumnDef, DataTable } from "@/components/ui/data-table"
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
import { ApiError, getFuelReport, type FuelJetskiSummary } from "@/lib/api-client"
import { exportReportToExcel } from "@/lib/excel-exporter"
import { printReportDocument } from "@/lib/report-printer"
import { sectionHeroClass } from "@/lib/ui-style"
import { cn, formatRupiah, getFirstDayOfCurrentMonthWibDateString, getTodayWibDateString } from "@/lib/utils"

export default function LaporanBBMPage() {
  const [startDate, setStartDate] = useState<string>(getFirstDayOfCurrentMonthWibDateString)
  const [endDate, setEndDate] = useState<string>(getTodayWibDateString)

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<FuelJetskiSummary[]>([])
  const [lastUpdated, setLastUpdated] = useState<string>("")

  function loadData(sDate: string, eDate: string, isManual = false) {
    setIsLoading(true)
    setError(null)

    getFuelReport(sDate, eDate)
      .then((res) => {
        setData(res)
        setLastUpdated(
          new Date().toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        )
        if (isManual) {
          toast.success("Laporan BBM berhasil diperbarui.")
        }
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat laporan BBM."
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

  const totalFuelAdded = data.reduce((acc, curr) => acc + (curr.total_fuel_added || 0), 0)
  const totalFuelUsed = data.reduce((acc, curr) => acc + (curr.total_fuel_used || 0), 0)
  const totalFuelCost = data.reduce((acc, curr) => acc + (curr.total_fuel_cost || 0), 0)

  function handleExportExcel() {
    if (data.length === 0) {
      toast.error("Data laporan belum tersedia.")
      return
    }

    exportReportToExcel({
      filename: `Laporan_Konsumsi_BBM_${startDate}_sd_${endDate}`,
      title: "LAPORAN KONSUMSI BBM & BAHAN BAKAR",
      subtitle: "Pemantauan pengisian bensin, total liter yang terpakai, dan estimasi biaya bahan bakar",
      period: { start: startDate, end: endDate },
      kpis: [
        { label: "Total Unit Terdata", value: `${data.length} Jetski` },
        { label: "Total BBM Diisi", value: `${totalFuelAdded.toFixed(1)} Liter` },
        { label: "Total BBM Terpakai", value: `${totalFuelUsed.toFixed(1)} Liter` },
        { label: "Total Biaya BBM", value: formatRupiah(totalFuelCost) },
      ],
      sheetName: "Konsumsi BBM",
      headers: [
        "Kode Unit",
        "Nama Armada",
        "Total BBM Diisi (Liter)",
        "BBM Terpakai Operasi (Liter)",
        "Konsumsi Operasi (Liter)",
        "Estimasi Biaya BBM (Rp)",
      ],
      rows: data.map((j) => [
        j.jetski_code,
        j.jetski_name,
        Number((j.total_fuel_added || 0).toFixed(1)),
        Number((j.total_fuel_used || 0).toFixed(1)),
        Number((j.operation_total_consumption || 0).toFixed(1)),
        j.total_fuel_cost || 0,
      ]),
    })
    toast.success("File Excel berhasil diunduh.")
  }

  const columns: ColumnDef<FuelJetskiSummary>[] = [
    {
      key: "jetski_code",
      header: "Kode Armada",
      accessorKey: "jetski_code",
      sortable: true,
      className: "font-mono font-semibold text-orange-600 dark:text-orange-400",
    },
    {
      key: "jetski_name",
      header: "Nama Unit Jetski",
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
      key: "total_fuel_added",
      header: "BBM Diisi (L)",
      align: "right",
      sortable: true,
      cell: (item) => (
        <span className="font-mono font-semibold text-foreground">
          {(item.total_fuel_added || 0).toFixed(1)} L
        </span>
      ),
    },
    {
      key: "total_fuel_used",
      header: "BBM Terpakai (L)",
      align: "right",
      sortable: true,
      cell: (item) => (
        <span className="font-mono font-medium text-amber-600 dark:text-amber-400">
          {(item.total_fuel_used || 0).toFixed(1)} L
        </span>
      ),
    },
    {
      key: "operation_total_consumption",
      header: "Konsumsi Operasi (L)",
      align: "right",
      sortable: true,
      cell: (item) => (
        <span className="font-mono text-muted-foreground">
          {(item.operation_total_consumption || 0).toFixed(1)} L
        </span>
      ),
    },
    {
      key: "total_fuel_cost",
      header: "Estimasi Biaya BBM",
      align: "right",
      sortable: true,
      cell: (item) => (
        <span className="font-mono font-medium text-foreground">
          {formatRupiah(item.total_fuel_cost || 0)}
        </span>
      ),
    },
  ]

  function handlePrintReport() {
    if (data.length === 0) {
      toast.error("Data laporan belum tersedia.")
      return
    }

    const totalAdded = data.reduce((acc, curr) => acc + (curr.total_fuel_added || 0), 0)
    const totalUsed = data.reduce((acc, curr) => acc + (curr.total_fuel_used || curr.operation_total_consumption || 0), 0)
    const totalCost = data.reduce((acc, curr) => acc + (curr.total_fuel_cost || 0), 0)

    printReportDocument({
      title: "Laporan BBM & Bahan Bakar",
      subtitle: "Pemantauan pengisian bensin, total liter yang terpakai, dan estimasi biaya bahan bakar",
      period: { start: startDate, end: endDate },
      kpis: [
        {
          label: "Total Unit Terdata",
          value: `${data.length} Jetski`,
          description: "Armada yang beroperasi",
        },
        {
          label: "Total BBM Diisi",
          value: `${totalAdded.toFixed(1)} Liter`,
          description: "Bensin masuk ke tangki",
        },
        {
          label: "Total BBM Terpakai",
          value: `${totalUsed.toFixed(1)} Liter`,
          description: "Konsumsi mesin jetski",
        },
        {
          label: "Estimasi Biaya BBM",
          value: formatRupiah(totalCost),
          description: "Akumulasi biaya bensin",
        },
      ],
      sections: [
        {
          title: "Ringkasan Konsumsi BBM per Unit Jetski",
          headers: ["Kode Unit", "Nama Armada", "Total Diisi", "Terpakai (Rental)", "Total Konsumsi", "Estimasi Biaya"],
          rows: data.map((j) => [
            j.jetski_code,
            j.jetski_name,
            `${(j.total_fuel_added || 0).toFixed(1)} L`,
            `${(j.total_fuel_used || 0).toFixed(1)} L`,
            `${(j.operation_total_consumption || 0).toFixed(1)} L`,
            formatRupiah(j.total_fuel_cost || 0),
          ]),
          alignments: ["left", "left", "right", "right", "right", "right"],
        },
      ],
    })
  }

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className={sectionHeroClass}>
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">LAPORAN & AUDIT</p>
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Laporan BBM & Bahan Bakar</h1>
            <p className="text-muted-foreground">
              Pemantauan pengisian bensin, total liter yang terpakai, dan estimasi biaya bahan bakar per unit armada.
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
              onClick={handleExportExcel}
              variant="outline"
              size="sm"
              disabled={isLoading || data.length === 0}
              className="gap-1.5 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
            >
              <FileXls className="size-4" /> Export Excel
            </Button>
            <Button
              onClick={handlePrintReport}
              variant="outline"
              size="sm"
              disabled={isLoading || data.length === 0}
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
          title="Total Pengisian BBM"
          value={`${totalFuelAdded.toFixed(1)} L`}
          description="Total liter bensin diisi"
          tone="orange"
          icon={<Drop className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Total BBM Terpakai"
          value={`${totalFuelUsed.toFixed(1)} L`}
          description="Bensin terpakai berlayar"
          tone="amber"
          icon={<Drop className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Total Biaya BBM"
          value={formatRupiah(totalFuelCost)}
          description="Akumulasi biaya bensin"
          tone="emerald"
          icon={<Drop className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
      </MetricCardGrid>

      {/* Data Table dengan Built-in Date Range Filter */}
      <DataTable
        title="Daftar Konsumsi BBM per Unit Jetski"
        lastUpdated={lastUpdated}
        icon={<Drop className="size-5 text-orange-500" />}
        data={data}
        columns={columns}
        isLoading={isLoading}
        showDateFilter
        startDate={startDate}
        endDate={endDate}
        onDateRangeChange={handleDateRangeChange}
        searchPlaceholder="Cari kode atau nama jetski..."
        searchableKey={(item) => `${item.jetski_code} ${item.jetski_name}`}
        emptyTitle="Belum Ada Transaksi BBM"
        emptyDescription="Tidak ada catatan pengisian bensin armada jetski pada rentang tanggal ini."
      />
    </div>
  )
}
