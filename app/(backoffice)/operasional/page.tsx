"use client"

import {
  ArrowClockwise,
  CalendarCheck,
  CheckCircle,
  Clock,
  CreditCard,
  HandCoins,
  MagnifyingGlass,
  NavigationArrow,
  Plus,
  User,
  Waves,
  WarningCircle,
  Wrench,
} from "@phosphor-icons/react"
import { type FormEvent, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
import { PermissionGate } from "@/components/permission-gate"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  ApiError,
  extendBooking,
  finishRental,
  getBookings,
  getJetskis,
  getOperations,
  startRental,
  type Booking,
  type Jetski,
  type RentalOperation,
} from "@/lib/api-client"
import {
  getStatusBadgeClass,
  sectionCardClass,
  sectionHeroClass,
} from "@/lib/ui-style"
import { cn, formatRupiah } from "@/lib/utils"

export function getBookingPaymentInfo(booking: Booking) {
  const validPayments = booking.payments?.filter((p) => p.status !== "VOID" && p.status !== "REFUNDED") || []
  const paymentsTotal = validPayments.reduce((sum, p) => sum + p.amount, 0)
  const paidAmount = paymentsTotal > 0 ? paymentsTotal : (booking.order?.paid_amount || 0)
  const grandTotal = booking.grand_total || 0

  if (paidAmount >= grandTotal && grandTotal > 0) {
    return {
      status: "PAID" as const,
      label: "LUNAS",
      paidAmount,
      balanceAmount: 0,
      badgeClass: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
      isEligibleForCheckIn: true,
    }
  } else if (paidAmount > 0 || booking.status === "PAYMENT") {
    return {
      status: "PARTIAL" as const,
      label: `DP: ${formatRupiah(paidAmount)}`,
      paidAmount,
      balanceAmount: Math.max(0, grandTotal - paidAmount),
      badgeClass: "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30",
      isEligibleForCheckIn: true,
    }
  } else {
    return {
      status: "UNPAID" as const,
      label: "BELUM DIBAYAR",
      paidAmount: 0,
      balanceAmount: grandTotal,
      badgeClass: "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30",
      isEligibleForCheckIn: false,
    }
  }
}

export function isBookingScheduleExpired(booking: Booking): boolean {
  if (!booking.end_time) return false
  const endTime = new Date(booking.end_time).getTime()
  return !isNaN(endTime) && endTime < Date.now()
}

