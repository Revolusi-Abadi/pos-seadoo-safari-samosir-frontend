"use client"

import {
  ArrowClockwise,
  ArrowRight,
  CalendarBlank,
  CalendarCheck,
  CheckCircle,
  Clock,
  CreditCard,
  CurrencyCircleDollar,
  NavigationArrow,
  Plus,
  TrendUp,
  Waves,
  WarningCircle,
  Wrench,
} from "@phosphor-icons/react"
import { useEffect, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { PermissionGate } from "@/components/permission-gate"
import { useSessionUser } from "@/hooks/use-session-user"
import {
  ApiError,
  getDashboardReport,
  type DashboardReport,
} from "@/lib/api-client"
import {
  metricCardClass,
  panelCardClass,
  sectionCardClass,
  sectionHeroClass,
} from "@/lib/ui-style"
import { cn, formatRupiah } from "@/lib/utils"

export default function DashboardPage() {
  const user = useSessionUser()
  const [data, setData] = useState<DashboardReport | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string>("")

  function loadReport() {
    setIsLoading(true)
    setError(null)

    getDashboardReport()
      .then((report) => {
        setData(report)
        setLastUpdated(
          new Date().toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        )
        toast.success("Data KPI Dashboard berhasil disegarkan.")
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat data KPI Dashboard."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  useEffect(() => {
    getDashboardReport()
      .then((report) => {
        setData(report)
        setLastUpdated(
          new Date().toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        )
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat data KPI Dashboard."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }, [])

  const todayDateLabel = new Date().toLocaleDateString("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  })

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className={sectionHeroClass}>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">
              {todayDateLabel}
            </p>
            <h1 className="mt-1 font-heading text-3xl font-semibold leading-tight text-foreground md:text-4xl">
              Halo, {user?.user_name || user?.username || "Operator"}!
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Berikut ringkasan performa pendapatan, pemesanan, dan status operasional armada jetski secara real-time.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={loadReport}
              disabled={isLoading}
              className="gap-1.5"
            >
              <ArrowClockwise className={cn("size-4", isLoading && "animate-spin")} />
              Segarkan Data
            </Button>
          </div>
        </div>
      </div>

      {error ? (
        <Alert variant="destructive">
          <WarningCircle className="size-5" weight="fill" />
          <AlertTitle>Gagal Memuat KPI Dashboard</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* Row 1: Key Financial & Booking KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Pendapatan Hari Ini */}
        <Card className={cn(metricCardClass, "border-l-4 border-l-emerald-500")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pendapatan Hari Ini
            </CardTitle>
            <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <CurrencyCircleDollar className="size-4" weight="duotone" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground sm:text-3xl">
              {isLoading && !data ? "..." : formatRupiah(data?.revenue_today ?? 0)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Bulan ini (MTD): {formatRupiah(data?.revenue_mtd ?? 0)}
            </p>
          </CardContent>
        </Card>

        {/* Pendapatan Bulan Ini (MTD) */}
        <Card className={cn(metricCardClass, "border-l-4 border-l-orange-500")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pendapatan Bulan Ini (MTD)
            </CardTitle>
            <div className="flex size-8 items-center justify-center rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400">
              <TrendUp className="size-4" weight="duotone" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground sm:text-3xl">
              {isLoading && !data ? "..." : formatRupiah(data?.revenue_mtd ?? 0)}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Tahun ini (YTD): {formatRupiah(data?.revenue_ytd ?? 0)}
            </p>
          </CardContent>
        </Card>

        {/* Booking Hari Ini */}
        <Card className={cn(metricCardClass, "border-l-4 border-l-blue-500")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Booking Hari Ini
            </CardTitle>
            <div className="flex size-8 items-center justify-center rounded-lg bg-blue-500/10 text-blue-600 dark:text-blue-400">
              <CalendarCheck className="size-4" weight="duotone" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground sm:text-3xl">
              {isLoading && !data ? "..." : `${data?.booking_today ?? 0} Booking`}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Total reservasi terjadwal hari ini
            </p>
          </CardContent>
        </Card>

        {/* Rental Aktif */}
        <Card className={cn(metricCardClass, "border-l-4 border-l-amber-500")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Rental Aktif
            </CardTitle>
            <div className="flex size-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Clock className="size-4" weight="duotone" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-foreground sm:text-3xl">
              {isLoading && !data ? "..." : `${data?.active_rental ?? 0} Unit`}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Armada yang sedang aktif berlayar
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Row 2: Status Armada Jetski & Quick Actions */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Card Status Armada Jetski (2 Cols on lg) */}
        <Card className={cn(sectionCardClass, "lg:col-span-2")}>
          <CardHeader className="flex flex-row items-center justify-between pb-4">
            <div>
              <CardTitle className="text-lg">Ketersediaan & Status Armada Jetski</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">
                Total {data?.total_jetski ?? 0} unit jetski terdaftar di sistem
              </p>
            </div>
            <Button
              render={<Link href="/jetski" />}
              nativeButton={false}
              variant="outline"
              size="sm"
              className="gap-1.5 text-xs"
            >
              Lihat Armada <ArrowRight className="size-3.5" />
            </Button>
          </CardHeader>

          <CardContent>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {/* Tersedia */}
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4 transition-all hover:bg-emerald-500/10">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    Tersedia
                  </span>
                  <CheckCircle className="size-4 text-emerald-600 dark:text-emerald-400" weight="duotone" />
                </div>
                <div className="mt-2 text-2xl font-bold text-foreground">
                  {data?.available_jetski ?? 0}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">Siap disewa</p>
              </div>

              {/* Dipesan / Reserved */}
              <div className="rounded-xl border border-sky-500/20 bg-sky-500/5 p-4 transition-all hover:bg-sky-500/10">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-sky-700 dark:text-sky-400">
                    Dipesan
                  </span>
                  <CalendarCheck className="size-4 text-sky-600 dark:text-sky-400" weight="duotone" />
                </div>
                <div className="mt-2 text-2xl font-bold text-foreground">
                  {data?.reserved_jetski ?? 0}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">Sudah dibooking</p>
              </div>

              {/* Digunakan */}
              <div className="rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 transition-all hover:bg-amber-500/10">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-amber-700 dark:text-amber-400">
                    Digunakan
                  </span>
                  <Clock className="size-4 text-amber-600 dark:text-amber-400" weight="duotone" />
                </div>
                <div className="mt-2 text-2xl font-bold text-foreground">
                  {data?.in_use_jetski ?? 0}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">Sedang berlayar</p>
              </div>

              {/* Maintenance */}
              <div className="rounded-xl border border-rose-500/20 bg-rose-500/5 p-4 transition-all hover:bg-rose-500/10">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-rose-700 dark:text-rose-400">
                    Maintenance
                  </span>
                  <Wrench className="size-4 text-rose-600 dark:text-rose-400" weight="duotone" />
                </div>
                <div className="mt-2 text-2xl font-bold text-foreground">
                  {data?.maintenance_jetski ?? 0}
                </div>
                <p className="mt-0.5 text-xs text-muted-foreground">Dalam perbaikan</p>
              </div>
            </div>

            {/* Total Armada Banner */}
            <div className="mt-4 flex items-center justify-between rounded-xl border border-border bg-muted/40 p-3.5">
              <div className="flex items-center gap-3">
                <div className="flex size-9 items-center justify-center rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400">
                  <Waves className="size-5" weight="duotone" />
                </div>
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Total Keseluruhan Armada</p>
                  <p className="text-sm font-bold text-foreground">{data?.total_jetski ?? 0} Unit Jetski</p>
                </div>
              </div>
              <Button
                render={<Link href="/jetski/create" />}
                nativeButton={false}
                size="sm"
                className="bg-orange-500 text-white hover:bg-orange-600 gap-1 text-xs"
              >
                <Plus className="size-3.5" /> Tambah Unit
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions Card */}
        <Card className={sectionCardClass}>
          <CardHeader>
            <CardTitle className="text-lg">Aksi Cepat</CardTitle>
            <p className="text-xs text-muted-foreground">Pintasan menu operasional harian</p>
          </CardHeader>
          <CardContent className="grid gap-2.5">
            <PermissionGate permission="BOOKING_VIEW">
              <Button
                render={<Link href="/reservasi" />}
                nativeButton={false}
                className="justify-between bg-orange-500 text-white hover:bg-orange-600"
              >
                <span>Kelola Reservasi</span>
                <CalendarBlank className="size-4" />
              </Button>
            </PermissionGate>

            <PermissionGate permission="OPERATION_VIEW">
              <Button
                render={<Link href="/operasional" />}
                nativeButton={false}
                variant="outline"
                className="justify-between"
              >
                <span>Status Operasional</span>
                <NavigationArrow className="size-4" />
              </Button>
            </PermissionGate>

            <PermissionGate permission="OPERATION_VIEW">
              <Button
                render={<Link href="/jetski" />}
                nativeButton={false}
                variant="outline"
                className="justify-between"
              >
                <span>Daftar Armada Jetski</span>
                <Waves className="size-4" />
              </Button>
            </PermissionGate>

            <PermissionGate permission="PAYMENT_VIEW">
              <Button
                render={<Link href="/pembayaran" />}
                nativeButton={false}
                variant="outline"
                className="justify-between"
              >
                <span>Kasir & Pembayaran</span>
                <CreditCard className="size-4" />
              </Button>
            </PermissionGate>

            <div className="mt-2 rounded-lg bg-muted/60 px-3 py-2.5 text-xs text-muted-foreground">
              <span className="mr-1.5 inline-block size-2 rounded-full bg-emerald-500 animate-pulse" />
              Sinkronisasi Live API {lastUpdated ? `· ${lastUpdated}` : ""}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Row 3: Financial Overview Summary (YTD & MTD) */}
      <Card className={cn(panelCardClass, "border-dashed")}>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <TrendUp className="size-4 text-orange-500" />
            <span>
              Akumulasi Pendapatan Tahun Berjalan (YTD):{" "}
              <strong className="text-foreground">{formatRupiah(data?.revenue_ytd ?? 0)}</strong>
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span>
              Bulan Berjalan (MTD):{" "}
              <strong className="text-foreground">{formatRupiah(data?.revenue_mtd ?? 0)}</strong>
            </span>
            <span>
              Hari Ini:{" "}
              <strong className="text-emerald-600 dark:text-emerald-400 font-semibold">
                {formatRupiah(data?.revenue_today ?? 0)}
              </strong>
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
