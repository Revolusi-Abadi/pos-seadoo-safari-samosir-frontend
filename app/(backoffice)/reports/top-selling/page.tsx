"use client"

import {
  ArrowClockwise,
  CheckCircle,
  CurrencyCircleDollar,
  FileXls,
  Medal,
  Package,
  Parachute,
  Printer,
  Sparkle,
  TrendUp,
  Trophy,
  WarningCircle,
  Waves,
} from "@phosphor-icons/react"
import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ColumnDef, DataTable } from "@/components/ui/data-table"
import { DatePicker } from "@/components/ui/date-picker"
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  getTopSellingReport,
  type TopSellingItem,
  type TopSellingReportResponse,
} from "@/lib/api-client"
import { exportReportToExcel } from "@/lib/excel-exporter"
import { printReportDocument } from "@/lib/report-printer"
import { sectionHeroClass } from "@/lib/ui-style"
import {
  cn,
  formatRupiah,
  getFirstDayOfCurrentMonthWibDateString,
  getTodayWibDateString,
} from "@/lib/utils"

export default function LaporanTopSellingPage() {
  const [startDate, setStartDate] = useState<string>(getFirstDayOfCurrentMonthWibDateString)
  const [endDate, setEndDate] = useState<string>(getTodayWibDateString)
  const [activeTab, setActiveTab] = useState<"ALL" | "JETSKI" | "PARASAILING">("ALL")
  const [sortBy, setSortBy] = useState<"qty" | "revenue">("qty")

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [report, setReport] = useState<TopSellingReportResponse | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string>("")

  function loadData(sDate: string, eDate: string, sort = sortBy, isManual = false) {
    setIsLoading(true)
    setError(null)

    getTopSellingReport({
      date_from: sDate,
      date_to: eDate,
      category: "ALL",
      sort_by: sort,
    })
      .then((res: TopSellingReportResponse) => {
        setReport(res)
        setLastUpdated(
          new Date().toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        )
        if (isManual) {
          toast.success("Laporan paket terlaris berhasil diperbarui.")
        }
      })
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : "Gagal memuat laporan paket terlaris."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  useEffect(() => {
    loadData(startDate, endDate, sortBy)
  }, [sortBy])

  function handleDateRangeChange(start: string, end: string) {
    setStartDate(start)
    setEndDate(end)
    loadData(start, end, sortBy, false)
  }

  // Pilih list data berdasarkan tab aktif
  const currentItems = useMemo(() => {
    if (!report) return []
    if (activeTab === "JETSKI") return report.jetski_items
    if (activeTab === "PARASAILING") return report.parasailing_items
    return report.items
  }, [report, activeTab])

  // Top 3 Podium
  const topThree = useMemo(() => {
    return currentItems.slice(0, 3)
  }, [currentItems])

  function handleExportExcel() {
    if (!report) {
      toast.error("Data laporan belum dimuat.")
      return
    }

    const mapRows = (items: TopSellingItem[]) =>
      items.map((i) => [
        i.rank,
        i.package_name,
        i.category === "JETSKI" ? "Jetski" : "Parasailing",
        i.unit_price,
        i.total_qty_sold,
        i.total_bookings,
        i.total_revenue,
        `${i.revenue_share_pct}%`,
      ])

    const headers = [
      "Peringkat",
      "Nama Paket",
      "Kategori",
      "Harga Satuan (Rp)",
      "Qty Terjual",
      "Frekuensi Booking",
      "Total Omzet (Rp)",
      "Pangsa Pasar (% Share)",
    ]

    exportReportToExcel({
      filename: `Laporan_Top_Selling_Paket_${startDate}_sd_${endDate}`,
      title: "LAPORAN PERINGKAT PAKET TERLARIS (TOP SELLING)",
      subtitle: "Analisis performa penjualan paket wisata Jetski dan Parasailing",
      period: { start: startDate, end: endDate },
      kpis: [
        { label: "Top Jetski", value: report.summary.top_jetski_package ? `${report.summary.top_jetski_package} (${report.summary.top_jetski_qty} Pax)` : "-" },
        { label: "Top Parasailing", value: report.summary.top_parasailing_package ? `${report.summary.top_parasailing_package} (${report.summary.top_parasailing_qty} Pax)` : "-" },
        { label: "Total Paket Terjual", value: `${report.summary.total_packages_sold} Tiket/Pax` },
        { label: "Total Pendapatan", value: formatRupiah(report.summary.total_revenue) },
      ],
      sheets: [
        {
          sheetName: "Semua Paket",
          headers,
          rows: mapRows(report.items),
        },
        {
          sheetName: "Paket Jetski",
          headers,
          rows: mapRows(report.jetski_items),
        },
        {
          sheetName: "Paket Parasailing",
          headers,
          rows: mapRows(report.parasailing_items),
        },
      ],
    })
    toast.success("File Excel laporan top selling berhasil diunduh.")
  }

  function handlePrint() {
    if (!report) {
      toast.error("Data laporan belum dimuat.")
      return
    }

    const categoryTitle =
      activeTab === "JETSKI"
        ? "Kategori: Khusus Paket Jetski"
        : activeTab === "PARASAILING"
        ? "Kategori: Khusus Paket Parasailing"
        : "Kategori: Semua Paket (Jetski & Parasailing)"

    printReportDocument({
      title: "LAPORAN PERINGKAT PAKET TERLARIS (TOP SELLING)",
      subtitle: `${categoryTitle} | Diurutkan Berdasarkan ${sortBy === "qty" ? "Kuantitas Terbanyak" : "Omzet Tertinggi"}`,
      period: { start: startDate, end: endDate },
      kpis: [
        { label: "Top Jetski", value: report.summary.top_jetski_package || "-" },
        { label: "Top Parasailing", value: report.summary.top_parasailing_package || "-" },
        { label: "Total Paket Terjual", value: `${report.summary.total_packages_sold} Pax` },
        { label: "Total Omzet Paket", value: formatRupiah(report.summary.total_revenue) },
      ],
      sections: [
        {
          title: `Daftar Peringkat Paket Terlaris (${currentItems.length} Paket)`,
          headers: ["Rank", "Nama Paket", "Kategori", "Harga Satuan", "Qty Terjual", "Omzet", "% Share"],
          rows: currentItems.map((i) => [
            `#${i.rank}`,
            i.package_name,
            i.category,
            formatRupiah(i.unit_price),
            `${i.total_qty_sold} Pax`,
            formatRupiah(i.total_revenue),
            `${i.revenue_share_pct}%`,
          ]),
          alignments: ["center", "left", "center", "right", "right", "right", "right"],
        },
      ],
      summaryNotes: [
        "* Laporan dihasilkan otomatis oleh sistem POS Seadoo Safari Samosir berdasarkan riwayat pemesanan aktif.",
      ],
    })
  }

  const columns: ColumnDef<TopSellingItem>[] = [
    {
      key: "rank",
      header: "Peringkat",
      align: "center",
      className: "w-24 text-center",
      cell: (item) => {
        if (item.rank === 1) {
          return (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-500/40">
              <Trophy className="size-3.5 shrink-0" weight="fill" /> #1
            </span>
          )
        }
        if (item.rank === 2) {
          return (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-400/20 text-slate-700 dark:text-slate-300 border border-slate-400/40">
              <Medal className="size-3.5 shrink-0" weight="fill" /> #2
            </span>
          )
        }
        if (item.rank === 3) {
          return (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-orange-600/20 text-orange-800 dark:text-orange-300 border border-orange-600/40">
              <Medal className="size-3.5 shrink-0" weight="fill" /> #3
            </span>
          )
        }
        return (
          <span className="font-mono text-xs font-semibold text-muted-foreground">
            #{item.rank}
          </span>
        )
      },
    },
    {
      key: "package_name",
      header: "Nama Paket Wisata",
      accessorKey: "package_name",
      sortable: true,
      className: "font-semibold text-foreground",
      cell: (item) => (
        <div className="flex flex-col">
          <span className="font-semibold text-foreground text-sm">{item.package_name}</span>
          <span className="text-[11px] text-muted-foreground font-mono">
            {formatRupiah(item.unit_price)} per sesi
          </span>
        </div>
      ),
    },
    {
      key: "category",
      header: "Kategori Layanan",
      align: "center",
      className: "w-36 text-center",
      cell: (item) => {
        if (item.category === "JETSKI") {
          return (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20">
              <Waves className="size-3.5 shrink-0" /> Jetski
            </span>
          )
        }
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-medium bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20">
            <Parachute className="size-3.5 shrink-0" /> Parasailing
          </span>
        )
      },
    },
    {
      key: "unit_price",
      header: "Harga Satuan",
      accessorKey: "unit_price",
      sortable: true,
      align: "right",
      className: "font-mono text-xs text-muted-foreground",
      cell: (item) => formatRupiah(item.unit_price),
    },
    {
      key: "total_qty_sold",
      header: "Kuantitas Terjual",
      accessorKey: "total_qty_sold",
      sortable: true,
      align: "right",
      className: "font-mono font-bold text-foreground text-sm",
      cell: (item) => (
        <div className="flex items-center justify-end gap-1.5 font-bold">
          <TrendUp className="size-3.5 text-emerald-500 shrink-0" />
          <span>{item.total_qty_sold.toLocaleString("id-ID")}</span>
          <span className="text-xs text-muted-foreground font-normal">Pax</span>
        </div>
      ),
    },
    {
      key: "total_bookings",
      header: "Frekuensi Booking",
      accessorKey: "total_bookings",
      sortable: true,
      align: "right",
      className: "font-mono text-xs text-muted-foreground",
      cell: (item) => `${item.total_bookings} Trx`,
    },
    {
      key: "total_revenue",
      header: "Total Omzet",
      accessorKey: "total_revenue",
      sortable: true,
      align: "right",
      className: "font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm",
      cell: (item) => formatRupiah(item.total_revenue),
    },
    {
      key: "revenue_share_pct",
      header: "Pangsa Pasar (% Share)",
      accessorKey: "revenue_share_pct",
      sortable: true,
      align: "right",
      className: "w-44 text-right",
      cell: (item) => (
        <div className="flex flex-col items-end gap-1">
          <span className="font-mono text-xs font-semibold text-foreground">
            {item.revenue_share_pct}%
          </span>
          <div className="w-24 h-1.5 bg-muted rounded-full overflow-hidden">
            <div
              className={cn(
                "h-full rounded-full",
                item.category === "JETSKI" ? "bg-orange-500" : "bg-sky-500"
              )}
              style={{ width: `${Math.min(100, item.revenue_share_pct)}%` }}
            />
          </div>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className={sectionHeroClass}>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">
              REPORTING & ANALYTICS
            </p>
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">
              Laporan Paket Terlaris (Top Selling)
            </h1>
            <p className="text-muted-foreground">
              Analisis performa produk wisata terfavorit, volume penjualan (qty), dan perolehan omzet untuk kategori Jetski & Parasailing.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadData(startDate, endDate, sortBy, true)}
              disabled={isLoading}
              className="gap-1.5 cursor-pointer"
            >
              <ArrowClockwise className={cn("size-4", isLoading && "animate-spin")} />
              Segarkan Data
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportExcel}
              disabled={isLoading || !report || currentItems.length === 0}
              className="gap-1.5 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-400 cursor-pointer"
            >
              <FileXls className="size-4" weight="duotone" />
              Export Excel
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handlePrint}
              disabled={isLoading || !report || currentItems.length === 0}
              className="gap-1.5 cursor-pointer"
            >
              <Printer className="size-4" weight="duotone" />
              Cetak Laporan
            </Button>
          </div>
        </div>
      </div>

      {error ? (
        <Alert variant="destructive">
          <WarningCircle className="size-5" weight="fill" />
          <AlertTitle>Gagal Memuat Laporan Paket Terlaris</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* KPI Metric Cards */}
      <MetricCardGrid cols={4}>
        <MetricCard
          title="Paket Jetski Terlaris"
          value={report?.summary.top_jetski_package || "-"}
          description={
            report?.summary.top_jetski_qty
              ? `${report.summary.top_jetski_qty} Pax terjual (${formatRupiah(report.summary.top_jetski_revenue)})`
              : "Belum ada transaksi jetski"
          }
          tone="orange"
          icon={<Waves className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Paket Parasailing Terlaris"
          value={report?.summary.top_parasailing_package || "-"}
          description={
            report?.summary.top_parasailing_qty
              ? `${report.summary.top_parasailing_qty} Pax terjual (${formatRupiah(report.summary.top_parasailing_revenue)})`
              : "Belum ada transaksi parasailing"
          }
          tone="sky"
          icon={<Parachute className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Total Paket Terjual"
          value={report ? `${report.summary.total_packages_sold.toLocaleString("id-ID")} Pax` : "0 Pax"}
          description="Total akumulasi tiket wahana"
          tone="emerald"
          icon={<Package className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Total Omzet Paket"
          value={formatRupiah(report?.summary.total_revenue || 0)}
          description="Gross revenue seluruh paket"
          tone="purple"
          icon={<CurrencyCircleDollar className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
      </MetricCardGrid>

      {/* Podium Spotlight Top 3 */}
      {!isLoading && topThree.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {topThree.map((item, idx) => {
            const isGold = idx === 0
            const isSilver = idx === 1
            const isBronze = idx === 2

            return (
              <Card
                key={item.package_name + item.category}
                className={cn(
                  "relative overflow-hidden border transition-shadow hover:shadow-md",
                  isGold && "border-amber-500/40 bg-gradient-to-br from-amber-500/5 to-amber-500/10",
                  isSilver && "border-slate-400/40 bg-gradient-to-br from-slate-400/5 to-slate-400/10",
                  isBronze && "border-orange-600/30 bg-gradient-to-br from-orange-600/5 to-orange-600/10"
                )}
              >
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold",
                        isGold && "bg-amber-500 text-white",
                        isSilver && "bg-slate-500 text-white",
                        isBronze && "bg-orange-700 text-white"
                      )}
                    >
                      <Trophy className="size-3" weight="fill" /> #{item.rank} {isGold ? "Juara 1" : isSilver ? "Juara 2" : "Juara 3"}
                    </span>
                    <span
                      className={cn(
                        "text-xs font-semibold px-2 py-0.5 rounded",
                        item.category === "JETSKI"
                          ? "bg-orange-500/10 text-orange-600 dark:text-orange-400"
                          : "bg-sky-500/10 text-sky-600 dark:text-sky-400"
                      )}
                    >
                      {item.category === "JETSKI" ? "Jetski" : "Parasailing"}
                    </span>
                  </div>
                  <CardTitle className="mt-2 text-lg font-bold text-foreground">
                    {item.package_name}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between items-center text-muted-foreground">
                      <span>Harga Satuan</span>
                      <span className="font-mono font-semibold text-foreground">
                        {formatRupiah(item.unit_price)}
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-muted-foreground">
                      <span>Volume Terjual</span>
                      <span className="font-mono font-bold text-foreground text-sm">
                        {item.total_qty_sold} Pax
                      </span>
                    </div>
                    <div className="flex justify-between items-center text-muted-foreground">
                      <span>Total Omzet</span>
                      <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400 text-sm">
                        {formatRupiah(item.total_revenue)}
                      </span>
                    </div>
                    <div className="pt-2 border-t border-border/50 flex justify-between items-center">
                      <span className="text-[11px] text-muted-foreground">Pangsa Pasar</span>
                      <span className="font-mono font-semibold text-foreground">
                        {item.revenue_share_pct}% dari total
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Tabs & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-border pb-3">
        {/* Category Tabs */}
        <div className="flex items-center gap-1.5 bg-muted/60 p-1 rounded-xl w-fit">
          <Button
            size="sm"
            variant={activeTab === "ALL" ? "default" : "ghost"}
            onClick={() => setActiveTab("ALL")}
            className="text-xs h-8 cursor-pointer"
          >
            Semua Paket ({report?.items.length || 0})
          </Button>
          <Button
            size="sm"
            variant={activeTab === "JETSKI" ? "default" : "ghost"}
            onClick={() => setActiveTab("JETSKI")}
            className="text-xs h-8 gap-1.5 cursor-pointer"
          >
            <Waves className="size-3.5" />
            Paket Jetski ({report?.jetski_items.length || 0})
          </Button>
          <Button
            size="sm"
            variant={activeTab === "PARASAILING" ? "default" : "ghost"}
            onClick={() => setActiveTab("PARASAILING")}
            className="text-xs h-8 gap-1.5 cursor-pointer"
          >
            <Parachute className="size-3.5" />
            Paket Parasailing ({report?.parasailing_items.length || 0})
          </Button>
        </div>

        {/* Sort Filter Selector */}
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground shrink-0 font-medium">Urutkan:</span>
          <Select value={sortBy} onValueChange={(val) => setSortBy((val as "qty" | "revenue") ?? "qty")}>
            <SelectTrigger className="w-48 h-8 text-xs">
              <SelectValue placeholder="Pilih Urutan" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="qty">Kuantitas Terjual (Terlaris)</SelectItem>
              <SelectItem value="revenue">Omzet Pendapatan Tertinggi</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Data Table */}
      <DataTable
        title={`Peringkat Paket Terlaris — ${
          activeTab === "JETSKI"
            ? "Armada Jetski"
            : activeTab === "PARASAILING"
            ? "Wahana Parasailing"
            : "Semua Kategori"
        }`}
        icon={<Trophy className="size-5 text-amber-500" />}
        columns={columns}
        data={currentItems}
        isLoading={isLoading}
        searchPlaceholder="Cari nama paket wisata..."
        searchableKey={(item) => `${item.package_name} ${item.category}`}
        showDateFilter
        startDate={startDate}
        endDate={endDate}
        onDateRangeChange={handleDateRangeChange}
        emptyTitle="Belum Ada Data Penjualan Paket"
        emptyDescription="Tidak ada data pemesanan pada rentang tanggal dan kategori yang dipilih."
        lastUpdated={lastUpdated}
      />
    </div>
  )
}
