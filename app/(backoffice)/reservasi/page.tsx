import { Fragment } from "react"

import { CalendarBlank, Clock, Users } from "@phosphor-icons/react/dist/ssr"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { getReservationResponse, formatRupiah } from "@/lib/mock-api"
import { cn } from "@/lib/utils"

const scheduleHours = [8, 9, 10, 11, 12, 13, 14, 15]

export default function ReservasiPage() {
  const response = getReservationResponse()
  const { data } = response

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border bg-white p-6">
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500">OPERASIONAL</p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-slate-900">{data.header}</h1>
        <p className="text-slate-500">{data.subtitle}</p>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.15fr_1.85fr]">
        <Card className="rounded-3xl">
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
            <p className="text-sm text-emerald-600">• Unit tersedia untuk jadwal ini</p>
            <Button className="w-full bg-orange-500 text-white hover:bg-orange-600">
              Simpan Reservasi
            </Button>
          </CardContent>
        </Card>

        <Card className="rounded-3xl">
          <CardHeader className="flex flex-row items-start justify-between gap-4">
            <div>
              <CardTitle>Jadwal Hari Ini</CardTitle>
              <p className="text-sm text-muted-foreground">Rabu, 16 Oktober 2024 · 8 unit terdaftar</p>
            </div>
            <Badge className="bg-emerald-500/10 text-emerald-700">
              {data.activeSystem.active ? "Sistem aktif" : "Sistem nonaktif"} · diperbarui {data.activeSystem.updatedAt}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-7 gap-2">
              {data.weekDays.map((day) => (
                <div
                  key={`${day.dayName}-${day.date}`}
                  className={cn(
                    "rounded-xl border px-3 py-2 text-center",
                    day.active
                      ? "border-orange-400 bg-orange-50 text-orange-700"
                      : "border-slate-200 bg-white"
                  )}
                >
                  <p className="text-xs font-semibold text-slate-500">{day.dayName}</p>
                  <p className="text-lg font-semibold">{day.date}</p>
                </div>
              ))}
            </div>

            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <div className="grid min-w-[880px] grid-cols-[160px_repeat(8,minmax(80px,1fr))]">
                <div className="border-b border-r p-2 text-xs font-semibold text-slate-500">UNIT JETSKI</div>
                {scheduleHours.map((hour) => (
                  <div key={hour} className="border-b border-r p-2 text-center text-xs font-semibold text-slate-500">
                    {String(hour).padStart(2, "0")}:00
                  </div>
                ))}

                {data.units.map((unit) => (
                  <Fragment key={unit.id}>
                    <div key={`${unit.id}-meta`} className="border-r p-2">
                      <p className="text-sm font-semibold text-slate-800">{unit.id}</p>
                      <p className="text-xs text-slate-500">{unit.model}</p>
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
                          className="flex min-h-16 items-center border-r border-t px-1 py-1"
                        >
                          {booking && hour === booking.startHour ? (
                            <div
                              className={cn(
                                "w-full rounded-lg p-2 text-xs font-semibold",
                                booking.level === "strong" && "bg-orange-500 text-white",
                                booking.level === "soft" && "bg-orange-200 text-orange-900",
                                booking.level === "muted" && "bg-slate-300 text-slate-700"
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

      <Card className="rounded-2xl border-dashed">
        <CardContent className="flex flex-wrap items-center gap-4 pt-6 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1"><CalendarBlank className="size-3.5" /> status: {response.status}</span>
          <span className="inline-flex items-center gap-1"><Clock className="size-3.5" /> code: {response.code}</span>
          <span className="inline-flex items-center gap-1"><Users className="size-3.5" /> dp default: {formatRupiah(data.formDefaults.downPayment)}</span>
          <span>timestamp: {response.timestamp}</span>
        </CardContent>
      </Card>
    </div>
  )
}
