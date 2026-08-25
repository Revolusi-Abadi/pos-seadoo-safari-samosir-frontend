"use client"

import {
  AirplaneTilt,
  Calendar,
  CheckCircle,
  Clock,
  CreditCard,
  Eye,
  Info,
  NavigationArrow,
  NotePencil,
  Parachute,
  Percent,
  Receipt,
  Tag,
  User,
  Waves,
  X,
} from "@phosphor-icons/react"
import { useState } from "react"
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
import { cn, formatRupiah, formatWibDate, formatWibDateFull, formatWibTime, formatWibDateTimeFull } from "@/lib/utils"
import { computeBookingPaymentBreakdown } from "@/app/(backoffice)/pembayaran/page"

interface BookingDetailModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  booking: Booking | null
  onOpenEdit?: (booking: Booking) => void
  hidePricing?: boolean
}

export function BookingDetailModal({
  open,
  onOpenChange,
  booking,
  onOpenEdit,
  hidePricing = false,
}: BookingDetailModalProps) {
  if (!booking) return null

  const breakdown = computeBookingPaymentBreakdown(booking)
  const isFlexible = booking.notes?.includes("[FLEKSIBEL]") ?? false
  const isUnlocked = booking.notes?.includes("[EDIT_UNLOCKED]") ?? false

  // Format tanggal & jam berbasis WIB (Asia/Jakarta)
  const bookingDateStr = formatWibDateFull(booking.start_time || booking.booking_date)
  const startTimeStr = formatWibTime(booking.start_time)
  const endTimeStr = formatWibTime(booking.end_time)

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

          {/* 1.5. Kru Pemandu & Operasional Trip (Komponen Terpisah) */}
          {(() => {
            const allDetails = booking.details || []
            const hasJetski = allDetails.some((d) => d.item_type === "JETSKI" || (!d.item_type && d.jetski_rate_id))

            const captainJetskis = (booking.crews || [])
              .filter((c) => (c.crew_role === "CAPTAIN" || (c as any).crew_role === "PILOT_JETSKI") && (c.captain?.name || (c as any).pilot_jetski?.name))
              .map((c) => c.captain?.name || (c as any).pilot_jetski?.name)
            
            const fallbackCaptain = hasJetski ? (booking.captain?.name || (booking as any).pilot_jetski?.name) : null
            const finalCaptainJetski = captainJetskis.length > 0 ? captainJetskis.join(", ") : fallbackCaptain

            const pilotDroneJetskis = (booking.crews || [])
              .filter((c) => c.crew_role === "PILOT_DRONE_JETSKI" && (c.pilot_drone_jetski?.name || c.captain?.name))
              .map((c) => c.pilot_drone_jetski?.name || c.captain?.name)
            const finalPDJ = pilotDroneJetskis.length > 0 ? pilotDroneJetskis.join(", ") : null

            const pilotDroneParasailings = (booking.crews || [])
              .filter((c) => (c.crew_role === "PILOT_DRONE_PARASAILING" || c.crew_role === "PILOT_PARASAILING") && (c.pilot_drone_parasailing?.name || c.pilot_parasailing?.name))
              .map((c) => c.pilot_drone_parasailing?.name || c.pilot_parasailing?.name)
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

              const hasParasailing = parasailingDetails.length > 0 || !!booking.parasailing_rate_id
              const hasDroneJetski = droneJetskiDetails.length > 0 || !!booking.drone_jetski_rate_id || (legacyDroneDetails.length > 0 && jetskiDetails.length > 0)
              const hasDroneParasailing = droneParasailingDetails.length > 0 || !!booking.drone_parasailing_rate_id

              return (
                <>
                  {/* 2.1 Paket Safari Jetski */}
                  {jetskiDetails.length > 0 ? (
                    <div className="rounded-xl border border-orange-500/30 bg-orange-500/5 p-3 space-y-2">
                      <div className="flex items-center justify-between border-b border-orange-500/20 pb-1.5">
                        <span className="font-bold text-foreground flex items-center gap-1.5">
                          <Waves className="size-3.5 text-orange-500" />
                          <span>Paket Safari Jetski ({jetskiDetails.length} Jenis Paket)</span>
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
                                  <span className="text-orange-600 dark:text-orange-400 font-bold">#{idx + 1}</span>
                                  <span>{d.rate_name_snapshot || d.jetski_rate?.rate_name || "Paket Jetski"}</span>
                                  <Badge variant="outline" className="text-[10px] font-mono">
                                    {d.quantity} Unit
                                  </Badge>
                                </div>

                                <p className="text-[11px] text-muted-foreground">
                                  {d.duration_minutes} Mnt
                                  {!hidePricing ? ` · ${formatRupiah(d.unit_price_snapshot || d.unit_price || 0)}/unit` : ""}
                                </p>

                                {(d.jetski?.jetski_code || d.jetski_code_snapshot || (d.jetski?.hour_meter !== undefined && (d.jetski?.status === "IN_USE" || booking.status === "CHECKED_IN" || booking.status === "COMPLETED"))) ? (
                                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] pt-0.5">
                                    {d.jetski?.jetski_code || d.jetski_code_snapshot ? (
                                      <span className="font-mono text-orange-600 dark:text-orange-400 font-semibold bg-orange-500/10 px-1.5 py-0.5 rounded border border-orange-500/30">
                                        Armada: {d.jetski?.jetski_code || d.jetski_code_snapshot}
                                      </span>
                                    ) : null}
                                    {d.jetski?.hour_meter !== undefined && (d.jetski?.status === "IN_USE" || booking.status === "CHECKED_IN" || booking.status === "COMPLETED") ? (
                                      <span className="text-muted-foreground font-mono bg-muted/50 px-1.5 py-0.5 rounded border border-border/60">
                                        HM Awal: {d.jetski.hour_meter} Jam
                                      </span>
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
                    <div className="rounded-xl border border-sky-500/30 bg-sky-500/5 p-3 space-y-2">
                      <div className="flex items-center justify-between border-b border-sky-500/20 pb-1.5">
                        <span className="font-bold text-foreground flex items-center gap-1.5">
                          <Parachute className="size-3.5 text-sky-500" />
                          <span>
                            Layanan Parasailing
                            {parasailingDetails.length > 1 ? ` (${parasailingDetails.length} Jenis Paket)` : ""}
                          </span>
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          Total Unit:{" "}
                          {parasailingDetails.length > 0
                            ? parasailingDetails.reduce((s, d) => s + (d.quantity || 1), 0)
                            : booking.parasailing_quantity || 1}{" "}
                          Unit
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        {parasailingDetails.length > 0 ? (
                          parasailingDetails.map((d, idx) => {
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
                                    <span>{d.rate_name_snapshot || d.parasailing_rate?.rate_name || "Paket Parasailing"}</span>
                                    <Badge variant="outline" className="text-[10px] font-mono border-sky-500/40 text-sky-600 bg-sky-500/10">
                                      {d.quantity} Unit
                                    </Badge>
                                  </div>

                                  <p className="text-[11px] text-muted-foreground">
                                    {d.duration_minutes ? `${d.duration_minutes} Mnt` : ""}
                                    {!hidePricing ? `${d.duration_minutes ? " · " : ""}${formatRupiah(d.unit_price_snapshot || d.unit_price || 0)}/unit` : ""}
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
                          })
                        ) : (
                          // Fallback single legacy
                          <div className="rounded-lg border border-border/80 bg-background p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div className="space-y-1 flex-1 min-w-0">
                              <div className="font-semibold text-foreground flex items-center gap-1.5">
                                <span className="text-sky-600 dark:text-sky-400 font-bold">#1</span>
                                <span>{booking.parasailing_rate?.rate_name || "Paket Parasailing"}</span>
                                <Badge variant="outline" className="text-[10px] font-mono border-sky-500/40 text-sky-600 bg-sky-500/10">
                                  {booking.parasailing_quantity || 1} Unit
                                </Badge>
                              </div>
                              <p className="text-[11px] text-muted-foreground">
                                {booking.parasailing_rate?.duration_minutes ? `${booking.parasailing_rate.duration_minutes} Mnt` : ""}
                                {!hidePricing ? `${booking.parasailing_rate?.duration_minutes ? " · " : ""}${formatRupiah(booking.parasailing_rate?.price || 0)}/unit` : ""}
                              </p>
                            </div>
                            {!hidePricing ? (
                              <div className="text-left sm:text-right border-t sm:border-t-0 border-border/60 pt-1.5 sm:pt-0 shrink-0">
                                <span className="font-mono font-bold text-foreground text-sm">
                                  {formatRupiah(booking.parasailing_price || booking.parasailing_rate?.price || 0)}
                                </span>
                              </div>
                            ) : null}
                          </div>
                        )}
                      </div>
                    </div>
                  ) : null}

                  {/* 2.3 Dokumentasi Drone Jetski */}
                  {hasDroneJetski ? (
                    <div className="rounded-xl border border-purple-500/30 bg-purple-500/5 p-3 space-y-2">
                      <div className="flex items-center justify-between border-b border-purple-500/20 pb-1.5">
                        <span className="font-bold text-foreground flex items-center gap-1.5">
                          <AirplaneTilt className="size-3.5 text-purple-500" />
                          <span>
                            Dokumentasi Drone Safari Jetski
                            {droneJetskiDetails.length > 1 ? ` (${droneJetskiDetails.length} Jenis Paket)` : ""}
                          </span>
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          Total Sesi:{" "}
                          {droneJetskiDetails.length > 0
                            ? droneJetskiDetails.reduce((s, d) => s + (d.quantity || 1), 0)
                            : booking.drone_jetski_quantity || booking.drone_quantity || 1}{" "}
                          Sesi
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        {droneJetskiDetails.length > 0 ? (
                          droneJetskiDetails.map((d, idx) => {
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
                                    <span className="text-purple-600 dark:text-purple-400 font-bold">#{idx + 1}</span>
                                    <span>{d.rate_name_snapshot || d.drone_rate?.rate_name || "Dokumentasi Drone Jetski"}</span>
                                    <Badge variant="outline" className="text-[10px] font-mono border-purple-500/40 text-purple-600 bg-purple-500/10">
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
                          })
                        ) : (
                          // Fallback single legacy
                          <div className="rounded-lg border border-border/80 bg-background p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div className="space-y-1 flex-1 min-w-0">
                              <div className="font-semibold text-foreground flex items-center gap-1.5">
                                <span className="text-purple-600 dark:text-purple-400 font-bold">#1</span>
                                <span>{booking.drone_jetski_rate?.rate_name || booking.drone_rate?.rate_name || "Dokumentasi Drone Jetski"}</span>
                                <Badge variant="outline" className="text-[10px] font-mono border-purple-500/40 text-purple-600 bg-purple-500/10">
                                  {booking.drone_jetski_quantity || booking.drone_quantity || 1} Sesi
                                </Badge>
                              </div>
                              {!hidePricing ? (
                                <p className="text-[11px] text-muted-foreground">
                                  {formatRupiah(booking.drone_jetski_price || booking.drone_price || 0)}/sesi
                                </p>
                              ) : null}
                            </div>
                            {!hidePricing ? (
                              <div className="text-left sm:text-right border-t sm:border-t-0 border-border/60 pt-1.5 sm:pt-0 shrink-0">
                                <span className="font-mono font-bold text-foreground text-sm">
                                  {formatRupiah(booking.drone_jetski_price || booking.drone_price || 0)}
                                </span>
                              </div>
                            ) : null}
                          </div>
                        )}
                      </div>
                    </div>
                  ) : null}

                  {/* 2.4 Dokumentasi Drone Parasailing */}
                  {hasDroneParasailing ? (
                    <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/5 p-3 space-y-2">
                      <div className="flex items-center justify-between border-b border-indigo-500/20 pb-1.5">
                        <span className="font-bold text-foreground flex items-center gap-1.5">
                          <AirplaneTilt className="size-3.5 text-indigo-500" />
                          <span>
                            Dokumentasi Drone Parasailing
                            {droneParasailingDetails.length > 1 ? ` (${droneParasailingDetails.length} Jenis Paket)` : ""}
                          </span>
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          Total Sesi:{" "}
                          {droneParasailingDetails.length > 0
                            ? droneParasailingDetails.reduce((s, d) => s + (d.quantity || 1), 0)
                            : booking.drone_parasailing_quantity || 1}{" "}
                          Sesi
                        </span>
                      </div>

                      <div className="space-y-1.5">
                        {droneParasailingDetails.length > 0 ? (
                          droneParasailingDetails.map((d, idx) => {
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
                                    <span>{d.rate_name_snapshot || d.drone_rate?.rate_name || "Dokumentasi Drone Parasailing"}</span>
                                    <Badge variant="outline" className="text-[10px] font-mono border-indigo-500/40 text-indigo-600 bg-indigo-500/10">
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
                          })
                        ) : (
                          // Fallback single legacy
                          <div className="rounded-lg border border-border/80 bg-background p-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                            <div className="space-y-1 flex-1 min-w-0">
                              <div className="font-semibold text-foreground flex items-center gap-1.5">
                                <span className="text-indigo-600 dark:text-indigo-400 font-bold">#1</span>
                                <span>{booking.drone_parasailing_rate?.rate_name || "Dokumentasi Drone Parasailing"}</span>
                                <Badge variant="outline" className="text-[10px] font-mono border-indigo-500/40 text-indigo-600 bg-indigo-500/10">
                                  {booking.drone_parasailing_quantity || 1} Sesi
                                </Badge>
                              </div>
                              {!hidePricing ? (
                                <p className="text-[11px] text-muted-foreground">
                                  {formatRupiah(booking.drone_parasailing_price || 0)}/sesi
                                </p>
                              ) : null}
                            </div>
                            {!hidePricing ? (
                              <div className="text-left sm:text-right border-t sm:border-t-0 border-border/60 pt-1.5 sm:pt-0 shrink-0">
                                <span className="font-mono font-bold text-foreground text-sm">
                                  {formatRupiah(booking.drone_parasailing_price || 0)}
                                </span>
                              </div>
                            ) : null}
                          </div>
                        )}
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

        <DialogFooter className="gap-2 pt-2 flex flex-col sm:flex-row justify-end">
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
