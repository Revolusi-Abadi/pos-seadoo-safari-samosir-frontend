"use client"

import {
  ArrowClockwise,
  Eye,
  FileText,
  Printer,
  WarningCircle,
} from "@phosphor-icons/react"
import { useEffect, useState } from "react"
import { toast } from "sonner"

import { BookingDetailModal } from "@/components/booking-detail-modal"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { StatusBadge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ColumnDef, DataTable } from "@/components/ui/data-table"
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
import { ApiError, getBookingReport, type Booking, type BookingReportResponse } from "@/lib/api-client"
import { printReportDocument } from "@/lib/report-printer"
import { sectionHeroClass } from "@/lib/ui-style"
import { cn, formatRupiah, formatWibDate, formatWibTime, getFirstDayOfCurrentMonthWibDateString, getTodayWibDateString } from "@/lib/utils"

export default function LaporanReservasiPage() {
  const [startDate, setStartDate] = useState<string>(getFirstDayOfCurrentMonthWibDateString)
  const [endDate, setEndDate] = useState<string>(getTodayWibDateString)

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [report, setReport] = useState<BookingReportResponse | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string>("")
  const [selectedBookingForDetail, setSelectedBookingForDetail] = useState<Booking | null>(null)
  const [detailModalOpen, setDetailModalOpen] = useState(false)

  function loadData(sDate: string, eDate: string, isManual = false) {
    setIsLoading(true)
    setError(null)

    getBookingReport(sDate, eDate)
      .then((res) => {
        setReport(res)
        setLastUpdated(
          new Date().toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        )
        if (isManual) {
          toast.success("Laporan reservasi berhasil diperbarui.")
        }
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat laporan reservasi."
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

  const columns: ColumnDef<Booking>[] = [
    {
      key: "booking_number",
      header: "No. Booking",
      accessorKey: "booking_number",
      sortable: true,
      className: "font-semibold text-orange-600 dark:text-orange-400 font-mono",
    },
    {
      key: "customer",
      header: "Nama Pelanggan",
      sortable: true,
      cell: (item) => (
        <span className="font-medium text-foreground">
          {item.customer?.customer_name || "Tamu Walk-in"}
        </span>
      ),
    },
    {
      key: "booking_date",
      header: "Tanggal Sewa",
      sortable: true,
      cell: (item) => (
        <span className="text-foreground font-medium whitespace-nowrap">
          {formatWibDate(item.start_time || item.booking_date)}
        </span>
      ),
    },
    {
      key: "duration_minutes",
      header: "Durasi",
      sortable: true,
      align: "center",
      cell: (item) => <span className="font-semibold text-foreground">{item.duration_minutes} Menit</span>,
    },
    {
      key: "grand_total",
      header: "Total Nilai",
      sortable: true,
      align: "right",
      className: "font-mono font-medium text-foreground",
      cell: (item) => formatRupiah(item.grand_total),
    },
    {
      key: "status",
      header: "Status",
      align: "center",
      sortable: true,
      cell: (item) => <StatusBadge status={item.status} />,
    },
    {
      key: "action",
      header: "Aksi",
      align: "right",
      cell: (item) => (
        <div className="flex items-center justify-end">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setSelectedBookingForDetail(item)
              setDetailModalOpen(true)
            }}
            className="border-border text-foreground hover:bg-muted font-semibold gap-1 text-xs h-8"
            title="Lihat detail lengkap reservasi"
          >
            <Eye className="size-3.5 text-muted-foreground" />
            <span>Detail</span>
          </Button>
        </div>
      ),
    },
  ]

  function handlePrintReport() {
    if (!report) {
      toast.error("Data laporan belum dimuat.")
      return
    }

    printReportDocument({
      title: "Laporan Reservasi & Booking",
      subtitle: "Rekapitulasi seluruh pemesanan sewa jetski, parasailing, dan drone",
      period: { start: startDate, end: endDate },
      kpis: [
        {
          label: "Total Reservasi",
          value: `${report.total_bookings || 0} Booking`,
          description: "Seluruh booking periode ini",
        },
        {
          label: "Total Nilai Booking",
          value: formatRupiah(report.total_revenue || 0),
          description: "Akumulasi nilai transaksi",
        },
        {
          label: "Selesai (Completed)",
          value: `${report.completed_count || 0} Selesai`,
          description: "Booking berlayar sukses",
        },
        {
          label: "Dibatalkan (Cancelled)",
          value: `${report.cancelled_count || 0} Batal`,
          description: "Booking dibatalkan",
        },
      ],
      sections: [
        {
          title: "Daftar Reservasi",
          headers: ["No. Booking", "Nama Pelanggan", "Tanggal", "Jadwal", "Durasi", "Status", "Total Nilai"],
          rows: (report.bookings || []).map((b) => [
            b.booking_number || "-",
            b.customer?.customer_name || "Tamu Walk-in",
            formatWibDate(b.start_time || b.booking_date),
            `${formatWibTime(b.start_time)} - ${formatWibTime(b.end_time)}`,
            `${b.duration_minutes} Mnt`,
            b.status,
            formatRupiah(b.grand_total),
          ]),
          alignments: ["left", "left", "left", "left", "center", "center", "right"],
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
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Laporan Reservasi & Booking</h1>
            <p className="text-muted-foreground">
              Rekapitulasi seluruh pemesanan sewa jetski, durasi bermain, dan status pemesanan.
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
      <MetricCardGrid cols={2}>
        <MetricCard
          title="Total Reservasi Booking"
          value={report?.total_bookings ?? 0}
          description="Jumlah tiket reservasi pada periode ini"
          tone="orange"
          icon={<FileText className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Total Nilai Booking"
          value={formatRupiah(report?.total_revenue ?? 0)}
          description="Akumulasi nilai seluruh pesanan sewa"
          tone="emerald"
          icon={<FileText className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
      </MetricCardGrid>

      {/* Data Table dengan Built-in Date Range Filter */}
      <DataTable
        title="Daftar Reservasi & Booking Sewa"
        lastUpdated={lastUpdated}
        icon={<FileText className="size-5 text-orange-500" />}
        data={report?.bookings ?? []}
        columns={columns}
        isLoading={isLoading}
        showDateFilter
        startDate={startDate}
        endDate={endDate}
        onDateRangeChange={handleDateRangeChange}
        searchPlaceholder="Cari nomor booking atau nama pelanggan..."
        searchableKey={(item) => `${item.booking_number} ${item.customer?.customer_name || ""}`}
        emptyTitle="Tidak Ada Transaksi Reservasi"
        emptyDescription="Tidak ada data reservasi tercatat pada rentang tanggal yang dipilih."
      />

      {/* MODAL POP-UP: DETAIL LENGKAP RESERVASI */}
      <BookingDetailModal
        booking={selectedBookingForDetail}
        open={detailModalOpen}
        onOpenChange={(open) => {
          setDetailModalOpen(open)
          if (!open) setSelectedBookingForDetail(null)
        }}
      />
    </div>
  )
}
