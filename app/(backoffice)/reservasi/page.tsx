"use client"

import {
  AirplaneTilt,
  CalendarCheck,
  CheckCircle,
  Clock,
  CurrencyCircleDollar,
  Minus,
  Parachute,
  Percent,
  Plus,
  Receipt,
  Sparkle,
  SplitHorizontal,
  Tag,
  Trash,
  User,
  Waves,
  X,
} from "@phosphor-icons/react"
import { type FormEvent, useEffect, useMemo, useState } from "react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DatePicker } from "@/components/ui/date-picker"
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
  ApiError,
  createBooking,
  createCustomer,
  createPayment,
  getCustomers,
  getDroneRates,
  getJetskiRates,
  getParasailingRates,
  getPaymentMethods,
  type Customer,
  type DroneRate,
  type JetskiRate,
  type ParasailingRate,
  type PaymentMethod,
} from "@/lib/api-client"
import {
  sectionCardClass,
  sectionHeroClass,
} from "@/lib/ui-style"
import { cn, formatRupiah } from "@/lib/utils"

// Types untuk baris item paket multi-selection
export type JetskiRowItem = {
  id: string
  jetski_rate_id: string
  quantity: number
  discount_amount: string
  discount_percent: string
}

export type ParasailingRowItem = {
  id: string
  parasailing_rate_id: string
  quantity: number
  discount_amount: string
  discount_percent: string
}

export type DroneRowItem = {
  id: string
  drone_rate_id: string
  quantity: number
  discount_amount: string
  discount_percent: string
}

