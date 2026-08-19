"use client"

import {
  ArrowClockwise,
  CheckCircle,
  CreditCard,
  CurrencyCircleDollar,
  Receipt,
  WarningCircle,
  XCircle,
} from "@phosphor-icons/react"
import { type FormEvent, useEffect, useMemo, useState } from "react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { PermissionGate } from "@/components/permission-gate"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  ApiError,
  createPayment,
  getBookings,
  getPaymentMethods,
  getPayments,
  refundPayment,
  voidPayment,
  type Booking,
  type Payment,
  type PaymentMethod,
} from "@/lib/api-client"
import {
  getStatusBadgeClass,
  sectionCardClass,
  sectionHeroClass,
} from "@/lib/ui-style"
import { cn, formatRupiah } from "@/lib/utils"

export default function PembayaranPage() {
  const [payments, setPayments] = useState<Payment[]>([])
  const [pendingBookings, setPendingBookings] = useState<Booking[]>([])
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([])
  const [selectedBookingId, setSelectedBookingId] = useState<string>("")
  const [selectedMethodId, setSelectedMethodId] = useState<string>("")
  const [payAmount, setPayAmount] = useState<string>("0")
  const [refNumber, setRefNumber] = useState<string>("")
  const [payNotes, setPayNotes] = useState<string>("")

  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string>("")

  // Void/Refund Dialog States
  const [voidDialogOpen, setVoidDialogOpen] = useState(false)
  const [activePaymentForVoid, setActivePaymentForVoid] = useState<Payment | null>(null)
  const [voidReason, setVoidReason] = useState<string>("")

  function loadData() {
    setIsLoading(true)
    setError(null)

    Promise.all([
      getPayments(),
      getBookings(),
      getPaymentMethods(),
    ])
      .then(([paymentList, bookingList, methodList]) => {
        setPayments(paymentList)
        // Filter bookings that are not cancelled
        const openBookings = bookingList.filter((b) => b.status !== "CANCELLED")
        setPendingBookings(openBookings)
        setPaymentMethods(methodList)

        if (openBookings.length > 0 && !selectedBookingId) {
          const first = openBookings[0]
          setSelectedBookingId(String(first.booking_id))
          setPayAmount(String(first.grand_total))
        }

        if (methodList.length > 0 && !selectedMethodId) {
          const activeMethod = methodList.find((m) => m.is_active) ?? methodList[0]
          setSelectedMethodId(String(activeMethod.payment_method_id))
        }

        setLastUpdated(
          new Date().toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        )
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat data pembayaran."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  useEffect(() => {
    loadData()
  }, [])

  const selectedBooking = useMemo(() => {
    return pendingBookings.find((b) => String(b.booking_id) === selectedBookingId) ?? null
  }, [pendingBookings, selectedBookingId])

  function handleSelectBooking(bId: string) {
    setSelectedBookingId(bId)
    const found = pendingBookings.find((b) => String(b.booking_id) === bId)
    if (found) {
      setPayAmount(String(found.grand_total))
    }
  }

  async function handleProcessPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!selectedBookingId) {
      toast.error("Pilih reservasi/order yang akan dibayar.")
      return
    }
    if (!selectedMethodId) {
      toast.error("Pilih metode pembayaran.")
      return
    }

    const amountNum = Number(payAmount)
    if (isNaN(amountNum) || amountNum <= 0) {
      toast.error("Nominal pembayaran harus lebih dari 0.")
      return
    }

    setIsSubmitting(true)
    try {
      await createPayment({
        booking_id: Number(selectedBookingId),
        payment_method_id: Number(selectedMethodId),
        amount: amountNum,
        reference_number: refNumber || undefined,
        notes: payNotes || undefined,
      })

      toast.success("Pembayaran berhasil diproses dan struk siap dicetak!")
      setRefNumber("")
      setPayNotes("")
      loadData()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal memproses pembayaran."
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleOpenVoid(p: Payment) {
    setActivePaymentForVoid(p)
    setVoidReason("Pembatalan transaksi oleh kasir/supervisor")
    setVoidDialogOpen(true)
  }

  async function handleConfirmVoid(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!activePaymentForVoid) return

    setIsSubmitting(true)
    try {
      await voidPayment(activePaymentForVoid.payment_id, voidReason)
      toast.success(`Pembayaran ${activePaymentForVoid.payment_number} berhasil di-VOID.`)
      setVoidDialogOpen(false)
      loadData()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal membatalkan (VOID) pembayaran."
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-5">
      {/* Hero Header */}
      <div className={sectionHeroClass}>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">
              KASIR OPERASIONAL POS
            </p>
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">
              Kasir & Pembayaran
            </h1>
            <p className="text-muted-foreground">
              Proses pelunasan sewa, penerimaan DP/deposit, cetak struk pembayaran, dan otorisasi void.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={loadData}
              disabled={isLoading}
              className="gap-1.5"
            >
              <ArrowClockwise className={cn("size-4", isLoading && "animate-spin")} />
              Segarkan Transaksi
            </Button>
          </div>
        </div>
      </div>

      {error ? (
        <Alert variant="destructive">
          <WarningCircle className="size-5" weight="fill" />
          <AlertTitle>Gagal Memuat Kasir</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-4 xl:grid-cols-[1.1fr_1.9fr]">
        {/* Payment Processing Form */}
        <Card className={cn(sectionCardClass, "border-orange-500/60")}>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="size-5 text-orange-500" />
              <span>Proses Pembayaran POS</span>
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* Booking Selector */}
            <div>
              <label className="text-xs font-semibold text-muted-foreground">Pilih Reservasi / Pelanggan *</label>
              <Select value={selectedBookingId} onValueChange={(val) => val && handleSelectBooking(val)}>
                <SelectTrigger className="mt-1">
                  <SelectValue placeholder="Pilih Booking Aktif" />
                </SelectTrigger>
                <SelectContent>
                  {pendingBookings.map((b) => (
                    <SelectItem key={b.booking_id} value={String(b.booking_id)}>
                      {b.booking_number} — {b.customer?.customer_name || "Customer"} ({formatRupiah(b.grand_total)})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {selectedBooking ? (
              <div className="rounded-xl border border-orange-300/70 bg-orange-50/70 p-4 dark:border-orange-700 dark:bg-orange-950/40 space-y-2">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-lg font-bold text-foreground">
                      {selectedBooking.customer?.customer_name || "Pelanggan"}
                    </p>
                    <p className="text-xs text-muted-foreground font-mono">
                      {selectedBooking.booking_number} · Tanggal {selectedBooking.booking_date}
                    </p>
                  </div>
                  <Badge className={cn("border-none", getStatusBadgeClass(selectedBooking.status))}>
                    {selectedBooking.status}
                  </Badge>
                </div>

                <div className="space-y-1 text-xs text-muted-foreground pt-1">
                  <p>Durasi: {selectedBooking.duration_minutes} Menit</p>
                  <p>Unit: {selectedBooking.details?.map((d) => d.jetski?.jetski_name || d.jetski?.jetski_code || `Unit #${d.jetski_id}`).join(", ") || "-"}</p>
                </div>

                <div className="my-2 h-px bg-orange-200 dark:bg-orange-700" />

                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground">TOTAL HARGA:</span>
                  <span className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                    {formatRupiah(selectedBooking.grand_total)}
                  </span>
                </div>
              </div>
            ) : null}

            <form onSubmit={handleProcessPayment} className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-muted-foreground">Metode Pembayaran *</label>
                <Select value={selectedMethodId} onValueChange={(val) => setSelectedMethodId(val ?? "")}>
                  <SelectTrigger className="mt-1">
                    <SelectValue placeholder="Pilih Metode Pembayaran" />
                  </SelectTrigger>
                  <SelectContent>
                    {paymentMethods.filter((m) => m.is_active).map((m) => (
                      <SelectItem key={m.payment_method_id} value={String(m.payment_method_id)}>
                        {m.payment_method_name} ({m.payment_method_code})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground">Nominal Pembayaran (Rp) *</label>
                <Input
                  type="number"
                  min="1"
                  step="1000"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  className="mt-1"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => selectedBooking && setPayAmount(String(selectedBooking.grand_total))}
                  className="text-xs"
                >
                  Bayar Lunas (100%)
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => selectedBooking && setPayAmount(String(Math.round(selectedBooking.grand_total * 0.5)))}
                  className="text-xs"
                >
                  Bayar DP 50%
                </Button>
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground">No. Referensi / EDC / QRIS ID</label>
                <Input
                  value={refNumber}
                  onChange={(e) => setRefNumber(e.target.value)}
                  placeholder="contoh: TRF-BCA-984128"
                  className="mt-1"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground">Catatan Tambahan</label>
                <Input
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  placeholder="Keterangan kasir"
                  className="mt-1"
                />
              </div>

              <PermissionGate permission="PAYMENT_MANAGE">
                <Button
                  type="submit"
                  disabled={isSubmitting || !selectedBooking}
                  className="w-full bg-orange-500 text-white hover:bg-orange-600 gap-2 mt-2"
                >
                  {isSubmitting ? <Spinner className="size-4" /> : <CurrencyCircleDollar className="size-5" weight="bold" />}
                  Proses Pembayaran & Cetak Struk
                </Button>
              </PermissionGate>
            </form>
          </CardContent>
        </Card>

        {/* Payment History Table */}
        <Card className={cn(sectionCardClass, "border-blue-500/45")}>
          <CardHeader className="flex flex-row items-center justify-between gap-3">
            <div>
              <CardTitle>Riwayat Transaksi Pembayaran</CardTitle>
              <p className="text-xs text-muted-foreground">
                Menampilkan {payments.length} transaksi pembayaran terdata di sistem
              </p>
            </div>
            <Badge className="bg-muted text-muted-foreground">
              {lastUpdated ? `Diperbarui ${lastUpdated}` : "Live API"}
            </Badge>
          </CardHeader>

          <CardContent>
            <div className="rounded-xl border border-border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>No. Payment</TableHead>
                    <TableHead>Customer / Booking</TableHead>
                    <TableHead>Metode</TableHead>
                    <TableHead className="text-right">Nominal</TableHead>
                    <TableHead className="text-center">Status</TableHead>
                    <TableHead>Waktu</TableHead>
                    <TableHead className="text-center">Aksi</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading && payments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                        Memuat riwayat pembayaran...
                      </TableCell>
                    </TableRow>
                  ) : payments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="h-32 text-center text-muted-foreground">
                        Belum ada transaksi pembayaran yang dicatat.
                      </TableCell>
                    </TableRow>
                  ) : (
                    payments.map((p) => {
                      const customerName = p.booking?.customer?.customer_name || p.order?.customer?.customer_name || "Pelanggan"
                      const bookingCode = p.booking?.booking_number || p.order?.order_number || "-"
                      const isVoid = p.status === "VOID"

                      return (
                        <TableRow key={p.payment_id}>
                          <TableCell className="font-mono text-xs font-semibold text-orange-600 dark:text-orange-400">
                            {p.payment_number}
                          </TableCell>
                          <TableCell>
                            <p className="font-medium text-xs text-foreground">{customerName}</p>
                            <span className="font-mono text-[10px] text-muted-foreground">{bookingCode}</span>
                          </TableCell>
                          <TableCell className="text-xs">
                            {p.payment_method?.payment_method_name || "Unknown Method"}
                          </TableCell>
                          <TableCell className="text-right font-bold text-xs">
                            {formatRupiah(p.amount)}
                          </TableCell>
                          <TableCell className="text-center">
                            <span className={cn(
                              "rounded-md px-2 py-0.5 text-[10px] font-bold",
                              p.status === "POSTED"
                                ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                : "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                            )}>
                              {p.status}
                            </span>
                          </TableCell>
                          <TableCell className="text-[11px] text-muted-foreground">
                            {new Date(p.payment_date).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
                          </TableCell>
                          <TableCell className="text-center">
                            {!isVoid && (
                              <PermissionGate permission="AUTH_VOID">
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleOpenVoid(p)}
                                  className="h-7 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                                >
                                  Void
                                </Button>
                              </PermissionGate>
                            )}
                          </TableCell>
                        </TableRow>
                      )
                    })
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Void Dialog */}
      <Dialog open={voidDialogOpen} onOpenChange={setVoidDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="text-rose-600">Otorisasi VOID Pembayaran</DialogTitle>
            <DialogDescription>
              Pembayaran {activePaymentForVoid?.payment_number} ({formatRupiah(activePaymentForVoid?.amount || 0)}) akan dibatalkan. Tindakan ini tercatat di activity log.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleConfirmVoid} className="space-y-4">
            <Field>
              <FieldLabel htmlFor="void_reason">Alasan Pembatalan (Wajib) *</FieldLabel>
              <Input
                id="void_reason"
                value={voidReason}
                onChange={(e) => setVoidReason(e.target.value)}
                placeholder="contoh: Salah nominal input / salah metode bayar"
                required
              />
            </Field>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setVoidDialogOpen(false)}>
                Kembali
              </Button>
              <Button type="submit" disabled={isSubmitting} className="bg-rose-600 text-white hover:bg-rose-700">
                {isSubmitting ? <Spinner className="size-4 mr-1.5" /> : <XCircle className="size-4 mr-1.5" />}
                Konfirmasi VOID
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
