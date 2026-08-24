"use client"

import {
  AirplaneTilt,
  ArrowClockwise,
  CalendarCheck,
  CheckCircle,
  Clock,
  CreditCard,
  CurrencyCircleDollar,
  MagnifyingGlass,
  Minus,
  NavigationArrow,
  Parachute,
  Percent,
  Plus,
  Receipt,
  SplitHorizontal,
  Tag,
  Trash,
  User,
  WarningCircle,
  Waves,
  X,
} from "@phosphor-icons/react"
import { type FormEvent, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ColumnDef, DataTable } from "@/components/ui/data-table"
import { DatePicker } from "@/components/ui/date-picker"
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
import {
  ApiError,
  createBooking,
  createCustomer,
  createPayment,
  getBookings,
  getCustomers,
  getDroneRates,
  getJetskiRates,
  getParasailingRates,
  getPaymentMethods,
  type Booking,
  type Customer,
  type DroneRate,
  type JetskiRate,
  type ParasailingRate,
  type PaymentMethod,
} from "@/lib/api-client"
import {
  getStatusBadgeClass,
  sectionCardClass,
  sectionHeroClass,
} from "@/lib/ui-style"
import { cn, formatRupiah } from "@/lib/utils"

// Helper untuk membulatkan waktu saat ini ke kelipatan 30 menit berikutnya (contoh: 12:16 -> 12:30, 12:40 -> 13:00)
function getInitialRoundedTime(): string {
  const now = new Date()
  const minutes = now.getMinutes()
  if (minutes === 0) {
    return `${String(now.getHours()).padStart(2, "0")}:00`
  } else if (minutes <= 30) {
    return `${String(now.getHours()).padStart(2, "0")}:30`
  } else {
    const nextHour = (now.getHours() + 1) % 24
    return `${String(nextHour).padStart(2, "0")}:00`
  }
}

