import { Fragment } from "react"
import { Info } from "@phosphor-icons/react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { PermissionGate } from "@/components/permission-gate"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { getReservationResponse } from "@/lib/mock-api"
import {
  getStatusBadgeClass,
  sectionCardClass,
  sectionHeroClass,
} from "@/lib/ui-style"
import { cn } from "@/lib/utils"

const scheduleHours = [8, 9, 10, 11, 12, 13, 14, 15]

export default function ReservasiPage() {
  const response = getReservationResponse()
  const { data } = response

  return (
    <div className="space-y-5">
      <Alert variant="info" className="border-sky-500/30 bg-sky-500/10 text-sky-950 dark:text-sky-200">
        <Info className="size-5 text-sky-600 dark:text-sky-400" />
        <div>
          <AlertTitle className="font-semibold text-sky-900 dark:text-sky-100">
            Status Integrasi API: Mock Data Mode
          </AlertTitle>
          <AlertDescription className="text-sky-800 dark:text-sky-300">
            REST API untuk Booking & Time Table Jadwal Jetski (<code className="font-mono text-xs">/api/backoffice/bookings</code>) belum dibuat di server backend. Halaman ini menggunakan skema transaksi TSD v0.1 (Section 4.1 & 4.2).
          </AlertDescription>
        </div>
      </Alert>

      <div className={sectionHeroClass}>
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500">TRANSAKSI</p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Reservasi & Jadwal Jetski</h1>
        <p className="text-muted-foreground">Kelola jadwal sewa armada dan pemesanan slot waktu pelanggan.</p>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.15fr_1.85fr]">
        <PermissionGate permission="BOOKING_MANAGE">
          <Card className={cn(sectionCardClass, "border-orange-500/60")}>
            <CardHeader>
              <CardTitle>Buat Reservasi Baru</CardTitle>
              <p className="text-sm text-muted-foreground">Isi detail pelanggan dan perjalanan</p>
            </CardHeader>
            <CardContent className="space-y-3">
              <Input placeholder="Nama Pelanggan" />
              <div className="grid gap-3 sm:grid-cols-2">
                <Input defaultValue={data.formDefaults.phone} />
                <Input defaultValue="2" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input defaultValue={data.formDefaults.date} />
                <Input defaultValue="08:00" />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input defaultValue={data.formDefaults.duration} />
                <Input defaultValue={data.formDefaults.packageName} />
              </div>
              <Input defaultValue="SD-01 — Seadoo GTX 130 (Tersedia)" />
              <Input defaultValue={String(data.formDefaults.downPayment)} />
              <p className="text-sm text-emerald-600 dark:text-emerald-400">• Unit tersedia untuk jadwal ini</p>
              <Button className="w-full bg-orange-500 text-white hover:bg-orange-600">
                Simpan Reservasi
              </Button>
            </CardContent>
          </Card>
        </PermissionGate>

        <Card className={cn(sectionCardClass, "border-blue-500/50")}>
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle>Jadwal Hari Ini</CardTitle>
              <p className="text-sm text-muted-foreground">Rabu, 16 Oktober 2024 · 8 unit terdaftar</p>
            </div>
            <Badge
              className={cn(
                "border-none",
                getStatusBadgeClass(
                  data.activeSystem.active ? "Sistem aktif" : "Sistem nonaktif"
                )
              )}
            >
              {data.activeSystem.active ? "Sistem aktif" : "Sistem nonaktif"} · diperbarui {data.activeSystem.updatedAt}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-7 gap-2">
              {data.weekDays.map((day) => (
                <div
                  key={`${day.dayName}-${day.date}`}
                  className={cn(
                    "rounded-lg border px-3 py-2 text-center",
                    day.active
                      ? "border-orange-400 bg-orange-50 text-orange-700 dark:border-orange-700 dark:bg-orange-950/40 dark:text-orange-300"
                      : "border-border bg-secondary"
                  )}
                >
                  <p className="text-xs font-semibold text-muted-foreground">{day.dayName}</p>
                  <p className="text-lg font-semibold">{day.date}</p>
                </div>
              ))}
            </div>

            <div className="overflow-x-auto rounded-lg border border-border">
              <div className="grid min-w-220 grid-cols-[160px_repeat(8,minmax(80px,1fr))]">
                <div className="border-r border-b border-border p-2 text-xs font-semibold text-muted-foreground">UNIT JETSKI</div>
                {scheduleHours.map((hour) => (
                  <div key={hour} className="border-r border-b border-border p-2 text-center text-xs font-semibold text-muted-foreground">
                    {String(hour).padStart(2, "0")}:00
                  </div>
                ))}

                {data.units.map((unit) => (
                  <Fragment key={unit.id}>
                    <div key={`${unit.id}-meta`} className="border-r border-border p-2">
                      <p className="text-sm font-semibold text-foreground">{unit.id}</p>
                      <p className="text-xs text-muted-foreground">{unit.model}</p>
                    </div>
                    {scheduleHours.map((hour) => {
                      const booking = data.schedule.find(
                        (item) =>
                          item.unitId === unit.id &&
                          hour >= item.startHour &&
                          hour < item.startHour + item.durationHours
                      )

                      return (
                        <div
                          key={`${unit.id}-${hour}`}
                          className="flex min-h-16 items-center border-t border-r border-border px-1 py-1"
                        >
                          {booking && hour === booking.startHour ? (
                            <div
                              className={cn(
                                "w-full rounded-lg p-2 text-xs font-semibold",
                                booking.level === "strong" && "bg-orange-500 text-white",
                                booking.level === "soft" && "bg-orange-200 text-orange-900",
                                booking.level === "muted" && "bg-secondary text-secondary-foreground"
                              )}
                              style={{
                                width: `calc(${booking.durationHours * 100}% + ${(booking.durationHours - 1) * 1}px)`,
                              }}
                            >
                              <p>{booking.customer}</p>
                              <p className="text-[10px] opacity-80">{booking.durationHours} jam</p>
                            </div>
                          ) : null}
                        </div>
                      )
                    })}
                  </Fragment>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
