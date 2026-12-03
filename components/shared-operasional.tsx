"use client"

import {
  AirplaneTilt,
  ArrowClockwise,
  ArrowCounterClockwise,
  CalendarCheck,
  CheckCircle,
  Clock,
  CreditCard,
  Eye,
  Gauge,
  HandCoins,
  Handshake,
  ListChecks,
  MagnifyingGlass,
  NavigationArrow,
  Parachute,
  Plus,
  SteeringWheel,
  Timer,
  User,
  Waves,
  WarningCircle,
  Wrench,
  X,
} from "@phosphor-icons/react"
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { BookingDetailModal } from "@/components/booking-detail-modal"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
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
import { Textarea } from "@/components/ui/textarea"
import { PermissionGate } from "@/components/permission-gate"
import { type ColumnDef, DataTable } from "@/components/ui/data-table"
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  ApiError,
  extendBooking,
  getBookings,
  getJetskis,
  getJetskiOperations,
  getParasailingOperations,
  getPartnerOperations,
  getPaymentMethods,
  getCaptains,
  getPilotDroneJetskis,
  getPilotDroneParasailings,
  checkInJetski,
  checkInParasailing,
  checkInPartner,
  checkOutJetski,
  checkOutParasailing,
  checkOutPartner,
  undoCheckInOperation,
  undoCheckOutOperation,
  updateJetski,
  swapJetski,
  type Booking,
  type Jetski,
  type PaymentMethod,
  type Captain,
  type PilotDroneJetski,
  type PilotDroneParasailing,
  type JetskiOperation,
  type ParasailingOperation,
  type PartnerOperation,
} from "@/lib/api-client"
import {
  getStatusBadgeClass,
  sectionCardClass,
  sectionHeroClass,
} from "@/lib/ui-style"
import { cn, formatRupiah, formatWibDate, formatWibTime, getTodayWibDateString } from "@/lib/utils"

export function getBookingPaymentInfo(booking: Booking) {
  const isPartner = booking.customer?.customer_type === "CUSTOMER_PARTNER"
  const validPayments = booking.payments?.filter((p) => p.status !== "VOID" && p.status !== "REFUNDED") || []
  const basePaid = validPayments.reduce((sum, p) => {
    if (p.base_amount !== undefined && p.base_amount > 0) {
      return sum + p.base_amount
    }
    const fee = p.fee_amount || 0
    return sum + (p.amount - fee)
  }, 0)
  const paymentsTotal = validPayments.reduce((sum, p) => sum + p.amount, 0)
  const paidAmount = paymentsTotal > 0 ? paymentsTotal : (booking.order?.paid_amount || 0)
  const baseAmount = basePaid > 0 ? basePaid : (booking.order?.paid_amount || 0)
  const grandTotal = booking.grand_total || 0

  if (baseAmount >= grandTotal && grandTotal > 0) {
    return {
      status: "PAID" as const,
      variant: "success" as const,
      label: "LUNAS",
      paidAmount,
      balanceAmount: 0,
      badgeClass: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
      isEligibleForCheckIn: true,
      isPartner,
    }
  } else if (baseAmount > 0 || booking.status === "PAYMENT") {
    return {
      status: "PARTIAL" as const,
      variant: "info" as const,
      label: isPartner ? `PARTNER (DP: ${formatRupiah(baseAmount)})` : `DP: ${formatRupiah(baseAmount)}`,
      paidAmount,
      balanceAmount: Math.max(0, grandTotal - baseAmount),
      badgeClass: isPartner
        ? "bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30"
        : "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
      isEligibleForCheckIn: isPartner, // Customer Partner boleh check-in meski belum lunas
      isPartner,
    }
  } else {
    return {
      status: "UNPAID" as const,
      variant: "danger" as const,
      label: isPartner ? "PARTNER (BELUM BAYAR)" : "BELUM DIBAYAR",
      paidAmount: 0,
      balanceAmount: grandTotal,
      badgeClass: isPartner
        ? "bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30"
        : "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30",
      isEligibleForCheckIn: isPartner, // Customer Partner boleh check-in meski belum bayar
      isPartner,
    }
  }
}

export function isBookingScheduleExpired(booking: Booking): boolean {
  if (!booking.end_time) return false
  const endTime = new Date(booking.end_time).getTime()
  return !isNaN(endTime) && endTime < Date.now()
}