export default function ReservasiPage() {
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    return new Date().toISOString().split("T")[0]
  })
  const [bookings, setBookings] = useState<Booking[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  
  // Rate Masters
  const [jetskiRates, setJetskiRates] = useState<JetskiRate[]>([])
  const [parasailingRates, setParasailingRates] = useState<ParasailingRate[]>([])
  const [droneRates, setDroneRates] = useState<DroneRate[]>([])

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Form State - Customer
  const [customerMode, setCustomerMode] = useState<"EXISTING" | "NEW">("EXISTING")
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("")
  const [newCustomerName, setNewCustomerName] = useState<string>("")
  const [newCustomerPhone, setNewCustomerPhone] = useState<string>("")

  // Form State - Schedule
  const [isFlexibleSchedule, setIsFlexibleSchedule] = useState<boolean>(false)
  const [startTime, setStartTime] = useState<string>(() => getInitialRoundedTime())

  // Stand Alone Packages Selection
  const [enableJetski, setEnableJetski] = useState<boolean>(true)
  const [selectedJetskiRateId, setSelectedJetskiRateId] = useState<string>("")
  const [jetskiQuantity, setJetskiQuantity] = useState<number>(1)
  const [jetskiDiscountAmount, setJetskiDiscountAmount] = useState<string>("")
  const [jetskiDiscountPercent, setJetskiDiscountPercent] = useState<string>("")

  const [enableParasailing, setEnableParasailing] = useState<boolean>(false)
  const [selectedParasailingRateId, setSelectedParasailingRateId] = useState<string>("")
  const [parasailingQuantity, setParasailingQuantity] = useState<number>(1)
  const [parasailingDiscountAmount, setParasailingDiscountAmount] = useState<string>("")
  const [parasailingDiscountPercent, setParasailingDiscountPercent] = useState<string>("")

  const [enableDrone, setEnableDrone] = useState<boolean>(false)
  const [selectedDroneRateId, setSelectedDroneRateId] = useState<string>("")
  const [droneQuantity, setDroneQuantity] = useState<number>(1)
  const [droneDiscountAmount, setDroneDiscountAmount] = useState<string>("")
  const [droneDiscountPercent, setDroneDiscountPercent] = useState<string>("")

  // Biaya Tambahan Kustom & Diskon Global (Opsional)
  const [additionalFee, setAdditionalFee] = useState<string>("")
  const [additionalFeeNote, setAdditionalFeeNote] = useState<string>("")
  const [notes, setNotes] = useState<string>("")

  // Payment Option: Lunas vs DP vs Bayar Nanti
  const [paymentOption, setPaymentOption] = useState<"NONE" | "FULL" | "DP">("NONE")
  const [dpAmount, setDpAmount] = useState<string>("")
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([])
  const [selectedPaymentMethodId, setSelectedPaymentMethodId] = useState<string>("")
  const [paymentRefNumber, setPaymentRefNumber] = useState<string>("")
  
  // Split Payment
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

  const [isSubmitting, setIsSubmitting] = useState(false)

  // Helper split recalculation
  function recalculateSplitList(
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

  useEffect(() => {
    setIsLoading(true)
    Promise.all([
      getCustomers(),
      getJetskiRates(),
      getParasailingRates(),
      getDroneRates(),
      getPaymentMethods(),
    ])
      .then(([custList, jRates, pRates, dRates, pMethods]) => {
        setCustomers(custList || [])
        if (custList && custList.length > 0) {
          setSelectedCustomerId(String(custList[0].customer_id))
        }

        setJetskiRates(jRates || [])
        if (jRates && jRates.length > 0) {
          setSelectedJetskiRateId(String(jRates[0].jetski_rate_id))
        }

        setParasailingRates(pRates || [])
        if (pRates && pRates.length > 0) {
          setSelectedParasailingRateId(String(pRates[0].parasailing_rate_id))
        }

        setDroneRates(dRates || [])
        if (dRates && dRates.length > 0) {
          setSelectedDroneRateId(String(dRates[0].drone_rate_id))
        }

        setPaymentMethods(pMethods || [])
        if (pMethods && pMethods.length > 0) {
          const activeM = pMethods.find((m) => m.is_active) ?? pMethods[0]
          setSelectedPaymentMethodId(String(activeM.payment_method_id))
        }
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat master data."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }, [])

  // Selected Objects
  const selectedJetskiRate = useMemo(() => {
    if (!enableJetski) return null
    return jetskiRates.find((r) => String(r.jetski_rate_id) === selectedJetskiRateId) ?? null
  }, [enableJetski, jetskiRates, selectedJetskiRateId])

  const selectedParasailingRate = useMemo(() => {
    if (!enableParasailing) return null
    return parasailingRates.find((r) => String(r.parasailing_rate_id) === selectedParasailingRateId) ?? null
  }, [enableParasailing, parasailingRates, selectedParasailingRateId])

  const selectedDroneRate = useMemo(() => {
    if (!enableDrone) return null
    return droneRates.find((r) => String(r.drone_rate_id) === selectedDroneRateId) ?? null
  }, [enableDrone, droneRates, selectedDroneRateId])

  // Calculation per Package
  const jetskiCalc = useMemo(() => {
    if (!enableJetski || !selectedJetskiRate) {
      return { gross: 0, discPctVal: 0, discAmtVal: 0, totalDisc: 0, net: 0, duration: 30 }
    }
    const gross = selectedJetskiRate.price * Math.max(1, jetskiQuantity)
    const pct = Math.min(100, Math.max(0, Number(jetskiDiscountPercent) || 0))
    const amt = Math.max(0, Number(jetskiDiscountAmount) || 0)
    const pctVal = (gross * pct) / 100
    const totalDisc = Math.min(gross, pctVal + amt)
    const net = Math.max(0, gross - totalDisc)
    return { gross, discPctVal: pctVal, discAmtVal: amt, totalDisc, net, duration: selectedJetskiRate.duration_minutes || 30 }
  }, [enableJetski, selectedJetskiRate, jetskiQuantity, jetskiDiscountPercent, jetskiDiscountAmount])

  const parasailingCalc = useMemo(() => {
    if (!enableParasailing || !selectedParasailingRate) {
      return { gross: 0, discPctVal: 0, discAmtVal: 0, totalDisc: 0, net: 0, duration: selectedParasailingRate?.duration_minutes || 15 }
    }
    const gross = selectedParasailingRate.price * Math.max(1, parasailingQuantity)
    const pct = Math.min(100, Math.max(0, Number(parasailingDiscountPercent) || 0))
    const amt = Math.max(0, Number(parasailingDiscountAmount) || 0)
    const pctVal = (gross * pct) / 100
    const totalDisc = Math.min(gross, pctVal + amt)
    const net = Math.max(0, gross - totalDisc)
    return { gross, discPctVal: pctVal, discAmtVal: amt, totalDisc, net, duration: selectedParasailingRate.duration_minutes || 15 }
  }, [enableParasailing, selectedParasailingRate, parasailingQuantity, parasailingDiscountPercent, parasailingDiscountAmount])

  const droneCalc = useMemo(() => {
    if (!enableDrone || !selectedDroneRate) {
      return { gross: 0, discPctVal: 0, discAmtVal: 0, totalDisc: 0, net: 0 }
    }
    const gross = selectedDroneRate.price * Math.max(1, droneQuantity)
    const pct = Math.min(100, Math.max(0, Number(droneDiscountPercent) || 0))
    const amt = Math.max(0, Number(droneDiscountAmount) || 0)
    const pctVal = (gross * pct) / 100
    const totalDisc = Math.min(gross, pctVal + amt)
    const net = Math.max(0, gross - totalDisc)
    return { gross, discPctVal: pctVal, discAmtVal: amt, totalDisc, net }
  }, [enableDrone, selectedDroneRate, droneQuantity, droneDiscountPercent, droneDiscountAmount])

  const parsedAdditionalFee = Math.max(0, Number(additionalFee) || 0)

  // Subtotal & Grand Total Aggregations
  const subtotalGross = jetskiCalc.gross + parasailingCalc.gross + droneCalc.gross + parsedAdditionalFee
  const totalItemDiscounts = jetskiCalc.totalDisc + parasailingCalc.totalDisc + droneCalc.totalDisc
  const grandTotal = Math.max(0, subtotalGross - totalItemDiscounts)

  const parsedDpAmount = Math.max(0, Number(dpAmount) || 0)
  const targetPaymentAmount = paymentOption === "FULL" ? grandTotal : paymentOption === "DP" ? parsedDpAmount : 0
  const remainingBill = Math.max(0, grandTotal - (paymentOption === "FULL" ? grandTotal : paymentOption === "DP" ? parsedDpAmount : 0))

  // Sesi Waktu
  const durationMinutes = Math.max(jetskiCalc.duration, parasailingCalc.duration, 30)

  const calculatedTimes = useMemo(() => {
    try {
      if (isFlexibleSchedule || !startTime) {
        const start = new Date(`${selectedDate}T08:00:00`)
        const end = new Date(`${selectedDate}T18:00:00`)
        return {
          startIso: start.toISOString(),
          endIso: end.toISOString(),
          endTimeStr: "18:00",
          isFlexible: true,
        }
      }

      const [hours, minutes] = startTime.split(":").map(Number)
      const start = new Date(`${selectedDate}T${String(hours || 0).padStart(2, "0")}:${String(minutes || 0).padStart(2, "0")}:00`)
      const end = new Date(start.getTime() + durationMinutes * 60 * 1000)
      return {
        startIso: start.toISOString(),
        endIso: end.toISOString(),
        endTimeStr: `${String(end.getHours()).padStart(2, "0")}:${String(end.getMinutes()).padStart(2, "0")}`,
        isFlexible: false,
      }
    } catch {
      return {
        startIso: new Date().toISOString(),
        endIso: new Date().toISOString(),
        endTimeStr: "00:00",
        isFlexible: false,
      }
    }
  }, [selectedDate, startTime, durationMinutes, isFlexibleSchedule])

  async function handleCreateBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!enableJetski && !enableParasailing && !enableDrone) {
      toast.error("Pilih minimal salah satu paket (Jetski, Parasailing, atau Drone).")
      return
    }

    let finalCustomerId: number | null = null

    if (customerMode === "NEW") {
      if (!newCustomerName.trim()) {
        toast.error("Nama customer baru wajib diisi.")
        return
      }
      if (!newCustomerPhone.trim()) {
        toast.error("Nomor telepon customer baru wajib diisi.")
        return
      }
    } else {
      if (!selectedCustomerId) {
        toast.error("Pilih customer terlebih dahulu.")
        return
      }
      finalCustomerId = Number(selectedCustomerId)
    }

    // Validasi DP
    if (paymentOption === "DP") {
      if (parsedDpAmount <= 0) {
        toast.error("Nominal DP (Down Payment) wajib diisi jika status belum lunas.")
        return
      }
      if (parsedDpAmount >= grandTotal && grandTotal > 0) {
        toast.error("Nominal DP sama atau melebihi total tagihan. Gunakan opsi 'Bayar Lunas'.")
        return
      }
    }

    // Validasi Pembayaran jika FULL atau DP
    if (paymentOption !== "NONE") {
      if (isSplitPayment) {
        if (splitItems.length < 2) {
          toast.error("Split pembayaran membutuhkan minimal 2 metode.")
          return
        }
        for (let i = 0; i < splitItems.length; i++) {
          const item = splitItems[i]
          if (!item.payment_method_id) {
            toast.error(`Pilih metode pembayaran pada Split #${i + 1}.`)
            return
          }
          const amt = Number(item.amount)
          if (isNaN(amt) || amt <= 0) {
            toast.error(`Masukkan nominal valid pada Split #${i + 1}.`)
            return
          }
        }
        const totalSplit = splitItems.reduce((s, it) => s + (Number(it.amount) || 0), 0)
        if (totalSplit !== targetPaymentAmount) {
          toast.error(`Total split (${formatRupiah(totalSplit)}) harus sama dengan tagihan pembayaran (${formatRupiah(targetPaymentAmount)}).`)
          return
        }
      } else {
        if (!selectedPaymentMethodId) {
          toast.error("Pilih metode pembayaran.")
          return
        }
      }
    }

    setIsSubmitting(true)
    try {
      // 1. Buat Customer Baru jika perlu
      if (customerMode === "NEW") {
        const createdCust = await createCustomer({
          customer_name: newCustomerName.trim(),
          phone_number: newCustomerPhone.trim(),
        })
        finalCustomerId = createdCust.customer_id
        setCustomers((prev) => [createdCust, ...prev])
        setSelectedCustomerId(String(createdCust.customer_id))
      }

      if (!finalCustomerId) {
        toast.error("Gagal mendapatkan ID customer.")
        return
      }

      // 2. Siapkan Details Jetski (jika aktif)
      const details = []
      if (enableJetski && selectedJetskiRate) {
        details.push({
          jetski_rate_id: selectedJetskiRate.jetski_rate_id,
          quantity: jetskiQuantity,
          unit_price: selectedJetskiRate.price,
          price: selectedJetskiRate.price,
          duration_minutes: selectedJetskiRate.duration_minutes || 30,
        })
      }

      const newBooking = await createBooking({
        customer_id: finalCustomerId,
        booking_date: selectedDate,
        start_time: calculatedTimes.startIso,
        end_time: calculatedTimes.endIso,
        duration_minutes: durationMinutes,
        parasailing_rate_id: enableParasailing && selectedParasailingRate ? selectedParasailingRate.parasailing_rate_id : undefined,
        drone_rate_id: enableDrone && selectedDroneRate ? selectedDroneRate.drone_rate_id : undefined,
        additional_fee: parsedAdditionalFee > 0 ? parsedAdditionalFee : undefined,
        additional_fee_note: additionalFeeNote.trim() || undefined,
        discount_amount: totalItemDiscounts > 0 ? totalItemDiscounts : undefined,
        status: "CONFIRMED",
        notes: notes || undefined,
        details,
      })

      // 3. Proses Pembayaran Langsung (Lunas / DP) jika ada
      if (paymentOption !== "NONE" && newBooking?.booking_id && targetPaymentAmount > 0) {
        if (isSplitPayment) {
          for (let i = 0; i < splitItems.length; i++) {
            const item = splitItems[i]
            await createPayment({
              booking_id: newBooking.booking_id,
              payment_method_id: Number(item.payment_method_id),
              payment_type: paymentOption === "FULL" ? "FULL" : "DP",
              amount: Number(item.amount),
              reference_number: item.reference_number.trim() || undefined,
              notes: `[Direct Split ${i + 1}/${splitItems.length}] (${paymentOption === "FULL" ? "Pelunasan" : "Uang Muka DP"})`,
            })
          }
        } else {
          await createPayment({
            booking_id: newBooking.booking_id,
            payment_method_id: Number(selectedPaymentMethodId),
            payment_type: paymentOption === "FULL" ? "FULL" : "DP",
            amount: targetPaymentAmount,
            reference_number: paymentRefNumber.trim() || undefined,
            notes: paymentOption === "FULL" ? "Pembayaran Lunas Kasir POS" : "Pembayaran DP (Uang Muka) POS",
          })
        }
      }

      toast.success(
        paymentOption === "FULL"
          ? `Reservasi & Pembayaran Lunas (${formatRupiah(grandTotal)}) Berhasil!`
          : paymentOption === "DP"
          ? `Reservasi & DP (${formatRupiah(parsedDpAmount)}) Berhasil! Sisa tagihan: ${formatRupiah(remainingBill)}`
          : `Reservasi Berhasil Dibuat! (Belum Bayar)`
      )

      // Reset Form
      setNotes("")
      setAdditionalFee("")
      setAdditionalFeeNote("")
      setJetskiDiscountAmount("")
      setJetskiDiscountPercent("")
      setParasailingDiscountAmount("")
      setParasailingDiscountPercent("")
      setDroneDiscountAmount("")
      setDroneDiscountPercent("")
      setDpAmount("")
      setPaymentOption("NONE")
      setPaymentRefNumber("")
      setIsSplitPayment(false)
      setNewCustomerName("")
      setNewCustomerPhone("")
      setCustomerMode("EXISTING")
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal menyimpan reservasi."
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  function formatDurationDisplay(minutes: number) {
    if (minutes < 60) return `${minutes} Menit`
    const h = Math.floor(minutes / 60)
    const m = minutes % 60
    return m > 0 ? `${h} Jam ${m} Menit` : `${h} Jam`
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className={cn(sectionHeroClass, "p-5 sm:p-6")}>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-xl bg-orange-500/10 text-orange-500">
              <CalendarCheck className="size-6" weight="duotone" />
            </div>
            <div>
              <h1 className="font-heading text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                Input Reservasi Tamu
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Formulir pendaftaran paket wisata: Jetski, Parasailing, dan Drone Dokumentasi.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link href="/antrean">
              <Button variant="outline" className="text-xs font-semibold gap-1.5 border-orange-500/40 text-orange-600 dark:text-orange-400 bg-background hover:bg-orange-500/10">
                <Receipt className="size-4" />
                <span>Lihat Antrean Booking</span>
              </Button>
            </Link>
            <Link href="/operasional">
              <Button variant="outline" className="text-xs font-semibold gap-1.5 border-border">
                <Waves className="size-4" />
                <span>Control Room Dermaga</span>
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {error ? (
        <Alert variant="destructive">
          <WarningCircle className="size-4" />
          <AlertTitle>Gagal Memuat Data</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* Main Single Column Form */}
      <PermissionGate permission="BOOKING_MANAGE">
        <form onSubmit={handleCreateBooking} className="max-w-4xl mx-auto space-y-5 pb-12">
          
          {/* 1. DATA PELANGGAN */}
          <Card className={cn(sectionCardClass, "border-border shadow-xs")}>
            <CardHeader className="pb-3 border-b border-border/50">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle className="text-sm font-bold text-foreground uppercase tracking-wider flex items-center gap-2">
                  <User className="size-4 text-orange-500" weight="bold" />
                  <span>1. Data Pelanggan *</span>
                </CardTitle>
                <div className="grid grid-cols-2 gap-1 p-1 bg-muted/60 rounded-lg border border-border/60 text-xs sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setCustomerMode("EXISTING")}
                    className={cn(
                      "flex items-center justify-center py-1 px-3 rounded-md font-semibold text-xs transition-all cursor-pointer",
                      customerMode === "EXISTING"
                        ? "bg-orange-500 text-white shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Pilih Terdaftar
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomerMode("NEW")}
                    className={cn(
                      "flex items-center justify-center gap-1 py-1 px-3 rounded-md font-semibold text-xs transition-all cursor-pointer",
                      customerMode === "NEW"
                        ? "bg-orange-500 text-white shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <Plus className="size-3.5" /> Baru
                  </button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              {customerMode === "EXISTING" ? (
                <div>
                  <label className="text-xs font-semibold text-muted-foreground">Pilih Pelanggan Terdaftar</label>
                  <Select value={selectedCustomerId} onValueChange={(val) => setSelectedCustomerId(val ?? "")}>
                    <SelectTrigger className="mt-1 bg-background text-xs font-medium">
                      <SelectValue placeholder="Pilih Pelanggan" />
                    </SelectTrigger>
                    <SelectContent>
                      {customers.map((c) => (
                        <SelectItem key={c.customer_id} value={String(c.customer_id)}>
                          <span className="font-medium text-foreground">{c.customer_name}</span>
                          <span className="text-muted-foreground font-mono text-xs"> — {c.phone_number || "No HP -"}</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <p className="text-[11px] text-muted-foreground mt-1.5">
                    Format tampilan: <span className="font-semibold text-foreground">Nama Pelanggan – Nomor HP</span>
                  </p>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground">
                      Nama Lengkap Customer *
                    </label>
                    <Input
                      placeholder="Contoh: Budi Pratama"
                      value={newCustomerName}
                      onChange={(e) => setNewCustomerName(e.target.value)}
                      className="mt-1 text-xs bg-background"
                      required={customerMode === "NEW"}
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground">
                      Nomor Telepon / WhatsApp *
                    </label>
                    <Input
                      placeholder="Contoh: 081234567890"
                      value={newCustomerPhone}
                      onChange={(e) => setNewCustomerPhone(e.target.value)}
                      className="mt-1 font-mono text-xs bg-background"
                      required={customerMode === "NEW"}
                    />
                  </div>
                  <p className="col-span-full text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                    * Data customer baru akan otomatis disimpan ke master data & siap ditransaksikan.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* 2. JADWAL SEWA */}
          <Card className={cn(sectionCardClass, "border-border shadow-xs")}>
            <CardHeader className="pb-3 border-b border-border/50">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle className="text-sm font-bold text-foreground uppercase tracking-wider flex items-center gap-2">
                  <Clock className="size-4 text-orange-500" weight="bold" />
                  <span>2. Jadwal & Waktu Sewa</span>
                </CardTitle>
                <div className="grid grid-cols-2 gap-1 p-1 bg-muted/60 rounded-lg border border-border/60 text-xs sm:w-auto">
                  <button
                    type="button"
                    onClick={() => setIsFlexibleSchedule(false)}
                    className={cn(
                      "flex items-center justify-center py-1 px-3 rounded-md font-semibold text-xs transition-all cursor-pointer",
                      !isFlexibleSchedule
                        ? "bg-orange-500 text-white shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Jam Spesifik
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsFlexibleSchedule(true)}
                    className={cn(
                      "flex items-center justify-center py-1 px-3 rounded-md font-semibold text-xs transition-all cursor-pointer gap-1",
                      isFlexibleSchedule
                        ? "bg-emerald-600 text-white shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <span>Open Ticket</span>
                  </button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground">
                    Tanggal Sewa *
                  </label>
                  <div className="mt-1">
                    <DatePicker
                      value={selectedDate ? new Date(selectedDate + "T00:00:00") : undefined}
                      onChange={(d) => {
                        if (d) {
                          const year = d.getFullYear()
                          const month = String(d.getMonth() + 1).padStart(2, "0")
                          const day = String(d.getDate()).padStart(2, "0")
                          setSelectedDate(`${year}-${month}-${day}`)
                        }
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-muted-foreground">
                      {isFlexibleSchedule ? "Status Jam Kedatangan" : "Jam Mulai (Opsional)"}
                    </label>
                    <span className="text-[11px] text-muted-foreground italic">
                      {isFlexibleSchedule ? "Seharian" : "Bebas/Fleksibel"}
                    </span>
                  </div>
                  {isFlexibleSchedule ? (
                    <div className="mt-1 flex items-center justify-between px-3 py-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-700 dark:text-emerald-300 font-medium h-9">
                      <span className="truncate">Bebas Datang (08:00 - 18:00 WIB)</span>
                      <Badge variant="outline" className="text-[10px] border-emerald-500/40 bg-emerald-500/20 font-bold shrink-0 ml-1">
                        Fleksibel
                      </Badge>
                    </div>
                  ) : (
                    <Input
                      type="time"
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      placeholder="Opsional (Kosongkan jika fleksibel)"
                      className="mt-1 bg-background"
                    />
                  )}
                </div>
              </div>
            </CardContent>
          </Card>

          {/* 3. PAKET WISATA & LAYANAN (STAND ALONE COMBINATION) */}
          <div className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                <Waves className="size-4 text-orange-500" weight="bold" />
                <span>3. Pilihan Paket Wisata (Kombinasi Mandiri)</span>
              </h2>
              <span className="text-xs text-muted-foreground">Centang paket yang diambil tamu</span>
            </div>

            {/* 3.1 PAKET JETSKI */}
            <div className={cn(
              "rounded-xl border transition-all p-4 space-y-3.5",
              enableJetski ? "border-orange-500/50 bg-orange-500/5 shadow-xs" : "border-border bg-muted/30 opacity-75"
            )}>
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={enableJetski}
                    onChange={(e) => setEnableJetski(e.target.checked)}
                    className="size-4 rounded border-orange-500 accent-orange-500"
                  />
                  <span className="text-sm font-bold text-foreground flex items-center gap-1.5">
                    <Waves className="size-4 text-orange-500" />
                    <span>Paket Safari Jetski</span>
                  </span>
                </label>
                {enableJetski && selectedJetskiRate ? (
                  <Badge variant="outline" className="border-orange-500/40 text-orange-600 dark:text-orange-400 bg-orange-500/10 font-bold">
                    Subtotal: {formatRupiah(jetskiCalc.net)}
                  </Badge>
                ) : null}
              </div>

              {enableJetski ? (
                <div className="space-y-3 pt-1 border-t border-orange-500/20">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-semibold text-foreground">Paket Tarif Jetski *</label>
                      <Select
                        value={selectedJetskiRateId}
                        onValueChange={(val) => setSelectedJetskiRateId(val ?? "")}
                      >
                        <SelectTrigger className="mt-1 bg-card text-xs">
                          <SelectValue placeholder="Pilih Paket Tarif" />
                        </SelectTrigger>
                        <SelectContent>
                          {jetskiRates.map((rate) => (
                            <SelectItem key={rate.jetski_rate_id} value={String(rate.jetski_rate_id)}>
                              {rate.rate_name} ({rate.duration_minutes} Mnt) — {formatRupiah(rate.price)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-foreground">Berapa Banyak Jetski? *</label>
                      <div className="mt-1 flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => setJetskiQuantity((q) => Math.max(1, q - 1))}
                          className="size-9 shrink-0 border-border bg-card"
                        >
                          <Minus className="size-4" />
                        </Button>
                        <Input
                          type="number"
                          min="1"
                          max="20"
                          value={jetskiQuantity}
                          onChange={(e) => setJetskiQuantity(Math.max(1, Number(e.target.value) || 1))}
                          className="text-center font-mono font-bold text-sm bg-card"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => setJetskiQuantity((q) => Math.min(20, q + 1))}
                          className="size-9 shrink-0 border-border bg-card"
                        >
                          <Plus className="size-4" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Diskon Khusus Jetski */}
                  <div className="rounded-lg bg-card p-3 border border-border space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-muted-foreground flex items-center gap-1">
                        <Tag className="size-3.5 text-emerald-600 dark:text-emerald-400" /> Diskon Khusus Jetski
                      </span>
                      {jetskiCalc.totalDisc > 0 ? (
                        <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                          - {formatRupiah(jetskiCalc.totalDisc)}
                        </span>
                      ) : null}
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div className="relative">
                        <Input
                          type="number"
                          min="0"
                          step="1000"
                          placeholder="Diskon Nominal (Rp)"
                          value={jetskiDiscountAmount}
                          onChange={(e) => setJetskiDiscountAmount(e.target.value)}
                          className="h-8 text-xs font-mono pr-7 bg-background"
                        />
                        <span className="absolute right-2.5 top-2 text-[10px] text-muted-foreground font-semibold">Rp</span>
                      </div>
                      <div className="relative">
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          step="1"
                          placeholder="Diskon Persen (%)"
                          value={jetskiDiscountPercent}
                          onChange={(e) => setJetskiDiscountPercent(e.target.value)}
                          className="h-8 text-xs font-mono pr-7 bg-background"
                        />
                        <span className="absolute right-2.5 top-2 text-[10px] text-muted-foreground font-semibold">%</span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>

            {/* 3.2 PAKET PARASAILING */}
            <div className={cn(
              "rounded-xl border transition-all p-4 space-y-3.5",
              enableParasailing ? "border-sky-500/50 bg-sky-500/5 shadow-xs" : "border-border bg-muted/30 opacity-75"
            )}>
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={enableParasailing}
                    onChange={(e) => setEnableParasailing(e.target.checked)}
                    className="size-4 rounded border-sky-500 accent-sky-500"
                  />
                  <span className="text-sm font-bold text-foreground flex items-center gap-1.5">
                    <Parachute className="size-4 text-sky-500" />
                    <span>Paket Parasailing (Stand Alone / Add-on)</span>
                  </span>
                </label>
                {enableParasailing && selectedParasailingRate ? (
                  <Badge variant="outline" className="border-sky-500/40 text-sky-600 dark:text-sky-400 bg-sky-500/10 font-bold">
                    Subtotal: {formatRupiah(parasailingCalc.net)}
                  </Badge>
                ) : null}
              </div>

              {enableParasailing ? (
                <div className="space-y-3 pt-1 border-t border-sky-500/20">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-semibold text-foreground">Paket Tarif Parasailing *</label>
                      <Select
                        value={selectedParasailingRateId}
                        onValueChange={(val) => setSelectedParasailingRateId(val ?? "")}
                      >
                        <SelectTrigger className="mt-1 bg-card text-xs">
                          <SelectValue placeholder="Pilih Tarif Parasailing" />
                        </SelectTrigger>
                        <SelectContent>
                          {parasailingRates.map((pr) => (
                            <SelectItem key={pr.parasailing_rate_id} value={String(pr.parasailing_rate_id)}>
                              {pr.rate_name} ({pr.duration_minutes} mnt) — {formatRupiah(pr.price)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-foreground">Jumlah Orang / Tiket</label>
                      <div className="mt-1 flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => setParasailingQuantity((q) => Math.max(1, q - 1))}
                          className="size-9 shrink-0 border-border bg-card"
                        >
                          <Minus className="size-4" />
                        </Button>
                        <Input
                          type="number"
                          min="1"
                          max="20"
                          value={parasailingQuantity}
                          onChange={(e) => setParasailingQuantity(Math.max(1, Number(e.target.value) || 1))}
                          className="text-center font-mono font-bold text-sm bg-card"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => setParasailingQuantity((q) => Math.min(20, q + 1))}
                          className="size-9 shrink-0 border-border bg-card"
                        >
                          <Plus className="size-4" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Diskon Khusus Parasailing */}
                  <div className="rounded-lg bg-card p-3 border border-border space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-muted-foreground flex items-center gap-1">
                        <Tag className="size-3.5 text-emerald-600 dark:text-emerald-400" /> Diskon Khusus Parasailing
                      </span>
                      {parasailingCalc.totalDisc > 0 ? (
                        <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                          - {formatRupiah(parasailingCalc.totalDisc)}
                        </span>
                      ) : null}
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div className="relative">
                        <Input
                          type="number"
                          min="0"
                          step="1000"
                          placeholder="Diskon Nominal (Rp)"
                          value={parasailingDiscountAmount}
                          onChange={(e) => setParasailingDiscountAmount(e.target.value)}
                          className="h-8 text-xs font-mono pr-7 bg-background"
                        />
                        <span className="absolute right-2.5 top-2 text-[10px] text-muted-foreground font-semibold">Rp</span>
                      </div>
                      <div className="relative">
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          step="1"
                          placeholder="Diskon Persen (%)"
                          value={parasailingDiscountPercent}
                          onChange={(e) => setParasailingDiscountPercent(e.target.value)}
                          className="h-8 text-xs font-mono pr-7 bg-background"
                        />
                        <span className="absolute right-2.5 top-2 text-[10px] text-muted-foreground font-semibold">%</span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>

            {/* 3.3 PAKET DOKUMENTASI DRONE */}
            <div className={cn(
              "rounded-xl border transition-all p-4 space-y-3.5",
              enableDrone ? "border-purple-500/50 bg-purple-500/5 shadow-xs" : "border-border bg-muted/30 opacity-75"
            )}>
              <div className="flex items-center justify-between">
                <label className="flex items-center gap-2.5 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={enableDrone}
                    onChange={(e) => setEnableDrone(e.target.checked)}
                    className="size-4 rounded border-purple-500 accent-purple-500"
                  />
                  <span className="text-sm font-bold text-foreground flex items-center gap-1.5">
                    <AirplaneTilt className="size-4 text-purple-500" />
                    <span>Paket Dokumentasi Drone (Stand Alone / Add-on)</span>
                  </span>
                </label>
                {enableDrone && selectedDroneRate ? (
                  <Badge variant="outline" className="border-purple-500/40 text-purple-600 dark:text-purple-400 bg-purple-500/10 font-bold">
                    Subtotal: {formatRupiah(droneCalc.net)}
                  </Badge>
                ) : null}
              </div>

              {enableDrone ? (
                <div className="space-y-3 pt-1 border-t border-purple-500/20">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="text-xs font-semibold text-foreground">Paket Tarif Drone *</label>
                      <Select
                        value={selectedDroneRateId}
                        onValueChange={(val) => setSelectedDroneRateId(val ?? "")}
                      >
                        <SelectTrigger className="mt-1 bg-card text-xs">
                          <SelectValue placeholder="Pilih Tarif Drone" />
                        </SelectTrigger>
                        <SelectContent>
                          {droneRates.map((dr) => (
                            <SelectItem key={dr.drone_rate_id} value={String(dr.drone_rate_id)}>
                              {dr.rate_name} — {formatRupiah(dr.price)} {dr.remark ? `(${dr.remark})` : ""}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="text-xs font-semibold text-foreground">Jumlah Sesi / Video</label>
                      <div className="mt-1 flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => setDroneQuantity((q) => Math.max(1, q - 1))}
                          className="size-9 shrink-0 border-border bg-card"
                        >
                          <Minus className="size-4" />
                        </Button>
                        <Input
                          type="number"
                          min="1"
                          max="10"
                          value={droneQuantity}
                          onChange={(e) => setDroneQuantity(Math.max(1, Number(e.target.value) || 1))}
                          className="text-center font-mono font-bold text-sm bg-card"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="icon"
                          onClick={() => setDroneQuantity((q) => Math.min(10, q + 1))}
                          className="size-9 shrink-0 border-border bg-card"
                        >
                          <Plus className="size-4" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Diskon Khusus Drone */}
                  <div className="rounded-lg bg-card p-3 border border-border space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-muted-foreground flex items-center gap-1">
                        <Tag className="size-3.5 text-emerald-600 dark:text-emerald-400" /> Diskon Khusus Drone
                      </span>
                      {droneCalc.totalDisc > 0 ? (
                        <span className="font-mono text-emerald-600 dark:text-emerald-400 font-bold">
                          - {formatRupiah(droneCalc.totalDisc)}
                        </span>
                      ) : null}
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div className="relative">
                        <Input
                          type="number"
                          min="0"
                          step="1000"
                          placeholder="Diskon Nominal (Rp)"
                          value={droneDiscountAmount}
                          onChange={(e) => setDroneDiscountAmount(e.target.value)}
                          className="h-8 text-xs font-mono pr-7 bg-background"
                        />
                        <span className="absolute right-2.5 top-2 text-[10px] text-muted-foreground font-semibold">Rp</span>
                      </div>
                      <div className="relative">
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          step="1"
                          placeholder="Diskon Persen (%)"
                          value={droneDiscountPercent}
                          onChange={(e) => setDroneDiscountPercent(e.target.value)}
                          className="h-8 text-xs font-mono pr-7 bg-background"
                        />
                        <span className="absolute right-2.5 top-2 text-[10px] text-muted-foreground font-semibold">%</span>
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}
            </div>

            {/* 3.4 BIAYA TAMBAHAN KUSTOM */}
            <div className="rounded-xl border border-border bg-card p-4 space-y-3">
              <span className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Plus className="size-3.5 text-amber-500" />
                <span>Biaya Tambahan Manual / Khusus (Opsional)</span>
              </span>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[11px] font-semibold text-muted-foreground">Nominal Biaya Tambahan (Rp)</label>
                  <Input
                    type="number"
                    min="0"
                    step="1000"
                    placeholder="0 (misal: 150000)"
                    value={additionalFee}
                    onChange={(e) => setAdditionalFee(e.target.value)}
                    className="mt-1 font-mono text-xs bg-background"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-muted-foreground">Keterangan Biaya Tambahan</label>
                  <Input
                    placeholder="Contoh: Charge bensin luar jalur, guide khusus, dll."
                    value={additionalFeeNote}
                    onChange={(e) => setAdditionalFeeNote(e.target.value)}
                    className="mt-1 text-xs bg-background"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* 4. RINGKASAN TAGIHAN */}
          <div className="rounded-xl border border-orange-500/30 bg-orange-500/5 p-4 space-y-2.5">
            <p className="text-xs font-bold text-orange-600 dark:text-orange-400 uppercase tracking-wider flex items-center gap-1.5">
              <Receipt className="size-4" />
              <span>Ringkasan Rincian Tagihan</span>
            </p>
            
            <div className="space-y-1.5 text-xs">
              {enableJetski && selectedJetskiRate ? (
                <div className="flex justify-between text-muted-foreground">
                  <span>Jetski ({jetskiQuantity} Unit · {selectedJetskiRate.rate_name}):</span>
                  <span className="font-mono font-medium text-foreground">
                    {jetskiCalc.totalDisc > 0 ? (
                      <span className="line-through text-muted-foreground mr-1.5">{formatRupiah(jetskiCalc.gross)}</span>
                    ) : null}
                    {formatRupiah(jetskiCalc.net)}
                  </span>
                </div>
              ) : null}

              {enableParasailing && selectedParasailingRate ? (
                <div className="flex justify-between text-muted-foreground">
                  <span>Parasailing ({parasailingQuantity} Tiket · {selectedParasailingRate.rate_name}):</span>
                  <span className="font-mono font-medium text-foreground">
                    {parasailingCalc.totalDisc > 0 ? (
                      <span className="line-through text-muted-foreground mr-1.5">{formatRupiah(parasailingCalc.gross)}</span>
                    ) : null}
                    {formatRupiah(parasailingCalc.net)}
                  </span>
                </div>
              ) : null}

              {enableDrone && selectedDroneRate ? (
                <div className="flex justify-between text-muted-foreground">
                  <span>Dokumentasi Drone ({droneQuantity} Sesi · {selectedDroneRate.rate_name}):</span>
                  <span className="font-mono font-medium text-foreground">
                    {droneCalc.totalDisc > 0 ? (
                      <span className="line-through text-muted-foreground mr-1.5">{formatRupiah(droneCalc.gross)}</span>
                    ) : null}
                    {formatRupiah(droneCalc.net)}
                  </span>
                </div>
              ) : null}

              {parsedAdditionalFee > 0 ? (
                <div className="flex justify-between text-muted-foreground">
                  <span>Biaya Tambahan ({additionalFeeNote || "Kustom"}):</span>
                  <span className="font-mono font-medium text-foreground">{formatRupiah(parsedAdditionalFee)}</span>
                </div>
              ) : null}

              {totalItemDiscounts > 0 ? (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400 border-t border-border/60 pt-1 font-semibold">
                  <span>Total Potongan Diskon:</span>
                  <span className="font-mono">- {formatRupiah(totalItemDiscounts)}</span>
                </div>
              ) : null}
            </div>

            <div className="border-t border-orange-500/30 pt-2 flex items-center justify-between text-sm sm:text-base font-bold text-foreground">
              <span>Total Tagihan Reservasi:</span>
              <span className="font-mono text-orange-600 dark:text-orange-400 text-lg sm:text-xl">
                {formatRupiah(grandTotal)}
              </span>
            </div>
          </div>

          {/* 5. PEMBAYARAN & DP (DOWN PAYMENT) */}
          <Card className={cn(sectionCardClass, "border-emerald-500/30 bg-emerald-500/5 shadow-xs")}>
            <CardHeader className="pb-3 border-b border-emerald-500/20">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle className="text-sm font-bold text-foreground uppercase tracking-wider flex items-center gap-2">
                  <CurrencyCircleDollar className="size-5 text-emerald-600 dark:text-emerald-400" weight="bold" />
                  <span>5. Status Pembayaran & Uang Muka (DP)</span>
                </CardTitle>
                <div className="grid grid-cols-3 gap-1 p-1 bg-card rounded-lg border border-border text-xs">
                  <button
                    type="button"
                    onClick={() => setPaymentOption("NONE")}
                    className={cn(
                      "py-1 px-2.5 rounded-md font-semibold text-xs transition-all cursor-pointer",
                      paymentOption === "NONE" ? "bg-muted text-foreground font-bold shadow-xs" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Bayar Nanti
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentOption("DP")}
                    className={cn(
                      "py-1 px-2.5 rounded-md font-semibold text-xs transition-all cursor-pointer",
                      paymentOption === "DP" ? "bg-amber-500 text-white font-bold shadow-xs" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Uang Muka (DP)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaymentOption("FULL")}
                    className={cn(
                      "py-1 px-2.5 rounded-md font-semibold text-xs transition-all cursor-pointer",
                      paymentOption === "FULL" ? "bg-emerald-600 text-white font-bold shadow-xs" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    Bayar Lunas
                  </button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              {paymentOption === "NONE" ? (
                <p className="text-xs text-muted-foreground">
                  Reservasi akan disimpan dengan status <span className="font-semibold text-foreground">CONFIRMED (Belum Bayar)</span>. Tamu dapat melunasi atau membayar DP di kasir sebelum jadwal berlayar.
                </p>
              ) : (
                <div className="space-y-3.5">
                  {/* Field Input DP jika memilih opsi DP */}
                  {paymentOption === "DP" ? (
                    <div className="p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 space-y-2">
                      <label className="text-xs font-bold text-amber-800 dark:text-amber-300 flex items-center justify-between">
                        <span>Nominal DP (Uang Muka) Mandatory *</span>
                        <span className="text-[11px] font-normal">Wajib diisi jika belum lunas</span>
                      </label>
                      <div className="relative">
                        <Input
                          type="number"
                          min="1000"
                          step="1000"
                          placeholder="Masukkan nominal DP (misal: 200000)"
                          value={dpAmount}
                          onChange={(e) => setDpAmount(e.target.value)}
                          className="font-mono text-sm font-bold bg-background pr-10"
                          required
                        />
                        <span className="absolute right-3 top-2.5 text-xs text-muted-foreground font-bold">Rp</span>
                      </div>
                      {parsedDpAmount > 0 ? (
                        <div className="flex justify-between text-xs font-medium text-amber-900 dark:text-amber-200 pt-1">
                          <span>Sisa Tagihan yang Harus Dilunasi Nanti:</span>
                          <span className="font-mono font-bold">{formatRupiah(remainingBill)}</span>
                        </div>
                      ) : null}
                    </div>
                  ) : null}

                  {/* Toggle Split Payment */}
                  <div className="flex items-center justify-between bg-card p-2.5 rounded-lg border border-border">
                    <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                      <SplitHorizontal className="size-4 text-orange-500" /> Split Metode Pembayaran
                    </span>
                    <button
                      type="button"
                      onClick={() => setIsSplitPayment(!isSplitPayment)}
                      className={cn(
                        "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out",
                        isSplitPayment ? "bg-orange-500" : "bg-muted"
                      )}
                    >
                      <span
                        className={cn(
                          "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out",
                          isSplitPayment ? "translate-x-4" : "translate-x-0"
                        )}
                      />
                    </button>
                  </div>

                  {isSplitPayment ? (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-foreground">Daftar Pecahan ({splitItems.length} metode):</span>
                        <Button
                          type="button"
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            if (splitItems.length >= 5) return
                            const defM = paymentMethods.find((m) => m.is_active)?.payment_method_id ?? ""
                            setSplitItems((prev) => {
                              const n = [
                                ...prev,
                                { id: String(Date.now()), payment_method_id: String(defM), amount: "", reference_number: "" },
                              ]
                              return recalculateSplitList(n, targetPaymentAmount)
                            })
                          }}
                          className="h-7 text-xs gap-1 border-border"
                        >
                          <Plus className="size-3" /> Tambah Pecahan
                        </Button>
                      </div>

                      {splitItems.map((item, idx) => (
                        <div key={item.id} className="p-2.5 rounded-lg border border-border bg-card space-y-2">
                          <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
                            <span>Metode #{idx + 1}</span>
                            {splitItems.length > 2 ? (
                              <button
                                type="button"
                                onClick={() => {
                                  const filtered = splitItems.filter((_, i) => i !== idx)
                                  setSplitItems(recalculateSplitList(filtered, targetPaymentAmount))
                                }}
                                className="text-rose-500 hover:text-rose-600"
                              >
                                <Trash className="size-3.5" />
                              </button>
                            ) : null}
                          </div>
                          <div className="grid gap-2 sm:grid-cols-3">
                            <Select
                              value={item.payment_method_id}
                              onValueChange={(val) => {
                                const next = [...splitItems]
                                next[idx].payment_method_id = val ?? ""
                                setSplitItems(next)
                              }}
                            >
                              <SelectTrigger className="h-8 text-xs bg-background">
                                <SelectValue placeholder="Pilih Metode" />
                              </SelectTrigger>
                              <SelectContent>
                                {paymentMethods.filter((m) => m.is_active).map((m) => (
                                  <SelectItem key={m.payment_method_id} value={String(m.payment_method_id)}>
                                    {m.payment_method_name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <Input
                              type="number"
                              min="0"
                              step="1000"
                              placeholder="Nominal (Rp)"
                              value={item.amount}
                              onChange={(e) => {
                                const next = [...splitItems]
                                next[idx].amount = e.target.value
                                setSplitItems(recalculateSplitList(next, targetPaymentAmount))
                              }}
                              className="h-8 font-mono text-xs bg-background"
                            />
                            <Input
                              placeholder="Ref/EDC ID (opsional)"
                              value={item.reference_number}
                              onChange={(e) => {
                                const next = [...splitItems]
                                next[idx].reference_number = e.target.value
                                setSplitItems(next)
                              }}
                              className="h-8 text-xs bg-background"
                            />
                          </div>
                        </div>
                      ))}

                      <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-2.5 text-xs flex justify-between font-bold">
                        <span>Akumulasi Split Pembayaran:</span>
                        <span className="font-mono">
                          {formatRupiah(splitItems.reduce((s, it) => s + (Number(it.amount) || 0), 0))} / {formatRupiah(targetPaymentAmount)}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="text-[11px] font-semibold text-muted-foreground">Metode Pembayaran *</label>
                        <Select value={selectedPaymentMethodId} onValueChange={(val) => setSelectedPaymentMethodId(val ?? "")}>
                          <SelectTrigger className="mt-1 bg-background text-xs">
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
                        <label className="text-[11px] font-semibold text-muted-foreground">No. Referensi / EDC / QRIS ID (opsional)</label>
                        <Input
                          placeholder="contoh: TRF-BCA-984128 / QRIS-8821"
                          value={paymentRefNumber}
                          onChange={(e) => setPaymentRefNumber(e.target.value)}
                          className="mt-1 text-xs bg-background"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* 6. CATATAN & TOMBOL SUBMIT */}
          <div className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-muted-foreground">Catatan Tambahan (Opsional)</label>
              <Input
                placeholder="Contoh: Tamu rombongan kantor, pelampung ukuran XXL, instruktur khusus"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1 bg-background"
              />
            </div>

            <Button
              type="submit"
              disabled={isSubmitting || grandTotal <= 0}
              className={cn(
                "w-full h-12 text-white text-sm sm:text-base font-bold gap-2 shadow-lg transition-all cursor-pointer rounded-xl",
                paymentOption === "FULL"
                  ? "bg-emerald-600 hover:bg-emerald-700 shadow-emerald-500/20"
                  : paymentOption === "DP"
                  ? "bg-amber-600 hover:bg-amber-700 shadow-amber-500/20"
                  : "bg-orange-500 hover:bg-orange-600 shadow-orange-500/20"
              )}
            >
              {isSubmitting ? (
                <>
                  <Spinner className="size-5" /> Memproses Transaksi...
                </>
              ) : paymentOption === "FULL" ? (
                <>
                  <CurrencyCircleDollar className="size-5" weight="bold" />
                  <span>Simpan & Bayar Lunas ({formatRupiah(grandTotal)})</span>
                </>
              ) : paymentOption === "DP" ? (
                <>
                  <CurrencyCircleDollar className="size-5" weight="bold" />
                  <span>Simpan Reservasi & Catat DP ({formatRupiah(parsedDpAmount)})</span>
                </>
              ) : (
                <>
                  <CalendarCheck className="size-5" weight="bold" />
                  <span>Simpan Reservasi ({formatRupiah(grandTotal)})</span>
                </>
              )}
            </Button>
          </div>
        </form>
      </PermissionGate>
    </div>
  )
}
