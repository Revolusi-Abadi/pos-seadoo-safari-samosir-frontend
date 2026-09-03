"use client"

import {
  AirplaneTilt,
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
import { useState } from "react"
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
import { Spinner } from "@/components/ui/spinner"
import { PermissionGate } from "@/components/permission-gate"
import { deleteBooking, voidPayment, type Booking, type Payment } from "@/lib/api-client"
import { cn, formatRupiah, formatWibDate, formatWibDateFull, formatWibTime, formatWibDateTimeFull } from "@/lib/utils"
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
  booking,
  onOpenEdit,
  onDeleted,
  onUpdated,
  hidePricing = false,
}: BookingDetailModalProps) {
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [paymentToVoid, setPaymentToVoid] = useState<Payment | null>(null)
  const [voidReason, setVoidReason] = useState("")
  const [isVoiding, setIsVoiding] = useState(false)

  if (!booking) return null

  const isDeletable =
    booking.status !== "COMPLETED" &&
    (booking.status as string) !== "IN_USE" &&
    booking.status !== "CHECKED_IN"

  async function handleDeleteBooking() {
    if (!booking) return
    setIsDeleting(true)
    try {
      await deleteBooking(booking.booking_id)
      toast.success(`Booking ${booking.booking_number} beserta seluruh pembayaran terkait berhasil dihapus.`)
      setConfirmDeleteOpen(false)
      onOpenChange(false)
      onDeleted?.(booking)
    } catch (err: any) {
      toast.error(err.message || "Gagal menghapus booking.")
    } finally {
      setIsDeleting(false)
    }
  }

  async function handleConfirmVoid() {
    if (!paymentToVoid) return
    if (!voidReason.trim()) {
      toast.error("Alasan pembatalan (VOID) wajib diisi.")
      return
    }
    setIsVoiding(true)
    try {
      await voidPayment(paymentToVoid.payment_id, voidReason.trim())
      toast.success(`Pembayaran ${paymentToVoid.payment_number} berhasil dibatalkan (VOID)! Saldo booking telah disinkronkan.`)
      setPaymentToVoid(null)
      setVoidReason("")
      onUpdated?.()
      onOpenChange(false)
    } catch (err: any) {
      toast.error(err?.message || "Gagal membatalkan pembayaran.")
    } finally {
      setIsVoiding(false)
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
                {isUnlocked ? (
                  <Badge variant="success" size="sm" className="text-[9px]">
                    Izin Edit Terbuka
                  </Badge>
                ) : null}
              </div>
            </div>
          </div>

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

                                {(d.jetski?.jetski_code || d.jetski_code_snapshot || (d.jetski?.hour_meter !== undefined && (d.jetski?.status === "IN_USE" || booking.status === "CHECKED_IN" || booking.status === "COMPLETED"))) ? (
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
                                <div className="font-semibold text-foreground flex items-center gap-1.5">
                                  <span className="text-emerald-600 dark:text-emerald-400 font-bold">#{idx + 1}</span>
                                  <span>{d.rate_name_snapshot || d.drone_rate?.rate_name || "Dokumentasi Drone Jetski"}</span>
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
                  <span className="text-foreground">Total Nilai Tagihan:</span>
                  <span className="font-mono font-bold text-foreground text-sm">
                    {formatRupiah(breakdown.grandTotal)}
                  </span>
                </div>

                <div className="flex justify-between items-center text-emerald-700 dark:text-emerald-400 font-semibold">
                  <span>Dana Diterima (DP / Lunas):</span>
                  <span className="font-mono font-bold text-sm">
                    {formatRupiah(breakdown.paidAmount)}
                  </span>
                </div>

                <div className="flex justify-between items-center border-t border-border pt-2 font-bold">
                  <span className="text-foreground">Sisa Tagihan yang Harus Dibayar:</span>
                  {breakdown.balanceAmount > 0 ? (
                    <span className="font-mono text-amber-600 dark:text-amber-400 text-sm font-extrabold">
                      {formatRupiah(breakdown.balanceAmount)}
                    </span>
                  ) : (
                    <span className="font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-1 text-xs">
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

                      {p.notes ? (
                        <p className="text-[10px] text-muted-foreground italic border-t border-border/50 pt-1">
                          Catatan: {p.notes}
                        </p>
                      ) : null}

                      {/* Tombol Void Pembayaran (Khusus Admin / AUTH_VOID) */}
                      {isPosted && booking.status !== "COMPLETED" ? (
                        <div className="pt-1.5 flex justify-end border-t border-border/50">
                          <PermissionGate permission="AUTH_VOID">
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                setPaymentToVoid(p)
                                setVoidReason("")
                              }}
                              className="h-7 text-xs border-rose-500/40 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-semibold gap-1 cursor-pointer"
                            >
                              <X className="size-3.5" />
                              <span>Batalkan Kwitansi (VOID)</span>
                            </Button>
                          </PermissionGate>
                        </div>
                      ) : null}
                    </div>
                  )
                })}
              </div>
            </div>
          ) : null}

          {/* Riwayat Pembuatan & Pembaruan Booking */}
          <div className="rounded-xl border border-border/70 bg-muted/20 p-3 space-y-1.5 text-xs">
            <span className="font-bold text-foreground flex items-center gap-1.5 text-[11px]">
              <Clock className="size-3.5 text-orange-500" />
              <span>Riwayat Sistem & Audit</span>
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5 text-muted-foreground text-[11px]">
              <div>
                <span className="block text-[10px] text-muted-foreground/80">Dibuat / Dirilis (Release):</span>
                <span className="font-semibold text-foreground">
                  {formatWibDateTimeFull(booking.created_at)}
                </span>
              </div>
              <div>
                <span className="block text-[10px] text-muted-foreground/80">Terakhir Diedit / Diperbarui:</span>
                <span className="font-semibold text-foreground">
                  {formatWibDateTimeFull(booking.updated_at || booking.created_at)}
                </span>
              </div>
            </div>
          </div>

          {/* Catatan Booking */}
          {booking.notes ? (
            <div className="rounded-lg border border-border bg-muted/20 p-2.5 text-[11px] text-muted-foreground">
              <span className="font-semibold text-foreground block mb-0.5">Catatan Reservasi:</span>
              <p>{booking.notes.replace("[EDIT_UNLOCKED]", "").trim() || "-"}</p>
            </div>
          ) : null}
        </div>

        <DialogFooter className="gap-2 pt-2 flex flex-col sm:flex-row justify-between items-center">
          <div>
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

    {/* Alert / Dialog Konfirmasi Hapus Booking Khusus Admin */}
    <Dialog open={confirmDeleteOpen} onOpenChange={setConfirmDeleteOpen}>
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

        <div className="text-xs space-y-2.5 my-2">
          <p className="text-foreground">
            Apakah Anda yakin ingin menghapus booking{" "}
            <strong className="font-mono text-primary">{booking.booking_number}</strong> atas nama{" "}
            <strong>{booking.customer?.customer_name || "Tamu"}</strong>?
          </p>
          {breakdown.paidAmount > 0 ? (
            <div className="p-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300 font-medium">
              Perhatian: Seluruh riwayat pembayaran sebesar{" "}
              <strong>{formatRupiah(breakdown.paidAmount)}</strong> yang sudah masuk di kasir juga akan dihapus secara permanen.
            </div>
          ) : (
            <p className="text-muted-foreground">
              Seluruh rincian pemesanan akan dihapus dari sistem dan slot armada akan dibebaskan.
            </p>
          )}
        </div>

        <DialogFooter className="pt-2 gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setConfirmDeleteOpen(false)}
            disabled={isDeleting}
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={handleDeleteBooking}
            disabled={isDeleting}
            className="bg-rose-600 hover:bg-rose-700 text-white font-semibold gap-1.5 cursor-pointer"
          >
            {isDeleting ? <Spinner className="size-4" /> : <Trash className="size-4" />}
            <span>Ya, Hapus Permanen</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>

    {/* Dialog Konfirmasi Pembatalan Kwitansi (VOID) */}
    <Dialog open={!!paymentToVoid} onOpenChange={(open) => !open && setPaymentToVoid(null)}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
            <WarningCircle className="size-6" weight="bold" />
            <DialogTitle className="text-base font-bold">
              Batalkan Pembayaran (VOID)?
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs">
            Kwitansi pembayaran ini akan dibatalkan secara permanen dalam sistem akuntansi.
          </DialogDescription>
        </DialogHeader>

        <div className="text-xs space-y-3 my-2">
          <div className="rounded-lg border border-border/70 bg-muted/20 p-2.5 space-y-1">
            <div className="flex justify-between">
              <span className="text-muted-foreground">No. Kwitansi:</span>
              <span className="font-mono font-bold text-foreground">{paymentToVoid?.payment_number}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Nominal Pembayaran:</span>
              <span className="font-mono font-bold text-rose-600 dark:text-rose-400">
                {paymentToVoid ? formatRupiah(paymentToVoid.amount) : "-"}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Metode Bayar:</span>
              <span className="font-medium text-foreground">
                {paymentToVoid?.payment_method?.payment_method_name || "-"}
              </span>
            </div>
          </div>

          <div className="p-2.5 rounded-lg border border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300 font-medium">
            Perhatian: Saldo piutang/tagihan booking akan dibuka kembali otomatis sesuai nominal kwitansi ini.
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-foreground">
              Alasan Pembatalan / Void <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              value={voidReason}
              onChange={(e) => setVoidReason(e.target.value)}
              placeholder="Contoh: Salah pilih metode pembayaran / Salah input nominal pembayaran / Rekonsiliasi kasir"
              className="w-full rounded-md border border-input bg-background p-2.5 text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-rose-500"
            />
          </div>
        </div>

        <DialogFooter className="pt-2 gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setPaymentToVoid(null)}
            disabled={isVoiding}
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={handleConfirmVoid}
            disabled={isVoiding || !voidReason.trim()}
            className="bg-rose-600 hover:bg-rose-700 text-white font-semibold gap-1.5 cursor-pointer"
          >
            {isVoiding ? <Spinner className="size-4" /> : <Trash className="size-4" />}
            <span>{isVoiding ? "Memproses..." : "Ya, Batalkan Pembayaran (VOID)"}</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    </>
  )
}
