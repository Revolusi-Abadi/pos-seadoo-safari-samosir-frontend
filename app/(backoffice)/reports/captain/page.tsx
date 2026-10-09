"use client"

import {
  ArrowClockwise,
  Clock,
  FileText,
  FileXls,
  Funnel,
  Parachute,
  Printer,
  SteeringWheel,
  Users,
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
import {
  getCaptainReport,
  type CaptainDutyDetailDTO,
  type CaptainReportResponse,
  type CaptainSummaryDTO,
} from "@/lib/api-client"
import { exportReportToExcel } from "@/lib/excel-exporter"
import { printReportDocument } from "@/lib/report-printer"
import { sectionHeroClass } from "@/lib/ui-style"
import {
  cn,
  formatWibDate,
  formatWibDateTime,
  formatWibTime,
  getFirstDayOfCurrentMonthWibDateString,
  getTodayWibDateString,
} from "@/lib/utils"

export default function LaporanKinerjaKaptenPage() {
  const [startDate, setStartDate] = useState<string>(getFirstDayOfCurrentMonthWibDateString)
  const [endDate, setEndDate] = useState<string>(getTodayWibDateString)
  const [selectedService, setSelectedService] = useState<"ALL" | "JETSKI" | "PARASAILING">("ALL")
  const [selectedCaptainFilter, setSelectedCaptainFilter] = useState<string>("ALL")
  const [activeTab, setActiveTab] = useState<"SUMMARY" | "DETAILS">("SUMMARY")

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [report, setReport] = useState<CaptainReportResponse | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string>("")

  function loadData(
    sDate: string,
    eDate: string,
    service: "ALL" | "JETSKI" | "PARASAILING" = selectedService,
    captainId = selectedCaptainFilter,
    isManual = false
  ) {
    setIsLoading(true)
    setError(null)

    getCaptainReport({
      date_from: sDate,
      date_to: eDate,
      service_type: service,
      captain_id: captainId,
    })
      .then((res: CaptainReportResponse) => {
        setReport(res)
        setLastUpdated(
          new Date().toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        )
        if (isManual) {
          toast.success("Laporan kinerja kapten berhasil diperbarui.")
        }
      })
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : "Gagal memuat laporan kinerja kapten."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  useEffect(() => {
    loadData(startDate, endDate, selectedService, selectedCaptainFilter)
  }, [])

  function handleDateRangeChange(start: string, end: string) {
    setStartDate(start)
    setEndDate(end)
    loadData(start, end, selectedService, selectedCaptainFilter, false)
  }

  function handleServiceChange(newService: string) {
    const val = newService as "ALL" | "JETSKI" | "PARASAILING"
    setSelectedService(val)
    loadData(startDate, endDate, val, selectedCaptainFilter, false)
  }

  function handleCaptainFilterChange(captainId: string) {
    setSelectedCaptainFilter(captainId)
    loadData(startDate, endDate, selectedService, captainId, false)
  }

  const SERVICE_LABELS: Record<string, string> = {
    ALL: "Semua Kategori Kapten",
    JETSKI: "Kapten Jetski",
    PARASAILING: "Kapten Parasailing",
  }

  function formatDuration(minutes: number): string {
    if (!minutes || minutes <= 0) return "0 Menit"
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    if (hours > 0 && mins > 0) return `${hours} Jam ${mins} Mnt`
    if (hours > 0) return `${hours} Jam`
    return `${mins} Menit`
  }

  function handleExportExcel() {
    if (!report) {
      toast.error("Data laporan belum dimuat.")
      return
    }

    const serviceSuffix = selectedService !== "ALL" ? `_${selectedService}` : ""
    const serviceSubtitle =
      selectedService !== "ALL"
        ? ` - Kategori: ${SERVICE_LABELS[selectedService] || selectedService}`
        : ""

    exportReportToExcel({
      filename: `Laporan_Kinerja_Kapten_${startDate}_sd_${endDate}${serviceSuffix}`,
      title: "LAPORAN KINERJA PENUGASAN KAPTEN",
      subtitle: `Rekapitulasi penanganan client dan sesi operasional kapten Jetski & Parasailing Seadoo Safari Samosir${serviceSubtitle}`,
      period: { start: startDate, end: endDate },
      sheets: [
        {
          sheetName: "Rekap Kinerja Kapten",
          title: "REKAPITULASI PENANGANAN CLIENT PER KAPTEN",
          kpis: [
            { label: "Total Client Ditangani", value: `${report.total_clients_handled || 0} Orang` },
            { label: "Total Sesi Operasi", value: `${report.total_sessions_count || 0} Sesi` },
            { label: "Kapten Aktif Bertugas", value: `${report.active_captains_count || 0} Personil` },
          ],
          headers: [
            "Peringkat",
            "Nama Kapten",
            "Kategori Layanan",
            "Total Client Ditangani (Orang)",
            "Tamu Unik",
            "Total Sesi Operasi",
            "Total Durasi (Menit)",
          ],
          rows: (report.captain_summaries || []).map((c: CaptainSummaryDTO, idx: number) => [
            idx + 1,
            c.captain_name,
            c.service_type === "JETSKI" ? "Kapten Jetski" : "Kapten Parasailing",
            c.total_clients_handled,
            c.unique_clients_count,
            c.total_sessions_count,
            c.total_duration_minutes,
          ]),
        },
        {
          sheetName: "Rincian Sesi Operasi",
          title: "LOG RINCIAN SESI OPERASIONAL KAPTEN",
          headers: [
            "Waktu Sesi",
            "No. Operasi",
            "No. Booking",
            "Nama Client / Tamu",
            "No. HP",
            "Nama Kapten",
            "Kategori Layanan",
            "Paket Wisata",
            "Unit Armada",
            "Durasi (Menit)",
            "Status",
          ],
          rows: (report.duty_details || []).map((d: CaptainDutyDetailDTO) => [
            formatWibDateTime(d.duty_date),
            d.operation_number || "-",
            d.booking_number || "-",
            d.customer_name || "-",
            d.phone_number || "-",
            d.captain_name,
            d.service_type === "JETSKI" ? "Jetski" : "Parasailing",
            d.package_name || "-",
            d.fleet_unit || "-",
            d.duration_minutes || 0,
            d.status,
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

    const serviceSubtitle =
      selectedService !== "ALL"
        ? ` - Kategori: ${SERVICE_LABELS[selectedService] || selectedService}`
        : ""

    printReportDocument({
      title: "Laporan Kinerja Penugasan Kapten",
      subtitle: `Rekapitulasi penanganan tamu dan sesi operasional kapten Jetski & Parasailing${serviceSubtitle}`,
      period: { start: startDate, end: endDate },
      orientation: "landscape",
      kpis: [
        {
          label: "Total Client Ditangani",
          value: `${report.total_clients_handled || 0} Tamu`,
          description: "Total akumulasi client yang didampingi",
        },
        {
          label: "Total Sesi Operasi",
          value: `${report.total_sessions_count || 0} Sesi`,
          description: "Total kali penugasan operasional",
        },
        {
          label: "Kapten Jetski Teraktif",
          value: report.most_active_jetski_captain || "-",
          description: `${report.most_active_jetski_count || 0} client ditangani`,
        },
        {
          label: "Kapten Parasailing Teraktif",
          value: report.most_active_parasailing_captain || "-",
          description: `${report.most_active_parasailing_count || 0} client ditangani`,
        },
      ],
      sections: [
        {
          title: "Rekapitulasi Kinerja per Kapten",
          headers: [
            "Peringkat",
            "Nama Kapten",
            "Kategori Layanan",
            "Total Client",
            "Tamu Unik",
            "Total Sesi",
            "Total Durasi",
          ],
          rows: (report.captain_summaries || []).map((c: CaptainSummaryDTO, idx: number) => [
            `#${idx + 1}`,
            c.captain_name,
            c.service_type === "JETSKI" ? "Kapten Jetski" : "Kapten Parasailing",
            `${c.total_clients_handled} Orang`,
            `${c.unique_clients_count} Tamu`,
            `${c.total_sessions_count} Sesi`,
            formatDuration(c.total_duration_minutes),
          ]),
          alignments: ["center", "left", "center", "center", "center", "center", "right"],
        },
      ],
      summaryNotes: [
        "Laporan ini menghitung total client yang didampingi kapten dari sesi operasional yang telah selesai atau sedang berjalan.",
        "Data diperbarui secara realtime dari transaksi operasional Jetski dan Parasailing Seadoo Safari Samosir.",
      ],
    })
  }

  // List opsi kapten unik untuk filter dropdown
  const uniqueCaptains: { id: string; name: string }[] = Array.from(
    new Map(
      (report?.captain_summaries || []).map((c: CaptainSummaryDTO) => [
        String(c.captain_id),
        { id: String(c.captain_id), name: c.captain_name },
      ])
    ).values()
  )

  // Kolom Tabel Rekapitulasi per Kapten
  const summaryColumns: ColumnDef<CaptainSummaryDTO>[] = [
    {
      key: "rank",
      header: "Peringkat",
      align: "center",
      className: "w-16 text-center",
      cell: (_item, index) => {
        const rank = index + 1
        return (
          <div className="flex items-center justify-center">
            {rank === 1 ? (
              <span className="flex size-7 items-center justify-center rounded-full bg-amber-500/15 font-bold text-xs text-amber-600 dark:text-amber-400 border border-amber-500/30">
                1
              </span>
            ) : rank === 2 ? (
              <span className="flex size-7 items-center justify-center rounded-full bg-slate-500/15 font-bold text-xs text-slate-600 dark:text-slate-300 border border-slate-500/30">
                2
              </span>
            ) : rank === 3 ? (
              <span className="flex size-7 items-center justify-center rounded-full bg-amber-700/15 font-bold text-xs text-amber-800 dark:text-amber-600 border border-amber-700/30">
                3
              </span>
            ) : (
              <span className="font-mono text-xs text-muted-foreground">{rank}</span>
            )}
          </div>
        )
      },
    },
    {
      key: "captain_name",
      header: "Nama Kapten",
      accessorKey: "captain_name",
      sortable: true,
      cell: (item) => (
        <div className="flex items-center gap-2.5">
          <div className="size-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
            {item.captain_name.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <span className="font-semibold text-foreground text-xs block">{item.captain_name}</span>
            <span className="text-[10px] text-muted-foreground">ID: #{item.captain_id}</span>
          </div>
        </div>
      ),
    },
    {
      key: "service_type",
      header: "Kategori Layanan",
      accessorKey: "service_type",
      sortable: true,
      align: "center",
      className: "text-center",
      cell: (item) => (
        <span
          className={cn(
            "inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-semibold tracking-wide",
            item.service_type === "JETSKI"
              ? "bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/30"
              : "bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/30"
          )}
        >
          {item.service_type === "JETSKI" ? (
            <>
              <Waves className="size-3 text-blue-500" />
              Kapten Jetski
            </>
          ) : (
            <>
              <Parachute className="size-3 text-purple-500" />
              Kapten Parasailing
            </>
          )}
        </span>
      ),
    },
    {
      key: "total_clients_handled",
      header: "Client Ditangani",
      accessorKey: "total_clients_handled",
      sortable: true,
      align: "center",
      className: "text-center",
      cell: (item) => (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold font-mono bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
          <Users className="size-3.5 text-emerald-600 dark:text-emerald-400" />
          {item.total_clients_handled} Client
        </span>
      ),
    },
    {
      key: "unique_clients_count",
      header: "Tamu Unik",
      accessorKey: "unique_clients_count",
      sortable: true,
      align: "center",
      className: "text-center",
      cell: (item) => (
        <span className="font-mono text-xs text-muted-foreground font-medium">
          {item.unique_clients_count} Tamu
        </span>
      ),
    },
    {
      key: "total_sessions_count",
      header: "Total Sesi Operasi",
      accessorKey: "total_sessions_count",
      sortable: true,
      align: "center",
      className: "text-center",
      cell: (item) => (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-mono font-medium bg-muted text-foreground border border-border">
          {item.total_sessions_count} Sesi
        </span>
      ),
    },
    {
      key: "total_duration_minutes",
      header: "Total Durasi",
      accessorKey: "total_duration_minutes",
      sortable: true,
      align: "right",
      className: "text-right font-mono text-xs whitespace-nowrap",
      cell: (item) => (
        <span className="text-muted-foreground font-medium">
          {formatDuration(item.total_duration_minutes)}
        </span>
      ),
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
            handleCaptainFilterChange(String(item.captain_id))
            setActiveTab("DETAILS")
          }}
          className="text-[11px] h-7 px-2.5 hover:bg-muted font-medium"
        >
          Lihat Sesi
        </Button>
      ),
    },
  ]

  // Kolom Tabel Rincian Sesi Operasi
  const detailColumns: ColumnDef<CaptainDutyDetailDTO>[] = [
    {
      key: "duty_date",
      header: "Waktu Sesi",
      sortable: true,
      className: "whitespace-nowrap",
      cell: (item) => (
        <div className="text-xs space-y-0.5">
          <span className="block font-medium text-foreground">{formatWibDate(item.duty_date)}</span>
          <span className="block text-[11px] text-muted-foreground font-mono">
            {formatWibTime(item.duty_date)} WIB
          </span>
        </div>
      ),
    },
    {
      key: "operation_number",
      header: "No. Operasi",
      accessorKey: "operation_number",
      sortable: true,
      className: "font-mono font-semibold text-sky-600 dark:text-sky-400 text-xs whitespace-nowrap",
    },
    {
      key: "booking_number",
      header: "No. Booking",
      accessorKey: "booking_number",
      sortable: true,
      className: "font-mono font-semibold text-orange-600 dark:text-orange-400 text-xs whitespace-nowrap",
    },
    {
      key: "customer_name",
      header: "Client / Tamu",
      sortable: true,
      cell: (item) => (
        <div className="text-xs space-y-0.5">
          <span className="font-semibold text-foreground block">{item.customer_name}</span>
          {item.phone_number ? (
            <span className="text-[11px] text-muted-foreground font-mono block">
              {item.phone_number}
            </span>
          ) : null}
        </div>
      ),
    },
    {
      key: "captain_name",
      header: "Nama Kapten",
      sortable: true,
      cell: (item) => (
        <span className="font-semibold text-foreground text-xs flex items-center gap-1.5">
          <SteeringWheel className="size-3.5 text-primary" />
          {item.captain_name}
        </span>
      ),
    },
    {
      key: "service_type",
      header: "Kategori",
      sortable: true,
      align: "center",
      className: "text-center",
      cell: (item) => (
        <span
          className={cn(
            "inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold tracking-wide uppercase",
            item.service_type === "JETSKI"
              ? "bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/30"
              : "bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/30"
          )}
        >
          {item.service_type === "JETSKI" ? "Jetski" : "Parasailing"}
        </span>
      ),
    },
    {
      key: "package_name",
      header: "Paket Wisata",
      sortable: true,
      cell: (item) => <span className="text-xs text-muted-foreground">{item.package_name || "-"}</span>,
    },
    {
      key: "fleet_unit",
      header: "Unit Armada",
      sortable: true,
      cell: (item) => (
        <span className="text-xs font-mono font-medium text-foreground">
          {item.fleet_unit || "-"}
        </span>
      ),
    },
    {
      key: "duration_minutes",
      header: "Durasi",
      accessorKey: "duration_minutes",
      sortable: true,
      align: "center",
      className: "text-center",
      cell: (item) => (
        <span className="font-mono text-xs text-foreground font-medium">
          {item.duration_minutes || 0} Mnt
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      accessorKey: "status",
      sortable: true,
      align: "center",
      className: "text-center",
      cell: (item) => <StatusBadge status={item.status} />,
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
                Reporting & Operasional
              </span>
            </div>
            <h1 className="text-2xl font-bold font-heading tracking-tight text-foreground md:text-3xl mt-1 flex items-center gap-2.5">
              <SteeringWheel className="size-7 text-primary" />
              Laporan Kinerja Kapten
            </h1>
            <p className="text-sm text-muted-foreground mt-1">
              Pantau rekapitulasi jumlah tamu/client yang ditangani dan log penugasan operasional kapten Jetski & Parasailing.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                loadData(startDate, endDate, selectedService, selectedCaptainFilter, true)
              }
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
      <MetricCardGrid cols={4}>
        <MetricCard
          title="Total Client Ditangani"
          value={`${report?.total_clients_handled ?? 0} Orang`}
          description="Total client didampingi kapten"
          tone="emerald"
          icon={<Users className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Total Sesi Operasi"
          value={`${report?.total_sessions_count ?? 0} Sesi`}
          description="Total keberangkatan sesi"
          tone="blue"
          icon={<Clock className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Kapten Jetski Teraktif"
          value={report?.most_active_jetski_captain || "-"}
          description={
            report?.most_active_jetski_captain
              ? `${report.most_active_jetski_count || 0} client ditangani`
              : "Belum ada sesi"
          }
          tone="amber"
          icon={<Waves className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Kapten Parasailing Teraktif"
          value={report?.most_active_parasailing_captain || "-"}
          description={
            report?.most_active_parasailing_captain
              ? `${report.most_active_parasailing_count || 0} client ditangani`
              : "Belum ada sesi"
          }
          tone="purple"
          icon={<Parachute className="size-5" weight="duotone" />}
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
            <SteeringWheel className="size-3.5" />
            <span>Rekapitulasi per Kapten ({report?.captain_summaries?.length ?? 0})</span>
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
            <span>Rincian Sesi Operasi ({report?.duty_details?.length ?? 0})</span>
          </button>
        </div>
      </div>

      {/* VIEW 1: REKAPITULASI PER KAPTEN */}
      {activeTab === "SUMMARY" && (
        <DataTable
          title="Rekapitulasi Kinerja per Kapten"
          description="Peringkat dan rangkuman jumlah client yang ditangani oleh masing-masing kapten Jetski dan Parasailing."
          lastUpdated={lastUpdated}
          icon={<SteeringWheel className="size-5 text-orange-500" />}
          data={report?.captain_summaries ?? []}
          columns={summaryColumns}
          isLoading={isLoading}
          showDateFilter
          startDate={startDate}
          endDate={endDate}
          onDateRangeChange={handleDateRangeChange}
          filters={[
            {
              key: "service",
              label: "Kategori Layanan",
              icon: <Funnel className="size-3.5 text-orange-500" />,
              value: selectedService,
              onChange: handleServiceChange,
              width: "w-48",
              options: [
                { label: "Semua Kategori", value: "ALL" },
                { label: "Kapten Jetski", value: "JETSKI" },
                { label: "Kapten Parasailing", value: "PARASAILING" },
              ],
            },
            ...(uniqueCaptains.length > 0
              ? [
                  {
                    key: "captain",
                    label: "Pilih Kapten",
                    icon: <SteeringWheel className="size-3.5 text-sky-500" />,
                    value: selectedCaptainFilter,
                    onChange: handleCaptainFilterChange,
                    width: "w-48",
                    options: [
                      { label: "Semua Kapten", value: "ALL" },
                      ...uniqueCaptains.map((c) => ({
                        label: c.name,
                        value: c.id,
                      })),
                    ],
                  },
                ]
              : []),
          ]}
          onResetFilters={() => {
            setSelectedService("ALL")
            setSelectedCaptainFilter("ALL")
            loadData(startDate, endDate, "ALL", "ALL", false)
          }}
          searchPlaceholder="Cari nama kapten..."
          searchableKey={(item) => `${item.captain_name} ${item.service_type}`}
          getRowKey={(item, idx) => `${item.captain_id}_${item.service_type}_${idx}`}
          emptyTitle="Tidak Ada Kinerja Kapten"
          emptyDescription="Tidak ada data sesi operasional kapten yang tercatat pada rentang tanggal atau kategori yang dipilih."
        />
      )}

      {/* VIEW 2: LOG RINCIAN SESI OPERASI */}
      {activeTab === "DETAILS" && (
        <DataTable
          title="Rincian Sesi Operasi per Booking"
          description="Log detail setiap sesi operasional yang mendampingi client baik Jetski maupun Parasailing."
          lastUpdated={lastUpdated}
          icon={<FileText className="size-5 text-orange-500" />}
          data={report?.duty_details ?? []}
          columns={detailColumns}
          isLoading={isLoading}
          showDateFilter
          startDate={startDate}
          endDate={endDate}
          onDateRangeChange={handleDateRangeChange}
          filters={[
            {
              key: "service",
              label: "Kategori Layanan",
              icon: <Funnel className="size-3.5 text-orange-500" />,
              value: selectedService,
              onChange: handleServiceChange,
              width: "w-48",
              options: [
                { label: "Semua Kategori", value: "ALL" },
                { label: "Kapten Jetski", value: "JETSKI" },
                { label: "Kapten Parasailing", value: "PARASAILING" },
              ],
            },
            ...(uniqueCaptains.length > 0
              ? [
                  {
                    key: "captain",
                    label: "Pilih Kapten",
                    icon: <SteeringWheel className="size-3.5 text-sky-500" />,
                    value: selectedCaptainFilter,
                    onChange: handleCaptainFilterChange,
                    width: "w-48",
                    options: [
                      { label: "Semua Kapten", value: "ALL" },
                      ...uniqueCaptains.map((c) => ({
                        label: c.name,
                        value: c.id,
                      })),
                    ],
                  },
                ]
              : []),
          ]}
          onResetFilters={() => {
            setSelectedService("ALL")
            setSelectedCaptainFilter("ALL")
            loadData(startDate, endDate, "ALL", "ALL", false)
          }}
          searchPlaceholder="Cari no operasi, booking, nama client, kapten, armada..."
          searchableKey={(item) =>
            `${item.operation_number} ${item.booking_number} ${item.customer_name} ${item.captain_name} ${item.fleet_unit} ${item.package_name}`
          }
          getRowKey={(item, idx) => `${item.duty_id || item.operation_number}_${idx}`}
          emptyTitle="Tidak Ada Sesi Operasi"
          emptyDescription="Tidak ada penugasan operasional kapten tercatat pada periode atau filter yang dipilih."
        />
      )}
    </div>
  )
}
