"use client"

import {
  AirplaneTilt,
  ArrowClockwise,
  Check,
  CheckCircle,
  Clock,
  CreditCard,
  CurrencyCircleDollar,
  HandCoins,
  Minus,
  NotePencil,
  Parachute,
  Percent,
  Plus,
  Receipt,
  Sparkle,
  SplitHorizontal,
  Tag,
  Trash,
  User,
  WarningCircle,
  X,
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
  getDroneRates,
  getJetskiRates,
  getParasailingRates,
  getPaymentMethods,
  getPayments,
  updateBooking,
  type Booking,
  type DroneRate,
  type JetskiRate,
  type ParasailingRate,
  type Payment,
  type PaymentMethod,
} from "@/lib/api-client"
import {
  sectionCardClass,
  sectionHeroClass,
} from "@/lib/ui-style"
import { cn, formatRupiah, formatWibDate, formatWibTime } from "@/lib/utils"

export type BookingPaymentRow = {
  booking_id: number
  booking_number: string
  booking_date?: string | null
  start_time: string
  end_time: string
  duration_minutes: number
  customer_name: string
  phone_number?: string | null
  grand_total: number
  paid_amount: number
  balance_amount: number
  status_payment: "LUNAS" | "DP" | "BELUM_BAYAR"
  payment_number?: string | null
  rawBooking: Booking
}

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
    statusText = `DP TERBAYAR (${formatRupiah(paid)})`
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

  // Modal Pembayaran POS State
  const [paymentModalOpen, setPaymentModalOpen] = useState<boolean>(false)
  const [selectedBookingForPay, setSelectedBookingForPay] = useState<Booking | null>(null)
  const [selectedMethodId, setSelectedMethodId] = useState<string>("")
  const [refNumber, setRefNumber] = useState<string>("")
  const [payNotes, setPayNotes] = useState<string>("")

  // Split Payment State
  const [isSplitPayment, setIsSplitPayment] = useState<boolean>(false)
  const [splitItems, setSplitItems] = useState<Array<{
    id: string
    payment_method_id: string
    amount: string
    reference_number: string
  }>>([
    { id: "1", payment_method_id: "", amount: "", reference_number: "" },
    { id: "2", payment_method_id: "", amount: "", reference_number: "" },
  ])

  // Modal Konfirmasi Pengajuan Perubahan Paket (Untuk status yang sudah PAYMENT / LUNAS / DP)
  const [requestChangeModalOpen, setRequestChangeModalOpen] = useState<boolean>(false)
  const [bookingForChangeRequest, setBookingForChangeRequest] = useState<Booking | null>(null)

  // Master Rates
  const [jetskiRates, setJetskiRates] = useState<JetskiRate[]>([])
  const [parasailingRates, setParasailingRates] = useState<ParasailingRate[]>([])
  const [droneRates, setDroneRates] = useState<DroneRate[]>([])

  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function loadData() {
    setIsLoading(true)
    setError(null)

    Promise.all([
      getPayments(),
      getBookings(),
      getPaymentMethods(),
      getJetskiRates().catch(() => [] as JetskiRate[]),
      getParasailingRates().catch(() => [] as ParasailingRate[]),
      getDroneRates().catch(() => [] as DroneRate[]),
    ])
      .then(([paymentList, bookingList, methodList, jRates, pRates, dRates]) => {
        setPayments(paymentList)
        setJetskiRates(jRates || [])
        setParasailingRates(pRates || [])
        setDroneRates(dRates || [])

        const openBookings = bookingList.filter((b) => b.status !== "CANCELLED")
        setPendingBookings(openBookings)
        setPaymentMethods(methodList)

        if (methodList.length > 0 && !selectedMethodId) {
          const activeMethod = methodList.find((m) => m.is_active) ?? methodList[0]
          setSelectedMethodId(String(activeMethod.payment_method_id))
        }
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

  // Bentuk baris data untuk table
  const tableData: BookingPaymentRow[] = useMemo(() => {
    return pendingBookings.map((b) => {
      const validPayments = b.payments?.filter((p) => p.status !== "VOID" && p.status !== "REFUNDED") || []
      const paid = validPayments.reduce((sum, p) => sum + p.amount, 0) || b.order?.paid_amount || 0
      const grandTotal = b.grand_total || 0
      const balance = Math.max(0, grandTotal - paid)

      let status_payment: "LUNAS" | "DP" | "BELUM_BAYAR" = "BELUM_BAYAR"
      if (paid >= grandTotal && grandTotal > 0) {
        status_payment = "LUNAS"
      } else if (paid > 0 || b.status === "PAYMENT") {
        status_payment = "DP"
      }

      const latestPayment = validPayments.length > 0 ? validPayments[validPayments.length - 1] : null

      return {
        booking_id: b.booking_id,
        booking_number: b.booking_number,
        booking_date: b.booking_date,
        start_time: b.start_time,
        end_time: b.end_time,
        duration_minutes: b.duration_minutes,
        customer_name: b.customer?.customer_name || "Pelanggan",
        phone_number: b.customer?.phone_number,
        grand_total: grandTotal,
        paid_amount: paid,
        balance_amount: balance,
        status_payment,
        payment_number: latestPayment?.payment_number || null,
        rawBooking: b,
      }
    })
  }, [pendingBookings])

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

  // Breakdown untuk booking yang sedang dibuka di modal bayar
  const activeModalBreakdown = useMemo(() => {
    if (!selectedBookingForPay) return null
    return computeBookingPaymentBreakdown(selectedBookingForPay)
  }, [selectedBookingForPay])

  // Buka Pop Up Bayar
  function handleOpenPayModal(booking: Booking) {
    setSelectedBookingForPay(booking)
    setIsSplitPayment(false)
    setRefNumber("")
    setPayNotes("")

    const defaultMethod = paymentMethods.find((m) => m.is_active)?.payment_method_id ?? ""
    if (defaultMethod) {
      setSelectedMethodId(String(defaultMethod))
    }

    const breakdown = computeBookingPaymentBreakdown(booking)
    const targetBalance = breakdown.balanceAmount

    setSplitItems([
      { id: "1", payment_method_id: String(defaultMethod), amount: "", reference_number: "" },
      { id: "2", payment_method_id: String(defaultMethod), amount: String(targetBalance || ""), reference_number: "" },
    ])

    setPaymentModalOpen(true)
  }

  // Buka Pop Up Konfirmasi Ubah (Ajukan Perubahan Paket)
  function handleOpenChangeRequest(booking: Booking) {
    setBookingForChangeRequest(booking)
    setRequestChangeModalOpen(true)
  }

  function handleConfirmSubmitChangeRequest() {
    if (!bookingForChangeRequest) return
    toast.success(
      `Pengajuan perubahan paket untuk booking ${bookingForChangeRequest.booking_number.slice(-7)} telah dikirim ke Supervisor / Finance!`
    )
    setRequestChangeModalOpen(false)
    setBookingForChangeRequest(null)
  }

  // Hitung total split yang sudah diinput
  const totalSplitAmount = useMemo(() => {
    return splitItems.reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
  }, [splitItems])

  function recalculateSplitItems(
    items: Array<{ id: string; payment_method_id: string; amount: string; reference_number: string }>,
    targetTotal: number
  ) {
    if (items.length <= 1) return items
    const lastIdx = items.length - 1
    const sumBeforeLast = items.slice(0, lastIdx).reduce((s, it) => s + (Number(it.amount) || 0), 0)
    const remaining = Math.max(0, targetTotal - sumBeforeLast)
    const updated = [...items]
    updated[lastIdx] = {
      ...updated[lastIdx],
      amount: remaining > 0 ? String(remaining) : "",
    }
    return updated
  }

  function addSplitItem() {
    if (splitItems.length >= 5) {
      toast.error("Maksimal 5 split metode pembayaran.")
      return
    }
    const defaultMethod = paymentMethods.find((m) => m.is_active)?.payment_method_id ?? ""
    const targetBalance = activeModalBreakdown?.balanceAmount || 0
    setSplitItems((prev) => {
      const next = [
        ...prev,
        {
          id: String(Date.now()),
          payment_method_id: String(defaultMethod),
          amount: "",
          reference_number: "",
        },
      ]
      return recalculateSplitItems(next, targetBalance)
    })
  }

  function removeSplitItem(index: number) {
    if (splitItems.length <= 2) {
      toast.error("Minimal 2 split metode pembayaran.")
      return
    }
    const targetBalance = activeModalBreakdown?.balanceAmount || 0
    setSplitItems((prev) => {
      const filtered = prev.filter((_, i) => i !== index)
      return recalculateSplitItems(filtered, targetBalance)
    })
  }

  function updateSplitItem(index: number, field: "payment_method_id" | "amount" | "reference_number", value: string) {
    const targetBalance = activeModalBreakdown?.balanceAmount || 0
    setSplitItems((prev) => {
      const next = [...prev]
      next[index] = { ...next[index], [field]: value }
      if (field === "amount" && index < next.length - 1) {
        return recalculateSplitItems(next, targetBalance)
      }
      return next
    })
  }

  // Submit Pembayaran dari Modal Pop-Up
  async function handleProcessPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!selectedBookingForPay) {
      toast.error("Pilih reservasi yang akan dibayar.")
      return
    }

    if (activeModalBreakdown?.isFullyPaid) {
      toast.error("Booking ini sudah lunas. Tidak ada sisa tagihan.")
      return
    }

    const currentBalance = activeModalBreakdown?.balanceAmount || 0

    // PROSES SPLIT PEMBAYARAN (PELUNASAN MULTI-METODE)
    if (isSplitPayment) {
      if (splitItems.length < 2) {
        toast.error("Split pembayaran membutuhkan minimal 2 split metode.")
        return
      }

      // Validasi tiap baris split
      for (let i = 0; i < splitItems.length; i++) {
        const item = splitItems[i]
        if (!item.payment_method_id) {
          toast.error(`Pilih metode pembayaran pada Split #${i + 1}.`)
          return
        }
        const amt = Number(item.amount)
        if (isNaN(amt) || amt <= 0) {
          toast.error(`Masukkan nominal yang valid (> 0) pada Split #${i + 1}.`)
          return
        }
      }

      if (totalSplitAmount !== currentBalance) {
        if (totalSplitAmount < currentBalance) {
          toast.error(`Total split (${formatRupiah(totalSplitAmount)}) belum mencukupi total tagihan (${formatRupiah(currentBalance)}). Pembayaran harus lunas.`)
        } else {
          toast.error(`Total split (${formatRupiah(totalSplitAmount)}) melebihi total tagihan (${formatRupiah(currentBalance)}).`)
        }
        return
      }

      setIsSubmitting(true)
      try {
        for (let i = 0; i < splitItems.length; i++) {
          const item = splitItems[i]
          const amt = Number(item.amount)
          await createPayment({
            booking_id: selectedBookingForPay.booking_id,
            payment_method_id: Number(item.payment_method_id),
            payment_type: "CUSTOM",
            amount: amt,
            reference_number: item.reference_number.trim() || undefined,
            notes: payNotes ? `[Split ${i + 1}/${splitItems.length}] ${payNotes}` : `[Split ${i + 1}/${splitItems.length}]`,
          })
        }

        toast.success(`Berhasil memproses Split Pembayaran (${splitItems.length} metode) senilai ${formatRupiah(totalSplitAmount)} (Lunas)!`)
        setPaymentModalOpen(false)
        setSelectedBookingForPay(null)
        loadData()
      } catch (err) {
        const msg = err instanceof ApiError ? err.message : "Gagal memproses split pembayaran."
        toast.error(msg)
      } finally {
        setIsSubmitting(false)
      }
      return
    }

    // PROSES PEMBAYARAN TUNGGAL (100% LUNAS)
    if (!selectedMethodId) {
      toast.error("Pilih metode pembayaran.")
      return
    }

    setIsSubmitting(true)
    try {
      await createPayment({
        booking_id: selectedBookingForPay.booking_id,
        payment_method_id: Number(selectedMethodId),
        payment_type: "FULL",
        reference_number: refNumber || undefined,
        notes: payNotes || undefined,
      })

      toast.success(`Pembayaran Pelunasan ${formatRupiah(currentBalance)} berhasil dicatat!`)
      setPaymentModalOpen(false)
      setSelectedBookingForPay(null)
      loadData()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal memproses pembayaran."
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Definisi Kolom DataTable 1 Layar Penuh
  const columns: ColumnDef<BookingPaymentRow>[] = [
    {
      key: "payment_number",
      header: "No Payment",
      cell: (item) => (
        <span className="font-mono text-xs font-semibold text-muted-foreground">
          {item.payment_number || "-"}
        </span>
      ),
    },
    {
      key: "booking_code",
      header: "Kode Booking",
      cell: (item) => {
        const shortCode = item.booking_number ? item.booking_number.slice(-7) : "-"
        return (
          <span className="font-mono text-xs font-bold text-orange-600 dark:text-orange-400">
            {shortCode}
          </span>
        )
      },
    },
    {
      key: "customer",
      header: "Nama Tamu",
      cell: (item) => (
        <div>
          <div className="flex items-center gap-1.5 text-xs font-semibold text-foreground">
            <User className="size-3.5 text-muted-foreground" />
            <span>{item.customer_name}</span>
          </div>
          {item.phone_number ? (
            <p className="font-mono text-[11px] text-muted-foreground ml-5">{item.phone_number}</p>
          ) : null}
        </div>
      ),
    },
    {
      key: "schedule",
      header: "Jadwal & Durasi",
      cell: (item) => (
        <div>
          <div className="flex items-center gap-1 text-xs text-foreground">
            <Clock className="size-3.5 text-muted-foreground" />
            <span>
              {item.start_time
                ? `${new Date(item.start_time).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} - ${new Date(item.end_time).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}`
                : "-"}
            </span>
          </div>
          <p className="text-[11px] font-semibold text-muted-foreground mt-0.5">
            {item.duration_minutes} Menit
          </p>
        </div>
      ),
    },
    {
      key: "status_payment",
      header: "Status Pembayaran",
      align: "center",
      cell: (item) => {
        if (item.status_payment === "LUNAS") {
          return (
            <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
              LUNAS
            </Badge>
          )
        }
        if (item.status_payment === "DP") {
          return (
            <Badge className="bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/30 text-[10px] font-bold">
              DP TERBAYAR
            </Badge>
          )
        }
        return (
          <Badge className="bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30 text-[10px] font-bold">
            BELUM BAYAR
          </Badge>
        )
      },
    },
    {
      key: "grand_total",
      header: "Total Tagihan",
      align: "right",
      cell: (item) => (
        <span className="font-mono text-xs font-semibold text-foreground">
          {formatRupiah(item.grand_total)}
        </span>
      ),
    },
    {
      key: "nominal",
      header: "Nominal",
      align: "right",
      cell: (item) => (
        <div>
          <span className="font-mono text-xs font-bold text-emerald-600 dark:text-emerald-400">
            {formatRupiah(item.paid_amount)}
          </span>
          {item.balance_amount > 0 ? (
            <p className="font-mono text-[10px] text-amber-600 dark:text-amber-400 font-semibold">
              Sisa: {formatRupiah(item.balance_amount)}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: "action",
      header: "Aksi",
      align: "right",
      cell: (item) => {
        const isPaid = item.status_payment === "LUNAS" || item.status_payment === "DP"

        return (
          <div className="flex items-center justify-end gap-1.5">
            {/* 1.8.1 Tombol Bayar (Jika belum lunas) */}
            {item.balance_amount > 0 ? (
              <PermissionGate permission="PAYMENT_MANAGE">
                <Button
                  size="sm"
                  onClick={() => handleOpenPayModal(item.rawBooking)}
                  className="bg-orange-500 hover:bg-orange-600 text-white font-semibold gap-1 text-xs h-8 shadow-xs"
                >
                  <CurrencyCircleDollar className="size-3.5" />
                  <span>Bayar</span>
                </Button>
              </PermissionGate>
            ) : null}

            {/* 1.8.2 Tombol Ubah: Jika sudah payment maka aksi dibuat Ubah (Pop-up ajukan perubahan paket) */}
            {isPaid ? (
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleOpenChangeRequest(item.rawBooking)}
                className="border-amber-500/50 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 font-semibold gap-1 text-xs h-8"
              >
                <NotePencil className="size-3.5" />
                <span>Ubah</span>
              </Button>
            ) : null}
          </div>
        )
      },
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
              Kelola dan catat transaksi pelunasan, sisa pembayaran DP, dan monitoring tagihan reservasi.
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

      {/* Full 1 Halaman Data Table Pembayaran */}
      <DataTable
        title="Daftar Transaksi Pembayaran Kasir"
        icon={<Receipt className="size-5 text-orange-500" />}
        columns={columns}
        data={tableData}
        isLoading={isLoading}
        showDateFilter
        dateKey="booking_date"
        searchPlaceholder="Cari no payment, kode booking, atau nama tamu..."
        searchableKey={(item) =>
          `${item.booking_number} ${item.payment_number || ""} ${item.customer_name} ${item.phone_number || ""}`
        }
        className="border-orange-500/40"
      />

      {/* POP-UP MODAL 1: PROSES PEMBAYARAN POS (MUNCUL SAAT AKSI BAYAR) */}
      <Dialog
        open={paymentModalOpen}
        onOpenChange={(open) => {
          if (!open) {
            setPaymentModalOpen(false)
            setSelectedBookingForPay(null)
          }
        }}
      >
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center gap-2 text-orange-500">
              <CreditCard className="size-6" weight="bold" />
              <DialogTitle className="text-lg font-bold text-foreground">
                Proses Pembayaran POS
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs">
              Pelunasan tagihan sisa transaksi / pembayaran penuh reservasi.
            </DialogDescription>
          </DialogHeader>

          {selectedBookingForPay && activeModalBreakdown ? (
            <form onSubmit={handleProcessPayment} className="space-y-4 my-2">
              {/* Rincian Ringkas Booking */}
              <div className="rounded-xl border border-orange-300/70 bg-orange-50/70 p-3.5 dark:border-orange-700/60 dark:bg-orange-950/40 space-y-2 text-xs">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="font-mono font-bold text-orange-600 dark:text-orange-400 text-sm">
                      {selectedBookingForPay.booking_number.slice(-7)} ({selectedBookingForPay.booking_number})
                    </span>
                    <p className="font-bold text-foreground mt-0.5 text-sm">
                      {selectedBookingForPay.customer?.customer_name || "Pelanggan Walk-In"}
                      {selectedBookingForPay.customer?.phone_number ? ` — ${selectedBookingForPay.customer.phone_number}` : ""}
                    </p>
                  </div>
                  <Badge className={cn("border font-semibold text-[10px]", activeModalBreakdown.badgeTone)}>
                    {activeModalBreakdown.statusText}
                  </Badge>
                </div>

                {/* Perhitungan Tagihan (Total Harga - DP) */}
                <div className="grid grid-cols-3 gap-2 border-t border-orange-200/60 dark:border-orange-900/60 pt-2 text-center">
                  <div className="bg-background/80 p-2 rounded-lg border border-border">
                    <span className="text-[10px] text-muted-foreground block">Total Tagihan</span>
                    <span className="font-mono font-bold text-foreground">{formatRupiah(activeModalBreakdown.grandTotal)}</span>
                  </div>
                  <div className="bg-background/80 p-2 rounded-lg border border-border">
                    <span className="text-[10px] text-muted-foreground block">DP / Terbayar</span>
                    <span className="font-mono font-bold text-emerald-600 dark:text-emerald-400">{formatRupiah(activeModalBreakdown.paidAmount)}</span>
                  </div>
                  <div className="bg-background/80 p-2 rounded-lg border border-orange-500/40 bg-orange-500/10">
                    <span className="text-[10px] text-orange-600 dark:text-orange-400 font-semibold block">Sisa Pelunasan</span>
                    <span className="font-mono font-bold text-orange-600 dark:text-orange-400">{formatRupiah(activeModalBreakdown.balanceAmount)}</span>
                  </div>
                </div>
              </div>

              {/* Toggle Split Payment */}
              <div className="rounded-xl border border-border/80 bg-muted/20 p-3 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <SplitHorizontal className="size-4 text-orange-500" />
                      <span>Split Metode Pembayaran</span>
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Pecah pelunasan ke 2 atau lebih metode (misal: Tunai + QRIS / Debit)
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={isSplitPayment}
                    onClick={() => setIsSplitPayment(!isSplitPayment)}
                    className={cn(
                      "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden",
                      isSplitPayment ? "bg-orange-500" : "bg-muted-foreground/30"
                    )}
                  >
                    <span
                      className={cn(
                        "pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-lg transform ring-0 transition duration-200 ease-in-out",
                        isSplitPayment ? "translate-x-5" : "translate-x-0"
                      )}
                    />
                  </button>
                </div>

                {/* Form Split Payment */}
                {isSplitPayment ? (
                  <div className="space-y-3 pt-2 border-t border-border">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-foreground">Rincian Split Pelunasan</label>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={addSplitItem}
                        disabled={splitItems.length >= 5}
                        className="h-7 text-[11px] gap-1 text-orange-600 dark:text-orange-400 border-orange-500/40"
                      >
                        <Plus className="size-3" /> Tambah Split
                      </Button>
                    </div>

                    <div className="space-y-2">
                      {splitItems.map((item, idx) => (
                        <div key={item.id} className="p-2.5 rounded-lg border border-border/80 bg-background space-y-2 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-orange-600 dark:text-orange-400">
                              Split #{idx + 1}
                            </span>
                            {splitItems.length > 2 ? (
                              <button
                                type="button"
                                onClick={() => removeSplitItem(idx)}
                                className="text-rose-500 hover:text-rose-700"
                              >
                                <Trash className="size-3.5" />
                              </button>
                            ) : null}
                          </div>

                          <div className="grid gap-2 sm:grid-cols-2">
                            <div>
                              <label className="text-[11px] text-muted-foreground">Metode *</label>
                              <Select
                                value={item.payment_method_id}
                                onValueChange={(val) => updateSplitItem(idx, "payment_method_id", val ?? "")}
                              >
                                <SelectTrigger className="mt-1 h-8 text-xs bg-background">
                                  <SelectValue placeholder="Pilih Metode" />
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
                              <label className="text-[11px] text-muted-foreground">Nominal (Rp) *</label>
                              <Input
                                type="number"
                                min="0"
                                placeholder="0"
                                value={item.amount}
                                onChange={(e) => updateSplitItem(idx, "amount", e.target.value)}
                                className="mt-1 h-8 font-mono text-xs font-semibold bg-background"
                                required
                              />
                            </div>
                          </div>

                          <Input
                            placeholder="No. Referensi / EDC / QRIS ID (opsional)"
                            value={item.reference_number}
                            onChange={(e) => updateSplitItem(idx, "reference_number", e.target.value)}
                            className="h-7 text-[11px] bg-background"
                          />
                        </div>
                      ))}
                    </div>

                    <div className="rounded-lg bg-orange-500/10 border border-orange-500/30 p-2.5 text-xs space-y-1">
                      <div className="flex justify-between text-muted-foreground">
                        <span>Akumulasi Split:</span>
                        <span className="font-mono font-bold text-foreground">{formatRupiah(totalSplitAmount)}</span>
                      </div>
                      <div className="flex justify-between border-t border-orange-500/20 pt-1 font-semibold">
                        <span>Target Sisa Tagihan:</span>
                        <span className="font-mono text-orange-600 dark:text-orange-400">
                          {formatRupiah(activeModalBreakdown.balanceAmount)}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  /* Form Single Payment */
                  <div className="space-y-3 pt-2 border-t border-border">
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
                  </div>
                )}

                <div>
                  <label className="text-xs font-semibold text-muted-foreground">Catatan Tambahan Kasir</label>
                  <Input
                    value={payNotes}
                    onChange={(e) => setPayNotes(e.target.value)}
                    placeholder="Keterangan kasir"
                    className="mt-1.5"
                  />
                </div>
              </div>

              <DialogFooter className="gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPaymentModalOpen(false)}
                  disabled={isSubmitting}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting || activeModalBreakdown.isFullyPaid}
                  className="bg-orange-500 hover:bg-orange-600 text-white font-semibold gap-1.5"
                >
                  {isSubmitting ? (
                    <Spinner className="size-4" />
                  ) : (
                    <CurrencyCircleDollar className="size-4" weight="bold" />
                  )}
                  <span>Proses Bayar ({formatRupiah(activeModalBreakdown.balanceAmount)})</span>
                </Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* POP-UP MODAL 2: KONFIRMASI "AJUKAN PERUBAHAN PAKET" */}
      <Dialog
        open={requestChangeModalOpen}
        onOpenChange={(open) => {
          if (!open) {
            setRequestChangeModalOpen(false)
            setBookingForChangeRequest(null)
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-2 text-amber-600">
              <NotePencil className="size-6" weight="fill" />
              <DialogTitle className="text-lg font-bold">
                Ajukan Perubahan Paket
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs pt-1">
              Transaksi ini telah memiliki status pembayaran tercatat. Perubahan rincian paket tidak dapat diedit langsung oleh kasir dan harus diajukan untuk disetujui oleh Supervisor / Finance.
            </DialogDescription>
          </DialogHeader>

          {bookingForChangeRequest ? (
            <div className="my-3 p-3.5 rounded-xl border border-border/80 bg-muted/30 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Kode Booking:</span>
                <span className="font-mono font-bold text-orange-600 dark:text-orange-400">
                  {bookingForChangeRequest.booking_number.slice(-7)} ({bookingForChangeRequest.booking_number})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Nama Tamu:</span>
                <span className="font-semibold text-foreground">
                  {bookingForChangeRequest.customer?.customer_name || "Tamu Walk-in"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Status Pembayaran:</span>
                <Badge className="bg-sky-500/15 text-sky-600 dark:text-sky-400 border border-sky-500/30 text-[10px] font-bold">
                  {computeBookingPaymentBreakdown(bookingForChangeRequest).statusText}
                </Badge>
              </div>
            </div>
          ) : null}

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setRequestChangeModalOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleConfirmSubmitChangeRequest}
              className="bg-amber-600 hover:bg-amber-700 text-white font-semibold gap-1.5"
            >
              <NotePencil className="size-4" />
              Ajukan Perubahan Paket
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
