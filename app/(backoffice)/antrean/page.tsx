"use client"

import {
  AirplaneTilt,
  ArrowClockwise,
  CalendarCheck,
  CheckCircle,
  Clock,
  CreditCard,
  Eye,
  MagnifyingGlass,
  NavigationArrow,
  Parachute,
  Trash,
  User,
  Waves,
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Spinner } from "@/components/ui/spinner"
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
  deleteBooking,
  getBookings,
  getJetskiOperations,
  getParasailingOperations,
  type Booking,
} from "@/lib/api-client"
import { sectionHeroClass } from "@/lib/ui-style"
import { cn, formatRupiah, formatWibDate, formatWibTime } from "@/lib/utils"
import {
  getBookingPaymentInfo,
  isBookingScheduleExpired,
} from "@/components/shared-operasional"
import { BookingDetailModal } from "@/components/booking-detail-modal"
import { useSessionUser } from "@/hooks/use-session-user"

type AntreanFilterType = "ALL" | "READY" | "UNPAID" | "EXPIRED"

const filterOptions = [
  { value: "ALL", label: "Semua Antrean" },
  { value: "READY", label: "Siap Check-In (Hanya Lunas)" },
  { value: "UNPAID", label: "Belum Lunas / DP (Kasir)" },
  { value: "EXPIRED", label: "Lewat Jadwal (Expired)" },
]

