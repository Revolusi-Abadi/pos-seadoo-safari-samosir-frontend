"use client"

import {
  CalendarBlank,
  CurrencyCircleDollar,
  DownloadSimple,
  Drop,
  FileText,
  Gauge,
  Info,
  Printer,
  ShieldCheck,
} from "@phosphor-icons/react"
import { useMemo, useState } from "react"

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
import { sectionCardClass, sectionHeroClass } from "@/lib/ui-style"
import { formatRupiah } from "@/lib/utils"

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState("booking")
  const [startDate, setStartDate] = useState("2026-08-01")
  const [endDate, setEndDate] = useState("2026-08-19")

  // Mock data representing TSD sections
  const bookingReportData = useMemo(() => [
    { id: 1, code: "BK-20260818-001", customer: "John Doe (Turis Domestik)", jetski: "Sea-Doo GTX 230", date: "2026-08-18", duration: 30, amount: 750000, status: "COMPLETED", payment: "LUNAS" },
    { id: 2, code: "BK-20260818-002", customer: "Sarah Miller (Turis Mancanegara)", jetski: "Sea-Doo Spark Trixx", date: "2026-08-18", duration: 60, amount: 1300000, status: "COMPLETED", payment: "LUNAS" },
    { id: 3, code: "BK-20260819-001", customer: "Michael Chen", jetski: "Sea-Doo GTX 230", date: "2026-08-19", duration: 15, amount: 450000, status: "CONFIRMED", payment: "DP 50%" },
  ], [])

  const revenueReportData = useMemo(() => [
    { id: 1, code: "TRX-20260818-001", method: "QRIS Dinamis", cashier: "Admin Kasir", subtotal: 750000, discount: 0, total: 750000, time: "2026-08-18 10:30" },
    { id: 2, code: "TRX-20260818-002", method: "Transfer Bank BCA", cashier: "Admin Kasir", subtotal: 1300000, discount: 50000, total: 1250000, time: "2026-08-18 14:15" },
    { id: 3, code: "TRX-20260819-001", method: "Uang Tunai (Cash)", cashier: "Kasir Shift 1", subtotal: 450000, discount: 0, total: 450000, time: "2026-08-19 09:00" },
  ], [])

  const utilizationReportData = useMemo(() => [
    { id: 1, code: "JSK-001", name: "Sea-Doo GTX 230 Samosir Blue", totalTrips: 18, totalMinutes: 630, hourMeterDelta: 10.5, revenue: 13500000, status: "AVAILABLE" },
    { id: 2, code: "JSK-002", name: "Sea-Doo Spark Trixx Red Sun", totalTrips: 24, totalMinutes: 720, hourMeterDelta: 12.0, revenue: 14400000, status: "AVAILABLE" },
    { id: 3, code: "JSK-003", name: "Sea-Doo RXT-X 300 Stealth", totalTrips: 8, totalMinutes: 320, hourMeterDelta: 5.3, revenue: 8000000, status: "MAINTENANCE" },
  ], [])

  const fuelReportData = useMemo(() => [
    { id: 1, jetski: "Sea-Doo GTX 230", totalLiters: 125.0, totalCost: 1925000, totalHours: 10.5, fuelPerHour: "11.9 L/Jam" },
    { id: 2, jetski: "Sea-Doo Spark Trixx", totalLiters: 110.0, totalCost: 1694000, totalHours: 12.0, fuelPerHour: "9.1 L/Jam" },
    { id: 3, jetski: "Sea-Doo RXT-X 300", totalLiters: 95.0, totalCost: 1463000, totalHours: 5.3, fuelPerHour: "17.9 L/Jam" },
  ], [])

  const auditLogReportData = useMemo(() => [
    { id: 1, time: "2026-08-19 07:10:22", user: "superadmin", role: "ADMIN", action: "CREATE", module: "MASTER_EQUIPMENT", details: "Menambahkan unit life jacket EQ-005", status: "SUCCESS" },
    { id: 2, time: "2026-08-19 06:45:10", user: "superadmin", role: "ADMIN", action: "LOGIN", module: "AUTH", details: "Login operator dari IP 127.0.0.1", status: "SUCCESS" },
    { id: 3, time: "2026-08-18 16:30:00", user: "kasir1", role: "KASIR", action: "PAYMENT_PROCESS", module: "TRANSACTION", details: "Transaksi TRX-20260818-002 berhasil dibayar via Transfer BCA", status: "SUCCESS" },
  ], [])

  return (
    <div className="space-y-6">
      {/* REST API Status Alert */}
      <Alert variant="info" className="border-sky-500/30 bg-sky-500/10 text-sky-950 dark:text-sky-200">
        <Info className="size-5 text-sky-600 dark:text-sky-400" />
        <div>
          <AlertTitle className="font-semibold text-sky-900 dark:text-sky-100">
            Status Integrasi API: Mock Data Mode
          </AlertTitle>
          <AlertDescription className="text-sky-800 dark:text-sky-300">
            REST API untuk Modul Reporting Eksekutif (<code className="font-mono text-xs">/api/backoffice/reports/*</code>) belum dibuat di server Golang backend. Halaman ini dibangun sesuai arsitektur spesifikasi teknis TSD v0.1 (Section 5.1 s/d 5.6).
          </AlertDescription>
        </div>
      </Alert>

      {/* Hero Header */}
      <div className={sectionHeroClass}>
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-orange-500">EXECUTIVE REPORTING</p>
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Laporan & Audit Operasional</h1>
            <p className="text-muted-foreground">
              Rekapitulasi transaksi sewa, pendapatan kasir, utilisasi armada jetski, dan audit activity log.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" className="gap-2">
              <Printer className="size-4" /> Cetak Rekap
            </Button>
            <Button className="bg-orange-500 text-white hover:bg-orange-600 gap-2">
              <DownloadSimple className="size-4" weight="bold" /> Export Excel / CSV
            </Button>
          </div>
        </div>
      </div>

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
            <Button variant="secondary" size="sm">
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
            <CardHeader className="border-b border-border/80">
              <CardTitle className="text-base font-semibold text-foreground">
                Laporan Rekapitulasi Booking & Reservasi Sewa
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Kode Booking</TableHead>
                    <TableHead>Nama Pelanggan</TableHead>
                    <TableHead>Unit Jetski</TableHead>
                    <TableHead>Tanggal Sewa</TableHead>
                    <TableHead className="text-center">Durasi (Menit)</TableHead>
                    <TableHead className="text-right">Total Nilai</TableHead>
                    <TableHead className="text-center">Status Sewa</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bookingReportData.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-mono text-xs font-semibold text-orange-600 dark:text-orange-400">
                        {item.code}
                      </TableCell>
                      <TableCell className="font-medium text-foreground">{item.customer}</TableCell>
                      <TableCell>{item.jetski}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{item.date}</TableCell>
                      <TableCell className="text-center font-semibold">{item.duration} Min</TableCell>
                      <TableCell className="text-right font-bold text-foreground">{formatRupiah(item.amount)}</TableCell>
                      <TableCell className="text-center">
                        <StatusBadge status={item.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Revenue Report */}
        <TabsContent value="revenue" className="space-y-4">
          <Card className={sectionCardClass}>
            <CardHeader className="border-b border-border/80">
              <CardTitle className="text-base font-semibold text-foreground">
                Laporan Rekapitulasi Pendapatan & Metode Pembayaran Kasir
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Kode Transaksi</TableHead>
                    <TableHead>Waktu</TableHead>
                    <TableHead>Metode Pembayaran</TableHead>
                    <TableHead>Petugas Kasir</TableHead>
                    <TableHead className="text-right">Subtotal</TableHead>
                    <TableHead className="text-right">Diskon</TableHead>
                    <TableHead className="text-right">Net Revenue</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {revenueReportData.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-mono text-xs font-semibold text-orange-600 dark:text-orange-400">
                        {item.code}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{item.time}</TableCell>
                      <TableCell className="font-medium text-foreground">{item.method}</TableCell>
                      <TableCell className="text-xs text-muted-foreground">{item.cashier}</TableCell>
                      <TableCell className="text-right">{formatRupiah(item.subtotal)}</TableCell>
                      <TableCell className="text-right text-rose-500">-{formatRupiah(item.discount)}</TableCell>
                      <TableCell className="text-right font-bold text-emerald-600 dark:text-emerald-400">
                        {formatRupiah(item.total)}
                      </TableCell>
                    </TableRow>
                  ))}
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
                    <TableHead className="text-center">Total Sesi Trip</TableHead>
                    <TableHead className="text-center">Total Durasi Sewa</TableHead>
                    <TableHead className="text-center">Delta Hour Meter</TableHead>
                    <TableHead className="text-right">Kontribusi Revenue</TableHead>
                    <TableHead className="text-center">Kondisi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {utilizationReportData.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-mono text-xs font-semibold text-orange-600 dark:text-orange-400">
                        {item.code}
                      </TableCell>
                      <TableCell className="font-medium text-foreground">{item.name}</TableCell>
                      <TableCell className="text-center font-semibold">{item.totalTrips} Trip</TableCell>
                      <TableCell className="text-center">{item.totalMinutes} Menit</TableCell>
                      <TableCell className="text-center font-mono text-xs">{item.hourMeterDelta} Jam</TableCell>
                      <TableCell className="text-right font-bold text-foreground">
                        {formatRupiah(item.revenue)}
                      </TableCell>
                      <TableCell className="text-center">
                        <StatusBadge status={item.status} />
                      </TableCell>
                    </TableRow>
                  ))}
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
                    <TableHead>Armada Jetski</TableHead>
                    <TableHead className="text-center">Total Liter BBM</TableHead>
                    <TableHead className="text-right">Total Biaya Pembelian</TableHead>
                    <TableHead className="text-center">Total Jam Mesin</TableHead>
                    <TableHead className="text-center">Rasio Konsumsi / Jam</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {fuelReportData.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-medium text-foreground">{item.jetski}</TableCell>
                      <TableCell className="text-center font-bold text-foreground">{item.totalLiters} L</TableCell>
                      <TableCell className="text-right font-semibold text-emerald-600 dark:text-emerald-400">
                        {formatRupiah(item.totalCost)}
                      </TableCell>
                      <TableCell className="text-center font-mono text-xs">{item.totalHours} Jam</TableCell>
                      <TableCell className="text-center">
                        <span className="rounded-md bg-orange-500/10 px-2 py-0.5 font-mono text-xs font-semibold text-orange-600 dark:text-orange-400">
                          {item.fuelPerHour}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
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
                    <TableHead>Pengguna / Operator</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Aktivitas (Action)</TableHead>
                    <TableHead>Modul</TableHead>
                    <TableHead>Rincian Log</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {auditLogReportData.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell className="font-mono text-xs text-muted-foreground">{item.time}</TableCell>
                      <TableCell className="font-medium text-foreground">{item.user}</TableCell>
                      <TableCell>
                        <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                          {item.role}
                        </span>
                      </TableCell>
                      <TableCell className="font-mono text-xs font-semibold text-orange-600 dark:text-orange-400">
                        {item.action}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{item.module}</TableCell>
                      <TableCell className="text-xs text-muted-foreground max-w-xs truncate">{item.details}</TableCell>
                      <TableCell className="text-center">
                        <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                          {item.status}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
