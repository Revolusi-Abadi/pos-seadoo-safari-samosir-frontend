"use client"

import {
  ArrowClockwise,
  CheckCircle,
  Clock,
  NavigationArrow,
  Plus,
  Waves,
  WarningCircle,
  Wrench,
} from "@phosphor-icons/react"
import { type FormEvent, useEffect, useMemo, useState } from "react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
  panelCardClass,
  sectionCardClass,
  sectionHeroClass,
} from "@/lib/ui-style"
import { cn } from "@/lib/utils"

export default function OperasionalPage() {
  const [jetskis, setJetskis] = useState<Jetski[]>([])
  const [operations, setOperations] = useState<RentalOperation[]>([])
  const [activeBookings, setActiveBookings] = useState<Booking[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string>("")

  // Modal States
  const [checkInModalOpen, setCheckInModalOpen] = useState(false)
  const [checkOutModalOpen, setCheckOutModalOpen] = useState(false)
  const [extendModalOpen, setExtendModalOpen] = useState(false)
  const [activeJetski, setActiveJetski] = useState<Jetski | null>(null)
  const [activeOp, setActiveOp] = useState<RentalOperation | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Check-In Form States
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

  // Open Check-In Modal
  function handleOpenCheckIn(jetski: Jetski) {
    setActiveJetski(jetski)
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
      setCheckInBookingId("")
    }

    setCheckInModalOpen(true)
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
    if (!activeJetski) return

    setIsSubmitting(true)
    try {
      await startRental({
        jetski_id: activeJetski.jetski_id,
        booking_id: checkInBookingId ? Number(checkInBookingId) : undefined,
        start_time: new Date().toISOString(),
        fuel_level_start: Number(checkInFuelStart) || 100,
        kilometer_start: Number(checkInKmStart) || 0,
        hour_meter_start: Number(checkInHourStart) || activeJetski.hour_meter || 0,
      })

      toast.success(`Check-In berhasil! Unit ${activeJetski.jetski_code} kini berstatus IN USE.`)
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

      toast.success(`Check-Out berhasil! Sesi sewa selesai dan metrik operasional terhitung.`)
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

  // Summary counts
  const summary = useMemo(() => {
    const total = jetskis.length
    const inUse = jetskis.filter((j) => j.status === "IN_USE").length
    const available = jetskis.filter((j) => j.status === "AVAILABLE").length
    const reserved = jetskis.filter((j) => j.status === "RESERVED").length
    const maintenance = jetskis.filter((j) => j.status === "MAINTENANCE" || j.status === "OUT_OF_SERVICE").length
    return { total, inUse, available, reserved, maintenance }
  }, [jetskis])

  return (
    <div className="space-y-5">
      {/* Hero Header */}
      <div className={sectionHeroClass}>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">
              CONTROL ROOM & LAPANGAN
            </p>
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Operasional Harian</h1>
            <p className="text-muted-foreground">
              Pantau status armada, proses pelepasan unit (Check-In), penyelesaian sewa (Check-Out), dan tracking jam mesin.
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

      {/* Fleet Status Cards */}
      <Card className={cn(sectionCardClass, "overflow-hidden border-blue-500/45")}>
        <CardHeader className="flex flex-row items-center justify-between border-b border-border">
          <div>
            <CardTitle>Status Seluruh Armada Jetski</CardTitle>
            <p className="text-sm text-muted-foreground">
              {summary.total} unit terdaftar · {summary.inUse} sedang berlayar · {summary.available} siap disewa · {summary.reserved} dipesan
            </p>
          </div>
          <Badge className="bg-muted text-foreground">
            {lastUpdated ? `Diperbarui ${lastUpdated}` : "Sinkronisasi Live"}
          </Badge>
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
                          onClick={() => handleOpenCheckIn(unit)}
                          className={cn(
                            "col-span-2 text-white gap-1.5 font-semibold",
                            isReserved
                              ? "bg-amber-600 hover:bg-amber-700"
                              : "bg-emerald-600 hover:bg-emerald-700"
                          )}
                        >
                          <NavigationArrow className="size-3.5" /> {isReserved ? "Check-In (Start Booking)" : "Check-In (Start)"}
                        </Button>
                      ) : isInUse ? (
                        <>
                          <Button
                            size="sm"
                            onClick={() => handleOpenCheckOut(unit)}
                            className="bg-primary text-primary-foreground hover:bg-primary/90"
                          >
                            Check-Out
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleOpenExtend(unit)}
                            className="border-orange-200 bg-orange-50 text-orange-700 hover:bg-orange-100 dark:border-orange-700 dark:bg-orange-950/50 dark:text-orange-300"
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
            <DialogTitle>Mulai Rental (Check-In): {activeJetski?.jetski_code}</DialogTitle>
            <DialogDescription>
              Catat parameter awal pelepasan unit {activeJetski?.jetski_name} ke perairan Danau Toba.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitCheckIn} className="space-y-4">
            <FieldGroup className="space-y-3">
              <Field>
                <FieldLabel htmlFor="booking_select">Relasi Booking (Opsional)</FieldLabel>
                <Select value={checkInBookingId} onValueChange={(val) => setCheckInBookingId(val ?? "")}>
                  <SelectTrigger id="booking_select">
                    <SelectValue placeholder="Pilih Booking / Walk-in" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="WALK_IN">Walk-in Direct (Tanpa Booking)</SelectItem>
                    {activeBookings.map((b) => (
                      <SelectItem key={b.booking_id} value={String(b.booking_id)}>
                        {b.booking_number} — {b.customer?.customer_name || "Pelanggan"} ({b.duration_minutes} Menit)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field>
                  <FieldLabel htmlFor="fuel_start">BBM Awal (%)</FieldLabel>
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
                  <FieldLabel htmlFor="hour_start">Hour Meter Awal</FieldLabel>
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
              <Button type="submit" disabled={isSubmitting} className="bg-orange-500 text-white hover:bg-orange-600">
                {isSubmitting ? <Spinner className="size-4 mr-1.5" /> : <NavigationArrow className="size-4 mr-1.5" />}
                Mulai Sesi (Check-In)
              </Button>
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
