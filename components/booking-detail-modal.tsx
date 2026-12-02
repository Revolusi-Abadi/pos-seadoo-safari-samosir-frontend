"use client"

import {
  AirplaneTilt,
  ArrowCounterClockwise,
  Calendar,
  CheckCircle,
  Clock,
  ClockCounterClockwise,
  Compass,
  CreditCard,
  Eye,
  Info,
  NavigationArrow,
  NotePencil,
  Parachute,
  Percent,
  Receipt,
  Tag,
  Trash,
  User,
  WarningCircle,
  Waves,
  X,
} from "@phosphor-icons/react"
import { useEffect, useState, type FormEvent } from "react"
import { toast } from "sonner"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { PermissionGate } from "@/components/permission-gate"
import { CancelBookingDialog } from "@/components/cancel-booking-dialog"
import {
  ApiError,
  adjustBookingDates,
  getBookingById,
  undoCheckInOperation,
  undoCheckOutOperation,
  type Booking,
  type Payment,
} from "@/lib/api-client"
import { cn, formatRupiah, formatWibDate, formatWibDateFull, formatWibTime, formatWibDateTimeFull, isDroneFORate } from "@/lib/utils"
import { computeBookingPaymentBreakdown } from "@/app/(backoffice)/pembayaran/page"

interface BookingDetailModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  booking: Booking | null
  onOpenEdit?: (booking: Booking) => void
  onDeleted?: (booking: Booking) => void
  onUpdated?: () => void
  hidePricing?: boolean
}

