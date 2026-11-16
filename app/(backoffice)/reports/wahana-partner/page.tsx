"use client"

import { PageHeader } from "@/components/page-header"
import {
  ArrowClockwise,
  CurrencyCircleDollar,
  FileText,
  FileXls,
  Funnel,
  Handshake,
  Printer,
  Sparkle,
  Tag,
  TrendUp,
  WarningCircle,
} from "@phosphor-icons/react"
import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ColumnDef, DataTable, type DataTableFilterConfig } from "@/components/ui/data-table"
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  getPartnerRates,
  getWahanaPartnerReport,
  type PartnerRate,
  type WahanaPartnerPackageSummary,
  type WahanaPartnerReportResponse,
  type WahanaPartnerTransactionDetail,
} from "@/lib/api-client"
import { exportReportToExcel } from "@/lib/excel-exporter"
import { printReportDocument } from "@/lib/report-printer"
import { sectionHeroClass } from "@/lib/ui-style"
import {
  cn,
  formatRupiah,
  formatWibDateTime,
  getFirstDayOfCurrentMonthWibDateString,
  getTodayWibDateString,
} from "@/lib/utils"

export default function LaporanWahanaPartnerPage() {
  const [startDate, setStartDate] = useState<string>(getFirstDayOfCurrentMonthWibDateString)
  const [endDate, setEndDate] = useState<string>(getTodayWibDateString)
  const [selectedPartnerRateId, setSelectedPartnerRateId] = useState<string>("ALL")
  const [activeTab, setActiveTab] = useState<"SUMMARY" | "TRANSACTIONS">("SUMMARY")

  const [partnerRates, setPartnerRates] = useState<PartnerRate[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [report, setReport] = useState<WahanaPartnerReportResponse | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string>("")

  // Fetch partner rates for the filter dropdown
  useEffect(() => {
    getPartnerRates()
      .then((data) => setPartnerRates(data || []))
      .catch((err) => {
        console.error("Gagal mengambil master paket partner:", err)
      })
  }, [])

  function loadData(sDate: string, eDate: string, partnerRateId = selectedPartnerRateId, isManual = false) {
    setIsLoading(true)
    setError(null)

    getWahanaPartnerReport(sDate, eDate, partnerRateId)
      .then((res: WahanaPartnerReportResponse) => {
        setReport(res)
        setLastUpdated(
          new Date().toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        )
        if (isManual) {
          toast.success("Laporan wahana partner berhasil diperbarui.")
        }
      })
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : "Gagal memuat laporan wahana partner."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  useEffect(() => {
    loadData(startDate, endDate, selectedPartnerRateId)
  }, [])

  function handleDateRangeChange(start: string, end: string) {
    setStartDate(start)
    setEndDate(end)
    loadData(start, end, selectedPartnerRateId, false)
  }

  function handlePartnerRateChange(rateId: string) {
    setSelectedPartnerRateId(rateId)
    loadData(startDate, endDate, rateId, false)
  }

  function handleResetFilters() {
    setSelectedPartnerRateId("ALL")
    const start = getFirstDayOfCurrentMonthWibDateString()
    const end = getTodayWibDateString()
    setStartDate(start)
    setEndDate(end)
    loadData(start, end, "ALL", false)
  }

  const partnerRateFilters = useMemo<DataTableFilterConfig[]>(() => [
    {
      key: "partner_rate",
      label: "Paket Wahana",
      icon: <Funnel className="size-3.5 text-orange-500" />,
      value: selectedPartnerRateId,
      onChange: handlePartnerRateChange,
      width: "w-56",
      options: [
        { label: "Semua Paket Wahana Partner", value: "ALL" },
        ...partnerRates.map((r) => ({
          label: `${r.rate_name} (${formatRupiah(r.price)})`,
          value: String(r.partner_rate_id),
        })),
      ],
    },
  ], [selectedPartnerRateId, partnerRates])

  function handleExportExcel() {
    if (!report) {
      toast.error("Data laporan belum dimuat.")
      return
    }

    const selectedRate = partnerRates.find((r) => String(r.partner_rate_id) === selectedPartnerRateId)
    const rateSubtitle = selectedRate ? ` - Paket: ${selectedRate.rate_name}` : ""

    exportReportToExcel({
      filename: `Laporan_Wahana_Partner_${startDate}_sd_${endDate}`,
      title: "LAPORAN REKONSILIASI & OMZET WAHANA PARTNER",
      subtitle: `Rekapitulasi penjualan tiket dan bagi hasil komisi pihak ketiga${rateSubtitle}`,
      period: { start: startDate, end: endDate },
      sheets: [
        {
          sheetName: "Ringkasan per Paket",
          title: "RINGKASAN OMZET & KOMISI PER PAKET WAHANA PARTNER",
          kpis: [
            { label: "Total Tiket Terjual", value: String(report.total_tickets) },
            { label: "Total Omzet Penjualan", value: formatRupiah(report.total_revenue) },
            { label: "Total Komisi Rekanan (Hutang)", value: formatRupiah(report.total_commission) },
            { label: "Hak Bersih Seadoo Safari", value: formatRupiah(report.total_net_income) },
          ],
          headers: [
            "Nama Paket Wahana",
            "Harga Tiket (Rp)",
            "Tiket Terjual",
            "Total Omzet (Rp)",
            "Komisi Rekanan (Rp)",
            "Hak Bersih Seadoo (Rp)",
          ],
          rows: (report.package_summaries || []).map((pkg) => [
            pkg.rate_name,
            pkg.unit_price,
            pkg.total_tickets,
            pkg.total_revenue,
            pkg.total_commission,
            pkg.net_income,
          ]),
        },
        {
          sheetName: "Rincian Transaksi",
          title: "RINCIAN TIKET WAHANA PARTNER & STATUS OPERASIONAL",
          headers: [
            "No. Booking",
            "Tanggal",
            "Nama Pelanggan",
            "Paket Wahana",
            "Qty",
            "Harga Tiket (Rp)",
            "Total Omzet (Rp)",
            "Komisi Rekanan (Rp)",
            "Hak Bersih (Rp)",
            "Status Operasional",
            "Status Booking",
          ],
          rows: (report.transactions || []).map((t) => [
            t.booking_number,
            t.booking_date ? formatWibDateTime(t.booking_date) : "-",
            t.customer_name,
            t.rate_name,
            t.quantity,
            t.unit_price,
            t.total_amount,
            t.total_commission,
            t.net_income,
            t.operational_status,
            t.booking_status,
          ]),
        },
      ],
    })
    toast.success("File Excel berhasil diunduh.")
  }

  function handlePrint() {
    if (!report) {
      toast.error("Data laporan belum dimuat.")
      return
    }

    const selectedRate = partnerRates.find((r) => String(r.partner_rate_id) === selectedPartnerRateId)
    const filterInfo = selectedRate ? `Paket: ${selectedRate.rate_name}` : "Semua Paket Wahana Partner"

    printReportDocument({
      title: "LAPORAN REKONSILIASI & OMZET WAHANA PARTNER",
      subtitle: "Rekapitulasi penjualan tiket wahana pihak ketiga dan rekonsiliasi hak komisi rekanan",
      period: { start: startDate, end: endDate },
      kpis: [
        { label: "Total Tiket Terjual", value: `${report.total_tickets} Tiket` },
        { label: "Total Omzet Wahana", value: formatRupiah(report.total_revenue) },
        { label: "Komisi Rekanan (Hutang)", value: formatRupiah(report.total_commission) },
        { label: "Hak Bersih Seadoo", value: formatRupiah(report.total_net_income) },
      ],
      sections: [
        {
          title: "Ringkasan Performa per Paket Wahana",
          headers: [
            "Nama Paket Wahana",
            "Harga Satuan",
            "Tiket Terjual",
            "Total Omzet",
            "Komisi Rekanan",
            "Hak Bersih Seadoo",
          ],
          rows: (report.package_summaries || []).map((pkg) => [
            pkg.rate_name,
            formatRupiah(pkg.unit_price),
            `${pkg.total_tickets} Tiket`,
            formatRupiah(pkg.total_revenue),
            formatRupiah(pkg.total_commission),
            formatRupiah(pkg.net_income),
          ]),
          alignments: ["left", "right", "center", "right", "right", "right"],
        },
        {
          title: `Rincian Transaksi Tiket Wahana Partner (${filterInfo})`,
          headers: [
            "No. Booking",
            "Tanggal",
            "Nama Pelanggan",
            "Paket Wahana",
            "Qty",
            "Harga Tiket",
            "Total Omzet",
            "Komisi Rekanan",
            "Hak Bersih",
            "Status Operasional",
          ],
          rows: (report.transactions || []).map((t) => [
            t.booking_number,
            t.booking_date ? formatWibDateTime(t.booking_date) : "-",
            t.customer_name,
            t.rate_name,
            String(t.quantity),
            formatRupiah(t.unit_price),
            formatRupiah(t.total_amount),
            formatRupiah(t.total_commission),
            formatRupiah(t.net_income),
            t.operational_status,
          ]),
          alignments: ["left", "left", "left", "left", "center", "right", "right", "right", "right", "center"],
        },
      ],
    })
  }

  // Column definitions for Package Summary
  const summaryColumns: ColumnDef<WahanaPartnerPackageSummary>[] = [
    {
      key: "rate_name",
      header: "Paket Wahana Partner",
      sortable: true,
      className: "font-medium text-foreground",
      cell: (item) => (
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs border-teal-500/40 text-teal-700 dark:text-teal-300 bg-teal-500/10">
            <Handshake className="size-3 mr-1" />
            {item.rate_name}
          </Badge>
        </div>
      ),
    },
    {
      key: "unit_price",
      header: "Harga Tiket",
      align: "right",
      sortable: true,
      className: "text-right font-mono text-xs text-muted-foreground whitespace-nowrap",
      cell: (item) => formatRupiah(item.unit_price),
    },
    {
      key: "total_tickets",
      header: "Tiket Terjual",
      align: "center",
      sortable: true,
      className: "text-center font-mono font-semibold text-xs text-foreground",
      cell: (item) => `${item.total_tickets} Tiket`,
    },
    {
      key: "total_revenue",
      header: "Total Omzet",
      align: "right",
      sortable: true,
      className: "text-right font-mono font-medium text-xs text-foreground whitespace-nowrap",
      cell: (item) => formatRupiah(item.total_revenue),
    },
    {
      key: "total_commission",
      header: "Komisi Vendor (Hutang Rekanan)",
      align: "right",
      sortable: true,
      className: "text-right font-mono font-semibold text-xs text-amber-600 dark:text-amber-400 whitespace-nowrap",
      cell: (item) => formatRupiah(item.total_commission),
    },
    {
      key: "net_income",
      header: "Hak Bersih Seadoo",
      align: "right",
      sortable: true,
      className: "text-right font-mono font-bold text-xs text-emerald-600 dark:text-emerald-400 whitespace-nowrap",
      cell: (item) => formatRupiah(item.net_income),
    },
  ]

  // Column definitions for Transaction Details
  const transactionColumns: ColumnDef<WahanaPartnerTransactionDetail>[] = [
    {
      key: "booking_number",
      header: "No. Booking",
      sortable: true,
      className: "font-mono font-semibold text-xs text-orange-600 dark:text-orange-400 whitespace-nowrap",
      cell: (item) => item.booking_number,
    },
    {
      key: "booking_date",
      header: "Tanggal",
      sortable: true,
      className: "text-xs text-muted-foreground whitespace-nowrap",
      cell: (item) => (item.booking_date ? formatWibDateTime(item.booking_date) : "-"),
    },
    {
      key: "customer_name",
      header: "Nama Pelanggan",
      sortable: true,
      cell: (item) => (
        <span className="text-xs font-medium text-foreground whitespace-nowrap">
          {item.customer_name}
        </span>
      ),
    },
    {
      key: "rate_name",
      header: "Paket Wahana",
      sortable: true,
      cell: (item) => (
        <Badge variant="outline" className="text-xs border-teal-500/40 text-teal-700 dark:text-teal-300 bg-teal-500/10 whitespace-nowrap">
          <Handshake className="size-3 mr-1" />
          {item.rate_name}
        </Badge>
      ),
    },
    {
      key: "quantity",
      header: "Qty",
      align: "center",
      sortable: true,
      className: "text-center font-mono text-xs text-foreground",
      cell: (item) => item.quantity,
    },
    {
      key: "unit_price",
      header: "Harga Tiket",
      align: "right",
      sortable: true,
      className: "text-right font-mono text-xs text-muted-foreground whitespace-nowrap",
      cell: (item) => formatRupiah(item.unit_price),
    },
    {
      key: "total_amount",
      header: "Total Omzet",
      align: "right",
      sortable: true,
      className: "text-right font-mono font-medium text-xs text-foreground whitespace-nowrap",
      cell: (item) => formatRupiah(item.total_amount),
    },
    {
      key: "total_commission",
      header: "Komisi Vendor",
      align: "right",
      sortable: true,
      className: "text-right font-mono font-semibold text-xs text-amber-600 dark:text-amber-400 whitespace-nowrap",
      cell: (item) => formatRupiah(item.total_commission),
    },
    {
      key: "net_income",
      header: "Hak Bersih",
      align: "right",
      sortable: true,
      className: "text-right font-mono font-bold text-xs text-emerald-600 dark:text-emerald-400 whitespace-nowrap",
      cell: (item) => formatRupiah(item.net_income),
    },
    {
      key: "operational_status",
      header: "Status Operasional",
      align: "center",
      sortable: true,
      cell: (item) => {
        if (item.operational_status === "COMPLETED") {
          return (
            <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30 text-xs">
              Selesai Main
            </Badge>
          )
        }
        if (item.operational_status === "IN_USE") {
          return (
            <Badge className="bg-blue-500/15 text-blue-700 dark:text-blue-300 border-blue-500/30 text-xs">
              Sedang Main
            </Badge>
          )
        }
        return (
          <Badge variant="outline" className="text-muted-foreground text-xs">
            Menunggu
          </Badge>
        )
      },
    },
  ]

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <PageHeader
        className={sectionHeroClass}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadData(startDate, endDate, selectedPartnerRateId, true)}
              disabled={isLoading}
              className="gap-1.5"
            >
              <ArrowClockwise className={cn("size-4", isLoading && "animate-spin")} />
              <span>Segarkan</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handleExportExcel}
              disabled={isLoading || !report}
              className="gap-1.5 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 border-emerald-200 dark:border-emerald-900 dark:hover:bg-emerald-950/40"
            >
              <FileXls className="size-4" />
              <span>Ekspor Excel</span>
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handlePrint}
              disabled={isLoading || !report}
              className="gap-1.5 text-blue-600 hover:text-blue-700 hover:bg-blue-50 border-blue-200 dark:border-blue-900 dark:hover:bg-blue-950/40"
            >
              <Printer className="size-4" />
              <span>Cetak Rekap</span>
            </Button>
          </div>
        }
      >
        <div className="flex items-center gap-2">
          <Handshake className="size-6 text-orange-500" />
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
            Laporan Wahana Partner
          </h1>
        </div>
        <p className="text-sm text-muted-foreground">
          Laporan performa penjualan tiket, rekonsiliasi komisi pihak ketiga (hutang vendor), dan pembagian hak bersih Seadoo Safari.
          {lastUpdated && <span className="ml-1 text-xs text-muted-foreground/80">(Diperbarui pukul {lastUpdated})</span>}
        </p>
      </PageHeader>

      {error && (
        <Alert variant="destructive">
          <WarningCircle className="size-4" />
          <AlertTitle>Terjadi Kesalahan</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* 4 Metric Cards */}
      <MetricCardGrid cols={4}>
        <MetricCard
          title="Total Tiket Terjual"
          value={isLoading ? "..." : `${report?.total_tickets ?? 0} Tiket`}
          description="Kuantitas wahana rekanan"
          tone="blue"
          icon={<Tag className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Total Omzet Penjualan"
          value={isLoading ? "..." : formatRupiah(report?.total_revenue ?? 0)}
          description="Bruto omzet tiket partner"
          tone="indigo"
          icon={<CurrencyCircleDollar className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Komisi Rekanan (Hutang)"
          value={isLoading ? "..." : formatRupiah(report?.total_commission ?? 0)}
          description="Hak pihak ketiga / vendor luar"
          tone="amber"
          icon={<Handshake className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Hak Bersih Seadoo Safari"
          value={isLoading ? "..." : formatRupiah(report?.total_net_income ?? 0)}
          description="Net revenue dari wahana partner"
          tone="emerald"
          icon={<TrendUp className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
      </MetricCardGrid>

      {/* Tabs Navigasi: Ringkasan per Paket & Rincian Transaksi */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(val as "SUMMARY" | "TRANSACTIONS")}
        className="space-y-4"
      >
        <div className="overflow-x-auto pb-1">
          <TabsList className="bg-muted/70 p-1 rounded-xl h-auto flex gap-1 min-w-max border border-border/60">
            <TabsTrigger
              value="SUMMARY"
              className="gap-2 py-2 px-3 text-xs sm:text-sm font-semibold rounded-lg data-[state=active]:bg-orange-500 data-[state=active]:text-white data-[state=active]:shadow-xs transition-all cursor-pointer"
            >
              <Sparkle className="size-4" weight="bold" />
              <span>Ringkasan per Paket ({report?.package_summaries?.length ?? 0})</span>
            </TabsTrigger>

            <TabsTrigger
              value="TRANSACTIONS"
              className="gap-2 py-2 px-3 text-xs sm:text-sm font-semibold rounded-lg data-[state=active]:bg-orange-500 data-[state=active]:text-white data-[state=active]:shadow-xs transition-all cursor-pointer"
            >
              <FileText className="size-4" weight="bold" />
              <span>Rincian Transaksi ({report?.transactions?.length ?? 0})</span>
            </TabsTrigger>
          </TabsList>
        </div>

        {/* Tab Content: Ringkasan Paket */}
        <TabsContent value="SUMMARY" className="space-y-4 mt-0">
          <DataTable
            title="Ringkasan Performa & Bagi Hasil per Paket Wahana"
            description="Agregasi tiket terjual, omzet kotor, total komisi rekanan pihak ketiga, dan hak bersih Seadoo Safari."
            lastUpdated={lastUpdated}
            data={report?.package_summaries ?? []}
            getRowKey={(item) => String(item.partner_rate_id)}
            isLoading={isLoading}
            showDateFilter
            startDate={startDate}
            endDate={endDate}
            startDateLabel="Dari Tanggal"
            endDateLabel="Sampai Tanggal"
            onDateRangeChange={handleDateRangeChange}
            filters={partnerRateFilters}
            onResetFilters={handleResetFilters}
            searchPlaceholder="Cari paket wahana rekanan..."
            searchableKey={(item) => item.rate_name}
            columns={summaryColumns}
            emptyTitle="Belum Ada Penjualan Paket"
            emptyDescription="Tidak ada data penjualan paket wahana partner pada filter rentang tanggal ini."
          />
        </TabsContent>

        {/* Tab Content: Rincian Transaksi */}
        <TabsContent value="TRANSACTIONS" className="space-y-4 mt-0">
          <DataTable
            title="Rincian Transaksi Tiket Wahana Partner"
            description="Detail setiap tiket yang terjual, status pelaksanaan operasional di lapangan, serta pembagian komisinya."
            lastUpdated={lastUpdated}
            data={report?.transactions ?? []}
            getRowKey={(item) => String(item.booking_detail_id)}
            isLoading={isLoading}
            showDateFilter
            startDate={startDate}
            endDate={endDate}
            startDateLabel="Dari Tanggal"
            endDateLabel="Sampai Tanggal"
            onDateRangeChange={handleDateRangeChange}
            filters={partnerRateFilters}
            onResetFilters={handleResetFilters}
            searchPlaceholder="Cari kode booking, nama tamu, atau paket partner..."
            searchableKey={(item) =>
              `${item.booking_number} ${item.customer_name} ${item.rate_name}`
            }
            columns={transactionColumns}
            emptyTitle="Belum Ada Transaksi Tiket"
            emptyDescription="Tidak ada transaksi tiket wahana partner yang tercatat pada rentang tanggal ini."
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}
