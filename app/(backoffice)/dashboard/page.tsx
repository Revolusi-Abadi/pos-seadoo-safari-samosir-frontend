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
import { PermissionGate } from "@/components/permission-gate"
import { getDashboardResponse, formatRupiah } from "@/lib/mock-api"
import {
  getStatusBadgeClass,
  metricCardClass,
  panelCardClass,
  sectionCardClass,
  sectionHeroClass,
} from "@/lib/ui-style"
import { cn } from "@/lib/utils"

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
      <div className={sectionHeroClass}>
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500">
          {data.dateLabel}
        </p>
        <h1 className="mt-2 font-heading text-4xl leading-tight font-semibold text-foreground">
          {data.greeting}
        </h1>
        <p className="mt-1 text-muted-foreground">{data.subtitle}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card className={cn(metricCardClass, "border-y-0 border-r-0 border-l-4 border-l-orange-500/70")}>
          <CardHeader>
            <CardTitle>Total Unit Aktif</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-4xl font-semibold text-foreground">{data.totals.totalUnitAktif}</p>
            <p className="text-sm text-muted-foreground">{data.totals.unitSiap} siap beroperasi</p>
          </CardContent>
        </Card>
        <Card className={cn(metricCardClass, "border-y-0 border-r-0 border-l-4 border-l-blue-500/70") }>
          <CardHeader>
            <CardTitle>Reservasi Hari Ini</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-4xl font-semibold text-foreground">{data.totals.reservasiHariIni}</p>
            <p className="text-sm text-muted-foreground">{data.totals.menungguCheckin} menunggu check-in</p>
          </CardContent>
        </Card>

        <Card className={cn(metricCardClass, "border-y-0 border-r-0 border-l-4 border-l-green-500/70") }>
          <CardHeader>
            <CardTitle>Pendapatan Hari Ini</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-semibold text-foreground">
              {formatRupiah(data.totals.pendapatanHariIni)}
            </p>
            <p className="text-sm text-muted-foreground">dari {data.totals.jumlahTransaksi} transaksi</p>
          </CardContent>
        </Card>

        <Card className={cn(metricCardClass, "border-y-0 border-r-0 border-l-4 border-l-rose-500/70") }>
          <CardHeader>
            <CardTitle>Unit Sedang Dipakai</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-4xl font-semibold text-foreground">{data.totals.unitDipakai}</p>
            <p className="text-sm text-muted-foreground">
              {data.totals.persentaseDipakai}% dari total armada
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        <Card className={sectionCardClass}>
          <CardHeader className="pb-1">
            <CardTitle>Ketersediaan Unit</CardTitle>
            <p className="text-sm text-muted-foreground">Status armada secara langsung</p>
          </CardHeader>
          <CardContent className="grid gap-3 sm:grid-cols-2">
            {data.unitAvailability.map((item) => (
              <div key={item.id} className="rounded-lg border border-border bg-muted/30 p-3 shadow-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-foreground">{item.id}</p>
                    <p className="text-xs text-muted-foreground">{item.name}</p>
                  </div>
                  <Badge className={cn("border-none", getStatusBadgeClass(item.status))}>
                    {item.status}
                  </Badge>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">{item.model}</p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className={cn("h-full rounded-full", progressStyle(item.status))}
                    style={{ width: `${item.utilization}%` }}
                  />
                </div>
                <p className="mt-1 text-right text-xs font-medium text-muted-foreground">
                  {item.utilization}%
                </p>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className={sectionCardClass}>
          <CardHeader>
            <CardTitle>Aksi Cepat</CardTitle>
            <p className="text-sm text-muted-foreground">Selesaikan tugas operasional</p>
          </CardHeader>
          <CardContent className="grid gap-2">
            <PermissionGate permission="BOOKING_MANAGE">
              <Button className="justify-between bg-orange-500 text-white hover:bg-orange-600">
                Buat Reservasi <CalendarCheck className="size-4" />
              </Button>
            </PermissionGate>
            <PermissionGate permission="OPERATION_EXECUTE">
              <Button variant="outline" className="justify-between border-border bg-secondary text-secondary-foreground hover:bg-accent hover:text-accent-foreground">
                Check-In <ArrowRight className="size-4" />
              </Button>
              <Button variant="outline" className="justify-between border-border bg-secondary text-secondary-foreground hover:bg-accent hover:text-accent-foreground">
                Check-Out <NavigationArrow className="size-4" />
              </Button>
            </PermissionGate>
            <PermissionGate permission="PAYMENT_MANAGE">
              <Button variant="outline" className="justify-between border-border bg-secondary text-secondary-foreground hover:bg-accent hover:text-accent-foreground">
                Terima Pembayaran <CurrencyCircleDollar className="size-4" />
              </Button>
            </PermissionGate>
            <PermissionGate permission="MASTER_MANAGE">
              <Button variant="outline" className="justify-between border-border bg-secondary text-secondary-foreground hover:bg-accent hover:text-accent-foreground">
                Jadwal Servis <Wrench className="size-4" />
              </Button>
            </PermissionGate>
            <div className="mt-3 rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
              <span className="mr-1 inline-block size-2 rounded-full bg-emerald-400" />
              Sistem online · Sinkronisasi 12 detik lalu
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className={cn(panelCardClass, "border-dashed")}>
        <CardContent className="flex flex-wrap items-center justify-between gap-2 pt-6 text-xs text-muted-foreground">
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