export function BookingDetailModal({
  open,
  onOpenChange,
  booking: bookingProp,
  onOpenEdit,
  onDeleted,
  onUpdated,
  hidePricing = false,
}: BookingDetailModalProps) {
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [undoMode, setUndoMode] = useState<"CHECKIN" | "CHECKOUT" | null>(null)
  const [undoReason, setUndoReason] = useState("")
  const [isUndoing, setIsUndoing] = useState(false)
  const [freshBooking, setFreshBooking] = useState<Booking | null>(null)

  // Lapis 2: State Koreksi Tanggal Operasional Admin (/adjust-dates)
  const [adjustDatesOpen, setAdjustDatesOpen] = useState(false)
  const [adjBookingDate, setAdjBookingDate] = useState("")
  const [adjStartTime, setAdjStartTime] = useState("")
  const [adjEndTime, setAdjEndTime] = useState("")
  const [adjCheckedInAt, setAdjCheckedInAt] = useState("")
  const [adjSyncOps, setAdjSyncOps] = useState(true)
  const [adjSyncPayments, setAdjSyncPayments] = useState(false)
  const [adjReason, setAdjReason] = useState("")
  const [isAdjustingDates, setIsAdjustingDates] = useState(false)

  function toWibDateInput(iso?: string | null): string {
    if (!iso) return ""
    const d = new Date(iso)
    if (isNaN(d.getTime())) return iso.slice(0, 10)
    return new Intl.DateTimeFormat("sv-SE", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(d)
  }

  function toWibDateTimeLocal(iso?: string | null): string {
    if (!iso) return ""
    const d = new Date(iso)
    if (isNaN(d.getTime())) return ""
    const parts = new Intl.DateTimeFormat("sv-SE", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).formatToParts(d)
    const get = (t: string) => parts.find((p) => p.type === t)?.value || "00"
    return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`
  }

  function wibLocalToIso(localVal: string): string | undefined {
    if (!localVal || !localVal.includes("T")) return undefined
    return `${localVal}:00+07:00`
  }

  useEffect(() => {
    if (!open || !bookingProp?.booking_id) {
      setFreshBooking(null)
      setUndoMode(null)
      setUndoReason("")
      setAdjustDatesOpen(false)
      setAdjReason("")
      return
    }
    let active = true
    getBookingById(bookingProp.booking_id)
      .then((res) => {
        if (active && res) {
          setFreshBooking(res)
        }
      })
      .catch(() => {
        // Fallback ke prop booking jika gagal memuat detail terbaru
      })
    return () => {
      active = false
    }
  }, [open, bookingProp?.booking_id, bookingProp?.status, bookingProp?.updated_at])

  const booking =
    freshBooking && bookingProp && freshBooking.booking_id === bookingProp.booking_id
      ? {
          ...bookingProp,
          ...freshBooking,
          transaction_actions: freshBooking.transaction_actions ?? bookingProp.transaction_actions,
          activity_logs: freshBooking.activity_logs ?? bookingProp.activity_logs,
        }
      : bookingProp

  if (!booking) return null

  const isDeletable = (booking.status as string) !== "IN_USE" && (booking.status as string) !== "CANCELLED"
  const hasInUseOp =
    (booking.jetski_operations?.some((op) => op.status === "IN_USE") ?? false) ||
    (booking.parasailing_operations?.some((op) => op.status === "IN_USE") ?? false) ||
    (booking.partner_operations?.some((op) => op.status === "IN_USE") ?? false)
  const hasCompletedOp =
    (booking.jetski_operations?.some((op) => op.status === "COMPLETED") ?? false) ||
    (booking.parasailing_operations?.some((op) => op.status === "COMPLETED") ?? false) ||
    (booking.partner_operations?.some((op) => op.status === "COMPLETED") ?? false)
  const canUndoCheckIn = booking.status === "CHECKED_IN" || hasInUseOp
  const canUndoCheckOut = booking.status === "COMPLETED" || booking.status === "UNSETTLED" || hasCompletedOp
  const canAdjustDates = booking.status !== "CANCELLED"

  function handleOpenAdjustDates() {
    if (!booking) return
    setUndoMode(null)
    setAdjBookingDate(toWibDateInput(booking.booking_date || booking.start_time))
    setAdjStartTime(toWibDateTimeLocal(booking.start_time))
    setAdjEndTime(toWibDateTimeLocal(booking.end_time))
    setAdjCheckedInAt(toWibDateTimeLocal(booking.checked_in_at))
    setAdjSyncOps(true)
    setAdjSyncPayments(false)
    setAdjReason("")
    setAdjustDatesOpen(true)
  }

  async function handleSubmitAdjustDates(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!booking) return
    if (!adjBookingDate) {
      toast.error("Tanggal reservasi baru wajib diisi.")
      return
    }
    if (adjReason.trim().length < 10) {
      toast.error("Alasan koreksi tanggal wajib diisi minimal 10 karakter.")
      return
    }
    setIsAdjustingDates(true)
    try {
      const updated = await adjustBookingDates(booking.booking_id, {
        booking_date: adjBookingDate,
        start_time: wibLocalToIso(adjStartTime),
        end_time: wibLocalToIso(adjEndTime),
        checked_in_at: wibLocalToIso(adjCheckedInAt),
        sync_operations: adjSyncOps,
        sync_payments: adjSyncPayments,
        reason: adjReason.trim(),
      })
      toast.success(`Tanggal operasional ${booking.booking_number} berhasil dikoreksi!`)
      setFreshBooking(updated)
      setAdjustDatesOpen(false)
      setAdjReason("")
      onUpdated?.()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal mengoreksi tanggal operasional."
      toast.error(msg)
    } finally {
      setIsAdjustingDates(false)
    }
  }

  async function handleConfirmUndo(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!booking || !undoMode) return
    if (undoReason.trim().length < 3) {
      toast.error("Alasan wajib diisi minimal 3 karakter.")
      return
    }
    setIsUndoing(true)
    try {
      if (undoMode === "CHECKIN") {
        await undoCheckInOperation({
          booking_id: booking.booking_id,
          service_type: "ALL",
          reason: undoReason.trim(),
        })
        toast.success(`Check-in booking ${booking.booking_number.slice(-7)} berhasil dibatalkan!`)
      } else {
        await undoCheckOutOperation({
          booking_id: booking.booking_id,
          service_type: "ALL",
          reason: undoReason.trim(),
        })
        toast.success(`Check-out booking ${booking.booking_number.slice(-7)} berhasil dibatalkan!`)
      }
      setUndoMode(null)
      setUndoReason("")
      onOpenChange(false)
      onUpdated?.()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal memproses pembatalan operasional."
      toast.error(msg)
    } finally {
      setIsUndoing(false)
    }
  }

  const breakdown = computeBookingPaymentBreakdown(booking)
  const isFlexible = booking.notes?.includes("[FLEKSIBEL]") ?? false
  const isUnlocked = booking.notes?.includes("[EDIT_UNLOCKED]") ?? false

  // Format tanggal & jam berbasis WIB (Asia/Jakarta)
  const bookingDateStr = formatWibDateFull(booking.start_time || booking.booking_date)
  const startTimeStr = formatWibTime(booking.start_time)
  const endTimeStr = formatWibTime(booking.end_time)

  return (
    <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2 text-orange-500">
            <Eye className="size-6" weight="bold" />
            <DialogTitle className="text-lg font-bold text-foreground">
              Rincian Detail Reservasi
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs">
            Informasi lengkap data tamu, rincian paket armada yang dipesan, status jadwal, dan riwayat pembayaran.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 my-2 text-xs">
          {/* Header Ringkasan Booking */}
          <div className="rounded-xl border border-orange-500/30 bg-orange-50/60 dark:bg-orange-950/30 p-3.5 space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono font-bold text-orange-600 dark:text-orange-400 text-sm">
                    {booking.booking_number.slice(-7)}
                  </span>
                  <span className="text-[11px] text-muted-foreground font-mono truncate">
                    ({booking.booking_number})
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 font-semibold text-foreground text-sm pt-0.5">
                  <User className="size-4 text-muted-foreground shrink-0" />
                  <span>{booking.customer?.customer_name || "Tamu Walk-in"}</span>
                  {booking.customer?.phone_number ? (
                    <span className="text-xs text-muted-foreground font-normal">
                      · {booking.customer.phone_number}
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="flex items-center sm:flex-col sm:items-end gap-1 shrink-0 pt-1 sm:pt-0">
                <Badge variant={breakdown.badgeVariant} size="sm">
                  {breakdown.statusText}
                </Badge>
                {booking.is_custom_entry ? (
                  <Badge
                    variant="outline"
                    size="sm"
                    className="text-[9px] border-violet-500/50 bg-violet-500/15 text-violet-700 dark:text-violet-300 font-semibold"
                    title={booking.custom_entry_reason || "Dibuat melalui Reservasi Custom Admin"}
                  >
                    Custom Admin
                  </Badge>
                ) : null}
                {isUnlocked ? (
                  <Badge variant="success" size="sm" className="text-[9px]">
                    Izin Edit Terbuka
                  </Badge>
                ) : null}
              </div>
            </div>
            {booking.is_custom_entry && booking.custom_entry_reason ? (
              <div className="rounded-lg border border-violet-500/30 bg-violet-500/10 px-2.5 py-1.5 text-[11px] text-violet-800 dark:text-violet-200">
                <span className="font-semibold">Alasan Entri Custom Admin: </span>
                <span>{booking.custom_entry_reason}</span>
              </div>
            ) : null}
          </div>

          {/* Banner Jika Booking Dibatalkan */}
          {booking.status === "CANCELLED" && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 space-y-1">
              <span className="font-bold text-rose-800 dark:text-rose-300 flex items-center gap-1.5">
                <WarningCircle className="size-4 text-rose-600 dark:text-rose-400" />
                <span>Reservasi Dibatalkan</span>
              </span>
              <p className="text-[11px] text-rose-700 dark:text-rose-300">
                {booking.notes && booking.notes.includes("[ALASAN BATAL:")
                  ? booking.notes.split("[ALASAN BATAL:")[1].replace("]", "").trim()
                  : booking.notes || "Tidak ada catatan alasan pembatalan."}
              </p>
            </div>
          )}

          {/* 1. Informasi Jadwal & Durasi */}
          <div className="rounded-xl border border-border/80 bg-card p-3 space-y-2">
            <span className="font-bold text-foreground flex items-center gap-1.5">
              <Calendar className="size-4 text-orange-500" />
              <span>Jadwal & Waktu Sewa</span>
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 pt-1 text-muted-foreground">
              <div>
                <span className="text-[11px] block">Tanggal:</span>
                <span className="font-semibold text-foreground">{bookingDateStr}</span>
              </div>
              <div>
                <span className="text-[11px] block">Jam Sewa:</span>
                <span className="font-semibold text-foreground">
                  {isFlexible ? "Bebas (08:00 - 18:00 WIB)" : `${startTimeStr} - ${endTimeStr} WIB`}
                </span>
              </div>
              <div>
                <span className="text-[11px] block">Status:</span>
                <span className="font-semibold text-foreground">{booking.status}</span>
              </div>
            </div>
          </div>

          {/* 1.5. Kru Pemandu & Operasional Trip (Komponen Terpisah) */}
          {(() => {
            const allDetails = booking.details || []
            const hasJetski = allDetails.some((d) => d.item_type === "JETSKI" || (!d.item_type && d.jetski_rate_id))

            const captainJetskis = (booking.crews || [])
              .filter((c) => ((c as any).crew_role === "CAPTAIN" || (c as any).crew_role === "PILOT_JETSKI") && ((c as any).captain?.name || (c as any).pilot_jetski?.name))
              .map((c) => (c as any).captain?.name || (c as any).pilot_jetski?.name)

            const fallbackCaptain = hasJetski ? ((booking as any).captain?.name || (booking as any).pilot_jetski?.name) : null
            const finalCaptainJetski = captainJetskis.length > 0 ? captainJetskis.join(", ") : fallbackCaptain

            const pilotDroneJetskis = (booking.crews || [])
              .filter((c) => (c as any).crew_role === "PILOT_DRONE_JETSKI" && ((c as any).pilot_drone_jetski?.name || (c as any).captain?.name))
              .map((c) => (c as any).pilot_drone_jetski?.name || (c as any).captain?.name)
            const finalPDJ = pilotDroneJetskis.length > 0 ? pilotDroneJetskis.join(", ") : null

            const pilotDroneParasailings = (booking.crews || [])
              .filter((c) => ((c as any).crew_role === "PILOT_DRONE_PARASAILING" || (c as any).crew_role === "PILOT_PARASAILING") && ((c as any).pilot_drone_parasailing?.name || (c as any).pilot_parasailing?.name))
              .map((c) => (c as any).pilot_drone_parasailing?.name || (c as any).pilot_parasailing?.name)
            const finalPDP = pilotDroneParasailings.length > 0 ? pilotDroneParasailings.join(", ") : null

            if (!finalCaptainJetski && !finalPDJ && !finalPDP) return null

            return (
              <div className="rounded-xl border border-border/80 bg-card p-3 space-y-2">
                <span className="font-bold text-foreground flex items-center gap-1.5 text-xs">
                  <NavigationArrow className="size-4 text-orange-500" weight="fill" />
                  <span>Kru Operasional & Dokumentasi</span>
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                  {finalCaptainJetski ? (
                    <div className="rounded-lg border border-orange-500/30 bg-orange-500/5 p-2.5 space-y-1">
                      <span className="text-[11px] font-semibold text-orange-600 dark:text-orange-400 block">
                        Captain Jetski (Pemandu Trip):
                      </span>
                      <p className="text-xs font-bold text-foreground">
                        {finalCaptainJetski}
                      </p>
                    </div>
                  ) : null}
                  {finalPDJ ? (
                    <div className="rounded-lg border border-purple-500/30 bg-purple-500/5 p-2.5 space-y-1">
                      <span className="text-[11px] font-semibold text-purple-600 dark:text-purple-400 block">
                        Pilot Drone Jetski:
                      </span>
                      <p className="text-xs font-bold text-foreground">
                        {finalPDJ}
                      </p>
                    </div>
                  ) : null}
                  {finalPDP ? (
                    <div className="rounded-lg border border-sky-500/30 bg-sky-500/5 p-2.5 space-y-1">
                      <span className="text-[11px] font-semibold text-sky-600 dark:text-sky-400 block">
                        Pilot Drone Parasailing:
                      </span>
                      <p className="text-xs font-bold text-foreground">
                        {finalPDP}
                      </p>
                    </div>
                  ) : null}
                </div>
              </div>
            )
          })()}

          {/* 2. Rincian Paket Wisata (Jetski, Parasailing, Drone) */}
          <div className="space-y-2.5">
            <span className="font-bold text-foreground flex items-center gap-1.5 px-0.5">
              <Waves className="size-4 text-orange-500" />
              <span>Rincian Paket & Layanan Wisata</span>
            </span>

            {/* Filter details berdasarkan ItemType */}
            {(() => {
              const allDetails = booking.details || []
              const jetskiDetails = allDetails.filter((d) => !d.item_type || d.item_type === "JETSKI")
              const parasailingDetails = allDetails.filter((d) => d.item_type === "PARASAILING")
              const droneJetskiDetails = allDetails.filter((d) => d.item_type === "DRONE_JETSKI")
              const droneParasailingDetails = allDetails.filter((d) => d.item_type === "DRONE_PARASAILING")
              const legacyDroneDetails = allDetails.filter((d) => d.item_type === "DRONE")

              const hasParasailing = parasailingDetails.length > 0
              const hasDroneJetski = droneJetskiDetails.length > 0 || (legacyDroneDetails.length > 0 && jetskiDetails.length > 0)
              const hasDroneParasailing = droneParasailingDetails.length > 0

              return (
                <>
                  {/* 2.1 Paket Jetski */}
                  {jetskiDetails.length > 0 ? (
                    <div className="rounded-xl border border-sky-500/30 bg-sky-500/5 p-3 space-y-2">
                      <div className="flex items-center justify-between border-b border-sky-500/20 pb-1.5">
                        <span className="font-bold text-foreground flex items-center gap-1.5">
                          <Waves className="size-3.5 text-sky-500" />
                          <span>Paket Jetski ({jetskiDetails.length} Jenis Paket)</span>
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          Total Unit: {jetskiDetails.reduce((s, d) => s + (d.quantity || 1), 0)} Unit
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        {jetskiDetails.map((d, idx) => {
                          const linePrice = (d.unit_price_snapshot || d.unit_price || 0) * (d.quantity || 1)
                          const pctVal = (linePrice * Math.min(100, Math.max(0, d.discount_percent || 0))) / 100
                          const disc = Math.min(linePrice, pctVal + Math.max(0, d.discount_amount || 0))
                          const lineNet = Math.max(0, linePrice - disc)

                          return (
                            <div
                              key={d.booking_detail_id || idx}
                              className="rounded-lg border border-border/80 bg-background p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                            >
                              <div className="space-y-1 flex-1 min-w-0">
                                <div className="font-semibold text-foreground flex items-center gap-1.5">
                                  <span className="text-sky-600 dark:text-sky-400 font-bold">#{idx + 1}</span>
                                  <span>{d.rate_name_snapshot || d.jetski_rate?.rate_name || "Paket Jetski"}</span>
                                  <Badge variant="jetski" size="sm" className="font-mono">
                                    {d.quantity} Unit
                                  </Badge>
                                </div>

                                <p className="text-[11px] text-muted-foreground">
                                  {!hidePricing ? `${formatRupiah(d.unit_price_snapshot || d.unit_price || 0)}/unit` : ""}
                                </p>

                                {(d.jetski?.jetski_code || d.jetski_code_snapshot || (d.jetski?.hour_meter !== undefined && (d.jetski?.status === "IN_USE" || booking.status === "CHECKED_IN" || booking.status === "COMPLETED" || booking.status === "UNSETTLED"))) ? (
                                  <div className="flex flex-wrap items-center gap-1.5 pt-1 text-[11px]">
                                    {(d.jetski?.jetski_code || d.jetski_code_snapshot) ? (
                                      <div className="flex items-center gap-1 bg-sky-500/10 text-sky-700 dark:text-sky-300 px-2 py-0.5 rounded border border-sky-500/30 font-medium">
                                        <Compass className="size-3" />
                                        <span>Armada: {d.jetski?.jetski_code || d.jetski_code_snapshot}</span>
                                      </div>
                                    ) : null}
                                    {d.jetski?.hour_meter !== undefined ? (
                                      <div className="flex items-center gap-1 bg-muted px-2 py-0.5 rounded border border-border text-muted-foreground font-mono text-[10px]">
                                        <ClockCounterClockwise className="size-3" />
                                        <span>HM: {d.jetski.hour_meter} Jam</span>
                                      </div>
                                    ) : null}
                                  </div>
                                ) : null}

                                {!hidePricing && ((d.discount_percent && d.discount_percent > 0) || (d.discount_amount && d.discount_amount > 0)) ? (
                                  <p className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1 pt-0.5">
                                    <Tag className="size-3" />
                                    <span>
                                      Diskon: {d.discount_percent ? `${d.discount_percent}%` : ""}
                                      {d.discount_percent && d.discount_amount ? " + " : ""}
                                      {d.discount_amount ? formatRupiah(d.discount_amount) : ""}
                                    </span>
                                  </p>
                                ) : null}
                              </div>

                              {!hidePricing ? (
                                <div className="text-left sm:text-right border-t sm:border-t-0 border-border/60 pt-1.5 sm:pt-0 shrink-0">
                                  {disc > 0 ? (
                                    <p className="line-through text-muted-foreground text-[10px]">
                                      {formatRupiah(linePrice)}
                                    </p>
                                  ) : null}
                                  <span className="font-mono font-bold text-foreground text-sm">
                                    {formatRupiah(lineNet)}
                                  </span>
                                </div>
                              ) : null}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  ) : null}

                  {/* 2.2 Paket Parasailing */}
                  {hasParasailing ? (
                    <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/5 p-3 space-y-2">
                      <div className="flex items-center justify-between border-b border-indigo-500/20 pb-1.5">
                        <span className="font-bold text-foreground flex items-center gap-1.5">
                          <Parachute className="size-3.5 text-indigo-500" />
                          <span>
                            Layanan Parasailing
                            {parasailingDetails.length > 1 ? ` (${parasailingDetails.length} Jenis Paket)` : ""}
                          </span>
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          Total Unit: {parasailingDetails.reduce((s, d) => s + (d.quantity || 1), 0)} Unit
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        {parasailingDetails.map((d, idx) => {
                          const linePrice = (d.unit_price_snapshot || d.unit_price || 0) * (d.quantity || 1)
                          const pctVal = (linePrice * Math.min(100, Math.max(0, d.discount_percent || 0))) / 100
                          const disc = Math.min(linePrice, pctVal + Math.max(0, d.discount_amount || 0))
                          const lineNet = Math.max(0, linePrice - disc)

                          return (
                            <div
                              key={d.booking_detail_id || idx}
                              className="rounded-lg border border-border/80 bg-background p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                            >
                              <div className="space-y-1 flex-1 min-w-0">
                                <div className="font-semibold text-foreground flex items-center gap-1.5">
                                  <span className="text-indigo-600 dark:text-indigo-400 font-bold">#{idx + 1}</span>
                                  <span>{d.rate_name_snapshot || d.parasailing_rate?.rate_name || "Paket Parasailing"}</span>
                                  <Badge variant="parasailing" size="sm" className="font-mono">
                                    {d.quantity} Unit
                                  </Badge>
                                </div>

                                <p className="text-[11px] text-muted-foreground">
                                  {!hidePricing ? `${formatRupiah(d.unit_price_snapshot || d.unit_price || 0)}/unit` : ""}
                                </p>

                                {!hidePricing && ((d.discount_percent && d.discount_percent > 0) || (d.discount_amount && d.discount_amount > 0)) ? (
                                  <p className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1 pt-0.5">
                                    <Tag className="size-3" />
                                    <span>
                                      Diskon: {d.discount_percent ? `${d.discount_percent}%` : ""}
                                      {d.discount_percent && d.discount_amount ? " + " : ""}
                                      {d.discount_amount ? formatRupiah(d.discount_amount) : ""}
                                    </span>
                                  </p>
                                ) : null}
                              </div>

                              {!hidePricing ? (
                                <div className="text-left sm:text-right border-t sm:border-t-0 border-border/60 pt-1.5 sm:pt-0 shrink-0">
                                  {disc > 0 ? (
                                    <p className="line-through text-muted-foreground text-[10px]">
                                      {formatRupiah(linePrice)}
                                    </p>
                                  ) : null}
                                  <span className="font-mono font-bold text-foreground text-sm">
                                    {formatRupiah(lineNet)}
                                  </span>
                                </div>
                              ) : null}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  ) : null}

                  {/* 2.3 Dokumentasi Drone Jetski */}
                  {hasDroneJetski ? (
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 space-y-2">
                      <div className="flex items-center justify-between border-b border-emerald-500/20 pb-1.5">
                        <span className="font-bold text-foreground flex items-center gap-1.5">
                          <AirplaneTilt className="size-3.5 text-emerald-500" />
                          <span>
                            Dokumentasi Drone Jetski
                            {droneJetskiDetails.length > 1 ? ` (${droneJetskiDetails.length} Jenis Paket)` : ""}
                          </span>
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          Total Sesi: {droneJetskiDetails.reduce((s, d) => s + (d.quantity || 1), 0)} Sesi
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        {droneJetskiDetails.map((d, idx) => {
                          const linePrice = (d.unit_price_snapshot || d.unit_price || 0) * (d.quantity || 1)
                          const pctVal = (linePrice * Math.min(100, Math.max(0, d.discount_percent || 0))) / 100
                          const disc = Math.min(linePrice, pctVal + Math.max(0, d.discount_amount || 0))
                          const lineNet = Math.max(0, linePrice - disc)

                          return (
                            <div
                              key={d.booking_detail_id || idx}
                              className="rounded-lg border border-border/80 bg-background p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                            >
                              <div className="space-y-1 flex-1 min-w-0">
                                <div className="font-semibold text-foreground flex items-center gap-1.5 flex-wrap">
                                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">#{idx + 1}</span>
                                  <span>{d.rate_name_snapshot || d.drone_rate?.rate_name || "Dokumentasi Drone Jetski"}</span>
                                  <Badge variant="drone" size="sm" className="font-mono">
                                    {d.quantity} Sesi
                                  </Badge>
                                  {(d.unit_price_snapshot === 0 || d.unit_price === 0) && isDroneFORate(d.rate_name_snapshot || d.drone_rate?.rate_name) ? (
                                    <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                                      Termasuk (Gratis / Flyboard)
                                    </Badge>
                                  ) : (d.unit_price_snapshot === 200000 || d.unit_price === 200000) && isDroneFORate(d.rate_name_snapshot || d.drone_rate?.rate_name) ? (
                                    <Badge className="bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30 text-[10px] font-bold">
                                      Tarif Khusus Paddle Board
                                    </Badge>
                                  ) : null}
                                </div>

                                {!hidePricing ? (
                                  <p className="text-[11px] text-muted-foreground">
                                    {(d.unit_price_snapshot === 0 || d.unit_price === 0) && isDroneFORate(d.rate_name_snapshot || d.drone_rate?.rate_name)
                                      ? "Rp 0 (Gratis)"
                                      : `${formatRupiah(d.unit_price_snapshot || d.unit_price || 0)}/sesi`}
                                  </p>
                                ) : null}

                                {!hidePricing && ((d.discount_percent && d.discount_percent > 0) || (d.discount_amount && d.discount_amount > 0)) ? (
                                  <p className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1 pt-0.5">
                                    <Tag className="size-3" />
                                    <span>
                                      Diskon: {d.discount_percent ? `${d.discount_percent}%` : ""}
                                      {d.discount_percent && d.discount_amount ? " + " : ""}
                                      {d.discount_amount ? formatRupiah(d.discount_amount) : ""}
                                    </span>
                                  </p>
                                ) : null}
                              </div>

                              {!hidePricing ? (
                                <div className="text-left sm:text-right border-t sm:border-t-0 border-border/60 pt-1.5 sm:pt-0 shrink-0">
                                  {disc > 0 ? (
                                    <p className="line-through text-muted-foreground text-[10px]">
                                      {formatRupiah(linePrice)}
                                    </p>
                                  ) : null}
                                  <span className="font-mono font-bold text-foreground text-sm">
                                    {formatRupiah(lineNet)}
                                  </span>
                                </div>
                              ) : null}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  ) : null}

                  {/* 2.4 Dokumentasi Drone Parasailing */}
                  {hasDroneParasailing ? (
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 space-y-2">
                      <div className="flex items-center justify-between border-b border-emerald-500/20 pb-1.5">
                        <span className="font-bold text-foreground flex items-center gap-1.5">
                          <AirplaneTilt className="size-3.5 text-emerald-500" />
                          <span>
                            Dokumentasi Drone Parasailing
                            {droneParasailingDetails.length > 1 ? ` (${droneParasailingDetails.length} Jenis Paket)` : ""}
                          </span>
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          Total Sesi: {droneParasailingDetails.reduce((s, d) => s + (d.quantity || 1), 0)} Sesi
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        {droneParasailingDetails.map((d, idx) => {
                          const linePrice = (d.unit_price_snapshot || d.unit_price || 0) * (d.quantity || 1)
                          const pctVal = (linePrice * Math.min(100, Math.max(0, d.discount_percent || 0))) / 100
                          const disc = Math.min(linePrice, pctVal + Math.max(0, d.discount_amount || 0))
                          const lineNet = Math.max(0, linePrice - disc)

                          return (
                            <div
                              key={d.booking_detail_id || idx}
                              className="rounded-lg border border-border/80 bg-background p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                            >
                              <div className="space-y-1 flex-1 min-w-0">
                                <div className="font-semibold text-foreground flex items-center gap-1.5">
                                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">#{idx + 1}</span>
                                  <span>{d.rate_name_snapshot || d.drone_rate?.rate_name || "Dokumentasi Drone Parasailing"}</span>
                                  <Badge variant="drone" size="sm" className="font-mono">
                                    {d.quantity} Sesi
                                  </Badge>
                                </div>

                                {!hidePricing ? (
                                  <p className="text-[11px] text-muted-foreground">
                                    {formatRupiah(d.unit_price_snapshot || d.unit_price || 0)}/sesi
                                  </p>
                                ) : null}

                                {!hidePricing && ((d.discount_percent && d.discount_percent > 0) || (d.discount_amount && d.discount_amount > 0)) ? (
                                  <p className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1 pt-0.5">
                                    <Tag className="size-3" />
                                    <span>
                                      Diskon: {d.discount_percent ? `${d.discount_percent}%` : ""}
                                      {d.discount_percent && d.discount_amount ? " + " : ""}
                                      {d.discount_amount ? formatRupiah(d.discount_amount) : ""}
                                    </span>
                                  </p>
                                ) : null}
                              </div>

                              {!hidePricing ? (
                                <div className="text-left sm:text-right border-t sm:border-t-0 border-border/60 pt-1.5 sm:pt-0 shrink-0">
                                  {disc > 0 ? (
                                    <p className="line-through text-muted-foreground text-[10px]">
                                      {formatRupiah(linePrice)}
                                    </p>
                                  ) : null}
                                  <span className="font-mono font-bold text-foreground text-sm">
                                    {formatRupiah(lineNet)}
                                  </span>
                                </div>
                              ) : null}
                            </div>
                          )
                        })}
                      </div>
                    </div>
                  ) : null}
                </>
              )
            })()}

            {/* 2.4 Biaya Tambahan Kustom */}
            {!hidePricing && booking.additional_fee && booking.additional_fee > 0 ? (
              <div className="rounded-xl border border-border/80 bg-muted/20 p-2.5 flex items-center justify-between">
                <div>
                  <span className="font-semibold text-foreground">Biaya Tambahan Lainnya</span>
                  {booking.additional_fee_note ? (
                    <p className="text-[11px] text-muted-foreground">{booking.additional_fee_note}</p>
                  ) : null}
                </div>
                <span className="font-mono font-semibold text-foreground">
                  {formatRupiah(booking.additional_fee)}
                </span>
              </div>
            ) : null}
          </div>

          {/* 3. Rekapitulasi Finansial & Pembayaran */}
          {!hidePricing ? (
            <div className="rounded-xl border border-border/80 bg-card p-3.5 space-y-2.5">
              <span className="font-bold text-foreground flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted-foreground">
                <Receipt className="size-4 text-orange-500" />
                <span>Rekapitulasi Keuangan & Pembayaran</span>
              </span>

              <div className="space-y-1.5 text-xs text-muted-foreground">
                {/* Subtotal Kotor jika ada diskon */}
                {breakdown.totalDiscount > 0 ? (
                  <div className="flex justify-between">
                    <span>Subtotal Paket (Harga Normal):</span>
                    <span className="font-mono font-medium text-foreground">
                      {formatRupiah(breakdown.subtotalGross)}
                    </span>
                  </div>
                ) : null}

                {/* Total Diskon jika ada */}
                {breakdown.totalDiscount > 0 ? (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                    <span>Total Potongan Diskon:</span>
                    <span className="font-mono font-bold">
                      - {formatRupiah(breakdown.totalDiscount)}
                    </span>
                  </div>
                ) : null}

                {/* Biaya Tambahan Khusus jika ada */}
                {breakdown.additionalFee > 0 ? (
                  <div className="flex justify-between text-sky-600 dark:text-sky-400 font-medium">
                    <span>Biaya Tambahan Lainnya:</span>
                    <span className="font-mono font-bold">
                      + {formatRupiah(breakdown.additionalFee)}
                    </span>
                  </div>
                ) : null}

                <div className={cn("flex justify-between items-center pt-1 font-bold", breakdown.totalDiscount > 0 && "border-t border-dashed border-border")}>
                  <span className="text-foreground">Total Nilai Tagihan Paket:</span>
                  <span className="font-mono font-bold text-foreground text-sm">
                    {formatRupiah(breakdown.grandTotal)}
                  </span>
                </div>

                {/* Biaya MDR / Admin Pembayaran jika ada */}
                {breakdown.totalMdrFee > 0 ? (
                  <div className="flex justify-between text-orange-600 dark:text-orange-400 font-medium">
                    <span>Biaya MDR / Admin Pembayaran:</span>
                    <span className="font-mono font-bold">
                      + {formatRupiah(breakdown.totalMdrFee)}
                    </span>
                  </div>
                ) : null}

                <div className="flex justify-between items-center text-emerald-700 dark:text-emerald-400 font-semibold">
                  <span>Dana Diterima (DP / Lunas):</span>
                  <span className="font-mono font-bold text-sm">
                    {formatRupiah(breakdown.paidAmount)}
                    {breakdown.totalMdrFee > 0 ? (
                      <span className="text-[10px] font-normal text-muted-foreground ml-1.5">
                        (Pokok: {formatRupiah(breakdown.basePaidAmount)} + Admin: {formatRupiah(breakdown.totalMdrFee)})
                      </span>
                    ) : null}
                  </span>
                </div>

                {breakdown.overpaidAmount > 0 ? (
                  <div className="flex justify-between items-center text-sky-700 dark:text-sky-400 font-bold border-t border-dashed border-sky-500/30 pt-1 text-xs">
                    <span>Kelebihan Bayar:</span>
                    <span className="font-mono font-extrabold">
                      {formatRupiah(breakdown.overpaidAmount)}
                    </span>
                  </div>
                ) : null}

                <div className="flex justify-between items-center border-t border-border pt-2 font-bold">
                  <span className="text-foreground">Sisa Tagihan yang Harus Dibayar:</span>
                  {booking.status === "CANCELLED" ? (
                    <span className="font-mono text-muted-foreground text-xs font-semibold">
                      Rp 0 (Dibatalkan)
                    </span>
                  ) : breakdown.balanceAmount > 0 ? (
                    <span className="font-mono text-amber-600 dark:text-amber-400 text-sm font-extrabold">
                      {formatRupiah(breakdown.balanceAmount)}
                    </span>
                  ) : breakdown.overpaidAmount > 0 ? (
                    <span className="font-mono text-sky-600 dark:text-sky-400 flex items-center gap-1 text-xs font-bold">
                      <CheckCircle className="size-4" weight="fill" />
                      <span>LEBIH BAYAR ({formatRupiah(breakdown.overpaidAmount)})</span>
                    </span>
                  ) : (
                    <span className="font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-1 text-xs font-bold">
                      <CheckCircle className="size-4" weight="fill" />
                      <span>LUNAS 100%</span>
                    </span>
                  )}
                </div>
              </div>
            </div>
          ) : null}

          {/* 3.1 Rincian Kwitansi / Transaksi Pembayaran (dengan Dukungan VOID) */}
          {!hidePricing && booking.payments && booking.payments.length > 0 ? (
            <div className="rounded-xl border border-border/80 bg-card p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-foreground flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted-foreground">
                  <CreditCard className="size-4 text-orange-500" />
                  <span>Kwitansi Pembayaran Terbit ({booking.payments.length})</span>
                </span>
                <span className="text-[11px] text-muted-foreground">
                  Total Masuk: <strong className="text-foreground">{formatRupiah(breakdown.paidAmount)}</strong>
                </span>
              </div>

              <div className="space-y-2 pt-1">
                {booking.payments.map((p) => {
                  const isVoid = p.status === "VOID"
                  const isRefunded = p.status === "REFUNDED"
                  const isPosted = !isVoid && !isRefunded

                  return (
                    <div
                      key={p.payment_id}
                      className={cn(
                        "rounded-lg border p-2.5 text-xs space-y-1.5 transition-all",
                        isVoid
                          ? "border-rose-500/30 bg-rose-500/5 opacity-75"
                          : isRefunded
                          ? "border-amber-500/30 bg-amber-500/5"
                          : "border-border/80 bg-muted/20"
                      )}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className={cn("font-mono font-bold text-foreground", isVoid && "line-through text-rose-500")}>
                            {p.payment_number}
                          </span>
                          <Badge
                            variant="outline"
                            className={cn(
                              "text-[10px] px-1.5 py-0 font-semibold",
                              isVoid
                                ? "border-rose-500/40 text-rose-600 bg-rose-500/10"
                                : isRefunded
                                ? "border-amber-500/40 text-amber-600 bg-amber-500/10"
                                : "border-emerald-500/40 text-emerald-600 bg-emerald-500/10"
                            )}
                          >
                            {isVoid ? "VOID (BATAL)" : isRefunded ? "REFUNDED" : p.payment_type || "POSTED"}
                          </Badge>
                        </div>
                        <span className={cn("font-mono font-bold text-sm text-foreground", isVoid && "line-through text-muted-foreground")}>
                          {formatRupiah(p.amount)}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 text-[11px] text-muted-foreground">
                        <div>
                          <span>Metode: </span>
                          <strong className="text-foreground">
                            {p.payment_method?.payment_method_name || "Metode Bayar"}
                          </strong>
                          {p.reference_number ? ` (Ref: ${p.reference_number})` : ""}
                        </div>
                        <div className="sm:text-right">
                          <span>Waktu: </span>
                          <span className="text-foreground">{formatWibDateTimeFull(p.payment_date)}</span>
                        </div>
                      </div>

                      {p.fee_amount && p.fee_amount > 0 ? (
                        <div className="text-[10px] text-orange-600 dark:text-orange-400 pt-0.5 flex flex-wrap gap-x-2">
                          <span>Biaya MDR {p.fee_percentage ? `(${p.fee_percentage}%)` : ""}: <strong className="font-mono">+{formatRupiah(p.fee_amount)}</strong></span>
                          <span className="text-muted-foreground">· Pokok: <strong className="font-mono">{formatRupiah(p.base_amount || (p.amount - p.fee_amount))}</strong></span>
                        </div>
                      ) : null}

                      {p.notes ? (
                        <p className="text-[10px] text-muted-foreground italic border-t border-border/50 pt-1">
                          Catatan: {p.notes}
                        </p>
                      ) : null}
                    </div>
                  )
                })}
              </div>
            </div>
          ) : null}

          {/* Riwayat Pembuatan, Pembaruan & Perjalanan Aktivitas Booking */}
          <div className="rounded-xl border border-border/70 bg-muted/20 p-3 space-y-3 text-xs">
            <span className="font-bold text-foreground flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-muted-foreground">
              <Clock className="size-3.5 text-orange-500" />
              <span>Riwayat Perjalanan / Aktivitas Booking & Jejak Audit</span>
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-0.5 text-muted-foreground text-[11px]">
              <div className="rounded-lg bg-background/60 border border-border/50 p-2.5 space-y-1">
                <span className="block text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">
                  Dibuat / Dirilis Oleh:
                </span>
                <p className="font-bold text-foreground text-xs flex items-center gap-1.5">
                  <User className="size-3.5 text-orange-500" />
                  <span>{booking.creator?.user_name || booking.creator?.username || "Sistem POS"}</span>
                </p>
                <span className="block text-[11px] font-mono text-muted-foreground">
                  {formatWibDateTimeFull(booking.created_at)}
                </span>
              </div>

              <div className="rounded-lg bg-background/60 border border-border/50 p-2.5 space-y-1">
                <span className="block text-[10px] font-semibold text-muted-foreground uppercase tracking-wide">
                  Terakhir Diedit / Diperbarui:
                </span>
                <p className="font-bold text-foreground text-xs flex items-center gap-1.5">
                  <User className="size-3.5 text-blue-500" />
                  <span>
                    {booking.updater?.user_name ||
                      booking.updater?.username ||
                      (booking.updated_at && booking.updated_at !== booking.created_at
                        ? "Operator POS"
                        : booking.creator?.user_name || booking.creator?.username || "-")}
                  </span>
                </p>
                <span className="block text-[11px] font-mono text-muted-foreground">
                  {formatWibDateTimeFull(booking.updated_at || booking.created_at)}
                </span>
              </div>
            </div>

            {/* Daftar Kronologis Aktivitas / Pembatalan pada Booking */}
            {(() => {
              const parseJsonSafe = (val: unknown): Record<string, any> | null => {
                if (!val) return null
                if (typeof val === "object") return val as Record<string, any>
                if (typeof val === "string") {
                  try {
                    return JSON.parse(val)
                  } catch {
                    return null
                  }
                }
                return null
              }

              type JourneyEntry = {
                id: string
                code: string
                label: string
                tone: "rose" | "amber" | "emerald" | "blue" | "slate"
                createdAt: string
                operatorName: string
                reason?: string
                statusChange?: string
                unitSummary?: string
              }

              const normalizeJourneyCode = (raw?: string | null): string => {
                const upper = (raw || "").trim().toUpperCase()
                switch (upper) {
                  case "RENTAL_UNDO_CHECKIN":
                  case "RENTAL_UNDO_CHECK_IN":
                  case "UNDO_CHECKIN":
                  case "UNDO_CHECK_IN":
                    return "RENTAL_UNDO_CHECK_IN"
                  case "RENTAL_UNDO_CHECKOUT":
                  case "RENTAL_UNDO_CHECK_OUT":
                  case "UNDO_CHECKOUT":
                  case "UNDO_CHECK_OUT":
                    return "RENTAL_UNDO_CHECK_OUT"
                  case "BOOKING_CANCEL":
                  case "CANCEL":
                  case "VOID":
                    return "BOOKING_CANCEL"
                  case "RENTAL_START":
                  case "OPERATION_CHECKIN":
                    return "RENTAL_START"
                  case "RENTAL_FINISH":
                  case "OPERATION_CHECKOUT":
                    return "RENTAL_FINISH"
                  default:
                    return upper
                }
              }

              const getJourneyMeta = (
                canonicalCode: string
              ): { label: string; tone: JourneyEntry["tone"] } => {
                switch (canonicalCode) {
                  case "RENTAL_UNDO_CHECK_IN":
                    return { label: "Batal Check-In Operasional", tone: "rose" }
                  case "RENTAL_UNDO_CHECK_OUT":
                    return { label: "Batal Check-Out Operasional", tone: "amber" }
                  case "BOOKING_CANCEL":
                    return { label: "Pembatalan Reservasi", tone: "rose" }
                  case "BOOKING_DELETE":
                    return { label: "Penghapusan Reservasi", tone: "rose" }
                  case "BOOKING_CONFIRM":
                    return { label: "Konfirmasi Reservasi", tone: "emerald" }
                  case "BOOKING_UPDATE":
                    return { label: "Perubahan Jadwal / Data Reservasi", tone: "blue" }
                  case "BOOKING_CREATE":
                    return { label: "Reservasi Dibuat", tone: "emerald" }
                  case "BOOKING_EXTEND":
                    return { label: "Perpanjangan Durasi Sewa (Extra Time)", tone: "blue" }
                  case "RENTAL_START":
                    return { label: "Check-In Operasional Dimulai", tone: "emerald" }
                  case "RENTAL_FINISH":
                    return { label: "Check-Out Operasional Selesai", tone: "emerald" }
                  case "RENTAL_SWAP_UNIT":
                    return { label: "Pergantian Unit Armada (Swap Unit)", tone: "amber" }
                  default: {
                    const fallbackLabel = canonicalCode
                      .toLowerCase()
                      .replace(/_/g, " ")
                      .replace(/\b\w/g, (ch) => ch.toUpperCase())
                    return { label: fallbackLabel || "Aktivitas Sistem", tone: "slate" }
                  }
                }
              }

              const entries: JourneyEntry[] = []
              const rawLogs = booking.activity_logs || []
              const rawActions = booking.transaction_actions || []

              for (const lg of rawLogs) {
                const canonicalCode = normalizeJourneyCode(lg.activity_code)
                const meta = getJourneyMeta(canonicalCode)
                const beforeObj = parseJsonSafe(lg.before_data)
                const afterObj = parseJsonSafe(lg.after_data)
                const opFromAfter = afterObj?.operator?.user_name || afterObj?.operator?.username
                const opFromBefore = beforeObj?.operator?.user_name || beforeObj?.operator?.username
                const operatorName =
                  lg.user?.user_name ||
                  lg.user?.username ||
                  opFromAfter ||
                  opFromBefore ||
                  booking.updater?.user_name ||
                  booking.creator?.user_name ||
                  "Petugas POS"

                const reason =
                  typeof afterObj?.reason === "string" && afterObj.reason.trim()
                    ? afterObj.reason.trim()
                    : undefined

                const beforeStatus = beforeObj?.booking_status || beforeObj?.status
                const afterStatus = afterObj?.booking_status || afterObj?.status
                const statusChange =
                  beforeStatus && afterStatus && beforeStatus !== afterStatus
                    ? `${beforeStatus} → ${afterStatus}`
                    : undefined

                let unitSummary: string | undefined
                if (Array.isArray(beforeObj?.units) && Array.isArray(afterObj?.units) && afterObj.units.length > 0) {
                  const parts: string[] = []
                  for (let i = 0; i < afterObj.units.length; i++) {
                    const uBefore = beforeObj.units[i]
                    const uAfter = afterObj.units[i]
                    if (uAfter) {
                      const uName = uAfter.jetski_name || uAfter.jetski_code || `Unit #${uAfter.jetski_id}`
                      const stPart =
                        uBefore?.status && uAfter.status && uBefore.status !== uAfter.status
                          ? `${uBefore.status} → ${uAfter.status}`
                          : uAfter.status
                      const hmPart =
                        uBefore?.hour_meter !== undefined &&
                        uAfter.hour_meter !== undefined &&
                        uBefore.hour_meter !== uAfter.hour_meter
                          ? `HM: ${uBefore.hour_meter} → ${uAfter.hour_meter}`
                          : uAfter.hour_meter !== undefined
                          ? `HM: ${uAfter.hour_meter}`
                          : ""
                      parts.push([uName, stPart, hmPart].filter(Boolean).join(" · "))
                    }
                  }
                  if (parts.length > 0) {
                    unitSummary = parts.join(" | ")
                  }
                }

                entries.push({
                  id: `log-${lg.log_id}`,
                  code: canonicalCode,
                  label: meta.label,
                  tone: meta.tone,
                  createdAt: lg.created_at,
                  operatorName,
                  reason,
                  statusChange,
                  unitSummary,
                })
              }

              // Fallback untuk TransactionAction yang belum memiliki pasangan di activity_logs
              for (const act of rawActions) {
                const canonicalCode = normalizeJourneyCode(act.action_type)
                const meta = getJourneyMeta(canonicalCode)
                const actReason = act.reason?.trim() || undefined
                const actTime = new Date(act.created_at).getTime()

                const matchingEntry = entries.find((e) => {
                  if (e.code !== canonicalCode) return false
                  const timeDiff = Math.abs(new Date(e.createdAt).getTime() - actTime)
                  if (timeDiff <= 30000) return true
                  if (actReason && e.reason && e.reason.trim() === actReason && timeDiff <= 120000) {
                    return true
                  }
                  return false
                })

                if (matchingEntry) {
                  if (!matchingEntry.reason && actReason) {
                    matchingEntry.reason = actReason
                  }
                  continue
                }

                entries.push({
                  id: `act-${act.transaction_action_id}`,
                  code: canonicalCode,
                  label: meta.label,
                  tone: meta.tone,
                  createdAt: act.created_at,
                  operatorName:
                    act.creator?.user_name ||
                    act.creator?.username ||
                    booking.updater?.user_name ||
                    booking.creator?.user_name ||
                    "Petugas POS",
                  reason: actReason,
                })
              }

              entries.sort(
                (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
              )

              if (entries.length === 0) return null

              return (
                <div className="space-y-2 pt-1 border-t border-border/60">
                  <span className="block text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                    Daftar Aktivitas & Riwayat Pembatalan ({entries.length})
                  </span>
                  <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                    {entries.map((item) => (
                      <div
                        key={item.id}
                        className={cn(
                          "rounded-lg border p-2.5 text-[11px] space-y-1",
                          item.tone === "rose"
                            ? "border-rose-500/35 bg-rose-500/5"
                            : item.tone === "amber"
                            ? "border-amber-500/35 bg-amber-500/5"
                            : item.tone === "emerald"
                            ? "border-emerald-500/30 bg-emerald-500/5"
                            : item.tone === "blue"
                            ? "border-sky-500/30 bg-sky-500/5"
                            : "border-border/60 bg-background/70"
                        )}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-1.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge
                              variant="outline"
                              className={cn(
                                "font-mono text-[10px] px-1.5 py-0 font-bold",
                                item.tone === "rose"
                                  ? "border-rose-500/40 text-rose-600 dark:text-rose-400 bg-rose-500/10"
                                  : item.tone === "amber"
                                  ? "border-amber-500/40 text-amber-700 dark:text-amber-300 bg-amber-500/10"
                                  : item.tone === "emerald"
                                  ? "border-emerald-500/40 text-emerald-700 dark:text-emerald-300 bg-emerald-500/10"
                                  : item.tone === "blue"
                                  ? "border-sky-500/40 text-sky-700 dark:text-sky-300 bg-sky-500/10"
                                  : "border-border text-muted-foreground"
                              )}
                            >
                              {item.code}
                            </Badge>
                            <span className="font-bold text-foreground">{item.label}</span>
                          </div>
                          <span className="font-mono text-[10px] text-muted-foreground">
                            {formatWibDateTimeFull(item.createdAt)}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <User className="size-3 text-orange-500 shrink-0" />
                            <span>Petugas:</span>
                            <strong className="text-foreground">{item.operatorName}</strong>
                          </span>
                          {item.statusChange ? (
                            <span className="font-mono text-[10px] text-foreground bg-muted/60 px-1.5 py-0.5 rounded">
                              Status: {item.statusChange}
                            </span>
                          ) : null}
                        </div>

                        {item.unitSummary ? (
                          <p className="text-[10px] font-mono text-muted-foreground">
                            Armada: <span className="text-foreground font-semibold">{item.unitSummary}</span>
                          </p>
                        ) : null}

                        {item.reason ? (
                          <p className="text-[11px] text-foreground bg-background/80 border border-border/50 rounded px-2 py-1 mt-0.5">
                            <span className="font-semibold text-muted-foreground">Alasan: </span>
                            <span>{item.reason}</span>
                          </p>
                        ) : null}
                      </div>
                    ))}
                  </div>
                </div>
              )
            })()}
          </div>

          {/* Catatan Booking */}
          {booking.notes ? (
            <div className="rounded-lg border border-border bg-muted/20 p-2.5 text-[11px] text-muted-foreground">
              <span className="font-semibold text-foreground block mb-0.5">Catatan Reservasi:</span>
              <p className="whitespace-pre-line">{booking.notes.replace("[EDIT_UNLOCKED]", "").trim() || "-"}</p>
            </div>
          ) : null}

          {/* Form Konfirmasi Inline Batal Check-In / Batal Check-Out */}
          {undoMode ? (
            <form
              onSubmit={handleConfirmUndo}
              className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 space-y-2.5 text-xs"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
                  <ArrowCounterClockwise className="size-4" weight="bold" />
                  <span>
                    {undoMode === "CHECKIN"
                      ? "Konfirmasi Batal Check-In (Kembalikan ke Antrean)"
                      : "Konfirmasi Batal Check-Out (Buka Kembali Sesi Aktif)"}
                  </span>
                </span>
              </div>
              <p className="text-[11px] text-amber-700 dark:text-amber-300/90">
                {undoMode === "CHECKIN"
                  ? "Status armada akan dikembalikan ke AVAILABLE dan status booking kembali menjadi CONFIRMED."
                  : "Sesi operasional akan dibuka kembali (IN_USE) dan Hour Meter dikembalikan ke angka awal (hanya berlaku di hari yang sama sebelum closing)."}
              </p>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-foreground">
                  Alasan Pembatalan (minimal 3 karakter) *
                </label>
                <Input
                  value={undoReason}
                  onChange={(e) => setUndoReason(e.target.value)}
                  placeholder="Contoh: Salah klik booking / koreksi Hour Meter..."
                  required
                  className="h-8 text-xs bg-background"
                  autoFocus
                />
              </div>
              <div className="flex items-center justify-end gap-2 pt-1">
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    setUndoMode(null)
                    setUndoReason("")
                  }}
                  className="h-7 text-xs"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isUndoing || undoReason.trim().length < 3}
                  className={cn(
                    "h-7 text-xs text-white font-semibold gap-1 cursor-pointer",
                    undoMode === "CHECKIN"
                      ? "bg-rose-600 hover:bg-rose-700"
                      : "bg-amber-600 hover:bg-amber-700"
                  )}
                >
                  {isUndoing ? <Spinner className="size-3.5" /> : <ArrowCounterClockwise className="size-3.5" />}
                  <span>
                    {undoMode === "CHECKIN" ? "Konfirmasi Batal Check-In" : "Konfirmasi Batal Check-Out"}
                  </span>
                </Button>
              </div>
            </form>
          ) : null}

          {/* Form Inline Koreksi Tanggal Operasional (Lapis 2 - Khusus Admin) */}
          {adjustDatesOpen ? (
            <form
              onSubmit={handleSubmitAdjustDates}
              className="rounded-xl border border-violet-500/40 bg-violet-500/5 p-3.5 space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="font-bold text-violet-800 dark:text-violet-300 flex items-center gap-1.5 text-xs">
                  <Calendar className="size-4 text-violet-600 dark:text-violet-400" />
                  <span>Koreksi Tanggal Operasional & Pengakuan Pendapatan (Admin)</span>
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-[11px]"
                  onClick={() => setAdjustDatesOpen(false)}
                >
                  Batal
                </Button>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Menggeser tanggal bisnis (<code>booking_date</code>, <code>checked_in_at</code>, jadwal) tanpa mengubah <code>created_at</code> sistem. Ditolak otomatis jika tanggal lama/baru sudah berstatus <strong>APPROVED</strong> pada Closing Finance.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-foreground block">Tanggal Sewa (Booking Date) *</label>
                  <Input
                    type="date"
                    value={adjBookingDate}
                    onChange={(e) => setAdjBookingDate(e.target.value)}
                    required
                    className="h-8 text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-foreground block">Waktu Check-In (Tgl Lap. Pendapatan)</label>
                  <Input
                    type="datetime-local"
                    value={adjCheckedInAt}
                    onChange={(e) => setAdjCheckedInAt(e.target.value)}
                    className="h-8 text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-foreground block">Waktu Mulai (Start Time)</label>
                  <Input
                    type="datetime-local"
                    value={adjStartTime}
                    onChange={(e) => setAdjStartTime(e.target.value)}
                    className="h-8 text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-semibold text-foreground block">Waktu Selesai (End Time)</label>
                  <Input
                    type="datetime-local"
                    value={adjEndTime}
                    onChange={(e) => setAdjEndTime(e.target.value)}
                    className="h-8 text-xs font-mono"
                  />
                </div>
              </div>
              <div className="flex flex-col gap-1.5 pt-0.5 text-[11px]">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={adjSyncOps}
                    onChange={(e) => setAdjSyncOps(e.target.checked)}
                    className="rounded border-border"
                  />
                  <span>Sinkronkan juga tanggal sesi operasional (Jetski / Parasailing / Partner) untuk Lap. Pilot Drone & Kapten</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer text-muted-foreground">
                  <input
                    type="checkbox"
                    checked={adjSyncPayments}
                    onChange={(e) => setAdjSyncPayments(e.target.checked)}
                    className="rounded border-border"
                  />
                  <span>Opsional: ikut geser tanggal kwitansi pembayaran (<code>payment_date</code>)</span>
                </label>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] font-semibold text-foreground block">Alasan Koreksi (Wajib min. 10 karakter) *</label>
                <Input
                  type="text"
                  value={adjReason}
                  onChange={(e) => setAdjReason(e.target.value)}
                  placeholder="Contoh: Petugas salah check-in parasailing tgl 18, tamu main aktual tgl 21 Nov"
                  required
                  minLength={10}
                  className="h-8 text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <Button type="button" variant="outline" size="sm" onClick={() => setAdjustDatesOpen(false)} disabled={isAdjustingDates}>
                  Batal
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={isAdjustingDates || adjReason.trim().length < 10}
                  className="bg-violet-600 hover:bg-violet-700 text-white font-semibold gap-1.5"
                >
                  {isAdjustingDates ? <Spinner className="size-3.5" /> : <CheckCircle className="size-3.5" />}
                  <span>Simpan Koreksi Tanggal</span>
                </Button>
              </div>
            </form>
          ) : null}
        </div>

        <DialogFooter className="gap-2 pt-2 flex flex-col sm:flex-row justify-between items-center">
          <div className="flex flex-wrap items-center gap-1.5">
            {canAdjustDates && !adjustDatesOpen && !undoMode ? (
              <PermissionGate permission="BOOKING_CUSTOM_MANAGE">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleOpenAdjustDates}
                  className="border-violet-500/50 text-violet-700 dark:text-violet-300 hover:bg-violet-500/10 font-semibold gap-1.5 cursor-pointer"
                >
                  <Calendar className="size-4" />
                  <span>Koreksi Tanggal</span>
                </Button>
              </PermissionGate>
            ) : null}
            {isDeletable ? (
              <PermissionGate permission="AUTH_VOID">
                <Button
                  type="button"
                  variant="destructive"
                  size="sm"
                  onClick={() => setConfirmDeleteOpen(true)}
                  className="bg-rose-600 hover:bg-rose-700 text-white font-semibold gap-1.5 cursor-pointer"
                >
                  <Trash className="size-4" />
                  <span>Hapus Booking</span>
                </Button>
              </PermissionGate>
            ) : null}

            {canUndoCheckIn && !undoMode ? (
              <PermissionGate permission="OPERATION_EXECUTE">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setUndoMode("CHECKIN")
                    setUndoReason("")
                  }}
                  className="border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 font-semibold gap-1.5 cursor-pointer"
                >
                  <ArrowCounterClockwise className="size-4" />
                  <span>Batal Check-In</span>
                </Button>
              </PermissionGate>
            ) : null}

            {canUndoCheckOut && !undoMode ? (
              <PermissionGate permission="OPERATION_EXECUTE">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setUndoMode("CHECKOUT")
                    setUndoReason("")
                  }}
                  className="border-amber-500/50 text-amber-700 dark:text-amber-300 hover:bg-amber-500/10 font-semibold gap-1.5 cursor-pointer"
                >
                  <ArrowCounterClockwise className="size-4" />
                  <span>Batal Check-Out</span>
                </Button>
              </PermissionGate>
            ) : null}
          </div>

          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onOpenChange(false)}
            >
              Tutup
            </Button>

            {onOpenEdit ? (
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  onOpenChange(false)
                  onOpenEdit(booking)
                }}
                className="bg-orange-500 hover:bg-orange-600 text-white font-semibold gap-1.5 cursor-pointer"
              >
                <NotePencil className="size-4" />
                <span>Ubah Reservasi</span>
              </Button>
            ) : null}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    {/* Alert / Dialog Konfirmasi Hapus & Batalkan Booking */}
    <CancelBookingDialog
      open={confirmDeleteOpen}
      onOpenChange={setConfirmDeleteOpen}
      booking={booking}
      onSuccess={(b) => {
        onOpenChange(false)
        onDeleted?.(b)
      }}
    />
    </>
  )
}
