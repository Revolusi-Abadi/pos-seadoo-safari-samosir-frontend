import {
  ArrowRight,
  CalendarCheck,
  ChartLineUp,
  CurrencyCircleDollar,
  NavigationArrow,
  Wrench,
} from "@phosphor-icons/react/dist/ssr"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { getDashboardResponse, formatRupiah } from "@/lib/mock-api"
import { cn } from "@/lib/utils"

function statusStyle(status: "Tersedia" | "Digunakan" | "Maintenance") {
  if (status === "Tersedia") {
    return "bg-emerald-500/10 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300"
  }

  if (status === "Digunakan") {
    return "bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300"
  }

  return "bg-rose-500/12 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300"
}

function progressStyle(status: "Tersedia" | "Digunakan" | "Maintenance") {
  if (status === "Tersedia") {
    return "bg-emerald-500"
  }

  if (status === "Digunakan") {
    return "bg-amber-500"
  }

  return "bg-rose-500"
}

export default function DashboardPage() {
  const response = getDashboardResponse()
  const { data } = response

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border border-white/60 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500">
          {data.dateLabel}
        </p>
        <h1 className="mt-2 font-heading text-4xl leading-tight font-semibold text-slate-900 dark:text-slate-100">
          {data.greeting}
        </h1>
        <p className="mt-1 text-slate-500 dark:text-slate-400">{data.subtitle}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card className="border-orange-100 dark:border-orange-900/40">
          <CardHeader>
            <CardTitle>Total Unit Aktif</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-4xl font-semibold text-slate-900 dark:text-slate-100">{data.totals.totalUnitAktif}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">{data.totals.unitSiap} siap beroperasi</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Reservasi Hari Ini</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-4xl font-semibold text-slate-900 dark:text-slate-100">{data.totals.reservasiHariIni}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">{data.totals.menungguCheckin} menunggu check-in</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pendapatan Hari Ini</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold text-slate-900 dark:text-slate-100">
              {formatRupiah(data.totals.pendapatanHariIni)}
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400">dari {data.totals.jumlahTransaksi} transaksi</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Unit Sedang Dipakai</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-4xl font-semibold text-slate-900 dark:text-slate-100">{data.totals.unitDipakai}</p>
            <p className="text-sm text-slate-500 dark:text-slate-400">
              {data.totals.persentaseDipakai}% dari total armada
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <Card className="rounded-3xl">
          <CardHeader className="pb-1">
            <CardTitle>Ketersediaan Unit</CardTitle>
            <p className="text-sm text-muted-foreground">Status armada secara langsung</p>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {data.unitAvailability.map((item) => (
              <div key={item.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-950/60">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900 dark:text-slate-100">{item.id}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">{item.name}</p>
                  </div>
                  <Badge className={cn("border-none", statusStyle(item.status))}>
                    {item.status}
                  </Badge>
                </div>
                <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">{item.model}</p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                  <div
                    className={cn("h-full rounded-full", progressStyle(item.status))}
                    style={{ width: `${item.utilization}%` }}
                  />
                </div>
                <p className="mt-1 text-right text-xs font-medium text-slate-600 dark:text-slate-300">
                  {item.utilization}%
                </p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="rounded-3xl bg-slate-900 text-slate-100">
          <CardHeader>
            <CardTitle className="text-slate-50">Aksi Cepat</CardTitle>
            <p className="text-sm text-slate-400">Selesaikan tugas operasional</p>
          </CardHeader>
          <CardContent className="grid gap-2">
            <Button className="justify-between bg-orange-500 text-white hover:bg-orange-600">
              Buat Reservasi <CalendarCheck className="size-4" />
            </Button>
            <Button variant="outline" className="justify-between border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700">
              Check-In <ArrowRight className="size-4" />
            </Button>
            <Button variant="outline" className="justify-between border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700">
              Check-Out <NavigationArrow className="size-4" />
            </Button>
            <Button variant="outline" className="justify-between border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700">
              Terima Pembayaran <CurrencyCircleDollar className="size-4" />
            </Button>
            <Button variant="outline" className="justify-between border-slate-700 bg-slate-800 text-slate-100 hover:bg-slate-700">
              Jadwal Servis <Wrench className="size-4" />
            </Button>
            <div className="mt-3 rounded-lg bg-white/5 px-3 py-2 text-xs text-slate-300">
              <span className="mr-1 inline-block size-2 rounded-full bg-emerald-400" />
              Sistem online · Sinkronisasi 12 detik lalu
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-2xl border-dashed dark:border-slate-800">
        <CardContent className="flex flex-wrap items-center justify-between gap-2 pt-6 text-xs text-slate-500 dark:text-slate-400">
          <span>response.status: {response.status}</span>
          <span>response.code: {response.code}</span>
          <span>response.message: {response.message}</span>
          <span>response.timestamp: {response.timestamp}</span>
          <span className="inline-flex items-center gap-1">
            <ChartLineUp className="size-3.5" /> data source: mock REST API
          </span>
        </CardContent>
      </Card>
    </div>
  )
}
