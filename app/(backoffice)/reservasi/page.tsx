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

  // Form State
  const [customerMode, setCustomerMode] = useState<"EXISTING" | "NEW">("EXISTING")
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("")
  const [newCustomerName, setNewCustomerName] = useState<string>("")
  const [newCustomerPhone, setNewCustomerPhone] = useState<string>("")

  const [selectedJetskiRateId, setSelectedJetskiRateId] = useState<string>("")
  const [jetskiQuantity, setJetskiQuantity] = useState<number>(1)
  const [isFlexibleSchedule, setIsFlexibleSchedule] = useState<boolean>(false)
  const [selectedParasailingRateId, setSelectedParasailingRateId] = useState<string>("")
  const [selectedDroneRateId, setSelectedDroneRateId] = useState<string>("")
  const [additionalFee, setAdditionalFee] = useState<string>("")
  const [additionalFeeNote, setAdditionalFeeNote] = useState<string>("")
  
  // Discount States (Diskon Nominal & Diskon Persen)
  const [discountAmount, setDiscountAmount] = useState<string>("")
  const [discountPercent, setDiscountPercent] = useState<string>("")

  // Direct Payment Options in Reservation Form
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([])
  const [payDirectlyNow, setPayDirectlyNow] = useState<boolean>(false)
  const [directPaymentMethodId, setDirectPaymentMethodId] = useState<string>("")
  const [directRefNumber, setDirectRefNumber] = useState<string>("")
  const [directIsSplit, setDirectIsSplit] = useState<boolean>(false)
  const [directSplitItems, setDirectSplitItems] = useState<Array<{
    id: string
    payment_method_id: string
    amount: string
    reference_number: string
  }>>([
    { id: "1", payment_method_id: "", amount: "", reference_number: "" },
    { id: "2", payment_method_id: "", amount: "", reference_number: "" },
  ])

  // Quick Pay Modal State from Table
  const [quickPayBooking, setQuickPayBooking] = useState<Booking | null>(null)
  const [quickPayMethodId, setQuickPayMethodId] = useState<string>("")
  const [quickPayRef, setQuickPayRef] = useState<string>("")
  const [quickPayIsSplit, setQuickPayIsSplit] = useState<boolean>(false)
  const [quickPaySplitItems, setQuickPaySplitItems] = useState<Array<{
    id: string
    payment_method_id: string
    amount: string
    reference_number: string
  }>>([
    { id: "1", payment_method_id: "", amount: "", reference_number: "" },
    { id: "2", payment_method_id: "", amount: "", reference_number: "" },
  ])
  const [isProcessingQuickPay, setIsProcessingQuickPay] = useState<boolean>(false)

  // Helper untuk otomatis menghitung sisa tagihan pada slot split terakhir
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

  const [startTime, setStartTime] = useState<string>(() => getInitialRoundedTime())
  const [notes, setNotes] = useState<string>("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  function loadData(silent = false) {
    if (!silent) setIsLoading(true)
    setError(null)

    getBookings({ date: selectedDate })
      .then((data) => {
        setBookings(data || [])
        if (silent) {
          toast.success("Daftar reservasi berhasil diperbarui.")
        }
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat data reservasi."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  useEffect(() => {
    getCustomers()
      .then((data) => {
        setCustomers(data)
        if (data.length > 0) {
          setSelectedCustomerId(String(data[0].customer_id))
        }
      })
      .catch(() => {})

    // Load All Rates
    getJetskiRates()
      .then((data) => {
        setJetskiRates(data || [])
        if (data && data.length > 0) {
          setSelectedJetskiRateId(String(data[0].jetski_rate_id))
        }
      })
      .catch(() => {})

    getParasailingRates()
      .then((data) => setParasailingRates(data || []))
      .catch(() => {})

    getDroneRates()
      .then((data) => setDroneRates(data || []))
      .catch(() => {})

    getPaymentMethods()
      .then((data) => {
        setPaymentMethods(data || [])
        if (data && data.length > 0) {
          const activeM = data.find((m) => m.is_active) ?? data[0]
          setDirectPaymentMethodId(String(activeM.payment_method_id))
          setQuickPayMethodId(String(activeM.payment_method_id))
        }
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    loadData()
  }, [selectedDate])

  // Selected Objects
  const selectedJetskiRate = useMemo(() => {
    return jetskiRates.find((r) => String(r.jetski_rate_id) === selectedJetskiRateId) ?? jetskiRates[0]
  }, [jetskiRates, selectedJetskiRateId])

  const selectedParasailingRate = useMemo(() => {
    if (!selectedParasailingRateId || selectedParasailingRateId === "NONE") return null
    return parasailingRates.find((r) => String(r.parasailing_rate_id) === selectedParasailingRateId) ?? null
  }, [parasailingRates, selectedParasailingRateId])

  const selectedDroneRate = useMemo(() => {
    if (!selectedDroneRateId || selectedDroneRateId === "NONE") return null
    return droneRates.find((r) => String(r.drone_rate_id) === selectedDroneRateId) ?? null
  }, [droneRates, selectedDroneRateId])

  const durationMinutes = selectedJetskiRate ? selectedJetskiRate.duration_minutes : 30
  const singleJetskiPrice = selectedJetskiRate ? selectedJetskiRate.price : 0
  const totalJetskiPrice = singleJetskiPrice * jetskiQuantity
  const parasailingPrice = selectedParasailingRate ? selectedParasailingRate.price : 0
  const dronePrice = selectedDroneRate ? selectedDroneRate.price : 0
  const parsedAdditionalFee = Math.max(0, Number(additionalFee) || 0)
  
  // Subtotal (Sebelum Diskon)
  const subtotal = totalJetskiPrice + parasailingPrice + dronePrice + parsedAdditionalFee

  // Perhitungan Diskon (Bisa Salah Satu atau Keduanya Sekaligus)
  const parsedDiscountPercent = Math.min(100, Math.max(0, Number(discountPercent) || 0))
  const parsedDiscountAmount = Math.max(0, Number(discountAmount) || 0)
  const percentDeduction = (subtotal * parsedDiscountPercent) / 100
  const totalDiscount = Math.min(subtotal, percentDeduction + parsedDiscountAmount)
  const grandTotal = Math.max(0, subtotal - totalDiscount)

  // Calculate start and end ISO strings
  const calculatedTimes = useMemo(() => {
    try {
      if (isFlexibleSchedule) {
        // Open Ticket / Flexible Schedule: berlaku sepanjang jam operasional (08:00 - 18:00)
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
      const start = new Date(`${selectedDate}T${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:00`)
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

  // Metrics
  const metrics = useMemo(() => {
    const total = bookings.length
    const confirmed = bookings.filter((b) => b.status === "CONFIRMED" || b.status === "PAYMENT").length
    const checkedIn = bookings.filter((b) => b.status === "CHECKED_IN").length
    const totalJetskiBooked = bookings.reduce((sum, b) => {
      const bJetskis = b.details?.reduce((dSum, d) => dSum + (d.quantity || 1), 0) || 1
      return sum + bJetskis
    }, 0)
    return { total, confirmed, checkedIn, totalJetskiBooked }
  }, [bookings])

  async function handleCreateBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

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

    if (!selectedJetskiRate) {
      toast.error("Pilih paket tarif jetski terlebih dahulu.")
      return
    }
    if (jetskiQuantity < 1) {
      toast.error("Jumlah jetski minimal 1 unit.")
      return
    }

    // Validasi waktu lampau jika tanggal reservasi adalah hari ini dan mode waktu fixed (bukan open ticket)
    const todayStr = new Date().toISOString().split("T")[0]
    if (!isFlexibleSchedule && selectedDate === todayStr) {
      const now = new Date()
      const [hours, minutes] = startTime.split(":").map(Number)
      const bookingStartDateTime = new Date()
      bookingStartDateTime.setHours(hours, minutes, 0, 0)

      if (bookingStartDateTime.getTime() < now.getTime() - 60 * 1000) {
        toast.error("Jam mulai reservasi tidak boleh lebih awal dari jam saat ini.")
        return
      }
    }

      // 1. Validasi pembayaran langsung jika opsi 'Bayar Langsung' diaktifkan
      if (payDirectlyNow) {
        if (directIsSplit) {
          if (directSplitItems.length < 2) {
            toast.error("Split pembayaran membutuhkan minimal 2 metode.")
            return
          }
          for (let i = 0; i < directSplitItems.length; i++) {
            const item = directSplitItems[i]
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
          const totalDirectSplit = directSplitItems.reduce((s, it) => s + (Number(it.amount) || 0), 0)
          if (totalDirectSplit !== grandTotal) {
            toast.error(`Total split (${formatRupiah(totalDirectSplit)}) harus sama dengan total tagihan (${formatRupiah(grandTotal)}).`)
            return
          }
        } else {
          if (!directPaymentMethodId) {
            toast.error("Pilih metode pembayaran.")
            return
          }
        }
      }

      setIsSubmitting(true)
      try {
        // Jika mode customer baru, buat data master customer terlebih dahulu
        if (customerMode === "NEW") {
          const createdCust = await createCustomer({
            customer_name: newCustomerName.trim(),
            phone_number: newCustomerPhone.trim(),
          })
          finalCustomerId = createdCust.customer_id

          // Perbarui list customer lokal
          setCustomers((prev) => [createdCust, ...prev])
          setSelectedCustomerId(String(createdCust.customer_id))
        }

        if (!finalCustomerId) {
          toast.error("Gagal mendapatkan ID customer.")
          return
        }

        const newBooking = await createBooking({
          customer_id: finalCustomerId,
          booking_date: selectedDate,
          start_time: calculatedTimes.startIso,
          end_time: calculatedTimes.endIso,
          duration_minutes: durationMinutes,
          parasailing_rate_id: selectedParasailingRate ? selectedParasailingRate.parasailing_rate_id : undefined,
          drone_rate_id: selectedDroneRate ? selectedDroneRate.drone_rate_id : undefined,
          additional_fee: parsedAdditionalFee > 0 ? parsedAdditionalFee : undefined,
          additional_fee_note: additionalFeeNote.trim() || undefined,
          discount_percent: parsedDiscountPercent > 0 ? parsedDiscountPercent : undefined,
          discount_amount: parsedDiscountAmount > 0 ? parsedDiscountAmount : undefined,
          status: "CONFIRMED",
          notes: notes || undefined,
          details: [
            {
              jetski_rate_id: selectedJetskiRate.jetski_rate_id,
              quantity: jetskiQuantity,
              unit_price: selectedJetskiRate.price,
              price: selectedJetskiRate.price,
              duration_minutes: durationMinutes,
            },
          ],
        })

        // 2. Eksekusi Pembayaran Langsung Jika Diaktifkan
        if (payDirectlyNow && newBooking?.booking_id) {
          if (directIsSplit) {
            for (let i = 0; i < directSplitItems.length; i++) {
              const item = directSplitItems[i]
              await createPayment({
                booking_id: newBooking.booking_id,
                payment_method_id: Number(item.payment_method_id),
                payment_type: "CUSTOM",
                amount: Number(item.amount),
                reference_number: item.reference_number.trim() || undefined,
                notes: `[Direct Split ${i + 1}/${directSplitItems.length}]`,
              })
            }
          } else {
            await createPayment({
              booking_id: newBooking.booking_id,
              payment_method_id: Number(directPaymentMethodId),
              payment_type: "FULL",
              reference_number: directRefNumber.trim() || undefined,
              notes: "Pembayaran Langsung POS saat Reservasi",
            })
          }
        }

        toast.success(
          payDirectlyNow
            ? `Reservasi & Pembayaran Langsung (${formatRupiah(grandTotal)}) Berhasil Diproses (Lunas)!`
            : customerMode === "NEW"
            ? `Customer baru (${newCustomerName}) & Reservasi (${jetskiQuantity} unit) berhasil dibuat!`
            : `Reservasi berhasil dibuat untuk ${jetskiQuantity} unit Jetski!`
        )
        setNotes("")
        setAdditionalFee("")
        setAdditionalFeeNote("")
        setDiscountAmount("")
        setDiscountPercent("")
        setNewCustomerName("")
        setNewCustomerPhone("")
        setCustomerMode("EXISTING")
        setJetskiQuantity(1)
        setPayDirectlyNow(false)
        setDirectRefNumber("")
        setDirectIsSplit(false)
        setDirectSplitItems([
          { id: "1", payment_method_id: "", amount: "", reference_number: "" },
          { id: "2", payment_method_id: "", amount: "", reference_number: "" },
        ])
        loadData(true)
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

  const columns: ColumnDef<Booking>[] = [
    {
      key: "booking_number",
      header: "No. Booking",
      accessorKey: "booking_number",
      sortable: true,
      className: "font-mono font-bold text-orange-600 dark:text-orange-400",
    },
    {
      key: "customer_name",
      header: "Nama Pelanggan",
      sortable: true,
      cell: (item) => (
        <div>
          <p className="font-semibold text-foreground">{item.customer?.customer_name || "-"}</p>
          <p className="text-xs text-muted-foreground">{item.customer?.phone_number || "-"}</p>
        </div>
      ),
    },
    {
      key: "schedule",
      header: "Waktu & Durasi",
      cell: (item) => {
        const startD = new Date(item.start_time)
        const endD = new Date(item.end_time)
        const startH = startD.getHours()
        const endH = endD.getHours()
        const isOpenTicket = startH === 8 && endH === 18

        return (
          <div>
            {isOpenTicket ? (
              <Badge variant="outline" className="text-[10px] border-emerald-500/40 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 font-bold">
                Open Schedule (Fleksibel)
              </Badge>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-foreground">
                <Clock className="size-3.5 text-muted-foreground" />
                {startD.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} -{" "}
                {endD.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
              </span>
            )}
            <p className="text-[11px] text-muted-foreground font-medium">{formatDurationDisplay(item.duration_minutes)}</p>
          </div>
        )
      },
    },
    {
      key: "package",
      header: "Paket & Qty Jetski",
      cell: (item) => {
        const qtyTotal = item.details?.reduce((s, d) => s + (d.quantity || 1), 0) || 1
        const packageName = item.details?.[0]?.rate_name_snapshot || item.details?.[0]?.jetski_rate?.rate_name || "Paket Custom"
        return (
          <div>
            <div className="flex items-center gap-1.5">
              <Badge variant="outline" className="border-orange-500/40 text-orange-600 dark:text-orange-400 bg-orange-500/10 font-bold">
                {qtyTotal} Unit Jetski
              </Badge>
            </div>
            <p className="text-xs font-medium text-foreground mt-0.5">{packageName}</p>
          </div>
        )
      },
    },
    {
      key: "addons",
      header: "Paket Tambahan & Extra",
      cell: (item) => {
        const hasParasailing = (item.parasailing_rate_id ?? 0) > 0 || (item.parasailing_price ?? 0) > 0
        const hasDrone = (item.drone_rate_id ?? 0) > 0 || (item.drone_price ?? 0) > 0
        const hasExtraFee = (item.additional_fee ?? 0) > 0
        const hasDiscount = (item.discount_amount ?? 0) > 0

        if (!hasParasailing && !hasDrone && !hasExtraFee && !hasDiscount) {
          return <span className="text-xs text-muted-foreground italic">—</span>
        }

        return (
          <div className="flex flex-col gap-1 py-0.5 text-xs">
            {hasParasailing ? (
              <div className="flex items-center gap-1.5 text-sky-600 dark:text-sky-400 font-medium">
                <Parachute className="size-3.5 shrink-0" />
                <span>Parasailing ({item.parasailing_rate?.rate_name || "Aktif"})</span>
              </div>
            ) : null}
            {hasDrone ? (
              <div className="flex items-center gap-1.5 text-purple-600 dark:text-purple-400 font-medium">
                <AirplaneTilt className="size-3.5 shrink-0" />
                <span>Drone ({item.drone_rate?.rate_name || "Aktif"})</span>
              </div>
            ) : null}
            {hasExtraFee ? (
              <div className="flex items-center gap-1.5 text-amber-600 dark:text-amber-400 font-medium">
                <Plus className="size-3.5 shrink-0" />
                <span>
                  Extra: {formatRupiah(item.additional_fee ?? 0)} {item.additional_fee_note ? `(${item.additional_fee_note})` : ""}
                </span>
              </div>
            ) : null}
            {hasDiscount ? (
              <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-medium">
                <Tag className="size-3.5 shrink-0" />
                <span>
                  Diskon: -{formatRupiah(item.discount_amount ?? 0)} {(item.discount_percent ?? 0) > 0 ? `(${item.discount_percent}%)` : ""}
                </span>
              </div>
            ) : null}
          </div>
        )
      },
    },
    {
      key: "grand_total",
      header: "Total Biaya",
      accessorKey: "grand_total",
      sortable: true,
      className: "font-mono font-bold text-foreground",
      cell: (item) => formatRupiah(item.grand_total),
    },
    {
      key: "status",
      header: "Status Booking",
      accessorKey: "status",
      sortable: true,
      align: "center",
      cell: (item) => (
        <Badge className={cn("border-none text-xs font-semibold", getStatusBadgeClass(item.status))}>
          {item.status}
        </Badge>
      ),
    },
    {
      key: "action",
      header: "Aksi",
      align: "right",
      cell: (item) => (
        <div className="flex items-center justify-end gap-1.5">
          {item.status !== "CANCELLED" && item.status !== "COMPLETED" && item.status !== "PAYMENT" && (item.order?.payment_status !== "PAID") ? (
            <Button
              size="sm"
              onClick={() => {
                setQuickPayBooking(item)
                setQuickPayRef("")
                setQuickPayIsSplit(false)
                setQuickPaySplitItems([
                  { id: "1", payment_method_id: directPaymentMethodId, amount: "", reference_number: "" },
                  { id: "2", payment_method_id: "", amount: "", reference_number: "" },
                ])
              }}
              className="h-8 gap-1 px-2.5 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold cursor-pointer shadow-xs"
            >
              <CurrencyCircleDollar className="size-4" weight="bold" /> Bayar
            </Button>
          ) : null}
          <Button
            size="sm"
            variant="outline"
            render={<Link href={`/pembayaran?booking_id=${item.booking_id}`} />}
            className="h-8 gap-1 px-2.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <CreditCard className="size-3.5" /> Kasir
          </Button>
          <PermissionGate permission="OPERATION_EXECUTE">
            <Button
              size="sm"
              render={<Link href={`/operasional?booking_id=${item.booking_id}`} />}
              className="h-8 gap-1 px-2.5 text-xs bg-orange-500 hover:bg-orange-600 text-white font-semibold cursor-pointer"
            >
              <NavigationArrow className="size-3.5" /> Check-In
            </Button>
          </PermissionGate>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className={sectionHeroClass}>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">TRANSAKSI POS</p>
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Reservasi & Booking</h1>
            <p className="text-muted-foreground">Kelola pemesanan paket trip jetski berdasarkan kuantitas armada dan paket tambahan.</p>
          </div>
          <div className="flex items-center gap-2">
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
              className="w-48"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadData(true)}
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
          <AlertTitle>Gagal Memuat Data Reservasi</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* Metric Cards */}
      <MetricCardGrid cols={4}>
        <MetricCard
          title="Total Booking Hari Ini"
          value={metrics.total}
          description="Seluruh pemesanan tercatat"
          tone="amber"
          icon={<CalendarCheck className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Total Jetski Dipesan"
          value={`${metrics.totalJetskiBooked} Unit`}
          description="Akumulasi kuantitas jetski"
          tone="sky"
          icon={<Waves className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Menunggu Lepas (Check-In)"
          value={metrics.confirmed}
          description="Siap dialokasikan armada fisik"
          tone="orange"
          icon={<NavigationArrow className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Sedang Berlayar"
          value={metrics.checkedIn}
          description="Sesi aktif di perairan Danau Toba"
          tone="emerald"
          icon={<CheckCircle className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
      </MetricCardGrid>

      <div className="grid gap-6 xl:grid-cols-[1.15fr_1.85fr]">
        {/* Form Create Booking */}
        <PermissionGate permission="BOOKING_MANAGE">
          <Card className={cn(sectionCardClass, "border-orange-500/60 shadow-md h-fit")}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CalendarCheck className="size-5 text-orange-500" />
                <span>Buat Reservasi Baru</span>
              </CardTitle>
              <p className="text-sm text-muted-foreground">Input kuantitas jetski dan paket tamu. Unit fisik ditentukan saat check-in.</p>
            </CardHeader>

            <CardContent>
              <form onSubmit={handleCreateBooking} className="space-y-4">
                {/* Dynamic Customer Selection / Input */}
                <div className="rounded-xl border border-border bg-card p-3.5 space-y-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <label className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5 shrink-0">
                      <User className="size-4 text-orange-500" />
                      <span>Data Pelanggan *</span>
                    </label>
                    <div className="grid grid-cols-2 gap-1 p-1 bg-muted/60 rounded-lg border border-border/60 text-xs sm:w-auto">
                      <button
                        type="button"
                        onClick={() => setCustomerMode("EXISTING")}
                        className={cn(
                          "flex items-center justify-center py-1.5 px-3 rounded-md font-semibold text-xs transition-all cursor-pointer",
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
                          "flex items-center justify-center gap-1 py-1.5 px-3 rounded-md font-semibold text-xs transition-all cursor-pointer",
                          customerMode === "NEW"
                            ? "bg-orange-500 text-white shadow-xs"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        <Plus className="size-3.5" /> Baru
                      </button>
                    </div>
                  </div>

                  {customerMode === "EXISTING" ? (
                    <div>
                      <Select value={selectedCustomerId} onValueChange={(val) => setSelectedCustomerId(val ?? "")}>
                        <SelectTrigger className="bg-background">
                          <SelectValue placeholder="Pilih Pelanggan Terdaftar" />
                        </SelectTrigger>
                        <SelectContent>
                          {customers.map((c) => (
                            <SelectItem key={c.customer_id} value={String(c.customer_id)}>
                              {c.customer_name} ({c.customer_code} - {c.phone_number ?? "No HP -"})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <p className="text-[11px] text-muted-foreground mt-1">
                        Pilih dari {customers.length} data customer yang telah tersimpan di master.
                      </p>
                    </div>
                  ) : (
                    <div className="grid gap-2.5 sm:grid-cols-2 pt-0.5">
                      <div>
                        <label className="text-[11px] font-semibold text-muted-foreground">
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
                        <label className="text-[11px] font-semibold text-muted-foreground">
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
                        * Data customer baru ini akan langsung otomatis disimpan ke master data customer & siap ditransaksikan.
                      </p>
                    </div>
                  )}
                </div>

                {/* Waktu & Jadwal Reservasi */}
                <div className="rounded-xl border border-border bg-card p-3.5 space-y-3">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <label className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5 shrink-0">
                      <Clock className="size-4 text-orange-500" />
                      <span>Jadwal Sewa *</span>
                    </label>
                    <div className="grid grid-cols-2 gap-1 p-1 bg-muted/60 rounded-lg border border-border/60 text-xs sm:w-auto">
                      <button
                        type="button"
                        onClick={() => setIsFlexibleSchedule(false)}
                        className={cn(
                          "flex items-center justify-center py-1.5 px-3 rounded-md font-semibold text-xs transition-all cursor-pointer",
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
                          "flex items-center justify-center py-1.5 px-3 rounded-md font-semibold text-xs transition-all cursor-pointer gap-1",
                          isFlexibleSchedule
                            ? "bg-emerald-600 text-white shadow-xs"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        <span>Open Ticket</span>
                      </button>
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2 pt-0.5">
                    <div>
                      <label className="text-[11px] font-semibold text-muted-foreground">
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
                      <label className="text-[11px] font-semibold text-muted-foreground">
                        {isFlexibleSchedule ? "Status Jam Kedatangan" : "Jam Mulai *"}
                      </label>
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
                          className="mt-1 bg-background"
                          required={!isFlexibleSchedule}
                        />
                      )}
                    </div>
                  </div>
                </div>

                {/* 1. Paket Jetski Rate & Kuantitas */}
                <div className="space-y-3 rounded-xl border border-orange-500/20 bg-orange-500/5 p-3.5">
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="min-w-0">
                      <label className="text-xs font-semibold text-foreground">Paket Tarif Jetski *</label>
                      <Select
                        value={selectedJetskiRateId}
                        onValueChange={(val) => setSelectedJetskiRateId(val ?? "")}
                      >
                        <SelectTrigger className="mt-1 bg-card w-full min-w-0">
                          <SelectValue placeholder="Pilih Paket Tarif" />
                        </SelectTrigger>
                        <SelectContent>
                          {jetskiRates.map((rate) => (
                            <SelectItem key={rate.jetski_rate_id} value={String(rate.jetski_rate_id)}>
                              {rate.rate_name} ({formatDurationDisplay(rate.duration_minutes)} - {formatRupiah(rate.price)})
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="min-w-0">
                      <label className="text-xs font-semibold text-foreground">Berapa Banyak Jetski? *</label>
                      <div className="mt-1 flex items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setJetskiQuantity((q) => Math.max(1, q - 1))}
                          className="h-9 w-9 p-0 text-foreground shrink-0"
                        >
                          <Minus className="size-4" />
                        </Button>
                        <Input
                          type="number"
                          min="1"
                          max="37"
                          value={jetskiQuantity}
                          onChange={(e) => setJetskiQuantity(Math.max(1, Number(e.target.value) || 1))}
                          className="text-center font-bold text-base font-mono bg-card flex-1 min-w-0"
                          required
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setJetskiQuantity((q) => q + 1)}
                          className="h-9 w-9 p-0 text-foreground shrink-0"
                        >
                          <Plus className="size-4" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1 text-xs text-muted-foreground pt-2 border-t border-orange-500/15">
                    <span>Estimasi Selesai: <strong className="text-foreground">{calculatedTimes.endTimeStr} WIB</strong> ({formatDurationDisplay(durationMinutes)})</span>
                    <span className="font-semibold text-foreground font-mono">
                      {jetskiQuantity} × {formatRupiah(singleJetskiPrice)} = {formatRupiah(totalJetskiPrice)}
                    </span>
                  </div>
                </div>

                {/* 2. Optional Add-ons: Parasailing & Drone */}
                <div className="rounded-xl border border-border bg-muted/40 p-3.5 space-y-3">
                  <p className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <span>Paket Tambahan (Opsional)</span>
                  </p>

                  {/* Parasailing Add-on */}
                  <div>
                    <label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                      <Parachute className="size-3.5 text-sky-500" />
                      <span>Paket Parasailing</span>
                    </label>
                    <Select
                      value={selectedParasailingRateId || "NONE"}
                      onValueChange={(val) => setSelectedParasailingRateId(val === "NONE" ? "" : (val ?? ""))}
                    >
                      <SelectTrigger className="mt-1 bg-card">
                        <SelectValue placeholder="Tidak mengambil parasailing" />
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

                  {/* Drone Add-on */}
                  <div>
                    <label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                      <AirplaneTilt className="size-3.5 text-purple-500" />
                      <span>Paket Dokumentasi Drone</span>
                    </label>
                    <Select
                      value={selectedDroneRateId || "NONE"}
                      onValueChange={(val) => setSelectedDroneRateId(val === "NONE" ? "" : (val ?? ""))}
                    >
                      <SelectTrigger className="mt-1 bg-card">
                        <SelectValue placeholder="Tidak mengambil drone" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="NONE">— Tidak Ambil Dokumentasi Drone —</SelectItem>
                        {droneRates.map((dr) => (
                          <SelectItem key={dr.drone_rate_id} value={String(dr.drone_rate_id)}>
                            {dr.rate_name} — {formatRupiah(dr.price)} {dr.remark ? `(${dr.remark})` : ""}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* 3. Custom Additional Fee (Biaya Tambahan Manual/Kustom) */}
                  <div className="border-t border-border/60 pt-2.5 space-y-2">
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div>
                        <label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                          <Plus className="size-3.5 text-amber-500" />
                          <span>Biaya Tambahan Manual (Rp)</span>
                        </label>
                        <Input
                          type="number"
                          min="0"
                          step="1000"
                          placeholder="0 (misal: 150000)"
                          value={additionalFee}
                          onChange={(e) => setAdditionalFee(e.target.value)}
                          className="mt-1 font-mono text-xs bg-card"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-muted-foreground">
                          Keterangan Biaya Tambahan
                        </label>
                        <Input
                          placeholder="Contoh: Charge bensin luar jalur, guide khusus, dll."
                          value={additionalFeeNote}
                          onChange={(e) => setAdditionalFeeNote(e.target.value)}
                          className="mt-1 text-xs bg-card"
                        />
                      </div>
                    </div>
                  </div>
                  {/* 4. Discount Fields (Diskon Harga & Diskon Persen) */}
                  <div className="border-t border-border/60 pt-2.5 space-y-2">
                    <p className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                      <Tag className="size-3.5 text-emerald-500" />
                      <span>Diskon / Potongan Harga</span>
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <div>
                        <label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                          <Tag className="size-3.5 text-emerald-500" />
                          <span>Diskon Nominal (Rp)</span>
                        </label>
                        <Input
                          type="number"
                          min="0"
                          step="1000"
                          placeholder="0 (misal: 100000)"
                          value={discountAmount}
                          onChange={(e) => setDiscountAmount(e.target.value)}
                          className="mt-1 font-mono text-xs bg-card"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-muted-foreground flex items-center gap-1">
                          <Percent className="size-3.5 text-emerald-500" />
                          <span>Diskon Persen (%)</span>
                        </label>
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          step="1"
                          placeholder="0 (misal: 10 atau 20)"
                          value={discountPercent}
                          onChange={(e) => setDiscountPercent(e.target.value)}
                          className="mt-1 font-mono text-xs bg-card"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                {/* Price Breakdown Summary */}
                <div className="rounded-xl border border-orange-500/30 bg-orange-500/5 p-3.5 space-y-1.5 text-xs">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Sewa Jetski ({jetskiQuantity} unit × {selectedJetskiRate?.rate_name || "-"}):</span>
                    <span className="font-semibold text-foreground font-mono">{formatRupiah(totalJetskiPrice)}</span>
                  </div>
                  {selectedParasailingRate ? (
                    <div className="flex justify-between text-sky-600 dark:text-sky-400">
                      <span>+ Parasailing ({selectedParasailingRate.rate_name}):</span>
                      <span className="font-semibold font-mono">{formatRupiah(parasailingPrice)}</span>
                    </div>
                  ) : null}
                  {selectedDroneRate ? (
                    <div className="flex justify-between text-purple-600 dark:text-purple-400">
                      <span>+ Dokumentasi Drone ({selectedDroneRate.rate_name}):</span>
                      <span className="font-semibold font-mono">{formatRupiah(dronePrice)}</span>
                    </div>
                  ) : null}
                  {parsedAdditionalFee > 0 ? (
                    <div className="flex justify-between text-amber-600 dark:text-amber-400">
                      <span>+ Biaya Tambahan {additionalFeeNote.trim() ? `(${additionalFeeNote.trim()})` : ""}:</span>
                      <span className="font-semibold font-mono">{formatRupiah(parsedAdditionalFee)}</span>
                    </div>
                  ) : null}
                  
                  {/* Diskon Breakdown */}
                  {totalDiscount > 0 ? (
                    <>
                      <div className="flex justify-between text-muted-foreground border-t border-orange-500/10 pt-1">
                        <span>Subtotal:</span>
                        <span className="font-mono font-medium">{formatRupiah(subtotal)}</span>
                      </div>
                      {parsedDiscountPercent > 0 ? (
                        <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                          <span>- Diskon {parsedDiscountPercent}%:</span>
                          <span className="font-semibold font-mono">- {formatRupiah(percentDeduction)}</span>
                        </div>
                      ) : null}
                      {parsedDiscountAmount > 0 ? (
                        <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                          <span>- Diskon Nominal:</span>
                          <span className="font-semibold font-mono">- {formatRupiah(parsedDiscountAmount)}</span>
                        </div>
                      ) : null}
                    </>
                  ) : null}

                  <div className="border-t border-orange-500/20 pt-1.5 flex justify-between text-sm font-bold text-foreground">
                    <span>Total Estimasi Tagihan:</span>
                    <span className="font-mono text-orange-600 dark:text-orange-400 text-base">{formatRupiah(grandTotal)}</span>
                  </div>
                </div>

                {/* Opsi Langsung Bayar di Form Reservasi */}
                <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <CurrencyCircleDollar className="size-5 text-emerald-600 dark:text-emerald-400" weight="bold" />
                      <div>
                        <p className="text-xs font-bold text-foreground">Langsung Proses Pembayaran (Lunas)</p>
                        <p className="text-[11px] text-muted-foreground">Otomatis catat transaksi pelunasan tanpa perlu buka menu kasir terpisah</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPayDirectlyNow(!payDirectlyNow)}
                      className={cn(
                        "relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none",
                        payDirectlyNow ? "bg-emerald-600" : "bg-muted"
                      )}
                    >
                      <span
                        className={cn(
                          "pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out",
                          payDirectlyNow ? "translate-x-5" : "translate-x-0"
                        )}
                      />
                    </button>
                  </div>

                  {payDirectlyNow ? (
                    <div className="space-y-3 pt-2.5 border-t border-emerald-500/20">
                      {/* Toggle Split Direct */}
                      <div className="flex items-center justify-between bg-card p-2 rounded-lg border border-border">
                        <span className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                          <SplitHorizontal className="size-4 text-orange-500" /> Split Metode Pembayaran
                        </span>
                        <button
                          type="button"
                          onClick={() => setDirectIsSplit(!directIsSplit)}
                          className={cn(
                            "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out",
                            directIsSplit ? "bg-orange-500" : "bg-muted"
                          )}
                        >
                          <span
                            className={cn(
                              "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out",
                              directIsSplit ? "translate-x-4" : "translate-x-0"
                            )}
                          />
                        </button>
                      </div>

                      {directIsSplit ? (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold text-foreground">Daftar Pecahan ({directSplitItems.length} metode):</span>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                if (directSplitItems.length >= 5) return
                                const defM = paymentMethods.find((m) => m.is_active)?.payment_method_id ?? ""
                                setDirectSplitItems((prev) => {
                                  const n = [
                                    ...prev,
                                    { id: String(Date.now()), payment_method_id: String(defM), amount: "", reference_number: "" },
                                  ]
                                  return recalculateSplitList(n, grandTotal)
                                })
                              }}
                              disabled={directSplitItems.length >= 5}
                              className="h-6 px-2 text-[11px] text-orange-600 border-orange-500/40"
                            >
                              <Plus className="size-3" /> Tambah
                            </Button>
                          </div>

                          {directSplitItems.map((item, idx) => (
                            <div key={item.id} className="p-2.5 rounded-lg border border-border/80 bg-card space-y-1.5 relative text-xs">
                              <div className="flex items-center justify-between text-[10px] font-bold text-muted-foreground">
                                <span>SPLIT #{idx + 1}</span>
                                {directSplitItems.length > 2 ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDirectSplitItems((prev) =>
                                        recalculateSplitList(
                                          prev.filter((_, i) => i !== idx),
                                          grandTotal
                                        )
                                      )
                                    }
                                    className="text-red-500 hover:text-red-600 p-0.5"
                                  >
                                    <Trash className="size-3" />
                                  </button>
                                ) : null}
                              </div>
                              <div className="grid gap-2 grid-cols-2">
                                <Select
                                  value={item.payment_method_id}
                                  onValueChange={(val) => {
                                    setDirectSplitItems((prev) => {
                                      const n = [...prev]
                                      n[idx] = { ...n[idx], payment_method_id: val ?? "" }
                                      return n
                                    })
                                  }}
                                >
                                  <SelectTrigger className="h-7 text-[11px] bg-background">
                                    <SelectValue placeholder="Metode" />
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
                                  step="any"
                                  placeholder="Nominal (Rp)"
                                  value={item.amount}
                                  onChange={(e) => {
                                    const v = e.target.value
                                    setDirectSplitItems((prev) => {
                                      const n = [...prev]
                                      n[idx] = { ...n[idx], amount: v }
                                      if (idx < n.length - 1) {
                                        return recalculateSplitList(n, grandTotal)
                                      }
                                      return n
                                    })
                                  }}
                                  className="h-7 text-[11px] font-mono font-semibold bg-background"
                                  required
                                />
                              </div>
                              <Input
                                placeholder="No. Referensi / EDC (opsional)"
                                value={item.reference_number}
                                onChange={(e) => {
                                  const v = e.target.value
                                  setDirectSplitItems((prev) => {
                                    const n = [...prev]
                                    n[idx] = { ...n[idx], reference_number: v }
                                    return n
                                  })
                                }}
                                className="h-6 text-[10px] bg-background"
                              />
                            </div>
                          ))}

                          <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-2 text-xs flex justify-between">
                            <span>Akumulasi Split:</span>
                            <span className="font-mono font-bold">
                              {formatRupiah(directSplitItems.reduce((s, it) => s + (Number(it.amount) || 0), 0))} / {formatRupiah(grandTotal)}
                            </span>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div>
                            <label className="text-[11px] font-medium text-muted-foreground">Metode Pembayaran *</label>
                            <Select value={directPaymentMethodId} onValueChange={(val) => setDirectPaymentMethodId(val ?? "")}>
                              <SelectTrigger className="mt-1 h-8 text-xs bg-background">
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
                            <label className="text-[11px] font-medium text-muted-foreground">No. Referensi / EDC / QRIS ID (opsional)</label>
                            <Input
                              placeholder="contoh: TRF-BCA-984128 / QRIS-8821"
                              value={directRefNumber}
                              onChange={(e) => setDirectRefNumber(e.target.value)}
                              className="mt-1 h-8 text-xs bg-background"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  ) : null}
                </div>

                <div>
                  <label className="text-xs font-semibold text-muted-foreground">Catatan / Keterangan</label>
                  <Input
                    placeholder="Contoh: Permintaan pelampung ukuran XL atau instruktur khusus"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="mt-1"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className={cn(
                    "w-full text-white gap-2 font-semibold transition-all",
                    payDirectlyNow ? "bg-emerald-600 hover:bg-emerald-700" : "bg-orange-500 hover:bg-orange-600"
                  )}
                >
                  {isSubmitting ? (
                    <>
                      <Spinner className="size-4" /> Memproses...
                    </>
                  ) : payDirectlyNow ? (
                    <>
                      <CurrencyCircleDollar className="size-5" weight="bold" /> Simpan & Bayar Lunas ({formatRupiah(grandTotal)})
                    </>
                  ) : (
                    <>
                      <Plus className="size-4" weight="bold" /> Simpan Reservasi ({jetskiQuantity} Jetski)
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </PermissionGate>

        {/* Tabel Daftar Reservasi */}
        <DataTable
          title={`Daftar Reservasi (${selectedDate})`}
          icon={<CalendarCheck className="size-5 text-orange-500" />}
          columns={columns}
          data={bookings}
          isLoading={isLoading}
          searchPlaceholder="Cari nomor booking atau nama tamu..."
        />
      </div>

      {/* QUICK PAY MODAL LANGSUNG DARI TABEL RESERVASI */}
      {quickPayBooking ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-md rounded-2xl bg-card border border-border p-5 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between border-b border-border pb-3">
              <div>
                <h3 className="font-heading text-lg font-bold text-foreground flex items-center gap-2">
                  <CurrencyCircleDollar className="size-5 text-emerald-600 dark:text-emerald-400" weight="bold" />
                  <span>Bayar Reservasi Langsung</span>
                </h3>
                <p className="text-xs text-muted-foreground">
                  {quickPayBooking.booking_number} · {quickPayBooking.customer?.customer_name || "Pelanggan"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuickPayBooking(null)}
                className="text-muted-foreground hover:text-foreground p-1 rounded-lg hover:bg-muted"
              >
                <X className="size-5" />
              </button>
            </div>

            {/* Ringkasan Tagihan */}
            <div className="rounded-xl bg-orange-500/10 border border-orange-500/30 p-3 text-xs space-y-1">
              <div className="flex justify-between text-muted-foreground">
                <span>Paket Jetski:</span>
                <span className="font-medium text-foreground">
                  {quickPayBooking.details?.reduce((s, d) => s + (d.quantity || 1), 0) || 1} Unit ({quickPayBooking.details?.[0]?.rate_name_snapshot || quickPayBooking.details?.[0]?.jetski_rate?.rate_name || "Paket"})
                </span>
              </div>
              <div className="flex justify-between border-t border-orange-500/20 pt-1 font-bold text-foreground">
                <span>Total Tagihan (Harus Lunas):</span>
                <span className="text-base font-mono text-orange-600 dark:text-orange-400">
                  {formatRupiah(quickPayBooking.grand_total || 0)}
                </span>
              </div>
            </div>

            {/* Toggle Split Modal */}
            <div className="rounded-xl border border-border bg-muted/30 p-3 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <SplitHorizontal className="size-4 text-orange-500" />
                  <div>
                    <p className="text-xs font-bold text-foreground">Split Metode Pembayaran</p>
                    <p className="text-[10px] text-muted-foreground">Bagi ke 2 atau lebih metode</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setQuickPayIsSplit(!quickPayIsSplit)}
                  className={cn(
                    "relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out",
                    quickPayIsSplit ? "bg-orange-500" : "bg-muted"
                  )}
                >
                  <span
                    className={cn(
                      "pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out",
                      quickPayIsSplit ? "translate-x-4" : "translate-x-0"
                    )}
                  />
                </button>
              </div>

              {quickPayIsSplit ? (
                <div className="space-y-2 pt-2 border-t border-border/60">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-foreground">Pecahan ({quickPaySplitItems.length} metode):</span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        if (quickPaySplitItems.length >= 5) return
                        const defM = paymentMethods.find((m) => m.is_active)?.payment_method_id ?? ""
                        const targetAmt = quickPayBooking.grand_total || 0
                        setQuickPaySplitItems((prev) => {
                          const n = [
                            ...prev,
                            { id: String(Date.now()), payment_method_id: String(defM), amount: "", reference_number: "" },
                          ]
                          return recalculateSplitList(n, targetAmt)
                        })
                      }}
                      disabled={quickPaySplitItems.length >= 5}
                      className="h-6 px-2 text-[11px] text-orange-600 border-orange-500/40"
                    >
                      <Plus className="size-3" /> Tambah
                    </Button>
                  </div>

                  {quickPaySplitItems.map((item, idx) => (
                    <div key={item.id} className="p-2.5 rounded-lg border border-border/80 bg-background space-y-1.5 text-xs">
                      <div className="flex items-center justify-between text-[10px] font-bold text-muted-foreground">
                        <span>SPLIT #{idx + 1}</span>
                        {quickPaySplitItems.length > 2 ? (
                          <button
                            type="button"
                            onClick={() => {
                              const targetAmt = quickPayBooking.grand_total || 0
                              setQuickPaySplitItems((prev) =>
                                recalculateSplitList(
                                  prev.filter((_, i) => i !== idx),
                                  targetAmt
                                )
                              )
                            }}
                            className="text-red-500 hover:text-red-600 p-0.5"
                          >
                            <Trash className="size-3" />
                          </button>
                        ) : null}
                      </div>
                      <div className="grid gap-2 grid-cols-2">
                        <Select
                          value={item.payment_method_id}
                          onValueChange={(val) => {
                            setQuickPaySplitItems((prev) => {
                              const n = [...prev]
                              n[idx] = { ...n[idx], payment_method_id: val ?? "" }
                              return n
                            })
                          }}
                        >
                          <SelectTrigger className="h-7 text-[11px] bg-background">
                            <SelectValue placeholder="Metode" />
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
                          step="any"
                          placeholder="Nominal (Rp)"
                          value={item.amount}
                          onChange={(e) => {
                            const v = e.target.value
                            const targetAmt = quickPayBooking.grand_total || 0
                            setQuickPaySplitItems((prev) => {
                              const n = [...prev]
                              n[idx] = { ...n[idx], amount: v }
                              if (idx < n.length - 1) {
                                return recalculateSplitList(n, targetAmt)
                              }
                              return n
                            })
                          }}
                          className="h-7 text-[11px] font-mono font-semibold bg-background"
                          required
                        />
                      </div>
                      <Input
                        placeholder="No. Referensi / EDC (opsional)"
                        value={item.reference_number}
                        onChange={(e) => {
                          const v = e.target.value
                          setQuickPaySplitItems((prev) => {
                            const n = [...prev]
                            n[idx] = { ...n[idx], reference_number: v }
                            return n
                          })
                        }}
                        className="h-6 text-[10px] bg-background"
                      />
                    </div>
                  ))}

                  <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 p-2 text-xs flex justify-between">
                    <span>Akumulasi Split:</span>
                    <span className="font-mono font-bold">
                      {formatRupiah(quickPaySplitItems.reduce((s, it) => s + (Number(it.amount) || 0), 0))} / {formatRupiah(quickPayBooking.grand_total || 0)}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground">Metode Pembayaran *</label>
                    <Select value={quickPayMethodId} onValueChange={(val) => setQuickPayMethodId(val ?? "")}>
                      <SelectTrigger className="mt-1 h-8 text-xs bg-background">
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
                    <label className="text-xs font-semibold text-muted-foreground">No. Referensi / EDC / QRIS ID (opsional)</label>
                    <Input
                      placeholder="contoh: TRF-BCA-984128 / QRIS-8821"
                      value={quickPayRef}
                      onChange={(e) => setQuickPayRef(e.target.value)}
                      className="mt-1 h-8 text-xs bg-background"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setQuickPayBooking(null)}
                className="flex-1 text-xs"
              >
                Batal
              </Button>
              <Button
                type="button"
                onClick={async () => {
                  const targetBookingId = quickPayBooking.booking_id
                  const targetGrandTotal = quickPayBooking.grand_total || 0

                  if (quickPayIsSplit) {
                    if (quickPaySplitItems.length < 2) {
                      toast.error("Split pembayaran membutuhkan minimal 2 metode.")
                      return
                    }
                    for (let i = 0; i < quickPaySplitItems.length; i++) {
                      const item = quickPaySplitItems[i]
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
                    const totalModalSplit = quickPaySplitItems.reduce((s, it) => s + (Number(it.amount) || 0), 0)
                    if (totalModalSplit !== targetGrandTotal) {
                      toast.error(`Total split (${formatRupiah(totalModalSplit)}) harus sama dengan total tagihan (${formatRupiah(targetGrandTotal)}).`)
                      return
                    }

                    setIsProcessingQuickPay(true)
                    try {
                      for (let i = 0; i < quickPaySplitItems.length; i++) {
                        const item = quickPaySplitItems[i]
                        await createPayment({
                          booking_id: targetBookingId,
                          payment_method_id: Number(item.payment_method_id),
                          payment_type: "CUSTOM",
                          amount: Number(item.amount),
                          reference_number: item.reference_number.trim() || undefined,
                          notes: `[Direct Split ${i + 1}/${quickPaySplitItems.length}]`,
                        })
                      }
                      toast.success(`Pembayaran Split senilai ${formatRupiah(targetGrandTotal)} berhasil diproses (Lunas)!`)
                      setQuickPayBooking(null)
                      loadData(true)
                    } catch (err) {
                      const msg = err instanceof ApiError ? err.message : "Gagal memproses pembayaran split."
                      toast.error(msg)
                    } finally {
                      setIsProcessingQuickPay(false)
                    }
                  } else {
                    if (!quickPayMethodId) {
                      toast.error("Pilih metode pembayaran.")
                      return
                    }
                    setIsProcessingQuickPay(true)
                    try {
                      await createPayment({
                        booking_id: targetBookingId,
                        payment_method_id: Number(quickPayMethodId),
                        payment_type: "FULL",
                        reference_number: quickPayRef.trim() || undefined,
                        notes: "Pembayaran Cepat dari Halaman Reservasi",
                      })
                      toast.success(`Pembayaran Pelunasan (${formatRupiah(targetGrandTotal)}) berhasil dicatat!`)
                      setQuickPayBooking(null)
                      loadData(true)
                    } catch (err) {
                      const msg = err instanceof ApiError ? err.message : "Gagal memproses pembayaran."
                      toast.error(msg)
                    } finally {
                      setIsProcessingQuickPay(false)
                    }
                  }
                }}
                disabled={isProcessingQuickPay}
                className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs gap-1.5"
              >
                {isProcessingQuickPay ? <Spinner className="size-3.5" /> : <CurrencyCircleDollar className="size-4" weight="bold" />}
                Bayar Lunas Sekarang
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
