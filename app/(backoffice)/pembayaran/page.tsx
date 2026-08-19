import { Info } from "@phosphor-icons/react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { PermissionGate } from "@/components/permission-gate"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { getPaymentResponse, formatRupiah } from "@/lib/mock-api"
import {
  getStatusBadgeClass,
  sectionCardClass,
  sectionHeroClass,
} from "@/lib/ui-style"
import { cn } from "@/lib/utils"

export default function PembayaranPage() {
  const response = getPaymentResponse()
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
            REST API untuk Transaksi Pembayaran POS & Void/Refund (<code className="font-mono text-xs">/api/backoffice/payments</code>) belum dibuat di server backend. Halaman ini dibangun mengacu pada TSD v0.1 (Section 4.4 & 4.8).
          </AlertDescription>
        </div>
      </Alert>

      <div className={sectionHeroClass}>
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500">KASIR OPERASIONAL</p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">{data.title}</h1>
        <p className="text-muted-foreground">{data.subtitle}</p>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_1.9fr]">
        <Card className={cn(sectionCardClass, "border-orange-500/60")}>
          <CardHeader>
            <CardTitle>Proses Pembayaran</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-lg border border-orange-300/70 bg-orange-50/70 p-4 dark:border-orange-700 dark:bg-orange-950/40">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xl font-semibold text-foreground">{data.activeBooking.customer}</p>
                  <p className="text-xs text-muted-foreground">Booking aktif · {data.activeBooking.bookingId}</p>
                </div>
                <Badge className={cn("border-none", getStatusBadgeClass("AKTIF"))}>AKTIF</Badge>
              </div>
              <div className="mt-3 space-y-1 text-sm">
                <p className="font-semibold text-foreground">{data.activeBooking.unit}</p>
                <p className="text-muted-foreground">Tanggal: {data.activeBooking.date}</p>
                <p className="text-muted-foreground">Durasi: {data.activeBooking.durationHours} jam</p>
                <p className="text-muted-foreground">Harga sewa: {formatRupiah(data.activeBooking.totalPrice)}</p>
              </div>
              <div className="my-3 h-px bg-orange-200 dark:bg-orange-700" />
              <div className="space-y-1 text-sm">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Deposit sudah dibayar</span>
                  <span>{formatRupiah(data.activeBooking.paidDeposit)}</span>
                </div>
                <div className="flex items-center justify-between font-semibold text-orange-700 dark:text-orange-300">
                  <span>Sisa harus dibayar</span>
                  <span>{formatRupiah(data.activeBooking.remaining)}</span>
                </div>
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Denda keterlambatan</span>
                  <span>{formatRupiah(data.activeBooking.lateFee)}</span>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-orange-200 pt-3 dark:border-orange-700">
                <span className="font-semibold text-foreground">TOTAL</span>
                <span className="text-4xl leading-none font-bold text-orange-600">
                  {formatRupiah(data.activeBooking.remaining)}
                </span>
              </div>
            </div>

            <PermissionGate permission="PAYMENT_MANAGE">
              <div className="grid grid-cols-3 gap-2">
                <Button className="bg-primary text-primary-foreground hover:bg-primary/90">Lunas</Button>
                <Button variant="outline">Deposit</Button>
                <Button variant="outline">Cicilan</Button>
              </div>
            </PermissionGate>
          </CardContent>
        </Card>

        <Card className={cn(sectionCardClass, "border-blue-500/45")}>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <CardTitle>Riwayat Transaksi Hari Ini</CardTitle>
            <Badge className="bg-muted text-muted-foreground">{data.todayLabel}</Badge>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>No. Transaksi</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Unit</TableHead>
                  <TableHead>Jenis Bayar</TableHead>
                  <TableHead>Metode</TableHead>
                  <TableHead className="text-right">Jumlah</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Jam</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.transactions.map((tx) => (
                  <TableRow key={tx.id}>
                    <TableCell className="font-semibold text-orange-600">{tx.id}</TableCell>
                    <TableCell>{tx.customer}</TableCell>
                    <TableCell>{tx.unit}</TableCell>
                    <TableCell>{tx.type}</TableCell>
                    <TableCell>{tx.method}</TableCell>
                    <TableCell className="text-right font-semibold">{formatRupiah(tx.amount)}</TableCell>
                    <TableCell>
                      <Badge className={cn("border-none", getStatusBadgeClass(tx.type))}>{tx.type}</Badge>
                    </TableCell>
                    <TableCell>{tx.time}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

    </div>
  )
}