function getInitialRoundedTime(): string {
  const now = new Date()
  let hours = now.getHours()
  let minutes = now.getMinutes()

  if (minutes > 30) {
    hours += 1
    minutes = 0
  } else if (minutes > 0) {
    minutes = 30
  }

  if (hours >= 24) hours = 0
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`
}

export default function ReservasiPage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const today = new Date()
    const year = today.getFullYear()
    const month = String(today.getMonth() + 1).padStart(2, "0")
    const day = String(today.getDate()).padStart(2, "0")
    return `${year}-${month}-${day}`
  })

  // Master Data
  const [jetskiRates, setJetskiRates] = useState<JetskiRate[]>([])
  const [parasailingRates, setParasailingRates] = useState<ParasailingRate[]>([])
  const [droneRates, setDroneRates] = useState<DroneRate[]>([])
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([])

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

  // Stand Alone Packages Multi-Item Rows
  const [enableJetski, setEnableJetski] = useState<boolean>(true)
  const [jetskiRows, setJetskiRows] = useState<JetskiRowItem[]>([
    { id: "1", jetski_rate_id: "", quantity: 1, discount_amount: "", discount_percent: "" },
  ])

  const [enableParasailing, setEnableParasailing] = useState<boolean>(false)
  const [parasailingRows, setParasailingRows] = useState<ParasailingRowItem[]>([])

  const [enableDrone, setEnableDrone] = useState<boolean>(false)
  const [droneRows, setDroneRows] = useState<DroneRowItem[]>([])

  // Biaya Tambahan Kustom & Diskon Global (Opsional)
  const [additionalFee, setAdditionalFee] = useState<string>("")
  const [additionalFeeNote, setAdditionalFeeNote] = useState<string>("")
  const [notes, setNotes] = useState<string>("")

  // Payment Option: Lunas vs DP vs Bayar Nanti
  const [paymentOption, setPaymentOption] = useState<"NONE" | "FULL" | "DP">("NONE")
  const [dpAmount, setDpAmount] = useState<string>("")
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
          setJetskiRows((prev) =>
            prev.map((r) => (r.jetski_rate_id ? r : { ...r, jetski_rate_id: String(jRates[0].jetski_rate_id) }))
          )
        }

        setParasailingRates(pRates || [])
        setDroneRates(dRates || [])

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

  // ==========================================
  // HANDLERS UNTUK MENAMBAH / MENGUBAH / MENGHAPUS ROW ITEM
  // ==========================================
  function addJetskiRow() {
    const defaultRateId = jetskiRates[0] ? String(jetskiRates[0].jetski_rate_id) : ""
    setJetskiRows((prev) => [
      ...prev,
      { id: String(Date.now()), jetski_rate_id: defaultRateId, quantity: 1, discount_amount: "", discount_percent: "" },
    ])
    setEnableJetski(true)
  }

  function removeJetskiRow(id: string) {
    setJetskiRows((prev) => {
      const next = prev.filter((r) => r.id !== id)
      if (next.length === 0) {
        setEnableJetski(false)
      }
      return next
    })
  }

  function updateJetskiRow(id: string, field: keyof JetskiRowItem, value: any) {
    setJetskiRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)))
  }

  function addParasailingRow() {
    const defaultRateId = parasailingRates[0] ? String(parasailingRates[0].parasailing_rate_id) : ""
    setParasailingRows((prev) => [
      ...prev,
      { id: String(Date.now()), parasailing_rate_id: defaultRateId, quantity: 1, discount_amount: "", discount_percent: "" },
    ])
    setEnableParasailing(true)
  }

  function removeParasailingRow(id: string) {
    setParasailingRows((prev) => {
      const next = prev.filter((r) => r.id !== id)
      if (next.length === 0) {
        setEnableParasailing(false)
      }
      return next
    })
  }

  function updateParasailingRow(id: string, field: keyof ParasailingRowItem, value: any) {
    setParasailingRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)))
  }

  function addDroneRow() {
    const defaultRateId = droneRates[0] ? String(droneRates[0].drone_rate_id) : ""
    setDroneRows((prev) => [
      ...prev,
      { id: String(Date.now()), drone_rate_id: defaultRateId, quantity: 1, discount_amount: "", discount_percent: "" },
    ])
    setEnableDrone(true)
  }

  function removeDroneRow(id: string) {
    setDroneRows((prev) => {
      const next = prev.filter((r) => r.id !== id)
      if (next.length === 0) {
        setEnableDrone(false)
      }
      return next
    })
  }

  function updateDroneRow(id: string, field: keyof DroneRowItem, value: any) {
    setDroneRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)))
  }

  // ==========================================
  // KALKULASI MULTI-ITEM BREAKDOWN & AKUMULASI
  // ==========================================
  const jetskiBreakdown = useMemo(() => {
    if (!enableJetski || jetskiRows.length === 0) {
      return { items: [], totalGross: 0, totalDisc: 0, totalNet: 0, totalQty: 0, maxDuration: 0 }
    }

    let totalGross = 0
    let totalDisc = 0
    let totalNet = 0
    let totalQty = 0
    let maxDuration = 30

    const items = jetskiRows.map((row) => {
      const rate = jetskiRates.find((r) => String(r.jetski_rate_id) === row.jetski_rate_id) ?? jetskiRates[0]
      const price = rate?.price || 0
      const duration = rate?.duration_minutes || 30
      if (duration > maxDuration) maxDuration = duration

      const qty = Math.max(1, row.quantity)
      totalQty += qty
      const gross = price * qty
      const pct = Math.min(100, Math.max(0, Number(row.discount_percent) || 0))
      const amt = Math.max(0, Number(row.discount_amount) || 0)
      const pctVal = (gross * pct) / 100
      const disc = Math.min(gross, pctVal + amt)
      const net = Math.max(0, gross - disc)

      totalGross += gross
      totalDisc += disc
      totalNet += net

      return {
        row,
        rate,
        price,
        duration,
        qty,
        gross,
        disc,
        net,
      }
    })

    return { items, totalGross, totalDisc, totalNet, totalQty, maxDuration }
  }, [enableJetski, jetskiRows, jetskiRates])

  const parasailingBreakdown = useMemo(() => {
    if (!enableParasailing || parasailingRows.length === 0) {
      return { items: [], totalGross: 0, totalDisc: 0, totalNet: 0, totalQty: 0, maxDuration: 0 }
    }

    let totalGross = 0
    let totalDisc = 0
    let totalNet = 0
    let totalQty = 0
    let maxDuration = 15

    const items = parasailingRows.map((row) => {
      const rate = parasailingRates.find((r) => String(r.parasailing_rate_id) === row.parasailing_rate_id) ?? parasailingRates[0]
      const price = rate?.price || 0
      const duration = rate?.duration_minutes || 15
      if (duration > maxDuration) maxDuration = duration

      const qty = Math.max(1, row.quantity)
      totalQty += qty
      const gross = price * qty
      const pct = Math.min(100, Math.max(0, Number(row.discount_percent) || 0))
      const amt = Math.max(0, Number(row.discount_amount) || 0)
      const pctVal = (gross * pct) / 100
      const disc = Math.min(gross, pctVal + amt)
      const net = Math.max(0, gross - disc)

      totalGross += gross
      totalDisc += disc
      totalNet += net

      return {
        row,
        rate,
        price,
        duration,
        qty,
        gross,
        disc,
        net,
      }
    })

    return { items, totalGross, totalDisc, totalNet, totalQty, maxDuration }
  }, [enableParasailing, parasailingRows, parasailingRates])

  const droneBreakdown = useMemo(() => {
    if (!enableDrone || droneRows.length === 0) {
      return { items: [], totalGross: 0, totalDisc: 0, totalNet: 0, totalQty: 0 }
    }

    let totalGross = 0
    let totalDisc = 0
    let totalNet = 0
    let totalQty = 0

    const items = droneRows.map((row) => {
      const rate = droneRates.find((r) => String(r.drone_rate_id) === row.drone_rate_id) ?? droneRates[0]
      const price = rate?.price || 0

      const qty = Math.max(1, row.quantity)
      totalQty += qty
      const gross = price * qty
      const pct = Math.min(100, Math.max(0, Number(row.discount_percent) || 0))
      const amt = Math.max(0, Number(row.discount_amount) || 0)
      const pctVal = (gross * pct) / 100
      const disc = Math.min(gross, pctVal + amt)
      const net = Math.max(0, gross - disc)

      totalGross += gross
      totalDisc += disc
      totalNet += net

      return {
        row,
        rate,
        price,
        qty,
        gross,
        disc,
        net,
      }
    })

    return { items, totalGross, totalDisc, totalNet, totalQty }
  }, [enableDrone, droneRows, droneRates])

  const parsedAdditionalFee = useMemo(() => Math.max(0, Number(additionalFee) || 0), [additionalFee])

  // Total Durasi & Financial Akumulasi
  const durationMinutes = useMemo(() => {
    return Math.max(jetskiBreakdown.maxDuration, parasailingBreakdown.maxDuration, 30)
  }, [jetskiBreakdown.maxDuration, parasailingBreakdown.maxDuration])

  const subtotalGross = useMemo(() => {
    return jetskiBreakdown.totalGross + parasailingBreakdown.totalGross + droneBreakdown.totalGross + parsedAdditionalFee
  }, [jetskiBreakdown.totalGross, parasailingBreakdown.totalGross, droneBreakdown.totalGross, parsedAdditionalFee])

  const totalItemDiscounts = useMemo(() => {
    return jetskiBreakdown.totalDisc + parasailingBreakdown.totalDisc + droneBreakdown.totalDisc
  }, [jetskiBreakdown.totalDisc, parasailingBreakdown.totalDisc, droneBreakdown.totalDisc])

  const grandTotal = useMemo(() => {
    return Math.max(0, subtotalGross - totalItemDiscounts)
  }, [subtotalGross, totalItemDiscounts])

  // DP (Down Payment) & Sisa Pelunasan
  const parsedDpAmount = useMemo(() => Math.max(0, Number(dpAmount) || 0), [dpAmount])
  const remainingBill = useMemo(() => Math.max(0, grandTotal - parsedDpAmount), [grandTotal, parsedDpAmount])

  const targetPaymentAmount = useMemo(() => {
    if (paymentOption === "FULL") return grandTotal
    if (paymentOption === "DP") return parsedDpAmount
    return 0
  }, [paymentOption, grandTotal, parsedDpAmount])

  // Estimasi Jam Mulai & Selesai
  const calculatedTimes = useMemo(() => {
    try {
      if (isFlexibleSchedule) {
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

    const hasJetski = enableJetski && jetskiBreakdown.items.length > 0
    const hasParasailing = enableParasailing && parasailingBreakdown.items.length > 0
    const hasDrone = enableDrone && droneBreakdown.items.length > 0

    if (!hasJetski && !hasParasailing && !hasDrone) {
      toast.error("Pilih minimal salah satu paket (Jetski, Parasailing, atau Drone).")
      return
    }

    // Validasi Range Diskon per Item
    for (let i = 0; i < jetskiRows.length; i++) {
      const pct = Number(jetskiRows[i].discount_percent) || 0
      const amt = Number(jetskiRows[i].discount_amount) || 0
      if (pct < 0 || pct > 100) {
        toast.error(`Diskon persen pada Jetski #${i + 1} harus berada di antara 0% sampai 100%.`)
        return
      }
      if (amt < 0) {
        toast.error(`Diskon nominal pada Jetski #${i + 1} tidak boleh bernilai negatif.`)
        return
      }
    }

    for (let i = 0; i < parasailingRows.length; i++) {
      const pct = Number(parasailingRows[i].discount_percent) || 0
      const amt = Number(parasailingRows[i].discount_amount) || 0
      if (pct < 0 || pct > 100) {
        toast.error(`Diskon persen pada Parasailing #${i + 1} harus berada di antara 0% sampai 100%.`)
        return
      }
      if (amt < 0) {
        toast.error(`Diskon nominal pada Parasailing #${i + 1} tidak boleh bernilai negatif.`)
        return
      }
    }

    for (let i = 0; i < droneRows.length; i++) {
      const pct = Number(droneRows[i].discount_percent) || 0
      const amt = Number(droneRows[i].discount_amount) || 0
      if (pct < 0 || pct > 100) {
        toast.error(`Diskon persen pada Drone #${i + 1} harus berada di antara 0% sampai 100%.`)
        return
      }
      if (amt < 0) {
        toast.error(`Diskon nominal pada Drone #${i + 1} tidak boleh bernilai negatif.`)
        return
      }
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

      // 2. Siapkan Details Jetski (Multi-Item Rows)
      const details = []
      if (hasJetski) {
        for (const item of jetskiBreakdown.items) {
          if (item.rate) {
            details.push({
              jetski_rate_id: item.rate.jetski_rate_id,
              quantity: item.qty,
              unit_price: item.price,
              price: item.price,
              duration_minutes: item.duration,
              discount_percent: Number(item.row.discount_percent) || 0,
              discount_amount: Number(item.row.discount_amount) || 0,
            })
          }
        }
      }

      const primaryParasailing = parasailingBreakdown.items[0]?.rate
      const primaryDrone = droneBreakdown.items[0]?.rate

      const newBooking = await createBooking({
        customer_id: finalCustomerId,
        booking_date: selectedDate,
        start_time: calculatedTimes.startIso,
        end_time: calculatedTimes.endIso,
        duration_minutes: durationMinutes,
        parasailing_rate_id: primaryParasailing ? primaryParasailing.parasailing_rate_id : undefined,
        drone_rate_id: primaryDrone ? primaryDrone.drone_rate_id : undefined,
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
      setJetskiRows([
        {
          id: "1",
          jetski_rate_id: jetskiRates[0] ? String(jetskiRates[0].jetski_rate_id) : "",
          quantity: 1,
          discount_amount: "",
          discount_percent: "",
        },
      ])
      setParasailingRows([])
      setEnableParasailing(false)
      setDroneRows([])
      setEnableDrone(false)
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
              <p className="text-xs font-semibold tracking-wider text-orange-500 uppercase">
                FORMULIR RESERVASI WISATA
              </p>
              <h1 className="font-heading text-2xl sm:text-3xl font-bold text-foreground">
                Reservasi Baru
              </h1>
            </div>
          </div>
          <Badge variant="outline" className="w-fit border-orange-500/30 text-orange-600 dark:text-orange-400 bg-orange-500/10 text-xs px-3 py-1 font-semibold">
            Input Cepat (Desktop / Tablet / Mobile)
          </Badge>
        </div>
      </div>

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

          {/* 3. PAKET WISATA & LAYANAN MULTI-ITEM (STAND ALONE COMBINATION) */}
          <div className="space-y-4">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-sm font-bold uppercase tracking-wider text-foreground flex items-center gap-2">
                <Waves className="size-4 text-orange-500" weight="bold" />
                <span>3. Pilihan Paket Wisata (Multi-Item & Beda Paket)</span>
              </h2>
              <span className="text-xs text-muted-foreground">Tambah beberapa pilihan paket sesuai kebutuhan tamu</span>
            </div>

            {/* 3.1 PAKET JETSKI (MULTI-ITEM REPEATER) */}
            <div className="rounded-xl border border-orange-500/40 bg-orange-500/5 p-4 space-y-3.5 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Waves className="size-5 text-orange-500" weight="bold" />
                  <span className="text-sm font-bold text-foreground">Paket Safari Jetski</span>
                  {jetskiBreakdown.totalQty > 0 ? (
                    <Badge variant="secondary" className="text-[10px] font-bold">
                      {jetskiBreakdown.totalQty} Unit
                    </Badge>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  {jetskiBreakdown.totalNet > 0 ? (
                    <Badge variant="outline" className="border-orange-500/40 text-orange-600 dark:text-orange-400 bg-orange-500/10 font-bold">
                      Subtotal: {formatRupiah(jetskiBreakdown.totalNet)}
                    </Badge>
                  ) : null}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={addJetskiRow}
                    className="h-7 text-xs gap-1 border-orange-500/40 text-orange-600 dark:text-orange-400 hover:bg-orange-500/10"
                  >
                    <Plus className="size-3.5" /> Tambah Paket Jetski
                  </Button>
                </div>
              </div>

              {jetskiRows.length > 0 ? (
                <div className="space-y-2.5 pt-1">
                  {jetskiRows.map((row, idx) => {
                    const selectedRate = jetskiRates.find((r) => String(r.jetski_rate_id) === row.jetski_rate_id)
                    const linePrice = (selectedRate?.price || 0) * row.quantity
                    const pctVal = (linePrice * Math.min(100, Math.max(0, Number(row.discount_percent) || 0))) / 100
                    const disc = Math.min(linePrice, pctVal + Math.max(0, Number(row.discount_amount) || 0))
                    const lineNet = Math.max(0, linePrice - disc)

                    return (
                      <div
                        key={row.id}
                        className="rounded-lg border border-border/80 bg-background p-3 space-y-2.5 text-xs shadow-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-orange-600 dark:text-orange-400 flex items-center gap-1.5">
                            <span>Jetski #{idx + 1}</span>
                            {selectedRate ? (
                              <span className="text-muted-foreground text-[11px] font-normal">
                                ({selectedRate.duration_minutes} Mnt · {formatRupiah(selectedRate.price)}/unit)
                              </span>
                            ) : null}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-foreground">
                              {disc > 0 ? <span className="line-through text-muted-foreground mr-1.5">{formatRupiah(linePrice)}</span> : null}
                              {formatRupiah(lineNet)}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeJetskiRow(row.id)}
                              className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                              title="Hapus paket jetski ini"
                            >
                              <Trash className="size-4" />
                            </button>
                          </div>
                        </div>

                        <div className="grid gap-2.5 sm:grid-cols-12 items-center">
                          <div className="sm:col-span-7">
                            <label className="text-[11px] font-medium text-muted-foreground">Pilih Paket Tarif *</label>
                            <Select
                              value={row.jetski_rate_id}
                              onValueChange={(val) => updateJetskiRow(row.id, "jetski_rate_id", val ?? "")}
                            >
                              <SelectTrigger className="mt-1 h-8 text-xs bg-card">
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

                          <div className="sm:col-span-5">
                            <label className="text-[11px] font-medium text-muted-foreground">Jumlah Unit *</label>
                            <div className="mt-1 flex items-center gap-1.5">
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                onClick={() => updateJetskiRow(row.id, "quantity", Math.max(1, row.quantity - 1))}
                                className="h-8 w-8 shrink-0 bg-card"
                              >
                                <Minus className="size-3.5" />
                              </Button>
                              <Input
                                type="number"
                                min="1"
                                max="20"
                                value={row.quantity}
                                onChange={(e) => updateJetskiRow(row.id, "quantity", Math.max(1, Number(e.target.value) || 1))}
                                className="h-8 text-center font-mono font-bold text-xs bg-card"
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                onClick={() => updateJetskiRow(row.id, "quantity", Math.min(20, row.quantity + 1))}
                                className="h-8 w-8 shrink-0 bg-card"
                              >
                                <Plus className="size-3.5" />
                              </Button>
                            </div>
                          </div>
                        </div>

                        {/* Diskon per Baris Jetski */}
                        <div className="grid gap-2 sm:grid-cols-2 pt-1 border-t border-border/50">
                          <div className="relative">
                            <Input
                              type="number"
                              min="0"
                              step="1000"
                              placeholder="Diskon Nominal (Rp)"
                              value={row.discount_amount}
                              onChange={(e) => updateJetskiRow(row.id, "discount_amount", e.target.value)}
                              className="h-7 text-[11px] font-mono pr-7 bg-muted/20"
                            />
                            <span className="absolute right-2.5 top-1.5 text-[9px] text-muted-foreground font-semibold">Rp</span>
                          </div>
                          <div className="relative">
                            <Input
                              type="number"
                              min="0"
                              max="100"
                              step="1"
                              placeholder="Diskon Persen (%)"
                              value={row.discount_percent}
                              onChange={(e) => updateJetskiRow(row.id, "discount_percent", e.target.value)}
                              className="h-7 text-[11px] font-mono pr-7 bg-muted/20"
                            />
                            <span className="absolute right-2.5 top-1.5 text-[9px] text-muted-foreground font-semibold">%</span>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="p-3 text-center text-xs text-muted-foreground bg-background/50 rounded-lg border border-dashed border-border">
                  Tidak ada paket jetski yang dipilih. Klik tombol <span className="font-semibold text-orange-600">+ Tambah Paket Jetski</span> di atas jika tamu ingin menyewa jetski.
                </div>
              )}
            </div>

            {/* 3.2 PAKET PARASAILING (MULTI-ITEM REPEATER) */}
            <div className="rounded-xl border border-sky-500/40 bg-sky-500/5 p-4 space-y-3.5 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Parachute className="size-5 text-sky-500" weight="bold" />
                  <span className="text-sm font-bold text-foreground">Paket Parasailing</span>
                  {parasailingBreakdown.totalQty > 0 ? (
                    <Badge variant="secondary" className="text-[10px] font-bold">
                      {parasailingBreakdown.totalQty} Tiket
                    </Badge>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  {parasailingBreakdown.totalNet > 0 ? (
                    <Badge variant="outline" className="border-sky-500/40 text-sky-600 dark:text-sky-400 bg-sky-500/10 font-bold">
                      Subtotal: {formatRupiah(parasailingBreakdown.totalNet)}
                    </Badge>
                  ) : null}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={addParasailingRow}
                    className="h-7 text-xs gap-1 border-sky-500/40 text-sky-600 dark:text-sky-400 hover:bg-sky-500/10"
                  >
                    <Plus className="size-3.5" /> Tambah Parasailing
                  </Button>
                </div>
              </div>

              {parasailingRows.length > 0 ? (
                <div className="space-y-2.5 pt-1">
                  {parasailingRows.map((row, idx) => {
                    const selectedRate = parasailingRates.find((r) => String(r.parasailing_rate_id) === row.parasailing_rate_id)
                    const linePrice = (selectedRate?.price || 0) * row.quantity
                    const pctVal = (linePrice * Math.min(100, Math.max(0, Number(row.discount_percent) || 0))) / 100
                    const disc = Math.min(linePrice, pctVal + Math.max(0, Number(row.discount_amount) || 0))
                    const lineNet = Math.max(0, linePrice - disc)

                    return (
                      <div
                        key={row.id}
                        className="rounded-lg border border-border/80 bg-background p-3 space-y-2.5 text-xs shadow-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-sky-600 dark:text-sky-400 flex items-center gap-1.5">
                            <span>Parasailing #{idx + 1}</span>
                            {selectedRate ? (
                              <span className="text-muted-foreground text-[11px] font-normal">
                                ({selectedRate.duration_minutes} Mnt · {formatRupiah(selectedRate.price)}/tiket)
                              </span>
                            ) : null}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-foreground">
                              {disc > 0 ? <span className="line-through text-muted-foreground mr-1.5">{formatRupiah(linePrice)}</span> : null}
                              {formatRupiah(lineNet)}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeParasailingRow(row.id)}
                              className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                            >
                              <Trash className="size-4" />
                            </button>
                          </div>
                        </div>

                        <div className="grid gap-2.5 sm:grid-cols-12 items-center">
                          <div className="sm:col-span-7">
                            <label className="text-[11px] font-medium text-muted-foreground">Pilih Tarif Parasailing *</label>
                            <Select
                              value={row.parasailing_rate_id}
                              onValueChange={(val) => updateParasailingRow(row.id, "parasailing_rate_id", val ?? "")}
                            >
                              <SelectTrigger className="mt-1 h-8 text-xs bg-card">
                                <SelectValue placeholder="Pilih Tarif Parasailing" />
                              </SelectTrigger>
                              <SelectContent>
                                {parasailingRates.map((pr) => (
                                  <SelectItem key={pr.parasailing_rate_id} value={String(pr.parasailing_rate_id)}>
                                    {pr.rate_name} ({pr.duration_minutes} Mnt) — {formatRupiah(pr.price)}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="sm:col-span-5">
                            <label className="text-[11px] font-medium text-muted-foreground">Jumlah Orang / Tiket *</label>
                            <div className="mt-1 flex items-center gap-1.5">
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                onClick={() => updateParasailingRow(row.id, "quantity", Math.max(1, row.quantity - 1))}
                                className="h-8 w-8 shrink-0 bg-card"
                              >
                                <Minus className="size-3.5" />
                              </Button>
                              <Input
                                type="number"
                                min="1"
                                max="20"
                                value={row.quantity}
                                onChange={(e) => updateParasailingRow(row.id, "quantity", Math.max(1, Number(e.target.value) || 1))}
                                className="h-8 text-center font-mono font-bold text-xs bg-card"
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                onClick={() => updateParasailingRow(row.id, "quantity", Math.min(20, row.quantity + 1))}
                                className="h-8 w-8 shrink-0 bg-card"
                              >
                                <Plus className="size-3.5" />
                              </Button>
                            </div>
                          </div>
                        </div>

                        {/* Diskon per Baris Parasailing */}
                        <div className="grid gap-2 sm:grid-cols-2 pt-1 border-t border-border/50">
                          <div className="relative">
                            <Input
                              type="number"
                              min="0"
                              step="1000"
                              placeholder="Diskon Nominal (Rp)"
                              value={row.discount_amount}
                              onChange={(e) => updateParasailingRow(row.id, "discount_amount", e.target.value)}
                              className="h-7 text-[11px] font-mono pr-7 bg-muted/20"
                            />
                            <span className="absolute right-2.5 top-1.5 text-[9px] text-muted-foreground font-semibold">Rp</span>
                          </div>
                          <div className="relative">
                            <Input
                              type="number"
                              min="0"
                              max="100"
                              step="1"
                              placeholder="Diskon Persen (%)"
                              value={row.discount_percent}
                              onChange={(e) => updateParasailingRow(row.id, "discount_percent", e.target.value)}
                              className="h-7 text-[11px] font-mono pr-7 bg-muted/20"
                            />
                            <span className="absolute right-2.5 top-1.5 text-[9px] text-muted-foreground font-semibold">%</span>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="p-3 text-center text-xs text-muted-foreground bg-background/50 rounded-lg border border-dashed border-border">
                  Tidak ada paket parasailing yang dipilih. Klik <span className="font-semibold text-sky-600">+ Tambah Parasailing</span> jika tamu memesan parasailing.
                </div>
              )}
            </div>

            {/* 3.3 PAKET DOKUMENTASI DRONE (MULTI-ITEM REPEATER) */}
            <div className="rounded-xl border border-purple-500/40 bg-purple-500/5 p-4 space-y-3.5 shadow-xs">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AirplaneTilt className="size-5 text-purple-500" weight="bold" />
                  <span className="text-sm font-bold text-foreground">Paket Dokumentasi Drone</span>
                  {droneBreakdown.totalQty > 0 ? (
                    <Badge variant="secondary" className="text-[10px] font-bold">
                      {droneBreakdown.totalQty} Sesi
                    </Badge>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  {droneBreakdown.totalNet > 0 ? (
                    <Badge variant="outline" className="border-purple-500/40 text-purple-600 dark:text-purple-400 bg-purple-500/10 font-bold">
                      Subtotal: {formatRupiah(droneBreakdown.totalNet)}
                    </Badge>
                  ) : null}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={addDroneRow}
                    className="h-7 text-xs gap-1 border-purple-500/40 text-purple-600 dark:text-purple-400 hover:bg-purple-500/10"
                  >
                    <Plus className="size-3.5" /> Tambah Drone
                  </Button>
                </div>
              </div>

              {droneRows.length > 0 ? (
                <div className="space-y-2.5 pt-1">
                  {droneRows.map((row, idx) => {
                    const selectedRate = droneRates.find((r) => String(r.drone_rate_id) === row.drone_rate_id)
                    const linePrice = (selectedRate?.price || 0) * row.quantity
                    const pctVal = (linePrice * Math.min(100, Math.max(0, Number(row.discount_percent) || 0))) / 100
                    const disc = Math.min(linePrice, pctVal + Math.max(0, Number(row.discount_amount) || 0))
                    const lineNet = Math.max(0, linePrice - disc)

                    return (
                      <div
                        key={row.id}
                        className="rounded-lg border border-border/80 bg-background p-3 space-y-2.5 text-xs shadow-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-purple-600 dark:text-purple-400 flex items-center gap-1.5">
                            <span>Drone #{idx + 1}</span>
                            {selectedRate ? (
                              <span className="text-muted-foreground text-[11px] font-normal">
                                ({formatRupiah(selectedRate.price)}/sesi)
                              </span>
                            ) : null}
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-foreground">
                              {disc > 0 ? <span className="line-through text-muted-foreground mr-1.5">{formatRupiah(linePrice)}</span> : null}
                              {formatRupiah(lineNet)}
                            </span>
                            <button
                              type="button"
                              onClick={() => removeDroneRow(row.id)}
                              className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                            >
                              <Trash className="size-4" />
                            </button>
                          </div>
                        </div>

                        <div className="grid gap-2.5 sm:grid-cols-12 items-center">
                          <div className="sm:col-span-7">
                            <label className="text-[11px] font-medium text-muted-foreground">Pilih Tarif Drone *</label>
                            <Select
                              value={row.drone_rate_id}
                              onValueChange={(val) => updateDroneRow(row.id, "drone_rate_id", val ?? "")}
                            >
                              <SelectTrigger className="mt-1 h-8 text-xs bg-card">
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

                          <div className="sm:col-span-5">
                            <label className="text-[11px] font-medium text-muted-foreground">Jumlah Sesi *</label>
                            <div className="mt-1 flex items-center gap-1.5">
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                onClick={() => updateDroneRow(row.id, "quantity", Math.max(1, row.quantity - 1))}
                                className="h-8 w-8 shrink-0 bg-card"
                              >
                                <Minus className="size-3.5" />
                              </Button>
                              <Input
                                type="number"
                                min="1"
                                max="10"
                                value={row.quantity}
                                onChange={(e) => updateDroneRow(row.id, "quantity", Math.max(1, Number(e.target.value) || 1))}
                                className="h-8 text-center font-mono font-bold text-xs bg-card"
                              />
                              <Button
                                type="button"
                                variant="outline"
                                size="icon"
                                onClick={() => updateDroneRow(row.id, "quantity", Math.min(10, row.quantity + 1))}
                                className="h-8 w-8 shrink-0 bg-card"
                              >
                                <Plus className="size-3.5" />
                              </Button>
                            </div>
                          </div>
                        </div>

                        {/* Diskon per Baris Drone */}
                        <div className="grid gap-2 sm:grid-cols-2 pt-1 border-t border-border/50">
                          <div className="relative">
                            <Input
                              type="number"
                              min="0"
                              step="1000"
                              placeholder="Diskon Nominal (Rp)"
                              value={row.discount_amount}
                              onChange={(e) => updateDroneRow(row.id, "discount_amount", e.target.value)}
                              className="h-7 text-[11px] font-mono pr-7 bg-muted/20"
                            />
                            <span className="absolute right-2.5 top-1.5 text-[9px] text-muted-foreground font-semibold">Rp</span>
                          </div>
                          <div className="relative">
                            <Input
                              type="number"
                              min="0"
                              max="100"
                              step="1"
                              placeholder="Diskon Persen (%)"
                              value={row.discount_percent}
                              onChange={(e) => updateDroneRow(row.id, "discount_percent", e.target.value)}
                              className="h-7 text-[11px] font-mono pr-7 bg-muted/20"
                            />
                            <span className="absolute right-2.5 top-1.5 text-[9px] text-muted-foreground font-semibold">%</span>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="p-3 text-center text-xs text-muted-foreground bg-background/50 rounded-lg border border-dashed border-border">
                  Tidak ada paket drone yang dipilih. Klik <span className="font-semibold text-purple-600">+ Tambah Drone</span> jika tamu memesan dokumentasi drone.
                </div>
              )}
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
              {jetskiBreakdown.items.map((it, idx) => (
                <div key={it.row.id} className="flex justify-between text-muted-foreground">
                  <span>Jetski #{idx + 1} ({it.qty} Unit · {it.rate?.rate_name || "-"}):</span>
                  <span className="font-mono font-medium text-foreground">
                    {it.disc > 0 ? (
                      <span className="line-through text-muted-foreground mr-1.5">{formatRupiah(it.gross)}</span>
                    ) : null}
                    {formatRupiah(it.net)}
                  </span>
                </div>
              ))}

              {parasailingBreakdown.items.map((it, idx) => (
                <div key={it.row.id} className="flex justify-between text-muted-foreground">
                  <span>Parasailing #{idx + 1} ({it.qty} Tiket · {it.rate?.rate_name || "-"}):</span>
                  <span className="font-mono font-medium text-foreground">
                    {it.disc > 0 ? (
                      <span className="line-through text-muted-foreground mr-1.5">{formatRupiah(it.gross)}</span>
                    ) : null}
                    {formatRupiah(it.net)}
                  </span>
                </div>
              ))}

              {droneBreakdown.items.map((it, idx) => (
                <div key={it.row.id} className="flex justify-between text-muted-foreground">
                  <span>Drone #{idx + 1} ({it.qty} Sesi · {it.rate?.rate_name || "-"}):</span>
                  <span className="font-mono font-medium text-foreground">
                    {it.disc > 0 ? (
                      <span className="line-through text-muted-foreground mr-1.5">{formatRupiah(it.gross)}</span>
                    ) : null}
                    {formatRupiah(it.net)}
                  </span>
                </div>
              ))}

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
                          "pointer-events-none inline-block h-4 w-4 rounded-full bg-white shadow-lg transform transition duration-200 ease-in-out",
                          isSplitPayment ? "translate-x-4" : "translate-x-0"
                        )}
                      />
                    </button>
                  </div>

                  {isSplitPayment ? (
                    <div className="space-y-2.5 bg-card p-3 rounded-lg border border-border">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-foreground">Rincian Split Pembayaran</span>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            if (splitItems.length >= 5) {
                              toast.error("Maksimal 5 metode pembayaran split.")
                              return
                            }
                            const defaultMethod = paymentMethods.find((m) => m.is_active)?.payment_method_id ?? ""
                            setSplitItems((prev) => {
                              const next = [
                                ...prev,
                                { id: String(Date.now()), payment_method_id: String(defaultMethod), amount: "", reference_number: "" },
                              ]
                              return recalculateSplitList(next, targetPaymentAmount)
                            })
                          }}
                          className="h-6 text-[10px] gap-1 text-orange-600 dark:text-orange-400"
                        >
                          <Plus className="size-3" /> Tambah Split
                        </Button>
                      </div>

                      {splitItems.map((item, idx) => (
                        <div key={item.id} className="p-2.5 rounded-lg border border-border/80 bg-background space-y-2 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-orange-600 dark:text-orange-400">
                              Split #{idx + 1}
                            </span>
                            {splitItems.length > 2 ? (
                              <button
                                type="button"
                                onClick={() => {
                                  setSplitItems((prev) => {
                                    const filtered = prev.filter((_, i) => i !== idx)
                                    return recalculateSplitList(filtered, targetPaymentAmount)
                                  })
                                }}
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
                                onValueChange={(val) => {
                                  setSplitItems((prev) => {
                                    const next = [...prev]
                                    next[idx] = { ...next[idx], payment_method_id: val ?? "" }
                                    return next
                                  })
                                }}
                              >
                                <SelectTrigger className="mt-1 h-8 text-xs bg-card">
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
                                onChange={(e) => {
                                  setSplitItems((prev) => {
                                    const next = [...prev]
                                    next[idx] = { ...next[idx], amount: e.target.value }
                                    if (idx < next.length - 1) {
                                      return recalculateSplitList(next, targetPaymentAmount)
                                    }
                                    return next
                                  })
                                }}
                                className="mt-1 h-8 font-mono text-xs font-semibold bg-card"
                                required
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="text-xs font-semibold text-muted-foreground">Metode Pembayaran *</label>
                        <Select value={selectedPaymentMethodId} onValueChange={(val) => setSelectedPaymentMethodId(val ?? "")}>
                          <SelectTrigger className="mt-1 text-xs bg-card">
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
                        <label className="text-xs font-semibold text-muted-foreground">No. Referensi / EDC / QRIS ID (Opsional)</label>
                        <Input
                          placeholder="Contoh: TRF-BCA-984128"
                          value={paymentRefNumber}
                          onChange={(e) => setPaymentRefNumber(e.target.value)}
                          className="mt-1 text-xs bg-card"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* 6. CATATAN & SUBMIT */}
          <div className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-muted-foreground">Catatan Khusus / Special Request Tamu</label>
              <Input
                placeholder="Contoh: Tamu VIP rombongan keluarga, butuh pelampung anak kecil..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="mt-1 text-xs bg-card"
              />
            </div>

            <Button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-11 bg-orange-500 hover:bg-orange-600 text-white font-bold text-sm shadow-md gap-2"
            >
              {isSubmitting ? (
                <Spinner className="size-5" />
              ) : (
                <CheckCircle className="size-5" weight="bold" />
              )}
              <span>
                {paymentOption === "FULL"
                  ? `Simpan Reservasi & Bayar Lunas (${formatRupiah(grandTotal)})`
                  : paymentOption === "DP"
                  ? `Simpan Reservasi & Catat DP (${formatRupiah(parsedDpAmount)})`
                  : `Simpan Reservasi (Bayar Nanti)`}
              </span>
            </Button>
          </div>
        </form>
      </PermissionGate>
    </div>
  )
}
