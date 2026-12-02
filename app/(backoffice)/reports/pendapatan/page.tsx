"use client"

import { PageHeader } from "@/components/page-header"
import {
  ArrowClockwise,
  CurrencyCircleDollar,
  FileXls,
  Printer,
  Tag,
  TrendUp,
  WarningCircle,
} from "@phosphor-icons/react"
import { useEffect, useState } from "react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ColumnDef, DataTable } from "@/components/ui/data-table"
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ApiError, getRevenueReport, type Payment, type RevenueReportResponse } from "@/lib/api-client"
import { exportReportToExcel } from "@/lib/excel-exporter"
import { printReportDocument } from "@/lib/report-printer"
import { sectionCardClass, sectionHeroClass } from "@/lib/ui-style"
import { cn, formatRupiah, formatWibDate, formatWibDateTime, getFirstDayOfCurrentMonthWibDateString, getTodayWibDateString } from "@/lib/utils"

function getBookingCode(payment: Payment): string {
  return payment.booking?.booking_number || payment.order?.booking?.booking_number || "-"
}

function getCustomerName(payment: Payment): string {
  return (
    payment.booking?.customer?.customer_name ||
    payment.order?.customer?.customer_name ||
    payment.order?.booking?.customer?.customer_name ||
    "Pelanggan Umum"
  )
}

