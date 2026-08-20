"use client"

import {
  ArrowClockwise,
  CalendarCheck,
  CheckCircle,
  Plus,
  Waves,
  WarningCircle,
} from "@phosphor-icons/react"
import { Fragment, type FormEvent, useEffect, useMemo, useState } from "react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DatePicker } from "@/components/ui/date-picker"
import { Input } from "@/components/ui/input"
import { PermissionGate } from "@/components/permission-gate"
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area"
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
  createBooking,
  getCustomers,
  getJetskis,
  getScheduler,
  type Customer,
  type Jetski,
  type SchedulerResponse,
} from "@/lib/api-client"
import {
  getStatusBadgeClass,
  sectionCardClass,
  sectionHeroClass,
} from "@/lib/ui-style"
import { cn, formatRupiah } from "@/lib/utils"

const scheduleHours = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17]

const durationOptions = [
  { value: 15, label: "15 Menit (Quick Experience)", price: 450000 },
  { value: 30, label: "30 Menit (Standard Ride)", price: 750000 },
  { value: 60, label: "1 Jam (Safari Tour Samosir)", price: 1300000 },
  { value: 120, label: "2 Jam (Full Island Cruise)", price: 2400000 },
]

export default function ReservasiPage() {
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    return new Date().toISOString().split("T")[0]
  })
  const [schedulerData, setSchedulerData] = useState<SchedulerResponse | null>(null)
  const [jetskis, setJetskis] = useState<Jetski[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string>("")

  // Form State
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("")
  const [selectedJetskiId, setSelectedJetskiId] = useState<string>("")
  const [startTime, setStartTime] = useState<string>("09:00")
  const [durationMinutes, setDurationMinutes] = useState<number>(30)
  const [downPayment, setDownPayment] = useState<string>("0")
  const [notes, setNotes] = useState<string>("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  function loadScheduler(date: string, isManual = false) {
    setIsLoading(true)
    setError(null)

    getScheduler(date)
      .then((data) => {
        setSchedulerData(data)
        setLastUpdated(
          new Date().toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        )
        if (isManual) {
          toast.success("Jadwal reservasi berhasil diperbarui.")
        }
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat jadwal scheduler."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  useEffect(() => {
    getJetskis()
      .then((data) => {
        setJetskis(data)
        if (data.length > 0) {
          const available = data.find((j) => j.status === "AVAILABLE") ?? data[0]
          setSelectedJetskiId(String(available.jetski_id))
        }
      })
      .catch(() => {})

    getCustomers()
      .then((data) => {
        setCustomers(data)
        if (data.length > 0) {
          setSelectedCustomerId(String(data[0].customer_id))
        }
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    loadScheduler(selectedDate)
  }, [selectedDate])

  const selectedDurationObj = useMemo(() => {
    return durationOptions.find((d) => d.value === durationMinutes) ?? durationOptions[1]
  }, [durationMinutes])

  const priceEstimate = selectedDurationObj.price

  // Calculate start and end ISO strings
  const calculatedTimes = useMemo(() => {
    try {
      const [hours, minutes] = startTime.split(":").map(Number)
      const start = new Date(`${selectedDate}T${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:00`)
      const end = new Date(start.getTime() + durationMinutes * 60 * 1000)
      return {
        startIso: start.toISOString(),
        endIso: end.toISOString(),
        endTimeStr: `${String(end.getHours()).padStart(2, "0")}:${String(end.getMinutes()).padStart(2, "0")}`,
      }
    } catch {
      return { startIso: "", endIso: "", endTimeStr: "-" }
    }
  }, [selectedDate, startTime, durationMinutes])

  async function handleCreateBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!selectedCustomerId) {
      toast.error("Pilih customer terlebih dahulu.")
      return
    }
    if (!selectedJetskiId) {
      toast.error("Pilih unit jetski terlebih dahulu.")
      return
    }

    setIsSubmitting(true)
    try {
      await createBooking({
        customer_id: Number(selectedCustomerId),
        booking_date: selectedDate,
        start_time: calculatedTimes.startIso,
        end_time: calculatedTimes.endIso,
        duration_minutes: durationMinutes,
        status: "CONFIRMED",
        notes: notes || undefined,
        details: [
          {
            jetski_id: Number(selectedJetskiId),
            unit_price: priceEstimate,
            price: priceEstimate,
            duration_minutes: durationMinutes,
          },
        ],
      })

      toast.success("Reservasi baru berhasil dibuat dan slot terkunci!")
      setNotes("")
      loadScheduler(selectedDate)
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal menyimpan reservasi."
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Generate weekday strip around selectedDate
  const weekDays = useMemo(() => {
    const curr = new Date(selectedDate)
    const dayNames = ["MIN", "SEN", "SEL", "RAB", "KAM", "JUM", "SAB"]
    const list = []
    for (let i = -3; i <= 3; i++) {
      const d = new Date(curr)
      d.setDate(curr.getDate() + i)
      const dateStr = d.toISOString().split("T")[0]
      list.push({
        dateStr,
        dayName: dayNames[d.getDay()],
        dateNumber: d.getDate(),
        isActive: dateStr === selectedDate,
      })
    }
    return list
  }, [selectedDate])

  return (
    <div className="space-y-5">
      {/* Hero Header */}
      <div className={sectionHeroClass}>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">TRANSAKSI POS</p>
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Reservasi & Jadwal Jetski</h1>
            <p className="text-muted-foreground">Kelola jadwal sewa armada dan pemesanan slot waktu pelanggan.</p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadScheduler(selectedDate, true)}
              disabled={isLoading}
              className="gap-1.5"
            >
              <ArrowClockwise className={cn("size-4", isLoading && "animate-spin")} />
              Segarkan Jadwal
            </Button>
          </div>
        </div>
      </div>

      {error ? (
        <Alert variant="destructive">
          <WarningCircle className="size-5" weight="fill" />
          <AlertTitle>Gagal Memuat Scheduler</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[1.1fr_1.9fr]">
        {/* Form Create Booking */}
        <PermissionGate permission="BOOKING_MANAGE">
          <Card className={cn(sectionCardClass, "border-orange-500/60")}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarCheck className="size-5 text-orange-500" />
                <span>Buat Reservasi Baru</span>
              </CardTitle>
              <p className="text-sm text-muted-foreground">Input pemesanan sewa jetski untuk mengunci slot armada.</p>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleCreateBooking} className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground">Pilih Customer *</label>
                  <Select value={selectedCustomerId} onValueChange={(val) => setSelectedCustomerId(val ?? "")}>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Pilih Pelanggan" />
                    </SelectTrigger>
                    <SelectContent>
                      {customers.map((c) => (
                        <SelectItem key={c.customer_id} value={String(c.customer_id)}>
                          {c.customer_name} ({c.customer_code} - {c.phone_number ?? "No HP -"})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground">Tanggal Sewa *</label>
                    <div className="mt-1">
                      <DatePicker
                        value={selectedDate ? new Date(selectedDate + "T00:00:00") : undefined}
                        onChange={(d) => {
                          if (d) {
                            const year = d.getFullYear()
                            const month = String(d.getMonth() + 1).padStart(2, "0")
                            const day = String(d.getDate()).padStart(2, "0")
                            setSelectedDate(`${year}-${month}-${day}`)
                          }
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground">Jam Mulai *</label>
                    <Input
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className="mt-1"
                      required
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground">Paket / Durasi *</label>
                    <Select
                      value={String(durationMinutes)}
                      onValueChange={(val) => setDurationMinutes(Number(val))}
                    >
                      <SelectTrigger className="mt-1">
                        <SelectValue placeholder="Pilih Durasi" />
                      </SelectTrigger>
                      <SelectContent>
                        {durationOptions.map((opt) => (
                          <SelectItem key={opt.value} value={String(opt.value)}>
                            {opt.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <label className="text-xs font-semibold text-muted-foreground">Estimasi Selesai</label>
                    <div className="mt-1 flex h-9 items-center rounded-md border border-input bg-muted px-3 text-sm font-semibold text-foreground">
                      {calculatedTimes.endTimeStr} WIB
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-muted-foreground">Pilih Unit Jetski *</label>
                  <Select value={selectedJetskiId} onValueChange={(val) => setSelectedJetskiId(val ?? "")}>
                    <SelectTrigger className="mt-1">
                      <SelectValue placeholder="Pilih Armada Jetski" />
                    </SelectTrigger>
                    <SelectContent>
                      {jetskis.map((j) => (
                        <SelectItem key={j.jetski_id} value={String(j.jetski_id)}>
                          {j.jetski_code} — {j.jetski_name} ({j.status})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="rounded-xl border border-orange-500/20 bg-orange-500/5 p-3.5 space-y-1">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Estimasi Biaya Sewa:</span>
                    <span className="font-bold text-foreground">{formatRupiah(priceEstimate)}</span>
                  </div>
                  <div className="flex justify-between text-xs text-emerald-600 dark:text-emerald-400">
                    <span>• Status Booking Langsung:</span>
                    <span className="font-semibold">CONFIRMED</span>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-muted-foreground">Catatan / Keterangan</label>
                  <Input
                    placeholder="Contoh: Permintaan pelampung ukuran XL"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="mt-1"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full bg-orange-500 text-white hover:bg-orange-600 gap-2"
                >
                  {isSubmitting ? (
                    <>
                      <Spinner className="size-4" /> Menyimpan Booking...
                    </>
                  ) : (
                    <>
                      <Plus className="size-4" weight="bold" /> Simpan & Kunci Jadwal
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </PermissionGate>

        {/* Timetable Scheduler Grid */}
        <Card className={cn(sectionCardClass, "border-blue-500/50")}>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <CardTitle>Jadwal Timetable Armada</CardTitle>
              <p className="text-sm text-muted-foreground">
                Monitoring slot sewa armada jetski harian
              </p>
            </div>
            <div className="flex items-center gap-2">
              <DatePicker
                value={selectedDate ? new Date(selectedDate + "T00:00:00") : undefined}
                onChange={(d) => {
                  if (d) {
                    const year = d.getFullYear()
                    const month = String(d.getMonth() + 1).padStart(2, "0")
                    const day = String(d.getDate()).padStart(2, "0")
                    setSelectedDate(`${year}-${month}-${day}`)
                  }
                }}
                className="w-48"
              />
              <Badge className="bg-muted text-foreground shrink-0 hidden md:inline-flex">
                {lastUpdated ? `Diperbarui ${lastUpdated}` : "Live"}
              </Badge>
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* Weekday Switcher Strip */}
            <div className="grid grid-cols-7 gap-1.5">
              {weekDays.map((day) => (
                <button
                  type="button"
                  key={day.dateStr}
                  onClick={() => setSelectedDate(day.dateStr)}
                  className={cn(
                    "rounded-xl border p-2 text-center transition-all",
                    day.isActive
                      ? "border-orange-500 bg-orange-50 text-orange-700 font-bold dark:border-orange-700 dark:bg-orange-950/40 dark:text-orange-300 ring-2 ring-orange-500/20"
                      : "border-border bg-card hover:bg-muted/40 text-foreground"
                  )}
                >
                  <p className="text-[10px] font-semibold text-muted-foreground">{day.dayName}</p>
                  <p className="text-base font-bold">{day.dateNumber}</p>
                </button>
              ))}
            </div>

            {/* Time Table Grid */}
            <ScrollArea className="w-full rounded-xl border border-border pb-2">
              <div className="grid min-w-220 grid-cols-[160px_repeat(10,minmax(75px,1fr))]">
                <div className="border-r border-b border-border bg-muted/60 p-2.5 text-xs font-bold text-muted-foreground">
                  ARMADA JETSKI
                </div>
                {scheduleHours.map((hour) => (
                  <div
                    key={hour}
                    className="border-r border-b border-border bg-muted/60 p-2 text-center text-xs font-bold text-muted-foreground"
                  >
                    {String(hour).padStart(2, "0")}:00
                  </div>
                ))}

                {isLoading && !schedulerData ? (
                  <div className="col-span-11 p-8 text-center text-sm text-muted-foreground">
                    Memuat jadwal armada...
                  </div>
                ) : (schedulerData?.jetski_rows ?? []).length === 0 ? (
                  <div className="col-span-11 p-8 text-center text-sm text-muted-foreground">
                    Belum ada unit jetski yang terdaftar di database.
                  </div>
                ) : (
                  (schedulerData?.jetski_rows ?? []).map((row) => (
                    <Fragment key={row.jetski_id}>
                      <div className="border-r border-t border-border p-2.5 bg-card">
                        <div className="flex items-center gap-1.5">
                          <Waves className="size-4 text-orange-500 shrink-0" />
                          <p className="font-semibold text-xs text-foreground truncate">{row.jetski_code}</p>
                        </div>
                        <p className="text-[10px] text-muted-foreground truncate">{row.jetski_name}</p>
                        <span className={cn(
                          "mt-1 inline-block text-[9px] font-semibold px-1.5 py-0.5 rounded",
                          getStatusBadgeClass(row.status)
                        )}>
                          {row.status}
                        </span>
                      </div>

                      {scheduleHours.map((hour) => {
                        const startingSlots = row.slots.filter((s) => {
                          try {
                            const sDate = new Date(s.start_time)
                            return sDate.getHours() === hour
                          } catch {
                            return false
                          }
                        })

                        return (
                          <div
                            key={`${row.jetski_id}-${hour}`}
                            className="flex min-h-16 items-center border-t border-r border-border p-1 relative"
                          >
                            {startingSlots.map((slot) => {
                              const sDate = new Date(slot.start_time)
                              const eDate = new Date(slot.end_time)
                              const startMinute = sDate.getMinutes()
                              const durationMinutes = slot.duration_minutes || Math.max(15, Math.round((eDate.getTime() - sDate.getTime()) / 60000))
                              const leftPercent = (startMinute / 60) * 100
                              const widthPercent = (durationMinutes / 60) * 100

                              return (
                                <div
                                  key={slot.booking_id || slot.start_time}
                                  style={{
                                    left: `calc(${leftPercent}% + 4px)`,
                                    width: `calc(${widthPercent}% - 8px)`,
                                  }}
                                  className={cn(
                                    "absolute top-2 bottom-2 z-20 rounded-lg p-2 text-xs font-semibold shadow-md flex flex-col justify-center overflow-hidden transition-all pointer-events-auto",
                                    slot.status === "COMPLETED"
                                      ? "bg-emerald-500 text-white"
                                      : slot.status === "CHECKED_IN"
                                      ? "bg-blue-600 text-white"
                                      : "bg-orange-500 text-white"
                                  )}
                                >
                                  <p className="truncate text-xs font-bold leading-tight">
                                    {slot.customer_name || "Pelanggan"}
                                  </p>
                                  <p className="text-[10px] opacity-95 font-mono mt-0.5 font-medium truncate">
                                    {new Date(slot.start_time).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} -{" "}
                                    {new Date(slot.end_time).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} · {slot.duration_minutes} Menit
                                  </p>
                                </div>
                              )
                            })}
                          </div>
                        )
                      })}
                    </Fragment>
                  ))
                )}
              </div>
              <ScrollBar orientation="horizontal" />
            </ScrollArea>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
