"use client"

import {
  ArrowClockwise,
  CheckCircle,
  Clock,
  CreditCard,
  CurrencyCircleDollar,
  HandCoins,
  Percent,
  Receipt,
  User,
  WarningCircle,
} from "@phosphor-icons/react"
import { type FormEvent, useEffect, useMemo, useState } from "react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
import { PermissionGate } from "@/components/permission-gate"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { ColumnDef, DataTable } from "@/components/ui/data-table"
import {
  ApiError,
  createPayment,
  getBookings,
  getPaymentMethods,
  getPayments,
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

export function computeBookingPaymentBreakdown(b: Booking) {
  const validPayments = b.payments?.filter((p) => p.status !== "VOID" && p.status !== "REFUNDED") || []
  const paid = validPayments.reduce((sum, p) => sum + p.amount, 0) || b.order?.paid_amount || 0
  const grandTotal = b.grand_total || 0
  const balance = Math.max(0, grandTotal - paid)
  const halfDp = Math.round(grandTotal * 0.5)

  let statusText = "BELUM BAYAR"
  let badgeTone = "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30"

  if (paid >= grandTotal && grandTotal > 0) {
    statusText = "LUNAS"
    badgeTone = "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
  } else if (paid > 0 || b.status === "PAYMENT") {
    statusText = `DP/SEBAGIAN (${formatRupiah(paid)})`
    badgeTone = "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30"
  }

  return {
    grandTotal,
    paidAmount: paid,
    balanceAmount: balance,
    halfDpAmount: halfDp,
    statusText,
    badgeTone,
    isFullyPaid: balance <= 0 && grandTotal > 0,
    isPartial: paid > 0 && balance > 0,
    isUnpaid: paid === 0,
    canPayDp: balance > 0,
  }
}

export default function PembayaranPage() {
  const [payments, setPayments] = useState<Payment[]>([])
  const [pendingBookings, setPendingBookings] = useState<Booking[]>([])
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([])
  const [selectedBookingId, setSelectedBookingId] = useState<string>("")
  const [selectedMethodId, setSelectedMethodId] = useState<string>("")
  const [paymentType, setPaymentType] = useState<"FULL" | "DP" | "CUSTOM">("FULL")
  const [customAmount, setCustomAmount] = useState<string>("")
  const [refNumber, setRefNumber] = useState<string>("")
  const [payNotes, setPayNotes] = useState<string>("")

  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string>("")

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
        const openBookings = bookingList.filter((b) => b.status !== "CANCELLED")
        setPendingBookings(openBookings)

        const unpaidBookings = openBookings.filter((b) => !computeBookingPaymentBreakdown(b).isFullyPaid)

        // Check if there is a booking_id in URL params
        const urlParams = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null
        const paramBookingId = urlParams?.get("booking_id")

        if (paramBookingId) {
          const match = unpaidBookings.find((b) => String(b.booking_id) === paramBookingId)
          if (match) {
            setSelectedBookingId(paramBookingId)
          }
        } else if (unpaidBookings.length > 0 && !selectedBookingId) {
          const first = unpaidBookings[0]
          setSelectedBookingId(String(first.booking_id))
        }

        setPaymentMethods(methodList)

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

  const selectedBreakdown = useMemo(() => {
    if (!selectedBooking) return null
    return computeBookingPaymentBreakdown(selectedBooking)
  }, [selectedBooking])

  // Automatically reset paymentType to FULL if DP is already paid or not applicable
  useEffect(() => {
    if (selectedBreakdown && !selectedBreakdown.canPayDp) {
      setPaymentType("FULL")
    }
  }, [selectedBreakdown])

  function handleSelectBooking(bId: string) {
    setSelectedBookingId(bId)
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

    if (selectedBreakdown?.isFullyPaid) {
      toast.error("Booking ini sudah lunas. Tidak ada sisa tagihan.")
      return
    }

    let explicitAmount: number | undefined = undefined

    if (paymentType === "CUSTOM") {
      const parsed = Number(customAmount)
      if (isNaN(parsed) || parsed < 0) {
        toast.error("Nominal DP tidak boleh negatif.")
        return
      }
      if (parsed > (selectedBreakdown?.balanceAmount || 0)) {
        toast.error(`Nominal pembayaran tidak boleh melebihi sisa tagihan (${formatRupiah(selectedBreakdown?.balanceAmount || 0)}).`)
        return
      }
      if (parsed === 0) {
        toast.info("DP bernilai Rp 0 dicatat (tanpa tagihan uang masuk saat ini).")
        // Booking tetap bisa di-confirm/proses
      }
      explicitAmount = parsed
    }

    setIsSubmitting(true)
    try {
      await createPayment({
        booking_id: Number(selectedBookingId),
        payment_method_id: Number(selectedMethodId),
        payment_type: paymentType,
        amount: explicitAmount,
        reference_number: refNumber || undefined,
        notes: payNotes || undefined,
      })

      const successMsg =
        paymentType === "FULL"
          ? "Pembayaran Pelunasan (100%) berhasil dicatat!"
          : paymentType === "DP"
          ? "Pembayaran DP (50%) berhasil dicatat!"
          : `Pembayaran DP (${formatRupiah(explicitAmount ?? 0)}) berhasil dicatat!`

      toast.success(successMsg)
      setRefNumber("")
      setPayNotes("")
      setCustomAmount("")
      loadData()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal memproses pembayaran."
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Summary statistics
  const stats = useMemo(() => {
    const validPayments = payments.filter((p) => p.status !== "VOID" && p.status !== "REFUNDED")
    const totalCollected = validPayments.reduce((sum, p) => sum + p.amount, 0)
    const paidBookingsCount = pendingBookings.filter((b) => {
      const breakdown = computeBookingPaymentBreakdown(b)
      return breakdown.isFullyPaid
    }).length
    const unsettledBookings = pendingBookings.filter((b) => {
      const breakdown = computeBookingPaymentBreakdown(b)
      return breakdown.isPartial && breakdown.balanceAmount > 0
    })
    return {
      totalCollected,
      totalTx: validPayments.length,
      paidBookingsCount,
      unsettledCount: unsettledBookings.length,
    }
  }, [payments, pendingBookings])

  // Payment Table Columns
  const columns: ColumnDef<Payment>[] = [
    {
      key: "payment_number",
      header: "No. Payment",
      accessorKey: "payment_number",
      sortable: true,
      className: "font-mono text-xs font-semibold text-orange-600 dark:text-orange-400",
    },
    {
      key: "customer",
      header: "Customer / Booking",
      sortable: true,
      cell: (p) => {
        const customerName =
          p.booking?.customer?.customer_name ||
          p.order?.customer?.customer_name ||
          "Pelanggan"
        const bookingCode =
          p.booking?.booking_number || p.order?.order_number || "-"
        return (
          <div>
            <p className="font-medium text-xs text-foreground">{customerName}</p>
            <span className="font-mono text-[10px] text-muted-foreground">
              {bookingCode}
            </span>
          </div>
        )
      },
    },
    {
      key: "payment_method",
      header: "Metode",
      cell: (p) => (
        <span className="rounded bg-muted px-2 py-0.5 font-medium text-foreground text-xs">
          {p.payment_method?.payment_method_name || `Method #${p.payment_method_id}`}
        </span>
      ),
    },
    {
      key: "amount",
      header: "Nominal",
      accessorKey: "amount",
      sortable: true,
      align: "right",
      className: "font-mono font-semibold text-xs text-foreground",
      cell: (p) => formatRupiah(p.amount),
    },
    {
      key: "status",
      header: "Status",
      align: "center",
      cell: (p) => {
        const isVoid = p.status === "VOID"
        return (
          <Badge
            className={cn(
              "border-none text-[10px]",
              isVoid
                ? "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                : "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
            )}
          >
            {p.status}
          </Badge>
        )
      },
    },
    {
      key: "payment_date",
      header: "Waktu",
      sortable: true,
      className: "text-[11px] text-muted-foreground",
      cell: (p) =>
        p.payment_date
          ? new Date(p.payment_date).toLocaleTimeString("id-ID", {
              hour: "2-digit",
              minute: "2-digit",
            })
          : "-",
    },
  ]

  return (
    <div className="space-y-6">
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
              Pilih opsi pembayaran (Bayar Lunas 100% atau DP 50%). Nominal dihitung secara otomatis oleh sistem server.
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
              Segarkan Data
            </Button>
          </div>
        </div>
      </div>

      {error ? (
        <Alert variant="destructive">
          <WarningCircle className="size-5" weight="fill" />
          <AlertTitle>Gagal Memuat Data Pembayaran</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* Standardized Metric Cards */}
      <MetricCardGrid cols={4}>
        <MetricCard
          title="Total Penerimaan Kas"
          value={formatRupiah(stats.totalCollected)}
          description="Pembayaran berhasil terdata"
          tone="emerald"
          icon={<CurrencyCircleDollar className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Menunggu Pelunasan Sisa"
          value={stats.unsettledCount}
          description="Booking DP belum lunas"
          tone="amber"
          icon={<HandCoins className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Booking Telah Lunas"
          value={stats.paidBookingsCount}
          description="Reservasi 100% lunas"
          tone="emerald"
          icon={<CheckCircle className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Total Transaksi Sukses"
          value={stats.totalTx}
          description="Struk pembayaran valid"
          tone="sky"
          icon={<Receipt className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
      </MetricCardGrid>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_1.9fr]">
        {/* Payment Processing Form */}
        <Card className={cn(sectionCardClass, "border-orange-500/60")}>
          <CardHeader className="border-b border-border/80 pb-4">
            <CardTitle className="flex items-center gap-2">
              <CreditCard className="size-5 text-orange-500" />
              <span>Proses Pembayaran POS</span>
            </CardTitle>
          </CardHeader>

          <CardContent className="space-y-4 pt-5">
            {/* Booking Selector */}
            <div>
              <label className="text-xs font-semibold text-muted-foreground">Pilih Reservasi / Pelanggan *</label>
              <Select value={selectedBookingId} onValueChange={(val) => val && handleSelectBooking(val)}>
                <SelectTrigger className="mt-1.5" aria-label="Pilih booking">
                  <SelectValue placeholder="Pilih Booking Aktif" />
                </SelectTrigger>
                <SelectContent>
                  {pendingBookings
                    .filter((b) => !computeBookingPaymentBreakdown(b).isFullyPaid)
                    .map((b) => {
                      return (
                        <SelectItem key={b.booking_id} value={String(b.booking_id)}>
                          {b.booking_number} — {b.customer?.customer_name || "Tamu"}
                        </SelectItem>
                      )
                  })}
                </SelectContent>
              </Select>
            </div>

            {selectedBooking && selectedBreakdown ? (
              <div className="rounded-xl border border-orange-300/70 bg-orange-50/70 p-4 dark:border-orange-700/60 dark:bg-orange-950/40 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-base font-bold text-foreground">
                      {selectedBooking.customer?.customer_name || "Pelanggan"}
                    </p>
                    <p className="text-xs text-muted-foreground font-mono">
                      {selectedBooking.booking_number} · Tanggal {selectedBooking.booking_date}
                    </p>
                  </div>
                  <Badge className={cn("border font-semibold text-xs", selectedBreakdown.badgeTone)}>
                    {selectedBreakdown.statusText}
                  </Badge>
                </div>

                {/* Sesi info unit / ringkasan booking */}
                <div className="space-y-1 text-xs text-muted-foreground pt-1">
                  <p>Durasi: <strong className="text-foreground">{selectedBooking.duration_minutes} Menit</strong></p>
                  <p>
                    Armada Dipesan:{" "}
                    <strong className="text-foreground">
                      {selectedBooking.details?.reduce((s, d) => s + (d.quantity || 1), 0) || 1} Unit Jetski
                    </strong>
                    {" "}({selectedBooking.details?.[0]?.rate_name_snapshot || selectedBooking.details?.[0]?.jetski_rate?.rate_name || "Paket Trip"})
                  </p>
                </div>

                <div className="my-2 h-px bg-orange-200 dark:bg-orange-700/60" />

                {/* Financial Breakdown / Rincian Biaya Item & Diskon */}
                <div className="space-y-1.5 text-xs">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400">
                    Rincian Item Tagihan:
                  </p>

                  {/* 1. Paket Jetski */}
                  {selectedBooking.details?.map((d, dIdx) => (
                    <div key={dIdx} className="flex justify-between text-muted-foreground">
                      <span>
                        • Sewa Jetski ({d.quantity || 1} unit × {d.rate_name_snapshot || d.jetski_rate?.rate_name || "Paket"}):
                      </span>
                      <span className="font-mono font-medium text-foreground">
                        {formatRupiah(d.subtotal || ((d.unit_price || 0) * (d.quantity || 1)))}
                      </span>
                    </div>
                  ))}

                  {/* 2. Parasailing */}
                  {selectedBooking.parasailing_price > 0 || selectedBooking.parasailing_rate ? (
                    <div className="flex justify-between text-sky-600 dark:text-sky-400">
                      <span>• Parasailing ({selectedBooking.parasailing_rate?.rate_name || "Paket"}):</span>
                      <span className="font-mono font-medium">{formatRupiah(selectedBooking.parasailing_price)}</span>
                    </div>
                  ) : null}

                  {/* 3. Drone */}
                  {selectedBooking.drone_price > 0 || selectedBooking.drone_rate ? (
                    <div className="flex justify-between text-purple-600 dark:text-purple-400">
                      <span>• Drone ({selectedBooking.drone_rate?.rate_name || "Dokumentasi"}):</span>
                      <span className="font-mono font-medium">{formatRupiah(selectedBooking.drone_price)}</span>
                    </div>
                  ) : null}

                  {/* 4. Biaya Tambahan */}
                  {(selectedBooking.additional_fee ?? 0) > 0 ? (
                    <div className="flex justify-between text-amber-600 dark:text-amber-400">
                      <span>• Biaya Tambahan {selectedBooking.additional_fee_note ? `(${selectedBooking.additional_fee_note})` : ""}:</span>
                      <span className="font-mono font-medium">{formatRupiah(selectedBooking.additional_fee ?? 0)}</span>
                    </div>
                  ) : null}

                  {/* Subtotal & Diskon (Jika ada) */}
                  {(selectedBooking.discount_amount ?? 0) > 0 ? (
                    <>
                      <div className="flex justify-between text-muted-foreground border-t border-orange-200/60 dark:border-orange-800/60 pt-1">
                        <span>Subtotal:</span>
                        <span className="font-mono font-medium">
                          {formatRupiah(selectedBooking.subtotal || (selectedBreakdown.grandTotal + (selectedBooking.discount_amount ?? 0)))}
                        </span>
                      </div>
                      <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                        <span>
                          • Diskon {(selectedBooking.discount_percent ?? 0) > 0 ? `(${selectedBooking.discount_percent}%)` : ""}:
                        </span>
                        <span className="font-mono">- {formatRupiah(selectedBooking.discount_amount ?? 0)}</span>
                      </div>
                    </>
                  ) : null}

                  <div className="flex justify-between text-muted-foreground border-t border-orange-200/80 dark:border-orange-800/80 pt-1">
                    <span className="font-semibold text-foreground">Total Tagihan (Grand Total):</span>
                    <span className="font-mono font-bold text-foreground">{formatRupiah(selectedBreakdown.grandTotal)}</span>
                  </div>

                  {selectedBreakdown.paidAmount > 0 ? (
                    <div className="flex justify-between text-muted-foreground">
                      <span>Sudah Dibayar (DP/Masuk):</span>
                      <span className="font-mono font-medium text-emerald-600 dark:text-emerald-400">
                        - {formatRupiah(selectedBreakdown.paidAmount)}
                      </span>
                    </div>
                  ) : null}

                  <div className="flex items-center justify-between pt-1.5 border-t-2 border-orange-300 dark:border-orange-700">
                    <span className="font-bold text-foreground uppercase tracking-wide">SISA TAGIHAN:</span>
                    <span className="text-xl font-bold font-mono text-orange-600 dark:text-orange-400">
                      {formatRupiah(selectedBreakdown.balanceAmount)}
                    </span>
                  </div>
                </div>
              </div>
            ) : null}

            <form onSubmit={handleProcessPayment} className="space-y-4">
              {/* Opsi Pembayaran: Lunas / DP 50% / DP Bebas */}
              <div>
                <label className="text-xs font-semibold text-muted-foreground block mb-2">
                  Pilih Skema Pembayaran *
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {/* Opsi FULL */}
                  <button
                    type="button"
                    onClick={() => setPaymentType("FULL")}
                    className={cn(
                      "flex flex-col items-start p-2.5 rounded-xl border text-left transition-all",
                      paymentType === "FULL"
                        ? "border-orange-500 bg-orange-500/10 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 ring-2 ring-orange-500/20"
                        : "border-border bg-card hover:bg-muted/50 text-foreground"
                    )}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-[11px] font-bold uppercase">
                        {selectedBreakdown?.isPartial ? "Pelunasan" : "Lunas 100%"}
                      </span>
                      <CheckCircle className={cn("size-3.5", paymentType === "FULL" ? "text-orange-500" : "text-muted-foreground opacity-30")} weight="fill" />
                    </div>
                    <span className="text-xs font-bold font-mono mt-1 text-foreground">
                      {selectedBreakdown ? formatRupiah(selectedBreakdown.balanceAmount) : "Rp 0"}
                    </span>
                    <span className="text-[10px] text-muted-foreground mt-0.5">
                      {selectedBreakdown?.isPartial ? "Sisa s/d 100%" : "Seluruh tagihan"}
                    </span>
                  </button>

                  {/* Opsi DP (50%) */}
                  <button
                    type="button"
                    disabled={!selectedBreakdown?.canPayDp}
                    onClick={() => setPaymentType("DP")}
                    className={cn(
                      "flex flex-col items-start p-2.5 rounded-xl border text-left transition-all",
                      paymentType === "DP"
                        ? "border-sky-500 bg-sky-500/10 dark:bg-sky-950/40 text-sky-600 dark:text-sky-400 ring-2 ring-sky-500/20"
                        : "border-border bg-card hover:bg-muted/50 text-foreground",
                      !selectedBreakdown?.canPayDp && "opacity-40 cursor-not-allowed"
                    )}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-[11px] font-bold uppercase">DP 50%</span>
                      <Percent className={cn("size-3.5", paymentType === "DP" ? "text-sky-500" : "text-muted-foreground opacity-30")} weight="bold" />
                    </div>
                    <span className="text-xs font-bold font-mono mt-1 text-foreground">
                      {selectedBreakdown ? formatRupiah(selectedBreakdown.halfDpAmount) : "Rp 0"}
                    </span>
                    <span className="text-[10px] text-muted-foreground mt-0.5">
                      Setengah tagihan
                    </span>
                  </button>

                  {/* Opsi DP Custom (Nominal Bebas) */}
                  <button
                    type="button"
                    disabled={!selectedBreakdown?.canPayDp}
                    onClick={() => setPaymentType("CUSTOM")}
                    className={cn(
                      "flex flex-col items-start p-2.5 rounded-xl border text-left transition-all",
                      paymentType === "CUSTOM"
                        ? "border-purple-500 bg-purple-500/10 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 ring-2 ring-purple-500/20"
                        : "border-border bg-card hover:bg-muted/50 text-foreground",
                      !selectedBreakdown?.canPayDp && "opacity-40 cursor-not-allowed"
                    )}
                  >
                    <div className="flex items-center justify-between w-full">
                      <span className="text-[11px] font-bold uppercase">DP Bebas</span>
                      <HandCoins className={cn("size-3.5", paymentType === "CUSTOM" ? "text-purple-500" : "text-muted-foreground opacity-30")} weight="bold" />
                    </div>
                    <span className="text-xs font-bold font-mono mt-1 text-foreground">
                      {customAmount ? formatRupiah(Number(customAmount) || 0) : "Rp Kustom"}
                    </span>
                    <span className="text-[10px] text-muted-foreground mt-0.5">
                      Bebas (0 s/d &lt; Total)
                    </span>
                  </button>
                </div>

                {/* Input Khusus DP Bebas jika dipilih */}
                {paymentType === "CUSTOM" ? (
                  <div className="mt-3 p-3 rounded-xl border border-purple-500/30 bg-purple-500/5 space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <label className="font-semibold text-purple-600 dark:text-purple-400 flex items-center gap-1">
                        <HandCoins className="size-4" /> Masukkan Nominal DP Yang Dibayarkan (Rp)
                      </label>
                      <span className="text-muted-foreground text-[11px]">
                        Maks: {formatRupiah(selectedBreakdown?.balanceAmount || 0)}
                      </span>
                    </div>
                    <Input
                      type="number"
                      min="0"
                      max={selectedBreakdown?.balanceAmount || 0}
                      step="1000"
                      placeholder="0 (misal: 200000 atau boleh 0)"
                      value={customAmount}
                      onChange={(e) => setCustomAmount(e.target.value)}
                      className="font-mono text-sm font-bold bg-background"
                      required={paymentType === "CUSTOM"}
                    />
                    <p className="text-[11px] text-muted-foreground">
                      * Nominal DP boleh berapa saja yang disetujui bersama customer (boleh 0 jika belum ada titipan uang tunai/transfer).
                    </p>
                  </div>
                ) : null}
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground">Metode Pembayaran *</label>
                <Select value={selectedMethodId} onValueChange={(val) => setSelectedMethodId(val ?? "")}>
                  <SelectTrigger className="mt-1.5">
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
                <label className="text-xs font-semibold text-muted-foreground">No. Referensi / EDC / QRIS ID</label>
                <Input
                  value={refNumber}
                  onChange={(e) => setRefNumber(e.target.value)}
                  placeholder="contoh: TRF-BCA-984128 / QRIS-8821"
                  className="mt-1.5"
                />
              </div>

              <div>
                <label className="text-xs font-semibold text-muted-foreground">Catatan Tambahan</label>
                <Input
                  value={payNotes}
                  onChange={(e) => setPayNotes(e.target.value)}
                  placeholder="Keterangan kasir"
                  className="mt-1.5"
                />
              </div>

              <PermissionGate permission="PAYMENT_MANAGE">
                <Button
                  type="submit"
                  disabled={isSubmitting || !selectedBooking || selectedBreakdown?.isFullyPaid}
                  className="w-full bg-orange-500 text-white hover:bg-orange-600 gap-2 mt-3 font-semibold"
                >
                  {isSubmitting ? <Spinner className="size-4" /> : <CurrencyCircleDollar className="size-5" weight="bold" />}
                  {paymentType === "FULL"
                    ? "Proses Pembayaran Pelunasan"
                    : paymentType === "DP"
                    ? "Proses Pembayaran DP 50%"
                    : `Proses Pembayaran DP (${formatRupiah(Number(customAmount) || 0)})`}
                </Button>
              </PermissionGate>
            </form>
          </CardContent>
        </Card>

        {/* Payment History DataTable */}
        <DataTable
          title="Riwayat Transaksi Pembayaran"
          icon={<Receipt className="size-5 text-orange-500" />}
          columns={columns}
          data={payments}
          isLoading={isLoading}
          showDateFilter
          dateKey="payment_date"
          searchPlaceholder="Cari nomor payment, pelanggan, atau booking..."
          searchableKey={(p) =>
            `${p.payment_number} ${p.booking?.customer?.customer_name || ""} ${p.order?.customer?.customer_name || ""} ${p.booking?.booking_number || ""} ${p.order?.order_number || ""} ${p.payment_method?.payment_method_name || ""}`
          }
          className="border-blue-500/45"
        />
      </div>
    </div>
  )
}
