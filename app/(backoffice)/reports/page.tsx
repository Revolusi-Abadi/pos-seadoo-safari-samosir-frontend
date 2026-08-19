"use client"

import {
  ArrowClockwise,
  CalendarBlank,
  CurrencyCircleDollar,
  DownloadSimple,
  Drop,
  FileText,
  Gauge,
  Printer,
  ShieldCheck,
  WarningCircle,
} from "@phosphor-icons/react"
import { useEffect, useState } from "react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { StatusBadge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  ApiError,
  getAuditLogs,
  getBookingReport,
  getFuelReport,
  getRevenueReport,
  getUtilizationReport,
  type BookingReportResponse,
  type FuelJetskiSummary,
  type JetskiUtilizationDTO,
  type RevenueReportResponse,
  type SystemActivityLog,
} from "@/lib/api-client"
import { sectionCardClass, sectionHeroClass } from "@/lib/ui-style"
import { cn, formatRupiah } from "@/lib/utils"

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState("booking")
  const [startDate, setStartDate] = useState<string>(() => {
    const d = new Date()
    d.setDate(1) // first day of month
    return d.toISOString().split("T")[0]
  })
  const [endDate, setEndDate] = useState<string>(() => {
    return new Date().toISOString().split("T")[0]
  })

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string>("")

  // Report Datasets
  const [bookingReport, setBookingReport] = useState<BookingReportResponse | null>(null)
  const [revenueReport, setRevenueReport] = useState<RevenueReportResponse | null>(null)
  const [utilizationReport, setUtilizationReport] = useState<JetskiUtilizationDTO[]>([])
  const [fuelReport, setFuelReport] = useState<FuelJetskiSummary[]>([])
  const [auditLogs, setAuditLogs] = useState<SystemActivityLog[]>([])

  function loadAllReports(sDate: string, eDate: string) {
    setIsLoading(true)
    setError(null)

    Promise.all([
      getBookingReport(sDate, eDate),
      getRevenueReport(sDate, eDate),
      getUtilizationReport(sDate, eDate),
      getFuelReport(sDate, eDate),
      getAuditLogs(sDate, eDate),
    ])
      .then(([bReport, rReport, uReport, fReport, aLogs]) => {
        setBookingReport(bReport)
        setRevenueReport(rReport)
        setUtilizationReport(uReport)
        setFuelReport(fReport)
        setAuditLogs(aLogs)
        setLastUpdated(
          new Date().toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        )
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat laporan eksekutif dari API."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  useEffect(() => {
    loadAllReports(startDate, endDate)
  }, [])

  function handleFilterSubmit() {
    loadAllReports(startDate, endDate)
    toast.success("Filter periode laporan diterapkan.")
  }

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className={sectionHeroClass}>
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">EXECUTIVE REPORTING</p>
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Laporan & Audit Operasional</h1>
            <p className="text-muted-foreground">
              Rekapitulasi transaksi sewa, pendapatan kasir, utilisasi armada jetski, dan audit activity log.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadAllReports(startDate, endDate)}
              disabled={isLoading}
              className="gap-1.5"
            >
              <ArrowClockwise className={cn("size-4", isLoading && "animate-spin")} />
              Segarkan Data
            </Button>
            <Button
              onClick={() => window.print()}
              variant="outline"
              className="gap-2"
            >
              <Printer className="size-4" /> Cetak
            </Button>
          </div>
        </div>
      </div>

      {error ? (
        <Alert variant="destructive">
          <WarningCircle className="size-5" weight="fill" />
          <AlertTitle>Gagal Memuat Laporan</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* Filter Tanggal Periode */}
      <Card className="border border-border bg-card p-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <CalendarBlank className="size-5 text-orange-500" />
            <span className="text-sm font-semibold text-foreground">Filter Periode Laporan:</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label className="text-xs text-muted-foreground">Dari:</label>
              <Input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-auto text-xs"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs text-muted-foreground">Sampai:</label>
              <Input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-auto text-xs"
              />
            </div>
            <Button onClick={handleFilterSubmit} variant="secondary" size="sm">
              Terapkan Filter
            </Button>
          </div>
        </div>
      </Card>

      {/* Reports Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-2 md:grid-cols-5 h-auto p-1 bg-muted">
          <TabsTrigger value="booking" className="text-xs py-2">
            <FileText className="size-4 mr-1.5" /> Reservasi (5.2)
          </TabsTrigger>
          <TabsTrigger value="revenue" className="text-xs py-2">
            <CurrencyCircleDollar className="size-4 mr-1.5" /> Pendapatan (5.3)
          </TabsTrigger>
          <TabsTrigger value="utilization" className="text-xs py-2">
            <Gauge className="size-4 mr-1.5" /> Utilisasi Jetski (5.4)
          </TabsTrigger>
          <TabsTrigger value="fuel" className="text-xs py-2">
            <Drop className="size-4 mr-1.5" /> BBM & Bahan Bakar (5.5)
          </TabsTrigger>
          <TabsTrigger value="audit" className="text-xs py-2">
            <ShieldCheck className="size-4 mr-1.5" /> Audit Activity Log (5.6)
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Booking Report */}
        <TabsContent value="booking" className="space-y-4">
          <Card className={sectionCardClass}>
            <CardHeader className="border-b border-border/80 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base font-semibold text-foreground">
                  Laporan Rekapitulasi Booking & Reservasi Sewa
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  Total {bookingReport?.total_bookings ?? 0} Booking · Pendapatan {formatRupiah(bookingReport?.total_revenue ?? 0)}
                </p>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Kode Booking</TableHead>
                    <TableHead>Nama Pelanggan</TableHead>
                    <TableHead>Tanggal Sewa</TableHead>
                    <TableHead className="text-center">Durasi</TableHead>
                    <TableHead className="text-right">Total Nilai</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading && !bookingReport ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                        Memuat data laporan reservasi...
                      </TableCell>
                    </TableRow>
                  ) : (bookingReport?.bookings ?? []).length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                        Tidak ada transaksi reservasi pada periode ini.
                      </TableCell>
                    </TableRow>
                  ) : (
                    (bookingReport?.bookings ?? []).map((item) => (
                      <TableRow key={item.booking_id}>
                        <TableCell className="font-mono text-xs font-semibold text-orange-600 dark:text-orange-400">
                          {item.booking_number}
                        </TableCell>
                        <TableCell className="font-medium text-foreground">
                          {item.customer?.customer_name || "Pelanggan"}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {item.booking_date}
                        </TableCell>
                        <TableCell className="text-center font-semibold text-xs">
                          {item.duration_minutes} Menit
                        </TableCell>
                        <TableCell className="text-right font-bold text-foreground">
                          {formatRupiah(item.grand_total)}
                        </TableCell>
                        <TableCell className="text-center">
                          <StatusBadge status={item.status} />
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Revenue Report */}
        <TabsContent value="revenue" className="space-y-4">
          <Card className={sectionCardClass}>
            <CardHeader className="border-b border-border/80 flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-base font-semibold text-foreground">
                  Laporan Rekapitulasi Pendapatan & Metode Pembayaran Kasir
                </CardTitle>
                <p className="text-xs text-muted-foreground">
                  Terkumpul: {formatRupiah(revenueReport?.total_collected_revenue ?? 0)} · Void: {formatRupiah(revenueReport?.total_void_amount ?? 0)}
                </p>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Kode Payment</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Metode Pembayaran</TableHead>
                    <TableHead className="text-right">Nominal</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead>Waktu</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading && !revenueReport ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                        Memuat laporan pendapatan...
                      </TableCell>
                    </TableRow>
                  ) : (revenueReport?.payments ?? []).length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                        Tidak ada transaksi pembayaran pada periode ini.
                      </TableCell>
                    </TableRow>
                  ) : (
                    (revenueReport?.payments ?? []).map((item) => (
                      <TableRow key={item.payment_id}>
                        <TableCell className="font-mono text-xs font-semibold text-orange-600 dark:text-orange-400">
                          {item.payment_number}
                        </TableCell>
                        <TableCell className="font-medium text-foreground text-xs">
                          {item.booking?.customer?.customer_name || item.order?.customer?.customer_name || "Customer"}
                        </TableCell>
                        <TableCell className="text-xs">
                          {item.payment_method?.payment_method_name || "-"}
                        </TableCell>
                        <TableCell className="text-right font-bold text-emerald-600 dark:text-emerald-400">
                          {formatRupiah(item.amount)}
                        </TableCell>
                        <TableCell className="text-center">
                          <StatusBadge status={item.status} />
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {new Date(item.payment_date).toLocaleDateString("id-ID")}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Utilization Report */}
        <TabsContent value="utilization" className="space-y-4">
          <Card className={sectionCardClass}>
            <CardHeader className="border-b border-border/80">
              <CardTitle className="text-base font-semibold text-foreground">
                Laporan Utilisasi Armada & Jam Operasi Mesin (Hour Meter)
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Kode Unit</TableHead>
                    <TableHead>Nama Armada Jetski</TableHead>
                    <TableHead className="text-center">Total Sesi Rental</TableHead>
                    <TableHead className="text-center">Total Durasi (Menit)</TableHead>
                    <TableHead className="text-center">Jam Mesin Terpakai</TableHead>
                    <TableHead className="text-center">Status Armada</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading && utilizationReport.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                        Memuat data utilisasi jetski...
                      </TableCell>
                    </TableRow>
                  ) : utilizationReport.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                        Belum ada data utilisasi armada.
                      </TableCell>
                    </TableRow>
                  ) : (
                    utilizationReport.map((item) => (
                      <TableRow key={item.jetski_id}>
                        <TableCell className="font-mono text-xs font-semibold text-orange-600 dark:text-orange-400">
                          {item.jetski_code}
                        </TableCell>
                        <TableCell className="font-medium text-foreground">{item.jetski_name}</TableCell>
                        <TableCell className="text-center font-semibold">{item.total_rentals} Sesi</TableCell>
                        <TableCell className="text-center">{item.total_duration_minutes} Min</TableCell>
                        <TableCell className="text-center font-mono text-xs">{item.total_engine_hours_used.toFixed(1)} Jam</TableCell>
                        <TableCell className="text-center">
                          <StatusBadge status={item.current_status} />
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 4: Fuel Report */}
        <TabsContent value="fuel" className="space-y-4">
          <Card className={sectionCardClass}>
            <CardHeader className="border-b border-border/80">
              <CardTitle className="text-base font-semibold text-foreground">
                Laporan Konsumsi Bahan Bakar & Efisiensi Operasional
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Kode Armada</TableHead>
                    <TableHead>Nama Armada Jetski</TableHead>
                    <TableHead className="text-center">Total BBM Ditambah</TableHead>
                    <TableHead className="text-right">Total Biaya BBM</TableHead>
                    <TableHead className="text-center">Konsumsi Terhitung</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading && fuelReport.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                        Memuat data laporan BBM...
                      </TableCell>
                    </TableRow>
                  ) : fuelReport.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-32 text-center text-muted-foreground">
                        Tidak ada rekaman data BBM pada periode ini.
                      </TableCell>
                    </TableRow>
                  ) : (
                    fuelReport.map((item) => (
                      <TableRow key={item.jetski_id}>
                        <TableCell className="font-mono text-xs font-semibold text-orange-600 dark:text-orange-400">
                          {item.jetski_code}
                        </TableCell>
                        <TableCell className="font-medium text-foreground">{item.jetski_name}</TableCell>
                        <TableCell className="text-center font-bold text-foreground">
                          {item.total_fuel_added.toFixed(1)} L
                        </TableCell>
                        <TableCell className="text-right font-semibold text-emerald-600 dark:text-emerald-400">
                          {formatRupiah(item.total_fuel_cost)}
                        </TableCell>
                        <TableCell className="text-center">
                          <span className="rounded-md bg-orange-500/10 px-2 py-0.5 font-mono text-xs font-semibold text-orange-600 dark:text-orange-400">
                            {item.operation_total_consumption.toFixed(1)} L Terpakai
                          </span>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 5: Audit Activity Report */}
        <TabsContent value="audit" className="space-y-4">
          <Card className={sectionCardClass}>
            <CardHeader className="border-b border-border/80">
              <CardTitle className="text-base font-semibold text-foreground">
                Laporan System Activity Log & Audit Trail Keamanan
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Waktu Log</TableHead>
                    <TableHead>User / Operator</TableHead>
                    <TableHead>Aktivitas (Action)</TableHead>
                    <TableHead>Modul</TableHead>
                    <TableHead>IP Address</TableHead>
                    <TableHead>Rincian Log</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading && auditLogs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                        Memuat data audit activity log...
                      </TableCell>
                    </TableRow>
                  ) : auditLogs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                        Belum ada rekaman audit log pada periode ini.
                      </TableCell>
                    </TableRow>
                  ) : (
                    auditLogs.map((item) => (
                      <TableRow key={item.log_id}>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {new Date(item.created_at).toLocaleString("id-ID")}
                        </TableCell>
                        <TableCell className="font-medium text-foreground text-xs">
                          {item.user?.user_name || item.user?.username || `User #${item.user_id}`}
                        </TableCell>
                        <TableCell className="font-mono text-xs font-semibold text-orange-600 dark:text-orange-400">
                          {item.activity_code}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">{item.entity_type}</TableCell>
                        <TableCell className="text-xs font-mono text-muted-foreground">{item.ip_address || "-"}</TableCell>
                        <TableCell className="text-xs text-muted-foreground max-w-xs truncate">
                          {item.details || "-"}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