export default function OperasionalPage() {
  const [jetskis, setJetskis] = useState<Jetski[]>([])
  const [operations, setOperations] = useState<RentalOperation[]>([])
  const [activeBookings, setActiveBookings] = useState<Booking[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string>("")
  const [bookingSearch, setBookingSearch] = useState("")

  // Modal States
  const [checkInModalOpen, setCheckInModalOpen] = useState(false)
  const [checkOutModalOpen, setCheckOutModalOpen] = useState(false)
  const [extendModalOpen, setExtendModalOpen] = useState(false)
  const [activeJetski, setActiveJetski] = useState<Jetski | null>(null)
  const [activeOp, setActiveOp] = useState<RentalOperation | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Check-In Form States
  const [checkInJetskiId, setCheckInJetskiId] = useState<string>("")
  const [checkInBookingId, setCheckInBookingId] = useState<string>("")
  const [checkInFuelStart, setCheckInFuelStart] = useState<string>("100")
  const [checkInKmStart, setCheckInKmStart] = useState<string>("0")
  const [checkInHourStart, setCheckInHourStart] = useState<string>("0")

  // Check-Out Form States
  const [checkOutFuelEnd, setCheckOutFuelEnd] = useState<string>("80")
  const [checkOutKmEnd, setCheckOutKmEnd] = useState<string>("5")
  const [checkOutHourEnd, setCheckOutHourEnd] = useState<string>("1")
  const [checkOutFuelAdded, setCheckOutFuelAdded] = useState<string>("0")
  const [checkOutMaintenanceNote, setCheckOutMaintenanceNote] = useState<string>("")

  // Extend Form States
  const [extendMinutes, setExtendMinutes] = useState<number>(30)
  const [extendAmount, setExtendAmount] = useState<number>(750000)
  const [extendReason, setExtendReason] = useState<string>("Permintaan perpanjangan oleh customer")

  function loadAllData() {
    setIsLoading(true)
    setError(null)

    Promise.all([
      getJetskis(),
      getOperations({ status: "IN_USE" }),
      getBookings(),
    ])
      .then(([jetskiList, opList, bookingList]) => {
        setJetskis(jetskiList)
        setOperations(opList)
        setActiveBookings(bookingList)
        setLastUpdated(
          new Date().toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        )
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat data operasional dari API."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  useEffect(() => {
    loadAllData()
  }, [])

  // Filter pending bookings that are ready or awaiting payment for Check-In
  const pendingCheckInBookings = useMemo(() => {
    return activeBookings.filter((b) => {
      // Must be in valid active status
      if (b.status === "COMPLETED" || b.status === "CANCELLED" || b.status === "DRAFT") return false

      // Check if this booking is currently in use
      const alreadyInUse = operations.some((op) => op.booking_id === b.booking_id && op.status === "IN_USE")
      if (alreadyInUse) return false

      // Keyword filter
      if (bookingSearch.trim()) {
        const query = bookingSearch.toLowerCase()
        const matchNum = b.booking_number.toLowerCase().includes(query)
        const matchCust = b.customer?.customer_name?.toLowerCase().includes(query)
        return matchNum || matchCust
      }
      return true
    })
  }, [activeBookings, operations, bookingSearch])

  // Count ready bookings that are PAID or have DP and not expired
  const readyPaidBookingsCount = useMemo(() => {
    return pendingCheckInBookings.filter(
      (b) => getBookingPaymentInfo(b).isEligibleForCheckIn && !isBookingScheduleExpired(b)
    ).length
  }, [pendingCheckInBookings])

  // Bookings that have checked-in or completed rental sessions, but still have remaining balance (DP only)
  const unsettledBookings = useMemo(() => {
    return activeBookings.filter((b) => {
      if (b.status === "CANCELLED" || b.status === "DRAFT") return false
      const payInfo = getBookingPaymentInfo(b)
      const hasUnpaidBalance = payInfo.status === "PARTIAL" && payInfo.balanceAmount > 0
      // Has started rental session
      const hasOperation = operations.some((op) => op.booking_id === b.booking_id) || b.status === "CHECKED_IN" || b.status === "COMPLETED"
      return hasUnpaidBalance && hasOperation
    })
  }, [activeBookings, operations])

  // Selected booking in modal (if any)
  const selectedBookingInModal = useMemo(() => {
    if (!checkInBookingId || checkInBookingId === "WALK_IN") return null
    return activeBookings.find((b) => String(b.booking_id) === checkInBookingId) || null
  }, [checkInBookingId, activeBookings])

  const selectedBookingPaymentInfo = useMemo(() => {
    if (!selectedBookingInModal) return null
    return getBookingPaymentInfo(selectedBookingInModal)
  }, [selectedBookingInModal])

  // Summary counts
  const summary = useMemo(() => {
    const total = jetskis.length
    const inUse = jetskis.filter((j) => j.status === "IN_USE").length
    const available = jetskis.filter((j) => j.status === "AVAILABLE").length
    const reserved = jetskis.filter((j) => j.status === "RESERVED").length
    const maintenance = jetskis.filter((j) => j.status === "MAINTENANCE" || j.status === "OUT_OF_SERVICE").length
    return {
      total,
      inUse,
      available,
      reserved,
      maintenance,
      readyBookings: readyPaidBookingsCount,
      unsettledCount: unsettledBookings.length,
    }
  }, [jetskis, readyPaidBookingsCount, unsettledBookings])

  // Open Check-In Modal from a Booking
  function handleOpenCheckInBooking(booking: Booking) {
    if (isBookingScheduleExpired(booking)) {
      toast.error(`Booking ${booking.booking_number} tidak dapat di-check-in karena jadwal sewa telah berakhir/melewati jam selesai.`)
      return
    }

    const payInfo = getBookingPaymentInfo(booking)
    if (!payInfo.isEligibleForCheckIn) {
      toast.error(`Booking ${booking.booking_number} belum dibayar. Harap selesaikan pembayaran DP atau pelunasan di kasir sebelum check-in.`)
      return
    }

    // Find assigned jetski in details or first available jetski
    const assignedDetail = booking.details?.find((d) => d.jetski_id)
    const matchedJetski = jetskis.find((j) => j.jetski_id === assignedDetail?.jetski_id)
    const fallbackJetski = matchedJetski || jetskis.find((j) => j.status === "AVAILABLE" || j.status === "RESERVED") || jetskis[0]

    setActiveJetski(fallbackJetski || null)
    setCheckInJetskiId(fallbackJetski ? String(fallbackJetski.jetski_id) : "")
    setCheckInBookingId(String(booking.booking_id))
    setCheckInHourStart(String(fallbackJetski?.hour_meter || 0))
    setCheckInKmStart("0")
    setCheckInFuelStart("100")
    setCheckInModalOpen(true)
  }

  // Open Check-In Modal from a Fleet Unit
  function handleOpenCheckInJetski(jetski: Jetski) {
    setActiveJetski(jetski)
    setCheckInJetskiId(String(jetski.jetski_id))
    setCheckInHourStart(String(jetski.hour_meter || 0))
    setCheckInKmStart("0")
    setCheckInFuelStart("100")

    // Find any active booking that matches this jetski
    const matchBooking = activeBookings.find((b) =>
      b.status !== "COMPLETED" &&
      b.status !== "CANCELLED" &&
      b.details?.some((d) => d.jetski_id === jetski.jetski_id)
    )
    if (matchBooking) {
      setCheckInBookingId(String(matchBooking.booking_id))
    } else {
      setCheckInBookingId("WALK_IN")
    }

    setCheckInModalOpen(true)
  }

  // Open Direct Walk-In Check-In
  function handleOpenWalkInCheckIn() {
    const readyJetski = jetskis.find((j) => j.status === "AVAILABLE") || jetskis[0]
    setActiveJetski(readyJetski || null)
    setCheckInJetskiId(readyJetski ? String(readyJetski.jetski_id) : "")
    setCheckInBookingId("WALK_IN")
    setCheckInHourStart(String(readyJetski?.hour_meter || 0))
    setCheckInKmStart("0")
    setCheckInFuelStart("100")
    setCheckInModalOpen(true)
  }

  // Handle jetski change in Check-In modal
  function handleJetskiSelect(jetskiIdStr: string) {
    setCheckInJetskiId(jetskiIdStr)
    const found = jetskis.find((j) => String(j.jetski_id) === jetskiIdStr)
    if (found) {
      setActiveJetski(found)
      setCheckInHourStart(String(found.hour_meter || 0))
    }
  }

  // Open Check-Out Modal
  function handleOpenCheckOut(jetski: Jetski) {
    setActiveJetski(jetski)
    const op = operations.find((o) => o.jetski_id === jetski.jetski_id && o.status === "IN_USE")
    setActiveOp(op ?? null)

    const baseHour = jetski.hour_meter || op?.hour_meter_start || 0
    setCheckOutHourEnd(String((baseHour + 0.5).toFixed(1)))
    setCheckOutKmEnd(String((op?.kilometer_start || 0) + 5))
    setCheckOutFuelEnd("75")
    setCheckOutFuelAdded("0")
    setCheckOutMaintenanceNote("")

    setCheckOutModalOpen(true)
  }

  // Open Extend Modal
  function handleOpenExtend(jetski: Jetski) {
    setActiveJetski(jetski)
    const op = operations.find((o) => o.jetski_id === jetski.jetski_id && o.status === "IN_USE")
    setActiveOp(op ?? null)
    setExtendMinutes(30)
    setExtendAmount(750000)
    setExtendReason("Customer ingin melanjutkan trip")
    setExtendModalOpen(true)
  }

  // Submit Check-In
  async function handleSubmitCheckIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const targetJetskiId = Number(checkInJetskiId) || activeJetski?.jetski_id
    if (!targetJetskiId) {
      toast.error("Pilih armada jetski terlebih dahulu.")
      return
    }

    const isBooking = checkInBookingId && checkInBookingId !== "WALK_IN"

    // Enforce payment & schedule expiration validation for booking
    if (isBooking && selectedBookingInModal) {
      if (isBookingScheduleExpired(selectedBookingInModal)) {
        toast.error(`Booking ${selectedBookingInModal.booking_number} tidak dapat di-check-in karena jadwal sewa telah berakhir.`)
        return
      }
      const payInfo = getBookingPaymentInfo(selectedBookingInModal)
      if (!payInfo.isEligibleForCheckIn) {
        toast.error(`Booking ${selectedBookingInModal.booking_number} belum memiliki pembayaran. Wajib membayar DP/Lunas di kasir terlebih dahulu.`)
        return
      }
    }

    setIsSubmitting(true)
    try {
      await startRental({
        jetski_id: targetJetskiId,
        booking_id: isBooking ? Number(checkInBookingId) : undefined,
        start_time: new Date().toISOString(),
        fuel_level_start: Number(checkInFuelStart) || 100,
        kilometer_start: Number(checkInKmStart) || 0,
        hour_meter_start: Number(checkInHourStart) || activeJetski?.hour_meter || 0,
      })

      const targetUnit = jetskis.find((j) => j.jetski_id === targetJetskiId)
      toast.success(`Check-In berhasil! Unit ${targetUnit?.jetski_code || ""} kini berstatus IN USE.`)
      setCheckInModalOpen(false)
      loadAllData()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal memulai check-in rental."
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Submit Check-Out
  async function handleSubmitCheckOut(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!activeOp) {
      toast.error("Data sesi operasional rental aktif tidak ditemukan.")
      return
    }

    setIsSubmitting(true)
    try {
      await finishRental({
        rental_operation_id: activeOp.rental_operation_id,
        end_time: new Date().toISOString(),
        fuel_level_end: Number(checkOutFuelEnd) || 0,
        kilometer_end: Number(checkOutKmEnd) || 0,
        hour_meter_end: Number(checkOutHourEnd) || 0,
        fuel_added: Number(checkOutFuelAdded) || 0,
        maintenance_note: checkOutMaintenanceNote || undefined,
      })

      const opBooking = activeOp.booking || activeBookings.find((b) => b.booking_id === activeOp.booking_id)
      if (opBooking) {
        const payInfo = getBookingPaymentInfo(opBooking)
        if (payInfo.balanceAmount > 0) {
          toast.warning(
            `Check-Out berhasil! Tamu ${opBooking.customer?.customer_name || ""} memiliki SISA PELUNASAN ${formatRupiah(payInfo.balanceAmount)}. Arahkan tamu ke kasir untuk pelunasan.`,
            { duration: 9000 }
          )
        } else {
          toast.success(`Check-Out berhasil! Sesi sewa selesai dan pembayaran sudah LUNAS.`)
        }
      } else {
        toast.success(`Check-Out berhasil! Sesi sewa selesai dan metrik operasional terhitung.`)
      }

      setCheckOutModalOpen(false)
      loadAllData()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal menyelesaikan check-out rental."
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Submit Extend
  async function handleSubmitExtend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!activeOp?.booking_id) {
      toast.error("Perpanjangan sewa hanya dapat dilakukan pada rental yang terhubung dengan Booking.")
      return
    }

    setIsSubmitting(true)
    try {
      const currentEnd = new Date(activeOp.booking?.end_time || activeOp.start_time)
      const newEndTime = new Date(currentEnd.getTime() + extendMinutes * 60 * 1000).toISOString()

      await extendBooking({
        booking_id: activeOp.booking_id,
        new_end_time: newEndTime,
        additional_duration_minutes: extendMinutes,
        additional_amount: extendAmount,
        reason: extendReason,
      })

      toast.success("Perpanjangan durasi sewa berhasil dicatat!")
      setExtendModalOpen(false)
      loadAllData()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal memperpanjang durasi sewa."
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className={sectionHeroClass}>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">
              CONTROL ROOM & DERMAGA
            </p>
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Operasional Harian</h1>
            <p className="text-muted-foreground">
              Pusat pelepasan unit (Check-In booking & walk-in), kontrol armada berlayar, dan penyelesaian sewa (Check-Out).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={loadAllData}
              disabled={isLoading}
              className="gap-1.5"
            >
              <ArrowClockwise className={cn("size-4", isLoading && "animate-spin")} />
              Segarkan Status
            </Button>
            <PermissionGate permission="OPERATION_EXECUTE">
              <Button
                size="sm"
                onClick={handleOpenWalkInCheckIn}
                className="bg-orange-500 text-white hover:bg-orange-600 gap-1.5 font-medium"
              >
                <Plus className="size-4" /> Check-In Walk-In
              </Button>
            </PermissionGate>
          </div>
        </div>
      </div>

      {error ? (
        <Alert variant="destructive">
          <WarningCircle className="size-5" weight="fill" />
          <AlertTitle>Gagal Memuat Operasional</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* Metric Cards Summary */}
      <MetricCardGrid cols={4}>
        <MetricCard
          title="Antrean Siap Lepas"
          value={summary.readyBookings}
          description="Booking lunas / DP siap berangkat"
          tone="amber"
          icon={<CalendarCheck className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Sedang Berlayar"
          value={summary.inUse}
          description="Sesi aktif di perairan"
          tone="sky"
          icon={<Waves className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Menunggu Pelunasan"
          value={summary.unsettledCount}
          description="Pasca-sewa sisa DP"
          tone={summary.unsettledCount > 0 ? "rose" : "neutral"}
          icon={<HandCoins className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Armada Siaga (Ready)"
          value={summary.available}
          description="Standby siap disewakan"
          tone="emerald"
          icon={<CheckCircle className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
      </MetricCardGrid>

      {/* VIEW: Menunggu Pelunasan Pasca-Sewa (Status DP Only) */}
      {unsettledBookings.length > 0 ? (
        <Card className={cn(sectionCardClass, "border-amber-500/60 bg-amber-50/20 dark:bg-amber-950/20")}>
          <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-amber-200/60 dark:border-amber-900/60 pb-4">
            <div className="flex items-center gap-2">
              <HandCoins className="size-5 text-amber-500" />
              <div>
                <CardTitle className="text-amber-700 dark:text-amber-400">
                  Menunggu Pelunasan Pasca-Sewa (Status DP)
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Tamu berikut telah bermain atau sedang berlayar dengan status bayar uang muka (DP). Arahkan tamu ke kasir untuk pelunasan sisa tagihan.
                </p>
              </div>
            </div>
            <CardAction>
              <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/40">
                {unsettledBookings.length} Tagihan Belum Lunas
              </Badge>
            </CardAction>
          </CardHeader>
          <CardContent className="pt-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>No. Booking</TableHead>
                  <TableHead>Nama Tamu</TableHead>
                  <TableHead>Total Tagihan</TableHead>
                  <TableHead>DP Terbayar</TableHead>
                  <TableHead className="font-semibold text-amber-600 dark:text-amber-400">Sisa Pelunasan</TableHead>
                  <TableHead className="text-right">Aksi Kasir</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {unsettledBookings.map((b) => {
                  const pay = getBookingPaymentInfo(b)
                  return (
                    <TableRow key={b.booking_id}>
                      <TableCell className="font-mono font-semibold text-orange-600 dark:text-orange-400">
                        {b.booking_number}
                      </TableCell>
                      <TableCell className="font-medium text-foreground">
                        {b.customer?.customer_name || "Tamu"}
                      </TableCell>
                      <TableCell className="font-mono">{formatRupiah(b.grand_total)}</TableCell>
                      <TableCell className="font-mono text-emerald-600 dark:text-emerald-400">
                        {formatRupiah(pay.paidAmount)}
                      </TableCell>
                      <TableCell className="font-mono font-bold text-amber-600 dark:text-amber-400">
                        {formatRupiah(pay.balanceAmount)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          render={<Link href={`/pembayaran?booking_id=${b.booking_id}`} />}
                          className="bg-amber-600 hover:bg-amber-700 text-white font-semibold gap-1.5 shadow-sm text-xs"
                        >
                          <CreditCard className="size-3.5" /> Lunasi di Kasir
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}

      {/* VIEW 1 (BOOKING-CENTRIC): Antrean Tamu Booking Siap Check-In */}
      <Card className={sectionCardClass}>
        <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border/80 pb-4">
          <div className="flex items-center gap-2">
            <CalendarCheck className="size-5 text-orange-500" />
            <div>
              <CardTitle>Antrean Booking & Status Pembayaran</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                Daftar tamu reservasi. Pelepasan armada (Check-In) hanya dapat dilakukan jika booking telah berstatus Lunas atau membayar DP.
              </p>
            </div>
          </div>
          <CardAction>
            <Badge className="bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
              {summary.readyBookings} Siap Berangkat · {pendingCheckInBookings.length - summary.readyBookings} Belum Bayar
            </Badge>
          </CardAction>
        </CardHeader>

        <CardContent className="space-y-4 pt-5">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <div className="relative flex-1">
              <MagnifyingGlass className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={bookingSearch}
                onChange={(e) => setBookingSearch(e.target.value)}
                placeholder="Cari nama tamu atau nomor booking..."
                className="pl-9"
                aria-label="Cari antrean booking"
              />
            </div>
          </div>

          {isLoading ? (
            <p className="text-sm text-muted-foreground py-4">Memuat antrean reservasi...</p>
          ) : pendingCheckInBookings.length === 0 ? (
            <div className="py-8 text-center border border-dashed rounded-xl border-border bg-muted/20">
              <CalendarCheck className="size-8 text-muted-foreground mx-auto mb-2 opacity-50" />
              <p className="text-sm font-medium text-foreground">Tidak Ada Antrean Booking Menunggu</p>
              <p className="text-xs text-muted-foreground mt-1 max-w-md mx-auto">
                Semua tamu reservasi telah lepas landas (Check-In) atau belum ada booking terjadwal baru untuk saat ini.
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>No. Booking</TableHead>
                  <TableHead>Nama Tamu</TableHead>
                  <TableHead>Jadwal & Durasi</TableHead>
                  <TableHead>Alokasi Armada</TableHead>
                  <TableHead>Status Pembayaran</TableHead>
                  <TableHead>Total Tagihan</TableHead>
                  <TableHead className="text-right">Aksi Pelepasan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pendingCheckInBookings.map((b) => {
                  const assignedJetski = b.details?.map((d) => d.jetski?.jetski_code).filter(Boolean).join(", ")
                  const payInfo = getBookingPaymentInfo(b)
                  const isExpired = isBookingScheduleExpired(b)

                  return (
                    <TableRow key={b.booking_id} className={cn(isExpired && "opacity-60 bg-muted/20")}>
                      <TableCell className="font-semibold text-orange-600 dark:text-orange-400 font-mono">
                        {b.booking_number}
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-foreground flex items-center gap-1.5">
                          <User className="size-4 text-muted-foreground" />
                          <span>{b.customer?.customer_name || "Tamu Walk-in"}</span>
                        </div>
                        {b.customer?.phone_number ? (
                          <p className="text-xs text-muted-foreground ml-5.5">{b.customer.phone_number}</p>
                        ) : null}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-xs">
                          <Clock className={cn("size-3.5", isExpired ? "text-rose-500" : "text-muted-foreground")} />
                          <span className={cn(isExpired && "text-rose-600 dark:text-rose-400 font-medium")}>
                            {new Date(b.start_time).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} -{" "}
                            {new Date(b.end_time).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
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
                      </TableCell>
                      <TableCell>
                        {assignedJetski ? (
                          <Badge variant="outline" className="font-mono text-xs border-orange-500/40 text-orange-600 dark:text-orange-400 bg-orange-500/10">
                            {assignedJetski}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground italic">Pilih saat check-in</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge className={cn("border font-semibold text-xs", payInfo.badgeClass)}>
                          {payInfo.label}
                        </Badge>
                      </TableCell>
                      <TableCell className="font-mono font-medium text-sm text-foreground">
                        {formatRupiah(b.grand_total)}
                      </TableCell>
                      <TableCell className="text-right">
                        <PermissionGate permission="OPERATION_EXECUTE">
                          {isExpired ? (
                            <Button
                              size="sm"
                              disabled
                              variant="outline"
                              className="border-rose-300 dark:border-rose-900 text-rose-500 opacity-60 cursor-not-allowed text-xs"
                              title="Jadwal sewa telah berakhir"
                            >
                              Jadwal Berakhir
                            </Button>
                          ) : payInfo.isEligibleForCheckIn ? (
                            <Button
                              size="sm"
                              onClick={() => handleOpenCheckInBooking(b)}
                              className="bg-orange-500 hover:bg-orange-600 text-white font-semibold gap-1.5 shadow-sm text-xs"
                            >
                              <NavigationArrow className="size-3.5" /> Check-In Tamu
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              render={<Link href="/pembayaran" />}
                              className="border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 gap-1.5 font-medium text-xs"
                            >
                              <CreditCard className="size-3.5" /> Bayar di Kasir
                            </Button>
                          )}
                        </PermissionGate>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* VIEW 2 (FLEET-CENTRIC): Control Room & Sesi Berlayar Seluruh Armada */}
      <Card className={sectionCardClass}>
        <CardHeader className="flex flex-row items-center justify-between border-b border-border/80 pb-4">
          <div className="flex items-center gap-2">
            <Waves className="size-5 text-orange-500" />
            <div>
              <CardTitle>Control Room & Status Seluruh Armada</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                {summary.total} unit terdaftar · {summary.inUse} sedang berlayar · {summary.available} siap disewa · {summary.reserved} dipesan
              </p>
            </div>
          </div>
          <CardAction>
            <Badge className="bg-muted text-foreground">
              {lastUpdated ? `Diperbarui ${lastUpdated}` : "Sinkronisasi Live"}
            </Badge>
          </CardAction>
        </CardHeader>

        <CardContent className="grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-4">
          {isLoading && jetskis.length === 0 ? (
            <div className="col-span-full py-12 text-center text-sm text-muted-foreground">
              Memuat data armada jetski...
            </div>
          ) : jetskis.length === 0 ? (
            <div className="col-span-full py-12 text-center text-sm text-muted-foreground">
              Belum ada armada jetski terdaftar di database.
            </div>
          ) : (
            jetskis.map((unit) => {
              const op = operations.find((o) => o.jetski_id === unit.jetski_id && o.status === "IN_USE")
              const isAvailable = unit.status === "AVAILABLE"
              const isReserved = unit.status === "RESERVED"
              const isInUse = unit.status === "IN_USE"
              const isMaintenance = unit.status === "MAINTENANCE" || unit.status === "OUT_OF_SERVICE"
              const canCheckin = isAvailable || isReserved

              const matchBooking = activeBookings.find((b) =>
                b.status !== "COMPLETED" &&
                b.status !== "CANCELLED" &&
                b.details?.some((d) => d.jetski_id === unit.jetski_id)
              )

              const customerName =
                op?.customer?.customer_name ||
                op?.booking?.customer?.customer_name ||
                matchBooking?.customer?.customer_name ||
                (isAvailable
                  ? "Siap Digunakan"
                  : isReserved
                  ? matchBooking?.customer?.customer_name
                    ? `Booking: ${matchBooking.customer.customer_name}`
                    : "Dipesan (Reserved)"
                  : isMaintenance
                  ? "Dalam Perawatan"
                  : "Customer Walk-in")

              return (
                <div
                  key={unit.jetski_id}
                  className="space-y-4 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xs hover:border-border/80 transition-all"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Waves className="size-5 text-orange-500" />
                      <p className="text-xl font-bold font-mono">{unit.jetski_code}</p>
                    </div>
                    <Badge className={cn("border-none", getStatusBadgeClass(unit.status))}>
                      {unit.status}
                    </Badge>
                  </div>

                  <div>
                    <p className="text-xs text-muted-foreground truncate">{unit.jetski_name}</p>
                    <p className={cn(
                      "mt-1 text-sm font-semibold truncate",
                      isAvailable
                        ? "text-emerald-600 dark:text-emerald-400"
                        : isReserved
                        ? "text-amber-600 dark:text-amber-400"
                        : isMaintenance
                        ? "text-rose-500"
                        : "text-foreground"
                    )}>
                      {customerName}
                    </p>
                    <div className="mt-2 flex justify-between text-xs text-muted-foreground">
                      <span>Hour Meter: {unit.hour_meter} Jam</span>
                      {op?.start_time ? (
                        <span>Mulai: {new Date(op.start_time).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</span>
                      ) : null}
                    </div>
                  </div>

                  <PermissionGate permission="OPERATION_EXECUTE">
                    <div className="grid grid-cols-2 gap-2 pt-1">
                      {canCheckin ? (
                        <Button
                          size="sm"
                          onClick={() => handleOpenCheckInJetski(unit)}
                          className={cn(
                            "col-span-2 text-white gap-1.5 font-semibold text-xs",
                            isReserved
                              ? "bg-amber-600 hover:bg-amber-700"
                              : "bg-emerald-600 hover:bg-emerald-700"
                          )}
                        >
                          <NavigationArrow className="size-3.5" /> {isReserved ? "Check-In (Booking)" : "Check-In (Start)"}
                        </Button>
                      ) : isInUse ? (
                        <>
                          <Button
                            size="sm"
                            onClick={() => handleOpenCheckOut(unit)}
                            className="bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold"
                          >
                            Check-Out
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleOpenExtend(unit)}
                            className="border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100 dark:border-orange-700 dark:bg-orange-950/50 dark:text-orange-300 text-xs"
                          >
                            Extend
                          </Button>
                        </>
                      ) : (
                        <Button size="sm" disabled variant="outline" className="col-span-2 text-xs">
                          <Wrench className="size-3.5 mr-1" /> Dalam Perawatan
                        </Button>
                      )}
                    </div>
                  </PermissionGate>
                </div>
              )
            })
          )}
        </CardContent>
      </Card>

      {/* Check-In Dialog */}
      <Dialog open={checkInModalOpen} onOpenChange={setCheckInModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Pelepasan Unit (Check-In Rental)</DialogTitle>
            <DialogDescription>
              Catat parameter awal jam mesin, sisa BBM, dan unit jetski yang dilepas ke perairan Danau Toba.
            </DialogDescription>
          </DialogHeader>

          {/* Alert if selected booking is EXPIRED or UNPAID */}
          {selectedBookingInModal && isBookingScheduleExpired(selectedBookingInModal) ? (
            <Alert variant="destructive">
              <WarningCircle className="size-5" weight="fill" />
              <AlertTitle>Jadwal Reservasi Telah Berakhir</AlertTitle>
              <AlertDescription>
                Booking <strong>{selectedBookingInModal.booking_number}</strong> telah melewati batas jam selesai sewa (
                {new Date(selectedBookingInModal.end_time).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
                ). Check-in tidak dapat dilakukan untuk jadwal yang telah kedaluwarsa.
              </AlertDescription>
            </Alert>
          ) : selectedBookingInModal && selectedBookingPaymentInfo && !selectedBookingPaymentInfo.isEligibleForCheckIn ? (
            <Alert variant="destructive">
              <WarningCircle className="size-5" weight="fill" />
              <AlertTitle>Pembayaran Belum Diterima</AlertTitle>
              <AlertDescription>
                Booking <strong>{selectedBookingInModal.booking_number}</strong> ({selectedBookingInModal.customer?.customer_name}) berstatus <strong>BELUM BAYAR</strong>. Tamu wajib menyelesaikan pembayaran DP atau Pelunasan di kasir terlebih dahulu.
              </AlertDescription>
            </Alert>
          ) : null}

          <form onSubmit={handleSubmitCheckIn} className="space-y-4">
            <FieldGroup className="space-y-3">
              {/* Jetski Unit Selection */}
              <Field>
                <FieldLabel htmlFor="jetski_select">Pilih Armada Jetski *</FieldLabel>
                <Select value={checkInJetskiId} onValueChange={(val) => val && handleJetskiSelect(val)}>
                  <SelectTrigger id="jetski_select">
                    <SelectValue placeholder="Pilih armada jetski" />
                  </SelectTrigger>
                  <SelectContent>
                    {jetskis.map((j) => (
                      <SelectItem key={j.jetski_id} value={String(j.jetski_id)}>
                        {j.jetski_code} — {j.jetski_name} ({j.status})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              {/* Booking Association */}
              <Field>
                <FieldLabel htmlFor="booking_select">Relasi Reservasi / Tamu</FieldLabel>
                <Select value={checkInBookingId} onValueChange={(val) => setCheckInBookingId(val ?? "WALK_IN")}>
                  <SelectTrigger id="booking_select">
                    <SelectValue placeholder="Pilih Booking / Walk-in" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="WALK_IN">Walk-in Direct (Sewa Langsung Tanpa Booking)</SelectItem>
                    {activeBookings
                      .filter((b) => b.status !== "COMPLETED" && b.status !== "CANCELLED")
                      .map((b) => {
                        const pay = getBookingPaymentInfo(b)
                        return (
                          <SelectItem key={b.booking_id} value={String(b.booking_id)}>
                            {b.booking_number} — {b.customer?.customer_name || "Pelanggan"} [{pay.label}]
                          </SelectItem>
                        )
                      })}
                  </SelectContent>
                </Select>
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field>
                  <FieldLabel htmlFor="fuel_start">BBM Awal (%) *</FieldLabel>
                  <Input
                    id="fuel_start"
                    type="number"
                    min="1"
                    max="100"
                    value={checkInFuelStart}
                    onChange={(e) => setCheckInFuelStart(e.target.value)}
                    required
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="hour_start">Hour Meter Awal *</FieldLabel>
                  <Input
                    id="hour_start"
                    type="number"
                    step="0.1"
                    min="0"
                    value={checkInHourStart}
                    onChange={(e) => setCheckInHourStart(e.target.value)}
                    required
                  />
                </Field>
              </div>

              <Field>
                <FieldLabel htmlFor="km_start">Kilometer / Odometer Awal</FieldLabel>
                <Input
                  id="km_start"
                  type="number"
                  step="0.1"
                  min="0"
                  value={checkInKmStart}
                  onChange={(e) => setCheckInKmStart(e.target.value)}
                />
              </Field>
            </FieldGroup>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setCheckInModalOpen(false)}>
                Batal
              </Button>
              {selectedBookingInModal && isBookingScheduleExpired(selectedBookingInModal) ? (
                <Button type="button" disabled variant="outline" className="opacity-50 cursor-not-allowed text-rose-500">
                  Jadwal Telah Berakhir
                </Button>
              ) : selectedBookingInModal && selectedBookingPaymentInfo && !selectedBookingPaymentInfo.isEligibleForCheckIn ? (
                <Button render={<Link href="/pembayaran" />} variant="default" className="bg-rose-600 text-white hover:bg-rose-700 gap-1.5">
                  <CreditCard className="size-4" /> Buka Kasir Pembayaran
                </Button>
              ) : (
                <Button type="submit" disabled={isSubmitting} className="bg-orange-500 text-white hover:bg-orange-600">
                  {isSubmitting ? <Spinner className="size-4 mr-1.5" /> : <NavigationArrow className="size-4 mr-1.5" />}
                  Mulai Sesi (Check-In)
                </Button>
              )}
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Check-Out Dialog */}
      <Dialog open={checkOutModalOpen} onOpenChange={setCheckOutModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Selesai Rental (Check-Out): {activeJetski?.jetski_code}</DialogTitle>
            <DialogDescription>
              Input angka akhir odometer, sisa BBM, dan jam mesin untuk menghitung efisiensi dan durasi aktual.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitCheckOut} className="space-y-4">
            <FieldGroup className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Field>
                  <FieldLabel htmlFor="hour_end">Hour Meter Akhir *</FieldLabel>
                  <Input
                    id="hour_end"
                    type="number"
                    step="0.1"
                    min="0"
                    value={checkOutHourEnd}
                    onChange={(e) => setCheckOutHourEnd(e.target.value)}
                    required
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="fuel_end">Sisa BBM Akhir (%) *</FieldLabel>
                  <Input
                    id="fuel_end"
                    type="number"
                    min="0"
                    max="100"
                    value={checkOutFuelEnd}
                    onChange={(e) => setCheckOutFuelEnd(e.target.value)}
                    required
                  />
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Field>
                  <FieldLabel htmlFor="km_end">Kilometer Akhir *</FieldLabel>
                  <Input
                    id="km_end"
                    type="number"
                    step="0.1"
                    min="0"
                    value={checkOutKmEnd}
                    onChange={(e) => setCheckOutKmEnd(e.target.value)}
                    required
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="fuel_added">BBM Ditambah Saat Sesi</FieldLabel>
                  <Input
                    id="fuel_added"
                    type="number"
                    min="0"
                    value={checkOutFuelAdded}
                    onChange={(e) => setCheckOutFuelAdded(e.target.value)}
                  />
                </Field>
              </div>

              <Field>
                <FieldLabel htmlFor="maint_note">Catatan Kerusakan / Maintenance</FieldLabel>
                <Input
                  id="maint_note"
                  placeholder="Kosongkan jika unit dalam kondisi prima"
                  value={checkOutMaintenanceNote}
                  onChange={(e) => setCheckOutMaintenanceNote(e.target.value)}
                />
              </Field>
            </FieldGroup>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setCheckOutModalOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting} className="bg-emerald-600 text-white hover:bg-emerald-700">
                {isSubmitting ? <Spinner className="size-4 mr-1.5" /> : <CheckCircle className="size-4 mr-1.5" />}
                Selesaikan Rental (Check-Out)
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Extend Dialog */}
      <Dialog open={extendModalOpen} onOpenChange={setExtendModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Perpanjang Durasi: {activeJetski?.jetski_code}</DialogTitle>
            <DialogDescription>
              Tambahkan slot waktu bermain untuk booking {activeOp?.booking?.booking_number || activeOp?.operation_number}.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitExtend} className="space-y-4">
            <FieldGroup className="space-y-3">
              <Field>
                <FieldLabel htmlFor="extend_dur">Tambahan Waktu</FieldLabel>
                <Select
                  value={String(extendMinutes)}
                  onValueChange={(val) => {
                    const m = Number(val)
                    setExtendMinutes(m)
                    setExtendAmount(m === 15 ? 450000 : m === 30 ? 750000 : 1300000)
                  }}
                >
                  <SelectTrigger id="extend_dur">
                    <SelectValue placeholder="Pilih tambahan durasi" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="15">+15 Menit (Rp 450.000)</SelectItem>
                    <SelectItem value="30">+30 Menit (Rp 750.000)</SelectItem>
                    <SelectItem value="60">+1 Jam (Rp 1.300.000)</SelectItem>
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="extend_reason">Alasan Perpanjangan *</FieldLabel>
                <Input
                  id="extend_reason"
                  value={extendReason}
                  onChange={(e) => setExtendReason(e.target.value)}
                  required
                />
              </Field>
            </FieldGroup>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setExtendModalOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting} className="bg-orange-500 text-white hover:bg-orange-600">
                {isSubmitting ? <Spinner className="size-4 mr-1.5" /> : <Clock className="size-4 mr-1.5" />}
                Konfirmasi Perpanjangan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