export default function AntreanPage() {
  const user = useSessionUser()
  const isFinance = user?.role_name?.toUpperCase() === "FINANCE" || user?.role_id === 5

  const [bookings, setBookings] = useState<Booking[]>([])
  const [operations, setOperations] = useState<any[]>([])
  const [statusFilter, setStatusFilter] = useState<AntreanFilterType>("ALL")
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string>("")

  // State Modal Detail Booking
  const [detailModalOpen, setDetailModalOpen] = useState(false)
  const [selectedBookingForDetail, setSelectedBookingForDetail] = useState<Booking | null>(null)

  // State Modal Hapus Booking Langsung (Khusus Admin)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [selectedBookingForDelete, setSelectedBookingForDelete] = useState<Booking | null>(null)
  const [isDeletingBooking, setIsDeletingBooking] = useState(false)

  async function handleDirectDeleteBooking() {
    if (!selectedBookingForDelete) return
    setIsDeletingBooking(true)
    try {
      await deleteBooking(selectedBookingForDelete.booking_id)
      toast.success(`Booking ${selectedBookingForDelete.booking_number} beserta seluruh transaksi terkait berhasil dihapus.`)
      setDeleteConfirmOpen(false)
      setSelectedBookingForDelete(null)
      loadData(true)
    } catch (err: any) {
      toast.error(err.message || "Gagal menghapus booking.")
    } finally {
      setIsDeletingBooking(false)
    }
  }

  function loadData(isManual = false) {
    setIsLoading(true)
    setError(null)

    Promise.all([
      getBookings(),
      getJetskiOperations(),
      getParasailingOperations(),
    ])
      .then(([bookingList, jetskiOps, parasailingOps]) => {
        setBookings(bookingList)
        const combinedOps = [
          ...(jetskiOps || []).map(o => ({...o, service_type: "JETSKI"})),
          ...(parasailingOps || []).map(o => ({...o, service_type: "PARASAILING"}))
        ] as any[]
        setOperations(combinedOps)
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
      className: "font-semibold text-primary font-mono",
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
              <Clock className={cn("size-3.5", isExpired ? "text-destructive" : "text-muted-foreground")} />
              <span className={cn(isExpired ? "text-destructive font-semibold" : "text-foreground")}>
                {formatWibTime(b.start_time)} - {formatWibTime(b.end_time)} WIB
              </span>
            </div>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-xs text-muted-foreground font-semibold">
                
              </span>
              {isExpired ? (
                <Badge variant="danger" className="text-[10px] py-0 px-1.5">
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
          <Badge variant="jetski" className="font-mono text-xs">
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
          <Badge variant={payInfo.variant}>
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
              className="gap-1 font-semibold text-xs h-8"
              title="Lihat rincian lengkap reservasi"
            >
              <Eye className="size-3.5" />
              <span>Detail</span>
            </Button>

            {!isFinance ? (
              <PermissionGate permission="OPERATION_EXECUTE">
                {payInfo.isEligibleForCheckIn ? (
                  <Button
                    size="sm"
                    variant="default"
                    render={<Link href={`/operasional?booking_id=${b.booking_id}`} />}
                    className="font-semibold gap-1.5 shadow-xs text-xs h-8 cursor-pointer"
                  >
                    <NavigationArrow className="size-3.5" /> Check-In
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    variant="default"
                    render={<Link href={`/pembayaran?booking_id=${b.booking_id}`} />}
                    className="font-semibold gap-1.5 shadow-xs text-xs h-8 cursor-pointer"
                  >
                    <CreditCard className="size-3.5" /> Kasir
                  </Button>
                )}
              </PermissionGate>
            ) : null}

            {/* Tombol Hapus Booking Langsung (Khusus Admin / AUTH_VOID) */}
            <PermissionGate permission="AUTH_VOID">
              {b.status !== "COMPLETED" && (b.status as string) !== "IN_USE" && b.status !== "CHECKED_IN" ? (
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => {
                    setSelectedBookingForDelete(b)
                    setDeleteConfirmOpen(true)
                  }}
                  className="gap-1 font-semibold text-xs h-8 bg-rose-600 hover:bg-rose-700 text-white cursor-pointer px-2.5"
                  title="Hapus Booking & Seluruh Payment Terkait"
                >
                  <Trash className="size-3.5" />
                  <span className="hidden xl:inline">Hapus</span>
                </Button>
              ) : null}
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
            <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">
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
              Segarkan Data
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

      {/* Main Table */}
      <DataTable
        title="Daftar Antrean Reservasi"
        lastUpdated={lastUpdated}
        icon={<CalendarCheck className="size-5 text-primary" />}
        data={filteredBookings}
        columns={columns}
        isLoading={isLoading}
        showDateFilter
        dateKey="booking_date"
        searchPlaceholder="Cari nomor booking, nama tamu, atau nomor telepon..."
        searchableKey={(b) => `${b.booking_number} ${b.customer?.customer_name || ""} ${b.customer?.phone_number || ""}`}
        emptyTitle="Tidak Ada Data Antrean"
        emptyDescription="Tidak ditemukan data reservasi yang sesuai dengan kriteria filter saat ini."
        allowViewSwitch={true}
        defaultViewMode="table"
        gridClassName="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
        renderCard={(b) => {
          const isExpired = isBookingScheduleExpired(b)
          const payInfo = getBookingPaymentInfo(b)
          const details = b.details || []

          const jetskiDetails = details.filter((d) => d.item_type === "JETSKI")
          const parasailingDetails = details.filter((d) => d.item_type === "PARASAILING")
          const droneDetails = details.filter((d) => d.item_type === "DRONE" || d.item_type === "DRONE_JETSKI" || d.item_type === "DRONE_PARASAILING")

          const totalJetski = jetskiDetails.reduce((sum, d) => sum + (d.quantity || 1), 0)
          const totalParasailing = parasailingDetails.reduce((sum, d) => sum + (d.quantity || 1), 0)
          const totalDrone = droneDetails.reduce((sum, d) => sum + (d.quantity || 1), 0)

          return (
            <div
              key={b.booking_id}
              className="flex flex-col justify-between space-y-4 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xs hover:shadow-md transition-all"
            >
              <div className="space-y-3">
                {/* Top Bar: Booking Number & Badges */}
                <div className="flex items-start justify-between gap-2 border-b border-border/60 pb-2.5">
                  <div className="space-y-0.5">
                    <span className="font-mono font-bold text-primary text-sm">
                      {b.booking_number}
                    </span>
                    <p className="text-[11px] text-muted-foreground">
                      {formatWibDate(b.start_time || b.booking_date)}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <Badge variant={payInfo.variant} className="text-[11px]">
                      {payInfo.label}
                    </Badge>
                    {isExpired ? (
                      <Badge variant="danger" className="text-[10px] py-0 px-1.5">
                        Lewat Jadwal
                      </Badge>
                    ) : null}
                  </div>
                </div>

                {/* Customer Details */}
                <div className="space-y-1">
                  <p className="font-bold text-foreground text-sm flex items-center gap-1.5 truncate">
                    <User className="size-4 text-muted-foreground shrink-0" />
                    <span>{b.customer?.customer_name || "Tamu Walk-in"}</span>
                  </p>
                  {b.customer?.phone_number ? (
                    <p className="font-mono text-xs text-muted-foreground pl-5.5">
                      {b.customer.phone_number}
                    </p>
                  ) : null}
                </div>

                {/* Schedule Time */}
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground bg-muted/40 p-2 rounded-lg">
                  <Clock className={cn("size-3.5 shrink-0", isExpired ? "text-destructive" : "text-primary")} />
                  <span className={cn(isExpired ? "text-destructive font-semibold" : "text-foreground font-medium")}>
                    {formatWibTime(b.start_time)} - {formatWibTime(b.end_time)} WIB
                  </span>
                </div>

                {/* Service Badges */}
                <div className="flex flex-wrap gap-1.5 pt-0.5">
                  {totalJetski > 0 ? (
                    <Badge variant="jetski" size="sm">
                      <Waves className="size-3 mr-1" />
                      <span>{totalJetski} Jetski</span>
                    </Badge>
                  ) : null}
                  {totalParasailing > 0 ? (
                    <Badge variant="parasailing" size="sm">
                      <Parachute className="size-3 mr-1" />
                      <span>{totalParasailing} Parasailing</span>
                    </Badge>
                  ) : null}
                  {totalDrone > 0 ? (
                    <Badge variant="drone" size="sm">
                      <AirplaneTilt className="size-3 mr-1" />
                      <span>{totalDrone} Drone</span>
                    </Badge>
                  ) : null}
                </div>
              </div>

              {/* Bottom: Total Bill & Action Buttons */}
              <div className="space-y-3 pt-3 border-t border-border/60">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground">Total Tagihan:</span>
                  <span className="font-mono font-bold text-sm text-foreground">
                    {formatRupiah(b.grand_total)}
                  </span>
                </div>

                <div className="flex flex-col gap-2">
                  <div className={cn("grid gap-2", isFinance ? "grid-cols-1" : "grid-cols-2")}>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelectedBookingForDetail(b)
                        setDetailModalOpen(true)
                      }}
                      className="gap-1 font-semibold text-xs h-8 cursor-pointer"
                    >
                      <Eye className="size-3.5" />
                      <span>Detail</span>
                    </Button>

                    {!isFinance ? (
                      <PermissionGate permission="OPERATION_EXECUTE">
                        {payInfo.isEligibleForCheckIn ? (
                          <Button
                            size="sm"
                            variant="default"
                            render={<Link href={`/operasional?booking_id=${b.booking_id}`} />}
                            className="font-semibold gap-1.5 shadow-xs text-xs h-8 cursor-pointer"
                          >
                            <NavigationArrow className="size-3.5" /> Check-In
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="default"
                            render={<Link href={`/pembayaran?booking_id=${b.booking_id}`} />}
                            className="font-semibold gap-1.5 shadow-xs text-xs h-8 cursor-pointer"
                          >
                            <CreditCard className="size-3.5" /> Kasir
                          </Button>
                        )}
                      </PermissionGate>
                    ) : null}
                  </div>

                  {/* Tombol Hapus Langsung di Kartu Khusus Admin */}
                  <PermissionGate permission="AUTH_VOID">
                    {b.status !== "COMPLETED" && (b.status as string) !== "IN_USE" && b.status !== "CHECKED_IN" ? (
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => {
                          setSelectedBookingForDelete(b)
                          setDeleteConfirmOpen(true)
                        }}
                        className="w-full gap-1.5 font-semibold text-xs h-8 bg-rose-600 hover:bg-rose-700 text-white cursor-pointer"
                      >
                        <Trash className="size-3.5" />
                        <span>Hapus Booking</span>
                      </Button>
                    ) : null}
                  </PermissionGate>
                </div>
              </div>
            </div>
          )
        }}
        filters={[
          {
            key: "status",
            label: "Status Antrean",
            value: statusFilter,
            onChange: (val) => setStatusFilter(val as AntreanFilterType),
            options: filterOptions.map((opt) => ({
              label: opt.label,
              value: opt.value,
              badgeCount:
                opt.value === "ALL"
                  ? bookings.length
                  : opt.value === "READY"
                  ? metrics.ready
                  : opt.value === "UNPAID"
                  ? metrics.unpaid
                  : metrics.expired,
            })),
          },
        ]}
        onResetFilters={statusFilter !== "ALL" ? () => setStatusFilter("ALL") : undefined}
      />

      {/* Modal Detail Booking */}
      <BookingDetailModal
        open={detailModalOpen}
        onOpenChange={setDetailModalOpen}
        booking={selectedBookingForDetail}
        onDeleted={() => loadData(true)}
      />

      {/* Alert / Dialog Konfirmasi Hapus Booking Langsung Khusus Admin */}
      <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
              <WarningCircle className="size-6" weight="bold" />
              <DialogTitle className="text-base font-bold">
                Hapus Permanen Booking?
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs">
              Tindakan ini akan menghapus booking dan membebaskan slot armada secara permanen.
            </DialogDescription>
          </DialogHeader>

          {selectedBookingForDelete ? (
            <div className="text-xs space-y-2.5 my-2">
              <p className="text-foreground">
                Apakah Anda yakin ingin menghapus booking{" "}
                <strong className="font-mono text-primary">{selectedBookingForDelete.booking_number}</strong> atas nama{" "}
                <strong>{selectedBookingForDelete.customer?.customer_name || "Tamu"}</strong>?
              </p>
              {selectedBookingForDelete.grand_total > 0 ? (
                <div className="p-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300 font-medium">
                  Perhatian: Seluruh rincian pemesanan beserta seluruh riwayat pembayaran kasir terkait ({formatRupiah(selectedBookingForDelete.grand_total)}) akan dihapus secara permanen dari database.
                </div>
              ) : (
                <p className="text-muted-foreground">
                  Seluruh rincian pemesanan akan dihapus dari sistem dan slot armada akan dibebaskan.
                </p>
              )}
            </div>
          ) : null}

          <DialogFooter className="pt-2 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDeleteConfirmOpen(false)}
              disabled={isDeletingBooking}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleDirectDeleteBooking}
              disabled={isDeletingBooking}
              className="bg-rose-600 hover:bg-rose-700 text-white font-semibold gap-1.5 cursor-pointer"
            >
              {isDeletingBooking ? <Spinner className="size-4" /> : <Trash className="size-4" />}
              <span>Ya, Hapus Permanen</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
