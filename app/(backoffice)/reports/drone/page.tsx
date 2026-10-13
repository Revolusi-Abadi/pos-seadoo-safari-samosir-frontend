"use client"

import {
  ArrowClockwise,
  Coins,
  Eye,
  FileText,
  FileXls,
  Funnel,
  Printer,
  UserCheck,
  VideoCamera,
  WarningCircle,
} from "@phosphor-icons/react"
import { useEffect, useState } from "react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { StatusBadge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ColumnDef, DataTable } from "@/components/ui/data-table"
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
import {
  getDroneReport,
  type DroneDutyDetailDTO,
  type DronePilotSummaryDTO,
  type DroneReportResponse,
} from "@/lib/api-client"
import { exportReportToExcel } from "@/lib/excel-exporter"
import { printReportDocument } from "@/lib/report-printer"
import { sectionHeroClass } from "@/lib/ui-style"
import {
  cn,
  formatRupiah,
  formatWibDate,
  formatWibDateTime,
  formatWibTime,
  getFirstDayOfCurrentMonthWibDateString,
  getTodayWibDateString,
} from "@/lib/utils"

export default function LaporanPilotDronePage() {
  const [startDate, setStartDate] = useState<string>(getFirstDayOfCurrentMonthWibDateString)
  const [endDate, setEndDate] = useState<string>(getTodayWibDateString)
  const [selectedService, setSelectedService] = useState<string>("ALL")
  const [activeTab, setActiveTab] = useState<"SUMMARY" | "DETAILS">("SUMMARY")

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [report, setReport] = useState<DroneReportResponse | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string>("")
  const [selectedPilotFilter, setSelectedPilotFilter] = useState<string>("ALL")

  function loadData(sDate: string, eDate: string, service = selectedService, isManual = false) {
    setIsLoading(true)
    setError(null)

    getDroneReport(sDate, eDate, service)
      .then((res: DroneReportResponse) => {
        setReport(res)
        setLastUpdated(
          new Date().toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        )
        if (isManual) {
          toast.success("Laporan pilot drone berhasil diperbarui.")
        }
      })
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : "Gagal memuat laporan pilot drone."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  useEffect(() => {
    loadData(startDate, endDate, selectedService)
  }, [])

  function handleDateRangeChange(start: string, end: string) {
    setStartDate(start)
    setEndDate(end)
    loadData(start, end, selectedService, false)
  }

  function handleServiceChange(newService: string) {
    setSelectedService(newService)
    loadData(startDate, endDate, newService, false)
  }

  const SERVICE_LABELS: Record<string, string> = {
    ALL: "Semua Wahana",
    JETSKI: "Dokumentasi Drone Jetski",
    PARASAILING: "Dokumentasi Drone Parasailing",
  }

  function handleExportExcel() {
    if (!report) {
      toast.error("Data laporan belum dimuat.")
      return
    }

    const serviceSuffix = selectedService !== "ALL" ? `_${selectedService}` : ""
    const serviceSubtitle = selectedService !== "ALL" ? ` - Layanan: ${SERVICE_LABELS[selectedService] || selectedService}` : ""

    exportReportToExcel({
      filename: `Laporan_Pilot_Drone_${startDate}_sd_${endDate}${serviceSuffix}`,
      title: "LAPORAN PENUGASAN & KOMISI PILOT DRONE",
      subtitle: `Rekapitulasi penugasan dan perolehan komisi pilot drone Seadoo Safari Samosir${serviceSubtitle}`,
      period: { start: startDate, end: endDate },
      sheets: [
        {
          sheetName: "Rekap Per Pilot",
          title: "REKAPITULASI PENUGASAN PER PILOT DRONE",
          kpis: [
            { label: "Total Penugasan Sesi", value: `${report.total_duties || 0} Kali Terbang` },
            { label: "Pilot Drone Aktif", value: `${report.active_pilots_count || 0} Personil` },
            { label: "Total Komisi Terakumulasi", value: formatRupiah(report.total_commission || 0) },
          ],
          headers: [
            "Nama Pilot Drone",
            "Kategori Layanan",
            "Frekuensi Bertugas (Sesi)",
            "Total Komisi (Rp)",
          ],
          rows: (report.pilot_summaries || []).map((p: DronePilotSummaryDTO) => [
            p.pilot_name,
            p.service_type === "JETSKI" ? "Drone Jetski" : "Drone Parasailing",
            p.duty_count,
            p.total_commission,
          ]),
        },
        {
          sheetName: "Rincian Transaksi",
          title: "RINCIAN PENUGASAN DOKUMENTASI DRONE PER BOOKING",
          headers: [
            "No. Booking",
            "No. Operasi",
            "Nama Pelanggan",
            "Nama Pilot Drone",
            "Jenis Layanan",
            "Paket Tarif Drone",
            "Qty Sesi",
            "Waktu Sesi",
            "Status",
            "Komisi Pilot (Rp)",
          ],
          rows: (report.duty_details || []).map((d: DroneDutyDetailDTO) => [
            d.booking_number || "-",
            d.operation_number || "-",
            d.customer_name || "-",
            d.pilot_name,
            d.service_type === "JETSKI" ? "Jetski" : "Parasailing",
            d.rate_name,
            d.quantity || 1,
            formatWibDateTime(d.duty_date),
            d.status,
            d.commission,
          ]),
        },
      ],
    })
    toast.success("File Excel berhasil diunduh.")
  }

  function handlePrintReport() {
    if (!report) {
      toast.error("Data laporan belum dimuat.")
      return
    }

    const serviceSubtitle = selectedService !== "ALL" ? ` - Layanan: ${SERVICE_LABELS[selectedService] || selectedService}` : ""

    printReportDocument({
      title: "Laporan Penugasan & Komisi Pilot Drone",
      subtitle: `Rekapitulasi penerbangan dan hak komisi kru pilot dokumentasi drone${serviceSubtitle}`,
      period: { start: startDate, end: endDate },
      orientation: "landscape",
      kpis: [
        {
          label: "Total Penerbangan",
          value: `${report.total_duties || 0} Sesi`,
          description: "Total kali terbang bertugas",
        },
        {
          label: "Pilot Aktif",
          value: `${report.active_pilots_count || 0} Pilot`,
          description: "Personil yang bertugas",
        },
        {
          label: "Total Komisi",
          value: formatRupiah(report.total_commission || 0),
          description: "Akumulasi komisi pilot",
        },
      ],
      sections: [
        {
          title: "Rekapitulasi Penugasan Pilot Drone",
          headers: ["Nama Pilot Drone", "Kategori Layanan", "Frekuensi Bertugas", "Total Komisi"],
          rows: (report.pilot_summaries || []).map((p: DronePilotSummaryDTO) => [
            p.pilot_name,
            p.service_type === "JETSKI" ? "Drone Jetski" : "Drone Parasailing",
            `${p.duty_count} Kali`,
            formatRupiah(p.total_commission),
          ]),
          alignments: ["left", "center", "center", "right"],
        },
      ],
    })
  }

  // Filter rincian jika ada pilihan pilot tertentu
  const filteredDetails = (report?.duty_details || []).filter((d: DroneDutyDetailDTO) => {
    if (selectedPilotFilter !== "ALL" && d.pilot_name !== selectedPilotFilter) {
      return false
    }
    return true
  })

  // List unik nama pilot untuk dropdown filter
  const uniquePilotNames: string[] = Array.from(
    new Set((report?.pilot_summaries || []).map((p: DronePilotSummaryDTO) => p.pilot_name))
  )

  // Kolom Tabel Rekapitulasi per Pilot Drone
  const summaryColumns: ColumnDef<DronePilotSummaryDTO>[] = [
    {
      key: "index",
      header: "No.",
      cell: (_item, index) => (
        <span className="font-mono text-xs text-muted-foreground">{index + 1}</span>
      ),
      align: "center",
      className: "w-12 text-center",
    },
    {
      key: "pilot_name",
      header: "Nama Pilot Drone",
      accessorKey: "pilot_name",
      sortable: true,
      cell: (item) => (
        <div className="flex items-center gap-2">
          <div className="size-7 rounded-full bg-sky-500/10 text-sky-600 dark:text-sky-400 flex items-center justify-center font-bold text-xs">
            {item.pilot_name.slice(0, 1).toUpperCase()}
          </div>
          <span className="font-semibold text-foreground text-xs">{item.pilot_name}</span>
        </div>
      ),
    },
    {
      key: "service_type",
      header: "Layanan Wahana",
      accessorKey: "service_type",
      sortable: true,
      cell: (item) => (
        <span
          className={cn(
            "inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold tracking-wide uppercase",
            item.service_type === "JETSKI"
              ? "bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/30"
              : "bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/30"
          )}
        >
          {item.service_type === "JETSKI" ? "Drone Jetski" : "Drone Parasailing"}
        </span>
      ),
    },
    {
      key: "duty_count",
      header: "Frekuensi Bertugas",
      accessorKey: "duty_count",
      sortable: true,
      align: "center",
      className: "text-center",
      cell: (item) => (
        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold font-mono bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20">
          {item.duty_count} Kali Bertugas
        </span>
      ),
    },
    {
      key: "total_commission",
      header: "Total Komisi",
      accessorKey: "total_commission",
      sortable: true,
      align: "right",
      className: "text-right font-mono font-bold text-emerald-600 dark:text-emerald-400 text-xs whitespace-nowrap",
      cell: (item) => formatRupiah(item.total_commission),
    },
    {
      key: "action",
      header: "Aksi",
      align: "center",
      className: "w-28 text-center",
      cell: (item) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setSelectedPilotFilter(item.pilot_name)
            setActiveTab("DETAILS")
          }}
          className="text-[11px] h-7 px-2.5 hover:bg-muted font-medium"
        >
          Lihat Sesi
        </Button>
      ),
    },
  ]

  // Kolom Tabel Rincian Booking
  const detailColumns: ColumnDef<DroneDutyDetailDTO>[] = [
    {
      key: "booking_number",
      header: "No. Booking",
      accessorKey: "booking_number",
      sortable: true,
      className: "font-mono font-semibold text-orange-600 dark:text-orange-400 text-xs whitespace-nowrap",
    },
    {
      key: "customer_name",
      header: "Pelanggan",
      sortable: true,
      cell: (item) => <span className="font-medium text-foreground text-xs">{item.customer_name}</span>,
    },
    {
      key: "pilot_name",
      header: "Pilot Drone",
      sortable: true,
      cell: (item) => (
        <span className="font-semibold text-sky-600 dark:text-sky-400 text-xs">
          {item.pilot_name}
        </span>
      ),
    },
    {
      key: "service_type",
      header: "Layanan",
      sortable: true,
      cell: (item) => (
        <span
          className={cn(
            "inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold tracking-wide uppercase",
            item.service_type === "JETSKI"
              ? "bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/30"
              : "bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/30"
          )}
        >
          {item.service_type === "JETSKI" ? "Drone Jetski" : "Drone Parasailing"}
        </span>
      ),
    },
    {
      key: "rate_name",
      header: "Paket Drone",
      sortable: true,
      cell: (item) => <span className="text-xs text-muted-foreground">{item.rate_name}</span>,
    },
    {
      key: "quantity",
      header: "Kuantitas",
      accessorKey: "quantity",
      sortable: true,
      align: "center",
      className: "text-center",
      cell: (item) => (
        <span className="font-mono font-medium text-xs text-foreground">
          {item.quantity || 1} Sesi
        </span>
      ),
    },
    {
      key: "duty_date",
      header: "Waktu Sesi",
      sortable: true,
      cell: (item) => (
        <div className="text-xs space-y-0.5">
          <span className="block font-medium text-foreground">{formatWibDate(item.duty_date)}</span>
          <span className="block text-[11px] text-muted-foreground font-mono">{formatWibTime(item.duty_date)} WIB</span>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      accessorKey: "status",
      sortable: true,
      cell: (item) => <StatusBadge status={item.status} />,
    },
    {
      key: "delivery_status",
      header: "Bukti Kirim",
      sortable: true,
      align: "center",
      cell: (item) => {
        if (item.delivery_status === "DELIVERED") {
          return (
            <div className="inline-flex flex-col items-center gap-1">
              {item.proof_file_path ? (
                <a
                  href={item.proof_file_path}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30 hover:underline"
                >
                  <Eye className="size-3" /> Terkirim
                </a>
              ) : (
                <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30">
                  Terkirim
                </span>
              )}
              {item.cloud_link && (
                <a
                  href={item.cloud_link}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[9px] text-blue-600 dark:text-blue-400 hover:underline"
                >
                  Link Cloud
                </a>
              )}
            </div>
          )
        }
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/30">
            Belum Upload
          </span>
        )
      },
    },
    {
      key: "commission",
      header: "Komisi Pilot",
      accessorKey: "commission",
      sortable: true,
      align: "right",
      className: "text-right font-mono font-bold text-emerald-600 dark:text-emerald-400 text-xs whitespace-nowrap",
      cell: (item) => formatRupiah(item.commission),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className={sectionHeroClass}>
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">
                Reporting & Kru
              </span>
            </div>
            <h1 className="text-2xl font-bold font-heading tracking-tight text-foreground md:text-3xl mt-1">
              Laporan Penugasan & Komisi Pilot Drone
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Rekapitulasi frekuensi bertugas pilot drone di setiap booking beserta perolehan komisi.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadData(startDate, endDate, selectedService, true)}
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
              disabled={isLoading || !report}
              className="gap-1.5"
            >
              <FileXls className="size-4 text-emerald-600 dark:text-emerald-400" /> Export Excel
            </Button>
            <Button
              onClick={handlePrintReport}
              variant="outline"
              size="sm"
              disabled={isLoading || !report}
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
          title="Total Tugas Terbang"
          value={`${report?.total_duties ?? 0} Sesi`}
          description="Total frekuensi drone diterbangkan"
          tone="blue"
          icon={<VideoCamera className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Pilot Drone Bertugas"
          value={`${report?.active_pilots_count ?? 0} Personil`}
          description="Kru pilot yang aktif bertugas"
          tone="purple"
          icon={<UserCheck className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Total Komisi Terakumulasi"
          value={formatRupiah(report?.total_commission ?? 0)}
          description="Total hak komisi seluruh pilot"
          tone="emerald"
          icon={<Coins className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
      </MetricCardGrid>

      {/* Tab Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-1.5 p-1 bg-muted/60 rounded-xl border border-border/60">
          <button
            type="button"
            onClick={() => setActiveTab("SUMMARY")}
            className={cn(
              "px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-1.5",
              activeTab === "SUMMARY"
                ? "bg-background text-foreground shadow-xs font-bold"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <UserCheck className="size-3.5" />
            <span>Rekapitulasi per Pilot ({report?.pilot_summaries?.length ?? 0})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("DETAILS")}
            className={cn(
              "px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer flex items-center gap-1.5",
              activeTab === "DETAILS"
                ? "bg-background text-foreground shadow-xs font-bold"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <FileText className="size-3.5" />
            <span>Log Rincian Booking ({report?.duty_details?.length ?? 0})</span>
          </button>
        </div>
      </div>

      {/* VIEW 1: REKAPITULASI PER PILOT DRONE MENGGUNAKAN DATATABLE */}
      {activeTab === "SUMMARY" && (
        <DataTable
          title="Rekapitulasi Penugasan & Komisi per Pilot Drone"
          description="Rangkuman frekuensi setiap pilot drone bertugas dan total akumulasi perolehan komisi."
          lastUpdated={lastUpdated}
          icon={<UserCheck className="size-5 text-orange-500" />}
          data={report?.pilot_summaries ?? []}
          columns={summaryColumns}
          isLoading={isLoading}
          showDateFilter
          startDate={startDate}
          endDate={endDate}
          onDateRangeChange={handleDateRangeChange}
          filters={[
            {
              key: "service",
              label: "Layanan Wahana",
              icon: <Funnel className="size-3.5 text-orange-500" />,
              value: selectedService,
              onChange: handleServiceChange,
              width: "w-48",
              options: [
                { label: "Semua Wahana", value: "ALL" },
                { label: "Drone Jetski", value: "JETSKI" },
                { label: "Drone Parasailing", value: "PARASAILING" },
              ],
            },
          ]}
          onResetFilters={() => {
            setSelectedService("ALL")
            loadData(startDate, endDate, "ALL", false)
          }}
          searchPlaceholder="Cari nama pilot drone..."
          searchableKey={(item) => `${item.pilot_name} ${item.service_type}`}
          getRowKey={(item) => `${item.pilot_id}_${item.service_type}`}
          emptyTitle="Tidak Ada Penugasan Pilot Drone"
          emptyDescription="Tidak ada data penugasan pilot drone yang tercatat pada rentang tanggal atau layanan yang dipilih."
        />
      )}

      {/* VIEW 2: LOG RINCIAN SETIAP BOOKING MENGGUNAKAN DATATABLE */}
      {activeTab === "DETAILS" && (
        <DataTable
          title="Rincian Sesi Penugasan Drone per Booking"
          description="Log detail setiap sesi booking yang menyertakan dokumentasi terbang pilot drone."
          lastUpdated={lastUpdated}
          icon={<FileText className="size-5 text-orange-500" />}
          data={filteredDetails}
          columns={detailColumns}
          isLoading={isLoading}
          showDateFilter
          startDate={startDate}
          endDate={endDate}
          onDateRangeChange={handleDateRangeChange}
          filters={[
            {
              key: "service",
              label: "Layanan Wahana",
              icon: <Funnel className="size-3.5 text-orange-500" />,
              value: selectedService,
              onChange: handleServiceChange,
              width: "w-48",
              options: [
                { label: "Semua Wahana", value: "ALL" },
                { label: "Drone Jetski", value: "JETSKI" },
                { label: "Drone Parasailing", value: "PARASAILING" },
              ],
            },
            ...(uniquePilotNames.length > 0
              ? [
                  {
                    key: "pilot",
                    label: "Pilot Drone",
                    icon: <UserCheck className="size-3.5 text-sky-500" />,
                    value: selectedPilotFilter,
                    onChange: (val: string) => setSelectedPilotFilter(val),
                    width: "w-48",
                    options: [
                      { label: "Semua Pilot", value: "ALL" },
                      ...uniquePilotNames.map((name: string) => ({
                        label: name,
                        value: name,
                      })),
                    ],
                  },
                ]
              : []),
          ]}
          onResetFilters={() => {
            setSelectedService("ALL")
            setSelectedPilotFilter("ALL")
            loadData(startDate, endDate, "ALL", false)
          }}
          searchPlaceholder="Cari nomor booking, pilot, atau nama pelanggan..."
          searchableKey={(item) =>
            `${item.booking_number} ${item.operation_number} ${item.customer_name} ${item.pilot_name} ${item.rate_name}`
          }
          getRowKey={(item) => item.duty_id || `${item.booking_number}_${item.operation_number}`}
          emptyTitle="Tidak Ada Sesi Drone"
          emptyDescription="Tidak ada penugasan dokumentasi drone tercatat pada periode atau filter yang dipilih."
        />
      )}
    </div>
  )
}