export default function OperasionalPage({
  type = "ALL",
  activeTab: controlledTab,
}: {
  type?: "ALL" | "JETSKI" | "PARASAILING" | "PARTNER"
  activeTab?: "antrean" | "sesi-aktif" | "armada"
}) {
  const [internalTab, setInternalTab] = useState<"antrean" | "sesi-aktif" | "armada">(controlledTab || "antrean")
  const currentTab = controlledTab || internalTab
  const router = useRouter()

  function handleTabChange(nextTab: string) {
    setInternalTab(nextTab as any)
    if (type === "JETSKI") {
      router.push(`/operasional-jetski/${nextTab}`)
    } else if (type === "PARASAILING") {
      router.push(`/operasional-parasailing/${nextTab}`)
    } else if (type === "PARTNER") {
      router.push(`/operasional-partner/${nextTab}`)
    }
  }
  const [jetskis, setJetskis] = useState<Jetski[]>([])
  // We use any[] here temporarily to act as a union of JetskiOperation & ParasailingOperation mapped with service_type
  const [operations, setOperations] = useState<any[]>([])
  const [activeBookings, setActiveBookings] = useState<Booking[]>([])
  const [captains, setCaptains] = useState<Captain[]>([])
  const [pilotDroneJetskis, setPilotDroneJetskis] = useState<PilotDroneJetski[]>([])
  const [pilotDroneParasailings, setPilotDroneParasailings] = useState<PilotDroneParasailing[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string>("")
  const [bookingSearch, setBookingSearch] = useState("")

  // Modal States
  const [checkInModalOpen, setCheckInModalOpen] = useState(false)
  const [checkOutModalOpen, setCheckOutModalOpen] = useState(false)
  const [extendModalOpen, setExtendModalOpen] = useState(false)
  const [selectedBookingForDetail, setSelectedBookingForDetail] = useState<Booking | null>(null)
  const [detailModalOpen, setDetailModalOpen] = useState(false)
  const [activeJetski, setActiveJetski] = useState<Jetski | null>(null)
  const [activeOp, setActiveOp] = useState<any | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Check-In Multi-Unit Form States
  type CheckInUnitState = {
    bookingDetailId?: number
    jetskiId: string
    fuelStart: string
    hourStart: string
    kmStart: string
    rateName?: string
  }

  type CheckInParasailingUnitState = {
    bookingDetailId?: number
    rateName?: string
  }

  type CheckInPartnerUnitState = {
    bookingDetailId?: number
    partnerRateId?: number
    rateName?: string
    notes?: string
  }

  type CheckInDroneSummary = {
    totalJetskiDroneUnits: number
    totalParasailingDroneUnits: number
  }

  const [checkInUnits, setCheckInUnits] = useState<CheckInUnitState[]>([
    { jetskiId: "", fuelStart: "100", hourStart: "0", kmStart: "0" },
  ])
  const [checkInParasailingUnits, setCheckInParasailingUnits] = useState<CheckInParasailingUnitState[]>([])
  const [checkInPartnerUnits, setCheckInPartnerUnits] = useState<CheckInPartnerUnitState[]>([])
  const [checkInDroneSummary, setCheckInDroneSummary] = useState<CheckInDroneSummary>({
    totalJetskiDroneUnits: 0,
    totalParasailingDroneUnits: 0,
  })
  const [checkInBookingId, setCheckInBookingId] = useState<string>("")
  const [checkInReleaseTarget, setCheckInReleaseTarget] = useState<"ALL" | "JETSKI" | "PARASAILING" | "PARTNER">("ALL")
  const [checkInCaptainIds, setCheckInCaptainIds] = useState<string[]>([])
  const [checkInPilotDroneJetskiIds, setCheckInPilotDroneJetskiIds] = useState<string[]>([])
  const [checkInPilotDroneParasailingIds, setCheckInPilotDroneParasailingIds] = useState<string[]>([])
  // Lapis 1: Soft Guardrail Konfirmasi Beda Tanggal saat Check-In
  const [checkInDateMismatchConfirmed, setCheckInDateMismatchConfirmed] = useState(false)
  const [checkInDateMismatchReason, setCheckInDateMismatchReason] = useState("")

  // Check-Out Booking Form States (Multi-Unit Check-Out per Booking)
  type CheckOutUnitState = {
    operationId: number
    jetskiId?: number
    serviceType?: string
    jetskiCode: string
    jetskiName: string
    hourStart: number
    hourEnd: string
    fuelStart: number
    fuelEnd: string
    kmStart: number
    kmEnd: string
    fuelAdded: string
    maintenanceNote: string
  }
  const [selectedBookingForCheckOut, setSelectedBookingForCheckOut] = useState<Booking | null>(null)
  const [checkOutBookingUnits, setCheckOutBookingUnits] = useState<CheckOutUnitState[]>([])

  // Swap Unit (Ganti Unit Rusak di Tengah Sesi) Form States
  const [swapModalOpen, setSwapModalOpen] = useState(false)
  const [swapTargetOp, setSwapTargetOp] = useState<any | null>(null)
  const [swapOldHourEnd, setSwapOldHourEnd] = useState<string>("")
  const [swapOldFuelEnd, setSwapOldFuelEnd] = useState<string>("")
  const [swapOldKmEnd, setSwapOldKmEnd] = useState<string>("")
  const [swapOldFuelAdded, setSwapOldFuelAdded] = useState<string>("0")
  const [swapDamageReason, setSwapDamageReason] = useState<string>("")
  const [swapNewJetskiId, setSwapNewJetskiId] = useState<string>("")
  const [swapNewHourStart, setSwapNewHourStart] = useState<string>("")
  const [swapNewFuelStart, setSwapNewFuelStart] = useState<string>("100")
  const [swapNewKmStart, setSwapNewKmStart] = useState<string>("0")

  // Manual Hour Meter Modal States (Khusus Status Armada)
  const [hmModalOpen, setHmModalOpen] = useState(false)
  const [selectedJetskiForHm, setSelectedJetskiForHm] = useState<Jetski | null>(null)
  const [manualHourMeter, setManualHourMeter] = useState<string>("")

  // Extend Form States
  const [extendMinutes, setExtendMinutes] = useState<number>(30)
  const [extendAmount, setExtendAmount] = useState<number>(750000)
  const [extendReason, setExtendReason] = useState<string>("Permintaan perpanjangan oleh customer")

  // Undo Check-In & Undo Check-Out Modal States
  const [undoCheckInModalOpen, setUndoCheckInModalOpen] = useState(false)
  const [undoCheckOutModalOpen, setUndoCheckOutModalOpen] = useState(false)
  const [selectedBookingForUndo, setSelectedBookingForUndo] = useState<Booking | null>(null)
  const [undoReasonPreset, setUndoReasonPreset] = useState<string>("")
  const [undoCustomReason, setUndoCustomReason] = useState<string>("")

  // 1. Muat Data Operasional Dinamis (Operations & Bookings) dan Master Data jika belum ada
  async function loadAllData(forceMaster = false) {
    setIsLoading(true)
    setError(null)

    try {
      const needMaster = forceMaster || jetskis.length === 0
      const [jetskiOps, parasailingOps, partnerOps, bookingList, masterData] = await Promise.all([
        getJetskiOperations(),
        getParasailingOperations(),
        getPartnerOperations().catch(() => [] as PartnerOperation[]),
        getBookings(),
        needMaster
          ? Promise.all([
              getJetskis().catch(() => [] as Jetski[]),
              getCaptains().catch(() => [] as Captain[]),
              getPilotDroneJetskis().catch(() => [] as PilotDroneJetski[]),
              getPilotDroneParasailings().catch(() => [] as PilotDroneParasailing[]),
            ])
          : Promise.resolve(null),
      ])

      const combinedOps = [
        ...(jetskiOps || []).map((o) => ({ ...o, service_type: "JETSKI" })),
        ...(parasailingOps || []).map((o) => ({ ...o, service_type: "PARASAILING" })),
        ...(partnerOps || []).map((o) => ({ ...o, service_type: "PARTNER" })),
      ] as any[]

      setOperations(combinedOps)
      setActiveBookings(bookingList || [])

      if (masterData) {
        const [jetskiList, capList, pdjList, pdpList] = masterData
        if (jetskiList && jetskiList.length > 0) setJetskis(jetskiList)
        if (capList && capList.length > 0) setCaptains(capList)
        if (pdjList && pdjList.length > 0) setPilotDroneJetskis(pdjList)
        if (pdpList && pdpList.length > 0) setPilotDroneParasailings(pdpList)
      }

      setLastUpdated(
        new Date().toLocaleTimeString("id-ID", {
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
        })
      )
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal memuat data operasional dari API."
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
      loadAllData()
    }
  }, [])

  const [checkInServiceFilter, setCheckInServiceFilter] = useState<"ALL" | "JETSKI" | "PARASAILING" | "PARTNER">(type)
  const [sailingServiceFilter, setSailingServiceFilter] = useState<"ALL" | "JETSKI" | "PARASAILING" | "PARTNER">(type)

  // Filter pending bookings that are ready for Check-In (status PAYMENT / LUNAS / DP siap berangkat)
  const pendingCheckInBookings = useMemo(() => {
    return activeBookings.filter((b) => {
      // Hanya tampilkan status selain COMPLETED / CANCELLED / DRAFT
      if (b.status === "COMPLETED" || b.status === "CANCELLED" || b.status === "DRAFT" || b.status === "UNSETTLED") return false

      const bookingOps = operations.filter(
        (op) => op.booking_id === b.booking_id && (op.status === "IN_USE" || op.status === "COMPLETED")
      )
      const existingJetskiOps = bookingOps.filter((op) => op.service_type === "JETSKI" || (!op.service_type && op.jetski_id)).length
      const existingParasailingOps = bookingOps.filter((op) => op.service_type === "PARASAILING").length
      const existingPartnerOps = bookingOps.filter((op) => op.service_type === "PARTNER").length

      const details = b.details || []
      const totalJetskiOrdered = details
        .filter((d) => d.item_type === "JETSKI")
        .reduce((sum, d) => sum + (d.quantity || 1), 0)
      const totalParasailingOrdered = details
        .filter((d) => d.item_type === "PARASAILING")
        .reduce((sum, d) => sum + (d.quantity || 1), 0)
      const totalPartnerOrdered = details
        .filter((d) => d.item_type === "WAHANA_PARTNER")
        .reduce((sum, d) => sum + (d.quantity || 1), 0)

      const remainingJetski = Math.max(0, totalJetskiOrdered - existingJetskiOps)
      const remainingParasailing = Math.max(0, totalParasailingOrdered - existingParasailingOps)
      const remainingPartner = Math.max(0, totalPartnerOrdered - existingPartnerOps)

      // Jika seluruh item telah ter-check-in / selesai, jangan tampilkan di antrean check-in
      if (remainingJetski === 0 && remainingParasailing === 0 && remainingPartner === 0) return false

      // Isolasi Halaman:
      // - Di Halaman Jetski: hanya tampil jika kuota Jetski masih tersisa
      if (type === "JETSKI" && remainingJetski === 0) return false
      // - Di Halaman Parasailing: hanya tampil jika kuota Parasailing masih tersisa
      if (type === "PARASAILING" && remainingParasailing === 0) return false
      // - Di Halaman Partner: hanya tampil jika kuota Wahana Partner masih tersisa
      if (type === "PARTNER" && remainingPartner === 0) return false

      // Hanya booking yang SUDAH LUNAS (PAID) atau CUSTOMER_PARTNER yang siap Check-In
      const payInfo = getBookingPaymentInfo(b)
      if (!payInfo.isEligibleForCheckIn) return false

      // Keyword filter
      if (bookingSearch.trim()) {
        const query = bookingSearch.toLowerCase()
        const matchNum = b.booking_number.toLowerCase().includes(query)
        const matchCust = b.customer?.customer_name?.toLowerCase().includes(query)
        return matchNum || matchCust
      }
      return true
    })
  }, [activeBookings, operations, bookingSearch, type])

  // Count pending check-in bookings per service
  const checkInJetskiCount = useMemo(() => {
    return pendingCheckInBookings.filter((b) => {
      const bookingOps = operations.filter(
        (op) => op.booking_id === b.booking_id && (op.status === "IN_USE" || op.status === "COMPLETED")
      )
      const existingJetskiOps = bookingOps.filter((op) => op.service_type === "JETSKI" || op.jetski_id).length
      const details = b.details || []
      const totalJetskiOrdered = details
        .filter((d) => d.item_type === "JETSKI")
        .reduce((sum, d) => sum + (d.quantity || 1), 0)
      return totalJetskiOrdered > existingJetskiOps
    }).length
  }, [pendingCheckInBookings, operations])

  const checkInParasailingCount = useMemo(() => {
    return pendingCheckInBookings.filter((b) => {
      const bookingOps = operations.filter(
        (op) => op.booking_id === b.booking_id && (op.status === "IN_USE" || op.status === "COMPLETED")
      )
      const existingParasailingOps = bookingOps.filter((op) => op.service_type === "PARASAILING").length
      const details = b.details || []
      const totalParasailingOrdered = details
        .filter((d) => d.item_type === "PARASAILING")
        .reduce((sum, d) => sum + (d.quantity || 1), 0)
      return totalParasailingOrdered > existingParasailingOps
    }).length
  }, [pendingCheckInBookings, operations])

  const checkInPartnerCount = useMemo(() => {
    return pendingCheckInBookings.filter((b) => {
      const bookingOps = operations.filter(
        (op) => op.booking_id === b.booking_id && (op.status === "IN_USE" || op.status === "COMPLETED")
      )
      const existingPartnerOps = bookingOps.filter((op) => op.service_type === "PARTNER").length
      const details = b.details || []
      const totalPartnerOrdered = details
        .filter((d) => d.item_type === "WAHANA_PARTNER")
        .reduce((sum, d) => sum + (d.quantity || 1), 0)
      return totalPartnerOrdered > existingPartnerOps
    }).length
  }, [pendingCheckInBookings, operations])

  // Filtered check-in bookings based on chosen sub-filter
  const displayedCheckInBookings = useMemo(() => {
    if (checkInServiceFilter === "ALL") return pendingCheckInBookings
    if (checkInServiceFilter === "JETSKI") {
      return pendingCheckInBookings.filter((b) => {
        const bookingOps = operations.filter(
          (op) => op.booking_id === b.booking_id && (op.status === "IN_USE" || op.status === "COMPLETED")
        )
        const existingJetskiOps = bookingOps.filter((op) => op.service_type === "JETSKI" || op.jetski_id).length
        const details = b.details || []
        const totalJetskiOrdered = details
          .filter((d) => d.item_type === "JETSKI")
          .reduce((sum, d) => sum + (d.quantity || 1), 0)
        return totalJetskiOrdered > existingJetskiOps
      })
    }
    if (checkInServiceFilter === "PARASAILING") {
      return pendingCheckInBookings.filter((b) => {
        const bookingOps = operations.filter(
          (op) => op.booking_id === b.booking_id && (op.status === "IN_USE" || op.status === "COMPLETED")
        )
        const existingParasailingOps = bookingOps.filter((op) => op.service_type === "PARASAILING").length
        const details = b.details || []
        const totalParasailingOrdered = details
          .filter((d) => d.item_type === "PARASAILING")
          .reduce((sum, d) => sum + (d.quantity || 1), 0)
        return totalParasailingOrdered > existingParasailingOps
      })
    }
    if (checkInServiceFilter === "PARTNER") {
      return pendingCheckInBookings.filter((b) => {
        const bookingOps = operations.filter(
          (op) => op.booking_id === b.booking_id && (op.status === "IN_USE" || op.status === "COMPLETED")
        )
        const existingPartnerOps = bookingOps.filter((op) => op.service_type === "PARTNER").length
        const details = b.details || []
        const totalPartnerOrdered = details
          .filter((d) => d.item_type === "WAHANA_PARTNER")
          .reduce((sum, d) => sum + (d.quantity || 1), 0)
        return totalPartnerOrdered > existingPartnerOps
      })
    }
    return pendingCheckInBookings
  }, [pendingCheckInBookings, checkInServiceFilter, operations])

  // Filter active sailing bookings (Sesi yang saat ini sedang berlayar di Danau Toba)
  const activeSailingBookings = useMemo(() => {
    const activeBookingIds = new Set(
      operations.filter((op) => op.status === "IN_USE" && op.booking_id).map((op) => op.booking_id)
    )

    return activeBookings.filter(
      (b) => activeBookingIds.has(b.booking_id) || b.status === "CHECKED_IN"
    )
  }, [activeBookings, operations])

  const sailingJetskiCount = useMemo(() => {
    return activeSailingBookings.filter((b) =>
      operations.some((op) => op.booking_id === b.booking_id && op.status === "IN_USE" && op.service_type === "JETSKI")
    ).length
  }, [activeSailingBookings, operations])

  const sailingParasailingCount = useMemo(() => {
    return activeSailingBookings.filter((b) =>
      operations.some((op) => op.booking_id === b.booking_id && op.status === "IN_USE" && op.service_type === "PARASAILING")
    ).length
  }, [activeSailingBookings, operations])

  const sailingPartnerCount = useMemo(() => {
    return activeSailingBookings.filter((b) =>
      operations.some((op) => op.booking_id === b.booking_id && op.status === "IN_USE" && op.service_type === "PARTNER")
    ).length
  }, [activeSailingBookings, operations])

  const displayedSailingBookings = useMemo(() => {
    if (sailingServiceFilter === "ALL") return activeSailingBookings
    if (sailingServiceFilter === "JETSKI") {
      return activeSailingBookings.filter((b) =>
        operations.some((op) => op.booking_id === b.booking_id && op.status === "IN_USE" && (op.service_type === "JETSKI" || (!op.service_type && op.jetski_id)))
      )
    }
    if (sailingServiceFilter === "PARASAILING") {
      return activeSailingBookings.filter((b) =>
        operations.some((op) => op.booking_id === b.booking_id && op.status === "IN_USE" && op.service_type === "PARASAILING")
      )
    }
    if (sailingServiceFilter === "PARTNER") {
      return activeSailingBookings.filter((b) =>
        operations.some((op) => op.booking_id === b.booking_id && op.status === "IN_USE" && op.service_type === "PARTNER")
      )
    }
    return activeSailingBookings
  }, [activeSailingBookings, sailingServiceFilter, operations])

  // Sesi yang baru selesai (Check-Out) pada hari ini (WIB) untuk mendukung fitur Undo Check-Out
  const completedTodayBookings = useMemo(() => {
    const todayWib = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Jakarta",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date())

    const completedBookingIdsToday = new Set(
      operations
        .filter((op) => {
          if (op.status !== "COMPLETED" || !op.booking_id) return false
          if (type === "JETSKI" && op.service_type !== "JETSKI" && !op.jetski_id) return false
          if (type === "PARASAILING" && op.service_type !== "PARASAILING") return false
          if (type === "PARTNER" && op.service_type !== "PARTNER") return false
          const refDateStr = op.check_out_time || op.check_in_time
          if (!refDateStr) return false
          const d = new Date(refDateStr)
          if (isNaN(d.getTime())) return false
          const opDateWib = new Intl.DateTimeFormat("en-CA", {
            timeZone: "Asia/Jakarta",
            year: "numeric",
            month: "2-digit",
            day: "2-digit",
          }).format(d)
          return opDateWib === todayWib
        })
        .map((op) => op.booking_id)
    )

    return activeBookings.filter(
      (b) =>
        b.status !== "CANCELLED" &&
        completedBookingIdsToday.has(b.booking_id) &&
        !operations.some((op) => op.booking_id === b.booking_id && op.status === "IN_USE")
    )
  }, [activeBookings, operations, type])

  // Count ready bookings that are PAID or have DP
  const readyPaidBookingsCount = useMemo(() => {
    return pendingCheckInBookings.filter(
      (b) => getBookingPaymentInfo(b).isEligibleForCheckIn
    ).length
  }, [pendingCheckInBookings])

  // Bookings that have checked-in or completed rental sessions, but still have remaining balance (DP only)
  const unsettledBookings = useMemo(() => {
    return activeBookings.filter((b) => {
      if (b.status === "CANCELLED" || b.status === "DRAFT") return false
      const payInfo = getBookingPaymentInfo(b)
      const hasUnpaidBalance = payInfo.status === "PARTIAL" && payInfo.balanceAmount > 0
      // Has started rental session
      const hasOperation = operations.some((op) => op.booking_id === b.booking_id) || b.status === "CHECKED_IN" || b.status === "COMPLETED" || b.status === "UNSETTLED"
      return hasUnpaidBalance && hasOperation
    })
  }, [activeBookings, operations])

  // Selected booking in modal (if any)
  const selectedBookingInModal = useMemo(() => {
    if (!checkInBookingId || checkInBookingId === "WALK_IN") return null
    return activeBookings.find((b) => String(b.booking_id) === checkInBookingId) || null
  }, [checkInBookingId, activeBookings])

  const selectedBookingPaymentInfo = useMemo(() => {
    if (!selectedBookingInModal) return null
    return getBookingPaymentInfo(selectedBookingInModal)
  }, [selectedBookingInModal])

  // Urutkan daftar armada jetski secara Menaik (Ascending) berdasarkan NAMA (jetski_name)
  // Contoh: Jetski 1, Jetski 2, ... Jetski 9, Jetski 10, ... Jetski 37
  const sortedJetskis = useMemo(() => {
    return [...jetskis].sort((a, b) => {
      const nameA = (a.jetski_name || "").trim()
      const nameB = (b.jetski_name || "").trim()
      return nameA.localeCompare(nameB, "id", { numeric: true, sensitivity: "base" })
    })
  }, [jetskis])

  // Summary counts
  const summary = useMemo(() => {
    const total = jetskis.length
    const inUse = jetskis.filter((j) => j.status === "IN_USE").length
    const available = jetskis.filter((j) => j.status === "AVAILABLE").length
    const maintenance = jetskis.filter((j) => j.status === "MAINTENANCE" || j.status === "OUT_OF_SERVICE").length
    return {
      total,
      inUse,
      available,
      maintenance,
      readyBookings: readyPaidBookingsCount,
      activeSailingCount: activeSailingBookings.length,
      unsettledCount: unsettledBookings.length,
    }
  }, [jetskis, readyPaidBookingsCount, activeSailingBookings.length, unsettledBookings])

  // Open Check-In Modal from a Booking
  function handleOpenCheckInBooking(booking: Booking) {
    const payInfo = getBookingPaymentInfo(booking)
    if (!payInfo.isEligibleForCheckIn) {
      toast.error(
        `Booking ${booking.booking_number} belum lunas (Sisa: ${formatRupiah(payInfo.balanceAmount)}). Tamu non-partner wajib menyelesaikan pelunasan di kasir sebelum dapat melakukan check-in.`
      )
      return
    }
    const details = booking.details || []
    const bookingOps = operations.filter(
      (op) => op.booking_id === booking.booking_id && (op.status === "IN_USE" || op.status === "COMPLETED")
    )
    const existingJetskiOpsCount = bookingOps.filter((op) => op.service_type === "JETSKI" || op.jetski_id).length
    const existingParasailingOpsCount = bookingOps.filter((op) => op.service_type === "PARASAILING").length
    const existingPartnerOpsCount = bookingOps.filter((op) => op.service_type === "PARTNER").length

    const alreadyCheckedInDetailIds = new Set(
      bookingOps.filter((op) => op.booking_detail_id).map((op) => op.booking_detail_id)
    )

    const totalJetskiOrdered = details
      .filter((d) => d.item_type === "JETSKI")
      .reduce((sum, d) => sum + (d.quantity || 1), 0)
    const totalParasailingOrdered = details
      .filter((d) => d.item_type === "PARASAILING")
      .reduce((sum, d) => sum + (d.quantity || 1), 0)
    const totalPartnerOrdered = details
      .filter((d) => d.item_type === "WAHANA_PARTNER")
      .reduce((sum, d) => sum + (d.quantity || 1), 0)

    const remainingJetskiCount = Math.max(0, totalJetskiOrdered - existingJetskiOpsCount)
    const remainingParasailingCount = Math.max(0, totalParasailingOrdered - existingParasailingOpsCount)
    const remainingPartnerCount = Math.max(0, totalPartnerOrdered - existingPartnerOpsCount)

    const jetskiDetails = remainingJetskiCount > 0
      ? details.filter(
        (d) => d.item_type === "JETSKI" && !alreadyCheckedInDetailIds.has(d.booking_detail_id)
      )
      : []
    const parasailingDetails = remainingParasailingCount > 0
      ? details.filter(
        (d) => d.item_type === "PARASAILING" && !alreadyCheckedInDetailIds.has(d.booking_detail_id)
      )
      : []
    const partnerDetails = remainingPartnerCount > 0
      ? details.filter(
        (d) => d.item_type === "WAHANA_PARTNER" && !alreadyCheckedInDetailIds.has(d.booking_detail_id)
      )
      : []
    const droneJetskiDetails = details.filter((d) => d.item_type === "DRONE_JETSKI")
    const droneParasailingDetails = details.filter((d) => d.item_type === "DRONE_PARASAILING")
    const legacyDroneDetails = details.filter((d) => d.item_type === "DRONE")

    // 1. Alokasi Jetski Fisik (Expand sesuai quantity per detail JETSKI yang belum check-in)
    const availableUnits = jetskis.filter((j) => j.status === "AVAILABLE")
    const jetskiSlots: CheckInUnitState[] = []
    let jetskiAllocIndex = 0

    if (remainingJetskiCount > 0 && jetskiDetails.length > 0) {
      jetskiDetails.forEach((d) => {
        const count = d.quantity || 1
        for (let q = 0; q < count; q++) {
          if (jetskiSlots.length < remainingJetskiCount) {
            const assignedJetski = availableUnits[jetskiAllocIndex] || jetskis[jetskiAllocIndex] || null
            jetskiSlots.push({
              bookingDetailId: d.booking_detail_id,
              jetskiId: assignedJetski ? String(assignedJetski.jetski_id) : "",
              fuelStart: "100",
              hourStart: String(assignedJetski?.hour_meter || 0),
              kmStart: "0",
              rateName: d.rate_name_snapshot || d.jetski_rate?.rate_name,
            })
            jetskiAllocIndex++
          }
        }
      })
    }

    // 2. Alokasi Parasailing (Slot untuk info jumlah parasailing yang belum check-in)
    const parasailingSlots: CheckInParasailingUnitState[] = []
    if (remainingParasailingCount > 0) {
      if (parasailingDetails.length > 0) {
        parasailingDetails.forEach((d) => {
          const count = d.quantity || 1
          for (let q = 0; q < count; q++) {
            if (parasailingSlots.length < remainingParasailingCount) {
              parasailingSlots.push({
                bookingDetailId: d.booking_detail_id,
                rateName: d.rate_name_snapshot || d.parasailing_rate?.rate_name,
              })
            }
          }
        })
      }
    }

    // 3. Alokasi Wahana Partner (Pihak Luar)
    const partnerSlots: CheckInPartnerUnitState[] = []
    if (remainingPartnerCount > 0 && partnerDetails.length > 0) {
      partnerDetails.forEach((d) => {
        const count = d.quantity || 1
        for (let q = 0; q < count; q++) {
          if (partnerSlots.length < remainingPartnerCount) {
            partnerSlots.push({
              bookingDetailId: d.booking_detail_id,
              partnerRateId: d.partner_rate_id || undefined,
              rateName: d.rate_name_snapshot || d.partner_rate?.rate_name || "Wahana Partner",
              notes: "",
            })
          }
        }
      })
    }

    // 4. Alokasi Drone (Bisa 1 atau Lebih Pilot Drone level Booking)
    // Opsi B:
    // - Drone Jetski: Hanya butuh penugasan Pilot jika ada order DRONE_JETSKI (atau legacy drone dengan jetski)
    // - Drone Parasailing: Selalu sediakan slot penugasan Pilot Drone Parasailing jika tamu memesan Parasailing (Free / Berbayar)
    let totalDroneJetskiOrdered = 0
    if (droneJetskiDetails.length > 0) {
      totalDroneJetskiOrdered = droneJetskiDetails.reduce((sum, d) => sum + (d.quantity || 1), 0)
    } else if (legacyDroneDetails.length > 0 && jetskiDetails.length > 0) {
      totalDroneJetskiOrdered = legacyDroneDetails.reduce((sum, d) => sum + (d.quantity || 1), 0)
    }

    let totalDroneParasailingOrdered = 0
    if (droneParasailingDetails.length > 0) {
      totalDroneParasailingOrdered = droneParasailingDetails.reduce((sum, d) => sum + (d.quantity || 1), 0)
    }

    const hasJetski = jetskiSlots.length > 0
    const hasParasailing = parasailingSlots.length > 0

    const isNeedDroneJetski = totalDroneJetskiOrdered > 0 && hasJetski
    // Setiap booking yang memiliki parasailing selalu memilih pilot drone parasailing (karena dianggap gratis / include)
    const isNeedDroneParasailing = hasParasailing

    const totalJetskiDroneUnits = isNeedDroneJetski ? totalDroneJetskiOrdered : 0
    const totalParasailingDroneUnits = isNeedDroneParasailing ? Math.max(totalDroneParasailingOrdered, 1) : 0

    setCheckInUnits(jetskiSlots)
    setCheckInParasailingUnits(parasailingSlots)
    setCheckInPartnerUnits(partnerSlots)
    setCheckInDroneSummary({ totalJetskiDroneUnits, totalParasailingDroneUnits })
    setCheckInBookingId(String(booking.booking_id))

    // Set Captain Jetski level booking (jika ada unit jetski)
    if (hasJetski) {
      const existingCaptainCrews = (booking.crews || [])
        .filter((c) => c.crew_role === "PILOT_JETSKI" && c.pilot_jetski)
        .map((c) => String(c.pilot_jetski?.captain_id))

      if (existingCaptainCrews.length > 0) {
        setCheckInCaptainIds(existingCaptainCrews)
      } else if ((booking as any).pilot_jetski_id) {
        setCheckInCaptainIds([String((booking as any).pilot_jetski_id)])
      } else if (captains.length > 0) {
        setCheckInCaptainIds([String(captains[0].captain_id)])
      } else {
        setCheckInCaptainIds([])
      }
    } else {
      setCheckInCaptainIds([])
    }

    // Set Pilot Drone Jetski level booking
    if (isNeedDroneJetski) {
      const existingPDJCrews = (booking.crews || [])
        .filter((c) => c.crew_role === "PILOT_DRONE_JETSKI" && c.pilot_drone_jetski)
        .map((c) => String(c.pilot_drone_jetski?.pilot_drone_jetski_id))

      if (existingPDJCrews.length > 0) {
        setCheckInPilotDroneJetskiIds(existingPDJCrews)
      } else if (pilotDroneJetskis.length > 0) {
        setCheckInPilotDroneJetskiIds([String(pilotDroneJetskis[0].pilot_drone_jetski_id)])
      } else {
        setCheckInPilotDroneJetskiIds([])
      }
    } else {
      setCheckInPilotDroneJetskiIds([])
    }

    // Set Pilot Drone Parasailing level booking
    if (isNeedDroneParasailing) {
      const existingPDPCrews = (booking.crews || [])
        .filter((c) => c.crew_role === "PILOT_DRONE_PARASAILING" && c.pilot_drone_parasailing_id)
        .map((c) => String(c.pilot_drone_parasailing_id))

      if (existingPDPCrews.length > 0) {
        setCheckInPilotDroneParasailingIds(existingPDPCrews)
      } else if (pilotDroneParasailings.length > 0) {
        setCheckInPilotDroneParasailingIds([String(pilotDroneParasailings[0].pilot_drone_parasailing_id)])
      } else {
        setCheckInPilotDroneParasailingIds([])
      }
    } else {
      setCheckInPilotDroneParasailingIds([])
    }

    if (type === "JETSKI") {
      setCheckInReleaseTarget("JETSKI")
    } else if (type === "PARASAILING") {
      setCheckInReleaseTarget("PARASAILING")
    } else if (type === "PARTNER") {
      setCheckInReleaseTarget("PARTNER")
    } else if (jetskiSlots.length > 0 && parasailingSlots.length === 0 && partnerSlots.length === 0) {
      setCheckInReleaseTarget("JETSKI")
    } else if (jetskiSlots.length === 0 && parasailingSlots.length > 0 && partnerSlots.length === 0) {
      setCheckInReleaseTarget("PARASAILING")
    } else if (jetskiSlots.length === 0 && parasailingSlots.length === 0 && partnerSlots.length > 0) {
      setCheckInReleaseTarget("PARTNER")
    } else {
      setCheckInReleaseTarget("ALL")
    }

    setActiveJetski(availableUnits[0] || jetskis[0] || null)
    setCheckInDateMismatchConfirmed(false)
    setCheckInDateMismatchReason("")
    setCheckInModalOpen(true)
  }

  // Toggle Status Armada Jetski (Available <-> Maintenance)
  async function handleToggleJetskiStatus(unit: Jetski, targetStatus: "AVAILABLE" | "MAINTENANCE") {
    try {
      await updateJetski(unit.jetski_id, {
        jetski_name: unit.jetski_name,
        registration_number: unit.registration_number || undefined,
        status: targetStatus,
        hour_meter: unit.hour_meter || 0,
        outlet_id: unit.outlet_id || null,
      })
      toast.success(
        `Status armada ${unit.jetski_code || unit.jetski_name} berhasil diubah menjadi ${targetStatus === "MAINTENANCE" ? "MAINTENANCE (Perawatan / Rusak)" : "AVAILABLE (Siap Berlayar)"
        }`
      )
      loadAllData()
    } catch (err: any) {
      toast.error(err.message || "Gagal memperbarui status armada.")
    }
  }

  // Open Update Hour Meter Modal (Manual Input by Operator)
  function handleOpenUpdateHourMeter(unit: Jetski) {
    setSelectedJetskiForHm(unit)
    setManualHourMeter(String(unit.hour_meter ?? 0))
    setHmModalOpen(true)
  }

  // Save Manual Hour Meter
  async function handleSaveManualHourMeter(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!selectedJetskiForHm) return
    const parsed = parseFloat(manualHourMeter)
    if (isNaN(parsed) || parsed < 0) {
      toast.error("Angka Hour Meter harus berupa bilangan positif.")
      return
    }

    setIsSubmitting(true)
    try {
      await updateJetski(selectedJetskiForHm.jetski_id, {
        jetski_name: selectedJetskiForHm.jetski_name,
        registration_number: selectedJetskiForHm.registration_number || undefined,
        status: selectedJetskiForHm.status,
        hour_meter: parsed,
        outlet_id: selectedJetskiForHm.outlet_id || null,
      })
      toast.success(`Hour meter ${selectedJetskiForHm.jetski_code || selectedJetskiForHm.jetski_name} berhasil diperbarui menjadi ${parsed} Jam.`)
      setHmModalOpen(false)
      loadAllData()
    } catch (err: any) {
      toast.error(err.message || "Gagal memperbarui hour meter armada.")
    } finally {
      setIsSubmitting(false)
    }
  }

  // Handle unit parameters change in Check-In modal
  function handleUnitJetskiChange(index: number, newJetskiId: string) {
    const found = jetskis.find((j) => String(j.jetski_id) === newJetskiId)
    setCheckInUnits((prev) => {
      const next = [...prev]
      next[index] = {
        ...next[index],
        jetskiId: newJetskiId,
        hourStart: String(found?.hour_meter || next[index].hourStart || 0),
      }
      return next
    })
  }

  function handleUnitParamChange(index: number, field: "fuelStart" | "hourStart" | "kmStart", value: string) {
    setCheckInUnits((prev) => {
      const next = [...prev]
      next[index] = {
        ...next[index],
        [field]: value,
      }
      return next
    })
  }

  // Open Check-Out Modal for a Booking (Booking-Centric Multi-Unit Check-Out)
  function handleOpenCheckOutBooking(booking: Booking) {
    setSelectedBookingForCheckOut(booking)
    setActiveOp(null)
    setActiveJetski(null)

    // Cari operations IN_USE untuk booking ini sesuai konteks halaman (Jetski / Parasailing / Partner)
    const relatedOps = operations.filter((op) => {
      if (op.booking_id !== booking.booking_id || op.status !== "IN_USE") return false
      if (type === "JETSKI") {
        return op.service_type === "JETSKI" || (!op.service_type && op.jetski_id)
      }
      if (type === "PARASAILING") {
        return op.service_type === "PARASAILING"
      }
      if (type === "PARTNER") {
        return op.service_type === "PARTNER"
      }
      return true
    })

    const slots: CheckOutUnitState[] = relatedOps.map((op) => {
      const isParasailing = op.service_type === "PARASAILING"
      const isPartner = op.service_type === "PARTNER"
      const jetski = op.jetski || (op.jetski_id ? jetskis.find((j) => j.jetski_id === op.jetski_id) : null)
      const baseHour = jetski?.hour_meter || op.hour_meter_start || 0

      return {
        operationId: op.jetski_operation_id || op.parasailing_operation_id || op.partner_operation_id || op.rental_operation_id,
        jetskiId: op.jetski_id ?? undefined,
        serviceType: op.service_type || (op.jetski_id ? "JETSKI" : "PARASAILING"),
        jetskiCode: isParasailing ? "PARASAILING" : isPartner ? "PARTNER" : (jetski?.jetski_code || `JSK-${op.jetski_id || ""}`),
        jetskiName: isParasailing ? "Wahana Parasailing" : isPartner ? (op.partner_rate?.rate_name || "Wahana Partner") : (jetski?.jetski_name || `Jetski #${op.jetski_id || ""}`),
        hourStart: op.hour_meter_start,
        hourEnd: String((baseHour + 0.5).toFixed(1)),
        fuelStart: op.fuel_level_start,
        fuelEnd: "75",
        kmStart: op.kilometer_start || 0,
        kmEnd: String((op.kilometer_start || 0) + 5),
        fuelAdded: "0",
        maintenanceNote: "",
      }
    })

    setCheckOutBookingUnits(slots)
    setCheckOutModalOpen(true)
  }

  // Open Check-Out Modal from a Single Unit (e.g. Walk-in or Fleet Card)
  function handleOpenCheckOutJetski(jetski: Jetski) {
    const op = operations.find((o) => o.jetski_id === jetski.jetski_id && o.status === "IN_USE")
    if (!op) {
      toast.error(`Armada ${jetski.jetski_code} tidak memiliki sesi rental aktif.`)
      return
    }

    // Jika armada terhubung dengan booking aktif, buka Check-Out Booking
    if (op.booking_id) {
      const parentBooking = activeBookings.find((b) => b.booking_id === op.booking_id)
      if (parentBooking) {
        handleOpenCheckOutBooking(parentBooking)
        return
      }
    }

    // Walk-in Single Check-Out
    setSelectedBookingForCheckOut(null)
    setActiveJetski(jetski)
    setActiveOp(op)

    const baseHour = jetski.hour_meter || op.hour_meter_start || 0
    setCheckOutBookingUnits([
      {
        operationId: op.jetski_operation_id || op.parasailing_operation_id || op.rental_operation_id,
        jetskiId: jetski.jetski_id,
        jetskiCode: jetski.jetski_code,
        jetskiName: jetski.jetski_name,
        hourStart: op.hour_meter_start,
        hourEnd: String((baseHour + 0.5).toFixed(1)),
        fuelStart: op.fuel_level_start,
        fuelEnd: "75",
        kmStart: op.kilometer_start || 0,
        kmEnd: String((op.kilometer_start || 0) + 5),
        fuelAdded: "0",
        maintenanceNote: "",
      },
    ])

    setCheckOutModalOpen(true)
  }

  // Handle unit param change in Check-Out modal
  function handleCheckOutUnitParamChange(
    index: number,
    field: keyof CheckOutUnitState,
    value: string
  ) {
    setCheckOutBookingUnits((prev) => {
      const next = [...prev]
      next[index] = {
        ...next[index],
        [field]: value,
      }
      return next
    })
  }

  // Open Extend Modal
  function handleOpenExtend(booking: Booking) {
    const op = operations.find((o) => o.booking_id === booking.booking_id && o.status === "IN_USE")
    setActiveOp(op ?? null)
    setActiveJetski(null)
    setExtendMinutes(30)
    setExtendAmount(750000)
    setExtendReason("Customer ingin melanjutkan trip")
    setExtendModalOpen(true)
  }

  // Submit Check-In (Multi-Unit & Multi-Crew Supported)
  async function handleSubmitCheckIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const shouldCheckInJetski = checkInReleaseTarget === "JETSKI" || checkInReleaseTarget === "ALL"
    const shouldCheckInParasailing = checkInReleaseTarget === "PARASAILING" || checkInReleaseTarget === "ALL"
    const shouldCheckInPartner = checkInReleaseTarget === "PARTNER" || checkInReleaseTarget === "ALL"

    // 1. Validasi Jetski jika targetnya Jetski
    if (shouldCheckInJetski && checkInUnits.length > 0) {
      for (let i = 0; i < checkInUnits.length; i++) {
        if (!checkInUnits[i].jetskiId) {
          toast.error(`Pilih armada jetski untuk Unit #${i + 1}.`)
          return
        }
      }

      if (checkInCaptainIds.length === 0) {
        toast.error("Wajib memilih minimal 1 Captain Jetski untuk memandu trip Jetski.")
        return
      }

      if (checkInDroneSummary.totalJetskiDroneUnits > 0 && checkInPilotDroneJetskiIds.length === 0) {
        toast.error("Wajib memilih minimal 1 Pilot Drone Jetski untuk dokumentasi Jetski.")
        return
      }

      // Validasi duplikasi pemilihan unit jetski
      const chosenIds = checkInUnits.map((u) => u.jetskiId)
      const uniqueIds = new Set(chosenIds)
      if (uniqueIds.size !== chosenIds.length) {
        toast.error("Unit jetski fisik yang dipilih tidak boleh sama/duplikat antar armada.")
        return
      }
    }

    // 2. Validasi Parasailing jika targetnya Parasailing
    if (shouldCheckInParasailing && checkInParasailingUnits.length > 0) {
      if (checkInDroneSummary.totalParasailingDroneUnits > 0 && checkInPilotDroneParasailingIds.length === 0) {
        toast.error("Wajib memilih minimal 1 Pilot Drone Parasailing untuk dokumentasi Parasailing.")
        return
      }
    }

    const isBooking = checkInBookingId && checkInBookingId !== "WALK_IN"

    // Enforce payment validation for booking
    if (isBooking && selectedBookingInModal) {
      const payInfo = getBookingPaymentInfo(selectedBookingInModal)
      if (!payInfo.isEligibleForCheckIn) {
        toast.error(`Booking ${selectedBookingInModal.booking_number} belum memiliki pembayaran. Wajib membayar DP/Lunas di kasir terlebih dahulu.`)
        return
      }
      const bookingDateOnly = (selectedBookingInModal.booking_date || "").slice(0, 10)
      const todayWib = getTodayWibDateString()
      if (bookingDateOnly && bookingDateOnly !== todayWib && !checkInDateMismatchConfirmed) {
        toast.error(`Tanggal reservasi ini adalah ${formatWibDate(bookingDateOnly)}, bukan hari ini. Centang konfirmasi beda tanggal terlebih dahulu untuk melanjutkan.`)
        return
      }
    }

    const bookingDateOnlyForMismatch = selectedBookingInModal ? (selectedBookingInModal.booking_date || "").slice(0, 10) : ""
    const isDateMismatchNow = Boolean(bookingDateOnlyForMismatch && bookingDateOnlyForMismatch !== getTodayWibDateString())
    const mismatchReasonToSend = isDateMismatchNow
      ? (checkInDateMismatchReason.trim() || `Konfirmasi petugas: Check-In pada ${getTodayWibDateString()} untuk jadwal ${bookingDateOnlyForMismatch}`)
      : undefined

    setIsSubmitting(true)
    try {
      const parsedCaptainIDs = checkInCaptainIds.map(Number).filter((n) => !isNaN(n) && n > 0)
      const parsedPDJIDs = checkInPilotDroneJetskiIds.map(Number).filter((n) => !isNaN(n) && n > 0)
      const parsedPDPIDs = checkInPilotDroneParasailingIds.map(Number).filter((n) => !isNaN(n) && n > 0)

      const unitsPayload = shouldCheckInJetski && checkInUnits.length > 0
        ? checkInUnits.map((u, idx) => ({
          booking_detail_id: u.bookingDetailId,
          jetski_id: Number(u.jetskiId),
          pilot_jetski_id: parsedCaptainIDs[idx % parsedCaptainIDs.length],
          fuel_level_start: Number(u.fuelStart) || 100,
          kilometer_start: Number(u.kmStart) || 0,
          hour_meter_start: Number(u.hourStart) || 0,
        }))
        : []

      const parasailingUnitsPayload = shouldCheckInParasailing && checkInParasailingUnits.length > 0
        ? checkInParasailingUnits.map((p) => ({
          booking_detail_id: p.bookingDetailId,
          pilot_parasailing_id: parsedPDPIDs.length > 0 ? parsedPDPIDs[0] : undefined,
        }))
        : []

      if (shouldCheckInJetski && unitsPayload.length > 0) {
        await checkInJetski({
          booking_id: Number(checkInBookingId),
          start_time: new Date().toISOString(),
          pilot_jetski_ids: parsedCaptainIDs,
          pilot_jetski_id: parsedCaptainIDs[0],
          pilot_drone_jetski_ids: parsedPDJIDs,
          pilot_drone_jetski_id: parsedPDJIDs[0],
          units: unitsPayload,
          confirm_date_mismatch: isDateMismatchNow || undefined,
          date_mismatch_reason: mismatchReasonToSend,
        })
      }

      if (shouldCheckInParasailing && parasailingUnitsPayload.length > 0) {
        await checkInParasailing({
          booking_id: Number(checkInBookingId),
          start_time: new Date().toISOString(),
          pilot_parasailing_ids: parsedPDPIDs,
          pilot_parasailing_id: parsedPDPIDs[0],
          pilot_drone_parasailing_ids: checkInDroneSummary.totalParasailingDroneUnits > 0 ? parsedPDPIDs : [],
          pilot_drone_parasailing_id: checkInDroneSummary.totalParasailingDroneUnits > 0 && parsedPDPIDs.length > 0 ? parsedPDPIDs[0] : undefined,
          units: parasailingUnitsPayload,
          confirm_date_mismatch: isDateMismatchNow || undefined,
          date_mismatch_reason: mismatchReasonToSend,
        })
      }

      if (shouldCheckInPartner && checkInPartnerUnits.length > 0) {
        await checkInPartner({
          booking_id: Number(checkInBookingId),
          start_time: new Date().toISOString(),
          units: checkInPartnerUnits.map((pu) => ({
            booking_detail_id: pu.bookingDetailId,
            partner_rate_id: pu.partnerRateId,
            notes: pu.notes || undefined,
          })),
          confirm_date_mismatch: isDateMismatchNow || undefined,
          date_mismatch_reason: mismatchReasonToSend,
        })
      }

      const totalReleased = unitsPayload.length + parasailingUnitsPayload.length + (shouldCheckInPartner ? checkInPartnerUnits.length : 0)
      toast.success(`Check-In berhasil! Sebanyak ${totalReleased} item layanan kini berstatus IN USE.`)
      setCheckInModalOpen(false)
      loadAllData()
    } catch (err: any) {
      toast.error(err.message || "Gagal melakukan Check-In rental")
    } finally {
      setIsSubmitting(false)
    }
  }





  // Submit Check-Out (Booking-Centric & Multi-Unit Supported)
  async function handleSubmitCheckOut(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedBookingForCheckOut && checkOutBookingUnits.length === 0) {
      toast.error("Tidak ada data armada yang akan di-check-out.")
      return
    }

    setIsSubmitting(true)
    try {
      const jetskiUnits = checkOutBookingUnits.filter(u => u.serviceType === "JETSKI" || u.jetskiId)
      const parasailingUnits = checkOutBookingUnits.filter(u => u.serviceType === "PARASAILING" && !u.jetskiId)
      const partnerUnits = checkOutBookingUnits.filter(u => u.serviceType === "PARTNER")

      if (selectedBookingForCheckOut) {
        if (jetskiUnits.length > 0) {
          const jetskiPayload = jetskiUnits.map((u) => ({
            jetski_operation_id: u.operationId!,
            fuel_level_end: Number(u.fuelEnd) || u.fuelStart || 75,
            kilometer_end: Number(u.kmEnd) || u.kmStart || 0,
            fuel_added: Number(u.fuelAdded) || 0,
            maintenance_note: u.maintenanceNote || undefined,
          }))

          await checkOutJetski({
            booking_id: selectedBookingForCheckOut.booking_id,
            end_time: new Date().toISOString(),
            units: jetskiPayload,
          })
        }

        if (parasailingUnits.length > 0) {
          for (const u of parasailingUnits) {
            await checkOutParasailing({
              booking_id: selectedBookingForCheckOut.booking_id,
              end_time: new Date().toISOString(),
              parasailing_operation_id: u.operationId,
            })
          }
        }

        if (partnerUnits.length > 0) {
          await checkOutPartner({
            booking_id: selectedBookingForCheckOut.booking_id,
            end_time: new Date().toISOString(),
            units: partnerUnits.map((u) => ({
              partner_operation_id: u.operationId,
              notes: u.maintenanceNote || undefined,
            })),
          })
        }

        const payInfo = getBookingPaymentInfo(selectedBookingForCheckOut)
        if (payInfo.balanceAmount > 0) {
          toast.warning(
            `Check-Out Berhasil! Tamu ${selectedBookingForCheckOut.customer?.customer_name || ""} memiliki SISA PELUNASAN ${formatRupiah(payInfo.balanceAmount)}. Arahkan tamu ke kasir.`,
            { duration: 9000 }
          )
        } else {
          toast.success(`Check-Out Berhasil! Sesi booking ${selectedBookingForCheckOut.booking_number} telah selesai.`)
        }
      } else {
        // Single Walk-in Check-Out (Fallback kalau bukan booking based)
        const u = checkOutBookingUnits[0]
        if (u.serviceType === "JETSKI" || u.jetskiId) {
          await checkOutJetski({
            end_time: new Date().toISOString(),
            units: [{
              jetski_operation_id: u.operationId!,
              fuel_level_end: Number(u.fuelEnd) || 0,
              kilometer_end: Number(u.kmEnd) || 0,
              fuel_added: Number(u.fuelAdded) || 0,
              maintenance_note: u.maintenanceNote || undefined,
            }]
          })
          toast.success(`Check-Out unit ${u.jetskiCode} berhasil selesai.`)
        } else if (u.serviceType === "PARASAILING") {
          await checkOutParasailing({
            end_time: new Date().toISOString(),
            parasailing_operation_id: u.operationId,
          })
          toast.success(`Check-Out parasailing berhasil selesai.`)
        } else if (u.serviceType === "PARTNER") {
          await checkOutPartner({
            end_time: new Date().toISOString(),
            partner_operation_id: u.operationId,
            notes: u.maintenanceNote || undefined,
          })
          toast.success(`Check-Out wahana partner berhasil selesai.`)
        }
      }

      setCheckOutModalOpen(false)
      loadAllData()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal menyelesaikan check-out rental."
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Open Swap Modal (Ganti Unit Rusak / Bermasalah)
  function handleOpenSwapUnit(op: any) {
    setSwapTargetOp(op)
    setSwapOldHourEnd(String(op.hour_meter_start || 0))
    setSwapOldFuelEnd(String(Math.max(10, op.fuel_level_start - 15)))
    setSwapOldKmEnd(String((op.kilometer_start || 0) + 2))
    setSwapOldFuelAdded("0")
    setSwapDamageReason("Kendala mesin / unit mogok di perairan")

    // Cari armada available pertama untuk replacement
    const readyJetski = jetskis.find((j) => j.status === "AVAILABLE" && j.jetski_id !== op.jetski_id)
    if (readyJetski) {
      setSwapNewJetskiId(String(readyJetski.jetski_id))
      setSwapNewHourStart(String(readyJetski.hour_meter || 0))
    } else {
      setSwapNewJetskiId("")
      setSwapNewHourStart("0")
    }
    setSwapNewFuelStart("100")
    setSwapNewKmStart("0")

    setSwapModalOpen(true)
  }

  // Submit Swap Unit
  async function handleSubmitSwap(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!swapTargetOp) {
      toast.error("Data sesi armada yang akan diganti tidak ditemukan.")
      return
    }

    if (!swapNewJetskiId) {
      toast.error("Pilih armada jetski pengganti yang tersedia (AVAILABLE).")
      return
    }

    if (!swapDamageReason.trim()) {
      toast.error("Alasan kerusakan / kendala unit wajib diisi.")
      return
    }

    setIsSubmitting(true)
    try {
      await swapJetski({
        jetski_operation_id: swapTargetOp.jetski_operation_id || swapTargetOp.rental_operation_id,
        old_fuel_level_end: Number(swapOldFuelEnd) || 0,
        old_kilometer_end: Number(swapOldKmEnd) || 0,
        old_fuel_added: Number(swapOldFuelAdded) || 0,
        damage_reason: swapDamageReason.trim(),
        new_jetski_id: Number(swapNewJetskiId),
        new_fuel_level_start: Number(swapNewFuelStart) || 100,
        new_kilometer_start: Number(swapNewKmStart) || 0,
      })

      toast.success("Penggantian unit berhasil! Unit lama berstatus MAINTENANCE dan unit baru siap berlayar.")
      setSwapModalOpen(false)
      loadAllData()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal melakukan penggantian unit jetski."
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Submit Extend
  async function handleSubmitExtend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!activeOp?.booking_id) {
      toast.error("Perpanjangan sewa hanya dapat dilakukan pada rental yang terhubung dengan Booking.")
      return
    }

    setIsSubmitting(true)
    try {
      const currentEnd = new Date(activeOp.booking?.end_time || activeOp.start_time)
      const newEndTime = new Date(currentEnd.getTime() + extendMinutes * 60 * 1000).toISOString()

      await extendBooking({
        booking_id: activeOp.booking_id,
        new_end_time: newEndTime,
        additional_duration_minutes: extendMinutes,
        additional_amount: extendAmount,
        reason: extendReason,
      })

      toast.success("Perpanjangan durasi sewa berhasil dicatat!")
      setExtendModalOpen(false)
      loadAllData()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal memperpanjang durasi sewa."
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  const effectiveUndoReason =
    undoReasonPreset === "LAINNYA"
      ? undoCustomReason.trim()
      : undoCustomReason.trim()
        ? `${undoReasonPreset} — ${undoCustomReason.trim()}`
        : undoReasonPreset.trim()
  const isUndoReasonValid = effectiveUndoReason.length >= 3

  // Buka Modal Konfirmasi Batal Check-In
  function handleOpenUndoCheckIn(booking: Booking) {
    setSelectedBookingForUndo(booking)
    setUndoReasonPreset("Salah klik booking / unit oleh petugas")
    setUndoCustomReason("")
    setUndoCheckInModalOpen(true)
  }

  // Eksekusi Batal Check-In
  async function handleSubmitUndoCheckIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedBookingForUndo) return

    const finalReason =
      undoReasonPreset === "LAINNYA"
        ? undoCustomReason.trim()
        : undoCustomReason.trim()
          ? `${undoReasonPreset} — ${undoCustomReason.trim()}`
          : undoReasonPreset.trim()

    if (finalReason.length < 3) {
      toast.error("Alasan pembatalan check-in wajib diisi (minimal 3 karakter).")
      return
    }

    setIsSubmitting(true)
    try {
      await undoCheckInOperation({
        booking_id: selectedBookingForUndo.booking_id,
        service_type: type,
        reason: finalReason,
      })

      toast.success(
        `Check-in untuk booking ${selectedBookingForUndo.booking_number.slice(-7)} berhasil dibatalkan!`,
        { description: "Armada telah dikembalikan ke status Available dan booking kembali ke antrean." }
      )
      setUndoCheckInModalOpen(false)
      setSelectedBookingForUndo(null)
      loadAllData()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal membatalkan check-in."
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Buka Modal Konfirmasi Batal Check-Out
  function handleOpenUndoCheckOut(booking: Booking) {
    setSelectedBookingForUndo(booking)
    setUndoReasonPreset("Salah klik unit / booking saat check-out")
    setUndoCustomReason("")
    setUndoCheckOutModalOpen(true)
  }

  // Eksekusi Batal Check-Out
  async function handleSubmitUndoCheckOut(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!selectedBookingForUndo) return

    const finalReason =
      undoReasonPreset === "LAINNYA"
        ? undoCustomReason.trim()
        : undoCustomReason.trim()
          ? `${undoReasonPreset} — ${undoCustomReason.trim()}`
          : undoReasonPreset.trim()

    if (finalReason.length < 3) {
      toast.error("Alasan pembatalan check-out wajib diisi (minimal 3 karakter).")
      return
    }

    setIsSubmitting(true)
    try {
      await undoCheckOutOperation({
        booking_id: selectedBookingForUndo.booking_id,
        service_type: type,
        reason: finalReason,
      })

      toast.success(
        `Check-out untuk booking ${selectedBookingForUndo.booking_number.slice(-7)} berhasil dibatalkan!`,
        { description: "Sesi operasional kembali aktif (IN_USE) dan metrik armada siap dikoreksi." }
      )
      setUndoCheckOutModalOpen(false)
      setSelectedBookingForUndo(null)
      loadAllData()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal membatalkan check-out."
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Definisi Kolom Tabel Antrean Booking (Mode Tabel)
  const antreanColumns: ColumnDef<Booking>[] = [
    {
      key: "booking_number",
      header: "No. Booking",
      cell: (b) => (
        <span className="font-semibold text-primary font-mono text-xs">
          {b.booking_number ? b.booking_number.slice(-7) : "-"}
        </span>
      ),
    },
    {
      key: "customer",
      header: "Nama Tamu",
      cell: (b) => (
        <div>
          <p className="font-medium text-foreground text-xs">{b.customer?.customer_name || "Tamu Walk-in"}</p>
          {b.customer?.phone_number ? (
            <p className="text-[11px] text-muted-foreground font-mono mt-0.5">{b.customer.phone_number}</p>
          ) : null}
        </div>
      ),
    },
    {
      key: "services",
      header: "Paket / Wahana Dipesan",
      cell: (b) => {
        const bookingOps = operations.filter(
          (op) => op.booking_id === b.booking_id && (op.status === "IN_USE" || op.status === "COMPLETED")
        )
        const existingJetskiOps = bookingOps.filter((op) => op.service_type === "JETSKI" || (!op.service_type && op.jetski_id)).length
        const existingParasailingOps = bookingOps.filter((op) => op.service_type === "PARASAILING").length
        const existingPartnerOps = bookingOps.filter((op) => op.service_type === "PARTNER").length

        const details = b.details || []
        const totalJetskiOrdered = details
          .filter((d) => d.item_type === "JETSKI")
          .reduce((sum, d) => sum + (d.quantity || 1), 0)
        const totalParasailingOrdered = details
          .filter((d) => d.item_type === "PARASAILING")
          .reduce((sum, d) => sum + (d.quantity || 1), 0)
        const totalPartnerOrdered = details
          .filter((d) => d.item_type === "WAHANA_PARTNER")
          .reduce((sum, d) => sum + (d.quantity || 1), 0)

        const remainingJetski = Math.max(0, totalJetskiOrdered - existingJetskiOps)
        const remainingParasailing = Math.max(0, totalParasailingOrdered - existingParasailingOps)
        const remainingPartner = Math.max(0, totalPartnerOrdered - existingPartnerOps)

        const showJetski = (type === "ALL" || type === "JETSKI") && remainingJetski > 0
        const showParasailing = (type === "ALL" || type === "PARASAILING") && remainingParasailing > 0
        const showPartner = (type === "ALL" || type === "PARTNER") && remainingPartner > 0
        const showDroneJetski = (type === "ALL" || type === "JETSKI") && details.some((d) => d.item_type === "DRONE_JETSKI" || (d.item_type === "DRONE" && remainingJetski > 0))
        const showDroneParasailing = (type === "ALL" || type === "PARASAILING") && details.some((d) => d.item_type === "DRONE_PARASAILING" || (d.item_type === "DRONE" && remainingParasailing > 0))

        return (
          <div className="flex items-center gap-1.5 flex-wrap">
            {showJetski ? (
              <Badge variant="jetski" size="sm">
                <Waves className="size-3 mr-1" />
                <span>{remainingJetski} Jetski</span>
              </Badge>
            ) : null}
            {showParasailing ? (
              <Badge variant="parasailing" size="sm">
                <Parachute className="size-3 mr-1" />
                <span>{remainingParasailing} Parasailing</span>
              </Badge>
            ) : null}
            {showPartner ? (
              <Badge variant="outline" size="sm" className="border-teal-500/40 text-teal-700 dark:text-teal-300 bg-teal-500/10">
                <Handshake className="size-3 mr-1" />
                <span>{remainingPartner} Wahana Partner</span>
              </Badge>
            ) : null}
            {showDroneJetski ? (
              <Badge variant="drone" size="sm">
                <AirplaneTilt className="size-3 mr-1" />
                <span>Drone</span>
              </Badge>
            ) : null}
            {showDroneParasailing ? (
              <Badge variant="outline" size="sm" className="border-sky-500/40 text-sky-600 bg-sky-500/10">
                <AirplaneTilt className="size-3 mr-1" />
                <span>Drone</span>
              </Badge>
            ) : null}
          </div>
        )
      },
    },
    {
      key: "schedule",
      header: "Jadwal & Durasi",
      cell: (b) => (
        <div>
          <div className="flex items-center gap-1 text-xs">
            <Clock className="size-3.5 text-muted-foreground" />
            <span>
              {formatWibTime(b.start_time)} - {formatWibTime(b.end_time)}
            </span>
          </div>
          <p className="text-[11px] text-muted-foreground font-semibold mt-0.5">
            {formatWibDate(b.start_time || b.booking_date)}
          </p>
        </div>
      ),
    },
    {
      key: "action",
      header: "Aksi Pelepasan",
      align: "right",
      cell: (b) => (
        <div className="flex items-center justify-end gap-1.5">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setSelectedBookingForDetail(b)
              setDetailModalOpen(true)
            }}
            className="border-border text-foreground hover:bg-muted font-semibold gap-1 text-xs h-8"
            title="Lihat detail lengkap reservasi & operasional"
          >
            <Eye className="size-3.5 text-muted-foreground" />
            <span>Detail</span>
          </Button>
          <PermissionGate permission="OPERATION_EXECUTE">
            <Button
              size="sm"
              onClick={() => handleOpenCheckInBooking(b)}
              className="font-semibold gap-1.5 shadow-xs text-xs h-8"
            >
              <NavigationArrow className="size-3.5" /> Check-In
            </Button>
          </PermissionGate>
        </div>
      ),
    },
  ]

  // Definisi Kolom Tabel Sesi Aktif Berlayar / Terbang (Mode Tabel)
  const sailingColumns: ColumnDef<Booking>[] = [
    {
      key: "booking_number",
      header: "No. Booking",
      cell: (b) => (
        <span className="font-semibold text-primary font-mono text-xs">
          {b.booking_number ? b.booking_number.slice(-7) : "-"}
        </span>
      ),
    },
    {
      key: "customer",
      header: "Nama Tamu",
      cell: (b) => (
        <div>
          <p className="font-medium text-foreground text-xs">{b.customer?.customer_name || "Tamu"}</p>
          {b.customer?.phone_number ? (
            <p className="text-[11px] text-muted-foreground font-mono mt-0.5">{b.customer.phone_number}</p>
          ) : null}
        </div>
      ),
    },
    {
      key: "services",
      header: "Layanan Aktif",
      cell: (b) => {
        const bOps = operations.filter((op) => op.booking_id === b.booking_id && op.status === "IN_USE")
        const jetskiOpsCount = bOps.filter((op) => op.service_type === "JETSKI" || (!op.service_type && op.jetski_id)).length
        const parasailingOpsCount = bOps.filter((op) => op.service_type === "PARASAILING").length
        const partnerOpsCount = bOps.filter((op) => op.service_type === "PARTNER").length

        const showJetski = (type === "ALL" || type === "JETSKI") && jetskiOpsCount > 0
        const showParasailing = (type === "ALL" || type === "PARASAILING") && parasailingOpsCount > 0
        const showPartner = (type === "ALL" || type === "PARTNER") && partnerOpsCount > 0

        return (
          <div className="flex items-center gap-1.5 flex-wrap">
            {showJetski ? (
              <Badge variant="jetski" size="sm">
                <Waves className="size-3 mr-1" />
                <span>{jetskiOpsCount} Jetski</span>
              </Badge>
            ) : null}
            {showParasailing ? (
              <Badge variant="parasailing" size="sm">
                <Parachute className="size-3 mr-1" />
                <span>{parasailingOpsCount} Parasailing</span>
              </Badge>
            ) : null}
            {showPartner ? (
              <Badge variant="outline" size="sm" className="border-teal-500/40 text-teal-700 dark:text-teal-300 bg-teal-500/10">
                <Handshake className="size-3 mr-1" />
                <span>{partnerOpsCount} Wahana Partner</span>
              </Badge>
            ) : null}
          </div>
        )
      },
    },
    {
      key: "schedule",
      header: "Waktu Mulai",
      cell: (b) => {
        const bOps = operations.filter((op) => op.booking_id === b.booking_id && op.status === "IN_USE")
        return (
          <div>
            <div className="flex items-center gap-1 text-xs">
              <Clock className="size-3.5 text-muted-foreground" />
              <span>Sesi Berjalan</span>
            </div>
            {bOps[0]?.start_time ? (
              <p className="text-[11px] text-muted-foreground font-medium mt-0.5">
                Mulai: {formatWibTime(bOps[0].start_time)}
              </p>
            ) : null}
          </div>
        )
      },
    },
    {
      key: "action",
      header: "Aksi Operasional",
      align: "right",
      cell: (b) => (
        <div className="flex items-center justify-end gap-1.5">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setSelectedBookingForDetail(b)
              setDetailModalOpen(true)
            }}
            className="border-border text-foreground hover:bg-muted font-semibold gap-1 text-xs h-8"
            title="Lihat detail lengkap reservasi & operasional"
          >
            <Eye className="size-3.5 text-muted-foreground" />
            <span>Detail</span>
          </Button>
          <PermissionGate permission="OPERATION_EXECUTE">
            <Button
              size="sm"
              variant="outline"
              onClick={() => handleOpenUndoCheckIn(b)}
              className="border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 font-semibold gap-1 text-xs h-8 cursor-pointer"
              title="Batalkan Check-In & kembalikan unit ke Available"
            >
              <ArrowCounterClockwise className="size-3.5" />
              <span>Batal Check-In</span>
            </Button>
            <Button
              size="sm"
              onClick={() => handleOpenCheckOutBooking(b)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-1 text-xs h-8 cursor-pointer"
            >
              <CheckCircle className="size-3.5" /> Check-Out
            </Button>
          </PermissionGate>
        </div>
      ),
    },
  ]

  const armadaColumns: ColumnDef<Jetski>[] = [
    {
      key: "jetski_name",
      header: "Unit Jetski",
      cell: (unit) => (
        <div className="flex items-center gap-2.5">
          <div className="size-8 rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400 flex items-center justify-center shrink-0">
            <Waves className="size-4" />
          </div>
          <div>
            <p className="font-bold text-foreground text-sm">{unit.jetski_name}</p>
            <p className="font-mono text-[11px] text-muted-foreground">{unit.jetski_code}</p>
          </div>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status Armada",
      cell: (unit) => (
        <Badge className={cn("border-none", getStatusBadgeClass(unit.status))}>
          {unit.status}
        </Badge>
      ),
    },
    {
      key: "customer",
      header: "Tamu / Penggunaan",
      cell: (unit) => {
        const op = operations.find((o) => o.jetski_id === unit.jetski_id && o.status === "IN_USE")
        const isAvailable = unit.status === "AVAILABLE"
        const isMaintenance = unit.status === "MAINTENANCE" || unit.status === "OUT_OF_SERVICE"
        const matchBooking = activeBookings.find(
          (b) =>
            b.status !== "COMPLETED" &&
            b.status !== "UNSETTLED" &&
            b.status !== "CANCELLED" &&
            b.details?.some((d) => d.jetski?.jetski_id === unit.jetski_id)
        )
        const customerName =
          op?.customer?.customer_name ||
          op?.booking?.customer?.customer_name ||
          matchBooking?.customer?.customer_name ||
          (isAvailable
            ? "Siap Digunakan"
            : isMaintenance
              ? "Dalam Perawatan"
              : "Customer Walk-in")

        return (
          <span
            className={cn(
              "text-xs font-semibold truncate",
              isAvailable
                ? "text-emerald-600 dark:text-emerald-400"
                : isMaintenance
                  ? "text-rose-500"
                  : "text-foreground"
            )}
          >
            {customerName}
          </span>
        )
      },
    },
    {
      key: "hour_meter",
      header: "Hour Meter & Waktu",
      cell: (unit) => {
        const op = operations.find((o) => o.jetski_id === unit.jetski_id && o.status === "IN_USE")
        return (
          <div className="flex items-center gap-2 text-xs">
            <div className="space-y-0.5">
              <p className="font-mono font-medium text-foreground">{unit.hour_meter} Jam</p>
              {op?.start_time ? (
                <p className="text-[11px] text-muted-foreground">
                  Mulai: {new Date(op.start_time).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
                </p>
              ) : null}
            </div>
            <PermissionGate permission="OPERATION_EXECUTE">
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleOpenUpdateHourMeter(unit)}
                className="h-7 px-2 text-[11px] gap-1 border-border/80 text-muted-foreground hover:text-foreground cursor-pointer"
                title="Input / Update Jam Mesin Manual"
              >
                <Gauge className="size-3 text-orange-500" />
                <span>Ubah HM</span>
              </Button>
            </PermissionGate>
          </div>
        )
      },
    },
    {
      key: "action",
      header: "Aksi Armada",
      align: "right",
      cell: (unit) => {
        const op = operations.find((o) => o.jetski_id === unit.jetski_id && o.status === "IN_USE")
        const isAvailable = unit.status === "AVAILABLE"
        const isInUse = unit.status === "IN_USE"

        return (
          <div className="flex items-center justify-end gap-1.5">
            <PermissionGate permission="OPERATION_EXECUTE">
              {isInUse ? (
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    onClick={() => handleOpenCheckOutJetski(unit)}
                    className="bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold h-8"
                  >
                    Check-Out
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => op && handleOpenSwapUnit(op)}
                    className="text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white gap-1 h-8"
                  >
                    <Wrench className="size-3.5" /> Ganti Unit
                  </Button>
                </div>
              ) : isAvailable ? (
                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    onClick={() => handleOpenUpdateHourMeter(unit)}
                    className="bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold h-8 gap-1 shadow-xs cursor-pointer"
                  >
                    <Gauge className="size-3.5" /> Ubah Hour Meter
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => handleToggleJetskiStatus(unit, "MAINTENANCE")}
                    className="text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white gap-1 h-8 shadow-xs cursor-pointer"
                  >
                    <Wrench className="size-3.5" /> Set Rusak/Maintenance
                  </Button>
                </div>
              ) : (
                <Button
                  size="sm"
                  onClick={() => handleToggleJetskiStatus(unit, "AVAILABLE")}
                  className="text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white gap-1 h-8 shadow-xs cursor-pointer"
                >
                  <CheckCircle className="size-3.5" /> Set Siap Berlayar
                </Button>
              )}
            </PermissionGate>
          </div>
        )
      },
    },
  ]

  const pageHeaderInfo = useMemo(() => {
    if (type === "JETSKI") {
      if (currentTab === "antrean") {
        return {
          category: "OPERASIONAL JETSKI",
          title: "Antrean Safari Jetski",
          description: "Pusat antrean check-in tiket dan pelepasan armada Safari Jetski.",
        }
      }
      if (currentTab === "sesi-aktif") {
        return {
          category: "OPERASIONAL JETSKI",
          title: "Sesi Jetski Aktif",
          description: "Monitoring armada Jetski yang sedang berlayar di Danau Toba dan penyelesaian sewa.",
        }
      }
      if (currentTab === "armada") {
        return {
          category: "OPERASIONAL JETSKI",
          title: "Status Armada Jetski",
          description: "Kesiapan unit fisik jetski, jam mesin (hour meter), dan status perawatan armada.",
        }
      }
      return {
        category: "OPERASIONAL JETSKI",
        title: "Operasional Jetski",
        description: "Pusat pelepasan armada Jetski, kontrol sesi berlayar aktif, pencatatan hour meter & BBM, dan pergantian unit rusak (Swap Jetski).",
      }
    }

    if (type === "PARASAILING") {
      if (currentTab === "antrean") {
        return {
          category: "OPERASIONAL PARASAILING",
          title: "Antrean Parasailing",
          description: "Pusat antrean check-in tiket terbang parasailing dan penugasan kru speedboat / drone.",
        }
      }
      if (currentTab === "sesi-aktif") {
        return {
          category: "OPERASIONAL PARASAILING",
          title: "Sesi Parasailing Aktif",
          description: "Monitoring wahana parasailing yang sedang mengudara di Danau Toba dan konfirmasi pendaratan.",
        }
      }
      return {
        category: "OPERASIONAL PARASAILING",
        title: "Operasional Parasailing",
        description: "Pusat pelepasan wahana Parasailing, penugasan kru speedboat & pilot drone parasailing, serta monitoring sesi aktif.",
      }
    }

    if (type === "PARTNER") {
      if (currentTab === "antrean") {
        return {
          category: "OPERASIONAL WAHANA PARTNER",
          title: "Antrean Wahana Partner",
          description: "Pusat antrean serah terima tiket tamu untuk wahana rekanan pihak ketiga.",
        }
      }
      if (currentTab === "sesi-aktif") {
        return {
          category: "OPERASIONAL WAHANA PARTNER",
          title: "Sesi Wahana Partner Aktif",
          description: "Monitoring wahana rekanan pihak ketiga yang sedang aktif berlangsung dan konfirmasi selesai.",
        }
      }
      return {
        category: "OPERASIONAL WAHANA PARTNER",
        title: "Operasional Wahana Partner",
        description: "Pusat antrean serah terima tamu ke rekanan pihak ketiga dan penyelesaian sesi wahana partner.",
      }
    }

    // Default ALL / Global
    if (currentTab === "antrean") {
      return {
        category: "CONTROL ROOM & DERMAGA",
        title: "Antrean Operasional",
        description: "Pusat antrean pelepasan seluruh unit dan wahana wisata harian.",
      }
    }
    if (currentTab === "sesi-aktif") {
      return {
        category: "CONTROL ROOM & DERMAGA",
        title: "Sesi Berlayar & Terbang Aktif",
        description: "Monitoring seluruh unit dan wahana yang sedang aktif berjalan di Danau Toba.",
      }
    }
    if (currentTab === "armada") {
      return {
        category: "CONTROL ROOM & DERMAGA",
        title: "Status Kesiapan Armada",
        description: "Kesiapan unit fisik, status perawatan, dan jam operasional armada.",
      }
    }
    return {
      category: "CONTROL ROOM & DERMAGA",
      title: "Operasional Harian",
      description: "Pusat pelepasan unit (Check-In booking & walk-in), kontrol armada berlayar, dan penyelesaian sewa (Check-Out).",
    }
  }, [type, currentTab])

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className={sectionHeroClass}>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">
              {pageHeaderInfo.category}
            </p>
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">
              {pageHeaderInfo.title}
            </h1>
            <p className="text-muted-foreground">
              {pageHeaderInfo.description}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadAllData()}
              disabled={isLoading}
              className="gap-1.5 cursor-pointer"
            >
              <ArrowClockwise className={cn("size-4", isLoading && "animate-spin")} />
              Segarkan Status
            </Button>
          </div>
        </div>
      </div>

      {error ? (
        <Alert variant="destructive">
          <WarningCircle className="size-5" weight="fill" />
          <AlertTitle>Gagal Memuat Operasional</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* Metric Cards: Khusus Seluruh Halaman Operasional Jetski */}
      {type === "JETSKI" && (
        <MetricCardGrid cols={3}>
          <MetricCard
            title="Armada Sedang Dipakai"
            value={`${summary.inUse} Unit`}
            description="Sedang aktif berlayar di air"
            tone="amber"
            icon={<Clock className="size-5" weight="duotone" />}
            isLoading={isLoading && jetskis.length === 0}
          />
          <MetricCard
            title="Armada Siap Dipakai"
            value={`${summary.available} Unit`}
            description="Armada standby siap melaut"
            tone="emerald"
            icon={<CheckCircle className="size-5" weight="duotone" />}
            isLoading={isLoading && jetskis.length === 0}
          />
          <MetricCard
            title="Dalam Perawatan"
            value={`${summary.maintenance} Unit`}
            description="Perbaikan & service berkala"
            tone="rose"
            icon={<Wrench className="size-5" weight="duotone" />}
            isLoading={isLoading && jetskis.length === 0}
          />
        </MetricCardGrid>
      )}

      {/* Metric Cards: Khusus Seluruh Halaman Operasional Wahana Partner */}
      {type === "PARTNER" && (
        <MetricCardGrid cols={3}>
          <MetricCard
            title="Antrean Check-In"
            value={`${pendingCheckInBookings.length} Tamu`}
            description="Tamu siap serah terima ke rekanan"
            tone="purple"
            icon={<Handshake className="size-5" weight="duotone" />}
            isLoading={isLoading}
          />
          <MetricCard
            title="Sesi Partner Berjalan"
            value={`${activeSailingBookings.length} Sesi`}
            description="Sedang aktif digunakan tamu"
            tone="amber"
            icon={<Clock className="size-5" weight="duotone" />}
            isLoading={isLoading}
          />
          <MetricCard
            title="Selesai Hari Ini"
            value={`${completedTodayBookings.length} Sesi`}
            description="Selesai check-out hari ini"
            tone="emerald"
            icon={<CheckCircle className="size-5" weight="duotone" />}
            isLoading={isLoading}
          />
        </MetricCardGrid>
      )}

      {/* Tab Switcher Operasional */}
      <div className="overflow-x-auto pb-1">
        <Tabs
          value={currentTab}
          onValueChange={handleTabChange}
          className="w-full"
        >
          <TabsList className="inline-flex h-auto p-1 bg-muted/60 border border-border/60 rounded-xl gap-1 flex-wrap">
            <TabsTrigger
              value="antrean"
              className="gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg data-active:bg-background data-active:text-orange-600 dark:data-active:text-orange-400 data-active:shadow-xs data-active:border data-active:border-orange-500/30 transition-all cursor-pointer"
            >
              <ListChecks className="size-4 text-orange-500" />
              <span>
                {type === "PARASAILING" ? "Antrean Parasailing" : type === "JETSKI" ? "Antrean Safari" : type === "PARTNER" ? "Antrean Wahana Partner" : "Antrean Global"}{" "}
                ({pendingCheckInBookings.length})
              </span>
            </TabsTrigger>

            <TabsTrigger
              value="sesi-aktif"
              className="gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg data-active:bg-background data-active:text-emerald-600 dark:data-active:text-emerald-400 data-active:shadow-xs data-active:border data-active:border-emerald-500/30 transition-all cursor-pointer"
            >
              {type === "PARASAILING" ? (
                <Parachute className="size-4 text-emerald-500" />
              ) : type === "PARTNER" ? (
                <Handshake className="size-4 text-emerald-500" />
              ) : (
                <Timer className="size-4 text-emerald-500" />
              )}
              <span>
                {type === "PARASAILING" ? "Sesi Terbang Aktif" : type === "JETSKI" ? "Sesi Jetski Aktif" : type === "PARTNER" ? "Sesi Rekanan Aktif" : "Sesi Aktif"}{" "}
                ({activeSailingBookings.length})
              </span>
            </TabsTrigger>

            {type !== "PARASAILING" && type !== "PARTNER" && (
              <TabsTrigger
                value="armada"
                className="gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg data-active:bg-background data-active:text-sky-600 dark:data-active:text-sky-400 data-active:shadow-xs data-active:border data-active:border-sky-500/30 transition-all cursor-pointer"
              >
                <SteeringWheel className="size-4 text-sky-500" />
                <span>Status Armada Jetski ({jetskis.length})</span>
              </TabsTrigger>
            )}
          </TabsList>
        </Tabs>
      </div>

      {/* VIEW: Menunggu Pelunasan Pasca-Sewa (Status DP Only) */}
      {unsettledBookings.length > 0 ? (
        <Card className={cn(sectionCardClass, "border-amber-500/60 bg-amber-50/20 dark:bg-amber-950/20")}>
          <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-amber-200/60 dark:border-amber-900/60 pb-4">
            <div className="flex items-center gap-2">
              <HandCoins className="size-5 text-amber-500" />
              <div>
                <CardTitle className="text-amber-700 dark:text-amber-400">
                  Menunggu Pelunasan Pasca-Sewa (Status DP)
                </CardTitle>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Tamu berikut telah bermain atau sedang berlayar dengan status bayar uang muka (DP). Arahkan tamu ke kasir untuk pelunasan sisa tagihan.
                </p>
              </div>
            </div>
            <CardAction>
              <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/40">
                {unsettledBookings.length} Tagihan Belum Lunas
              </Badge>
            </CardAction>
          </CardHeader>
          <CardContent className="pt-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>No. Booking</TableHead>
                  <TableHead>Nama Tamu</TableHead>
                  <TableHead>Total Tagihan</TableHead>
                  <TableHead>DP Terbayar</TableHead>
                  <TableHead className="font-semibold text-amber-600 dark:text-amber-400">Sisa Pelunasan</TableHead>
                  <TableHead className="text-right">Aksi Kasir</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {unsettledBookings.map((b) => {
                  const pay = getBookingPaymentInfo(b)
                  return (
                    <TableRow key={b.booking_id}>
                      <TableCell className="font-mono font-semibold text-orange-600 dark:text-orange-400">
                        {b.booking_number}
                      </TableCell>
                      <TableCell className="font-medium text-foreground">
                        {b.customer?.customer_name || "Tamu"}
                      </TableCell>
                      <TableCell className="font-mono">{formatRupiah(b.grand_total)}</TableCell>
                      <TableCell className="font-mono text-emerald-600 dark:text-emerald-400">
                        {formatRupiah(pay.paidAmount)}
                      </TableCell>
                      <TableCell className="font-mono font-bold text-amber-600 dark:text-amber-400">
                        {formatRupiah(pay.balanceAmount)}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          size="sm"
                          render={<Link href={`/pembayaran?booking_id=${b.booking_id}`} />}
                          className="bg-amber-600 hover:bg-amber-700 text-white font-semibold gap-1.5 shadow-sm text-xs"
                        >
                          <CreditCard className="size-3.5" /> Lunasi di Kasir
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      ) : null}

      {/* KONTEN OPERASIONAL: Render Langsung Sesuai Halaman / Sub-Route */}

      {/* 1. Antrean Booking */}
      {currentTab === "antrean" && (
        <div className="space-y-4">
          {/* Sub-Filter Switcher Layanan Check-In (Hanya untuk tipe ALL) */}
          {type === "ALL" ? (
            <div className="flex items-center gap-1.5 p-1 bg-muted/50 rounded-xl border border-border w-fit text-xs font-semibold">
              <button
                type="button"
                onClick={() => setCheckInServiceFilter("ALL")}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer",
                  checkInServiceFilter === "ALL"
                    ? "bg-background text-foreground shadow-xs border border-border font-bold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span>Semua ({pendingCheckInBookings.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setCheckInServiceFilter("JETSKI")}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer",
                  checkInServiceFilter === "JETSKI"
                    ? "bg-background text-sky-600 dark:text-sky-400 shadow-xs border border-sky-500/30 font-bold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Waves className="size-3.5 text-sky-500" />
                <span>Jetski ({checkInJetskiCount})</span>
              </button>

              <button
                type="button"
                onClick={() => setCheckInServiceFilter("PARASAILING")}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer",
                  checkInServiceFilter === "PARASAILING"
                    ? "bg-background text-indigo-600 dark:text-indigo-400 shadow-xs border border-indigo-500/30 font-bold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Parachute className="size-3.5 text-indigo-500" />
                <span>Parasailing ({checkInParasailingCount})</span>
              </button>

              <button
                type="button"
                onClick={() => setCheckInServiceFilter("PARTNER")}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer",
                  checkInServiceFilter === "PARTNER"
                    ? "bg-background text-teal-600 dark:text-teal-400 shadow-xs border border-teal-500/30 font-bold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Handshake className="size-3.5 text-teal-500" />
                <span>Partner ({checkInPartnerCount})</span>
              </button>
            </div>
          ) : null}

          <DataTable
            title={type === "PARASAILING" ? "Antrean Parasailing" : type === "JETSKI" ? "Antrean Jetski" : type === "PARTNER" ? "Antrean Wahana Partner" : "Antrean Booking"}
            icon={null}
            description={null}
            columns={antreanColumns}
            data={displayedCheckInBookings}
            isLoading={isLoading}
            searchPlaceholder="Cari nama tamu atau nomor booking..."
            searchableKey={(b) => `${b.booking_number} ${b.customer?.customer_name || ""} ${b.customer?.phone_number || ""}`}
            allowViewSwitch={true}
            defaultViewMode="grid"
            renderCard={(b) => {
              const bookingCodeDisplay = b.booking_number ? b.booking_number.slice(-7) : "-"
              const bookingDateDisplay = formatWibDate(b.start_time || b.booking_date)
              const bookingOps = operations.filter(
                (op) => op.booking_id === b.booking_id && (op.status === "IN_USE" || op.status === "COMPLETED")
              )
              const existingJetskiOps = bookingOps.filter((op) => op.service_type === "JETSKI" || (!op.service_type && op.jetski_id)).length
              const existingParasailingOps = bookingOps.filter((op) => op.service_type === "PARASAILING").length
              const existingPartnerOps = bookingOps.filter((op) => op.service_type === "PARTNER").length

              const details = b.details || []
              const totalJetskiOrdered = details
                .filter((d) => d.item_type === "JETSKI")
                .reduce((sum, d) => sum + (d.quantity || 1), 0)
              const totalParasailingOrdered = details
                .filter((d) => d.item_type === "PARASAILING")
                .reduce((sum, d) => sum + (d.quantity || 1), 0)
              const totalPartnerOrdered = details
                .filter((d) => d.item_type === "WAHANA_PARTNER")
                .reduce((sum, d) => sum + (d.quantity || 1), 0)

              const remainingJetski = Math.max(0, totalJetskiOrdered - existingJetskiOps)
              const remainingParasailing = Math.max(0, totalParasailingOrdered - existingParasailingOps)
              const remainingPartner = Math.max(0, totalPartnerOrdered - existingPartnerOps)
              const hasDrone = details.some((d) => d.item_type === "DRONE" || d.item_type === "DRONE_JETSKI" || d.item_type === "DRONE_PARASAILING")

              return (
                <div
                  key={b.booking_id}
                  className="flex flex-col justify-between space-y-3.5 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xs hover:shadow-md transition-all"
                >
                  <div className="space-y-3">
                    {/* Top Bar: Booking Code */}
                    <div className="flex items-start justify-between gap-2 border-b border-border/60 pb-2.5">
                      <span className="font-mono font-bold text-orange-600 dark:text-orange-400 text-sm">
                        {bookingCodeDisplay}
                      </span>
                      {b.customer?.customer_type === "CUSTOMER_PARTNER" ? (
                        <Badge variant="secondary" className="bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30 text-[10px] py-0 px-1.5 font-semibold">
                          Partner
                        </Badge>
                      ) : null}
                    </div>

                    {/* Customer & Schedule (Stacked Vertically, Left-Aligned) */}
                    <div className="space-y-2 text-xs">
                      <div>
                        <p className="font-bold text-foreground text-sm truncate">
                          {b.customer?.customer_name || "Tamu Walk-in"}
                        </p>
                        {b.customer?.phone_number ? (
                          <p className="font-mono text-[11px] text-muted-foreground mt-0.5">
                            {b.customer.phone_number}
                          </p>
                        ) : null}
                      </div>

                      <div className="space-y-0.5 text-muted-foreground text-[11px]">
                        <div className="flex items-center gap-1.5">
                          <CalendarCheck className="size-3.5 text-primary shrink-0" />
                          <span>{bookingDateDisplay}</span>
                        </div>
                        <div className="flex items-center gap-1.5 font-mono text-muted-foreground/80 pl-5">
                          <Clock className="size-3 shrink-0" />
                          <span>
                            {formatWibTime(b.start_time)} - {formatWibTime(b.end_time)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Service Badges (Only show remaining pending units for active page type) */}
                    <div className="flex flex-wrap gap-1 pt-1">
                      {(type === "ALL" || type === "JETSKI") && remainingJetski > 0 ? (
                        <Badge variant="jetski" size="sm">
                          <Waves className="size-3 mr-1" />
                          <span>{remainingJetski} Jetski</span>
                        </Badge>
                      ) : null}
                      {(type === "ALL" || type === "PARASAILING") && remainingParasailing > 0 ? (
                        <Badge variant="parasailing" size="sm">
                          <Parachute className="size-3 mr-1" />
                          <span>{remainingParasailing} Parasailing</span>
                        </Badge>
                      ) : null}
                      {(type === "ALL" || type === "PARTNER") && remainingPartner > 0 ? (
                        <Badge variant="outline" size="sm" className="border-teal-500/40 text-teal-700 dark:text-teal-300 bg-teal-500/10">
                          <Handshake className="size-3 mr-1" />
                          <span>{remainingPartner} Wahana Partner</span>
                        </Badge>
                      ) : null}
                      {(type === "ALL" || type === "JETSKI") && details.some((d) => d.item_type === "DRONE_JETSKI" || (d.item_type === "DRONE" && remainingJetski > 0)) ? (
                        <Badge variant="drone" size="sm">
                          <AirplaneTilt className="size-3 mr-1" />
                          <span>Drone</span>
                        </Badge>
                      ) : null}
                      {(type === "ALL" || type === "PARASAILING") && details.some((d) => d.item_type === "DRONE_PARASAILING" || (d.item_type === "DRONE" && remainingParasailing > 0)) ? (
                        <Badge variant="outline" size="sm" className="border-sky-500/40 text-sky-600 bg-sky-500/10">
                          <AirplaneTilt className="size-3 mr-1" />
                          <span>Drone</span>
                        </Badge>
                      ) : null}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-border/60">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setSelectedBookingForDetail(b)
                        setDetailModalOpen(true)
                      }}
                      className="w-full font-semibold gap-1 text-xs shadow-xs border border-border/50"
                    >
                      <Eye className="size-3.5" />
                      <span>Detail</span>
                    </Button>
                    <PermissionGate permission="OPERATION_EXECUTE">
                      <Button
                        size="sm"
                        onClick={() => handleOpenCheckInBooking(b)}
                        className="w-full font-semibold gap-1 text-xs shadow-xs"
                      >
                        <NavigationArrow className="size-3.5" />
                        <span>Check-In</span>
                      </Button>
                    </PermissionGate>
                  </div>
                </div>
              )
            }}
          />
        </div>
      )}

      {/* 2. Sesi Berlayar / Sesi Terbang Aktif */}
      {currentTab === "sesi-aktif" && (
        <div className="space-y-4">
          {/* Sub-Filter Switcher Layanan Sesi Aktif (Hanya untuk tipe ALL) */}
          {type === "ALL" ? (
            <div className="flex items-center gap-1.5 p-1 bg-muted/50 rounded-xl border border-border w-fit text-xs font-semibold">
              <button
                type="button"
                onClick={() => setSailingServiceFilter("ALL")}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer",
                  sailingServiceFilter === "ALL"
                    ? "bg-background text-foreground shadow-xs border border-border font-bold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span>Semua ({activeSailingBookings.length})</span>
              </button>

              <button
                type="button"
                onClick={() => setSailingServiceFilter("JETSKI")}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer",
                  sailingServiceFilter === "JETSKI"
                    ? "bg-background text-sky-600 dark:text-sky-400 shadow-xs border border-sky-500/30 font-bold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Waves className="size-3.5 text-sky-500" />
                <span>Jetski ({sailingJetskiCount})</span>
              </button>

              <button
                type="button"
                onClick={() => setSailingServiceFilter("PARASAILING")}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer",
                  sailingServiceFilter === "PARASAILING"
                    ? "bg-background text-indigo-600 dark:text-indigo-400 shadow-xs border border-indigo-500/30 font-bold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Parachute className="size-3.5 text-indigo-500" />
                <span>Parasailing ({sailingParasailingCount})</span>
              </button>

              <button
                type="button"
                onClick={() => setSailingServiceFilter("PARTNER")}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all cursor-pointer",
                  sailingServiceFilter === "PARTNER"
                    ? "bg-background text-teal-600 dark:text-teal-400 shadow-xs border border-teal-500/30 font-bold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Handshake className="size-3.5 text-teal-500" />
                <span>Partner ({sailingPartnerCount})</span>
              </button>
            </div>
          ) : null}

          <DataTable
            title={type === "PARASAILING" ? "Sesi Parasailing Aktif" : type === "JETSKI" ? "Sesi Jetski Aktif" : type === "PARTNER" ? "Sesi Wahana Partner Aktif" : "Sesi Berlayar Aktif"}
            icon={null}
            description={null}
            columns={sailingColumns}
            data={displayedSailingBookings}
            isLoading={isLoading}
            searchPlaceholder="Cari nama tamu atau nomor booking..."
            searchableKey={(b) => `${b.booking_number} ${b.customer?.customer_name || ""} ${b.customer?.phone_number || ""}`}
            allowViewSwitch={true}
            defaultViewMode="grid"
            renderCard={(b) => {
              const bOps = operations.filter((op) => op.booking_id === b.booking_id && op.status === "IN_USE")
              const bookingCodeDisplay = b.booking_number ? b.booking_number.slice(-7) : "-"
              const jetskiOpsCount = bOps.filter((op) => op.service_type === "JETSKI" || (!op.service_type && op.jetski_id)).length
              const parasailingOpsCount = bOps.filter((op) => op.service_type === "PARASAILING").length
              const partnerOpsCount = bOps.filter((op) => op.service_type === "PARTNER").length

              return (
                <div
                  key={b.booking_id}
                  className="flex flex-col justify-between space-y-3.5 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xs hover:shadow-md transition-all"
                >
                  <div className="space-y-3">
                    {/* Top Bar: Booking Code */}
                    <div className="flex items-start justify-between gap-2 border-b border-border/60 pb-2.5">
                      <span className="font-mono font-bold text-orange-600 dark:text-orange-400 text-sm">
                        {bookingCodeDisplay}
                      </span>
                    </div>

                    {/* Customer & Schedule (Stacked Vertically, Left-Aligned) */}
                    <div className="space-y-2 text-xs">
                      <div>
                        <p className="font-bold text-foreground text-sm truncate">
                          {b.customer?.customer_name || "Tamu"}
                        </p>
                        {b.customer?.phone_number ? (
                          <p className="font-mono text-[11px] text-muted-foreground mt-0.5">
                            {b.customer.phone_number}
                          </p>
                        ) : null}
                      </div>

                      <div className="space-y-0.5 text-muted-foreground text-[11px]">
                        <div className="flex items-center gap-1.5">
                          <Clock className="size-3.5 text-orange-500 shrink-0" />
                          <span>Sesi Sedang Berjalan</span>
                        </div>
                        {bOps[0]?.start_time ? (
                          <div className="flex items-center gap-1.5 font-mono text-muted-foreground/80 pl-5">
                            <span>Mulai: {formatWibTime(bOps[0].start_time)}</span>
                          </div>
                        ) : null}
                      </div>
                    </div>

                    {/* Active Services Badges for active page type */}
                    <div className="flex flex-wrap gap-1 pt-1">
                      {(type === "ALL" || type === "JETSKI") && jetskiOpsCount > 0 ? (
                        <Badge variant="jetski" size="sm">
                          <Waves className="size-3 mr-1" />
                          <span>{jetskiOpsCount} Jetski</span>
                        </Badge>
                      ) : null}
                      {(type === "ALL" || type === "PARASAILING") && parasailingOpsCount > 0 ? (
                        <Badge variant="parasailing" size="sm">
                          <Parachute className="size-3 mr-1" />
                          <span>{parasailingOpsCount} Parasailing</span>
                        </Badge>
                      ) : null}
                      {(type === "ALL" || type === "PARTNER") && partnerOpsCount > 0 ? (
                        <Badge variant="outline" size="sm" className="border-teal-500/40 text-teal-700 dark:text-teal-300 bg-teal-500/10">
                          <Handshake className="size-3 mr-1" />
                          <span>{partnerOpsCount} Wahana Partner</span>
                        </Badge>
                      ) : null}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="space-y-1.5 pt-2 border-t border-border/60">
                    <PermissionGate permission="OPERATION_EXECUTE">
                      <Button
                        size="sm"
                        onClick={() => handleOpenCheckOutBooking(b)}
                        className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-1 text-xs shadow-xs cursor-pointer"
                      >
                        <CheckCircle className="size-3.5" />
                        <span>Check-Out (Selesai)</span>
                      </Button>
                    </PermissionGate>

                    <div className="grid grid-cols-3 gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setSelectedBookingForDetail(b)
                          setDetailModalOpen(true)
                        }}
                        className="w-full font-semibold gap-1 text-xs shadow-xs border border-border/50 cursor-pointer"
                      >
                        <Eye className="size-3.5" />
                        <span>Detail</span>
                      </Button>
                      <PermissionGate permission="OPERATION_EXECUTE">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => handleOpenExtend(b)}
                          className="w-full font-semibold gap-1 text-xs shadow-xs border border-border/50 cursor-pointer"
                        >
                          <Clock className="size-3.5" />
                          <span>Extend</span>
                        </Button>
                      </PermissionGate>
                      <PermissionGate permission="OPERATION_EXECUTE">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleOpenUndoCheckIn(b)}
                          className="w-full font-semibold gap-1 text-xs shadow-xs border-rose-500/40 text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                          title="Batalkan Check-In & kembalikan ke Antrean"
                        >
                          <ArrowCounterClockwise className="size-3.5" />
                          <span>Batal</span>
                        </Button>
                      </PermissionGate>
                    </div>
                  </div>
                </div>
              )
            }}
          />

          {/* Riwayat Sesi Selesai Hari Ini (Mendukung Batal Check-Out / Koreksi Sesi) */}
          {completedTodayBookings.length > 0 ? (
            <Card className={cn(sectionCardClass, "border-border/80")}>
              <CardHeader className="flex flex-row items-center justify-between gap-2 border-b border-border/60 pb-3.5">
                <div className="flex items-center gap-2">
                  <CheckCircle className="size-5 text-emerald-500" weight="duotone" />
                  <div>
                    <CardTitle className="text-base font-bold text-foreground">
                      Sesi Selesai Hari Ini (Riwayat Check-Out)
                    </CardTitle>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Daftar sesi yang telah selesai (Check-Out) hari ini. Jika terjadi salah klik atau salah input Hour Meter, Anda dapat membuka kembali sesi selama unit belum dipakai tamu lain dan transaksi belum di-closing.
                    </p>
                  </div>
                </div>
                <CardAction>
                  <Badge variant="outline" className="border-emerald-500/40 text-emerald-600 dark:text-emerald-400 bg-emerald-500/10">
                    {completedTodayBookings.length} Selesai Hari Ini
                  </Badge>
                </CardAction>
              </CardHeader>
              <CardContent className="pt-3">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>No. Booking</TableHead>
                      <TableHead>Nama Tamu</TableHead>
                      <TableHead>Layanan Selesai</TableHead>
                      <TableHead>Waktu Selesai</TableHead>
                      <TableHead className="text-right">Aksi Koreksi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {completedTodayBookings.map((b) => {
                      const doneOps = operations.filter(
                        (op) => op.booking_id === b.booking_id && op.status === "COMPLETED"
                      )
                      const doneJetskiCount = doneOps.filter(
                        (op) => op.service_type === "JETSKI" || (!op.service_type && op.jetski_id)
                      ).length
                      const doneParasailingCount = doneOps.filter(
                        (op) => op.service_type === "PARASAILING"
                      ).length
                      const lastCheckOut = doneOps.find((op) => op.check_out_time || op.end_time)

                      return (
                        <TableRow key={b.booking_id}>
                          <TableCell className="font-mono font-semibold text-primary text-xs">
                            {b.booking_number ? b.booking_number.slice(-7) : "-"}
                          </TableCell>
                          <TableCell className="font-medium text-foreground text-xs">
                            {b.customer?.customer_name || "Tamu"}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {(type === "ALL" || type === "JETSKI") && doneJetskiCount > 0 ? (
                                <Badge variant="jetski" size="sm">
                                  <Waves className="size-3 mr-1" />
                                  <span>{doneJetskiCount} Jetski</span>
                                </Badge>
                              ) : null}
                              {(type === "ALL" || type === "PARASAILING") && doneParasailingCount > 0 ? (
                                <Badge variant="parasailing" size="sm">
                                  <Parachute className="size-3 mr-1" />
                                  <span>{doneParasailingCount} Parasailing</span>
                                </Badge>
                              ) : null}
                            </div>
                          </TableCell>
                          <TableCell className="font-mono text-xs text-muted-foreground">
                            {lastCheckOut?.check_out_time || lastCheckOut?.end_time
                              ? `${formatWibTime(lastCheckOut.check_out_time || lastCheckOut.end_time)} WIB`
                              : "-"}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => {
                                  setSelectedBookingForDetail(b)
                                  setDetailModalOpen(true)
                                }}
                                className="h-8 text-xs gap-1 font-semibold cursor-pointer"
                              >
                                <Eye className="size-3.5" />
                                <span>Detail</span>
                              </Button>
                              <PermissionGate permission="OPERATION_EXECUTE">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => handleOpenUndoCheckOut(b)}
                                  className="h-8 text-xs gap-1 font-semibold border-amber-500/50 text-amber-700 dark:text-amber-300 hover:bg-amber-500/10 cursor-pointer"
                                  title="Batalkan Check-Out & buka kembali sesi aktif"
                                >
                                  <ArrowCounterClockwise className="size-3.5" />
                                  <span>Batal Check-Out</span>
                                </Button>
                              </PermissionGate>
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ) : null}
        </div>
      )}

      {/* 3. Status Seluruh Armada Jetski (DataTable Dual Mode) */}
      {currentTab === "armada" && (
        <div className="space-y-4">
          <DataTable
            title="Status Armada Jetski"
            icon={null}
            description={null}
            columns={armadaColumns}
            data={sortedJetskis}
            isLoading={isLoading}
            searchPlaceholder="Cari kode unit, nama jetski, atau status..."
            searchableKey={(unit) => `${unit.jetski_name} ${unit.jetski_code} ${unit.status}`}
            allowViewSwitch={true}
            defaultViewMode="grid"
            renderCard={(unit) => {
              const op = operations.find((o) => o.jetski_id === unit.jetski_id && o.status === "IN_USE")
              const isAvailable = unit.status === "AVAILABLE"
              const isInUse = unit.status === "IN_USE"
              const isMaintenance = unit.status === "MAINTENANCE" || unit.status === "OUT_OF_SERVICE"
              const canCheckin = isAvailable

              const matchBooking = activeBookings.find((b) =>
                b.status !== "COMPLETED" &&
                b.status !== "UNSETTLED" &&
                b.status !== "CANCELLED" &&
                b.details?.some((d) => d.jetski?.jetski_id === unit.jetski_id)
              )

              const customerName =
                op?.customer?.customer_name ||
                op?.booking?.customer?.customer_name ||
                matchBooking?.customer?.customer_name ||
                (isAvailable
                  ? "Siap Digunakan"
                  : isMaintenance
                    ? "Dalam Perawatan"
                    : "Customer Walk-in")

              return (
                <div
                  key={unit.jetski_id}
                  className="flex flex-col justify-between space-y-3.5 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-xs hover:shadow-md transition-all"
                >
                  <div className="space-y-3">
                    {/* Top Bar */}
                    <div className="flex items-center justify-between gap-2 border-b border-border/60 pb-2.5">
                      <div className="flex items-center gap-2">
                        <Waves className="size-4 text-orange-500" />
                        <p className="text-base font-bold truncate">{unit.jetski_name}</p>
                      </div>
                    </div>

                    {/* Content */}
                    <div className="space-y-1.5 text-xs">
                      <p className="text-xs text-muted-foreground font-mono truncate">{unit.jetski_code}</p>
                      <p className={cn(
                        "mt-1 text-sm font-semibold truncate",
                        isAvailable
                          ? "text-emerald-600 dark:text-emerald-400"
                          : isMaintenance
                            ? "text-rose-500"
                            : "text-foreground"
                      )}>
                        {customerName}
                      </p>
                      <div className="flex items-center justify-between text-xs text-muted-foreground pt-1 border-t border-border/40">
                        <div className="flex items-center gap-1.5">
                          <span>HM: <strong className="text-foreground">{unit.hour_meter} Jam</strong></span>
                          <PermissionGate permission="OPERATION_EXECUTE">
                            <button
                              type="button"
                              onClick={() => handleOpenUpdateHourMeter(unit)}
                              className="text-orange-500 hover:text-orange-600 dark:hover:text-orange-400 p-0.5 rounded hover:bg-muted cursor-pointer"
                              title="Ubah Hour Meter"
                            >
                              <Gauge className="size-3.5" />
                            </button>
                          </PermissionGate>
                        </div>
                        {op?.start_time ? (
                          <span>Mulai: {new Date(op.start_time).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}</span>
                        ) : null}
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <PermissionGate permission="OPERATION_EXECUTE">
                    <div className="space-y-1.5 pt-2 border-t border-border/60">
                      {isInUse ? (
                        <div className="grid grid-cols-2 gap-1.5">
                          <Button
                            size="sm"
                            onClick={() => handleOpenCheckOutJetski(unit)}
                            className="bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold shadow-xs"
                          >
                            Check-Out
                          </Button>
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => op && handleOpenSwapUnit(op)}
                            className="text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white gap-1 shadow-xs"
                          >
                            <Wrench className="size-3.5" /> Ganti Unit
                          </Button>
                        </div>
                      ) : isAvailable ? (
                        <div className="grid grid-cols-2 gap-1.5">
                          <Button
                            size="sm"
                            onClick={() => handleOpenUpdateHourMeter(unit)}
                            className="bg-primary text-primary-foreground hover:bg-primary/90 text-xs font-semibold shadow-xs gap-1 cursor-pointer"
                          >
                            <Gauge className="size-3.5" /> Ubah HM
                          </Button>
                          <Button
                            size="sm"
                            onClick={() => handleToggleJetskiStatus(unit, "MAINTENANCE")}
                            className="text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white gap-1 shadow-xs cursor-pointer"
                          >
                            <Wrench className="size-3.5" /> Set Rusak
                          </Button>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          onClick={() => handleToggleJetskiStatus(unit, "AVAILABLE")}
                          className="w-full text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white gap-1 shadow-xs cursor-pointer"
                        >
                          <CheckCircle className="size-3.5" /> Set Siap Berlayar
                        </Button>
                      )}
                    </div>
                  </PermissionGate>
                </div>
              )
            }}
          />
        </div>
      )}

      {/* Check-In Dialog (Multi-Unit & Walk-in) */}
      <Dialog open={checkInModalOpen} onOpenChange={setCheckInModalOpen}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader className="pb-2">
            <DialogTitle>Pelepasan Unit (Check-In Rental)</DialogTitle>
          </DialogHeader>

          {/* Alert if selected booking is UNPAID */}
          {selectedBookingInModal && selectedBookingPaymentInfo && !selectedBookingPaymentInfo.isEligibleForCheckIn ? (
            <Alert variant="destructive" className="mb-2">
              <WarningCircle className="size-5" weight="fill" />
              <AlertTitle>Pembayaran Belum Diterima</AlertTitle>
              <AlertDescription>
                Booking <strong>{selectedBookingInModal.booking_number}</strong> ({selectedBookingInModal.customer?.customer_name}) berstatus <strong>BELUM BAYAR</strong>. Tamu non-partner wajib menyelesaikan pembayaran DP atau Pelunasan di kasir terlebih dahulu.
              </AlertDescription>
            </Alert>
          ) : selectedBookingInModal && selectedBookingPaymentInfo && selectedBookingPaymentInfo.isPartner && selectedBookingPaymentInfo.status !== "PAID" ? (
            <Alert className="mb-2 border-purple-500/30 bg-purple-500/10 text-purple-700 dark:text-purple-300">
              <Handshake className="size-5 text-purple-600 dark:text-purple-400" />
              <AlertTitle className="text-purple-800 dark:text-purple-200">Customer Partner (Izin Khusus)</AlertTitle>
              <AlertDescription>
                Customer <strong>{selectedBookingInModal.customer?.customer_name}</strong> adalah Partner. Check-in diizinkan meskipun belum lunas ({selectedBookingPaymentInfo.label}). Jadwal plan payment dapat diatur saat Closing Transaksi.
              </AlertDescription>
            </Alert>
          ) : null}

          <form onSubmit={handleSubmitCheckIn} className="space-y-4 pt-1">
            {/* Booking Info Header */}
            {selectedBookingInModal ? (
              <div className="rounded-xl border border-orange-500/30 bg-orange-500/5 p-3.5 space-y-1.5 text-xs">
                <div className="flex justify-between items-center">
                  <span className="font-semibold text-foreground">Relasi Reservasi:</span>
                  <span className="font-mono font-bold text-orange-600 dark:text-orange-400">
                    {selectedBookingInModal.booking_number}
                  </span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Pelanggan:</span>
                  <span className="font-semibold text-foreground">{selectedBookingInModal.customer?.customer_name || "-"}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Jumlah Unit Dipesan:</span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {(type === "ALL" || type === "JETSKI") && checkInUnits.length > 0 ? (
                      <Badge variant="outline" className="border-orange-500/40 text-orange-600 dark:text-orange-400 bg-orange-500/10 font-bold">
                        {checkInUnits.length} Unit Jetski
                      </Badge>
                    ) : null}
                    {(type === "ALL" || type === "PARASAILING") && checkInParasailingUnits.length > 0 ? (
                      <Badge variant="outline" className="border-sky-500/40 text-sky-600 dark:text-sky-400 bg-sky-500/10 font-bold">
                        {checkInParasailingUnits.length} Parasailing
                      </Badge>
                    ) : null}
                    {(type === "ALL" || type === "JETSKI") && checkInDroneSummary.totalJetskiDroneUnits > 0 ? (
                      <Badge variant="outline" className="border-purple-500/40 text-purple-600 dark:text-purple-400 bg-purple-500/10 font-bold">
                        {checkInDroneSummary.totalJetskiDroneUnits} Drone Jetski
                      </Badge>
                    ) : null}
                    {(type === "ALL" || type === "PARASAILING") && checkInDroneSummary.totalParasailingDroneUnits > 0 ? (
                      <Badge variant="outline" className="border-sky-500/40 text-sky-600 dark:text-sky-400 bg-sky-500/10 font-bold">
                        {checkInDroneSummary.totalParasailingDroneUnits} Drone Parasailing
                      </Badge>
                    ) : null}
                    {(type === "ALL" || type === "PARTNER") && checkInPartnerUnits.length > 0 ? (
                      <Badge variant="outline" className="border-teal-500/40 text-teal-700 dark:text-teal-300 bg-teal-500/10 font-bold">
                        {checkInPartnerUnits.length} Wahana Partner
                      </Badge>
                    ) : null}
                  </div>
                </div>
              </div>
            ) : null}

            {/* Lapis 1: Soft Warning jika tanggal booking != hari ini WIB */}
            {selectedBookingInModal && (selectedBookingInModal.booking_date || "").slice(0, 10) !== getTodayWibDateString() ? (
              <div className="rounded-xl border border-amber-500/50 bg-amber-500/10 p-3.5 space-y-2.5 text-xs">
                <div className="flex items-start gap-2 text-amber-800 dark:text-amber-200">
                  <WarningCircle className="size-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" weight="fill" />
                  <div className="space-y-0.5">
                    <p className="font-bold">Peringatan Jadwal Berbeda dari Hari Ini!</p>
                    <p className="text-[11px] leading-relaxed">
                      Tanggal reservasi tamu ini adalah{" "}
                      <strong>{formatWibDate((selectedBookingInModal.booking_date || "").slice(0, 10))}</strong>, sedangkan hari ini adalah{" "}
                      <strong>{formatWibDate(getTodayWibDateString())}</strong>. Melakukan Check-In hari ini akan mencatat pengakuan pendapatan pada tanggal hari ini.
                    </p>
                  </div>
                </div>
                <label className="flex items-center gap-2 cursor-pointer font-semibold text-amber-900 dark:text-amber-100">
                  <input
                    type="checkbox"
                    checked={checkInDateMismatchConfirmed}
                    onChange={(e) => setCheckInDateMismatchConfirmed(e.target.checked)}
                    className="rounded border-amber-500"
                  />
                  <span>Saya sudah memastikan tamu benar-benar main hari ini dan tetap melanjutkan Check-In</span>
                </label>
                <Input
                  type="text"
                  value={checkInDateMismatchReason}
                  onChange={(e) => setCheckInDateMismatchReason(e.target.value)}
                  placeholder="Catatan alasan beda tanggal (opsional, tercatat di Audit Log)..."
                  className="h-8 text-xs bg-background"
                />
              </div>
            ) : null}

            {/* Target Layanan yang Ingin Di-Check-In */}
            {type === "ALL" && [checkInUnits.length > 0, checkInParasailingUnits.length > 0, checkInPartnerUnits.length > 0].filter(Boolean).length > 1 ? (
              <div className="space-y-2">
                <FieldLabel className="text-xs font-bold text-foreground">
                  Target Pelepasan Sesi Wahana *
                </FieldLabel>
                <div className="flex items-center gap-1.5 p-1 bg-background rounded-lg border border-border w-fit text-xs font-semibold flex-wrap">
                  {checkInUnits.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setCheckInReleaseTarget("JETSKI")}
                      className={cn(
                        "flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all cursor-pointer",
                        checkInReleaseTarget === "JETSKI"
                          ? "bg-sky-500/15 text-sky-700 dark:text-sky-300 font-bold border border-sky-500/30 shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <Waves className="size-3.5 text-sky-500" />
                      <span>Lepas Jetski Saja ({checkInUnits.length})</span>
                    </button>
                  ) : null}

                  {checkInParasailingUnits.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setCheckInReleaseTarget("PARASAILING")}
                      className={cn(
                        "flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all cursor-pointer",
                        checkInReleaseTarget === "PARASAILING"
                          ? "bg-indigo-500/15 text-indigo-700 dark:text-indigo-300 font-bold border border-indigo-500/30 shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <Parachute className="size-3.5 text-indigo-500" />
                      <span>Lepas Parasailing Saja ({checkInParasailingUnits.length})</span>
                    </button>
                  ) : null}

                  {checkInPartnerUnits.length > 0 ? (
                    <button
                      type="button"
                      onClick={() => setCheckInReleaseTarget("PARTNER")}
                      className={cn(
                        "flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all cursor-pointer",
                        checkInReleaseTarget === "PARTNER"
                          ? "bg-teal-500/15 text-teal-700 dark:text-teal-300 font-bold border border-teal-500/30 shadow-xs"
                          : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <Handshake className="size-3.5 text-teal-500" />
                      <span>Lepas Partner Saja ({checkInPartnerUnits.length})</span>
                    </button>
                  ) : null}

                  <button
                    type="button"
                    onClick={() => setCheckInReleaseTarget("ALL")}
                    className={cn(
                      "flex items-center gap-1.5 px-3 py-1.5 rounded-md transition-all cursor-pointer",
                      checkInReleaseTarget === "ALL"
                        ? "bg-primary text-primary-foreground font-bold shadow-xs"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <span>Lepas Seluruhnya</span>
                  </button>
                </div>
              </div>
            ) : null}

            {/* 1. Alokasi Armada Jetski Fisik & Pemandu Trip */}
            {(type === "ALL" || type === "JETSKI") && (checkInReleaseTarget === "JETSKI" || checkInReleaseTarget === "ALL") && checkInUnits.length > 0 ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <Waves className="size-4 text-orange-500" />
                    <span>Alokasi Armada Jetski Fisik ({checkInUnits.length} Unit)</span>
                  </p>
                </div>

                {/* Kapten Jetski (Pemandu Trip Booking - BISA 1 ATAU LEBIH ORANG) */}
                <div className="rounded-xl border border-orange-500/30 bg-orange-500/5 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <FieldLabel className="text-xs font-bold text-orange-600 dark:text-orange-400">
                        Kapten Jetski (Pemandu Trip Booking) *
                      </FieldLabel>
                      <p className="text-[11px] text-muted-foreground">
                        Wajib memilih minimal 1 orang kru Kapten Jetski yang bertugas memandu trip ini (bisa memilih lebih dari 1 orang).
                      </p>
                    </div>
                    <Badge variant="outline" className="text-[10px] font-mono border-orange-500/40 text-orange-600 dark:text-orange-400 bg-orange-500/10">
                      {checkInCaptainIds.length} Kapten Terpilih
                    </Badge>
                  </div>

                  {/* Badges Captain Jetski Terpilih */}
                  <div className="flex flex-wrap gap-1.5 min-h-[32px] p-2 rounded-lg border border-border bg-background">
                    {checkInCaptainIds.length === 0 ? (
                      <span className="text-xs text-muted-foreground italic">Belum ada Captain Jetski yang dipilih.</span>
                    ) : (
                      checkInCaptainIds.map((id) => {
                        const cap = captains.find((c) => String(c.captain_id) === id)
                        return (
                          <Badge
                            key={id}
                            variant="secondary"
                            className="bg-orange-500/15 text-orange-700 dark:text-orange-300 border border-orange-500/30 text-xs font-medium gap-1.5 py-0.5 px-2"
                          >
                            <span>{cap?.name || `Captain #${id}`}</span>
                            <button
                              type="button"
                              onClick={() => {
                                setCheckInCaptainIds((prev) => prev.filter((item) => item !== id))
                              }}
                              className="hover:text-rose-500 focus:outline-hidden"
                              title="Hapus"
                            >
                              <X className="size-3" />
                            </button>
                          </Badge>
                        )
                      })
                    )}
                  </div>

                  {/* Dropdown Tambah Captain Jetski */}
                  <div className="flex gap-2">
                    <Select
                      value=""
                      onValueChange={(val) => {
                        if (!val) return
                        if (!checkInCaptainIds.includes(val)) {
                          setCheckInCaptainIds((prev) => [...prev, val])
                        }
                      }}
                    >
                      <SelectTrigger id="captain_jetski_booking_select" className="bg-background text-xs">
                        <SelectValue placeholder="+ Tambah Captain Jetski" />
                      </SelectTrigger>
                      <SelectContent>
                        {captains.map((c) => (
                          <SelectItem
                            key={c.captain_id}
                            value={String(c.captain_id)}
                            disabled={checkInCaptainIds.includes(String(c.captain_id))}
                          >
                            {c.name} {checkInCaptainIds.includes(String(c.captain_id)) ? "(Sudah dipilih)" : ""}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Slot Pemilihan Armada Jetski per Unit */}
                {checkInUnits.map((u, idx) => {
                  const unitDisplayNum = idx + 1
                  return (
                    <div
                      key={idx}
                      className="rounded-xl border border-border bg-muted/30 p-3.5 space-y-3"
                    >
                      <div className="flex items-center justify-between border-b border-border/60 pb-2">
                        <span className="text-xs font-bold text-foreground">
                          Unit #{unitDisplayNum} {u.rateName ? `· ${u.rateName}` : ""}
                        </span>
                        <Badge variant="outline" className="text-[10px] font-mono">
                          Alokasi Jetski #{unitDisplayNum}
                        </Badge>
                      </div>

                      <div className="grid grid-cols-1 gap-3 text-xs">
                        <Field className="gap-1.5">
                          <FieldLabel htmlFor={`jetski_select_${idx}`}>Unit Jetski Fisik *</FieldLabel>
                          <Select
                            value={u.jetskiId}
                            onValueChange={(val) => val && handleUnitJetskiChange(idx, val)}
                          >
                            <SelectTrigger id={`jetski_select_${idx}`} className="bg-card text-xs h-9">
                              <SelectValue placeholder="Pilih armada jetski" />
                            </SelectTrigger>
                            <SelectContent>
                              {sortedJetskis.map((j) => {
                                const isChosenInOtherSlot = checkInUnits.some(
                                  (other, oIdx) => oIdx !== idx && other.jetskiId === String(j.jetski_id)
                                )
                                const isAvailable = j.status === "AVAILABLE"

                                return (
                                  <SelectItem
                                    key={j.jetski_id}
                                    value={String(j.jetski_id)}
                                    disabled={isChosenInOtherSlot || (!isAvailable && u.jetskiId !== String(j.jetski_id))}
                                  >
                                    {j.jetski_name} ({j.jetski_code}) — [{j.status}]
                                    {isChosenInOtherSlot ? " [Dipilih slot lain]" : ""}
                                  </SelectItem>
                                )
                              })}
                            </SelectContent>
                          </Select>
                        </Field>
                      </div>
                    </div>
                  )
                })}
              </div>
            ) : null}

            {/* 2. Pelepasan Sesi Parasailing */}
            {(type === "ALL" || type === "PARASAILING") && (checkInReleaseTarget === "PARASAILING" || checkInReleaseTarget === "ALL") && checkInParasailingUnits.length > 0 ? (
              <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/5 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <Parachute className="size-4 text-indigo-500" />
                    <span>Pelepasan Wahana Parasailing ({checkInParasailingUnits.length} Sesi)</span>
                  </p>
                  <Badge variant="parasailing" size="sm">Siap Terbang</Badge>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Aktivitas Parasailing tidak mengunci unit armada jetski fisik. Tim kru speedboat siap memandu lepas landas di danau.
                </p>
              </div>
            ) : null}

            {/* 3. Kru Pilot Drone (Level Booking) */}
            {((type === "ALL" || type === "JETSKI") && (checkInReleaseTarget === "JETSKI" || checkInReleaseTarget === "ALL") && checkInDroneSummary.totalJetskiDroneUnits > 0) ||
              ((type === "ALL" || type === "PARASAILING") && (checkInReleaseTarget === "PARASAILING" || checkInReleaseTarget === "ALL") && checkInDroneSummary.totalParasailingDroneUnits > 0) ? (
              <div className="rounded-xl border border-purple-500/30 bg-purple-500/5 p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                      <AirplaneTilt className="size-4 text-purple-500" />
                      <span>Penugasan Pilot Drone (Dokumentasi)</span>
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Pilih pilot drone yang bertugas (bisa 1 pilot untuk seluruh dokumentasi, atau beberapa pilot).
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {(checkInReleaseTarget === "JETSKI" || checkInReleaseTarget === "ALL") && checkInDroneSummary.totalJetskiDroneUnits > 0 && type !== "PARASAILING" ? (
                      <Badge variant="outline" className="text-[10px] font-mono border-purple-500/40 text-purple-600 bg-purple-500/10">
                        {checkInDroneSummary.totalJetskiDroneUnits} Drone Jetski
                      </Badge>
                    ) : null}
                    {(checkInReleaseTarget === "PARASAILING" || checkInReleaseTarget === "ALL") && checkInDroneSummary.totalParasailingDroneUnits > 0 && type !== "JETSKI" ? (
                      <Badge variant="outline" className="text-[10px] font-mono border-sky-500/40 text-sky-600 bg-sky-500/10">
                        {checkInDroneSummary.totalParasailingDroneUnits} Drone Parasailing
                      </Badge>
                    ) : null}
                  </div>
                </div>

                {/* Pilot Drone Jetski (Jika ada paket drone jetski) */}
                {(type === "ALL" || type === "JETSKI") && (checkInReleaseTarget === "JETSKI" || checkInReleaseTarget === "ALL") && checkInDroneSummary.totalJetskiDroneUnits > 0 ? (
                  <div className="space-y-2 pt-1 border-t border-purple-500/20">
                    <div className="flex items-center justify-between">
                      <FieldLabel className="text-xs font-bold text-purple-600 dark:text-purple-400">
                        Pilot Drone Jetski *
                      </FieldLabel>
                      <Badge variant="outline" className="text-[10px] font-mono border-purple-500/40 text-purple-600 bg-purple-500/10">
                        {checkInPilotDroneJetskiIds.length} Pilot Terpilih
                      </Badge>
                    </div>

                    <div className="flex flex-wrap gap-1.5 min-h-[32px] p-2 rounded-lg border border-border bg-background">
                      {checkInPilotDroneJetskiIds.length === 0 ? (
                        <span className="text-xs text-muted-foreground italic">Belum ada Pilot Drone Jetski yang dipilih.</span>
                      ) : (
                        checkInPilotDroneJetskiIds.map((id) => {
                          const p = pilotDroneJetskis.find((item) => String(item.pilot_drone_jetski_id) === id)
                          return (
                            <Badge
                              key={id}
                              variant="secondary"
                              className="bg-purple-500/15 text-purple-700 dark:text-purple-300 border border-purple-500/30 text-xs font-medium gap-1.5 py-0.5 px-2"
                            >
                              <span>{p?.name || `Pilot #${id}`}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setCheckInPilotDroneJetskiIds((prev) => prev.filter((item) => item !== id))
                                }}
                                className="hover:text-rose-500 focus:outline-hidden"
                                title="Hapus"
                              >
                                <X className="size-3" />
                              </button>
                            </Badge>
                          )
                        })
                      )}
                    </div>

                    <div className="flex gap-2">
                      <Select
                        value=""
                        onValueChange={(val) => {
                          if (!val) return
                          if (!checkInPilotDroneJetskiIds.includes(val)) {
                            setCheckInPilotDroneJetskiIds((prev) => [...prev, val])
                          }
                        }}
                      >
                        <SelectTrigger id="pilot_drone_jetski_select" className="bg-background text-xs">
                          <SelectValue placeholder="+ Tambah Pilot Drone Jetski" />
                        </SelectTrigger>
                        <SelectContent>
                          {pilotDroneJetskis.map((p) => (
                            <SelectItem
                              key={p.pilot_drone_jetski_id}
                              value={String(p.pilot_drone_jetski_id)}
                              disabled={checkInPilotDroneJetskiIds.includes(String(p.pilot_drone_jetski_id))}
                            >
                              {p.name} {checkInPilotDroneJetskiIds.includes(String(p.pilot_drone_jetski_id)) ? "(Sudah dipilih)" : ""}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                ) : null}

                {/* Pilot Drone Parasailing (Jika ada paket drone parasailing) */}
                {(type === "ALL" || type === "PARASAILING") && (checkInReleaseTarget === "PARASAILING" || checkInReleaseTarget === "ALL") && checkInDroneSummary.totalParasailingDroneUnits > 0 ? (
                  <div className="space-y-2 pt-1 border-t border-purple-500/20">
                    <div className="flex items-center justify-between">
                      <FieldLabel className="text-xs font-bold text-sky-600 dark:text-sky-400">
                        Pilot Drone Parasailing *
                      </FieldLabel>
                      <Badge variant="outline" className="text-[10px] font-mono border-sky-500/40 text-sky-600 bg-sky-500/10">
                        {checkInPilotDroneParasailingIds.length} Pilot Terpilih
                      </Badge>
                    </div>

                    <div className="flex flex-wrap gap-1.5 min-h-[32px] p-2 rounded-lg border border-border bg-background">
                      {checkInPilotDroneParasailingIds.length === 0 ? (
                        <span className="text-xs text-muted-foreground italic">Belum ada Pilot Drone Parasailing yang dipilih.</span>
                      ) : (
                        checkInPilotDroneParasailingIds.map((id) => {
                          const p = pilotDroneParasailings.find((item) => String(item.pilot_drone_parasailing_id) === id)
                          return (
                            <Badge
                              key={id}
                              variant="secondary"
                              className="bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30 text-xs font-medium gap-1.5 py-0.5 px-2"
                            >
                              <span>{p?.name || `Pilot #${id}`}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  setCheckInPilotDroneParasailingIds((prev) => prev.filter((item) => item !== id))
                                }}
                                className="hover:text-rose-500 focus:outline-hidden"
                                title="Hapus"
                              >
                                <X className="size-3" />
                              </button>
                            </Badge>
                          )
                        })
                      )}
                    </div>

                    <div className="flex gap-2">
                      <Select
                        value=""
                        onValueChange={(val) => {
                          if (!val) return
                          if (!checkInPilotDroneParasailingIds.includes(val)) {
                            setCheckInPilotDroneParasailingIds((prev) => [...prev, val])
                          }
                        }}
                      >
                        <SelectTrigger id="pilot_drone_parasailing_select" className="bg-background text-xs">
                          <SelectValue placeholder="+ Tambah Pilot Drone Parasailing" />
                        </SelectTrigger>
                        <SelectContent>
                          {pilotDroneParasailings.map((p) => (
                            <SelectItem
                              key={p.pilot_drone_parasailing_id}
                              value={String(p.pilot_drone_parasailing_id)}
                              disabled={checkInPilotDroneParasailingIds.includes(String(p.pilot_drone_parasailing_id))}
                            >
                              {p.name} {checkInPilotDroneParasailingIds.includes(String(p.pilot_drone_parasailing_id)) ? "(Sudah dipilih)" : ""}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}

            {/* 4. Pelepasan Sesi Wahana Partner */}
            {(type === "ALL" || type === "PARTNER") && (checkInReleaseTarget === "PARTNER" || checkInReleaseTarget === "ALL") && checkInPartnerUnits.length > 0 ? (
              <div className="rounded-xl border border-teal-500/30 bg-teal-500/5 p-3.5 space-y-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <Handshake className="size-4 text-teal-600" />
                    <span>Pelepasan Wahana Partner ({checkInPartnerUnits.length} Sesi)</span>
                  </p>
                  <Badge variant="outline" size="sm" className="border-teal-500/40 text-teal-700 bg-teal-500/10">
                    Vendor Rekanan
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground">
                  Wahana ini disediakan oleh pihak rekanan luar. Serahkan tiket/tamu kepada penanggung jawab wahana partner di lokasi.
                </p>
                <div className="space-y-2">
                  {checkInPartnerUnits.map((pu, puIdx) => (
                    <div key={puIdx} className="p-2.5 rounded-lg border border-teal-500/20 bg-background space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-foreground">
                          {puIdx + 1}. {pu.rateName}
                        </span>
                        <Badge variant="outline" size="sm" className="text-[10px]">
                          Unit Partner
                        </Badge>
                      </div>
                      <Input
                        placeholder="Catatan serah terima / nama pengelola rekanan (opsional)"
                        value={pu.notes || ""}
                        onChange={(e) => {
                          const updated = [...checkInPartnerUnits]
                          updated[puIdx] = { ...updated[puIdx], notes: e.target.value }
                          setCheckInPartnerUnits(updated)
                        }}
                        className="text-xs"
                      />
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setCheckInModalOpen(false)}>
                Batal
              </Button>
              {selectedBookingInModal && selectedBookingPaymentInfo && !selectedBookingPaymentInfo.isEligibleForCheckIn ? (
                <Button render={<Link href="/pembayaran" />} variant="default" className="bg-rose-600 text-white hover:bg-rose-700 gap-1.5">
                  <CreditCard className="size-4" /> Buka Kasir Pembayaran
                </Button>
              ) : (
                <Button
                  type="submit"
                  disabled={
                    isSubmitting ||
                    Boolean(
                      selectedBookingInModal &&
                      (selectedBookingInModal.booking_date || "").slice(0, 10) !== getTodayWibDateString() &&
                      !checkInDateMismatchConfirmed
                    )
                  }
                  className="bg-orange-500 text-white hover:bg-orange-600"
                >
                  {isSubmitting ? <Spinner className="size-4 mr-1.5" /> : <NavigationArrow className="size-4 mr-1.5" />}
                  Mulai Sesi {checkInReleaseTarget === "JETSKI" ? `(${checkInUnits.length} Jetski)` : checkInReleaseTarget === "PARASAILING" ? `(${checkInParasailingUnits.length} Parasailing)` : checkInReleaseTarget === "PARTNER" ? `(${checkInPartnerUnits.length} Partner)` : `(${checkInUnits.length + checkInParasailingUnits.length + checkInPartnerUnits.length} Item)`}
                </Button>
              )}
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Check-Out Dialog (Multi-Unit per Booking Supported) */}
      <Dialog open={checkOutModalOpen} onOpenChange={setCheckOutModalOpen}>
        <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {selectedBookingForCheckOut
                ? `Selesai Sesi (Check-Out): ${selectedBookingForCheckOut.booking_number}`
                : `Selesai Rental (Check-Out): ${activeJetski?.jetski_code || "Armada"}`}
            </DialogTitle>
            <DialogDescription>
              {selectedBookingForCheckOut && checkOutBookingUnits.length > 0
                ? `Konfirmasi penyelesaian sesi untuk ${checkOutBookingUnits.length} unit armada yang disewa oleh ${selectedBookingForCheckOut.customer?.customer_name || "Tamu"}.`
                : selectedBookingForCheckOut
                  ? `Konfirmasi penyelesaian sesi aktivitas wisata untuk ${selectedBookingForCheckOut.customer?.customer_name || "Tamu"}.`
                  : "Konfirmasi penyelesaian sesi rental untuk mengembalikan status armada menjadi siap berlayar."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitCheckOut} className="space-y-4">
            {/* List Units to Check-Out */}
            <div className="space-y-3">
              {checkOutBookingUnits.length === 0 && selectedBookingForCheckOut ? (
                <div className="rounded-xl border border-sky-500/30 bg-sky-500/5 p-4 text-center space-y-1.5">
                  <Parachute className="size-8 text-sky-500 mx-auto" />
                  <p className="text-xs font-semibold text-foreground">
                    Penyelesaian Aktivitas Non-Armada (Parasailing / Partner / Drone)
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    Booking ini tidak menggunakan armada Jetski bermesin. Klik tombol di bawah untuk menyelesaikan sesi dan memperbarui status booking menjadi Selesai (COMPLETED).
                  </p>
                </div>
              ) : null}

              {checkOutBookingUnits.map((u, idx) => {
                const isPartner = u.serviceType === "PARTNER"
                const isParasailing = u.serviceType === "PARASAILING" || (!u.jetskiId && !u.hourStart && !isPartner)
                return (
                  <div key={idx} className="rounded-xl border border-border bg-card p-3.5 space-y-3 shadow-xs">
                    <div className="flex items-center justify-between border-b border-border/60 pb-2">
                      <div className="flex items-center gap-1.5">
                        {isPartner ? (
                          <Badge variant="outline" size="sm" className="border-teal-500/40 text-teal-700 dark:text-teal-300 bg-teal-500/10">
                            <Handshake className="size-3 mr-1" />
                            <span>Partner</span>
                          </Badge>
                        ) : isParasailing ? (
                          <Badge variant="parasailing" size="sm">
                            <Parachute className="size-3 mr-1" />
                            <span>Parasailing</span>
                          </Badge>
                        ) : (
                          <Badge variant="jetski" size="sm">
                            <Waves className="size-3 mr-1" />
                            <span>{u.jetskiCode}</span>
                          </Badge>
                        )}
                        <span className="text-xs font-bold text-foreground">
                          {u.jetskiName}
                        </span>
                      </div>
                      {isPartner ? (
                        <span className="text-[11px] text-teal-600 dark:text-teal-400 font-semibold">
                          Wahana Rekanan
                        </span>
                      ) : !isParasailing ? (
                        <div className="text-[11px] text-muted-foreground">
                          Jam Mesin: <span className="font-mono font-semibold text-foreground">{u.hourStart || 0} Jam</span>
                        </div>
                      ) : (
                        <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                          Aktivitas Non-Armada
                        </span>
                      )}
                    </div>

                    {isPartner ? (
                      <div className="p-2.5 bg-teal-500/10 border border-teal-500/30 rounded-lg text-xs text-teal-700 dark:text-teal-300 flex items-center gap-2">
                        <Handshake className="size-4 shrink-0 text-teal-600" />
                        <span>Sesi wahana partner selesai. Klik tombol di bawah untuk menyelesaikan sesi rekanan ini.</span>
                      </div>
                    ) : isParasailing ? (
                      <div className="p-2.5 bg-indigo-500/10 border border-indigo-500/30 rounded-lg text-xs text-indigo-700 dark:text-indigo-300 flex items-center gap-2">
                        <Parachute className="size-4 shrink-0 text-indigo-500" />
                        <span>Sesi parasailing telah selesai. Klik tombol di bawah untuk menutup sesi ini.</span>
                      </div>
                    ) : (
                      <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/30 rounded-lg text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2">
                        <CheckCircle className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                        <span>Sesi berlayar selesai. Armada akan kembali berstatus <strong>AVAILABLE (Siap Berlayar)</strong>.</span>
                      </div>
                    )}

                    <Field>
                      <FieldLabel htmlFor={`maint_note_${idx}`}>
                        {isPartner ? "Catatan Penyelesaian Sesi / Rekanan (Opsional)" : "Catatan Kondisi Unit / Kendala (Opsional)"}
                      </FieldLabel>
                      <Input
                        id={`maint_note_${idx}`}
                        placeholder={isPartner ? "Catatan dari rekanan atau tamu (opsional)" : "Kosongkan jika armada dalam kondisi normal & prima"}
                        value={u.maintenanceNote}
                        onChange={(e) => handleCheckOutUnitParamChange(idx, "maintenanceNote", e.target.value)}
                        className="text-xs mt-1"
                      />
                    </Field>
                  </div>
                )
              })}
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setCheckOutModalOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting} className="bg-emerald-600 text-white hover:bg-emerald-700 font-semibold">
                {isSubmitting ? <Spinner className="size-4 mr-1.5" /> : <CheckCircle className="size-4 mr-1.5" />}
                {checkOutBookingUnits.length > 0 ? `Selesaikan Check-Out (${checkOutBookingUnits.length} Unit)` : "Selesaikan Sesi Aktivitas"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Swap Unit Dialog (Penggantian Armada Rusak di Tengah Sesi) */}
      <Dialog open={swapModalOpen} onOpenChange={setSwapModalOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
              <Wrench className="size-5" /> Penggantian Unit Rusak (Swap Jetski)
            </DialogTitle>
            <DialogDescription>
              Tutup sesi armada yang bermasalah/rusak dan alihkan customer ke armada pengganti baru yang siap pakai.
            </DialogDescription>
          </DialogHeader>

          {swapTargetOp ? (
            <form onSubmit={handleSubmitSwap} className="space-y-4">
              {/* Info Unit Lama */}
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-3.5 space-y-2">
                <p className="text-xs font-bold text-rose-600 dark:text-rose-400 uppercase tracking-wider">
                  1. Data Unit Rusak / Lama ({swapTargetOp.jetski?.jetski_code || `JSK-${swapTargetOp.jetski_id}`})
                </p>

                <Field>
                  <FieldLabel htmlFor="swap_reason">Kendala / Kerusakan (Alasan Swap) *</FieldLabel>
                  <Input
                    id="swap_reason"
                    placeholder="Contoh: Mesin overheating, mati di tengah danau, dll."
                    value={swapDamageReason}
                    onChange={(e) => setSwapDamageReason(e.target.value)}
                    required
                    className="text-xs mt-1"
                  />
                </Field>
              </div>

              {/* Info Unit Pengganti Baru */}
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3.5 space-y-2">
                <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">
                  2. Armada Pengganti Baru (Siap Pakai)
                </p>

                <Field>
                  <FieldLabel htmlFor="swap_new_jetski">Pilih Unit Pengganti (AVAILABLE) *</FieldLabel>
                  <Select
                    value={swapNewJetskiId}
                    onValueChange={(val) => {
                      if (val) {
                        setSwapNewJetskiId(val)
                        const found = jetskis.find((j) => String(j.jetski_id) === val)
                        if (found) {
                          setSwapNewHourStart(String(found.hour_meter || 0))
                        }
                      }
                    }}
                  >
                    <SelectTrigger id="swap_new_jetski" className="bg-card mt-1">
                      <SelectValue placeholder="Pilih armada pengganti" />
                    </SelectTrigger>
                    <SelectContent>
                      {sortedJetskis
                        .filter((j) => j.status === "AVAILABLE" && j.jetski_id !== swapTargetOp.jetski_id)
                        .map((j) => (
                          <SelectItem key={j.jetski_id} value={String(j.jetski_id)}>
                            {j.jetski_name} ({j.jetski_code}) — HM: {j.hour_meter} Jam
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </Field>
              </div>

              <DialogFooter className="pt-2">
                <Button type="button" variant="outline" onClick={() => setSwapModalOpen(false)}>
                  Batal
                </Button>
                <Button type="submit" disabled={isSubmitting} className="bg-rose-600 hover:bg-rose-700 text-white font-semibold">
                  {isSubmitting ? <Spinner className="size-4 mr-1.5" /> : <Wrench className="size-4 mr-1.5" />}
                  Konfirmasi Ganti Unit
                </Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Dialog Update Manual Hour Meter Armada */}
      <Dialog open={hmModalOpen} onOpenChange={setHmModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Gauge className="size-5 text-orange-500" />
              <span>Update Hour Meter Armada</span>
            </DialogTitle>
            <DialogDescription>
              Input angka jam mesin fisik terbaru untuk unit{" "}
              <strong className="text-foreground">
                {selectedJetskiForHm?.jetski_name} ({selectedJetskiForHm?.jetski_code})
              </strong>
              .
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveManualHourMeter} className="space-y-4">
            <Field>
              <FieldLabel htmlFor="manual_hm_input">Hour Meter Fisik (Jam) *</FieldLabel>
              <Input
                id="manual_hm_input"
                type="number"
                step="0.1"
                min="0"
                value={manualHourMeter}
                onChange={(e) => setManualHourMeter(e.target.value)}
                placeholder="Contoh: 45.5"
                required
                className="font-mono text-base font-bold mt-1"
                autoFocus
              />
              <p className="text-xs text-muted-foreground mt-1.5">
                Nilai sebelumnya: <span className="font-mono font-semibold text-foreground">{selectedJetskiForHm?.hour_meter ?? 0} Jam</span>
              </p>
            </Field>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setHmModalOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting} className="bg-orange-500 text-white hover:bg-orange-600 font-semibold">
                {isSubmitting ? <Spinner className="size-4 mr-1.5" /> : <CheckCircle className="size-4 mr-1.5" />}
                Simpan Hour Meter
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Extend Dialog */}
      <Dialog open={extendModalOpen} onOpenChange={setExtendModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Perpanjang Durasi Sewa</DialogTitle>
            <DialogDescription>
              Tambahkan slot waktu bermain untuk booking {activeOp?.booking?.booking_number || activeOp?.operation_number || ""}.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitExtend} className="space-y-4">
            <FieldGroup className="space-y-3">
              <Field>
                <FieldLabel htmlFor="extend_dur">Tambahan Waktu</FieldLabel>
                <Select
                  value={String(extendMinutes)}
                  onValueChange={(val) => {
                    const m = Number(val)
                    setExtendMinutes(m)
                    setExtendAmount(m === 15 ? 450000 : m === 30 ? 750000 : 1300000)
                  }}
                >
                  <SelectTrigger id="extend_dur">
                    <SelectValue placeholder="Pilih tambahan durasi" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="15">+15 Menit (Rp 450.000)</SelectItem>
                    <SelectItem value="30">+30 Menit (Rp 750.000)</SelectItem>
                    <SelectItem value="60">+1 Jam (Rp 1.300.000)</SelectItem>
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="extend_reason">Alasan Perpanjangan *</FieldLabel>
                <Input
                  id="extend_reason"
                  value={extendReason}
                  onChange={(e) => setExtendReason(e.target.value)}
                  required
                />
              </Field>
            </FieldGroup>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setExtendModalOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting} className="bg-orange-500 hover:bg-orange-600 text-white font-semibold">
                {isSubmitting ? <Spinner className="size-4 mr-1.5" /> : <Clock className="size-4 mr-1.5" />}
                Konfirmasi Perpanjang
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Konfirmasi Batal Check-In (Undo Check-In) */}
      <Dialog open={undoCheckInModalOpen} onOpenChange={setUndoCheckInModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
              <ArrowCounterClockwise className="size-5" weight="bold" />
              <span>Batalkan Check-In Operasional</span>
            </DialogTitle>
            <DialogDescription>
              Anda akan membatalkan status check-in untuk booking{" "}
              <strong className="font-mono text-foreground">{selectedBookingForUndo?.booking_number}</strong> (
              {selectedBookingForUndo?.customer?.customer_name || "Tamu"}).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitUndoCheckIn} className="space-y-4">
            <Alert className="border-amber-500/40 bg-amber-500/10 text-xs">
              <WarningCircle className="size-4 text-amber-600 dark:text-amber-400" />
              <AlertTitle className="text-xs font-bold text-amber-800 dark:text-amber-300">
                Dampak Pembatalan Check-In:
              </AlertTitle>
              <AlertDescription className="text-[11px] text-amber-700 dark:text-amber-300/90 space-y-1 mt-1">
                <p>• Status unit armada dikembalikan menjadi <strong>AVAILABLE</strong>.</p>
                <p>• Sesi berlayar aktif dihapus sehingga tidak mengotori laporan jam terbang kru.</p>
                <p>• Booking kembali ke status <strong>CONFIRMED</strong> (Antrean) dan jadwalnya dapat diubah ulang.</p>
              </AlertDescription>
            </Alert>

            <FieldGroup className="space-y-3">
              <Field>
                <FieldLabel htmlFor="undo_checkin_preset">Pilih Alasan Pembatalan *</FieldLabel>
                <Select value={undoReasonPreset} onValueChange={(v) => setUndoReasonPreset(v || "")}>
                  <SelectTrigger id="undo_checkin_preset">
                    <SelectValue placeholder="Pilih alasan pembatalan check-in" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Salah klik booking / unit oleh petugas">
                      Salah klik booking / unit oleh petugas
                    </SelectItem>
                    <SelectItem value="Cuaca buruk mendadak sebelum berlayar">
                      Cuaca buruk mendadak sebelum berlayar
                    </SelectItem>
                    <SelectItem value="Kendala teknis armada saat akan berangkat">
                      Kendala teknis armada saat akan berangkat
                    </SelectItem>
                    <SelectItem value="Tamu batal naik & meminta pindah jadwal (Reschedule)">
                      Tamu batal naik & meminta pindah jadwal (Reschedule)
                    </SelectItem>
                    <SelectItem value="LAINNYA">Alasan lainnya (tulis manual)</SelectItem>
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="undo_checkin_custom">
                  {undoReasonPreset === "LAINNYA" ? "Detail Alasan Wajib *" : "Catatan Tambahan (Opsional)"}
                </FieldLabel>
                <Textarea
                  id="undo_checkin_custom"
                  rows={2}
                  value={undoCustomReason}
                  onChange={(e) => setUndoCustomReason(e.target.value)}
                  placeholder="Tuliskan keterangan alasan pembatalan check-in..."
                  required={undoReasonPreset === "LAINNYA"}
                  className="text-xs"
                />
              </Field>
            </FieldGroup>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setUndoCheckInModalOpen(false)}>
                Tutup
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={isSubmitting || !isUndoReasonValid}
                className="bg-rose-600 hover:bg-rose-700 text-white font-semibold gap-1.5 cursor-pointer"
              >
                {isSubmitting ? <Spinner className="size-4" /> : <ArrowCounterClockwise className="size-4" />}
                <span>Konfirmasi Batal Check-In</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Konfirmasi Batal Check-Out (Undo Check-Out) */}
      <Dialog open={undoCheckOutModalOpen} onOpenChange={setUndoCheckOutModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
              <ArrowCounterClockwise className="size-5" weight="bold" />
              <span>Batalkan Check-Out (Buka Kembali Sesi)</span>
            </DialogTitle>
            <DialogDescription>
              Anda akan membuka kembali sesi yang telah selesai untuk booking{" "}
              <strong className="font-mono text-foreground">{selectedBookingForUndo?.booking_number}</strong> (
              {selectedBookingForUndo?.customer?.customer_name || "Tamu"}).
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmitUndoCheckOut} className="space-y-4">
            <Alert className="border-amber-500/40 bg-amber-500/10 text-xs">
              <WarningCircle className="size-4 text-amber-600 dark:text-amber-400" />
              <AlertTitle className="text-xs font-bold text-amber-800 dark:text-amber-300">
                Syarat & Dampak Batal Check-Out:
              </AlertTitle>
              <AlertDescription className="text-[11px] text-amber-700 dark:text-amber-300/90 space-y-1 mt-1">
                <p>• Hanya diizinkan di hari yang sama sebelum <strong>Closing Transaksi</strong> kasir.</p>
                <p>• Unit Jetski terkait belum dipakai berlayar oleh tamu berikutnya.</p>
                <p>• Status sesi kembali menjadi <strong>IN_USE</strong> dan Hour Meter dikembalikan ke angka awal.</p>
              </AlertDescription>
            </Alert>

            <FieldGroup className="space-y-3">
              <Field>
                <FieldLabel htmlFor="undo_checkout_preset">Pilih Alasan Batal Check-Out *</FieldLabel>
                <Select value={undoReasonPreset} onValueChange={(v) => setUndoReasonPreset(v || "")}>
                  <SelectTrigger id="undo_checkout_preset">
                    <SelectValue placeholder="Pilih alasan batal check-out" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Salah klik unit / booking saat check-out">
                      Salah klik unit / booking saat check-out
                    </SelectItem>
                    <SelectItem value="Koreksi input angka Hour Meter / BBM akhir">
                      Koreksi input angka Hour Meter / BBM akhir
                    </SelectItem>
                    <SelectItem value="Tamu masih melanjutkan sesi berlayar di danau">
                      Tamu masih melanjutkan sesi berlayar di danau
                    </SelectItem>
                    <SelectItem value="LAINNYA">Alasan lainnya (tulis manual)</SelectItem>
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="undo_checkout_custom">
                  {undoReasonPreset === "LAINNYA" ? "Detail Alasan Wajib *" : "Catatan Tambahan (Opsional)"}
                </FieldLabel>
                <Textarea
                  id="undo_checkout_custom"
                  rows={2}
                  value={undoCustomReason}
                  onChange={(e) => setUndoCustomReason(e.target.value)}
                  placeholder="Tuliskan keterangan alasan pembukaan kembali check-out..."
                  required={undoReasonPreset === "LAINNYA"}
                  className="text-xs"
                />
              </Field>
            </FieldGroup>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setUndoCheckOutModalOpen(false)}>
                Tutup
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting || !isUndoReasonValid}
                className="bg-amber-600 hover:bg-amber-700 text-white font-semibold gap-1.5 cursor-pointer"
              >
                {isSubmitting ? <Spinner className="size-4" /> : <ArrowCounterClockwise className="size-4" />}
                <span>Konfirmasi Batal Check-Out</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* POP-UP MODAL: DETAIL OPERASIONAL & RESERVASI LENGKAP */}
      <BookingDetailModal
        booking={selectedBookingForDetail}
        open={detailModalOpen}
        hidePricing={true}
        onDeleted={() => loadAllData()}
        onUpdated={() => loadAllData()}
        onOpenChange={(open) => {
          setDetailModalOpen(open)
          if (!open) setSelectedBookingForDetail(null)
        }}
      />
    </div>
  )
}
