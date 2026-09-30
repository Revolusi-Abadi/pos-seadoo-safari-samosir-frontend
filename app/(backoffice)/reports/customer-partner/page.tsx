"use client"

import {
  ArrowClockwise,
  FileText,
  FileXls,
  Handshake,
  Package,
  Printer,
  Receipt,
  Users,
  WarningCircle,
} from "@phosphor-icons/react"
import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { ColumnDef, DataTable } from "@/components/ui/data-table"
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
import {
  getCustomerPartnerReport,
  type CustomerPartnerReportResponse,
  type PartnerBookingDetailItem,
  type PartnerSummaryItem,
} from "@/lib/api-client"
import { exportReportToExcel } from "@/lib/excel-exporter"
import { printReportDocument } from "@/lib/report-printer"
import { sectionHeroClass } from "@/lib/ui-style"
import {
  cn,
  formatRupiah,
  formatWibDate,
  getFirstDayOfCurrentMonthWibDateString,
  getTodayWibDateString,
} from "@/lib/utils"

export default function LaporanCustomerPartnerPage() {
  const [startDate, setStartDate] = useState<string>(getFirstDayOfCurrentMonthWibDateString)
  const [endDate, setEndDate] = useState<string>(getTodayWibDateString)
  const [activeTab, setActiveTab] = useState<"SUMMARY" | "DETAILS">("SUMMARY")

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [report, setReport] = useState<CustomerPartnerReportResponse | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string>("")
  const [selectedPartnerFilter, setSelectedPartnerFilter] = useState<string>("ALL")

  function loadData(sDate: string, eDate: string, partnerId = selectedPartnerFilter, isManual = false) {
    setIsLoading(true)
    setError(null)

    getCustomerPartnerReport(sDate, eDate, partnerId)
      .then((res: CustomerPartnerReportResponse) => {
        setReport(res)
        setLastUpdated(
          new Date().toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        )
        if (isManual) {
          toast.success("Laporan customer partner berhasil diperbarui.")
        }
      })
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : "Gagal memuat laporan customer partner."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  useEffect(() => {
    loadData(startDate, endDate, selectedPartnerFilter)
  }, [])

  function handleDateRangeChange(start: string, end: string) {
    setStartDate(start)
    setEndDate(end)
    loadData(start, end, selectedPartnerFilter, false)
  }

  function handleExportExcel() {
    if (!report) {
      toast.error("Data laporan belum dimuat.")
      return
    }

    exportReportToExcel({
      filename: `Laporan_Customer_Partner_${startDate}_sd_${endDate}`,
      title: "LAPORAN CUSTOMER PARTNER & KOMISI",
      subtitle: "Rekapitulasi paket yang dipesan oleh Customer Partner untuk perhitungan komisi / fee",
      period: { start: startDate, end: endDate },
      sheets: [
        {
          sheetName: "Rekap Per Partner",
          title: "REKAPITULASI PEMESANAN PER CUSTOMER PARTNER",
          kpis: [
            { label: "Total Partner", value: report.total_partners },
            { label: "Total Booking", value: report.total_bookings },
            { label: "Total Paket Dipesan", value: `${report.total_packages} Paket` },
            { label: "Total Nilai Transaksi", value: formatRupiah(report.total_revenue) },
          ],
          headers: ["Kode Partner", "Nama Partner", "No. Telepon", "Total Booking", "Total Paket", "Total Nilai Transaksi"],
          rows: report.summaries.map((s) => [
            s.customer_code,
            s.customer_name,
            s.phone_number || "-",
            s.total_bookings,
            s.total_packages,
            formatRupiah(s.total_amount),
          ]),
        },
        {
          sheetName: "Rincian Paket Detail",
          title: "RINCIAN DETAIL PAKET YANG DIPESAN PARTNER",
          headers: [
            "No. Booking",
            "Tanggal",
            "Waktu",
            "Partner",
            "Tipe Item",
            "Nama Paket",
            "Qty",
            "Harga Satuan",
            "Diskon",
            "Subtotal",
            "Status Booking",
            "Status Bayar",
          ],
          rows: filteredDetails.map((d) => [
            d.booking_number,
            d.booking_date,
            d.start_time,
            d.customer_name,
            d.item_type,
            d.rate_name_snapshot || d.item_type,
            d.quantity,
            formatRupiah(d.unit_price_snapshot),
            formatRupiah(d.discount_amount),
            formatRupiah(d.amount),
            d.booking_status,
            d.payment_status,
          ]),
        },
      ],
    })
  }

  function handlePrintPDF() {
    if (!report) {
      toast.error("Data laporan belum dimuat.")
      return
    }

    printReportDocument({
      title: "LAPORAN CUSTOMER PARTNER & KOMISI",
      subtitle: "Rekapitulasi Paket Reservasi yang Dipesan Customer Partner",
      period: { start: startDate, end: endDate },
      kpis: [
        { label: "Total Partner", value: String(report.total_partners) },
        { label: "Total Booking", value: String(report.total_bookings) },
        { label: "Total Paket Dipesan", value: `${report.total_packages} Paket` },
        { label: "Total Transaksi", value: formatRupiah(report.total_revenue) },
      ],
      sections: [
        {
          title: "Rekapitulasi Per Customer Partner",
          headers: ["Kode", "Nama Partner", "Telepon", "Total Booking", "Total Paket", "Total Transaksi"],
          rows: report.summaries.map((s) => [
            s.customer_code,
            s.customer_name,
            s.phone_number || "-",
            s.total_bookings,
            s.total_packages,
            formatRupiah(s.total_amount),
          ]),
          alignments: ["left", "left", "left", "center", "center", "right"],
        },
      ],
    })
  }

  // Filter Rincian berdasarkan Partner yang dipilih
  const filteredDetails = useMemo(() => {
    if (!report?.details) return []
    if (selectedPartnerFilter === "ALL") return report.details
    return report.details.filter((d) => String(d.customer_id) === selectedPartnerFilter)
  }, [report?.details, selectedPartnerFilter])

  // Opsi dropdown filter partner
  const partnerFilterOptions = useMemo(() => {
    if (!report?.summaries) return [{ label: "Semua Partner", value: "ALL" }]
    return [
      { label: "Semua Partner", value: "ALL" },
      ...report.summaries.map((s) => ({
        label: `${s.customer_name} (${s.total_packages} Paket)`,
        value: String(s.customer_id),
      })),
    ]
  }, [report?.summaries])

  // Kolom Tabel Rekap Per Partner
  const summaryColumns: ColumnDef<PartnerSummaryItem>[] = [
    {
      key: "customer_code",
      header: "Kode Partner",
      accessorKey: "customer_code",
      sortable: true,
      className: "font-mono font-semibold text-purple-600 dark:text-purple-400 text-xs whitespace-nowrap",
    },
    {
      key: "customer_name",
      header: "Nama Partner",
      accessorKey: "customer_name",
      sortable: true,
      className: "font-medium text-foreground text-sm",
    },
    {
      key: "phone_number",
      header: "No. Telepon",
      accessorKey: "phone_number",
      sortable: true,
      cell: (item) => (
        <span className="font-mono text-xs text-muted-foreground">{item.phone_number || "-"}</span>
      ),
    },
    {
      key: "total_bookings",
      header: "Total Booking",
      accessorKey: "total_bookings",
      align: "center",
      sortable: true,
      cell: (item) => (
        <span className="font-semibold text-xs text-foreground">{item.total_bookings} Reservasi</span>
      ),
    },
    {
      key: "total_packages",
      header: "Total Paket Dipesan",
      accessorKey: "total_packages",
      align: "center",
      sortable: true,
      cell: (item) => (
        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/20">
          {item.total_packages} Paket
        </span>
      ),
    },
    {
      key: "total_amount",
      header: "Total Nilai Transaksi",
      accessorKey: "total_amount",
      align: "right",
      sortable: true,
      cell: (item) => (
        <span className="font-mono font-bold text-xs text-foreground">
          {formatRupiah(item.total_amount)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Aksi",
      align: "center",
      cell: (item) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setSelectedPartnerFilter(String(item.customer_id))
            setActiveTab("DETAILS")
          }}
          className="text-[11px] h-7 px-2.5 hover:bg-muted font-medium gap-1 text-purple-700 dark:text-purple-300 border-purple-500/30 hover:bg-purple-500/10"
        >
          <Package className="size-3" />
          Lihat Paket
        </Button>
      ),
    },
  ]

  // Kolom Tabel Rincian Booking Detail
  const detailColumns: ColumnDef<PartnerBookingDetailItem>[] = [
    {
      key: "booking_number",
      header: "No. Booking",
      accessorKey: "booking_number",
      sortable: true,
      className: "font-mono font-semibold text-orange-600 dark:text-orange-400 text-xs whitespace-nowrap",
    },
    {
      key: "booking_date",
      header: "Tanggal & Jam",
      sortable: true,
      cell: (item) => (
        <div className="text-xs">
          <div className="font-medium text-foreground">{formatWibDate(item.booking_date)}</div>
          <div className="text-[10px] text-muted-foreground font-mono">{item.start_time} WIB</div>
        </div>
      ),
    },
    {
      key: "customer_name",
      header: "Customer Partner",
      sortable: true,
      cell: (item) => (
        <div>
          <span className="font-semibold text-purple-700 dark:text-purple-300 text-xs">
            {item.customer_name}
          </span>
          <div className="text-[10px] font-mono text-muted-foreground">{item.customer_code}</div>
        </div>
      ),
    },
    {
      key: "item_type",
      header: "Tipe",
      sortable: true,
      cell: (item) => (
        <span
          className={cn(
            "inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wide uppercase",
            item.item_type === "JETSKI"
              ? "bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/30"
              : item.item_type === "PARASAILING"
              ? "bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/30"
              : "bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/30"
          )}
        >
          {item.item_type}
        </span>
      ),
    },
    {
      key: "rate_name",
      header: "Paket Wisata",
      sortable: true,
      cell: (item) => (
        <span className="font-medium text-foreground text-xs">
          {item.rate_name_snapshot || item.item_type}
        </span>
      ),
    },
    {
      key: "quantity",
      header: "Qty",
      accessorKey: "quantity",
      align: "center",
      sortable: true,
      cell: (item) => (
        <span className="font-bold text-xs text-foreground bg-muted px-2 py-0.5 rounded">
          {item.quantity}x
        </span>
      ),
    },
    {
      key: "unit_price",
      header: "Harga Satuan",
      align: "right",
      cell: (item) => (
        <span className="font-mono text-xs text-muted-foreground">
          {formatRupiah(item.unit_price_snapshot)}
        </span>
      ),
    },
    {
      key: "amount",
      header: "Subtotal",
      align: "right",
      sortable: true,
      cell: (item) => (
        <span className="font-mono font-bold text-xs text-foreground">
          {formatRupiah(item.amount)}
        </span>
      ),
    },
    {
      key: "booking_status",
      header: "Status Booking",
      align: "center",
      sortable: true,
      cell: (item) => (
        <span
          className={cn(
            "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold",
            item.booking_status === "COMPLETED"
              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
              : item.booking_status === "UNSETTLED"
              ? "bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-500/30"
              : item.booking_status === "CONFIRMED"
              ? "bg-amber-500/10 text-amber-700 dark:text-amber-300 border border-amber-500/30"
              : "bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/30"
          )}
        >
          {item.booking_status}
        </span>
      ),
    },
    {
      key: "payment_status",
      header: "Status Bayar",
      align: "center",
      sortable: true,
      cell: (item) => (
        <span
          className={cn(
            "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold",
            item.payment_status === "PAID"
              ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30"
              : item.payment_status === "PARTIAL"
              ? "bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/30"
              : "bg-rose-500/10 text-rose-700 dark:text-rose-300 border border-rose-500/30"
          )}
        >
          {item.payment_status}
        </span>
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
              REPORTING & FINANCE
            </p>
            <h1 className="mt-2 font-heading text-3xl font-semibold text-foreground flex items-center gap-2.5">
              <Handshake className="size-8 text-purple-600 dark:text-purple-400" />
              Laporan Customer Partner
            </h1>
            <p className="text-muted-foreground text-sm">
              Rekapitulasi paket yang dipesan oleh Customer Partner untuk dasar perhitungan komisi dan fee kerja sama.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleExportExcel}
              disabled={isLoading || !report}
              className="gap-1.5"
            >
              <FileXls className="size-4 text-emerald-600" />
              Ekspor Excel
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={handlePrintPDF}
              disabled={isLoading || !report}
              className="gap-1.5"
            >
              <Printer className="size-4" />
              Cetak PDF
            </Button>

            <Button
              variant="outline"
              size="sm"
              onClick={() => loadData(startDate, endDate, selectedPartnerFilter, true)}
              disabled={isLoading}
              className="gap-1.5"
            >
              <ArrowClockwise className={cn("size-4", isLoading && "animate-spin")} />
              Segarkan
            </Button>
          </div>
        </div>

        {lastUpdated ? (
          <p className="mt-3 text-xs text-muted-foreground">
            Terakhir diperbarui: <span className="font-medium text-foreground">{lastUpdated} WIB</span>
          </p>
        ) : null}
      </div>

      {error ? (
        <Alert variant="destructive">
          <WarningCircle className="size-5" weight="fill" />
          <AlertTitle>Gagal Memuat Laporan</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* KPI Metric Cards */}
      <MetricCardGrid className="grid-cols-2 md:grid-cols-4">
        <MetricCard
          title="Total Partner Aktif"
          value={report?.total_partners ?? 0}
          icon={<Users className="size-5 text-purple-500" />}
          description="Partner yang memiliki booking"
          tone="purple"
        />
        <MetricCard
          title="Total Reservasi"
          value={report?.total_bookings ?? 0}
          icon={<Receipt className="size-5 text-blue-500" />}
          description="Pemesanan oleh partner"
          tone="blue"
        />
        <MetricCard
          title="Total Paket Dipesan"
          value={report?.total_packages ?? 0}
          icon={<Package className="size-5 text-emerald-500" />}
          description="Unit paket yang dipesan tamu partner"
          tone="emerald"
        />
        <MetricCard
          title="Total Nilai Transaksi"
          value={formatRupiah(report?.total_revenue ?? 0)}
          icon={<Handshake className="size-5 text-orange-500" />}
          description="Akumulasi tagihan transaksi partner"
          tone="orange"
        />
      </MetricCardGrid>

      {/* Tabs Navigasi: Rekap vs Rincian */}
      <div className="flex border-b border-border gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("SUMMARY")}
          className={cn(
            "pb-3 pt-1 px-4 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2",
            activeTab === "SUMMARY"
              ? "border-purple-600 text-purple-600 dark:border-purple-400 dark:text-purple-400"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <Users className="size-4" />
          Rekap Per Partner ({report?.summaries?.length ?? 0})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("DETAILS")}
          className={cn(
            "pb-3 pt-1 px-4 text-sm font-semibold border-b-2 transition-colors flex items-center gap-2",
            activeTab === "DETAILS"
              ? "border-purple-600 text-purple-600 dark:border-purple-400 dark:text-purple-400"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <FileText className="size-4" />
          Rincian Paket Dipesan ({filteredDetails.length})
        </button>
      </div>

      {/* Tampilan Tabel: Sesuai Tab Aktif */}
      {activeTab === "SUMMARY" ? (
        <DataTable
          title="Rekapitulasi Paket & Nilai Pemesanan Customer Partner"
          icon={<Handshake className="size-5 text-purple-600 dark:text-purple-400" />}
          columns={summaryColumns}
          data={report?.summaries || []}
          isLoading={isLoading}
          searchPlaceholder="Cari nama partner atau kode..."
          getRowKey={(item) => String(item.customer_id)}
          showDateFilter={true}
          startDate={startDate}
          endDate={endDate}
          onDateRangeChange={handleDateRangeChange}
        />
      ) : (
        <DataTable
          title="Rincian Seluruh Paket Pemesanan Customer Partner"
          icon={<Package className="size-5 text-purple-600 dark:text-purple-400" />}
          columns={detailColumns}
          data={filteredDetails}
          isLoading={isLoading}
          searchPlaceholder="Cari nomor booking, nama partner, atau paket..."
          getRowKey={(item) => `${item.booking_detail_id}-${item.booking_id}`}
          showDateFilter={true}
          startDate={startDate}
          endDate={endDate}
          onDateRangeChange={handleDateRangeChange}
          filters={[
            {
              key: "partner",
              label: "Filter Partner",
              value: selectedPartnerFilter,
              onChange: (val) => setSelectedPartnerFilter(val),
              options: partnerFilterOptions.map((opt) => ({
                label: opt.label,
                value: opt.value,
              })),
            },
          ]}
          onResetFilters={
            selectedPartnerFilter !== "ALL"
              ? () => setSelectedPartnerFilter("ALL")
              : undefined
          }
        />
      )}
    </div>
  )
}
