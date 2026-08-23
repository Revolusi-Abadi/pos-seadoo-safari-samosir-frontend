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
  getStatusBadgeClass,
  sectionCardClass,
  sectionHeroClass,
} from "@/lib/ui-style"
import { cn, formatRupiah, formatWibDate, formatWibTime } from "@/lib/utils"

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

  // EDIT BOOKING IN PAYMENT STATE
  const [isEditingBooking, setIsEditingBooking] = useState<boolean>(false)
  const [isSavingBooking, setIsSavingBooking] = useState<boolean>(false)
  
  // Master Rates for Editing
  const [jetskiRates, setJetskiRates] = useState<JetskiRate[]>([])
  const [parasailingRates, setParasailingRates] = useState<ParasailingRate[]>([])
  const [droneRates, setDroneRates] = useState<DroneRate[]>([])

  // Edit Fields State
  const [editBookingDate, setEditBookingDate] = useState<string>("")
  const [editStartTime, setEditStartTime] = useState<string>("09:00")
  const [editIsFlexibleSchedule, setEditIsFlexibleSchedule] = useState<boolean>(false)
  const [editJetskiRateId, setEditJetskiRateId] = useState<string>("")
  const [editJetskiQuantity, setEditJetskiQuantity] = useState<number>(1)
  const [editParasailingRateId, setEditParasailingRateId] = useState<string>("")
  const [editDroneRateId, setEditDroneRateId] = useState<string>("")
  const [editAdditionalFee, setEditAdditionalFee] = useState<string>("")
  const [editAdditionalFeeNote, setEditAdditionalFeeNote] = useState<string>("")
  const [editDiscountAmount, setEditDiscountAmount] = useState<string>("")
  const [editDiscountPercent, setEditDiscountPercent] = useState<string>("")
  const [editNotes, setEditNotes] = useState<string>("")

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

  // Populate Edit Form saat booking dipilih atau mode edit dibuka
  useEffect(() => {
    if (selectedBooking) {
      const primaryDetail = selectedBooking.details?.[0]
      
      // Ambil format YYYY-MM-DD dari booking_date atau start_time
      let initialDate = new Date().toISOString().split("T")[0]
      if (selectedBooking.booking_date) {
        initialDate = String(selectedBooking.booking_date).split("T")[0]
      } else if (selectedBooking.start_time) {
        initialDate = String(selectedBooking.start_time).split("T")[0]
      }
      setEditBookingDate(initialDate)
      
      // Ambil jam mulai dari ISO string atau Date object
      let initialTime = "09:00"
      let isFlexible = false
      if (selectedBooking.start_time) {
        try {
          const d = new Date(selectedBooking.start_time)
          const endD = selectedBooking.end_time ? new Date(selectedBooking.end_time) : null
          if (!isNaN(d.getTime())) {
            initialTime = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
            if (d.getHours() === 8 && endD && endD.getHours() === 18) {
              isFlexible = true
            }
          }
        } catch {}
      }
      setEditStartTime(initialTime)
      setEditIsFlexibleSchedule(isFlexible)

      setEditJetskiRateId(primaryDetail?.jetski_rate_id ? String(primaryDetail.jetski_rate_id) : (jetskiRates[0] ? String(jetskiRates[0].jetski_rate_id) : ""))
      setEditJetskiQuantity(selectedBooking.details?.reduce((s, d) => s + (d.quantity || 1), 0) || 1)
      setEditParasailingRateId(selectedBooking.parasailing_rate_id ? String(selectedBooking.parasailing_rate_id) : "NONE")
      setEditDroneRateId(selectedBooking.drone_rate_id ? String(selectedBooking.drone_rate_id) : "NONE")
      setEditAdditionalFee(selectedBooking.additional_fee ? String(selectedBooking.additional_fee) : "")
      setEditAdditionalFeeNote(selectedBooking.additional_fee_note || "")
      setEditDiscountAmount(selectedBooking.discount_amount ? String(selectedBooking.discount_amount) : "")
      setEditDiscountPercent(selectedBooking.discount_percent ? String(selectedBooking.discount_percent) : "")
      setEditNotes(selectedBooking.notes || "")
    }
  }, [selectedBooking, jetskiRates])

  // Real-time calculation for editing preview (including time estimates)
  const editPreviewCalculation = useMemo(() => {
    const rate = jetskiRates.find((r) => String(r.jetski_rate_id) === editJetskiRateId) ?? jetskiRates[0]
    const pRate = editParasailingRateId && editParasailingRateId !== "NONE" ? parasailingRates.find((p) => String(p.parasailing_rate_id) === editParasailingRateId) : null
    const dRate = editDroneRateId && editDroneRateId !== "NONE" ? droneRates.find((d) => String(d.drone_rate_id) === editDroneRateId) : null
    
    const duration = rate?.duration_minutes || 30
    const jPrice = (rate?.price || 0) * editJetskiQuantity
    const pPrice = pRate?.price || 0
    const dPrice = dRate?.price || 0
    const addFee = Math.max(0, Number(editAdditionalFee) || 0)
    
    const sub = jPrice + pPrice + dPrice + addFee
    const discPct = Math.min(100, Math.max(0, Number(editDiscountPercent) || 0))
    const discAmt = Math.max(0, Number(editDiscountAmount) || 0)
    const pctDeduction = (sub * discPct) / 100
    const totDisc = Math.min(sub, pctDeduction + discAmt)
    const gTotal = Math.max(0, sub - totDisc)

    // Estimasi jam mulai dan selesai
    let startIso = new Date().toISOString()
    let endIso = new Date().toISOString()
    let endTimeStr = "00:00"

    try {
      const dateBase = editBookingDate || new Date().toISOString().split("T")[0]
      if (editIsFlexibleSchedule) {
        const startDate = new Date(`${dateBase}T08:00:00`)
        const endDate = new Date(`${dateBase}T18:00:00`)
        startIso = startDate.toISOString()
        endIso = endDate.toISOString()
        endTimeStr = "18:00"
      } else {
        const [hours, minutes] = editStartTime.split(":").map(Number)
        const startDate = new Date(`${dateBase}T${String(hours || 0).padStart(2, "0")}:${String(minutes || 0).padStart(2, "0")}:00`)
        const endDate = new Date(startDate.getTime() + duration * 60 * 1000)
        startIso = startDate.toISOString()
        endIso = endDate.toISOString()
        endTimeStr = `${String(endDate.getHours()).padStart(2, "0")}:${String(endDate.getMinutes()).padStart(2, "0")}`
      }
    } catch {}

    return {
      rate,
      pRate,
      dRate,
      durationMinutes: duration,
      startIso,
      endIso,
      endTimeStr,
      isFlexible: editIsFlexibleSchedule,
      jetskiPrice: jPrice,
      parasailingPrice: pPrice,
      dronePrice: dPrice,
      additionalFee: addFee,
      subtotal: sub,
      totalDiscount: totDisc,
      grandTotal: gTotal,
    }
  }, [jetskiRates, parasailingRates, droneRates, editJetskiRateId, editJetskiQuantity, editParasailingRateId, editDroneRateId, editAdditionalFee, editDiscountPercent, editDiscountAmount, editStartTime, editBookingDate, editIsFlexibleSchedule])

  async function handleSaveBookingEdit() {
    if (!selectedBooking) return
    if (!editPreviewCalculation.rate) {
      toast.error("Pilih paket tarif jetski.")
      return
    }

    setIsSavingBooking(true)
    try {
      await updateBooking(selectedBooking.booking_id, {
        booking_date: editBookingDate || selectedBooking.booking_date,
        start_time: editPreviewCalculation.startIso,
        end_time: editPreviewCalculation.endIso,
        duration_minutes: editPreviewCalculation.durationMinutes,
        parasailing_rate_id: editPreviewCalculation.pRate?.parasailing_rate_id,
        drone_rate_id: editPreviewCalculation.dRate?.drone_rate_id,
        additional_fee: editPreviewCalculation.additionalFee > 0 ? editPreviewCalculation.additionalFee : undefined,
        additional_fee_note: editAdditionalFeeNote.trim() || undefined,
        discount_percent: Number(editDiscountPercent) > 0 ? Number(editDiscountPercent) : undefined,
        discount_amount: Number(editDiscountAmount) > 0 ? Number(editDiscountAmount) : undefined,
        notes: editNotes.trim() || undefined,
        details: [
          {
            jetski_rate_id: editPreviewCalculation.rate.jetski_rate_id,
            quantity: editJetskiQuantity,
            unit_price: editPreviewCalculation.rate.price,
            price: editPreviewCalculation.rate.price,
            duration_minutes: editPreviewCalculation.durationMinutes,
          },
        ],
      })

      toast.success("Rincian reservasi & tagihan berhasil diperbarui!")
      setIsEditingBooking(false)
      loadData()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal memperbarui reservasi."
      toast.error(msg)
    } finally {
      setIsSavingBooking(false)
    }
  }

  // Hitung total split yang sudah diinput
  const totalSplitAmount = useMemo(() => {
    return splitItems.reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
  }, [splitItems])

  function handleSelectBooking(bId: string) {
    setSelectedBookingId(bId)
  }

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
    const targetBalance = selectedBreakdown?.balanceAmount || 0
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
    const targetBalance = selectedBreakdown?.balanceAmount || 0
    setSplitItems((prev) => {
      const filtered = prev.filter((_, i) => i !== index)
      return recalculateSplitItems(filtered, targetBalance)
    })
  }

  function updateSplitItem(index: number, field: "payment_method_id" | "amount" | "reference_number", value: string) {
    const targetBalance = selectedBreakdown?.balanceAmount || 0
    setSplitItems((prev) => {
      const next = [...prev]
      next[index] = { ...next[index], [field]: value }
      if (field === "amount" && index < next.length - 1) {
        return recalculateSplitItems(next, targetBalance)
      }
      return next
    })
  }

  async function handleProcessPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!selectedBookingId) {
      toast.error("Pilih reservasi/order yang akan dibayar.")
      return
    }

    if (selectedBreakdown?.isFullyPaid) {
      toast.error("Booking ini sudah lunas. Tidak ada sisa tagihan.")
      return
    }

    const currentBalance = selectedBreakdown?.balanceAmount || 0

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
        // Eksekusi tiap split payment secara berurutan ke backend
        for (let i = 0; i < splitItems.length; i++) {
          const item = splitItems[i]
          const amt = Number(item.amount)
          await createPayment({
            booking_id: Number(selectedBookingId),
            payment_method_id: Number(item.payment_method_id),
            payment_type: "CUSTOM",
            amount: amt,
            reference_number: item.reference_number.trim() || undefined,
            notes: payNotes ? `[Split ${i + 1}/${splitItems.length}] ${payNotes}` : `[Split ${i + 1}/${splitItems.length}]`,
          })
        }

        toast.success(`Berhasil memproses Split Pembayaran (${splitItems.length} metode) senilai ${formatRupiah(totalSplitAmount)} (Lunas)!`)
        setPayNotes("")
        setIsSplitPayment(false)
        setSplitItems([
          { id: "1", payment_method_id: "", amount: "", reference_number: "" },
          { id: "2", payment_method_id: "", amount: "", reference_number: "" },
        ])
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
        booking_id: Number(selectedBookingId),
        payment_method_id: Number(selectedMethodId),
        payment_type: "FULL",
        reference_number: refNumber || undefined,
        notes: payNotes || undefined,
      })

      toast.success("Pembayaran Pelunasan berhasil dicatat!")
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
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-base font-bold text-foreground truncate">
                        {selectedBooking.customer?.customer_name || "Pelanggan"}
                      </p>
                      <Badge className={cn("border font-semibold text-[11px] shrink-0", selectedBreakdown.badgeTone)}>
                        {selectedBreakdown.statusText}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground font-mono mt-1 break-words">
                      {selectedBooking.booking_number} · Tanggal {formatWibDate(selectedBooking.booking_date || selectedBooking.start_time)}
                      {selectedBooking.start_time ? ` (${formatWibTime(selectedBooking.start_time)} WIB)` : ""}
                    </p>
                  </div>

                  <div className="flex items-center shrink-0">
                    <Button
                      type="button"
                      size="sm"
                      variant={isEditingBooking ? "destructive" : "outline"}
                      onClick={() => setIsEditingBooking(!isEditingBooking)}
                      className={cn(
                        "h-7 px-2.5 text-xs font-semibold gap-1 transition-all",
                        isEditingBooking
                          ? "bg-rose-500 hover:bg-rose-600 text-white"
                          : "border-orange-500/50 text-orange-600 dark:text-orange-400 bg-background hover:bg-orange-500/10"
                      )}
                    >
                      {isEditingBooking ? (
                        <>
                          <X className="size-3.5" /> Batal Ubah
                        </>
                      ) : (
                        <>
                          <NotePencil className="size-3.5" /> Ubah Reservasi
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {/* MODE EDIT: TAMPILKAN KEMBALI FORMULIR FIELD DATA RESERVASI */}
                {isEditingBooking ? (
                  <div className="p-3.5 rounded-xl border border-orange-500/40 bg-card space-y-3 shadow-xs">
                    <div className="flex items-center justify-between border-b border-border pb-2">
                      <p className="text-xs font-bold text-orange-600 dark:text-orange-400 uppercase tracking-wider flex items-center gap-1.5">
                        <NotePencil className="size-4" />
                        <span>Formulir Perubahan Data Reservasi</span>
                      </p>
                      <span className="text-[11px] text-muted-foreground">Sesuaikan paket / diskon sebelum bayar</span>
                    </div>

                    {/* 1. Waktu Sewa & Toggle Jadwal */}
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1">
                          <Clock className="size-3.5 text-orange-500" />
                          <span>Tipe Jadwal Sewa</span>
                        </span>
                        <div className="grid grid-cols-2 gap-1 p-0.5 bg-muted/60 rounded-lg border border-border/60 text-[11px]">
                          <button
                            type="button"
                            onClick={() => setEditIsFlexibleSchedule(false)}
                            className={cn(
                              "py-1 px-2.5 rounded-md font-semibold transition-all cursor-pointer",
                              !editIsFlexibleSchedule
                                ? "bg-orange-500 text-white shadow-xs"
                                : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            Jam Spesifik
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditIsFlexibleSchedule(true)}
                            className={cn(
                              "py-1 px-2.5 rounded-md font-semibold transition-all cursor-pointer",
                              editIsFlexibleSchedule
                                ? "bg-emerald-600 text-white shadow-xs"
                                : "text-muted-foreground hover:text-foreground"
                            )}
                          >
                            Open Ticket
                          </button>
                        </div>
                      </div>

                      <div className="grid gap-2.5 sm:grid-cols-2">
                        <div>
                          <label className="text-[11px] font-semibold text-foreground flex items-center gap-1">
                            <span>Tanggal Sewa *</span>
                          </label>
                          <Input
                            type="date"
                            value={editBookingDate}
                            onChange={(e) => setEditBookingDate(e.target.value)}
                            className="mt-1 h-8 text-xs bg-background"
                            required
                          />
                        </div>

                        <div>
                          <label className="text-[11px] font-semibold text-foreground flex items-center gap-1">
                            <span>{editIsFlexibleSchedule ? "Status Jam Kedatangan" : "Jam Mulai *"}</span>
                          </label>
                          {editIsFlexibleSchedule ? (
                            <div className="mt-1 flex items-center justify-between px-2.5 py-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-700 dark:text-emerald-300 font-medium h-8">
                              <span className="text-[11px] truncate">Bebas Datang (08:00 - 18:00 WIB)</span>
                              <Badge variant="outline" className="text-[9px] border-emerald-500/40 bg-emerald-500/20 font-bold shrink-0 ml-1">
                                Fleksibel
                              </Badge>
                            </div>
                          ) : (
                            <Input
                              type="time"
                              value={editStartTime}
                              onChange={(e) => setEditStartTime(e.target.value)}
                              className="mt-1 h-8 text-xs bg-background"
                              required={!editIsFlexibleSchedule}
                            />
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Kotak Estimasi Waktu Sewa */}
                    <div className={cn(
                      "rounded-lg p-2.5 text-xs flex items-center justify-between border",
                      editIsFlexibleSchedule
                        ? "bg-emerald-500/10 border-emerald-500/30"
                        : "bg-orange-500/10 border-orange-500/30"
                    )}>
                      <div className="flex items-center gap-2">
                        <Clock className={cn("size-4 shrink-0", editIsFlexibleSchedule ? "text-emerald-600 dark:text-emerald-400" : "text-orange-500")} />
                        <div>
                          <span className="text-[11px] text-muted-foreground block">
                            {editIsFlexibleSchedule ? "Jadwal Open Ticket:" : "Estimasi Sesi Booking:"}
                          </span>
                          <span className="font-semibold text-foreground">
                            {editIsFlexibleSchedule
                              ? "Berlaku Seharian Penuh (08:00 - 18:00 WIB) saat check-in dermaga"
                              : `${editStartTime} WIB — ${editPreviewCalculation.endTimeStr} WIB (${editPreviewCalculation.durationMinutes} Menit)`}
                          </span>
                        </div>
                      </div>
                      <Badge variant="outline" className={cn(
                        "text-[10px] font-mono bg-background",
                        editIsFlexibleSchedule
                          ? "border-emerald-500/40 text-emerald-600 dark:text-emerald-400"
                          : "border-orange-500/40 text-orange-600 dark:text-orange-400"
                      )}>
                        {editPreviewCalculation.durationMinutes} Mnt
                      </Badge>
                    </div>

                    {/* 2. Paket Jetski & Qty */}
                    <div className="grid gap-2.5 sm:grid-cols-2 pt-1 border-t border-border/50">
                      <div>
                        <label className="text-[11px] font-semibold text-foreground">Paket Tarif Jetski *</label>
                        <Select value={editJetskiRateId} onValueChange={(val) => setEditJetskiRateId(val ?? "")}>
                          <SelectTrigger className="mt-1 h-8 text-xs bg-background">
                            <SelectValue placeholder="Pilih Paket Tarif" />
                          </SelectTrigger>
                          <SelectContent>
                            {jetskiRates.map((r) => (
                              <SelectItem key={r.jetski_rate_id} value={String(r.jetski_rate_id)}>
                                {r.rate_name} ({r.duration_minutes} mnt - {formatRupiah(r.price)})
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <label className="text-[11px] font-semibold text-foreground">Berapa Banyak Jetski? *</label>
                        <div className="mt-1 flex items-center gap-1.5">
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setEditJetskiQuantity((q) => Math.max(1, q - 1))}
                            className="h-8 w-8 p-0"
                          >
                            <Minus className="size-3.5" />
                          </Button>
                          <Input
                            type="number"
                            min="1"
                            max="37"
                            value={editJetskiQuantity}
                            onChange={(e) => setEditJetskiQuantity(Math.max(1, Number(e.target.value) || 1))}
                            className="h-8 text-center font-bold text-xs font-mono bg-background"
                            required
                          />
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setEditJetskiQuantity((q) => q + 1)}
                            className="h-8 w-8 p-0"
                          >
                            <Plus className="size-3.5" />
                          </Button>
                        </div>
                      </div>
                    </div>

                    {/* 3. Add-ons Parasailing & Drone */}
                    <div className="grid gap-2.5 sm:grid-cols-2 pt-1 border-t border-border/50">
                      <div>
                        <label className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                          <Parachute className="size-3.5 text-sky-500" />
                          <span>Paket Parasailing</span>
                        </label>
                        <Select
                          value={editParasailingRateId || "NONE"}
                          onValueChange={(val) => setEditParasailingRateId(val === "NONE" ? "" : (val ?? ""))}
                        >
                          <SelectTrigger className="mt-1 h-8 text-xs bg-background">
                            <SelectValue placeholder="Tidak ambil" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="NONE">— Tidak Ambil Parasailing —</SelectItem>
                            {parasailingRates.map((pr) => (
                              <SelectItem key={pr.parasailing_rate_id} value={String(pr.parasailing_rate_id)}>
                                {pr.rate_name} ({pr.duration_minutes} mnt) — {formatRupiah(pr.price)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <label className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                          <AirplaneTilt className="size-3.5 text-purple-500" />
                          <span>Dokumentasi Drone</span>
                        </label>
                        <Select
                          value={editDroneRateId || "NONE"}
                          onValueChange={(val) => setEditDroneRateId(val === "NONE" ? "" : (val ?? ""))}
                        >
                          <SelectTrigger className="mt-1 h-8 text-xs bg-background">
                            <SelectValue placeholder="Tidak ambil" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="NONE">— Tidak Ambil Drone —</SelectItem>
                            {droneRates.map((dr) => (
                              <SelectItem key={dr.drone_rate_id} value={String(dr.drone_rate_id)}>
                                {dr.rate_name} — {formatRupiah(dr.price)}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    {/* 3. Biaya Tambahan Kustom */}
                    <div className="grid gap-2.5 sm:grid-cols-2 pt-1 border-t border-border/50">
                      <div>
                        <label className="text-[11px] font-medium text-muted-foreground">Biaya Tambahan Manual (Rp)</label>
                        <Input
                          type="number"
                          min="0"
                          step="1000"
                          placeholder="0"
                          value={editAdditionalFee}
                          onChange={(e) => setEditAdditionalFee(e.target.value)}
                          className="mt-1 h-8 font-mono text-xs bg-background"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-medium text-muted-foreground">Keterangan Biaya Tambahan</label>
                        <Input
                          placeholder="Contoh: Guide khusus, rute tambahan"
                          value={editAdditionalFeeNote}
                          onChange={(e) => setEditAdditionalFeeNote(e.target.value)}
                          className="mt-1 h-8 text-xs bg-background"
                        />
                      </div>
                    </div>

                    {/* 4. Diskon (Harga & Persen) */}
                    <div className="grid gap-2.5 sm:grid-cols-2 pt-1 border-t border-border/50">
                      <div>
                        <label className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                          <Tag className="size-3 text-emerald-500" />
                          <span>Diskon Nominal (Rp)</span>
                        </label>
                        <Input
                          type="number"
                          min="0"
                          step="1000"
                          placeholder="0"
                          value={editDiscountAmount}
                          onChange={(e) => setEditDiscountAmount(e.target.value)}
                          className="mt-1 h-8 font-mono text-xs bg-background"
                        />
                      </div>
                      <div>
                        <label className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                          <Percent className="size-3 text-emerald-500" />
                          <span>Diskon Persen (%)</span>
                        </label>
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          placeholder="0"
                          value={editDiscountPercent}
                          onChange={(e) => setEditDiscountPercent(e.target.value)}
                          className="mt-1 h-8 font-mono text-xs bg-background"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] font-medium text-muted-foreground">Catatan Khusus</label>
                      <Input
                        placeholder="Catatan reservasi..."
                        value={editNotes}
                        onChange={(e) => setEditNotes(e.target.value)}
                        className="mt-1 h-8 text-xs bg-background"
                      />
                    </div>

                    {/* Live Preview Kalkulasi Setelah Perubahan */}
                    <div className="rounded-lg bg-orange-500/10 border border-orange-500/30 p-2.5 text-xs space-y-1">
                      <div className="flex justify-between text-muted-foreground">
                        <span>Estimasi Subtotal Baru:</span>
                        <span className="font-mono font-medium">{formatRupiah(editPreviewCalculation.subtotal)}</span>
                      </div>
                      {editPreviewCalculation.totalDiscount > 0 ? (
                        <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                          <span>Potongan Diskon:</span>
                          <span className="font-mono font-semibold">- {formatRupiah(editPreviewCalculation.totalDiscount)}</span>
                        </div>
                      ) : null}
                      <div className="flex justify-between border-t border-orange-500/20 pt-1 font-bold text-foreground">
                        <span>Total Tagihan Baru:</span>
                        <span className="font-mono text-orange-600 dark:text-orange-400 text-sm">
                          {formatRupiah(editPreviewCalculation.grandTotal)}
                        </span>
                      </div>
                    </div>

                    {/* Tombol Simpan Perubahan */}
                    <div className="flex justify-end gap-2 pt-1">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => setIsEditingBooking(false)}
                        className="h-8 text-xs"
                      >
                        Batal
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        onClick={handleSaveBookingEdit}
                        disabled={isSavingBooking}
                        className="h-8 text-xs bg-orange-500 hover:bg-orange-600 text-white font-semibold gap-1.5"
                      >
                        {isSavingBooking ? <Spinner className="size-3.5" /> : <Check className="size-3.5" weight="bold" />}
                        Simpan Perubahan Reservasi
                      </Button>
                    </div>
                  </div>
                ) : null}

                {/* Sesi info unit / ringkasan booking */}
                {!isEditingBooking ? (
                  <>
                    <div className="space-y-1 text-xs text-muted-foreground pt-1">
                      {selectedBooking.start_time ? (
                        <p>
                          Jadwal Sesi:{" "}
                          <strong className="text-foreground">
                            {formatWibTime(selectedBooking.start_time)} WIB — {formatWibTime(selectedBooking.end_time)} WIB
                          </strong>
                          {" "}({selectedBooking.duration_minutes} Menit)
                        </p>
                      ) : (
                        <p>Durasi: <strong className="text-foreground">{selectedBooking.duration_minutes} Menit</strong></p>
                      )}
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
                  </>
                ) : null}
              </div>
            ) : null}

            <form onSubmit={handleProcessPayment} className="space-y-4">
              {/* Toggle Mode Split Pembayaran */}
              <div className="rounded-xl border border-border bg-card p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <SplitHorizontal className="size-5 text-orange-500" />
                    <div>
                      <p className="text-xs font-bold text-foreground">Split Metode Pembayaran</p>
                      <p className="text-[11px] text-muted-foreground">Pecah pelunasan ke 2 atau lebih metode pembayaran (misal: Cash + QRIS)</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsSplitPayment(!isSplitPayment)}
                    className={cn(
                      "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                      isSplitPayment ? "bg-orange-500" : "bg-muted"
                    )}
                  >
                    <span
                      className={cn(
                        "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out",
                        isSplitPayment ? "translate-x-5" : "translate-x-0"
                      )}
                    />
                  </button>
                </div>

                {/* Form Khusus Split Payment */}
                {isSplitPayment ? (
                  <div className="space-y-3 pt-2 border-t border-border/60">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-foreground">Pecahan Pembayaran ({splitItems.length} metode):</span>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={addSplitItem}
                        disabled={splitItems.length >= 5}
                        className="h-7 px-2.5 text-xs font-semibold gap-1 text-orange-600 border-orange-500/40 hover:bg-orange-500/10"
                      >
                        <Plus className="size-3" /> Tambah Split
                      </Button>
                    </div>

                    <div className="space-y-2.5">
                      {splitItems.map((item, idx) => (
                        <div key={item.id} className="p-3 rounded-lg border border-border/80 bg-muted/30 space-y-2 relative">
                          <div className="flex items-center justify-between text-[11px] font-bold text-muted-foreground">
                            <span>SPLIT #{idx + 1}</span>
                            {splitItems.length > 2 ? (
                              <button
                                type="button"
                                onClick={() => removeSplitItem(idx)}
                                className="text-red-500 hover:text-red-600 cursor-pointer p-0.5"
                                title="Hapus split ini"
                              >
                                <Trash className="size-3.5" />
                              </button>
                            ) : null}
                          </div>

                          <div className="grid gap-2 sm:grid-cols-2">
                            <div>
                              <label className="text-[11px] font-medium text-muted-foreground">Metode *</label>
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
                              <label className="text-[11px] font-medium text-muted-foreground">Nominal (Rp) *</label>
                              <Input
                                type="number"
                                min="0"
                                step="any"
                                placeholder="0"
                                value={item.amount}
                                onChange={(e) => updateSplitItem(idx, "amount", e.target.value)}
                                className="mt-1 h-8 font-mono text-xs bg-background font-semibold"
                                required
                              />
                            </div>
                          </div>

                          <div>
                            <Input
                              placeholder="No. Referensi / EDC / QRIS ID (opsional)"
                              value={item.reference_number}
                              onChange={(e) => updateSplitItem(idx, "reference_number", e.target.value)}
                              className="h-7 text-[11px] bg-background"
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Ringkasan Akumulasi Split */}
                    <div className="rounded-lg bg-orange-500/10 border border-orange-500/30 p-2.5 text-xs space-y-1">
                      <div className="flex justify-between text-muted-foreground">
                        <span>Total Akumulasi Split:</span>
                        <span className="font-mono font-bold text-foreground">{formatRupiah(totalSplitAmount)}</span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>Total Tagihan (Harus Lunas):</span>
                        <span className="font-mono font-medium text-orange-600 dark:text-orange-400">
                          {formatRupiah(selectedBreakdown?.balanceAmount || 0)}
                        </span>
                      </div>
                      <div className="flex justify-between border-t border-orange-500/20 pt-1 font-semibold text-foreground">
                        <span>Status Alokasi:</span>
                        <span className={cn("font-mono", totalSplitAmount === (selectedBreakdown?.balanceAmount || 0) ? "text-emerald-600 dark:text-emerald-400" : "text-amber-600 dark:text-amber-400 font-bold")}>
                          {totalSplitAmount === (selectedBreakdown?.balanceAmount || 0)
                            ? "PAS (Siap Diproses Lunas)"
                            : totalSplitAmount > (selectedBreakdown?.balanceAmount || 0)
                            ? `Lebih ${formatRupiah(totalSplitAmount - (selectedBreakdown?.balanceAmount || 0))}`
                            : `Kurang ${formatRupiah((selectedBreakdown?.balanceAmount || 0) - totalSplitAmount)}`}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : null}
              </div>

              {/* Form Normal Pembayaran Tunggal Lunas (Jika Split Payment Nonaktif) */}
              {!isSplitPayment ? (
                <>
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
                </>
              ) : null}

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
                  {isSplitPayment
                    ? `Proses Split Pembayaran (${splitItems.length} Metode - ${formatRupiah(totalSplitAmount)})`
                    : `Proses Pembayaran Pelunasan (${formatRupiah(selectedBreakdown?.balanceAmount || 0)})`}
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
