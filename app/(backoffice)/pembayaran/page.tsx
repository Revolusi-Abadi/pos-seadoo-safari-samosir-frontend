import { Receipt, Wallet } from "@phosphor-icons/react/dist/ssr"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { getPaymentResponse, formatRupiah } from "@/lib/mock-api"
import { cn } from "@/lib/utils"

function typeClass(type: "Lunas" | "Deposit" | "Cicilan" | "Pending") {
  if (type === "Lunas") return "bg-emerald-500/12 text-emerald-700"
  if (type === "Deposit") return "bg-amber-500/15 text-amber-700"
  if (type === "Cicilan") return "bg-blue-500/15 text-blue-700"
  return "bg-slate-300 text-slate-700"
}

export default function PembayaranPage() {
  const response = getPaymentResponse()
  const { data } = response

  return (
    <div className="space-y-5">
      <div className="rounded-3xl border bg-white p-6">
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500">KASIR OPERASIONAL</p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-slate-900">{data.title}</h1>
        <p className="text-slate-500">{data.subtitle}</p>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1fr_1.9fr]">
        <Card className="rounded-3xl">
          <CardHeader>
            <CardTitle>Proses Pembayaran</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="rounded-2xl border border-orange-200 bg-orange-50 p-4">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xl font-semibold text-slate-900">{data.activeBooking.customer}</p>
                  <p className="text-xs text-slate-500">Booking aktif · {data.activeBooking.bookingId}</p>
                </div>
                <Badge className="bg-emerald-500/15 text-emerald-700">AKTIF</Badge>
              </div>
              <div className="mt-3 space-y-1 text-sm">
                <p className="font-semibold text-slate-800">{data.activeBooking.unit}</p>
                <p className="text-slate-600">Tanggal: {data.activeBooking.date}</p>
                <p className="text-slate-600">Durasi: {data.activeBooking.durationHours} jam</p>
                <p className="text-slate-600">Harga sewa: {formatRupiah(data.activeBooking.totalPrice)}</p>
              </div>
              <div className="my-3 h-px bg-orange-200" />
              <div className="space-y-1 text-sm">
                <div className="flex items-center justify-between text-slate-600">
                  <span>Deposit sudah dibayar</span>
                  <span>{formatRupiah(data.activeBooking.paidDeposit)}</span>
                </div>
                <div className="flex items-center justify-between font-semibold text-orange-700">
                  <span>Sisa harus dibayar</span>
                  <span>{formatRupiah(data.activeBooking.remaining)}</span>
                </div>
                <div className="flex items-center justify-between text-slate-600">
                  <span>Denda keterlambatan</span>
                  <span>{formatRupiah(data.activeBooking.lateFee)}</span>
                </div>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-orange-200 pt-3">
                <span className="font-semibold text-slate-700">TOTAL</span>
                <span className="text-4xl leading-none font-bold text-orange-600">
                  {formatRupiah(data.activeBooking.remaining)}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <Button className="bg-slate-900 text-white hover:bg-slate-800">Lunas</Button>
              <Button variant="outline">Deposit</Button>
              <Button variant="outline">Cicilan</Button>
            </div>
          </CardContent>
        </Card>

        <Card className="rounded-3xl">
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <CardTitle>Riwayat Transaksi Hari Ini</CardTitle>
            <Badge className="bg-slate-100 text-slate-600">{data.todayLabel}</Badge>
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
                      <Badge className={cn("border-none", typeClass(tx.type))}>{tx.type}</Badge>
                    </TableCell>
                    <TableCell>{tx.time}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-2xl border-dashed">
        <CardContent className="flex flex-wrap items-center gap-4 pt-6 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1"><Wallet className="size-3.5" /> status: {response.status}</span>
          <span>code: {response.code}</span>
          <span>message: {response.message}</span>
          <span className="inline-flex items-center gap-1"><Receipt className="size-3.5" /> timestamp: {response.timestamp}</span>
        </CardContent>
      </Card>
    </div>
  )
}
