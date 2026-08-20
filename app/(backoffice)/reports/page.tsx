"use client"

import {
  ArrowClockwise,
  CalendarBlank,
  CurrencyCircleDollar,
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
import { DatePicker } from "@/components/ui/date-picker"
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

  // Report Datasets
  const [bookingReport, setBookingReport] = useState<BookingReportResponse | null>(null)
  const [revenueReport, setRevenueReport] = useState<RevenueReportResponse | null>(null)
  const [utilizationReport, setUtilizationReport] = useState<JetskiUtilizationDTO[]>([])
  const [fuelReport, setFuelReport] = useState<FuelJetskiSummary[]>([])
  const [auditLogs, setAuditLogs] = useState<SystemActivityLog[]>([])

  function loadAllReports(sDate: string, eDate: string, isManual = false) {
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
        if (isManual) {
          toast.success("Data laporan berhasil diperbarui.")
        }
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
    loadAllReports(startDate, endDate, true)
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
              onClick={() => loadAllReports(startDate, endDate, true)}
              disabled={isLoading}
              className="gap-1.5"
            >
              <ArrowClockwise className={cn("size-4", isLoading && "animate-spin")} />
              Segarkan Data
            </Button>
            <Button
              onClick={() => window.print()}
              variant="outline"
              size="sm"
              className="gap-1.5"
            >
              <Printer className="size-4" /> Cetak Laporan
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
            <span className="text-sm font-semibold text-foreground">Filter Rentang Tanggal:</span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-muted-foreground whitespace-nowrap">Dari:</label>
              <DatePicker
                value={startDate ? new Date(startDate + "T00:00:00") : undefined}
                onChange={(d) => {
                  if (d) {
                    const year = d.getFullYear()
                    const month = String(d.getMonth() + 1).padStart(2, "0")
                    const day = String(d.getDate()).padStart(2, "0")
                    setStartDate(`${year}-${month}-${day}`)
                  }
                }}
                className="w-44"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-xs font-medium text-muted-foreground whitespace-nowrap">Sampai:</label>
              <DatePicker
                value={endDate ? new Date(endDate + "T00:00:00") : undefined}
                onChange={(d) => {
                  if (d) {
                    const year = d.getFullYear()
                    const month = String(d.getMonth() + 1).padStart(2, "0")
                    const day = String(d.getDate()).padStart(2, "0")
                    setEndDate(`${year}-${month}-${day}`)
                  }
                }}
                className="w-44"
              />
            </div>
            <Button onClick={handleFilterSubmit} variant="default" size="sm" className="bg-orange-500 text-white hover:bg-orange-600">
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
            <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border/80">
              <div className="flex items-center gap-2">
                <FileText className="size-5 text-orange-500" />
                <div>
                  <CardTitle className="text-base font-semibold text-foreground">
                    Daftar Reservasi & Booking Sewa
                  </CardTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Total: {bookingReport?.total_bookings ?? 0} Booking · Total Nilai: {formatRupiah(bookingReport?.total_revenue ?? 0)}
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 pt-5">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Kode Booking</TableHead>
                    <TableHead>Nama Pelanggan</TableHead>
                    <TableHead>Tanggal Sewa</TableHead>
                    <TableHead className="text-center">Durasi</TableHead>
                    <TableHead className="text-right">Total Nilai</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading && !bookingReport ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">
                        Memuat data laporan reservasi...
                      </TableCell>
                    </TableRow>
                  ) : (bookingReport?.bookings ?? []).length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">
                        Tidak ada transaksi reservasi pada rentang tanggal ini.
                      </TableCell>
                    </TableRow>
                  ) : (
                    (bookingReport?.bookings ?? []).map((item) => (
                      <TableRow key={item.booking_id}>
                        <TableCell className="font-semibold text-orange-600 dark:text-orange-400 font-mono">
                          {item.booking_number}
                        </TableCell>
                        <TableCell className="font-medium text-foreground">
                          {item.customer?.customer_name || "Pelanggan"}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {item.booking_date}
                        </TableCell>
                        <TableCell className="text-center font-semibold">
                          {item.duration_minutes} Menit
                        </TableCell>
                        <TableCell className="text-right font-medium font-mono text-foreground">
                          {formatRupiah(item.grand_total)}
                        </TableCell>
                        <TableCell>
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
            <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border/80">
              <div className="flex items-center gap-2">
                <CurrencyCircleDollar className="size-5 text-orange-500" />
                <div>
                  <CardTitle className="text-base font-semibold text-foreground">
                    Daftar Penerimaan Kasir & Pendapatan
                  </CardTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Terkumpul: {formatRupiah(revenueReport?.total_collected_revenue ?? 0)} · Dibatalkan (Void): {formatRupiah(revenueReport?.total_void_amount ?? 0)}
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 pt-5">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Kode Pembayaran</TableHead>
                    <TableHead>Pelanggan / Order</TableHead>
                    <TableHead>Metode Pembayaran</TableHead>
                    <TableHead className="text-right">Nominal</TableHead>
                    <TableHead>Waktu Transaksi</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading && !revenueReport ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">
                        Memuat data laporan pendapatan...
                      </TableCell>
                    </TableRow>
                  ) : (revenueReport?.payments ?? []).length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">
                        Tidak ada transaksi pembayaran pada rentang tanggal ini.
                      </TableCell>
                    </TableRow>
                  ) : (
                    (revenueReport?.payments ?? []).map((item) => (
                      <TableRow key={item.payment_id}>
                        <TableCell className="font-semibold text-orange-600 dark:text-orange-400 font-mono">
                          {item.payment_number}
                        </TableCell>
                        <TableCell className="font-medium text-foreground">
                          {item.booking?.customer?.customer_name || item.order?.customer?.customer_name || "Pelanggan"}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {item.payment_method?.payment_method_name || "-"}
                        </TableCell>
                        <TableCell className="text-right font-medium font-mono text-emerald-600 dark:text-emerald-400">
                          {formatRupiah(item.amount)}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {new Date(item.payment_date).toLocaleString("id-ID", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </TableCell>
                        <TableCell>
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

        {/* Tab 3: Utilization Report */}
        <TabsContent value="utilization" className="space-y-4">
          <Card className={sectionCardClass}>
            <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border/80">
              <div className="flex items-center gap-2">
                <Gauge className="size-5 text-orange-500" />
                <div>
                  <CardTitle className="text-base font-semibold text-foreground">
                    Utilisasi Armada & Jam Operasi Mesin
                  </CardTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Metrik akumulasi sesi rental dan konsumsi hour meter armada jetski
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 pt-5">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Kode Unit</TableHead>
                    <TableHead>Nama Armada Jetski</TableHead>
                    <TableHead className="text-center">Total Sesi Rental</TableHead>
                    <TableHead className="text-center">Total Durasi</TableHead>
                    <TableHead className="text-center">Jam Mesin Terpakai</TableHead>
                    <TableHead>Status Armada</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading && utilizationReport.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">
                        Memuat data utilisasi armada...
                      </TableCell>
                    </TableRow>
                  ) : utilizationReport.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">
                        Belum ada rekaman sesi operasi armada pada periode ini.
                      </TableCell>
                    </TableRow>
                  ) : (
                    utilizationReport.map((item) => (
                      <TableRow key={item.jetski_id}>
                        <TableCell className="font-semibold text-orange-600 dark:text-orange-400 font-mono">
                          {item.jetski_code}
                        </TableCell>
                        <TableCell className="font-medium text-foreground">
                          {item.jetski_name}
                        </TableCell>
                        <TableCell className="text-center font-semibold">
                          {item.total_rentals} Sesi
                        </TableCell>
                        <TableCell className="text-center text-muted-foreground">
                          {item.total_duration_minutes} Menit
                        </TableCell>
                        <TableCell className="text-center font-mono font-medium">
                          {item.total_engine_hours_used.toFixed(1)} Jam
                        </TableCell>
                        <TableCell>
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
            <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border/80">
              <div className="flex items-center gap-2">
                <Drop className="size-5 text-orange-500" />
                <div>
                  <CardTitle className="text-base font-semibold text-foreground">
                    Konsumsi Bahan Bakar & Efisiensi Armada
                  </CardTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Rekapitulasi volume pengisian BBM dan total biaya per unit jetski
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 pt-5">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Kode Armada</TableHead>
                    <TableHead>Nama Armada Jetski</TableHead>
                    <TableHead className="text-center">Total BBM Masuk</TableHead>
                    <TableHead className="text-right">Total Biaya BBM</TableHead>
                    <TableHead className="text-center">Estimasi Konsumsi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading && fuelReport.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-8">
                        Memuat data laporan BBM...
                      </TableCell>
                    </TableRow>
                  ) : fuelReport.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="text-center text-sm text-muted-foreground py-8">
                        Tidak ada transaksi BBM pada rentang tanggal ini.
                      </TableCell>
                    </TableRow>
                  ) : (
                    fuelReport.map((item) => (
                      <TableRow key={item.jetski_id}>
                        <TableCell className="font-semibold text-orange-600 dark:text-orange-400 font-mono">
                          {item.jetski_code}
                        </TableCell>
                        <TableCell className="font-medium text-foreground">
                          {item.jetski_name}
                        </TableCell>
                        <TableCell className="text-center font-semibold font-mono">
                          {item.total_fuel_added.toFixed(1)} L
                        </TableCell>
                        <TableCell className="text-right font-medium font-mono text-emerald-600 dark:text-emerald-400">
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
            <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border/80">
              <div className="flex items-center gap-2">
                <ShieldCheck className="size-5 text-orange-500" />
                <div>
                  <CardTitle className="text-base font-semibold text-foreground">
                    System Activity Log & Audit Trail
                  </CardTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Catatan aktivitas pengguna dan keamanan sistem secara kronologis
                  </p>
                </div>
              </div>
            </CardHeader>
            <CardContent className="space-y-4 pt-5">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Waktu Log</TableHead>
                    <TableHead>Pengguna / Operator</TableHead>
                    <TableHead>Kode Aktivitas</TableHead>
                    <TableHead>Modul</TableHead>
                    <TableHead>IP Address</TableHead>
                    <TableHead>Rincian Aktivitas</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading && auditLogs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">
                        Memuat data audit activity log...
                      </TableCell>
                    </TableRow>
                  ) : auditLogs.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center text-sm text-muted-foreground py-8">
                        Belum ada rekaman log aktivitas pada rentang tanggal ini.
                      </TableCell>
                    </TableRow>
                  ) : (
                    auditLogs.map((item) => (
                      <TableRow key={item.log_id}>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {new Date(item.created_at).toLocaleString("id-ID", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </TableCell>
                        <TableCell className="font-medium text-foreground">
                          {item.user?.user_name || item.user?.username || `User #${item.user_id}`}
                        </TableCell>
                        <TableCell className="font-mono text-xs font-semibold text-orange-600 dark:text-orange-400">
                          {item.activity_code}
                        </TableCell>
                        <TableCell className="text-muted-foreground text-xs">{item.entity_type}</TableCell>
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
