"use client"

import { PageHeader } from "@/components/page-header"
import {
  AirplaneTilt,
  ArrowClockwise,
  CalendarBlank,
  CalendarCheck,
  Check,
  CheckCircle,
  Clock,
  CreditCard,
  CurrencyCircleDollar,
  Eye,
  HandCoins,
  Info,
  LockKeyOpen,
  MagnifyingGlass,
  Minus,
  NotePencil,
  Parachute,
  Percent,
  Plus,
  Receipt,
  Sparkle,
  SplitHorizontal,
  SquaresFour,
  Table as TableIcon,
  Tag,
  Trash,
  User,
  WarningCircle,
  Waves,
  X,
} from "@phosphor-icons/react"
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { type ColumnDef, DataTable, DataTableSelectFilter } from "@/components/ui/data-table"
import { DatePicker } from "@/components/ui/date-picker"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { RupiahInput } from "@/components/ui/rupiah-input"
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
import { Switch } from "@/components/ui/switch"
import { CancelBookingDialog } from "@/components/cancel-booking-dialog"
import {
  ApiError,
  createBookingChangeRequest,
  createPayment,
  getBookingChangeRequests,
  getBookings,
  getDroneRates,
  getJetskiRates,
  getParasailingRates,
  getPaymentMethods,
  getPayments,
  updateBooking,
  type Booking,
  type BookingChangeRequest,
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
import { cn, formatRupiah, formatWibDate, formatWibTime, isFlyboardRate, isPaddleBoardRate, isDroneFORate } from "@/lib/utils"
import { useSessionUser } from "@/hooks/use-session-user"
import { hasPermission } from "@/lib/rbac"
import { BookingDetailModal } from "@/components/booking-detail-modal"
import { ReceiptModal } from "@/components/receipt-modal"
import { type ReceiptData, type ReceiptItem, type ReceiptPaymentHistoryItem } from "@/lib/receipt-printer"

export type BookingPaymentRow = {
  booking_id: number
  booking_number: string
  booking_date?: string | null
  start_time: string
  end_time: string
  customer_name: string
  phone_number?: string | null
  grand_total: number
  paid_amount: number
  base_paid_amount?: number
  total_mdr_fee?: number
  balance_amount: number
  status_payment: "LUNAS" | "DP" | "BELUM_BAYAR" | "LEBIH_BAYAR" | "CANCELLED"
  payment_number?: string | null
  isUnlocked: boolean
  rawBooking: Booking
}

export type EditJetskiRow = {
  id: string
  jetski_rate_id: string
  quantity: number
  discount_amount: string
  discount_percent: string
}

export type EditParasailingRow = {
  id: string
  parasailing_rate_id: string
  quantity: number
  discount_amount: string
  discount_percent: string
}

export type EditDroneRow = {
  id: string
  drone_rate_id: string
  quantity: number
  discount_amount: string
  discount_percent: string
}

export function computeBookingPaymentBreakdown(b: Booking) {
  const isCancelled = b.status === "CANCELLED"
  const validPayments = b.payments?.filter((p) => p.status !== "VOID" && p.status !== "REFUNDED") || []

  // Total MDR / Admin Fee dari seluruh pembayaran
  const totalMdrFee = validPayments.reduce((sum, p) => sum + (p.fee_amount || 0), 0)

  // Pokok pembayaran yang melunasi booking (berdasarkan base_amount jika ada, atau amount - fee_amount)
  const basePaid = validPayments.reduce((sum, p) => {
    if (p.base_amount !== undefined && p.base_amount > 0) {
      return sum + p.base_amount
    }
    const fee = p.fee_amount || 0
    return sum + (p.amount - fee)
  }, 0) || b.order?.paid_amount || 0

  // Total uang riil yang masuk dari customer (pokok + fee MDR)
  const paid = validPayments.reduce((sum, p) => sum + p.amount, 0) || b.order?.paid_amount || 0
  const grandTotal = b.grand_total || 0

  // Sisa tagihan pokok
  const balance = isCancelled ? 0 : Math.max(0, grandTotal - basePaid)
  const halfDp = Math.round(grandTotal * 0.5)

  // Kelebihan bayar HANYA jika pokok yang disetor melebihi total tagihan sewa
  const overpaid = (!isCancelled && basePaid > grandTotal) ? basePaid - grandTotal : 0

  // Hitung Subtotal Kotor & Total Diskon dari Item Details jika tersedia
  let subtotalGross = 0
  let totalItemDiscount = 0

  if (b.details && b.details.length > 0) {
    b.details.forEach((d) => {
      const linePrice = (d.unit_price_snapshot || d.unit_price || 0) * (d.quantity || 1)
      const pctVal = (linePrice * Math.min(100, Math.max(0, d.discount_percent || 0))) / 100
      const disc = Math.min(linePrice, pctVal + Math.max(0, d.discount_amount || 0))
      subtotalGross += linePrice
      totalItemDiscount += disc
    })
  } else {
    // Fallback legacy booking
    subtotalGross = b.subtotal || grandTotal
    totalItemDiscount = b.discount_amount || 0
  }

  const additionalFee = b.additional_fee || 0
  const totalDiscount = totalItemDiscount > 0 ? totalItemDiscount : b.discount_amount || 0

  let statusText = "BELUM BAYAR"
  let badgeVariant: "danger" | "success" | "info" | "neutral" = "danger"

  if (isCancelled) {
    statusText = "DIBATALKAN"
    badgeVariant = "neutral"
  } else if (overpaid > 0) {
    statusText = `LEBIH BAYAR (${formatRupiah(overpaid)})`
    badgeVariant = "info"
  } else if (basePaid >= grandTotal && grandTotal > 0) {
    statusText = "LUNAS"
    badgeVariant = "success"
  } else if (basePaid > 0 || b.status === "PAYMENT") {
    statusText = `DP TERBAYAR (${formatRupiah(basePaid)})`
    badgeVariant = "info"
  }

  return {
    subtotalGross,
    totalDiscount,
    additionalFee,
    grandTotal,
    paidAmount: paid,
    basePaidAmount: basePaid,
    totalMdrFee,
    balanceAmount: balance,
    overpaidAmount: overpaid,
    halfDpAmount: halfDp,
    statusText,
    badgeVariant,
    isFullyPaid: !isCancelled && balance <= 0 && grandTotal > 0,
    isPartial: !isCancelled && basePaid > 0 && balance > 0,
    isUnpaid: !isCancelled && basePaid === 0,
    canPayDp: !isCancelled && balance > 0,
  }
}

export default function PembayaranPage() {
  const currentUser = useSessionUser()
  const isAdminOrFinance = hasPermission(currentUser, "AUTH_VOID")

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

  // Modal Konfirmasi Pengajuan Perubahan Paket
  const [requestChangeModalOpen, setRequestChangeModalOpen] = useState<boolean>(false)
  const [bookingForChangeRequest, setBookingForChangeRequest] = useState<Booking | null>(null)

  // Modal Konfirmasi Edit Booking Aktif / Telah Beroperasi
  const [confirmEditActiveBookingOpen, setConfirmEditActiveBookingOpen] = useState<boolean>(false)
  const [pendingBookingToEdit, setPendingBookingToEdit] = useState<Booking | null>(null)

  // Modal Detail Booking State
  const [detailModalOpen, setDetailModalOpen] = useState<boolean>(false)
  const [selectedBookingForDetail, setSelectedBookingForDetail] = useState<Booking | null>(null)

  // Modal Cetak Struk State
  const [receiptModalOpen, setReceiptModalOpen] = useState<boolean>(false)
  const [receiptModalData, setReceiptModalData] = useState<ReceiptData | null>(null)

  // Modal Ubah Paket (Multi-Item Repeater)
  const [editModalOpen, setEditModalOpen] = useState<boolean>(false)
  const [bookingForEdit, setBookingForEdit] = useState<Booking | null>(null)
  const [isSavingEdit, setIsSavingEdit] = useState<boolean>(false)

  // Edit Fields State
  const [editBookingDate, setEditBookingDate] = useState<string>("")
  const [editStartTime, setEditStartTime] = useState<string>("09:00")
  const [editIsFlexibleSchedule, setEditIsFlexibleSchedule] = useState<boolean>(false)

  // Multi-Item Rows State
  const [editJetskiRows, setEditJetskiRows] = useState<EditJetskiRow[]>([])
  const [editParasailingRows, setEditParasailingRows] = useState<EditParasailingRow[]>([])
  const [editDroneJetskiRows, setEditDroneJetskiRows] = useState<EditDroneRow[]>([])
  const [editDroneParasailingRows, setEditDroneParasailingRows] = useState<EditDroneRow[]>([])

  const [editAdditionalFee, setEditAdditionalFee] = useState<string>("")
  const [editAdditionalFeeNote, setEditAdditionalFeeNote] = useState<string>("")
  const [editNotes, setEditNotes] = useState<string>("")

  // State Koreksi Pembayaran pada Edit Modal
  const [editUpdatePaymentInfo, setEditUpdatePaymentInfo] = useState<boolean>(false)
  const [editIsSplitPayment, setEditIsSplitPayment] = useState<boolean>(false)
  const [editSelectedPaymentMethodId, setEditSelectedPaymentMethodId] = useState<string>("")
  const [editPaymentType, setEditPaymentType] = useState<"FULL" | "DP" | "CUSTOM">("FULL")
  const [editPaymentAmount, setEditPaymentAmount] = useState<string>("")
  const [editPaymentRefNumber, setEditPaymentRefNumber] = useState<string>("")
  const [editPaymentNotes, setEditPaymentNotes] = useState<string>("")
  const [editSplitItems, setEditSplitItems] = useState<Array<{ id: string; payment_method_id: string; amount: string; reference_number: string }>>([
    { id: "1", payment_method_id: "", amount: "", reference_number: "" },
    { id: "2", payment_method_id: "", amount: "", reference_number: "" },
  ])
  const [editAutoRefundOverpaid, setEditAutoRefundOverpaid] = useState<boolean>(true)

  // Master Rates
  const [jetskiRates, setJetskiRates] = useState<JetskiRate[]>([])
  const [parasailingRates, setParasailingRates] = useState<ParasailingRate[]>([])
  const [droneRates, setDroneRates] = useState<DroneRate[]>([])

  const droneJetskiRates = useMemo(
    () => droneRates.filter((r) => !r.service_type || r.service_type === "JETSKI"),
    [droneRates]
  )

  const droneParasailingRates = useMemo(
    () => droneRates.filter((r) => r.service_type === "PARASAILING"),
    [droneRates]
  )

  const editDroneRateFO = useMemo(() => {
    return droneJetskiRates.find((r) => isDroneFORate(r.rate_name)) || droneJetskiRates[0]
  }, [droneJetskiRates])

  // Deteksi Paket Khusus Flyboard & Paddle Board pada Modal Edit Booking
  const editFlyboardQuota = useMemo(() => {
    return editJetskiRows.reduce((acc, row) => {
      const r = jetskiRates.find((rate) => String(rate.jetski_rate_id) === row.jetski_rate_id)
      return isFlyboardRate(r?.rate_name) ? acc + Math.max(1, Number(row.quantity) || 1) : acc
    }, 0)
  }, [editJetskiRows, jetskiRates])

  const editHasFlyboardSelected = editFlyboardQuota > 0

  const editIsOnlyPaddleBoard = useMemo(() => {
    if (editJetskiRows.length === 0 || editParasailingRows.length > 0) return false
    return editJetskiRows.every((row) => {
      const r = jetskiRates.find((rate) => String(rate.jetski_rate_id) === row.jetski_rate_id)
      return isPaddleBoardRate(r?.rate_name)
    })
  }, [editJetskiRows, jetskiRates, editParasailingRows])

  const editSelectableDroneJetskiRates = useMemo(() => {
    if (editIsOnlyPaddleBoard) {
      const fo = droneJetskiRates.filter((r) => isDroneFORate(r.rate_name))
      return fo.length > 0 ? fo : droneJetskiRates
    }
    return droneJetskiRates
  }, [editIsOnlyPaddleBoard, droneJetskiRates])

  // Auto-include Drone FO jika memilih Flyboard pada modal Edit
  useEffect(() => {
    if (editHasFlyboardSelected && editDroneRateFO) {
      setEditDroneJetskiRows((prev) => {
        const hasFO = prev.some((r) => {
          const rate = droneRates.find((dr) => String(dr.drone_rate_id) === r.drone_rate_id)
          return isDroneFORate(rate?.rate_name)
        })
        if (!hasFO) {
          return [
            ...prev,
            {
              id: String(Date.now()),
              drone_rate_id: String(editDroneRateFO.drone_rate_id),
              quantity: 1,
              discount_amount: "",
              discount_percent: "",
            },
          ]
        }
        return prev
      })
    }
  }, [editHasFlyboardSelected, editDroneRateFO, droneRates])

  // Normalisasi opsi drone ke FO jika hanya memesan Paddle Board pada modal Edit
  useEffect(() => {
    if (editIsOnlyPaddleBoard && editDroneRateFO) {
      setEditDroneJetskiRows((prev) =>
        prev.map((r) => {
          const rate = droneRates.find((dr) => String(dr.drone_rate_id) === r.drone_rate_id)
          if (rate && !isDroneFORate(rate.rate_name)) {
            return { ...r, drone_rate_id: String(editDroneRateFO.drone_rate_id) }
          }
          return r
        })
      )
    }
  }, [editIsOnlyPaddleBoard, editDroneRateFO, droneRates])

  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // State Modal Hapus Booking Langsung (Khusus Admin)
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [selectedBookingForDelete, setSelectedBookingForDelete] = useState<Booking | null>(null)

  // 1. Muat Master Data Rates Paket (hanya 1 kali, digunakan saat kasir membuka modal edit)
  const isRatesLoadingRef = useRef(false)
  async function ensureMasterRatesLoaded() {
    if (jetskiRates.length > 0 && parasailingRates.length > 0 && droneRates.length > 0) {
      return
    }
    if (isRatesLoadingRef.current) return
    isRatesLoadingRef.current = true

    try {
      const [jRates, pRates, dRates] = await Promise.all([
        getJetskiRates().catch(() => [] as JetskiRate[]),
        getParasailingRates().catch(() => [] as ParasailingRate[]),
        getDroneRates().catch(() => [] as DroneRate[]),
      ])
      if (jRates && jRates.length > 0) setJetskiRates(jRates)
      if (pRates && pRates.length > 0) setParasailingRates(pRates)
      if (dRates && dRates.length > 0) setDroneRates(dRates)
    } catch {
      // ignore
    } finally {
      isRatesLoadingRef.current = false
    }
  }

  // 2. Muat Data Transaksi Kasir Dinamis (hanya Payments & Bookings, serta PaymentMethods jika belum ada)
  async function loadData() {
    setIsLoading(true)
    setError(null)

    try {
      const needMethods = paymentMethods.length === 0
      const [paymentList, bookingList, methodList] = await Promise.all([
        getPayments(),
        getBookings(),
        needMethods ? getPaymentMethods().catch(() => [] as PaymentMethod[]) : Promise.resolve(paymentMethods),
      ])

      setPayments(paymentList || [])
      const openBookings = (bookingList || []).filter((b) => b.status !== "CANCELLED")
      setPendingBookings(openBookings)

      if (needMethods && methodList && methodList.length > 0) {
        setPaymentMethods(methodList)
        if (!selectedMethodId) {
          const activeMethod = methodList.find((m) => m.is_active) ?? methodList[0]
          setSelectedMethodId(String(activeMethod.payment_method_id))
        }
      }
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal memuat data pembayaran."
      setError(msg)
      toast.error(msg)
    } finally {
      setIsLoading(false)
    }
  }

  // Mount Guard untuk mencegah React Strict Mode double-fetching saat inisialisasi awal
  const didMountRef = useRef(false)
  useEffect(() => {
    if (!didMountRef.current) {
      didMountRef.current = true
      loadData()
    }
  }, [])

  // Bentuk baris data untuk table
  const tableData: BookingPaymentRow[] = useMemo(() => {
    return pendingBookings.map((b) => {
      const validPayments = b.payments?.filter((p) => p.status !== "VOID" && p.status !== "REFUNDED") || []
      const totalMdrFee = validPayments.reduce((sum, p) => sum + (p.fee_amount || 0), 0)
      const basePaid = validPayments.reduce((sum, p) => {
        if (p.base_amount !== undefined && p.base_amount > 0) {
          return sum + p.base_amount
        }
        const fee = p.fee_amount || 0
        return sum + (p.amount - fee)
      }, 0) || b.order?.paid_amount || 0
      const paid = validPayments.reduce((sum, p) => sum + p.amount, 0) || b.order?.paid_amount || 0
      const grandTotal = b.grand_total || 0
      const isCancelled = b.status === "CANCELLED"
      const balance = isCancelled ? 0 : Math.max(0, grandTotal - basePaid)

      let status_payment: "LUNAS" | "DP" | "BELUM_BAYAR" | "LEBIH_BAYAR" | "CANCELLED" = "BELUM_BAYAR"
      if (isCancelled) {
        status_payment = "CANCELLED"
      } else if (basePaid > grandTotal && grandTotal > 0) {
        status_payment = "LEBIH_BAYAR"
      } else if (basePaid >= grandTotal && grandTotal > 0) {
        status_payment = "LUNAS"
      } else if (basePaid > 0 || b.status === "PAYMENT") {
        status_payment = "DP"
      }

      const latestPayment = validPayments.length > 0 ? validPayments[validPayments.length - 1] : null
      const isUnlocked = b.notes?.includes("[EDIT_UNLOCKED]") ?? false

      return {
        booking_id: b.booking_id,
        booking_number: b.booking_number,
        booking_date: b.booking_date,
        start_time: b.start_time,
        end_time: b.end_time,
        customer_name: b.customer?.customer_name || "Pelanggan",
        phone_number: b.customer?.phone_number,
        grand_total: grandTotal,
        paid_amount: paid,
        base_paid_amount: basePaid,
        total_mdr_fee: totalMdrFee,
        balance_amount: balance,
        status_payment,
        payment_number: latestPayment?.payment_number || null,
        isUnlocked,
        rawBooking: b,
      }
    })
  }, [pendingBookings])

  // Dual-View Mode State (Grid Cards vs Table)
  const [viewMode, setViewMode] = useState<"GRID" | "TABLE">("GRID")
  const [gridSearch, setGridSearch] = useState<string>("")
  const [statusFilter, setStatusFilter] = useState<"ALL" | "UNPAID_DP" | "LUNAS">("ALL")
  const [gridStartDate, setGridStartDate] = useState<string>("")
  const [gridEndDate, setGridEndDate] = useState<string>("")

  // Filtered Data berdasarkan Status Pembayaran (untuk Table dan Grid)
  const tableDataFiltered = useMemo(() => {
    if (statusFilter === "UNPAID_DP") {
      return tableData.filter((item) => item.status_payment !== "LUNAS")
    } else if (statusFilter === "LUNAS") {
      return tableData.filter((item) => item.status_payment === "LUNAS")
    }
    return tableData
  }, [tableData, statusFilter])

  // Filtered Grid Data untuk Tampilan Mode Kartu
  const filteredGridData = useMemo(() => {
    return tableDataFiltered.filter((item) => {
      // 1. Search Filter
      if (gridSearch.trim()) {
        const q = gridSearch.toLowerCase()
        const match =
          item.booking_number.toLowerCase().includes(q) ||
          (item.payment_number && item.payment_number.toLowerCase().includes(q)) ||
          item.customer_name.toLowerCase().includes(q) ||
          (item.phone_number && item.phone_number.toLowerCase().includes(q))
        if (!match) return false
      }

      // 2. Date Range Filter
      if (item.booking_date) {
        const dStr = String(item.booking_date).split("T")[0]
        if (gridStartDate && dStr < gridStartDate) return false
        if (gridEndDate && dStr > gridEndDate) return false
      }

      return true
    })
  }, [tableDataFiltered, gridSearch, gridStartDate, gridEndDate])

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

  async function handleConfirmSubmitChangeRequest() {
    if (!bookingForChangeRequest) return
    try {
      await createBookingChangeRequest(bookingForChangeRequest.booking_id, "Permintaan perubahan rincian paket & jadwal sewa oleh kasir")
      toast.success(
        `Pengajuan perubahan paket untuk booking ${bookingForChangeRequest.booking_number.slice(-7)} berhasil dikirim ke Supervisor / Finance!`
      )
      setRequestChangeModalOpen(false)
      setBookingForChangeRequest(null)
      loadData()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal mengirim pengajuan perubahan paket."
      toast.error(msg)
    }
  }

  function isBookingOperatedOrActive(b: Booking): boolean {
    return (
      b.status === "CHECKED_IN" ||
      b.status === "COMPLETED" ||
      b.status === "UNSETTLED" ||
      Boolean(b.checked_in_at) ||
      (Boolean(b.jetski_operations) && (b.jetski_operations?.length || 0) > 0) ||
      (Boolean(b.parasailing_operations) && (b.parasailing_operations?.length || 0) > 0)
    )
  }

  // Open Modal Edit Multi-Item
  async function proceedWithOpenEditModal(booking: Booking) {
    await ensureMasterRatesLoaded()
    setBookingForEdit(booking)

    let initialDate = new Date().toISOString().split("T")[0]
    if (booking.booking_date) {
      initialDate = String(booking.booking_date).split("T")[0]
    } else if (booking.start_time) {
      initialDate = String(booking.start_time).split("T")[0]
    }
    setEditBookingDate(initialDate)

    let initialTime = "09:00"
    let isFlexible = false
    if (booking.start_time) {
      try {
        const d = new Date(booking.start_time)
        const endD = booking.end_time ? new Date(booking.end_time) : null
        if (!isNaN(d.getTime())) {
          initialTime = `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`
          if (d.getHours() === 8 && endD && endD.getHours() === 18) {
            isFlexible = true
          }
        }
      } catch { }
    }
    setEditStartTime(initialTime)
    setEditIsFlexibleSchedule(isFlexible)

    // Populate Jetski Rows dari booking.details
    const allDetails = booking.details || []
    const jDetails = allDetails.filter((d) => !d.item_type || d.item_type === "JETSKI")
    const pDetails = allDetails.filter((d) => d.item_type === "PARASAILING")
    const djDetails = allDetails.filter((d) => d.item_type === "DRONE_JETSKI")
    const dpDetails = allDetails.filter((d) => d.item_type === "DRONE_PARASAILING")
    const legacyDroneDetails = allDetails.filter((d) => d.item_type === "DRONE")

    if (jDetails.length > 0) {
      const rows: EditJetskiRow[] = jDetails.map((d, i) => ({
        id: String(d.booking_detail_id || i + 1),
        jetski_rate_id: d.jetski_rate_id ? String(d.jetski_rate_id) : (jetskiRates[0] ? String(jetskiRates[0].jetski_rate_id) : ""),
        quantity: d.quantity || 1,
        discount_amount: d.discount_amount && d.discount_amount > 0 ? String(d.discount_amount) : "",
        discount_percent: d.discount_percent && d.discount_percent > 0 ? String(d.discount_percent) : "",
      }))
      setEditJetskiRows(rows)
    } else {
      setEditJetskiRows([])
    }

    // Populate Parasailing Rows dari booking.details (atau fallback legacy)
    if (pDetails.length > 0) {
      const rows: EditParasailingRow[] = pDetails.map((d, i) => ({
        id: String(d.booking_detail_id || i + 1),
        parasailing_rate_id: d.parasailing_rate_id ? String(d.parasailing_rate_id) : (parasailingRates[0] ? String(parasailingRates[0].parasailing_rate_id) : ""),
        quantity: d.quantity || 1,
        discount_amount: d.discount_amount && d.discount_amount > 0 ? String(d.discount_amount) : "",
        discount_percent: d.discount_percent && d.discount_percent > 0 ? String(d.discount_percent) : "",
      }))
      setEditParasailingRows(rows)
    } else {
      setEditParasailingRows([])
    }

    // Populate Drone Jetski Rows
    if (djDetails.length > 0) {
      const rows: EditDroneRow[] = djDetails.map((d, i) => ({
        id: String(d.booking_detail_id || i + 1),
        drone_rate_id: d.drone_rate_id ? String(d.drone_rate_id) : (droneRates[0] ? String(droneRates[0].drone_rate_id) : ""),
        quantity: d.quantity || 1,
        discount_amount: d.discount_amount && d.discount_amount > 0 ? String(d.discount_amount) : "",
        discount_percent: d.discount_percent && d.discount_percent > 0 ? String(d.discount_percent) : "",
      }))
      setEditDroneJetskiRows(rows)
    } else if (legacyDroneDetails.length > 0 && jDetails.length > 0) {
      // Fallback legacy drone assigned to jetski
      const rows: EditDroneRow[] = legacyDroneDetails.map((d, i) => ({
        id: String(d.booking_detail_id || i + 1),
        drone_rate_id: d.drone_rate_id ? String(d.drone_rate_id) : (droneRates[0] ? String(droneRates[0].drone_rate_id) : ""),
        quantity: d.quantity || 1,
        discount_amount: d.discount_amount && d.discount_amount > 0 ? String(d.discount_amount) : "",
        discount_percent: d.discount_percent && d.discount_percent > 0 ? String(d.discount_percent) : "",
      }))
      setEditDroneJetskiRows(rows)
    } else {
      setEditDroneJetskiRows([])
    }

    // Populate Drone Parasailing Rows
    if (dpDetails.length > 0) {
      const rows: EditDroneRow[] = dpDetails.map((d, i) => ({
        id: String(d.booking_detail_id || i + 1),
        drone_rate_id: d.drone_rate_id ? String(d.drone_rate_id) : (droneRates[0] ? String(droneRates[0].drone_rate_id) : ""),
        quantity: d.quantity || 1,
        discount_amount: d.discount_amount && d.discount_amount > 0 ? String(d.discount_amount) : "",
        discount_percent: d.discount_percent && d.discount_percent > 0 ? String(d.discount_percent) : "",
      }))
      setEditDroneParasailingRows(rows)
    } else {
      setEditDroneParasailingRows([])
    }

    setEditAdditionalFee(booking.additional_fee ? String(booking.additional_fee) : "")
    setEditAdditionalFeeNote(booking.additional_fee_note || "")
    setEditNotes(booking.notes?.replace("[EDIT_UNLOCKED]", "").trim() || "")

    // Reset Koreksi Pembayaran & Auto-Refund Overpaid
    setEditUpdatePaymentInfo(false)
    setEditIsSplitPayment(false)
    setEditAutoRefundOverpaid(true)
    const defaultMethod = paymentMethods.find((m) => m.is_active)?.payment_method_id ?? ""
    const validPayments = booking.payments?.filter((p) => p.status !== "VOID" && p.status !== "REFUNDED") || []
    if (validPayments.length > 0) {
      const latestPayment = validPayments[validPayments.length - 1]
      setEditSelectedPaymentMethodId(String(latestPayment.payment_method_id || defaultMethod || ""))
      setEditPaymentRefNumber(latestPayment.reference_number || "")
      setEditPaymentNotes(latestPayment.notes?.replace(/^\[Split \d+\/\d+\]\s*/, "") || "")
      if (validPayments.length > 1) {
        setEditIsSplitPayment(true)
        setEditSplitItems(validPayments.map((p, idx) => ({
          id: String(p.payment_id || idx + 1),
          payment_method_id: String(p.payment_method_id || defaultMethod),
          amount: String(p.amount || ""),
          reference_number: p.reference_number || "",
        })))
      } else {
        setEditSplitItems([
          { id: "1", payment_method_id: String(latestPayment.payment_method_id || defaultMethod), amount: String(latestPayment.amount || ""), reference_number: latestPayment.reference_number || "" },
          { id: "2", payment_method_id: String(defaultMethod), amount: "", reference_number: "" },
        ])
      }
    } else {
      setEditSelectedPaymentMethodId(String(defaultMethod || ""))
      setEditPaymentRefNumber("")
      setEditPaymentNotes("")
      setEditSplitItems([
        { id: "1", payment_method_id: String(defaultMethod), amount: "", reference_number: "" },
        { id: "2", payment_method_id: String(defaultMethod), amount: "", reference_number: "" },
      ])
    }

    setEditModalOpen(true)
  }

  function handleOpenEditModal(booking: Booking) {
    if (isBookingOperatedOrActive(booking)) {
      setPendingBookingToEdit(booking)
      setConfirmEditActiveBookingOpen(true)
    } else {
      proceedWithOpenEditModal(booking)
    }
  }

  function addEditSplitItem() {
    if (editSplitItems.length >= 5) return
    const defaultMethod = paymentMethods.find((m) => m.is_active)?.payment_method_id ?? ""
    setEditSplitItems((prev) => [
      ...prev,
      { id: String(Date.now()), payment_method_id: String(defaultMethod), amount: "", reference_number: "" },
    ])
  }

  function removeEditSplitItem(index: number) {
    if (editSplitItems.length <= 2) return
    setEditSplitItems((prev) => prev.filter((_, i) => i !== index))
  }

  function updateEditSplitItem(index: number, field: string, value: string) {
    setEditSplitItems((prev) => {
      const next = [...prev]
      next[index] = { ...next[index], [field]: value }
      return next
    })
  }

  // Handlers untuk Edit Multi-Item
  function addEditJetskiRow() {
    const defaultRateId = jetskiRates[0] ? String(jetskiRates[0].jetski_rate_id) : ""
    setEditJetskiRows((prev) => [
      ...prev,
      { id: String(Date.now()), jetski_rate_id: defaultRateId, quantity: 1, discount_amount: "", discount_percent: "" },
    ])
  }

  function removeEditJetskiRow(id: string) {
    if (bookingForEdit) {
      const minJetski = bookingForEdit.jetski_operations?.length || 0
      if (minJetski > 0) {
        const remainingQty = editJetskiRows
          .filter((r) => r.id !== id)
          .reduce((sum, r) => sum + (Number(r.quantity) || 1), 0)
        if (remainingQty < minJetski) {
          toast.error(
            `Tidak dapat menghapus paket ini karena minimal ${minJetski} unit Jetski sudah beroperasi/check-in.`
          )
          return
        }
      }
    }
    setEditJetskiRows((prev) => prev.filter((r) => r.id !== id))
  }

  function updateEditJetskiRow(id: string, field: keyof EditJetskiRow, value: any) {
    if (field === "quantity" && bookingForEdit) {
      const minJetski = bookingForEdit.jetski_operations?.length || 0
      if (minJetski > 0) {
        const newQty = Math.max(1, parseInt(value) || 1)
        const otherQty = editJetskiRows
          .filter((r) => r.id !== id)
          .reduce((sum, r) => sum + (Number(r.quantity) || 1), 0)
        if (otherQty + newQty < minJetski) {
          toast.error(
            `Total unit Jetski tidak boleh kurang dari ${minJetski} unit yang telah beroperasi/check-in.`
          )
          return
        }
      }
    }
    setEditJetskiRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)))
  }

  function addEditParasailingRow() {
    const defaultRateId = parasailingRates[0] ? String(parasailingRates[0].parasailing_rate_id) : ""
    setEditParasailingRows((prev) => [
      ...prev,
      { id: String(Date.now()), parasailing_rate_id: defaultRateId, quantity: 1, discount_amount: "", discount_percent: "" },
    ])
  }

  function removeEditParasailingRow(id: string) {
    if (bookingForEdit) {
      const minParasailing = bookingForEdit.parasailing_operations?.length || 0
      if (minParasailing > 0) {
        const remainingQty = editParasailingRows
          .filter((r) => r.id !== id)
          .reduce((sum, r) => sum + (Number(r.quantity) || 1), 0)
        if (remainingQty < minParasailing) {
          toast.error(
            `Tidak dapat menghapus paket ini karena minimal ${minParasailing} sesi Parasailing sudah beroperasi/check-in.`
          )
          return
        }
      }
    }
    setEditParasailingRows((prev) => prev.filter((r) => r.id !== id))
  }

  function updateEditParasailingRow(id: string, field: keyof EditParasailingRow, value: any) {
    if (field === "quantity" && bookingForEdit) {
      const minParasailing = bookingForEdit.parasailing_operations?.length || 0
      if (minParasailing > 0) {
        const newQty = Math.max(1, parseInt(value) || 1)
        const otherQty = editParasailingRows
          .filter((r) => r.id !== id)
          .reduce((sum, r) => sum + (Number(r.quantity) || 1), 0)
        if (otherQty + newQty < minParasailing) {
          toast.error(
            `Total sesi Parasailing tidak boleh kurang dari ${minParasailing} sesi yang telah beroperasi/check-in.`
          )
          return
        }
      }
    }
    setEditParasailingRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)))
  }

  // Drone Jetski Handlers
  function addEditDroneJetskiRow() {
    if (editJetskiRows.length === 0) {
      toast.error("Tambahkan minimal satu paket Jetski terlebih dahulu sebelum menambah sesi drone jetski.")
      return
    }
    const defaultRateId = droneJetskiRates[0]
      ? String(droneJetskiRates[0].drone_rate_id)
      : droneRates[0]
      ? String(droneRates[0].drone_rate_id)
      : ""
    setEditDroneJetskiRows((prev) => [
      ...prev,
      { id: String(Date.now()), drone_rate_id: defaultRateId, quantity: 1, discount_amount: "", discount_percent: "" },
    ])
  }

  function removeEditDroneJetskiRow(id: string) {
    setEditDroneJetskiRows((prev) => prev.filter((r) => r.id !== id))
  }

  function updateEditDroneJetskiRow(id: string, field: keyof EditDroneRow, value: any) {
    setEditDroneJetskiRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)))
  }

  // Drone Parasailing Handlers
  function addEditDroneParasailingRow() {
    if (editParasailingRows.length === 0) {
      toast.error("Tambahkan minimal satu paket Parasailing terlebih dahulu sebelum menambah sesi drone parasailing.")
      return
    }
    const defaultRateId = droneParasailingRates[0]
      ? String(droneParasailingRates[0].drone_rate_id)
      : droneRates[0]
      ? String(droneRates[0].drone_rate_id)
      : ""
    setEditDroneParasailingRows((prev) => [
      ...prev,
      { id: String(Date.now()), drone_rate_id: defaultRateId, quantity: 1, discount_amount: "", discount_percent: "" },
    ])
  }

  function removeEditDroneParasailingRow(id: string) {
    setEditDroneParasailingRows((prev) => prev.filter((r) => r.id !== id))
  }

  function updateEditDroneParasailingRow(id: string, field: keyof EditDroneRow, value: any) {
    setEditDroneParasailingRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)))
  }

  // Kalkulasi Live Preview Modal Edit Multi-Item
  const editPreviewCalculation = useMemo(() => {
    let jetskiGross = 0
    let jetskiDisc = 0
    let jetskiNet = 0
    let maxJetskiDuration = 0

    const jItems = editJetskiRows.map((row) => {
      const rate = jetskiRates.find((r) => String(r.jetski_rate_id) === row.jetski_rate_id) ?? jetskiRates[0]
      const price = rate?.price || 0
      const duration = 30 // hardcoded for fallback
      if (duration > maxJetskiDuration) maxJetskiDuration = duration

      const qty = Math.max(1, Number(row.quantity) || 1)
      const gross = price * qty
      const pct = Math.min(100, Math.max(0, Number(row.discount_percent) || 0))
      const amt = Math.max(0, Number(row.discount_amount) || 0)
      const pctVal = (gross * pct) / 100
      const disc = Math.min(gross, pctVal + amt)
      const net = Math.max(0, gross - disc)

      jetskiGross += gross
      jetskiDisc += disc
      jetskiNet += net

      return { row, rate, price, duration, qty, gross, disc, net }
    })

    let parasailingGross = 0
    let parasailingDisc = 0
    let parasailingNet = 0
    let maxParasailingDuration = 0

    const pItems = editParasailingRows.map((row) => {
      const rate = parasailingRates.find((r) => String(r.parasailing_rate_id) === row.parasailing_rate_id) ?? parasailingRates[0]
      const price = rate?.price || 0
      const duration = 15 // hardcoded for fallback
      if (duration > maxParasailingDuration) maxParasailingDuration = duration

      const qty = Math.max(1, Number(row.quantity) || 1)
      const gross = price * qty
      const pct = Math.min(100, Math.max(0, Number(row.discount_percent) || 0))
      const amt = Math.max(0, Number(row.discount_amount) || 0)
      const pctVal = (gross * pct) / 100
      const disc = Math.min(gross, pctVal + amt)
      const net = Math.max(0, gross - disc)

      parasailingGross += gross
      parasailingDisc += disc
      parasailingNet += net

      return { row, rate, price, duration, qty, gross, disc, net }
    })

    let droneJetskiGross = 0
    let droneJetskiDisc = 0
    let droneJetskiNet = 0
    let remainingFreeQuota = editFlyboardQuota

    const djItems = editDroneJetskiRows.map((row) => {
      const rate = droneRates.find((r) => String(r.drone_rate_id) === row.drone_rate_id) ?? droneRates[0]
      const isFO = isDroneFORate(rate?.rate_name)
      const qty = Math.max(1, Number(row.quantity) || 1)
      
      let price = rate?.price || 0
      let isFreeIncluded = false
      let isSpecialPaddleBoard = false

      if (isFO && remainingFreeQuota > 0) {
        if (qty <= remainingFreeQuota) {
          price = 0
          isFreeIncluded = true
          remainingFreeQuota -= qty
        } else {
          const freeUnits = remainingFreeQuota
          const paidUnits = qty - freeUnits
          remainingFreeQuota = 0
          price = (paidUnits * (rate?.price || 0)) / qty
          isFreeIncluded = false
        }
      } else if (editIsOnlyPaddleBoard && isFO) {
        price = 200000
        isSpecialPaddleBoard = true
      }

      const gross = price * qty
      const pct = isFreeIncluded ? 0 : Math.min(100, Math.max(0, Number(row.discount_percent) || 0))
      const amt = isFreeIncluded ? 0 : Math.max(0, Number(row.discount_amount) || 0)
      const pctVal = (gross * pct) / 100
      const disc = Math.min(gross, pctVal + amt)
      const net = Math.max(0, gross - disc)

      droneJetskiGross += gross
      droneJetskiDisc += disc
      droneJetskiNet += net

      return { row, rate, price, qty, gross, disc, net, isFreeIncluded, isSpecialPaddleBoard }
    })

    let droneParasailingGross = 0
    let droneParasailingDisc = 0
    let droneParasailingNet = 0

    const dpItems = editDroneParasailingRows.map((row) => {
      const rate = droneRates.find((r) => String(r.drone_rate_id) === row.drone_rate_id) ?? droneRates[0]
      const price = rate?.price || 0
      const qty = Math.max(1, Number(row.quantity) || 1)
      const gross = price * qty
      const pct = Math.min(100, Math.max(0, Number(row.discount_percent) || 0))
      const amt = Math.max(0, Number(row.discount_amount) || 0)
      const pctVal = (gross * pct) / 100
      const disc = Math.min(gross, pctVal + amt)
      const net = Math.max(0, gross - disc)

      droneParasailingGross += gross
      droneParasailingDisc += disc
      droneParasailingNet += net

      return { row, rate, price, qty, gross, disc, net }
    })

    const addFee = Math.max(0, Number(editAdditionalFee) || 0)
    const sub = jetskiGross + parasailingGross + droneJetskiGross + droneParasailingGross + addFee
    const totDisc = jetskiDisc + parasailingDisc + droneJetskiDisc + droneParasailingDisc
    const gTotal = Math.max(0, sub - totDisc)
    const duration = Math.max(maxJetskiDuration, maxParasailingDuration, 30)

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
    } catch { }

    const alreadyPaid = bookingForEdit
      ? computeBookingPaymentBreakdown(bookingForEdit).paidAmount
      : 0
    const newBalance = Math.max(0, gTotal - alreadyPaid)
    const overpaid = Math.max(0, alreadyPaid - gTotal)

    return {
      jItems,
      pItems,
      djItems,
      dpItems,
      durationMinutes: duration,
      startIso,
      endIso,
      endTimeStr,
      isFlexible: editIsFlexibleSchedule,
      subtotal: sub,
      totalDiscount: totDisc,
      grandTotal: gTotal,
      alreadyPaid,
      newBalance,
      overpaid,
    }
  }, [
    jetskiRates,
    parasailingRates,
    droneRates,
    editJetskiRows,
    editParasailingRows,
    editDroneJetskiRows,
    editDroneParasailingRows,
    editAdditionalFee,
    editStartTime,
    editBookingDate,
    editIsFlexibleSchedule,
    bookingForEdit,
  ])

  // Simpan hasil edit oleh kasir
  async function handleSaveBookingEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!bookingForEdit) return

    const hasJetski = editPreviewCalculation.jItems.length > 0
    const hasParasailing = editPreviewCalculation.pItems.length > 0
    const hasDroneJetski = editPreviewCalculation.djItems.length > 0
    const hasDroneParasailing = editPreviewCalculation.dpItems.length > 0

    if (!hasJetski && !hasParasailing && !hasDroneJetski && !hasDroneParasailing) {
      toast.error("Pilih minimal salah satu paket wisata (Jetski atau Parasailing).")
      return
    }

    if (hasDroneJetski && !hasJetski) {
      toast.error("Paket Dokumentasi Drone Jetski hanya dapat dipesan jika memilih Paket Jetski.")
      return
    }

    if (hasDroneParasailing && !hasParasailing) {
      toast.error("Paket Dokumentasi Drone Parasailing hanya dapat dipesan jika memilih Paket Parasailing.")
      return
    }

    // Validasi range diskon per baris
    for (let i = 0; i < editJetskiRows.length; i++) {
      const pct = Number(editJetskiRows[i].discount_percent) || 0
      const amt = Number(editJetskiRows[i].discount_amount) || 0
      if (pct < 0 || pct > 100) {
        toast.error(`Diskon persen pada Jetski #${i + 1} harus berada di antara 0% sampai 100%.`)
        return
      }
      if (amt < 0) {
        toast.error(`Diskon nominal pada Jetski #${i + 1} tidak boleh bernilai negatif.`)
        return
      }
    }

    for (let i = 0; i < editParasailingRows.length; i++) {
      const pct = Number(editParasailingRows[i].discount_percent) || 0
      const amt = Number(editParasailingRows[i].discount_amount) || 0
      if (pct < 0 || pct > 100) {
        toast.error(`Diskon persen pada Parasailing #${i + 1} harus berada di antara 0% sampai 100%.`)
        return
      }
      if (amt < 0) {
        toast.error(`Diskon nominal pada Parasailing #${i + 1} tidak boleh bernilai negatif.`)
        return
      }
    }

    for (let i = 0; i < editDroneJetskiRows.length; i++) {
      const pct = Number(editDroneJetskiRows[i].discount_percent) || 0
      const amt = Number(editDroneJetskiRows[i].discount_amount) || 0
      if (pct < 0 || pct > 100) {
        toast.error(`Diskon persen pada Drone Jetski #${i + 1} harus berada di antara 0% sampai 100%.`)
        return
      }
      if (amt < 0) {
        toast.error(`Diskon nominal pada Drone Jetski #${i + 1} tidak boleh bernilai negatif.`)
        return
      }
    }

    for (let i = 0; i < editDroneParasailingRows.length; i++) {
      const pct = Number(editDroneParasailingRows[i].discount_percent) || 0
      const amt = Number(editDroneParasailingRows[i].discount_amount) || 0
      if (pct < 0 || pct > 100) {
        toast.error(`Diskon persen pada Drone Parasailing #${i + 1} harus berada di antara 0% sampai 100%.`)
        return
      }
      if (amt < 0) {
        toast.error(`Diskon nominal pada Drone Parasailing #${i + 1} tidak boleh bernilai negatif.`)
        return
      }
    }

    // Validasi operated quota untuk reservasi yang sudah beroperasi
    if (bookingForEdit) {
      const minJetski = bookingForEdit.jetski_operations?.length || 0
      const minParasailing = bookingForEdit.parasailing_operations?.length || 0
      const totalJetskiQty = editPreviewCalculation.jItems.reduce((s, it) => s + it.qty, 0)
      const totalParasailingQty = editPreviewCalculation.pItems.reduce((s, it) => s + it.qty, 0)

      if (minJetski > 0 && totalJetskiQty < minJetski) {
        toast.error(`Kuantitas Jetski (${totalJetskiQty} unit) tidak boleh kurang dari ${minJetski} unit yang telah beroperasi.`)
        return
      }
      if (minParasailing > 0 && totalParasailingQty < minParasailing) {
        toast.error(`Kuantitas Parasailing (${totalParasailingQty} sesi) tidak boleh kurang dari ${minParasailing} sesi yang telah beroperasi.`)
        return
      }
    }

    setIsSavingEdit(true)
    try {
      const details = []
      for (const item of editPreviewCalculation.jItems) {
        if (item.rate) {
          details.push({
            item_type: "JETSKI" as const,
            jetski_rate_id: item.rate.jetski_rate_id,
            quantity: item.qty,
            unit_price: item.price,
            price: item.price,
            discount_percent: Number(item.row.discount_percent) || 0,
            discount_amount: Number(item.row.discount_amount) || 0,
          })
        }
      }

      for (const item of editPreviewCalculation.pItems) {
        if (item.rate) {
          details.push({
            item_type: "PARASAILING" as const,
            parasailing_rate_id: item.rate.parasailing_rate_id,
            quantity: item.qty,
            unit_price: item.price,
            price: item.price,
            discount_percent: Number(item.row.discount_percent) || 0,
            discount_amount: Number(item.row.discount_amount) || 0,
          })
        }
      }

      for (const item of editPreviewCalculation.djItems) {
        if (item.rate) {
          details.push({
            item_type: "DRONE_JETSKI" as const,
            drone_rate_id: item.rate.drone_rate_id,
            quantity: item.qty,
            unit_price: item.price,
            price: item.price,
            discount_percent: Number(item.row.discount_percent) || 0,
            discount_amount: Number(item.row.discount_amount) || 0,
          })
        }
      }

      for (const item of editPreviewCalculation.dpItems) {
        if (item.rate) {
          details.push({
            item_type: "DRONE_PARASAILING" as const,
            drone_rate_id: item.rate.drone_rate_id,
            quantity: item.qty,
            unit_price: item.price,
            price: item.price,
            discount_percent: Number(item.row.discount_percent) || 0,
            discount_amount: Number(item.row.discount_amount) || 0,
          })
        }
      }

      const primaryParasailing = editPreviewCalculation.pItems[0]?.rate
      const primaryDroneJetski = editPreviewCalculation.djItems[0]?.rate
      const primaryDroneParasailing = editPreviewCalculation.dpItems[0]?.rate
      const parasailingTotalQty = editPreviewCalculation.pItems.reduce((s, it) => s + it.qty, 0)
      const droneJetskiTotalQty = editPreviewCalculation.djItems.reduce((s, it) => s + it.qty, 0)
      const droneParasailingTotalQty = editPreviewCalculation.dpItems.reduce((s, it) => s + it.qty, 0)

      let updatePaymentPayload: any = {}
      if (editUpdatePaymentInfo) {
        if (editIsSplitPayment) {
          const validSplits = editSplitItems.filter((it) => it.payment_method_id && Number(it.amount) > 0)
          if (validSplits.length === 0) {
            toast.error("Masukkan minimal satu rincian split payment dengan nominal yang valid.")
            setIsSavingEdit(false)
            return
          }
          updatePaymentPayload = {
            update_payment_info: true,
            split_payments: validSplits.map((sp) => ({
              payment_method_id: Number(sp.payment_method_id),
              amount: Number(sp.amount),
              reference_number: sp.reference_number || undefined,
            })),
          }
        } else {
          if (!editSelectedPaymentMethodId) {
            toast.error("Pilih metode pembayaran.")
            setIsSavingEdit(false)
            return
          }
          const pAmount =
            editPaymentType === "CUSTOM"
              ? Number(editPaymentAmount)
              : editPaymentType === "DP"
              ? editPreviewCalculation.grandTotal * 0.5
              : editPreviewCalculation.grandTotal

          if (pAmount <= 0) {
            toast.error("Nominal pembayaran yang dikoreksi harus lebih dari 0.")
            setIsSavingEdit(false)
            return
          }
          updatePaymentPayload = {
            update_payment_info: true,
            payment_method_id: Number(editSelectedPaymentMethodId),
            payment_type: editPaymentType,
            payment_amount: pAmount,
            payment_reference: editPaymentRefNumber.trim() || undefined,
            payment_notes: editPaymentNotes.trim() || undefined,
          }
        }
      } else if (editPreviewCalculation.overpaid > 0 && editAutoRefundOverpaid) {
        updatePaymentPayload = {
          auto_refund_overpaid: true,
        }
      }

      await updateBooking(bookingForEdit.booking_id, {
        booking_date: editBookingDate || bookingForEdit.booking_date,
        start_time: editPreviewCalculation.startIso,
        end_time: editPreviewCalculation.endIso,
        additional_fee: Math.max(0, Number(editAdditionalFee) || 0) > 0 ? Number(editAdditionalFee) : undefined,
        additional_fee_note: editAdditionalFeeNote.trim() || undefined,
        discount_amount: editPreviewCalculation.totalDiscount > 0 ? editPreviewCalculation.totalDiscount : undefined,
        notes: editNotes.trim() || undefined,
        details,
        ...updatePaymentPayload,
      })

      toast.success(
        `Perubahan paket booking ${bookingForEdit.booking_number.slice(-7)} berhasil disimpan!`
      )
      setEditModalOpen(false)
      setBookingForEdit(null)
      loadData()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal menyimpan perubahan paket."
      toast.error(msg)
    } finally {
      setIsSavingEdit(false)
    }
  }

  // Submit Pembayaran dari Modal Pop-Up
  const totalSplitAmount = useMemo(() => {
    return splitItems.reduce((sum, item) => sum + (Number(item.amount) || 0), 0)
  }, [splitItems])

  // Perhitungan MDR / Admin Fee untuk Modal Pembayaran
  const paymentFeeCalculation = useMemo(() => {
    if (!activeModalBreakdown) {
      return {
        singleFeePct: 0,
        singleBase: 0,
        singleFeeAmt: 0,
        singleTotal: 0,
        splitFeeTotal: 0,
        splitTotalWithFee: 0,
      }
    }

    const singlePm = paymentMethods.find((m) => String(m.payment_method_id) === selectedMethodId)
    const singleFeePct = Number(singlePm?.fee_percentage || 0)
    const singleBase = activeModalBreakdown.balanceAmount
    const singleFeeAmt = singleFeePct > 0 ? (singleBase * singleFeePct) / 100 : 0
    const singleTotal = singleBase + singleFeeAmt

    const splitFeeTotal = splitItems.reduce((acc, it) => {
      const pm = paymentMethods.find((m) => String(m.payment_method_id) === it.payment_method_id)
      const feePct = Number(pm?.fee_percentage || 0)
      const amt = Number(it.amount) || 0
      return acc + (feePct > 0 ? (amt * feePct) / 100 : 0)
    }, 0)
    const splitTotalWithFee = totalSplitAmount + splitFeeTotal

    return {
      singleFeePct,
      singleBase,
      singleFeeAmt,
      singleTotal,
      splitFeeTotal,
      splitTotalWithFee,
    }
  }, [activeModalBreakdown, paymentMethods, selectedMethodId, splitItems, totalSplitAmount])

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

    function buildReceiptData(
      booking: Booking,
      paymentAmount: number,
      methodName: string,
      pType: string = "FULL",
      receiptNum?: string,
      customAdditionalFee?: number,
      customAdditionalFeeNote?: string
    ): ReceiptData {
      const breakdown = computeBookingPaymentBreakdown(booking)
      const items: ReceiptItem[] = []

      if (booking.details && booking.details.length > 0) {
        for (const d of booking.details) {
          let category: "JETSKI" | "PARASAILING" | "DRONE_JETSKI" | "DRONE_PARASAILING" | "DRONE" = "JETSKI"
          let categoryLabel = "Jetski"
          let baseName = "Paket Jetski"

          if (d.item_type === "JETSKI" || (!d.item_type && d.jetski_rate_id)) {
            category = "JETSKI"
            categoryLabel = "Jetski"
            baseName = d.rate_name_snapshot || d.jetski_rate?.rate_name || "Paket Jetski"
          } else if (d.item_type === "PARASAILING" || (!d.item_type && d.parasailing_rate_id)) {
            category = "PARASAILING"
            categoryLabel = "Parasailing"
            baseName = d.rate_name_snapshot || d.parasailing_rate?.rate_name || "Paket Parasailing"
          } else if (d.item_type === "DRONE_JETSKI") {
            category = "DRONE_JETSKI"
            categoryLabel = "Drone Jetski"
            baseName = d.rate_name_snapshot || d.drone_rate?.rate_name || "Dokumentasi Drone Jetski"
          } else if (d.item_type === "DRONE_PARASAILING") {
            category = "DRONE_PARASAILING"
            categoryLabel = "Drone Parasailing"
            baseName = d.rate_name_snapshot || d.drone_rate?.rate_name || "Dokumentasi Drone Parasailing"
          } else if (d.item_type === "DRONE" || (!d.item_type && d.drone_rate_id)) {
            category = "DRONE"
            categoryLabel = "Drone"
            baseName = d.rate_name_snapshot || d.drone_rate?.rate_name || "Dokumentasi Drone"
          }

          items.push({
            name: `[${categoryLabel.toUpperCase()}] ${baseName}`,
            category,
            categoryLabel,
            qty: d.quantity || 1,
            price: d.unit_price || d.unit_price_snapshot || 0,
            total: (d.quantity || 1) * (d.unit_price || d.unit_price_snapshot || 0),
          })
        }
      } else {
        items.push({
          name: "Layanan Jetski",
          qty: 1,
          price: booking.grand_total,
          total: booking.grand_total,
        })
      }

      const effectiveAdditionalFee = customAdditionalFee !== undefined ? customAdditionalFee : (booking.additional_fee || 0)
      const effectiveAdditionalFeeNote = customAdditionalFeeNote !== undefined ? customAdditionalFeeNote : (booking.additional_fee_note || undefined)
      const totalPaidSoFar = breakdown.paidAmount + paymentAmount
      const remainingBalance = Math.max(0, (booking.grand_total + effectiveAdditionalFee) - totalPaidSoFar)

      return {
        receiptNumber: receiptNum || `REC-${Date.now().toString().slice(-6)}`,
        bookingNumber: booking.booking_number,
        customerName: booking.customer?.customer_name || "Tamu Walk-in",
        phoneNumber: booking.customer?.phone_number || undefined,
        transactionDate: new Date(),
        items,
        subtotal: booking.subtotal || booking.grand_total,
        discountAmount: booking.discount_amount || 0,
        additionalFee: effectiveAdditionalFee,
        additionalFeeNote: effectiveAdditionalFeeNote,
        grandTotal: booking.grand_total + effectiveAdditionalFee,
        paidAmountThisTime: paymentAmount,
        paymentMethodName: methodName,
        paymentType: pType,
        totalPaidSoFar,
        remainingBalance,
        notes: booking.notes?.replace("[EDIT_UNLOCKED]", "").trim() || undefined,
      }
    }

    // PROSES SPLIT PEMBAYARAN
    if (isSplitPayment) {
      if (splitItems.length < 2) {
        toast.error("Split pembayaran membutuhkan minimal 2 split metode.")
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
        let lastCreatedPayment: Payment | null = null
        for (let i = 0; i < splitItems.length; i++) {
          const item = splitItems[i]
          const amt = Number(item.amount)
          const res = await createPayment({
            booking_id: selectedBookingForPay.booking_id,
            payment_method_id: Number(item.payment_method_id),
            payment_type: "CUSTOM",
            amount: amt,
            reference_number: item.reference_number.trim() || undefined,
            notes: payNotes ? `[Split ${i + 1}/${splitItems.length}] ${payNotes}` : `[Split ${i + 1}/${splitItems.length}]`,
          })
          if (res) lastCreatedPayment = res
        }

        const splitFeeTotal = splitItems.reduce((acc, it) => {
          const pm = paymentMethods.find((m) => String(m.payment_method_id) === it.payment_method_id)
          const feePct = Number(pm?.fee_percentage || 0)
          const baseAmt = Number(it.amount) || 0
          return acc + (feePct > 0 ? (baseAmt * feePct) / 100 : 0)
        }, 0)
        const totalSplitWithFee = totalSplitAmount + splitFeeTotal

        toast.success(`Berhasil memproses Split Pembayaran (${splitItems.length} metode) senilai ${formatRupiah(totalSplitWithFee)} (Lunas)!`)

        // Siapkan struk pembayaran
        const methodNames = splitItems
          .map((sp) => paymentMethods.find((pm) => String(pm.payment_method_id) === sp.payment_method_id)?.payment_method_name || "Split")
          .join(" + ")
        const rData = buildReceiptData(
          selectedBookingForPay,
          totalSplitWithFee,
          `Split (${methodNames})`,
          "FULL",
          lastCreatedPayment?.payment_number || undefined,
          splitFeeTotal > 0 ? splitFeeTotal : undefined,
          splitFeeTotal > 0 ? "Biaya MDR / Admin Split" : undefined
        )
        setReceiptModalData(rData)
        setReceiptModalOpen(true)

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

    // PROSES PEMBAYARAN TUNGGAL
    if (!selectedMethodId) {
      toast.error("Pilih metode pembayaran.")
      return
    }

    setIsSubmitting(true)
    try {
      const selectedPm = paymentMethods.find((pm) => String(pm.payment_method_id) === selectedMethodId)
      const pmFeePct = Number(selectedPm?.fee_percentage || 0)
      const pmFeeAmount = pmFeePct > 0 ? (currentBalance * pmFeePct) / 100 : 0
      const totalAmountWithFee = currentBalance + pmFeeAmount

      const res = await createPayment({
        booking_id: selectedBookingForPay.booking_id,
        payment_method_id: Number(selectedMethodId),
        payment_type: "FULL",
        reference_number: refNumber || undefined,
        notes: payNotes || undefined,
      })

      const successMsg = pmFeeAmount > 0
        ? `Pembayaran Pelunasan ${formatRupiah(totalAmountWithFee)} (termasuk Biaya MDR ${pmFeePct}%: ${formatRupiah(pmFeeAmount)}) berhasil dicatat!`
        : `Pembayaran Pelunasan ${formatRupiah(currentBalance)} berhasil dicatat!`
      toast.success(successMsg)

      // Siapkan struk pembayaran
      const rData = buildReceiptData(
        selectedBookingForPay,
        totalAmountWithFee,
        selectedPm?.payment_method_name || "Tunai",
        "FULL",
        res?.payment_number || undefined,
        pmFeeAmount > 0 ? pmFeeAmount : undefined,
        pmFeeAmount > 0 ? `Biaya MDR / Admin (${pmFeePct}%)` : undefined
      )
      setReceiptModalData(rData)
      setReceiptModalOpen(true)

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

  // Helper untuk menyusun data struk transaksi dari model Booking
  function buildBookingReceiptData(
    booking: Booking,
    paymentAmount?: number,
    methodName?: string,
    pType: string = "FULL",
    receiptNum?: string
  ): ReceiptData {
    const breakdown = computeBookingPaymentBreakdown(booking)
    const items: ReceiptItem[] = []

    if (booking.details && booking.details.length > 0) {
      for (const d of booking.details) {
        let category: "JETSKI" | "PARASAILING" | "DRONE_JETSKI" | "DRONE_PARASAILING" | "DRONE" = "JETSKI"
        let categoryLabel = "Jetski"
        let baseName = "Paket Jetski"

        if (d.item_type === "JETSKI" || (!d.item_type && d.jetski_rate_id)) {
          category = "JETSKI"
          categoryLabel = "Jetski"
          baseName = d.rate_name_snapshot || d.jetski_rate?.rate_name || "Paket Jetski"
        } else if (d.item_type === "PARASAILING" || (!d.item_type && d.parasailing_rate_id)) {
          category = "PARASAILING"
          categoryLabel = "Parasailing"
          baseName = d.rate_name_snapshot || d.parasailing_rate?.rate_name || "Paket Parasailing"
        } else if (d.item_type === "DRONE_JETSKI") {
          category = "DRONE_JETSKI"
          categoryLabel = "Drone Jetski"
          baseName = d.rate_name_snapshot || d.drone_rate?.rate_name || "Dokumentasi Drone Jetski"
        } else if (d.item_type === "DRONE_PARASAILING") {
          category = "DRONE_PARASAILING"
          categoryLabel = "Drone Parasailing"
          baseName = d.rate_name_snapshot || d.drone_rate?.rate_name || "Dokumentasi Drone Parasailing"
        } else if (d.item_type === "DRONE" || (!d.item_type && d.drone_rate_id)) {
          category = "DRONE"
          categoryLabel = "Drone"
          baseName = d.rate_name_snapshot || d.drone_rate?.rate_name || "Dokumentasi Drone"
        }

        items.push({
          name: `[${categoryLabel.toUpperCase()}] ${baseName}`,
          category,
          categoryLabel,
          qty: d.quantity || 1,
          price: d.unit_price || d.unit_price_snapshot || 0,
          total: (d.quantity || 1) * (d.unit_price || d.unit_price_snapshot || 0),
        })
      }
    } else {
      items.push({
        name: "Layanan Jetski",
        qty: 1,
        price: booking.grand_total,
        total: booking.grand_total,
      })
    }

    const validPayments = (booking.payments || [])
      .filter((p) => p.status !== "VOID" && p.status !== "REFUNDED")
      .sort((a, b) => new Date(a.payment_date).getTime() - new Date(b.payment_date).getTime() || a.payment_id - b.payment_id)

    // Susun Riwayat Pembayaran Termin (DP & Pelunasan)
    const paymentHistory: ReceiptPaymentHistoryItem[] = []

    if (validPayments.length > 0) {
      // 1. Hitung total yang sudah dibayar dari seluruh payments
      const totalPaidAll = validPayments.reduce((s, p) => s + p.amount, 0)
      const isLunasOverall = totalPaidAll >= booking.grand_total

      // 2. Cari index pertama di mana sesi Pelunasan Akhir dimulai
      //    Jika booking lunas, sesi pelunasan adalah batch terakhir (pembayaran tunggal terakhir atau sekelompok split terakhir)
      let pelunasanStartIndex = -1
      if (isLunasOverall) {
        if (validPayments.length === 1) {
          pelunasanStartIndex = 0
        } else {
          // Cari apakah payment-payment terakhir adalah split batch yang sama
          const lastPayment = validPayments[validPayments.length - 1]
          const lastIsSplit = lastPayment.notes && lastPayment.notes.includes("[Split")

          if (lastIsSplit) {
            // Cari index awal dari rentetan [Split ...] di akhir pembayaran
            let idx = validPayments.length - 1
            while (idx >= 0 && validPayments[idx]?.notes?.includes("[Split")) {
              idx--
            }
            pelunasanStartIndex = idx + 1
          } else {
            // Pembayaran terakhir non-split adalah sesi pelunasan
            pelunasanStartIndex = validPayments.length - 1
          }
        }
      }

      let dpCount = 0
      validPayments.forEach((p, idx) => {
        let pCategory: "DP" | "PELUNASAN" = "DP"
        let pLabel = "Pembayaran"

        const pNotes = p.notes || ""
        const isExplicitPelunasanNote = pNotes.includes("Pelunasan") || pNotes.includes("Lunas")
        const isExplicitDpNote = pNotes.includes("DP") || pNotes.includes("Uang Muka")
        const isSplitNote = pNotes.includes("[Split")
        const pType = (p as any).payment_type

        if (isExplicitPelunasanNote) {
          pCategory = "PELUNASAN"
        } else if (isExplicitDpNote) {
          pCategory = "DP"
        } else if (pType === "DP") {
          pCategory = "DP"
        } else if (pType === "FULL" || pType === "PELUNASAN") {
          pCategory = "PELUNASAN"
        } else if (pelunasanStartIndex >= 0 && idx >= pelunasanStartIndex) {
          pCategory = "PELUNASAN"
        } else {
          pCategory = "DP"
        }

        // Tentukan Label Tampilan
        if (isSplitNote) {
          const splitMatch = p.notes?.match(/\[(?:Direct )?Split \d+\/\d+\]/i)?.[0] || "Split"
          pLabel = splitMatch
        } else if (pCategory === "DP") {
          dpCount++
          pLabel = dpCount === 1 ? "Uang Muka (DP)" : `Pembayaran Termin #${dpCount}`
        } else {
          pLabel = "Pelunasan"
        }

        const methodName =
          p.payment_method?.payment_method_name ||
          paymentMethods.find((pm) => pm.payment_method_id === p.payment_method_id)?.payment_method_name ||
          "Tunai"

        paymentHistory.push({
          paymentNumber: p.payment_number,
          paymentType: pLabel,
          category: pCategory,
          paymentMethodName: methodName,
          paymentDate: p.payment_date,
          amount: p.amount,
          referenceNumber: p.reference_number || undefined,
        })
      })
    } else if (paymentAmount && paymentAmount > 0) {
      paymentHistory.push({
        paymentNumber: receiptNum,
        paymentType: pType === "DP" ? "Uang Muka (DP)" : "Bayar Lunas",
        category: pType === "DP" ? "DP" : "PELUNASAN",
        paymentMethodName: methodName || "Tunai / Transfer",
        paymentDate: new Date(),
        amount: paymentAmount,
      })
    }

    const lastPayment = validPayments[validPayments.length - 1]
    const effectivePaidThisTime = paymentAmount ?? (lastPayment?.amount || breakdown.paidAmount)
    const effectiveMethodName = methodName ?? (lastPayment?.payment_method?.payment_method_name || "Tunai / Transfer")
    const effectiveReceiptNum = receiptNum || lastPayment?.payment_number || `REC-${booking.booking_number.slice(-6)}`

    const totalPaidSoFar = breakdown.paidAmount
    const remainingBalance = breakdown.balanceAmount
    const totalPaymentsFee = validPayments.reduce((acc, p) => acc + (p.fee_amount || 0), 0)
    const effectiveAdditionalFee = (booking.additional_fee || 0) + totalPaymentsFee
    const effectiveFeeNote = totalPaymentsFee > 0
      ? (booking.additional_fee_note ? `${booking.additional_fee_note} + Biaya MDR` : "Biaya MDR / Admin")
      : (booking.additional_fee_note || undefined)

    return {
      receiptNumber: effectiveReceiptNum,
      bookingNumber: booking.booking_number,
      customerName: booking.customer?.customer_name || "Tamu Walk-in",
      phoneNumber: booking.customer?.phone_number || undefined,
      transactionDate: lastPayment?.payment_date || new Date(),
      items,
      subtotal: booking.subtotal || booking.grand_total,
      discountAmount: booking.discount_amount || 0,
      additionalFee: effectiveAdditionalFee,
      additionalFeeNote: effectiveFeeNote,
      grandTotal: booking.grand_total + totalPaymentsFee,
      paymentHistory,
      paidAmountThisTime: effectivePaidThisTime,
      paymentMethodName: effectiveMethodName,
      paymentType: pType,
      totalPaidSoFar,
      remainingBalance,
      notes: booking.notes?.replace("[EDIT_UNLOCKED]", "").trim() || undefined,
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

        </div>
      ),
    },
    {
      key: "status_payment",
      header: "Status Pembayaran",
      align: "center",
      cell: (item) => {
        if (item.status_payment === "CANCELLED" || item.rawBooking?.status === "CANCELLED") {
          return <Badge variant="neutral">DIBATALKAN</Badge>
        }
        if (item.status_payment === "LEBIH_BAYAR") {
          return <Badge variant="info">LEBIH BAYAR</Badge>
        }
        if (item.status_payment === "LUNAS") {
          return <Badge variant="success">LUNAS</Badge>
        }
        if (item.status_payment === "DP") {
          return <Badge variant="info">DP TERBAYAR</Badge>
        }
        return <Badge variant="danger">BELUM BAYAR</Badge>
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
          {item.status_payment === "LEBIH_BAYAR" && item.base_paid_amount && item.base_paid_amount > item.grand_total ? (
            <p className="font-mono text-[10px] text-sky-600 dark:text-sky-400 font-bold">
              Lebih: {formatRupiah(item.base_paid_amount - item.grand_total)}
            </p>
          ) : item.balance_amount > 0 ? (
            <p className="font-mono text-[10px] text-amber-600 dark:text-amber-400 font-semibold">
              Sisa: {formatRupiah(item.balance_amount)}
            </p>
          ) : item.total_mdr_fee && item.total_mdr_fee > 0 ? (
            <p className="font-mono text-[10px] text-orange-600 dark:text-orange-400 font-medium">
              Termasuk Admin: {formatRupiah(item.total_mdr_fee)}
            </p>
          ) : null}
        </div>
      ),
    },
    {
      key: "detail",
      header: "Detail",
      align: "center",
      cell: (item) => (
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setSelectedBookingForDetail(item.rawBooking)
            setDetailModalOpen(true)
          }}
          className="border-border text-foreground hover:bg-muted font-semibold gap-1 text-xs h-8"
          title="Lihat detail lengkap reservasi"
        >
          <Eye className="size-3.5 text-muted-foreground" />
          <span>Detail</span>
        </Button>
      ),
    },
    {
      key: "print_receipt",
      header: "Cetak Struk",
      align: "center",
      cell: (item) => {
        const hasPaid = item.paid_amount > 0
        if (!hasPaid) {
          return <span className="text-muted-foreground text-xs font-mono">-</span>
        }
        return (
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const rData = buildBookingReceiptData(item.rawBooking)
              setReceiptModalData(rData)
              setReceiptModalOpen(true)
            }}
            className="border-orange-500/40 text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-950/40 font-semibold gap-1 text-xs h-8"
            title="Cetak struk transaksi thermal bluetooth"
          >
            <Receipt className="size-3.5 text-orange-500" />
            <span>Cetak</span>
          </Button>
        )
      },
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

            {/* 1.8.2 Tombol Ubah / Request Edit */}
            {item.rawBooking.status !== "CANCELLED" ? (
              isAdminOrFinance || item.isUnlocked || (item.rawBooking.status !== "CHECKED_IN" && item.rawBooking.status !== "COMPLETED" && item.rawBooking.status !== "UNSETTLED" && !item.rawBooking.checked_in_at && item.status_payment === "BELUM_BAYAR") ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleOpenEditModal(item.rawBooking)}
                  className="border-orange-500/50 text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-950/40 font-semibold gap-1 text-xs h-8"
                >
                  <NotePencil className="size-3.5" />
                  <span>Ubah</span>
                </Button>
              ) : isPaid || item.rawBooking.status === "CHECKED_IN" || item.rawBooking.status === "COMPLETED" || item.rawBooking.status === "UNSETTLED" || item.rawBooking.checked_in_at ? (
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handleOpenChangeRequest(item.rawBooking)}
                  className="border-amber-500/50 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40 font-semibold gap-1 text-xs h-8"
                >
                  <NotePencil className="size-3.5" />
                  <span>Request Edit</span>
                </Button>
              ) : null
            ) : null}

            {/* 1.8.3 Tombol Hapus Booking Langsung (Khusus Admin / AUTH_VOID) */}
            <PermissionGate permission="AUTH_VOID">
              {(item.rawBooking.status as string) !== "IN_USE" ? (
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={() => {
                    setSelectedBookingForDelete(item.rawBooking)
                    setDeleteConfirmOpen(true)
                  }}
                  className="gap-1 font-semibold text-xs h-8 bg-rose-600 hover:bg-rose-700 text-white cursor-pointer px-2"
                  title="Hapus Booking & Seluruh Payment Terkait"
                >
                  <Trash className="size-3.5" />
                  <span className="hidden xl:inline">Hapus</span>
                </Button>
              ) : null}
            </PermissionGate>
          </div>
        )
      },
    },
  ]

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <PageHeader
        className={sectionHeroClass}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={loadData}
              disabled={isLoading}
              className="gap-1.5"
            >
              <ArrowClockwise
                className={cn("size-4", isLoading && "animate-spin")}
              />
              Segarkan Data
            </Button>
          </>
        }
      >
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">
          KASIR OPERASIONAL POS
        </p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">
          Kasir & Pembayaran
        </h1>
        <p className="text-muted-foreground">
          Kelola dan catat transaksi pelunasan, sisa pembayaran DP, dan monitoring
          tagihan reservasi.
        </p>
      </PageHeader>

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

      {/* Unified Multi-View DataTable (Tabel + Grid Kartu) */}
      <DataTable
        title="Daftar Transaksi Pembayaran Kasir"
        icon={null}
        description={null}
        columns={columns}
        data={tableDataFiltered}
        isLoading={isLoading}
        showDateFilter
        dateKey="booking_date"
        searchPlaceholder="Cari no payment, kode booking, atau nama tamu..."
        searchableKey={(item) =>
          `${item.booking_number} ${item.payment_number || ""} ${item.customer_name} ${item.phone_number || ""}`
        }
        filters={[
          {
            key: "status",
            label: "Status Tagihan",
            value: statusFilter,
            onChange: (val) => setStatusFilter(val as "ALL" | "UNPAID_DP" | "LUNAS"),
            options: [
              { label: "Semua Status", value: "ALL", badgeCount: tableData.length },
              {
                label: "Belum Lunas / DP",
                value: "UNPAID_DP",
                badgeCount: stats.unsettledCount + tableData.filter((t) => t.status_payment === "BELUM_BAYAR").length,
              },
              { label: "Lunas", value: "LUNAS", badgeCount: stats.paidBookingsCount },
            ],
          },
        ]}
        onResetFilters={statusFilter !== "ALL" ? () => setStatusFilter("ALL") : undefined}
        allowViewSwitch={true}
        defaultViewMode="grid"
        className="border-orange-500/40"
        renderCard={(item) => {
          const isCancelled = item.rawBooking?.status === "CANCELLED" || item.status_payment === "CANCELLED"
          const isOverpaid = !isCancelled && (item.status_payment === "LEBIH_BAYAR" || item.paid_amount > item.grand_total)
          const isLunas = !isCancelled && item.status_payment === "LUNAS" && !isOverpaid
          const isDp = !isCancelled && item.status_payment === "DP" && !isOverpaid
          const hasPaid = item.paid_amount > 0

          return (
            <div
              key={item.booking_id}
              className="flex flex-col justify-between space-y-3.5 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xs hover:shadow-md transition-all"
            >
              <div className="space-y-3">
                {/* Top Bar: Booking ID & Badge Status */}
                <div className="flex items-start justify-between gap-2 border-b border-border/60 pb-2.5">
                  <div>
                    <div className="flex items-center gap-1.5 font-mono font-bold text-orange-600 dark:text-orange-400 text-sm">
                      <Receipt className="size-4" weight="duotone" />
                      <span>{item.booking_number.slice(-7)}</span>
                    </div>
                    <p className="text-[11px] text-muted-foreground font-mono mt-0.5">
                      {item.payment_number || item.booking_number}
                    </p>
                  </div>
                  <Badge variant={isCancelled ? "neutral" : isOverpaid ? "info" : isLunas ? "success" : isDp ? "info" : "danger"}>
                    {isCancelled ? "DIBATALKAN" : isOverpaid ? "LEBIH BAYAR" : isLunas ? "LUNAS" : isDp ? "DP TERBAYAR" : "BELUM BAYAR"}
                  </Badge>
                </div>

                {/* Customer & Schedule */}
                <div className="space-y-2 text-xs">
                  {/* Customer Name & Phone (Stacked) */}
                  <div>
                    <p className="font-bold text-foreground text-sm truncate">
                      {item.customer_name}
                    </p>
                    {item.phone_number ? (
                      <p className="font-mono text-[11px] text-muted-foreground mt-0.5">
                        {item.phone_number}
                      </p>
                    ) : null}
                  </div>

                  {/* Booking Date & Schedule Time (Stacked) */}
                  <div className="space-y-0.5 text-muted-foreground text-[11px]">
                    <div className="flex items-center gap-1.5">
                      <CalendarCheck className="size-3.5 text-primary shrink-0" />
                      <span>{item.booking_date ? formatWibDate(item.booking_date) : "-"}</span>
                    </div>
                    <div className="flex items-center gap-1.5 font-mono text-muted-foreground/80 pl-5">
                      <Clock className="size-3 shrink-0" />
                      <span>
                        {item.start_time
                          ? `${new Date(item.start_time).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })} WIB`
                          : "Fleksibel"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Item Packages Badges */}
                <div className="flex flex-wrap gap-1 pt-1">
                  {item.rawBooking.details && item.rawBooking.details.length > 0 ? (
                    item.rawBooking.details.map((d, i) => {
                      const name =
                        d.rate_name_snapshot ||
                        d.jetski_rate?.rate_name ||
                        d.parasailing_rate?.rate_name ||
                        d.drone_rate?.rate_name ||
                        "Paket Wisata"
                      const isJetski = d.item_type === "JETSKI"
                      const isParasailing = d.item_type === "PARASAILING"
                      const serviceVariant = isJetski ? "jetski" : isParasailing ? "parasailing" : "drone"
                      return (
                        <Badge key={i} variant={serviceVariant}>
                          {name} x{d.quantity || 1}
                        </Badge>
                      )
                    })
                  ) : (
                    <Badge variant="outline">Layanan Standar</Badge>
                  )}
                </div>

                {/* Financial Box */}
                <div className="rounded-lg bg-muted/40 p-2.5 space-y-1 text-xs border border-border/60">
                  <div className="flex justify-between text-muted-foreground">
                    <span>Total Tagihan:</span>
                    <span className="font-mono font-semibold text-foreground">
                      {formatRupiah(item.grand_total)}
                    </span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span>Telah Dibayar:</span>
                    <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                      {formatRupiah(item.paid_amount)}
                    </span>
                  </div>
                  {item.paid_amount > item.grand_total ? (
                    <div className="flex justify-between text-sky-600 dark:text-sky-400 font-bold border-t border-dashed border-sky-500/30 pt-1">
                      <span>Kelebihan Bayar:</span>
                      <span className="font-mono">
                        {formatRupiah(item.paid_amount - item.grand_total)}
                      </span>
                    </div>
                  ) : null}
                  <div className="flex justify-between border-t border-border/60 pt-1 font-bold">
                    <span>Sisa Tagihan:</span>
                    <span
                      className={cn(
                        "font-mono",
                        item.balance_amount > 0
                          ? "text-rose-600 dark:text-rose-400 font-bold"
                          : "text-emerald-600 dark:text-emerald-400"
                      )}
                    >
                      {formatRupiah(item.balance_amount)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="space-y-1.5 pt-2 border-t border-border/60">
                {item.balance_amount > 0 ? (
                  <PermissionGate permission="PAYMENT_MANAGE">
                    <Button
                      size="sm"
                      variant="default"
                      onClick={() => handleOpenPayModal(item.rawBooking)}
                      className="w-full font-semibold gap-1.5 text-xs shadow-xs"
                    >
                      <CurrencyCircleDollar className="size-4" />
                      <span>Bayar Pelunasan ({formatRupiah(item.balance_amount)})</span>
                    </Button>
                  </PermissionGate>
                ) : null}

                {(() => {
                  const canEdit = item.rawBooking.status !== "CANCELLED"
                  const isDirectEdit =
                    isAdminOrFinance ||
                    item.isUnlocked ||
                    (item.rawBooking.status !== "CHECKED_IN" &&
                      item.rawBooking.status !== "COMPLETED" &&
                      item.rawBooking.status !== "UNSETTLED" &&
                      !item.rawBooking.checked_in_at &&
                      item.status_payment === "BELUM_BAYAR")

                  if (hasPaid && canEdit) {
                    return (
                      <div className="grid grid-cols-2 gap-1.5">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            const rData = buildBookingReceiptData(item.rawBooking)
                            setReceiptModalData(rData)
                            setReceiptModalOpen(true)
                          }}
                          className="w-full font-semibold gap-1 text-xs shadow-xs border border-border/50"
                          title="Cetak Struk Transaksi"
                        >
                          <Receipt className="size-3.5" />
                          <span>Struk</span>
                        </Button>

                        {isDirectEdit ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleOpenEditModal(item.rawBooking)}
                            className="w-full font-semibold gap-1 text-xs shadow-xs"
                          >
                            <NotePencil className="size-3.5" />
                            <span>Ubah</span>
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() => handleOpenChangeRequest(item.rawBooking)}
                            className="w-full font-semibold gap-1 text-xs shadow-xs border border-border/50"
                          >
                            <NotePencil className="size-3.5" />
                            <span>Req Edit</span>
                          </Button>
                        )}
                      </div>
                    )
                  }

                  if (hasPaid) {
                    return (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => {
                          const rData = buildBookingReceiptData(item.rawBooking)
                          setReceiptModalData(rData)
                          setReceiptModalOpen(true)
                        }}
                        className="w-full font-semibold gap-1 text-xs shadow-xs border border-border/50"
                        title="Cetak Struk Transaksi"
                      >
                        <Receipt className="size-3.5" />
                        <span>Cetak Struk</span>
                      </Button>
                    )
                  }

                  if (canEdit) {
                    return isDirectEdit ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleOpenEditModal(item.rawBooking)}
                        className="w-full font-semibold gap-1 text-xs shadow-xs"
                      >
                        <NotePencil className="size-3.5" />
                        <span>Ubah Paket Booking</span>
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => handleOpenChangeRequest(item.rawBooking)}
                        className="w-full font-semibold gap-1 text-xs shadow-xs border border-border/50"
                      >
                        <NotePencil className="size-3.5" />
                        <span>Request Edit Paket</span>
                      </Button>
                    )
                  }

                  return null
                })()}
              </div>
            </div>
          )
        }}
      />

      {/* POP-UP MODAL 1: PROSES PEMBAYARAN POS */}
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
                    <span className="font-mono font-bold text-primary text-sm">
                      {selectedBookingForPay.booking_number.slice(-7)} ({selectedBookingForPay.booking_number})
                    </span>
                    <p className="font-bold text-foreground mt-0.5 text-sm">
                      {selectedBookingForPay.customer?.customer_name || "Pelanggan Walk-In"}
                      {selectedBookingForPay.customer?.phone_number ? ` — ${selectedBookingForPay.customer.phone_number}` : ""}
                    </p>
                  </div>
                  <Badge variant={activeModalBreakdown.badgeVariant} size="sm">
                    {activeModalBreakdown.statusText}
                  </Badge>
                </div>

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
                  <Switch
                    id="split-payment"
                    checked={isSplitPayment}
                    onCheckedChange={setIsSplitPayment}
                    aria-label="Split Metode Pembayaran"
                  />
                </div>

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

                          <div className="grid gap-2.5 sm:grid-cols-2">
                            <div>
                              <label className="text-xs font-semibold text-muted-foreground">Metode Pembayaran *</label>
                              <Select
                                value={item.payment_method_id}
                                onValueChange={(val) => updateSplitItem(idx, "payment_method_id", val ?? "")}
                              >
                                <SelectTrigger className="mt-1 bg-background">
                                  <SelectValue placeholder="Pilih Metode" />
                                </SelectTrigger>
                                <SelectContent>
                                  {paymentMethods.filter((m) => m.is_active).map((m) => (
                                    <SelectItem key={m.payment_method_id} value={String(m.payment_method_id)}>
                                      {m.payment_method_name} ({m.payment_method_code})
                                      {Number(m.fee_percentage) > 0 ? ` (+${m.fee_percentage}%)` : ""}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div>
                              <label className="text-xs font-semibold text-muted-foreground">Nominal Pokok (Rp) *</label>
                              <div className="mt-1">
                                <RupiahInput
                                  placeholder="0"
                                  value={item.amount}
                                  onChange={(e) => updateSplitItem(idx, "amount", e.target.value)}
                                  className="font-mono font-semibold bg-background"
                                  required
                                />
                              </div>
                              {(() => {
                                const pm = paymentMethods.find((m) => String(m.payment_method_id) === item.payment_method_id)
                                const feePct = Number(pm?.fee_percentage || 0)
                                const amt = Number(item.amount) || 0
                                if (feePct > 0 && amt > 0) {
                                  const feeAmt = (amt * feePct) / 100
                                  return (
                                    <p className="mt-1 text-[11px] text-orange-600 dark:text-orange-400 font-medium">
                                      + Biaya MDR {feePct}%: {formatRupiah(feeAmt)} (Ditagihkan: {formatRupiah(amt + feeAmt)})
                                    </p>
                                  )
                                }
                                return null
                              })()}
                            </div>
                          </div>

                          <div>
                            <label className="text-[11px] font-medium text-muted-foreground">No. Referensi / EDC / QRIS ID (Opsional)</label>
                            <Input
                              placeholder="No. Referensi / EDC / QRIS ID (opsional)"
                              value={item.reference_number}
                              onChange={(e) => updateSplitItem(idx, "reference_number", e.target.value)}
                              className="mt-1 bg-background"
                            />
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-lg bg-orange-500/10 border border-orange-500/30 p-2.5 text-xs space-y-1.5">
                      <div className="flex justify-between text-muted-foreground">
                        <span>Akumulasi Tagihan Pokok:</span>
                        <span className="font-mono font-bold text-foreground">{formatRupiah(totalSplitAmount)}</span>
                      </div>
                      <div className="flex justify-between border-t border-orange-500/20 pt-1 font-semibold">
                        <span>Target Sisa Tagihan Pokok:</span>
                        <span className="font-mono text-orange-600 dark:text-orange-400">
                          {formatRupiah(activeModalBreakdown.balanceAmount)}
                        </span>
                      </div>
                      {paymentFeeCalculation.splitFeeTotal > 0 && (
                        <>
                          <div className="flex justify-between text-orange-600 dark:text-orange-400 font-medium border-t border-orange-500/20 pt-1">
                            <span>Total Biaya MDR / Admin Split:</span>
                            <span className="font-mono font-bold">+{formatRupiah(paymentFeeCalculation.splitFeeTotal)}</span>
                          </div>
                          <div className="flex justify-between border-t border-orange-500/30 pt-1 font-bold text-foreground">
                            <span>Total Ditagihkan ke Tamu:</span>
                            <span className="font-mono text-sm text-orange-600 dark:text-orange-400">
                              {formatRupiah(paymentFeeCalculation.splitTotalWithFee)}
                            </span>
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                ) : (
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
                              {Number(m.fee_percentage) > 0 ? ` (+${m.fee_percentage}%)` : ""}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    {paymentFeeCalculation.singleFeePct > 0 ? (
                      <div className="rounded-lg bg-orange-500/10 border border-orange-500/30 p-2.5 text-xs space-y-1.5">
                        <div className="flex justify-between text-muted-foreground">
                          <span>Sisa Tagihan Pokok:</span>
                          <span className="font-mono font-medium text-foreground">
                            {formatRupiah(paymentFeeCalculation.singleBase)}
                          </span>
                        </div>
                        <div className="flex justify-between text-orange-600 dark:text-orange-400 font-medium">
                          <span>Biaya MDR / Admin ({paymentFeeCalculation.singleFeePct}%):</span>
                          <span className="font-mono font-bold">
                            +{formatRupiah(paymentFeeCalculation.singleFeeAmt)}
                          </span>
                        </div>
                        <div className="flex justify-between border-t border-orange-500/20 pt-1 font-bold text-foreground">
                          <span>Total Ditagihkan ke Tamu:</span>
                          <span className="font-mono text-sm text-orange-600 dark:text-orange-400">
                            {formatRupiah(paymentFeeCalculation.singleTotal)}
                          </span>
                        </div>
                      </div>
                    ) : null}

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
                  <span>
                    Proses Bayar ({formatRupiah(isSplitPayment ? paymentFeeCalculation.splitTotalWithFee : paymentFeeCalculation.singleTotal)})
                  </span>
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
              Transaksi ini telah memiliki status pembayaran tercatat. Perubahan rincian paket harus diajukan untuk disetujui oleh Supervisor / Finance sebelum kunci edit terbuka.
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
                <Badge variant={computeBookingPaymentBreakdown(bookingForChangeRequest).badgeVariant} size="sm">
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

      {/* POP-UP MODAL: KONFIRMASI UBAH RESERVASI AKTIF / TELAH BEROPERASI */}
      <Dialog
        open={confirmEditActiveBookingOpen}
        onOpenChange={(open) => {
          if (!open) {
            setConfirmEditActiveBookingOpen(false)
            setPendingBookingToEdit(null)
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
              <WarningCircle className="size-6" weight="bold" />
              <DialogTitle className="text-base font-bold text-foreground">
                Konfirmasi Perubahan Reservasi Aktif
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs text-muted-foreground">
              Perhatian sebelum melakukan perubahan pada reservasi yang sedang atau sudah berjalan.
            </DialogDescription>
          </DialogHeader>

          {pendingBookingToEdit && (
            <div className="space-y-3 py-1 text-xs">
              <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-primary">
                    {pendingBookingToEdit.booking_number}
                  </span>
                  <Badge
                    variant={
                      pendingBookingToEdit.status === "COMPLETED"
                        ? "success"
                        : pendingBookingToEdit.status === "CHECKED_IN"
                        ? "info"
                        : "warning"
                    }
                    size="sm"
                  >
                    {pendingBookingToEdit.status}
                  </Badge>
                </div>
                <div className="text-muted-foreground">
                  Tamu: <strong className="text-foreground">{pendingBookingToEdit.customer?.customer_name || "Pelanggan"}</strong>
                </div>
                {((pendingBookingToEdit.jetski_operations && pendingBookingToEdit.jetski_operations.length > 0) ||
                  (pendingBookingToEdit.parasailing_operations && pendingBookingToEdit.parasailing_operations.length > 0)) && (
                  <div className="text-[11px] text-amber-800 dark:text-amber-300 font-medium">
                    Riwayat Operasi:{" "}
                    {[
                      pendingBookingToEdit.jetski_operations && pendingBookingToEdit.jetski_operations.length > 0
                        ? `${pendingBookingToEdit.jetski_operations.length} unit Jetski`
                        : "",
                      pendingBookingToEdit.parasailing_operations && pendingBookingToEdit.parasailing_operations.length > 0
                        ? `${pendingBookingToEdit.parasailing_operations.length} sesi Parasailing`
                        : "",
                    ]
                      .filter(Boolean)
                      .join(", ")}
                  </div>
                )}
              </div>

              <div className="space-y-1.5 rounded-lg border border-border/80 bg-muted/30 p-3 text-[11px] text-muted-foreground leading-relaxed">
                <p className="font-semibold text-foreground flex items-center gap-1.5">
                  <Info className="size-4 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>Ketentuan Perubahan:</span>
                </p>
                <ul className="list-disc pl-4 space-y-1">
                  <li>
                    Wahana yang <strong>sudah check-in atau selesai berlayar</strong> tidak dapat dihapus atau dikurangi kuantitasnya.
                  </li>
                  <li>
                    Wahana baru yang Anda tambahkan akan otomatis masuk ke <strong>antrean dermaga operasional</strong>.
                  </li>
                  <li>
                    Sisa tagihan (balance) akan otomatis disesuaikan dengan nilai total paket baru.
                  </li>
                </ul>
              </div>
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setConfirmEditActiveBookingOpen(false)
                setPendingBookingToEdit(null)
              }}
              className="text-xs"
            >
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => {
                const b = pendingBookingToEdit
                setConfirmEditActiveBookingOpen(false)
                setPendingBookingToEdit(null)
                if (b) {
                  proceedWithOpenEditModal(b)
                }
              }}
              className="bg-amber-600 hover:bg-amber-700 text-white font-semibold text-xs gap-1.5 cursor-pointer"
            >
              <NotePencil className="size-3.5" />
              <span>Saya Mengerti, Lanjutkan Edit</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* POP-UP MODAL 3: FORMULIR UBAH PAKET KASIR (MULTI-ITEM REPEATER) */}
      <Dialog
        open={editModalOpen}
        onOpenChange={(open) => {
          if (!open) {
            setEditModalOpen(false)
            setBookingForEdit(null)
          }
        }}
      >
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <div className="flex items-center gap-2 text-amber-600">
              <LockKeyOpen className="size-6" weight="bold" />
              <DialogTitle className="text-lg font-bold text-foreground">
                Ubah Rincian Paket & Jadwal Reservasi
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs">
              Ubah atau sesuaikan multi-item paket jetski, parasailing, drone, jadwal, serta diskon per item.
            </DialogDescription>
          </DialogHeader>

          {bookingForEdit ? (
            <form onSubmit={handleSaveBookingEdit} className="space-y-4 my-2">
              {/* Header Info */}
              <div className="rounded-xl border border-amber-500/40 bg-amber-50/60 dark:bg-amber-950/40 p-3 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-mono font-bold text-primary text-sm">
                    {bookingForEdit.booking_number.slice(-7)} ({bookingForEdit.booking_number})
                  </span>
                  <Badge variant="success" size="sm">
                    Mode Edit Aktif
                  </Badge>
                </div>
                <p className="font-semibold text-foreground">
                  Nama Tamu: {bookingForEdit.customer?.customer_name || "Pelanggan"}
                  {bookingForEdit.customer?.phone_number ? ` (${bookingForEdit.customer.phone_number})` : ""}
                </p>
              </div>

              {/* Alert jika booking sudah aktif / beroperasi */}
              {(() => {
                const opJetski = bookingForEdit.jetski_operations?.length || 0
                const opParasailing = bookingForEdit.parasailing_operations?.length || 0
                const hasOpHistory =
                  opJetski > 0 ||
                  opParasailing > 0 ||
                  bookingForEdit.status === "CHECKED_IN" ||
                  bookingForEdit.status === "COMPLETED" ||
                  bookingForEdit.status === "UNSETTLED" ||
                  Boolean(bookingForEdit.checked_in_at)

                if (!hasOpHistory) return null

                return (
                  <Alert className="border-amber-500/40 bg-amber-500/10 text-amber-900 dark:text-amber-200 py-2.5">
                    <WarningCircle className="size-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" weight="bold" />
                    <div className="space-y-0.5">
                      <AlertTitle className="text-xs font-bold text-amber-800 dark:text-amber-300">
                        Perhatian: Reservasi Telah Beroperasi (Status: {bookingForEdit.status})
                      </AlertTitle>
                      <AlertDescription className="text-[11px] leading-relaxed text-amber-700 dark:text-amber-300/90">
                        Reservasi ini sudah memiliki riwayat check-in/berlayar di dermaga
                        {opJetski > 0 || opParasailing > 0 ? (
                          <span> ({[
                            opJetski > 0 ? `${opJetski} unit Jetski` : "",
                            opParasailing > 0 ? `${opParasailing} sesi Parasailing` : "",
                          ].filter(Boolean).join(" & ")} telah beroperasi)</span>
                        ) : null}.
                        Anda dapat <strong>menambah sesi wahana baru</strong>, menyesuaikan paket yang belum jalan, atau diskon. Kuantitas tidak dapat dikurangi di bawah batas unit yang telah beroperasi.
                      </AlertDescription>
                    </div>
                  </Alert>
                )
              })()}

              {/* 1. Jadwal Sewa */}
              <div className="space-y-2 rounded-xl border border-border p-3 bg-muted/20">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground flex items-center gap-1">
                    <Clock className="size-4 text-primary" />
                    <span>Jadwal Reservasi</span>
                  </span>
                  <div className="grid grid-cols-2 gap-1 p-0.5 bg-muted rounded-lg border border-border text-xs">
                    <button
                      type="button"
                      onClick={() => setEditIsFlexibleSchedule(false)}
                      className={cn(
                        "py-1 px-3 rounded-md font-semibold transition-all cursor-pointer",
                        !editIsFlexibleSchedule
                          ? "bg-primary text-primary-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      Jam Spesifik
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditIsFlexibleSchedule(true)}
                      className={cn(
                        "py-1 px-3 rounded-md font-semibold transition-all cursor-pointer",
                        editIsFlexibleSchedule
                          ? "bg-emerald-600 text-white shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      Open Ticket
                    </button>
                  </div>
                </div>

                <div className="grid gap-2.5 sm:grid-cols-2 pt-2">
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground">Tanggal Sewa *</label>
                    <Input
                      type="date"
                      value={editBookingDate}
                      onChange={(e) => setEditBookingDate(e.target.value)}
                      className="mt-1 text-xs bg-background"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-muted-foreground">
                      {editIsFlexibleSchedule ? "Status Jam" : "Jam Mulai *"}
                    </label>
                    {editIsFlexibleSchedule ? (
                      <div className="mt-1 flex items-center justify-between px-3 py-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-700 dark:text-emerald-300 font-medium h-9">
                        <span>Bebas (08:00 - 18:00 WIB)</span>
                        <Badge variant="success" size="sm">
                          Fleksibel
                        </Badge>
                      </div>
                    ) : (
                      <Input
                        type="time"
                        value={editStartTime}
                        onChange={(e) => setEditStartTime(e.target.value)}
                        className="mt-1 text-xs bg-background font-mono"
                        required={!editIsFlexibleSchedule}
                      />
                    )}
                  </div>
                </div>
              </div>

              {/* 2. Multi-Item Paket Jetski */}
              <div className="rounded-xl border border-orange-500/40 bg-orange-500/5 p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Waves className="size-4 text-orange-500" />
                    <span>Paket Jetski</span>
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={addEditJetskiRow}
                    className="h-7 text-xs gap-1 border-orange-500/40 text-orange-600 dark:text-orange-400"
                  >
                    <Plus className="size-3" /> Tambah Paket
                  </Button>
                </div>

                {editJetskiRows.length > 0 ? (
                  <div className="space-y-2">
                    {editJetskiRows.map((row, idx) => (
                      <div key={row.id} className="rounded-lg border border-border/80 bg-background p-2.5 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-orange-600 dark:text-orange-400">Jetski #{idx + 1}</span>
                          <button
                            type="button"
                            onClick={() => removeEditJetskiRow(row.id)}
                            className="text-rose-500 hover:text-rose-700"
                            title="Hapus paket jetski ini"
                          >
                            <Trash className="size-3.5" />
                          </button>
                        </div>
                        <div className="grid gap-2 sm:grid-cols-12">
                          <div className="sm:col-span-8">
                            <Select
                              value={row.jetski_rate_id}
                              onValueChange={(val) => updateEditJetskiRow(row.id, "jetski_rate_id", val ?? "")}
                            >
                              <SelectTrigger className="text-xs bg-card">
                                <SelectValue placeholder="Pilih Tarif" />
                              </SelectTrigger>
                              <SelectContent>
                                {jetskiRates.map((r) => (
                                  <SelectItem key={r.jetski_rate_id} value={String(r.jetski_rate_id)}>
                                    {r.rate_name} ({formatRupiah(r.price)})
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="sm:col-span-4">
                            <div className="flex items-center gap-1">
                              <Input
                                type="number"
                                min="1"
                                placeholder="Qty"
                                value={row.quantity || 1}
                                onChange={(e) => updateEditJetskiRow(row.id, "quantity", Math.max(1, parseInt(e.target.value) || 1))}
                                className="text-xs font-mono font-bold bg-card"
                              />
                              <span className="text-[11px] text-muted-foreground whitespace-nowrap">Unit</span>
                            </div>
                          </div>
                        </div>

                        <div className="grid gap-2 sm:grid-cols-2 pt-1 border-t border-border/50">
                          <RupiahInput
                            placeholder="Diskon Nominal"
                            value={row.discount_amount}
                            onChange={(e) => updateEditJetskiRow(row.id, "discount_amount", e.target.value)}
                            className="text-xs font-mono bg-muted/20"
                          />
                          <Input
                            type="number"
                            min="0"
                            max="100"
                            placeholder="Diskon Persen (%)"
                            value={row.discount_percent}
                            onChange={(e) => updateEditJetskiRow(row.id, "discount_percent", e.target.value)}
                            className="text-xs font-mono bg-muted/20"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-[11px] text-muted-foreground py-2 border border-dashed rounded-md bg-background/50">
                    Tidak ada paket jetski yang dipilih.
                  </p>
                )}

                {/* Sub-Panel Add-on: Dokumentasi Drone Jetski */}
                <div className="rounded-lg border border-orange-500/30 bg-orange-500/10 p-3 space-y-2.5 mt-2">
                  <div className="flex items-center justify-between border-b border-orange-500/20 pb-2 flex-wrap gap-2">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                        <AirplaneTilt className="size-3.5 text-orange-500" />
                        <span>Dokumentasi Drone Jetski (Add-on)</span>
                      </span>
                      {editHasFlyboardSelected ? (
                        <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[10px] font-bold px-2 py-0.5">
                          Include Flyboard (FO Rp 0)
                        </Badge>
                      ) : editIsOnlyPaddleBoard ? (
                        <Badge className="bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30 text-[10px] font-bold px-2 py-0.5">
                          Khusus Paddle Board (FO Rp 200k)
                        </Badge>
                      ) : null}
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={addEditDroneJetskiRow}
                      disabled={editJetskiRows.length === 0}
                      className="h-7 text-xs gap-1 border-orange-500/40 text-orange-600 dark:text-orange-400 hover:bg-orange-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Plus className="size-3" /> Tambah Sesi Drone
                    </Button>
                  </div>

                  {editDroneJetskiRows.length > 0 ? (
                    <div className="space-y-2">
                      {editDroneJetskiRows.map((row, idx) => {
                        const selectedRate = droneRates.find((r) => String(r.drone_rate_id) === row.drone_rate_id)
                        const breakdownItem = editPreviewCalculation.djItems[idx]
                        const effectivePrice = breakdownItem?.price ?? (selectedRate?.price || 0)
                        const isFree = breakdownItem?.isFreeIncluded ?? false
                        const isSpecial = breakdownItem?.isSpecialPaddleBoard ?? false

                        // Hitung sisa kuota untuk baris ke-idx guna tampilan dropdown yang akurat
                        const freeUsedBeforeThisRow = editDroneJetskiRows.slice(0, idx).reduce((acc, prevRow) => {
                          const prevRate = droneRates.find((r) => String(r.drone_rate_id) === prevRow.drone_rate_id)
                          if (isDroneFORate(prevRate?.rate_name)) {
                            return acc + Math.max(1, Number(prevRow.quantity) || 1)
                          }
                          return acc
                        }, 0)
                        const remainingQuotaForThisRow = Math.max(0, editFlyboardQuota - freeUsedBeforeThisRow)

                        return (
                          <div key={row.id} className="rounded-lg border border-orange-500/20 bg-background p-2.5 space-y-2 text-xs">
                            <div className="flex items-center justify-between flex-wrap gap-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-semibold text-orange-600 dark:text-orange-400">Drone Jetski #{idx + 1}</span>
                                {isFree ? (
                                  <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                                    Termasuk (Gratis)
                                  </Badge>
                                ) : isSpecial ? (
                                  <Badge className="bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30 text-[10px] font-bold">
                                    Tarif Khusus
                                  </Badge>
                                ) : null}
                              </div>
                              <button
                                type="button"
                                onClick={() => removeEditDroneJetskiRow(row.id)}
                                className="text-rose-500 hover:text-rose-700"
                                title="Hapus paket drone jetski ini"
                              >
                                <Trash className="size-3.5" />
                              </button>
                            </div>
                            <div className="grid gap-2 sm:grid-cols-12">
                              <div className="sm:col-span-8">
                                <Select
                                  value={row.drone_rate_id}
                                  onValueChange={(val) => updateEditDroneJetskiRow(row.id, "drone_rate_id", val ?? "")}
                                >
                                  <SelectTrigger className="text-xs bg-card">
                                    <SelectValue placeholder="Pilih Tarif Drone" />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {editSelectableDroneJetskiRates.map((dr) => {
                                      const isDrFO = isDroneFORate(dr.rate_name)
                                      let displayPrice = dr.price
                                      if (isDrFO && remainingQuotaForThisRow > 0) displayPrice = 0
                                      else if (editIsOnlyPaddleBoard && isDrFO) displayPrice = 200000

                                      return (
                                        <SelectItem key={dr.drone_rate_id} value={String(dr.drone_rate_id)}>
                                          {dr.rate_name} — {displayPrice === 0 ? "Gratis (Include)" : formatRupiah(displayPrice)}
                                        </SelectItem>
                                      )
                                    })}
                                  </SelectContent>
                                </Select>
                              </div>
                            <div className="sm:col-span-4">
                              <div className="flex items-center gap-1">
                                <Input
                                  type="number"
                                  min="1"
                                  placeholder="Qty"
                                  value={row.quantity || 1}
                                  onChange={(e) => updateEditDroneJetskiRow(row.id, "quantity", Math.max(1, parseInt(e.target.value) || 1))}
                                  className="text-xs font-mono font-bold bg-card"
                                />
                                <span className="text-[11px] text-muted-foreground whitespace-nowrap">Sesi</span>
                              </div>
                            </div>
                          </div>

                          <div className="grid gap-2 sm:grid-cols-2 pt-1 border-t border-border/50">
                            <RupiahInput
                              placeholder="Diskon Nominal"
                              value={row.discount_amount}
                              onChange={(e) => updateEditDroneJetskiRow(row.id, "discount_amount", e.target.value)}
                              className="text-xs font-mono bg-muted/20"
                            />
                            <Input
                              type="number"
                              min="0"
                              max="100"
                              placeholder="Diskon Persen (%)"
                              value={row.discount_percent}
                              onChange={(e) => updateEditDroneJetskiRow(row.id, "discount_percent", e.target.value)}
                              className="text-xs font-mono bg-muted/20"
                            />
                          </div>
                        </div>
                      )
                    })}
                    </div>
                  ) : (
                    <p className="text-center text-[11px] text-muted-foreground py-1">
                      {editJetskiRows.length === 0
                        ? "Pilih minimal satu paket Jetski terlebih dahulu untuk menambahkan dokumentasi drone."
                        : "Belum ada sesi drone jetski yang ditambahkan."}
                    </p>
                  )}
                </div>
              </div>

              {/* 3. Multi-Item Parasailing */}
              <div className="rounded-xl border border-sky-500/40 bg-sky-500/5 p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                    <Parachute className="size-4 text-sky-500" />
                    <span>Paket Parasailing</span>
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={addEditParasailingRow}
                    className="h-7 text-xs gap-1 border-sky-500/40 text-sky-600 dark:text-sky-400"
                  >
                    <Plus className="size-3" /> Tambah Paket
                  </Button>
                </div>

                {editParasailingRows.length > 0 ? (
                  <div className="space-y-2">
                    {editParasailingRows.map((row, idx) => (
                      <div key={row.id} className="rounded-lg border border-border/80 bg-background p-2.5 space-y-2 text-xs">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-sky-600 dark:text-sky-400">Parasailing #{idx + 1}</span>
                          <button
                            type="button"
                            onClick={() => removeEditParasailingRow(row.id)}
                            className="text-rose-500 hover:text-rose-700"
                            title="Hapus paket parasailing ini"
                          >
                            <Trash className="size-3.5" />
                          </button>
                        </div>
                        <div className="grid gap-2 sm:grid-cols-12">
                          <div className="sm:col-span-8">
                            <Select
                              value={row.parasailing_rate_id}
                              onValueChange={(val) => updateEditParasailingRow(row.id, "parasailing_rate_id", val ?? "")}
                            >
                              <SelectTrigger className="text-xs bg-card">
                                <SelectValue placeholder="Pilih Tarif Parasailing" />
                              </SelectTrigger>
                              <SelectContent>
                                {parasailingRates.map((pr) => (
                                  <SelectItem key={pr.parasailing_rate_id} value={String(pr.parasailing_rate_id)}>
                                    {pr.rate_name} ({formatRupiah(pr.price)})
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="sm:col-span-4">
                            <div className="flex items-center gap-1">
                              <Input
                                type="number"
                                min="1"
                                placeholder="Qty"
                                value={row.quantity || 1}
                                onChange={(e) => updateEditParasailingRow(row.id, "quantity", Math.max(1, parseInt(e.target.value) || 1))}
                                className="text-xs font-mono font-bold bg-card"
                              />
                              <span className="text-[11px] text-muted-foreground whitespace-nowrap">Tiket</span>
                            </div>
                          </div>
                        </div>

                        <div className="grid gap-2 sm:grid-cols-2 pt-1 border-t border-border/50">
                          <RupiahInput
                            placeholder="Diskon Nominal"
                            value={row.discount_amount}
                            onChange={(e) => updateEditParasailingRow(row.id, "discount_amount", e.target.value)}
                            className="text-xs font-mono bg-muted/20"
                          />
                          <Input
                            type="number"
                            min="0"
                            max="100"
                            placeholder="Diskon Persen (%)"
                            value={row.discount_percent}
                            onChange={(e) => updateEditParasailingRow(row.id, "discount_percent", e.target.value)}
                            className="text-xs font-mono bg-muted/20"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-[11px] text-muted-foreground py-2 border border-dashed rounded-md bg-background/50">
                    Tidak ada paket parasailing yang dipilih.
                  </p>
                )}

                {/* Sub-Panel Add-on: Dokumentasi Drone Parasailing */}
                <div className="rounded-lg border border-sky-500/30 bg-sky-500/10 p-3 space-y-2.5 mt-2">
                  <div className="flex items-center justify-between border-b border-sky-500/20 pb-2">
                    <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
                      <AirplaneTilt className="size-3.5 text-sky-500" />
                      <span>Dokumentasi Drone Parasailing (Add-on)</span>
                    </span>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={addEditDroneParasailingRow}
                      disabled={editParasailingRows.length === 0}
                      className="h-7 text-xs gap-1 border-sky-500/40 text-sky-600 dark:text-sky-400 hover:bg-sky-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Plus className="size-3" /> Tambah Sesi Drone
                    </Button>
                  </div>

                  {editDroneParasailingRows.length > 0 ? (
                    <div className="space-y-2">
                      {editDroneParasailingRows.map((row, idx) => (
                        <div key={row.id} className="rounded-lg border border-sky-500/20 bg-background p-2.5 space-y-2 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-sky-600 dark:text-sky-400">Drone Parasailing #{idx + 1}</span>
                            <button
                              type="button"
                              onClick={() => removeEditDroneParasailingRow(row.id)}
                              className="text-rose-500 hover:text-rose-700"
                              title="Hapus paket drone parasailing ini"
                            >
                              <Trash className="size-3.5" />
                            </button>
                          </div>
                          <div className="grid gap-2 sm:grid-cols-12">
                            <div className="sm:col-span-8">
                              <Select
                                value={row.drone_rate_id}
                                onValueChange={(val) => updateEditDroneParasailingRow(row.id, "drone_rate_id", val ?? "")}
                              >
                                <SelectTrigger className="text-xs bg-card">
                                  <SelectValue placeholder="Pilih Tarif Drone" />
                                </SelectTrigger>
                                <SelectContent>
                                  {droneParasailingRates.map((dr) => (
                                    <SelectItem key={dr.drone_rate_id} value={String(dr.drone_rate_id)}>
                                      {dr.rate_name} — {formatRupiah(dr.price)}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="sm:col-span-4">
                              <div className="flex items-center gap-1">
                                <Input
                                  type="number"
                                  min="1"
                                  placeholder="Qty"
                                  value={row.quantity || 1}
                                  onChange={(e) => updateEditDroneParasailingRow(row.id, "quantity", Math.max(1, parseInt(e.target.value) || 1))}
                                  className="text-xs font-mono font-bold bg-card"
                                />
                                <span className="text-[11px] text-muted-foreground whitespace-nowrap">Sesi</span>
                              </div>
                            </div>
                          </div>

                          <div className="grid gap-2 sm:grid-cols-2 pt-1 border-t border-border/50">
                            <RupiahInput
                              placeholder="Diskon Nominal"
                              value={row.discount_amount}
                              onChange={(e) => updateEditDroneParasailingRow(row.id, "discount_amount", e.target.value)}
                              className="text-xs font-mono bg-muted/20"
                            />
                            <Input
                              type="number"
                              min="0"
                              max="100"
                              placeholder="Diskon Persen (%)"
                              value={row.discount_percent}
                              onChange={(e) => updateEditDroneParasailingRow(row.id, "discount_percent", e.target.value)}
                              className="text-xs font-mono bg-muted/20"
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-center text-[11px] text-muted-foreground py-1">
                      {editParasailingRows.length === 0
                        ? "Pilih minimal satu paket Parasailing terlebih dahulu untuk menambahkan dokumentasi drone."
                        : "Belum ada sesi drone parasailing yang ditambahkan."}
                    </p>
                  )}
                </div>
              </div>

              {/* 5. Biaya Tambahan & Catatan */}
              <div className="grid gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground">Biaya Tambahan (Rp)</label>
                  <div className="mt-1">
                    <RupiahInput
                      placeholder="0"
                      value={editAdditionalFee}
                      onChange={(e) => setEditAdditionalFee(e.target.value)}
                      className="font-mono bg-background"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold text-muted-foreground">Keterangan Biaya Tambahan</label>
                  <Input
                    placeholder="Keterangan biaya"
                    value={editAdditionalFeeNote}
                    onChange={(e) => setEditAdditionalFeeNote(e.target.value)}
                    className="mt-1 bg-background"
                  />
                </div>
              </div>

              {/* Notifikasi & Opsi Penanganan Otomatis Kelebihan Bayar */}
              {editPreviewCalculation.overpaid > 0 && !editUpdatePaymentInfo ? (
                <div className="rounded-xl border border-sky-500/40 bg-sky-50/70 dark:bg-sky-950/40 p-3.5 space-y-2.5 text-xs">
                  <div className="flex items-center gap-2 text-sky-700 dark:text-sky-300 font-bold text-xs">
                    <Info className="size-4 shrink-0" />
                    <span>Terdeteksi Kelebihan Bayar: {formatRupiah(editPreviewCalculation.overpaid)}</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    Total tagihan baru (<strong>{formatRupiah(editPreviewCalculation.grandTotal)}</strong>) lebih kecil dari pembayaran yang telah tercatat masuk (<strong>{formatRupiah(editPreviewCalculation.alreadyPaid)}</strong>) karena pengurangan/penghapusan paket.
                  </p>
                  <div className="pt-1 flex items-center justify-between border-t border-sky-500/20">
                    <label className="text-[11px] font-semibold text-foreground flex items-center gap-1.5 cursor-pointer">
                      <span>Sesuaikan kwitansi ke tagihan baru & kembalikan selisih (Refund)</span>
                    </label>
                    <Switch
                      checked={editAutoRefundOverpaid}
                      onCheckedChange={setEditAutoRefundOverpaid}
                    />
                  </div>
                </div>
              ) : null}

              {/* 6. Koreksi Informasi Pembayaran (Opsional via Switch) */}
              <div className="rounded-xl border border-border/80 bg-muted/20 p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <label className="text-xs font-bold text-foreground flex items-center gap-1.5 cursor-pointer">
                      <CreditCard className="size-4 text-orange-500" />
                      <span>Koreksi Informasi Pembayaran Kasir</span>
                    </label>
                    <p className="text-[11px] text-muted-foreground">
                      Aktifkan switch jika kasir ingin mengubah metode bayar, memperbaiki split payment, atau nomor referensi kwitansi.
                    </p>
                  </div>
                  <Switch
                    id="edit-update-payment"
                    checked={editUpdatePaymentInfo}
                    onCheckedChange={setEditUpdatePaymentInfo}
                    aria-label="Koreksi Informasi Pembayaran"
                  />
                </div>

                {editUpdatePaymentInfo ? (
                  <div className="space-y-3 pt-2.5 border-t border-border">
                    {/* Mode Pembayaran: Tunggal atau Split */}
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-foreground">Format Pembayaran:</span>
                      <div className="grid grid-cols-2 gap-1 p-0.5 bg-muted rounded-lg border border-border text-xs">
                        <button
                          type="button"
                          onClick={() => setEditIsSplitPayment(false)}
                          className={cn(
                            "py-1 px-3 rounded-md font-semibold transition-all cursor-pointer",
                            !editIsSplitPayment
                              ? "bg-primary text-primary-foreground shadow-xs"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          Tunggal
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditIsSplitPayment(true)}
                          className={cn(
                            "py-1 px-3 rounded-md font-semibold transition-all cursor-pointer",
                            editIsSplitPayment
                              ? "bg-orange-600 text-white shadow-xs"
                              : "text-muted-foreground hover:text-foreground"
                          )}
                        >
                          Split Payment
                        </button>
                      </div>
                    </div>

                    {!editIsSplitPayment ? (
                      /* Form Pembayaran Tunggal */
                      <div className="space-y-2.5 bg-background p-3 rounded-lg border border-border text-xs">
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          <div>
                            <label className="text-xs font-semibold text-muted-foreground">Metode Pembayaran *</label>
                            <Select
                              value={editSelectedPaymentMethodId}
                              onValueChange={(val) => setEditSelectedPaymentMethodId(val ?? "")}
                            >
                              <SelectTrigger className="mt-1 bg-background">
                                <SelectValue placeholder="Pilih Metode" />
                              </SelectTrigger>
                              <SelectContent>
                                {paymentMethods.filter((m) => m.is_active).map((m) => (
                                  <SelectItem key={m.payment_method_id} value={String(m.payment_method_id)}>
                                    {m.payment_method_name} ({m.payment_method_code})
                                    {Number(m.fee_percentage) > 0 ? ` (+${m.fee_percentage}%)` : ""}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <label className="text-xs font-semibold text-muted-foreground">Tipe Pembayaran</label>
                            <Select
                              value={editPaymentType}
                              onValueChange={(val: any) => setEditPaymentType(val)}
                            >
                              <SelectTrigger className="mt-1 bg-background">
                                <SelectValue placeholder="Pilih Tipe" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="FULL">LUNAS (100% — {formatRupiah(editPreviewCalculation.grandTotal)})</SelectItem>
                                <SelectItem value="DP">DP 50% ({formatRupiah(editPreviewCalculation.grandTotal * 0.5)})</SelectItem>
                                <SelectItem value="CUSTOM">Nominal Kustom</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        {editPaymentType === "CUSTOM" ? (
                          <div>
                            <label className="text-xs font-semibold text-muted-foreground">Nominal Pembayaran (Rp) *</label>
                            <div className="mt-1">
                              <RupiahInput
                                placeholder="0"
                                value={editPaymentAmount}
                                onChange={(e) => setEditPaymentAmount(e.target.value)}
                                className="font-mono bg-background"
                              />
                            </div>
                          </div>
                        ) : null}

                        <div className="grid gap-2.5 sm:grid-cols-2">
                          <div>
                            <label className="text-xs font-semibold text-muted-foreground">No. Referensi / Bukti Transfer</label>
                            <Input
                              placeholder="No. Ref / Approval Code"
                              value={editPaymentRefNumber}
                              onChange={(e) => setEditPaymentRefNumber(e.target.value)}
                              className="mt-1 bg-background"
                            />
                          </div>
                          <div>
                            <label className="text-xs font-semibold text-muted-foreground">Catatan Pembayaran</label>
                            <Input
                              placeholder="Catatan kwitansi"
                              value={editPaymentNotes}
                              onChange={(e) => setEditPaymentNotes(e.target.value)}
                              className="mt-1 bg-background"
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* Form Split Payment */
                      <div className="space-y-2.5 bg-background p-3 rounded-lg border border-border text-xs">
                        <div className="flex items-center justify-between">
                          <label className="text-xs font-semibold text-foreground">Rincian Split Payment</label>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={addEditSplitItem}
                            disabled={editSplitItems.length >= 5}
                            className="h-7 text-[11px] gap-1 text-orange-600 dark:text-orange-400 border-orange-500/40"
                          >
                            <Plus className="size-3" /> Tambah Split
                          </Button>
                        </div>

                        <div className="space-y-2">
                          {editSplitItems.map((item, idx) => (
                            <div key={item.id} className="p-2.5 rounded-lg border border-border/80 bg-muted/20 space-y-2 text-xs">
                              <div className="flex items-center justify-between">
                                <span className="font-semibold text-orange-600 dark:text-orange-400">
                                  Split #{idx + 1}
                                </span>
                                {editSplitItems.length > 2 ? (
                                  <button
                                    type="button"
                                    onClick={() => removeEditSplitItem(idx)}
                                    className="text-rose-500 hover:text-rose-700"
                                  >
                                    <Trash className="size-3.5" />
                                  </button>
                                ) : null}
                              </div>

                              <div className="grid gap-2.5 sm:grid-cols-2">
                                <div>
                                  <label className="text-xs font-semibold text-muted-foreground">Metode Pembayaran *</label>
                                  <Select
                                    value={item.payment_method_id}
                                    onValueChange={(val) => updateEditSplitItem(idx, "payment_method_id", val ?? "")}
                                  >
                                    <SelectTrigger className="mt-1 bg-background">
                                      <SelectValue placeholder="Pilih Metode" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {paymentMethods.filter((m) => m.is_active).map((m) => (
                                        <SelectItem key={m.payment_method_id} value={String(m.payment_method_id)}>
                                          {m.payment_method_name} ({m.payment_method_code})
                                          {Number(m.fee_percentage) > 0 ? ` (+${m.fee_percentage}%)` : ""}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                </div>
                                <div>
                                  <label className="text-xs font-semibold text-muted-foreground">Nominal (Rp) *</label>
                                  <div className="mt-1">
                                    <RupiahInput
                                      placeholder="0"
                                      value={item.amount}
                                      onChange={(e) => updateEditSplitItem(idx, "amount", e.target.value)}
                                      className="font-mono bg-background"
                                    />
                                  </div>
                                </div>
                              </div>

                              <div>
                                <label className="text-xs font-semibold text-muted-foreground">No. Referensi (Opsional)</label>
                                <Input
                                  placeholder="No. Ref / Approval Code"
                                  value={item.reference_number}
                                  onChange={(e) => updateEditSplitItem(idx, "reference_number", e.target.value)}
                                  className="mt-1 bg-background"
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : null}
              </div>

              {/* Live Preview Kalkulasi Tagihan Baru & Rekonsiliasi Kas */}
              <div className="rounded-xl border border-orange-500/40 bg-orange-50/50 dark:bg-orange-950/30 p-3.5 text-xs space-y-2">
                <span className="font-bold text-foreground text-[11px] uppercase tracking-wider block text-orange-600 dark:text-orange-400">
                  Ringkasan Kalkulasi & Rekonsiliasi Kas:
                </span>

                <div className="space-y-1 text-muted-foreground">
                  {editPreviewCalculation.totalDiscount > 0 ? (
                    <div className="flex justify-between">
                      <span>Subtotal Paket (Harga Normal):</span>
                      <span className="font-mono font-medium text-foreground">
                        {formatRupiah(editPreviewCalculation.subtotal)}
                      </span>
                    </div>
                  ) : null}

                  {editPreviewCalculation.totalDiscount > 0 ? (
                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                      <span>Total Potongan Diskon:</span>
                      <span className="font-mono font-bold">
                        - {formatRupiah(editPreviewCalculation.totalDiscount)}
                      </span>
                    </div>
                  ) : null}

                  <div className={cn("flex justify-between text-foreground font-bold", editPreviewCalculation.totalDiscount > 0 && "border-t border-dashed border-orange-500/30 pt-1")}>
                    <span>Total Tagihan Baru:</span>
                    <span className="font-mono text-sm">{formatRupiah(editPreviewCalculation.grandTotal)}</span>
                  </div>

                  <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-semibold">
                    <span>Dana Yang Sudah Masuk Kas:</span>
                    <span className="font-mono">
                      {formatRupiah(editPreviewCalculation.alreadyPaid)}
                    </span>
                  </div>

                  <div className="flex justify-between border-t border-orange-500/30 pt-1.5 font-bold">
                    <span className="text-foreground">Status Selisih Pembayaran:</span>
                    {editPreviewCalculation.newBalance > 0 ? (
                      <span className="font-mono text-amber-600 dark:text-amber-400 font-extrabold">
                        Kurang Bayar: {formatRupiah(editPreviewCalculation.newBalance)}
                      </span>
                    ) : editPreviewCalculation.overpaid > 0 ? (
                      <span className="font-mono text-sky-600 dark:text-sky-400 font-extrabold">
                        Lebih Bayar: {formatRupiah(editPreviewCalculation.overpaid)}
                      </span>
                    ) : (
                      <span className="font-mono text-emerald-600 dark:text-emerald-400">
                        Lunas Pas (Tidak Ada Selisih)
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <DialogFooter className="gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setEditModalOpen(false)}
                  disabled={isSavingEdit}
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isSavingEdit}
                  className="bg-orange-500 hover:bg-orange-600 text-white font-semibold gap-1.5"
                >
                  {isSavingEdit ? <Spinner className="size-4" /> : <Check className="size-4" />}
                  Simpan Perubahan Paket
                </Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* POP-UP MODAL 4: LIHAT DETAIL LENGKAP RESERVASI */}
      <BookingDetailModal
        open={detailModalOpen}
        onOpenChange={setDetailModalOpen}
        booking={selectedBookingForDetail}
        onOpenEdit={handleOpenEditModal}
        onDeleted={() => loadData()}
        onUpdated={() => loadData()}
      />

      {/* POP-UP MODAL 5: CETAK STRUK BLUETOOTH / THERMAL */}
      <ReceiptModal
        open={receiptModalOpen}
        onOpenChange={setReceiptModalOpen}
        data={receiptModalData}
      />

      {/* POP-UP MODAL 6: KONFIRMASI HAPUS & BATALKAN BOOKING (ADMIN) */}
      <CancelBookingDialog
        open={deleteConfirmOpen}
        onOpenChange={setDeleteConfirmOpen}
        booking={selectedBookingForDelete}
        onSuccess={() => {
          setSelectedBookingForDelete(null)
          loadData()
        }}
      />
    </div>
  )
}
