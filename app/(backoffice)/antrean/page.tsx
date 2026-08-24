"use client"

import {
  ArrowClockwise,
  CalendarCheck,
  CheckCircle,
  Clock,
  CreditCard,
  Eye,
  MagnifyingGlass,
  NavigationArrow,
  User,
  WarningCircle,
  XCircle,
} from "@phosphor-icons/react"
import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ColumnDef, DataTable } from "@/components/ui/data-table"
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
import { PermissionGate } from "@/components/permission-gate"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  ApiError,
  getBookings,
  getOperations,
  type Booking,
  type RentalOperation,
} from "@/lib/api-client"
import { sectionHeroClass } from "@/lib/ui-style"
import { cn, formatRupiah, formatWibDate, formatWibTime } from "@/lib/utils"
import {
  getBookingPaymentInfo,
  isBookingScheduleExpired,
} from "@/app/(backoffice)/operasional/page"
import { BookingDetailModal } from "@/components/booking-detail-modal"

type AntreanFilterType = "ALL" | "READY" | "UNPAID" | "EXPIRED"

const filterOptions = [
  { value: "ALL", label: "Semua Antrean" },
  { value: "READY", label: "Siap Check-In (Hanya Lunas)" },
  { value: "UNPAID", label: "Belum Lunas / DP (Kasir)" },
  { value: "EXPIRED", label: "Lewat Jadwal (Expired)" },
]

