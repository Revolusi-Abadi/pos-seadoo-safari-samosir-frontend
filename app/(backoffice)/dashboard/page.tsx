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
  Drop,
  FileText,
  Gauge,
  NavigationArrow,
  Plus,
  ShieldCheck,
  Sparkle,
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
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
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
  const isFinance = user?.role_name?.toUpperCase() === "FINANCE" || user?.role_id === 5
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
      <MetricCardGrid cols={4}>
        <MetricCard
          title="Pendapatan Hari Ini"
          value={formatRupiah(data?.revenue_today ?? 0)}
          description={`Bulan ini (MTD): ${formatRupiah(data?.revenue_mtd ?? 0)}`}
          tone="emerald"
          icon={<CurrencyCircleDollar className="size-5" weight="duotone" />}
          isLoading={isLoading && !data}
        />
        <MetricCard
          title="Pendapatan Bulan Ini (MTD)"
          value={formatRupiah(data?.revenue_mtd ?? 0)}
          description={`Tahun ini (YTD): ${formatRupiah(data?.revenue_ytd ?? 0)}`}
          tone="orange"
          icon={<TrendUp className="size-5" weight="duotone" />}
          isLoading={isLoading && !data}
        />
        <MetricCard
          title="Booking Hari Ini"
          value={`${data?.booking_today ?? 0} Booking`}
          description="Total reservasi terjadwal hari ini"
          tone="blue"
          icon={<CalendarCheck className="size-5" weight="duotone" />}
          isLoading={isLoading && !data}
        />
        <MetricCard
          title="Rental Aktif"
          value={`${data?.active_rental ?? 0} Unit`}
          description="Armada yang sedang aktif berlayar"
          tone="amber"
          icon={<Clock className="size-5" weight="duotone" />}
          isLoading={isLoading && !data}
        />
      </MetricCardGrid>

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
            <PermissionGate permission="OPERATION_VIEW">
              <Button
                render={<Link href="/jetski" />}
                nativeButton={false}
                variant="outline"
                size="sm"
                className="gap-1.5 text-xs"
              >
                Lihat Armada <ArrowRight className="size-3.5" />
              </Button>
            </PermissionGate>
          </CardHeader>

          <CardContent>
            <MetricCardGrid cols={4}>
              <MetricCard
                title="Tersedia"
                value={data?.available_jetski ?? 0}
                description="Siap disewa"
                tone="emerald"
                icon={<CheckCircle className="size-5" weight="duotone" />}
                isLoading={isLoading && !data}
              />
              <MetricCard
                title="Dipesan"
                value={data?.reserved_jetski ?? 0}
                description="Sudah dibooking"
                tone="sky"
                icon={<CalendarCheck className="size-5" weight="duotone" />}
                isLoading={isLoading && !data}
              />
              <MetricCard
                title="Digunakan"
                value={data?.in_use_jetski ?? 0}
                description="Sedang berlayar"
                tone="amber"
                icon={<Clock className="size-5" weight="duotone" />}
                isLoading={isLoading && !data}
              />
              <MetricCard
                title="Maintenance"
                value={data?.maintenance_jetski ?? 0}
                description="Dalam perbaikan"
                tone="rose"
                icon={<Wrench className="size-5" weight="duotone" />}
                isLoading={isLoading && !data}
              />
            </MetricCardGrid>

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
              <PermissionGate permission="MASTER_MANAGE">
                <Button
                  render={<Link href="/jetski/create" />}
                  nativeButton={false}
                  size="sm"
                  className="bg-orange-500 text-white hover:bg-orange-600 gap-1 text-xs"
                >
                  <Plus className="size-3.5" /> Tambah Unit
                </Button>
              </PermissionGate>
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions Card */}
        <Card className={sectionCardClass}>
          <CardHeader>
            <CardTitle className="text-lg">
              {isFinance ? "Daftar Laporan Keuangan" : "Aksi Cepat"}
            </CardTitle>
            <p className="text-xs text-muted-foreground">
              {isFinance
                ? "Pintasan cepat seluruh rekapan laporan & audit"
                : "Pintasan menu operasional harian"}
            </p>
          </CardHeader>
          <CardContent className="grid gap-2.5">
            {isFinance ? (
              <>
                <Button
                  render={<Link href="/reports/pendapatan" />}
                  nativeButton={false}
                  className="justify-between bg-orange-500 text-white hover:bg-orange-600 shadow-xs"
                >
                  <span className="flex items-center gap-2">
                    <CurrencyCircleDollar className="size-4" />
                    <span>Lap. Pendapatan</span>
                  </span>
                  <ArrowRight className="size-3.5" />
                </Button>

                <Button
                  render={<Link href="/reports/reservasi" />}
                  nativeButton={false}
                  variant="outline"
                  className="justify-between"
                >
                  <span className="flex items-center gap-2">
                    <FileText className="size-4 text-sky-500" />
                    <span>Lap. Reservasi & Booking</span>
                  </span>
                  <ArrowRight className="size-3.5" />
                </Button>

                <Button
                  render={<Link href="/reports/utilisasi" />}
                  nativeButton={false}
                  variant="outline"
                  className="justify-between"
                >
                  <span className="flex items-center gap-2">
                    <Gauge className="size-4 text-emerald-500" />
                    <span>Lap. Utilisasi Jetski</span>
                  </span>
                  <ArrowRight className="size-3.5" />
                </Button>

                <Button
                  render={<Link href="/reports/bbm" />}
                  nativeButton={false}
                  variant="outline"
                  className="justify-between"
                >
                  <span className="flex items-center gap-2">
                    <Drop className="size-4 text-amber-500" />
                    <span>Lap. Konsumsi BBM</span>
                  </span>
                  <ArrowRight className="size-3.5" />
                </Button>

                <Button
                  render={<Link href="/reports/audit" />}
                  nativeButton={false}
                  variant="outline"
                  className="justify-between"
                >
                  <span className="flex items-center gap-2">
                    <ShieldCheck className="size-4 text-indigo-500" />
                    <span>Audit Activity Log</span>
                  </span>
                  <ArrowRight className="size-3.5" />
                </Button>

                <Button
                  render={<Link href="/update-paket" />}
                  nativeButton={false}
                  variant="outline"
                  className="justify-between border-dashed border-orange-500/40 text-orange-600 dark:text-orange-400 hover:bg-orange-500/10"
                >
                  <span className="flex items-center gap-2">
                    <Sparkle className="size-4 text-orange-500" />
                    <span>Otorisasi Update Paket</span>
                  </span>
                  <ArrowRight className="size-3.5" />
                </Button>
              </>
            ) : (
              <>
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
                    render={<Link href="/operasional-jetski/antrean" />}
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
              </>
            )}

            <div className="mt-2 rounded-lg bg-muted/60 px-3 py-2.5 text-xs text-muted-foreground">
              <span className="mr-1.5 inline-block size-2 rounded-full bg-emerald-500 animate-pulse" />
              Sinkronisasi Live API {lastUpdated ? `· ${lastUpdated}` : ""}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Row 3: Financial Overview Summary (YTD & MTD & Unearned Revenue) */}
      <Card className={cn(panelCardClass, "border-dashed")}>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 py-4 text-xs text-muted-foreground">
          <div className="flex items-center gap-2">
            <TrendUp className="size-4 text-orange-500" />
            <span>
              Pendapatan Terealisasi Tahun Berjalan (YTD):{" "}
              <strong className="text-foreground">{formatRupiah(data?.revenue_ytd ?? 0)}</strong>
            </span>
            {data?.unearned_revenue && data.unearned_revenue > 0 ? (
              <span className="ml-2 inline-flex items-center gap-1 rounded-md bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-600 dark:text-amber-400">
                Uang Muka Belum Check-In: {formatRupiah(data.unearned_revenue)}
              </span>
            ) : null}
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
