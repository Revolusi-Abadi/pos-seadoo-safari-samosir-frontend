"use client"

import {
  AirplaneTilt,
  Calendar,
  CheckCircle,
  Clock,
  CreditCard,
  Eye,
  Info,
  NotePencil,
  Parachute,
  Percent,
  Receipt,
  Tag,
  User,
  Waves,
  X,
} from "@phosphor-icons/react"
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
import type { Booking } from "@/lib/api-client"
import { cn, formatRupiah, formatWibDate, formatWibTime } from "@/lib/utils"
import { computeBookingPaymentBreakdown } from "@/app/(backoffice)/pembayaran/page"

interface BookingDetailModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  booking: Booking | null
  onOpenEdit?: (booking: Booking) => void
}

export function BookingDetailModal({
  open,
  onOpenChange,
  booking,
  onOpenEdit,
}: BookingDetailModalProps) {
  if (!booking) return null

  const breakdown = computeBookingPaymentBreakdown(booking)
  const isFlexible = booking.notes?.includes("[FLEKSIBEL]") ?? false
  const isUnlocked = booking.notes?.includes("[EDIT_UNLOCKED]") ?? false

  // Format tanggal & jam
  const bookingDateStr = booking.booking_date
    ? new Date(booking.booking_date).toLocaleDateString("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "-"

  const startTimeStr = booking.start_time
    ? new Date(booking.start_time).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
    : "-"

  const endTimeStr = booking.end_time
    ? new Date(booking.end_time).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })
    : "-"

  return (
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
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono font-bold text-orange-600 dark:text-orange-400 text-sm">
                    {booking.booking_number.slice(-7)}
                  </span>
                  <span className="text-[11px] text-muted-foreground font-mono">
                    ({booking.booking_number})
                  </span>
                </div>
                <div className="flex items-center gap-1.5 mt-1 font-semibold text-foreground text-sm">
                  <User className="size-4 text-muted-foreground" />
                  <span>{booking.customer?.customer_name || "Tamu Walk-in"}</span>
                  {booking.customer?.phone_number ? (
                    <span className="text-xs text-muted-foreground font-normal">
                      · {booking.customer.phone_number}
                    </span>
                  ) : null}
                </div>
              </div>

              <div className="flex flex-col items-end gap-1">
                <Badge className={cn("border font-bold text-[10px]", breakdown.badgeTone)}>
                  {breakdown.statusText}
                </Badge>
                {isUnlocked ? (
                  <Badge className="bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border-emerald-500/40 text-[9px] font-bold">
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
                <span className="text-[11px] block">Total Durasi:</span>
                <span className="font-semibold text-foreground">{booking.duration_minutes} Menit</span>
              </div>
            </div>
          </div>

          {/* 2. Rincian Paket Wisata (Jetski, Parasailing, Drone) */}
          <div className="space-y-2.5">
            <span className="font-bold text-foreground flex items-center gap-1.5 px-0.5">
              <Waves className="size-4 text-orange-500" />
              <span>Rincian Paket & Layanan Wisata</span>
            </span>

            {/* 2.1 Paket Safari Jetski */}
            {booking.details && booking.details.length > 0 ? (
              <div className="rounded-xl border border-orange-500/30 bg-orange-500/5 p-3 space-y-2">
                <div className="flex items-center justify-between border-b border-orange-500/20 pb-1.5">
                  <span className="font-bold text-foreground flex items-center gap-1.5">
                    <Waves className="size-3.5 text-orange-500" />
                    <span>Paket Safari Jetski ({booking.details.length} Jenis Paket)</span>
                  </span>
                  <span className="text-[11px] text-muted-foreground">
                    Total Unit: {booking.details.reduce((s, d) => s + (d.quantity || 1), 0)} Unit
                  </span>
                </div>

                <div className="space-y-1.5">
                  {booking.details.map((d, idx) => {
                    const linePrice = (d.unit_price_snapshot || d.unit_price || 0) * (d.quantity || 1)
                    const pctVal = (linePrice * Math.min(100, Math.max(0, d.discount_percent || 0))) / 100
                    const disc = Math.min(linePrice, pctVal + Math.max(0, d.discount_amount || 0))
                    const lineNet = Math.max(0, linePrice - disc)

                    return (
                      <div
                        key={d.booking_detail_id || idx}
                        className="rounded-lg border border-border/80 bg-background p-2.5 flex items-center justify-between"
                      >
                        <div className="space-y-0.5">
                          <div className="font-semibold text-foreground flex items-center gap-1.5">
                            <span className="text-orange-600 dark:text-orange-400 font-bold">#{idx + 1}</span>
                            <span>{d.rate_name_snapshot || d.jetski_rate?.rate_name || "Paket Jetski"}</span>
                            <Badge variant="outline" className="text-[10px] font-mono">
                              {d.quantity} Unit
                            </Badge>
                          </div>
                          <p className="text-[11px] text-muted-foreground">
                            {d.duration_minutes} Mnt · {formatRupiah(d.unit_price_snapshot || d.unit_price)}/unit
                            {d.jetski?.jetski_code ? (
                              <span className="font-mono text-orange-600 font-semibold ml-1.5">
                                [Armada: {d.jetski.jetski_code}]
                              </span>
                            ) : null}
                          </p>
                          {(d.discount_percent && d.discount_percent > 0) || (d.discount_amount && d.discount_amount > 0) ? (
                            <p className="text-[10px] text-emerald-600 font-semibold flex items-center gap-1">
                              <Tag className="size-3" />
                              <span>
                                Diskon: {d.discount_percent ? `${d.discount_percent}%` : ""}
                                {d.discount_percent && d.discount_amount ? " + " : ""}
                                {d.discount_amount ? formatRupiah(d.discount_amount) : ""}
                              </span>
                            </p>
                          ) : null}
                        </div>

                        <div className="text-right">
                          {disc > 0 ? (
                            <p className="line-through text-muted-foreground text-[10px]">
                              {formatRupiah(linePrice)}
                            </p>
                          ) : null}
                          <span className="font-mono font-bold text-foreground text-sm">
                            {formatRupiah(lineNet)}
                          </span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            ) : null}

            {/* 2.2 Parasailing */}
            {booking.parasailing_rate_id ? (
              <div className="rounded-xl border border-sky-500/30 bg-sky-500/5 p-3 flex items-center justify-between">
                <div className="space-y-0.5">
                  <div className="font-semibold text-foreground flex items-center gap-1.5">
                    <Parachute className="size-4 text-sky-500" />
                    <span>{booking.parasailing_rate?.rate_name || "Paket Parasailing"}</span>
                    <Badge variant="outline" className="text-[10px] border-sky-500/40 text-sky-600 bg-sky-500/10">
                      Parasailing
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground">Layanan Parasailing Danau Toba</p>
                </div>
                <span className="font-mono font-bold text-foreground text-sm">
                  {formatRupiah(booking.parasailing_price || booking.parasailing_rate?.price || 0)}
                </span>
              </div>
            ) : null}

            {/* 2.3 Drone */}
            {booking.drone_rate_id ? (
              <div className="rounded-xl border border-purple-500/30 bg-purple-500/5 p-3 flex items-center justify-between">
                <div className="space-y-0.5">
                  <div className="font-semibold text-foreground flex items-center gap-1.5">
                    <AirplaneTilt className="size-4 text-purple-500" />
                    <span>{booking.drone_rate?.rate_name || "Dokumentasi Drone"}</span>
                    <Badge variant="outline" className="text-[10px] border-purple-500/40 text-purple-600 bg-purple-500/10">
                      Drone
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground">Dokumentasi Video & Foto Udara</p>
                </div>
                <span className="font-mono font-bold text-foreground text-sm">
                  {formatRupiah(booking.drone_price || booking.drone_rate?.price || 0)}
                </span>
              </div>
            ) : null}

            {/* 2.4 Biaya Tambahan Kustom */}
            {booking.additional_fee && booking.additional_fee > 0 ? (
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
          <div className="rounded-xl border border-border/80 bg-card p-3 space-y-2">
            <span className="font-bold text-foreground flex items-center gap-1.5">
              <Receipt className="size-4 text-orange-500" />
              <span>Rekapitulasi Keuangan & Pembayaran</span>
            </span>

            <div className="space-y-1.5 pt-1 text-muted-foreground">
              <div className="flex justify-between">
                <span>Total Nilai Tagihan:</span>
                <span className="font-mono font-bold text-foreground text-sm">
                  {formatRupiah(breakdown.grandTotal)}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Dana Diterima (DP / Lunas):</span>
                <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">
                  {formatRupiah(breakdown.paidAmount)}
                </span>
              </div>
              <div className="flex justify-between border-t border-border pt-1.5 font-bold">
                <span>Sisa Tagihan yang Harus Dibayar:</span>
                {breakdown.balanceAmount > 0 ? (
                  <span className="font-mono text-amber-600 dark:text-amber-400">
                    {formatRupiah(breakdown.balanceAmount)}
                  </span>
                ) : (
                  <span className="font-mono text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                    <CheckCircle className="size-3.5" weight="fill" />
                    <span>LUNAS 100%</span>
                  </span>
                )}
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

        <DialogFooter className="gap-2 pt-2">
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
              className="bg-orange-500 hover:bg-orange-600 text-white font-semibold gap-1.5"
            >
              <NotePencil className="size-4" />
              <span>Ubah Reservasi</span>
            </Button>
          ) : null}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