export default function AntreanPage() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [operations, setOperations] = useState<RentalOperation[]>([])
  const [statusFilter, setStatusFilter] = useState<AntreanFilterType>("ALL")
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string>("")

  // State Modal Detail Booking
  const [detailModalOpen, setDetailModalOpen] = useState(false)
  const [selectedBookingForDetail, setSelectedBookingForDetail] = useState<Booking | null>(null)

  function loadData(isManual = false) {
    setIsLoading(true)
    setError(null)

    Promise.all([
      getBookings(),
      getOperations(),
    ])
      .then(([bookingList, opList]) => {
        setBookings(bookingList)
        setOperations(opList)
        setLastUpdated(
          new Date().toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        )
        if (isManual) {
          toast.success("Data antrean booking berhasil diperbarui.")
        }
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat data antrean."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  useEffect(() => {
    loadData()
  }, [])

  // Filter out completed, cancelled, or draft bookings, and those already in use
  const allPendingBookings = useMemo(() => {
    return bookings.filter((b) => {
      if (b.status === "COMPLETED" || b.status === "CANCELLED" || b.status === "DRAFT") return false
      const alreadyInUse = operations.some((op) => op.booking_id === b.booking_id && op.status === "IN_USE")
      if (alreadyInUse) return false
      return true
    })
  }, [bookings, operations])

  // Filtered by selected tab / dropdown status
  const filteredBookings = useMemo(() => {
    return allPendingBookings.filter((b) => {
      const isExpired = isBookingScheduleExpired(b)
      const payInfo = getBookingPaymentInfo(b)

      if (statusFilter === "EXPIRED") return isExpired
      if (statusFilter === "READY") return payInfo.isEligibleForCheckIn && !isExpired
      if (statusFilter === "UNPAID") return !payInfo.isEligibleForCheckIn && !isExpired
      return true
    })
  }, [allPendingBookings, statusFilter])

  // Metrics summary
  const metrics = useMemo(() => {
    let ready = 0
    let unpaid = 0
    let expired = 0

    allPendingBookings.forEach((b) => {
      const isExp = isBookingScheduleExpired(b)
      const pay = getBookingPaymentInfo(b)

      if (isExp) {
        expired++
      } else if (pay.isEligibleForCheckIn) {
        ready++
      } else {
        unpaid++
      }
    })

    return {
      total: allPendingBookings.length,
      ready,
      unpaid,
      expired,
    }
  }, [allPendingBookings])

  const columns: ColumnDef<Booking>[] = [
    {
      key: "booking_number",
      header: "No. Booking",
      accessorKey: "booking_number",
      sortable: true,
      className: "font-semibold text-orange-600 dark:text-orange-400 font-mono",
    },
    {
      key: "customer_name",
      header: "Nama Tamu",
      sortable: true,
      cell: (b) => (
        <div>
          <div className="font-medium text-foreground flex items-center gap-1.5">
            <User className="size-4 text-muted-foreground" />
            <span>{b.customer?.customer_name || "Tamu Walk-in"}</span>
          </div>
          {b.customer?.phone_number ? (
            <p className="text-xs text-muted-foreground ml-5.5">{b.customer.phone_number}</p>
          ) : null}
        </div>
      ),
    },
    {
      key: "booking_date",
      header: "Tanggal",
      sortable: true,
      cell: (b) => (
        <span className="text-xs font-medium text-foreground whitespace-nowrap">
          {formatWibDate(b.start_time || b.booking_date)}
        </span>
      ),
    },
    {
      key: "schedule",
      header: "Jadwal & Durasi",
      sortable: true,
      cell: (b) => {
        const isExpired = isBookingScheduleExpired(b)
        return (
          <div>
            <div className="flex items-center gap-1 text-xs">
              <Clock className={cn("size-3.5", isExpired ? "text-rose-500" : "text-muted-foreground")} />
              <span className={cn(isExpired && "text-rose-600 dark:text-rose-400 font-medium")}>
                {formatWibTime(b.start_time)} - {formatWibTime(b.end_time)} WIB
              </span>
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-xs text-muted-foreground font-semibold">
                {b.duration_minutes} Menit
              </span>
              {isExpired ? (
                <Badge className="bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30 text-[10px] py-0 px-1.5">
                  Lewat Jadwal
                </Badge>
              ) : null}
            </div>
          </div>
        )
      },
    },
    {
      key: "jetski",
      header: "Alokasi Armada",
      cell: (b) => {
        const assignedJetski = b.details?.map((d) => d.jetski?.jetski_code).filter(Boolean).join(", ")
        return assignedJetski ? (
          <Badge variant="outline" className="font-mono text-xs border-orange-500/40 text-orange-600 dark:text-orange-400 bg-orange-500/10">
            {assignedJetski}
          </Badge>
        ) : (
          <span className="text-xs text-muted-foreground italic">Pilih saat check-in</span>
        )
      },
    },
    {
      key: "payment_status",
      header: "Status Pembayaran",
      align: "center",
      cell: (b) => {
        const payInfo = getBookingPaymentInfo(b)
        return (
          <Badge className={cn("border font-semibold text-xs", payInfo.badgeClass)}>
            {payInfo.label}
          </Badge>
        )
      },
    },
    {
      key: "grand_total",
      header: "Total Tagihan",
      align: "right",
      sortable: true,
      className: "font-mono font-medium text-sm text-foreground",
      cell: (b) => formatRupiah(b.grand_total),
    },
    {
      key: "action",
      header: "Aksi Terkait",
      align: "right",
      cell: (b) => {
        const isExpired = isBookingScheduleExpired(b)
        const payInfo = getBookingPaymentInfo(b)

        return (
          <div className="flex items-center justify-end gap-1.5">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setSelectedBookingForDetail(b)
                setDetailModalOpen(true)
              }}
              className="border-orange-500/40 text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-950/30 gap-1 font-semibold text-xs h-8"
              title="Lihat rincian lengkap reservasi"
            >
              <Eye className="size-3.5" />
              <span>Detail</span>
            </Button>

            <PermissionGate permission="OPERATION_EXECUTE">
              {isExpired ? (
                <Button
                  size="sm"
                  disabled
                  variant="outline"
                  className="border-rose-300 dark:border-rose-900 text-rose-500 opacity-60 cursor-not-allowed text-xs h-8"
                  title="Jadwal sewa telah melewati batas jam selesai"
                >
                  Jadwal Berakhir
                </Button>
              ) : payInfo.isEligibleForCheckIn ? (
                <Button
                  size="sm"
                  variant="default"
                  render={<Link href="/operasional" />}
                  className="bg-orange-500 hover:bg-orange-600 text-white font-semibold gap-1.5 shadow-sm text-xs h-8"
                >
                  <NavigationArrow className="size-3.5" /> Ke Operasional
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="outline"
                  render={<Link href="/pembayaran" />}
                  className="border-amber-500/40 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30 gap-1.5 font-medium text-xs h-8"
                >
                  <CreditCard className="size-3.5" /> Pelunasan di Kasir
                </Button>
              )}
            </PermissionGate>
          </div>
        )
      },
    },
  ]

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className={sectionHeroClass}>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">
              OPERASIONAL & TRANSAKSI
            </p>
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">
              Antrean Booking
            </h1>
            <p className="text-muted-foreground">
              Pantau seluruh daftar antrean reservasi tamu, status pembayaran DP/Lunas, dan rekaman jadwal yang telah lewat waktu.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadData(true)}
              disabled={isLoading}
              className="gap-1.5"
            >
              <ArrowClockwise className={cn("size-4", isLoading && "animate-spin")} />
              Segarkan
            </Button>
          </div>
        </div>
      </div>

      {error ? (
        <Alert variant="destructive">
          <WarningCircle className="size-5" weight="fill" />
          <AlertTitle>Gagal Memuat Antrean</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* Metrics Header */}
      <MetricCardGrid cols={4}>
        <MetricCard
          title="Total Antrean"
          value={metrics.total}
          description="Reservasi aktif hari ini"
          tone="orange"
          icon={<CalendarCheck className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Siap Check-In"
          value={metrics.ready}
          description="Lunas atau DP terbayar"
          tone="emerald"
          icon={<CheckCircle className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Belum Bayar"
          value={metrics.unpaid}
          description="Wajib ke kasir pembayaran"
          tone="amber"
          icon={<CreditCard className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Lewat Jadwal"
          value={metrics.expired}
          description="Melewati jam selesai sewa"
          tone="rose"
          icon={<XCircle className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
      </MetricCardGrid>

      {/* Main Table */}
      <DataTable
        title="Daftar Seluruh Antrean Booking"
        lastUpdated={lastUpdated}
        icon={<CalendarCheck className="size-5 text-orange-500" />}
        data={filteredBookings}
        columns={columns}
        isLoading={isLoading}
        showDateFilter
        dateKey="booking_date"
        searchPlaceholder="Cari nomor booking, nama tamu, atau nomor telepon..."
        searchableKey={(b) => `${b.booking_number} ${b.customer?.customer_name || ""} ${b.customer?.phone_number || ""}`}
        emptyTitle="Tidak Ada Data Antrean"
        emptyDescription="Tidak ditemukan data reservasi yang sesuai dengan kriteria filter saat ini."
        filterSlot={
          <div className="w-full sm:w-64">
            <Select
              value={statusFilter}
              onValueChange={(val) => setStatusFilter(val as AntreanFilterType)}
            >
              <SelectTrigger id="status_filter" className="w-full">
                <SelectValue placeholder="Filter Status" />
              </SelectTrigger>
              <SelectContent>
                {filterOptions.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        }
      />

      {/* Modal Detail Booking */}
      <BookingDetailModal
        open={detailModalOpen}
        onOpenChange={setDetailModalOpen}
        booking={selectedBookingForDetail}
      />
    </div>
  )
}