export default function LaporanPendapatanPage() {
  const [startDate, setStartDate] = useState<string>(getFirstDayOfCurrentMonthWibDateString)
  const [endDate, setEndDate] = useState<string>(getTodayWibDateString)

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [report, setReport] = useState<RevenueReportResponse | null>(null)

  function loadData(sDate: string, eDate: string, isManual = false) {
    setIsLoading(true)
    setError(null)

    getRevenueReport(sDate, eDate)
      .then((res) => {
        setReport(res)
        if (isManual) {
          toast.success("Laporan pendapatan berhasil diperbarui.")
        }
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat laporan pendapatan."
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

  function handleExportExcel() {
    if (!report) {
      toast.error("Data laporan belum dimuat.")
      return
    }

    exportReportToExcel({
      filename: `Laporan_Pendapatan_${startDate}_sd_${endDate}`,
      title: "LAPORAN PENDAPATAN & KASIR",
      subtitle: "Rekapitulasi penerimaan kasir dan breakdown metode pembayaran",
      period: { start: startDate, end: endDate },
      sheets: [
        {
          sheetName: "Ringkasan & Metode",
          title: "RINGKASAN PENDAPATAN & METODE BAYAR",
          kpis: [
            { label: "Pendapatan Sebelum Diskon", value: formatRupiah(report.total_gross_revenue || 0) },
            { label: "Total Diskon", value: formatRupiah(report.total_discount || 0) },
            { label: "Total Pendapatan (Setelah Diskon)", value: formatRupiah(report.total_net_revenue || report.total_collected_revenue || 0) },
            { label: "Total Void / Batal", value: formatRupiah(report.total_void_amount || 0) },
            { label: "Jumlah Transaksi Selesai", value: `${report.payments?.length || 0} Transaksi` },
          ],
          headers: ["Metode Pembayaran", "Jumlah Transaksi", "Total Penerimaan (Rp)"],
          rows: (report.method_breakdowns || []).map((m) => [
            m.payment_method_name,
            m.transaction_count,
            m.total_amount,
          ]),
        },
        {
          sheetName: "Rincian Transaksi",
          title: "RINCIAN SELURUH TRANSAKSI PEMBAYARAN",
          headers: ["No. Transaksi", "Kode Booking", "Nama Pelanggan", "Waktu Check-In", "Tanggal Bayar", "Metode Pembayaran", "Status", "Nominal (Rp)"],
          rows: (report.payments || []).map((p) => [
            p.payment_number || "-",
            getBookingCode(p),
            getCustomerName(p),
            p.booking?.checked_in_at
              ? formatWibDateTime(p.booking.checked_in_at)
              : p.booking?.status === "CHECKED_IN" || p.booking?.status === "COMPLETED" || p.booking?.status === "UNSETTLED"
                ? formatWibDateTime(p.booking.start_time)
                : "Belum Check-In",
            formatWibDateTime(p.payment_date),
            p.payment_method?.payment_method_name || "-",
            p.status,
            p.amount,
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

    printReportDocument({
      title: "Laporan Pendapatan & Kasir",
      subtitle: "Rekapitulasi penerimaan uang kasir dan breakdown metode pembayaran",
      period: { start: startDate, end: endDate },
      orientation: "landscape",
      kpis: [
        {
          label: "Sebelum Diskon",
          value: formatRupiah(report.total_gross_revenue || 0),
          description: "Subtotal nilai sewa",
        },
        {
          label: "Total Diskon",
          value: formatRupiah(report.total_discount || 0),
          description: "Total potongan sewa",
        },
        {
          label: "Total Pendapatan",
          value: formatRupiah(report.total_net_revenue || report.total_collected_revenue || 0),
          description: "Setelah diskon (check-in)",
        },
        {
          label: "Total Void",
          value: formatRupiah(report.total_void_amount || 0),
          description: "Akumulasi pembatalan",
        },
        {
          label: "Transaksi Selesai",
          value: `${report.payments?.length || 0} Struk`,
          description: "Total pembayaran kasir",
        },
      ],
      sections: [
        {
          title: "Breakdown Metode Pembayaran",
          headers: ["Metode Pembayaran", "Jumlah Transaksi", "Total Penerimaan"],
          rows: (report.method_breakdowns || []).map((m) => [
            m.payment_method_name,
            m.transaction_count,
            formatRupiah(m.total_amount),
          ]),
          alignments: ["left", "center", "right"],
        },
        {
          title: "Rincian Transaksi Pembayaran",
          headers: ["No. Transaksi", "Kode Booking", "Nama Pelanggan", "Waktu Check-In", "Tanggal Bayar", "Metode", "Status", "Nominal"],
          rows: (report.payments || []).map((p) => [
            p.payment_number || "-",
            getBookingCode(p),
            getCustomerName(p),
            p.booking?.checked_in_at
              ? formatWibDateTime(p.booking.checked_in_at)
              : p.booking?.status === "CHECKED_IN" || p.booking?.status === "COMPLETED" || p.booking?.status === "UNSETTLED"
                ? formatWibDateTime(p.booking.start_time)
                : "Belum Check-In",
            formatWibDateTime(p.payment_date),
            p.payment_method?.payment_method_name || "-",
            p.status,
            formatRupiah(p.amount),
          ]),
          alignments: ["left", "left", "left", "left", "left", "left", "center", "right"],
        },
      ],
    })
  }

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <PageHeader
        className={sectionHeroClass}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadData(startDate, endDate, true)}
              disabled={isLoading}
              className="gap-1.5"
            >
              <ArrowClockwise
                className={cn("size-4", isLoading && "animate-spin")}
              />
              Segarkan
            </Button>
            <Button
              onClick={handleExportExcel}
              variant="outline"
              size="sm"
              disabled={isLoading || !report}
              className="gap-1.5 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
            >
              <FileXls className="size-4" /> Export Excel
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
          </>
        }
      >
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">
          LAPORAN & AUDIT
        </p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">
          Laporan Pendapatan & Kasir
        </h1>
        <p className="text-muted-foreground">
          Rekapitulasi penerimaan uang masuk, metode pembayaran kasir, dan transaksi
          yang dibatalkan (void).
        </p>
      </PageHeader>

      {error ? (
        <Alert variant="destructive">
          <WarningCircle className="size-5" weight="fill" />
          <AlertTitle>Gagal Memuat Laporan</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* KPI Cards: Ringkasan Pendapatan & Kasir (Hanya dari booking yang minimal sudah check-in) */}
      <MetricCardGrid cols={4}>
        <MetricCard
          title="Pendapatan Sebelum Diskon"
          value={formatRupiah(report?.total_gross_revenue ?? 0)}
          description="Subtotal booking (minimal check-in)"
          tone="blue"
          icon={<CurrencyCircleDollar className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Total Diskon"
          value={formatRupiah(report?.total_discount ?? 0)}
          description="Total potongan voucher & diskon"
          tone="rose"
          icon={<Tag className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Total Pendapatan Setelah Diskon"
          value={formatRupiah(report?.total_net_revenue ?? report?.total_collected_revenue ?? 0)}
          description="Pendapatan bersih booking yang check-in"
          tone="emerald"
          icon={<TrendUp className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Total Pembatalan (Void)"
          value={formatRupiah(report?.total_void_amount ?? 0)}
          description="Akumulasi dana kasir dibatalkan"
          tone="rose"
          icon={<CurrencyCircleDollar className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
      </MetricCardGrid>

      {/* Breakdown Per Metode Pembayaran & Rincian dengan Date Filter */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className={sectionCardClass}>
          <CardHeader className="border-b border-border/80 pb-4">
            <CardTitle className="text-base font-semibold text-foreground">Metode Pembayaran</CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="space-y-4">
              {(report?.method_breakdowns ?? []).length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">Tidak ada data pembayaran.</p>
              ) : (
                (report?.method_breakdowns ?? []).map((method) => (
                  <div key={method.payment_method_name} className="flex items-center justify-between border-b border-border/50 pb-2">
                    <div>
                      <p className="font-medium text-sm text-foreground">{method.payment_method_name}</p>
                      <p className="text-xs text-muted-foreground">{method.transaction_count} Transaksi</p>
                    </div>
                    <p className="font-mono font-semibold text-sm text-emerald-600 dark:text-emerald-400">
                      {formatRupiah(method.total_amount)}
                    </p>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        {/* Tabel Rincian Pembayaran */}
        <div className="lg:col-span-2">
          <DataTable
            title="Rincian Transaksi Pembayaran"
            data={report?.payments ?? []}
            getRowKey={(item) => item.payment_id ?? item.payment_number}
            showDateFilter
            startDate={startDate}
            endDate={endDate}
            onDateRangeChange={handleDateRangeChange}
            isLoading={isLoading}
            searchPlaceholder="Cari kwitansi, booking, atau nama pelanggan..."
            searchableKey={(item) =>
              `${item.payment_number} ${getBookingCode(item)} ${getCustomerName(item)} ${item.payment_method?.payment_method_name || ""}`
            }
            columns={[
              {
                key: "payment_number",
                header: "No. Kwitansi",
                accessorKey: "payment_number",
                sortable: true,
                className: "font-mono font-semibold text-xs text-orange-600 dark:text-orange-400 whitespace-nowrap",
              },
              {
                key: "booking_code",
                header: "Kode Booking",
                sortable: true,
                cell: (item) => {
                  const code = getBookingCode(item)
                  const isCustom = Boolean(item.booking?.is_custom_entry || item.order?.booking?.is_custom_entry)
                  const customReason = item.booking?.custom_entry_reason || item.order?.booking?.custom_entry_reason || "Reservasi Custom Admin"
                  return (
                    <div className="flex flex-col items-start gap-0.5">
                      <span
                        className={cn(
                          "text-xs whitespace-nowrap",
                          code !== "-"
                            ? "font-mono font-semibold text-sky-600 dark:text-sky-400"
                            : "text-muted-foreground"
                        )}
                      >
                        {code}
                      </span>
                      {isCustom ? (
                        <Badge
                          variant="outline"
                          className="text-[10px] px-1.5 py-0 border-violet-500/50 bg-violet-500/15 text-violet-700 dark:text-violet-300 font-semibold"
                          title={customReason}
                        >
                          Custom Admin
                        </Badge>
                      ) : null}
                    </div>
                  )
                },
              },
              {
                key: "customer_name",
                header: "Nama Pelanggan",
                sortable: true,
                cell: (item) => (
                  <span className="text-xs font-medium text-foreground whitespace-nowrap">
                    {getCustomerName(item)}
                  </span>
                ),
              },
              {
                key: "check_in_time",
                header: "Waktu Check-In",
                sortable: true,
                cell: (item) => (
                  <span className="text-xs font-medium text-foreground whitespace-nowrap">
                    {item.booking?.checked_in_at
                      ? formatWibDateTime(item.booking.checked_in_at)
                      : item.booking?.status === "CHECKED_IN" || item.booking?.status === "COMPLETED" || item.booking?.status === "UNSETTLED"
                        ? formatWibDateTime(item.booking.start_time)
                        : <span className="text-amber-600 dark:text-amber-400">Belum Check-In</span>}
                  </span>
                ),
              },
              {
                key: "method",
                header: "Metode",
                sortable: true,
                cell: (item) => (
                  <span className="font-medium text-xs text-foreground whitespace-nowrap">
                    {item.payment_method?.payment_method_name || "Kasir"}
                  </span>
                ),
              },
              {
                key: "payment_date",
                header: "Tanggal Bayar",
                accessorKey: "payment_date",
                sortable: true,
                cell: (item) => (
                  <span className="text-xs text-muted-foreground whitespace-nowrap">
                    {formatWibDateTime(item.payment_date)}
                  </span>
                ),
              },
              {
                key: "amount",
                header: "Nominal",
                align: "right",
                sortable: true,
                className: "text-right font-mono font-medium text-xs text-foreground whitespace-nowrap",
                cell: (item) => formatRupiah(item.amount),
              },
            ]}
            emptyTitle="Tidak Ada Transaksi Pembayaran"
            emptyDescription="Tidak ada data pembayaran yang tercatat pada rentang tanggal ini."
          />
        </div>
      </div>
    </div>
  )
}
