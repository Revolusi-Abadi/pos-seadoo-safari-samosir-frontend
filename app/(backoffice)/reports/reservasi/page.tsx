"use client"

import { PageHeader } from "@/components/page-header"
import {
  ArrowClockwise,
  Eye,
  FileText,
  FileXls,
  Funnel,
  Printer,
  Trash,
  WarningCircle,
} from "@phosphor-icons/react"
import { useEffect, useState } from "react"
import { toast } from "sonner"

import { BookingDetailModal } from "@/components/booking-detail-modal"
import { PermissionGate } from "@/components/permission-gate"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge, StatusBadge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ColumnDef, DataTable } from "@/components/ui/data-table"
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
import { CancelBookingDialog } from "@/components/cancel-booking-dialog"
import { ApiError, getBookingReport, type Booking, type BookingReportResponse } from "@/lib/api-client"
import { exportReportToExcel } from "@/lib/excel-exporter"
import { printReportDocument } from "@/lib/report-printer"
import { sectionHeroClass } from "@/lib/ui-style"
import { cn, formatRupiah, formatWibDate, formatWibTime, getFirstDayOfCurrentMonthWibDateString, getTodayWibDateString } from "@/lib/utils"

export default function LaporanReservasiPage() {
  const [startDate, setStartDate] = useState<string>(getFirstDayOfCurrentMonthWibDateString)
  const [endDate, setEndDate] = useState<string>(getTodayWibDateString)
  const [selectedStatus, setSelectedStatus] = useState<string>("ALL")

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [report, setReport] = useState<BookingReportResponse | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string>("")
  const [selectedBookingForDetail, setSelectedBookingForDetail] = useState<Booking | null>(null)
  const [detailModalOpen, setDetailModalOpen] = useState(false)

  // State Modal Hapus Booking Langsung Khusus Admin & Finance
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [selectedBookingForDelete, setSelectedBookingForDelete] = useState<Booking | null>(null)

  function loadData(sDate: string, eDate: string, status = selectedStatus, isManual = false) {
    setIsLoading(true)
    setError(null)

    const statusParam = status === "ALL" ? undefined : status

    getBookingReport(sDate, eDate, statusParam)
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
    loadData(startDate, endDate, selectedStatus)
  }, [])

  function handleDateRangeChange(start: string, end: string) {
    setStartDate(start)
    setEndDate(end)
    loadData(start, end, selectedStatus, false)
  }

  function handleStatusChange(newStatus: string) {
    setSelectedStatus(newStatus)
    loadData(startDate, endDate, newStatus, false)
  }

  const STATUS_LABELS: Record<string, string> = {
    ALL: "Semua Status",
    UNPAID: "Belum Bayar (Draft)",
    DP: "Sudah DP (Uang Muka)",
    PAID_UNCHECKED: "Lunas (Belum Check-In)",
    CHECKED_IN: "Sedang Check-In",
    COMPLETED: "Selesai",
    UNSETTLED: "Selesai Main, Belum Lunas (Unsettled)",
    CANCELLED: "Dibatalkan",
  }

  function handleExportExcel() {
    if (!report) {
      toast.error("Data laporan belum dimuat.")
      return
    }

    const statusSuffix = selectedStatus !== "ALL" ? `_${selectedStatus}` : ""
    const statusSubtitle = selectedStatus !== "ALL" ? ` - Status: ${STATUS_LABELS[selectedStatus] || selectedStatus}` : ""

    exportReportToExcel({
      filename: `Laporan_Reservasi_${startDate}_sd_${endDate}${statusSuffix}`,
      title: "LAPORAN RESERVASI & BOOKING SEWA",
      subtitle: `Rekapitulasi seluruh pemesanan sewa jetski dan durasi bermain${statusSubtitle}`,
      period: { start: startDate, end: endDate },
      kpis: [
        { label: "Total Reservasi", value: `${report.total_bookings || 0} Booking` },
        { label: "Total Nilai Booking", value: formatRupiah(report.total_revenue || 0) },
        { label: "Selesai (Completed)", value: `${report.completed_count || 0} Booking` },
        { label: "Dibatalkan (Cancelled)", value: `${report.cancelled_count || 0} Booking` },
      ],
      sheetName: "Data Reservasi",
      headers: [
        "No. Booking",
        "Nama Pelanggan",
        "No. Telepon",
        "Tanggal Main",
        "Jam Mulai",
        "Jam Selesai",
        "Status",
        "Subtotal (Rp)",
        "Diskon (Rp)",
        "Biaya Tambahan (Rp)",
        "Total Tagihan (Rp)",
        "Dibuat Oleh",
        "Terakhir Diedit",
      ],
      rows: (report.bookings || []).map((b) => [
        b.booking_number || "-",
        b.customer?.customer_name || "Tamu Walk-in",
        b.customer?.phone_number || "-",
        formatWibDate(b.start_time || b.booking_date),
        formatWibTime(b.start_time),
        formatWibTime(b.end_time),
        b.status,
        b.subtotal,
        b.discount_amount,
        b.additional_fee,
        b.grand_total,
        b.creator?.user_name || b.creator?.username || (b.created_by ? `User #${b.created_by}` : "-"),
        b.updater?.user_name || b.updater?.username || (b.updated_by ? `User #${b.updated_by}` : "-"),
      ]),
    })
    toast.success("File Excel berhasil diunduh.")
  }

  const columns: ColumnDef<Booking>[] = [
    {
      key: "booking_number",
      header: "No. Booking",
      accessorKey: "booking_number",
      sortable: true,
      className: "font-semibold text-orange-600 dark:text-orange-400 font-mono",
      cell: (item) => (
        <div className="flex flex-col items-start gap-0.5">
          <span className="font-mono font-semibold text-orange-600 dark:text-orange-400">
            {item.booking_number}
          </span>
          {item.is_custom_entry ? (
            <Badge
              variant="outline"
              className="text-[10px] px-1.5 py-0 border-violet-500/50 bg-violet-500/15 text-violet-700 dark:text-violet-300 font-sans font-semibold"
              title={item.custom_entry_reason || "Reservasi Custom Admin"}
            >
              Custom Admin
            </Badge>
          ) : null}
        </div>
      ),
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
      key: "schedule",
      header: "Jadwal",
      sortable: true,
      cell: (item) => (
        <span className="font-mono text-xs text-muted-foreground whitespace-nowrap">
          {formatWibTime(item.start_time)} - {formatWibTime(item.end_time)} WIB
        </span>
      ),
    },
    {
      key: "creator",
      header: "Petugas",
      sortable: true,
      cell: (item) => {
        const creatorName = item.creator?.user_name || item.creator?.username || (item.created_by ? `User #${item.created_by}` : "-")
        const updaterName = item.updater?.user_name || item.updater?.username || (item.updated_by ? `User #${item.updated_by}` : null)
        const isEdited = updaterName && item.updated_by && item.created_by !== item.updated_by

        return (
          <div className="space-y-0.5 min-w-[100px]">
            <span className="font-medium text-foreground text-xs block">
              {creatorName}
            </span>
            {isEdited ? (
              <span className="text-[10px] text-muted-foreground block">
                Edit: {updaterName}
              </span>
            ) : null}
          </div>
        )
      },
    },
    {
      key: "status",
      header: "Status",
      accessorKey: "status",
      sortable: true,
      cell: (item) => <StatusBadge status={item.status} />,
    },
    {
      key: "subtotal",
      header: "Sebelum Diskon",
      accessorKey: "subtotal",
      sortable: true,
      className: "text-right font-mono text-muted-foreground whitespace-nowrap text-xs",
      cell: (item) => {
        const subtotal = item.subtotal && item.subtotal > 0 ? item.subtotal : item.grand_total
        return formatRupiah(subtotal)
      },
    },
    {
      key: "discount",
      header: "Diskon",
      accessorKey: "discount_amount",
      sortable: true,
      className: "text-right font-mono whitespace-nowrap text-xs",
      cell: (item) => {
        const discountAmount = item.discount_amount ?? 0
        if (discountAmount <= 0) {
          return <span className="text-muted-foreground">-</span>
        }
        return (
          <div className="space-y-0.5">
            <span className="font-semibold text-rose-600 dark:text-rose-400">
              -{formatRupiah(discountAmount)}
            </span>
            {item.discount_percent && item.discount_percent > 0 ? (
              <span className="text-[10px] text-muted-foreground block">
                ({item.discount_percent}%)
              </span>
            ) : null}
          </div>
        )
      },
    },
    {
      key: "grand_total",
      header: "Setelah Diskon",
      accessorKey: "grand_total",
      sortable: true,
      className: "text-right font-mono font-bold text-foreground whitespace-nowrap text-xs",
      cell: (item) => formatRupiah(item.grand_total),
    },
    {
      key: "actions",
      header: "",
      className: "text-right w-32",
      cell: (item) => (
        <div className="flex items-center justify-end gap-1.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSelectedBookingForDetail(item)
              setDetailModalOpen(true)
            }}
            className="gap-1 text-xs h-7 px-2"
          >
            <Eye className="size-3.5" />
            <span>Detail</span>
          </Button>

          <PermissionGate permission="AUTH_VOID">
            {(item.status as string) !== "IN_USE" && (item.status as string) !== "CANCELLED" ? (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => {
                  setSelectedBookingForDelete(item)
                  setDeleteConfirmOpen(true)
                }}
                className="gap-1 text-xs h-7 px-2 bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
                title="Batalkan Booking & Void Seluruh Pembayaran Terkait"
              >
                <Trash className="size-3.5" />
                <span>Hapus</span>
              </Button>
            ) : null}
          </PermissionGate>
        </div>
      ),
    },
  ]

  function handlePrintReport() {
    if (!report) {
      toast.error("Data laporan belum dimuat.")
      return
    }

    const statusSubtitle = selectedStatus !== "ALL" ? ` - Status: ${STATUS_LABELS[selectedStatus] || selectedStatus}` : ""

    printReportDocument({
      title: "Laporan Reservasi & Booking",
      subtitle: `Rekapitulasi seluruh transaksi pemesanan sewa armada jetski${statusSubtitle}`,
      period: { start: startDate, end: endDate },
      orientation: "landscape",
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
          headers: [
            "No. Booking",
            "Nama Pelanggan",
            "Tanggal",
            "Jadwal",
            "Status",
            "Sebelum Diskon",
            "Diskon",
            "Setelah Diskon",
          ],
          rows: (report.bookings || []).map((b) => [
            b.booking_number || "-",
            b.customer?.customer_name || "Tamu Walk-in",
            formatWibDate(b.start_time || b.booking_date),
            `${formatWibTime(b.start_time)} - ${formatWibTime(b.end_time)}`,
            b.status,
            formatRupiah(b.subtotal && b.subtotal > 0 ? b.subtotal : b.grand_total),
            b.discount_amount && b.discount_amount > 0 ? `-${formatRupiah(b.discount_amount)}` : "-",
            formatRupiah(b.grand_total),
          ]),
          alignments: ["left", "left", "left", "left", "center", "right", "right", "right"],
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
              onClick={() => loadData(startDate, endDate, selectedStatus, true)}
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
          Laporan Reservasi & Booking
        </h1>
        <p className="text-muted-foreground">
          Rekapitulasi seluruh pemesanan sewa jetski, durasi bermain, dan status
          pemesanan.
        </p>
      </PageHeader>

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

      {/* Data Table dengan Built-in Date Range Filter & Status Filter */}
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
        filters={[
          {
            key: "status",
            label: "Status Booking",
            icon: <Funnel className="size-3.5 text-orange-500" />,
            value: selectedStatus,
            onChange: handleStatusChange,
            width: "w-44",
            options: [
              { label: "Semua Status", value: "ALL" },
              { label: "Belum Bayar (Draft)", value: "UNPAID" },
              { label: "Sudah DP (Uang Muka)", value: "DP" },
              { label: "Lunas (Belum Check-In)", value: "PAID_UNCHECKED" },
              { label: "Sedang Check-In", value: "CHECKED_IN" },
              { label: "Selesai (Completed)", value: "COMPLETED" },
              { label: "Belum Lunas (Unsettled)", value: "UNSETTLED" },
              { label: "Dibatalkan (Cancelled)", value: "CANCELLED" },
            ],
          },
        ]}
        onResetFilters={() => {
          setSelectedStatus("ALL")
          loadData(startDate, endDate, "ALL", false)
        }}
        searchPlaceholder="Cari nomor booking atau nama pelanggan..."
        searchableKey={(item) => `${item.booking_number} ${item.customer?.customer_name || ""}`}
        emptyTitle="Tidak Ada Transaksi Reservasi"
        emptyDescription="Tidak ada data reservasi tercatat pada rentang tanggal atau status yang dipilih."
      />

      {/* MODAL POP-UP: DETAIL LENGKAP RESERVASI */}
      <BookingDetailModal
        booking={selectedBookingForDetail}
        open={detailModalOpen}
        onOpenChange={(open) => {
          setDetailModalOpen(open)
          if (!open) setSelectedBookingForDetail(null)
        }}
        onDeleted={() => loadData(startDate, endDate, selectedStatus, false)}
        onUpdated={() => loadData(startDate, endDate, selectedStatus, false)}
      />

      {/* Dialog Pembatalan / Hapus Booking Terpadu dengan Alasan Remark */}
      <CancelBookingDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        booking={selectedBookingForDelete}
        onSuccess={() => {
          setSelectedBookingForDelete(null)
          loadData(startDate, endDate, selectedStatus, false)
        }}
      />
    </div>
  )
}
