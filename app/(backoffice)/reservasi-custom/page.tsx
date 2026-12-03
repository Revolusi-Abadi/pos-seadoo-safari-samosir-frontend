"use client"

import { PageHeader } from "@/components/page-header"
import { PermissionGate } from "@/components/permission-gate"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { DatePicker } from "@/components/ui/date-picker"
import { FormFieldWrapper } from "@/components/ui/form-field-wrapper"
import { Input } from "@/components/ui/input"
import { RupiahInput } from "@/components/ui/rupiah-input"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import {
  ApiError,
  createCustomBooking,
  getCaptains,
  getCustomers,
  getDroneRates,
  getJetskiRates,
  getJetskis,
  getParasailingRates,
  getPartnerRates,
  getPaymentMethods,
  getPilotDroneJetskis,
  getPilotDroneParasailings,
  type Booking,
  type Captain,
  type CreateBookingDetailInput,
  type Customer,
  type DroneRate,
  type Jetski,
  type JetskiRate,
  type ParasailingRate,
  type PartnerRate,
  type PaymentMethod,
  type PilotDroneJetski,
  type PilotDroneParasailing,
} from "@/lib/api-client"
import { sectionCardClass, sectionHeroClass } from "@/lib/ui-style"
import { cn, formatRupiah, getTodayWibDateString } from "@/lib/utils"
import {
  CalendarBlank,
  CaretDown,
  CheckCircle,
  CreditCard,
  MagnifyingGlass,
  Plus,
  ShieldCheck,
  ShieldWarning,
  Trash,
  Users,
  WarningCircle,
  Waves,
  X,
} from "@phosphor-icons/react"
import Link from "next/link"
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import { toast } from "sonner"

type TargetStatus = "COMPLETED" | "CHECKED_IN" | "CONFIRMED" | "UNSETTLED"

type ItemRow = {
  id: string
  item_type: "JETSKI" | "PARASAILING" | "DRONE_JETSKI" | "DRONE_PARASAILING" | "WAHANA_PARTNER"
  rate_id: string
  quantity: number
  unit_price: number
  discount_amount: number
}

type PaymentRow = {
  id: string
  payment_method_id: string
  amount: number
  payment_date: string // YYYY-MM-DD
  payment_time: string // HH:mm
  reference_number: string
  notes: string
}

const NONE_OPTION = "__NONE__"

const ITEM_TYPE_LABELS: Record<ItemRow["item_type"], string> = {
  JETSKI: "Jetski",
  PARASAILING: "Parasailing",
  DRONE_JETSKI: "Drone Jetski",
  DRONE_PARASAILING: "Drone Parasailing",
  WAHANA_PARTNER: "Wahana Partner",
}

const TARGET_STATUS_OPTIONS: Array<{ value: TargetStatus; label: string }> = [
  {
    value: "COMPLETED",
    label: "COMPLETED — Selesai Main & Lunas (Masuk Lap. Pendapatan)",
  },
  {
    value: "UNSETTLED",
    label: "UNSETTLED — Selesai Main, Belum Lunas",
  },
  {
    value: "CHECKED_IN",
    label: "CHECKED_IN — Sedang Beroperasi / Aktif",
  },
  {
    value: "CONFIRMED",
    label: "CONFIRMED — Belum Check-In",
  },
]

function parseYmdToDate(ymd: string): Date | undefined {
  if (!ymd) return undefined
  const parts = ymd.split("-").map(Number)
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return undefined
  return new Date(parts[0], parts[1] - 1, parts[2])
}

function formatDateToYmd(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

function combineWibDateTimeToIso(dateYmd: string, timeHm: string): string {
  if (!dateYmd) return new Date().toISOString()
  const normalizedTime = timeHm && /^\d{2}:\d{2}$/.test(timeHm) ? timeHm : "10:00"
  return `${dateYmd}T${normalizedTime}:00+07:00`
}

export default function ReservasiCustomAdminPage() {
  const todayWib = useMemo(() => getTodayWibDateString(), [])

  // Master data
  const [isLoadingMaster, setIsLoadingMaster] = useState(true)
  const [customers, setCustomers] = useState<Customer[]>([])
  const [jetskiRates, setJetskiRates] = useState<JetskiRate[]>([])
  const [parasailingRates, setParasailingRates] = useState<ParasailingRate[]>([])
  const [droneRates, setDroneRates] = useState<DroneRate[]>([])
  const [partnerRates, setPartnerRates] = useState<PartnerRate[]>([])
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([])
  const [jetskis, setJetskis] = useState<Jetski[]>([])
  const [captains, setCaptains] = useState<Captain[]>([])
  const [pilotDroneJetskis, setPilotDroneJetskis] = useState<PilotDroneJetski[]>([])
  const [pilotDroneParasailings, setPilotDroneParasailings] = useState<PilotDroneParasailing[]>([])

  // Customer searchable combobox state
  const [customerId, setCustomerId] = useState("")
  const [customerSearch, setCustomerSearch] = useState("")
  const [isCustomerDropdownOpen, setIsCustomerDropdownOpen] = useState(false)
  const [highlightedCustomerIndex, setHighlightedCustomerIndex] = useState(0)
  const customerDropdownRef = useRef<HTMLDivElement>(null)
  const customerSearchInputRef = useRef<HTMLInputElement>(null)

  // Schedule & form states
  const [bookingDate, setBookingDate] = useState(todayWib)
  const [targetStatus, setTargetStatus] = useState<TargetStatus>("COMPLETED")
  const [checkInDate, setCheckInDate] = useState(todayWib)
  const [checkInTime, setCheckInTime] = useState("10:00")
  const [checkOutDate, setCheckOutDate] = useState(todayWib)
  const [checkOutTime, setCheckOutTime] = useState("10:30")
  const [additionalFee, setAdditionalFee] = useState<number>(0)
  const [additionalFeeNote, setAdditionalFeeNote] = useState("")
  const [notes, setNotes] = useState("")
  const [reason, setReason] = useState("")

  // Package rows
  const [items, setItems] = useState<ItemRow[]>([
    { id: "item-1", item_type: "JETSKI", rate_id: "", quantity: 1, unit_price: 0, discount_amount: 0 },
  ])

  // Payment rows
  const [payments, setPayments] = useState<PaymentRow[]>([
    {
      id: "pay-1",
      payment_method_id: "",
      amount: 0,
      payment_date: todayWib,
      payment_time: "10:00",
      reference_number: "",
      notes: "",
    },
  ])

  // Optional crew & fleet assignment (historical)
  const [selectedJetskiIds, setSelectedJetskiIds] = useState<number[]>([])
  const [selectedCaptainIds, setSelectedCaptainIds] = useState<number[]>([])
  const [selectedPilotDroneJetskiId, setSelectedPilotDroneJetskiId] = useState("")
  const [selectedPilotParasailingId, setSelectedPilotParasailingId] = useState("")
  const [selectedPilotDroneParasailingId, setSelectedPilotDroneParasailingId] = useState("")

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [createdBooking, setCreatedBooking] = useState<Booking | null>(null)

  useEffect(() => {
    let active = true
    Promise.all([
      getCustomers(),
      getJetskiRates(),
      getParasailingRates(),
      getDroneRates(),
      getPartnerRates().catch(() => [] as PartnerRate[]),
      getPaymentMethods(),
      getJetskis(),
      getCaptains(),
      getPilotDroneJetskis(),
      getPilotDroneParasailings(),
    ])
      .then(([custs, jRates, pRates, dRates, ptRates, pms, jsks, caps, pdjs, pdps]) => {
        if (!active) return
        setCustomers(custs || [])
        setJetskiRates(jRates || [])
        setParasailingRates(pRates || [])
        setDroneRates(dRates || [])
        setPartnerRates(ptRates || [])
        const activeMethods = (pms || []).filter((m) => m.is_active !== false)
        setPaymentMethods(activeMethods)
        setJetskis(jsks || [])
        setCaptains(caps || [])
        setPilotDroneJetskis(pdjs || [])
        setPilotDroneParasailings(pdps || [])
        if (activeMethods.length > 0) {
          setPayments((prev) =>
            prev.map((row, idx) =>
              idx === 0 && !row.payment_method_id
                ? { ...row, payment_method_id: String(activeMethods[0].payment_method_id) }
                : row
            )
          )
        }
      })
      .catch((err) => {
        toast.error(err instanceof ApiError ? err.message : "Gagal memuat data master.")
      })
      .finally(() => {
        if (active) setIsLoadingMaster(false)
      })

    return () => {
      active = false
    }
  }, [])

  const selectedCustomerObj = useMemo(
    () => customers.find((c) => String(c.customer_id) === customerId) || null,
    [customers, customerId]
  )

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase()
    if (!q) return customers.slice(0, 100)
    if (selectedCustomerObj && q === (selectedCustomerObj.customer_name || "").toLowerCase()) {
      return customers.slice(0, 100)
    }
    return customers
      .filter((c) => {
        const name = (c.customer_name || "").toLowerCase()
        const code = (c.customer_code || "").toLowerCase()
        const phone = (c.phone_number || "").toLowerCase()
        const partnerTag = c.customer_type === "CUSTOMER_PARTNER" ? "partner mitra" : "reguler regular"
        return name.includes(q) || code.includes(q) || phone.includes(q) || partnerTag.includes(q)
      })
      .slice(0, 100)
  }, [customers, customerSearch, selectedCustomerObj])

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        customerDropdownRef.current &&
        !customerDropdownRef.current.contains(event.target as Node)
      ) {
        setIsCustomerDropdownOpen(false)
        if (selectedCustomerObj) {
          setCustomerSearch(selectedCustomerObj.customer_name || "")
        }
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [selectedCustomerObj])

  // Sync default dates when bookingDate changes
  function handleBookingDateChange(nextDate: string) {
    setBookingDate(nextDate)
    if (nextDate) {
      setCheckInDate(nextDate)
      setCheckOutDate(nextDate)
      setPayments((prev) =>
        prev.map((p) => ({
          ...p,
          payment_date: nextDate,
        }))
      )
    }
  }

  const pricing = useMemo(() => {
    let subtotal = 0
    let totalDiscount = 0
    for (const it of items) {
      const gross = Math.max(0, Number(it.unit_price) || 0) * Math.max(1, Number(it.quantity) || 1)
      const disc = Math.min(gross, Math.max(0, Number(it.discount_amount) || 0))
      subtotal += gross
      totalDiscount += disc
    }
    const addFee = Math.max(0, Number(additionalFee) || 0)
    subtotal += addFee
    const grandTotal = Math.max(0, subtotal - totalDiscount)
    const totalPaid = payments.reduce((sum, p) => sum + Math.max(0, Number(p.amount) || 0), 0)
    return { subtotal, totalDiscount, grandTotal, totalPaid, balance: grandTotal - totalPaid }
  }, [items, additionalFee, payments])

  const hasJetskiItem = items.some((i) => i.item_type === "JETSKI" && i.rate_id)
  const hasParasailingItem = items.some((i) => i.item_type === "PARASAILING" && i.rate_id)

  function getRateOptions(itemType: ItemRow["item_type"]) {
    switch (itemType) {
      case "JETSKI":
        return jetskiRates.map((r) => ({ id: String(r.jetski_rate_id), name: r.rate_name, price: r.price }))
      case "PARASAILING":
        return parasailingRates.map((r) => ({ id: String(r.parasailing_rate_id), name: r.rate_name, price: r.price }))
      case "DRONE_JETSKI":
        return droneRates
          .filter((r) => !r.service_type || r.service_type === "JETSKI")
          .map((r) => ({ id: String(r.drone_rate_id), name: r.rate_name, price: r.price }))
      case "DRONE_PARASAILING":
        return droneRates
          .filter((r) => r.service_type === "PARASAILING")
          .map((r) => ({ id: String(r.drone_rate_id), name: r.rate_name, price: r.price }))
      case "WAHANA_PARTNER":
        return partnerRates.map((r) => ({ id: String(r.partner_rate_id), name: r.rate_name, price: r.price }))
    }
  }

  function updateItem(id: string, patch: Partial<ItemRow>) {
    setItems((prev) =>
      prev.map((row) => {
        if (row.id !== id) return row
        const next = { ...row, ...patch }
        if (patch.item_type && patch.item_type !== row.item_type) {
          next.rate_id = ""
          next.unit_price = 0
        }
        if (patch.rate_id !== undefined) {
          const found = getRateOptions(next.item_type).find((opt) => opt.id === patch.rate_id)
          if (found) next.unit_price = found.price
        }
        return next
      })
    )
  }

  function addItemRow() {
    setItems((prev) => [
      ...prev,
      {
        id: `item-${Date.now()}-${prev.length + 1}`,
        item_type: "JETSKI",
        rate_id: "",
        quantity: 1,
        unit_price: 0,
        discount_amount: 0,
      },
    ])
  }

  function removeItemRow(id: string) {
    setItems((prev) => (prev.length > 1 ? prev.filter((r) => r.id !== id) : prev))
  }

  function addPaymentRow() {
    setPayments((prev) => [
      ...prev,
      {
        id: `pay-${Date.now()}-${prev.length + 1}`,
        payment_method_id: paymentMethods[0] ? String(paymentMethods[0].payment_method_id) : "",
        amount: Math.max(0, pricing.balance),
        payment_date: bookingDate || todayWib,
        payment_time: checkInTime || "10:00",
        reference_number: "",
        notes: "",
      },
    ])
  }

  function removePaymentRow(id: string) {
    setPayments((prev) => prev.filter((r) => r.id !== id))
  }

  function fillFullPayment() {
    if (pricing.grandTotal <= 0) return
    if (payments.length === 0) {
      setPayments([
        {
          id: `pay-${Date.now()}`,
          payment_method_id: paymentMethods[0] ? String(paymentMethods[0].payment_method_id) : "",
          amount: pricing.grandTotal,
          payment_date: checkInDate || bookingDate || todayWib,
          payment_time: checkInTime || "10:00",
          reference_number: "",
          notes: "",
        },
      ])
    } else {
      setPayments((prev) =>
        prev.map((row, idx) => (idx === 0 ? { ...row, amount: pricing.grandTotal } : { ...row, amount: 0 }))
      )
    }
  }

  function toggleJetskiId(jetskiId: number) {
    setSelectedJetskiIds((prev) =>
      prev.includes(jetskiId) ? prev.filter((id) => id !== jetskiId) : [...prev, jetskiId]
    )
  }

  function toggleCaptainId(captainId: number) {
    setSelectedCaptainIds((prev) =>
      prev.includes(captainId) ? prev.filter((id) => id !== captainId) : [...prev, captainId]
    )
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()

    if (!customerId) {
      toast.error("Pilih pelanggan terlebih dahulu.")
      return
    }
    if (!bookingDate) {
      toast.error("Tanggal reservasi wajib diisi.")
      return
    }
    if (reason.trim().length < 10) {
      toast.error("Alasan pembuatan reservasi custom wajib diisi minimal 10 karakter.")
      return
    }

    const detailsPayload: CreateBookingDetailInput[] = []
    for (const row of items) {
      if (!row.rate_id) {
        toast.error("Pastikan setiap baris paket sudah dipilih tarifnya.")
        return
      }
      const rid = Number(row.rate_id)
      const detail: CreateBookingDetailInput = {
        item_type: row.item_type,
        quantity: Math.max(1, Number(row.quantity) || 1),
        unit_price: Math.max(0, Number(row.unit_price) || 0),
        discount_amount: Math.max(0, Number(row.discount_amount) || 0),
      }
      if (row.item_type === "JETSKI") detail.jetski_rate_id = rid
      else if (row.item_type === "PARASAILING") detail.parasailing_rate_id = rid
      else if (row.item_type === "WAHANA_PARTNER") detail.partner_rate_id = rid
      else detail.drone_rate_id = rid
      detailsPayload.push(detail)
    }

    const paymentsPayload = payments
      .filter((p) => Number(p.amount) > 0 && p.payment_method_id)
      .map((p) => ({
        payment_method_id: Number(p.payment_method_id),
        amount: Number(p.amount),
        payment_date: p.payment_date
          ? combineWibDateTimeToIso(p.payment_date, p.payment_time)
          : undefined,
        reference_number: p.reference_number.trim() || undefined,
        notes: p.notes.trim() || undefined,
      }))

    const startIso = combineWibDateTimeToIso(checkInDate || bookingDate, checkInTime)
    const endIso = combineWibDateTimeToIso(checkOutDate || bookingDate, checkOutTime)

    setIsSubmitting(true)
    try {
      const res = await createCustomBooking({
        customer_id: Number(customerId),
        booking_date: bookingDate,
        start_time: startIso,
        end_time: endIso,
        target_status: targetStatus,
        checked_in_at: targetStatus !== "CONFIRMED" ? startIso : undefined,
        checked_out_at: targetStatus === "COMPLETED" || targetStatus === "UNSETTLED" ? endIso : undefined,
        additional_fee: Math.max(0, Number(additionalFee) || 0),
        additional_fee_note: additionalFeeNote.trim() || undefined,
        notes: notes.trim() || undefined,
        details: detailsPayload,
        payments: paymentsPayload,
        jetski_ids: selectedJetskiIds.length > 0 ? selectedJetskiIds : undefined,
        pilot_jetski_ids: selectedCaptainIds.length > 0 ? selectedCaptainIds : undefined,
        pilot_drone_jetski_ids: selectedPilotDroneJetskiId ? [Number(selectedPilotDroneJetskiId)] : undefined,
        pilot_parasailing_ids: selectedPilotParasailingId ? [Number(selectedPilotParasailingId)] : undefined,
        pilot_drone_parasailing_ids: selectedPilotDroneParasailingId ? [Number(selectedPilotDroneParasailingId)] : undefined,
        reason: reason.trim(),
      })

      setCreatedBooking(res)
      toast.success(`Reservasi Custom ${res.booking_number} berhasil dibuat dan dicatat di Audit Log!`)
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal membuat reservasi custom."
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  const trimmedReasonLen = reason.trim().length

  return (
    <PermissionGate
      permission="BOOKING_CUSTOM_MANAGE"
      fallback={
        <div className="p-6">
          <Alert variant="destructive">
            <WarningCircle className="size-5" weight="fill" />
            <AlertTitle>Akses Terbatas (Khusus Administrator)</AlertTitle>
            <AlertDescription>
              Anda tidak memiliki hak akses <code>BOOKING_CUSTOM_MANAGE</code> untuk membuat Reservasi Custom / Backdated Entry.
            </AlertDescription>
          </Alert>
        </div>
      }
    >
      <div className="space-y-6 pb-12">
        <PageHeader className={sectionHeroClass}>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">
              ADMIN OVERRIDE &amp; BACKDATED ENTRY
            </p>
            <Badge
              variant="outline"
              size="sm"
              className="border-primary/40 bg-primary/10 text-primary font-semibold"
            >
              Audit Trail Aktif
            </Badge>
          </div>
          <h1 className="mt-2 font-heading text-3xl sm:text-4xl font-semibold text-foreground">
            Reservasi Custom Admin
          </h1>
          <p className="text-muted-foreground max-w-3xl">
            Buat reservasi susulan atau backdated dengan tanggal reservasi, pembayaran, check-in, dan check-out yang dapat diatur bebas oleh Admin.
            Seluruh transaksi diberi prefix <code className="font-mono font-semibold text-foreground">BKG-CST-...</code>, badge <strong>Custom Admin</strong>, dan tercatat khusus pada Audit Activity Log.
          </p>
        </PageHeader>

        {/* Guardrail Info Banner */}
        <Alert className="border-primary/30 bg-primary/5 text-foreground *:[svg]:text-primary">
          <ShieldWarning className="size-5" weight="duotone" />
          <AlertTitle className="font-semibold text-foreground">
            Guardrail Keamanan &amp; Akuntansi Aktif
          </AlertTitle>
          <AlertDescription className="text-xs text-muted-foreground space-y-1 mt-1 [&_p:not(:last-child)]:mb-1">
            <p>
              1. <strong className="text-foreground">System Time Immutable:</strong> Waktu pembuatan sistem (<code>created_at</code>) tetap tercatat waktu aktual saat ini; hanya tanggal bisnis (booking, bayar, check-in/out) yang di-custom.
            </p>
            <p>
              2. <strong className="text-foreground">Closing Period Lock:</strong> Pembuatan transaksi ke tanggal yang jurnal closing-nya sudah berstatus <strong className="text-foreground">APPROVED</strong> oleh Finance akan ditolak otomatis.
            </p>
            <p>
              3. <strong className="text-foreground">Isolasi Armada Real-Time:</strong> Untuk status historis <strong className="text-foreground">COMPLETED / UNSETTLED</strong>, status &amp; hour meter armada jetski saat ini di danau <strong className="text-foreground">tidak diubah</strong>.
            </p>
          </AlertDescription>
        </Alert>

        {createdBooking ? (
          <Alert variant="success">
            <CheckCircle className="size-5" weight="fill" />
            <AlertTitle className="font-bold">
              Reservasi Custom Berhasil Dibuat:{" "}
              <span className="font-mono">{createdBooking.booking_number}</span>
            </AlertTitle>
            <AlertDescription className="text-xs mt-1.5 flex flex-wrap items-center gap-2">
              <span>
                Status: <strong>{createdBooking.status}</strong> · Grand Total:{" "}
                <strong>{formatRupiah(createdBooking.grand_total)}</strong>
              </span>
              <div className="flex flex-wrap gap-2 mt-2 w-full">
                <Button render={<Link href="/reports/pendapatan" />} size="sm" variant="outline">
                  Cek Lap. Pendapatan
                </Button>
                <Button render={<Link href="/reports/reservasi" />} size="sm" variant="outline">
                  Cek Lap. Reservasi
                </Button>
                <Button render={<Link href="/reports/audit" />} size="sm" variant="outline">
                  Cek Audit Activity Log
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setCreatedBooking(null)
                    setReason("")
                    setNotes("")
                  }}
                >
                  Buat Reservasi Custom Lainnya
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        ) : null}

        {isLoadingMaster ? (
          <div className="flex h-48 items-center justify-center rounded-xl border border-border bg-card">
            <Spinner className="size-6 text-primary" />
            <span className="ml-2 text-sm text-muted-foreground">Memuat master data...</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-6">
              {/* 1. Pelanggan & Jadwal Custom */}
              <Card className={cn(sectionCardClass, "border-border shadow-xs overflow-visible relative z-20")}>
                <CardHeader className="border-b border-border/60 pb-4">
                  <CardTitle className="text-base flex items-center gap-2">
                    <CalendarBlank className="size-5 text-primary" weight="bold" />
                    <span>1. Pelanggan &amp; Tanggal Operasional Custom</span>
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Atur pelanggan, tanggal bisnis, status akhir transaksi, serta waktu check-in &amp; check-out (zona WIB).
                  </CardDescription>
                </CardHeader>
                <CardContent className="pt-4 space-y-4">
                  {/* Searchable Customer Combobox */}
                  <FormFieldWrapper
                    label="Pilih / Cari Pelanggan Terdaftar"
                    hint="Ketik nama, kode, nomor HP, atau 'partner'"
                    required
                  >
                    <div ref={customerDropdownRef} className="relative">
                      <div className="relative">
                        <MagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                        <Input
                          ref={customerSearchInputRef}
                          type="text"
                          value={customerSearch}
                          placeholder="Ketik nama pelanggan, kode, nomor HP, atau 'partner'..."
                          onFocus={() => {
                            if (!customerSearch && selectedCustomerObj) {
                              setCustomerSearch(selectedCustomerObj.customer_name || "")
                            }
                            setIsCustomerDropdownOpen(true)
                            setHighlightedCustomerIndex(0)
                          }}
                          onChange={(e) => {
                            setCustomerSearch(e.target.value)
                            setIsCustomerDropdownOpen(true)
                            setHighlightedCustomerIndex(0)
                          }}
                          onKeyDown={(e) => {
                            if (!isCustomerDropdownOpen && (e.key === "ArrowDown" || e.key === "Enter")) {
                              e.preventDefault()
                              setIsCustomerDropdownOpen(true)
                              return
                            }
                            if (e.key === "ArrowDown") {
                              e.preventDefault()
                              setHighlightedCustomerIndex((prev) =>
                                filteredCustomers.length > 0
                                  ? Math.min(prev + 1, filteredCustomers.length - 1)
                                  : 0
                              )
                            } else if (e.key === "ArrowUp") {
                              e.preventDefault()
                              setHighlightedCustomerIndex((prev) => Math.max(prev - 1, 0))
                            } else if (e.key === "Enter" && isCustomerDropdownOpen) {
                              e.preventDefault()
                              const picked = filteredCustomers[highlightedCustomerIndex]
                              if (picked) {
                                setCustomerId(String(picked.customer_id))
                                setCustomerSearch(picked.customer_name || "")
                                setIsCustomerDropdownOpen(false)
                              }
                            } else if (e.key === "Escape") {
                              setIsCustomerDropdownOpen(false)
                              if (selectedCustomerObj) {
                                setCustomerSearch(selectedCustomerObj.customer_name || "")
                              }
                            }
                          }}
                          className={cn(
                            "bg-background pl-9 pr-20 text-xs font-medium",
                            selectedCustomerObj && !isCustomerDropdownOpen && "border-primary/50 font-semibold text-foreground"
                          )}
                        />

                        <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                          {selectedCustomerObj?.phone_number && !isCustomerDropdownOpen ? (
                            <span className="font-mono text-[11px] text-muted-foreground hidden sm:inline">
                              {selectedCustomerObj.phone_number}
                            </span>
                          ) : null}
                          {selectedCustomerObj?.customer_type === "CUSTOMER_PARTNER" && !isCustomerDropdownOpen ? (
                            <Badge variant="outline" size="sm" className="border-primary/40 bg-primary/10 text-primary">
                              Partner
                            </Badge>
                          ) : null}
                          {customerSearch || customerId ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon-xs"
                              onClick={() => {
                                setCustomerId("")
                                setCustomerSearch("")
                                setIsCustomerDropdownOpen(true)
                                customerSearchInputRef.current?.focus()
                              }}
                              title="Hapus pilihan"
                            >
                              <X className="size-3.5" />
                            </Button>
                          ) : null}
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            tabIndex={-1}
                            onClick={() => setIsCustomerDropdownOpen((prev) => !prev)}
                          >
                            <CaretDown
                              className={cn(
                                "size-3.5 transition-transform duration-150",
                                isCustomerDropdownOpen && "rotate-180"
                              )}
                            />
                          </Button>
                        </div>
                      </div>

                      {isCustomerDropdownOpen ? (
                        <div className="absolute z-50 mt-1.5 w-full rounded-xl border border-border bg-popover text-popover-foreground shadow-lg overflow-hidden">
                          <div className="flex items-center justify-between border-b border-border/60 bg-muted/40 px-3 py-1.5 text-[11px] text-muted-foreground">
                            <span>
                              Menampilkan <strong>{filteredCustomers.length}</strong> dari {customers.length} pelanggan
                            </span>
                            {customerSearch.trim() ? (
                              <span className="font-mono text-[10px] text-primary">
                                Filter: &ldquo;{customerSearch.trim()}&rdquo;
                              </span>
                            ) : null}
                          </div>

                          <ScrollArea className="max-h-60">
                            <div className="divide-y divide-border/40">
                              {filteredCustomers.length > 0 ? (
                                filteredCustomers.map((c, idx) => {
                                  const isSelected = String(c.customer_id) === customerId
                                  const isHighlighted = idx === highlightedCustomerIndex
                                  const isPartner = c.customer_type === "CUSTOMER_PARTNER"
                                  return (
                                    <button
                                      key={c.customer_id}
                                      type="button"
                                      onMouseEnter={() => setHighlightedCustomerIndex(idx)}
                                      onClick={() => {
                                        setCustomerId(String(c.customer_id))
                                        setCustomerSearch(c.customer_name || "")
                                        setIsCustomerDropdownOpen(false)
                                      }}
                                      className={cn(
                                        "flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors cursor-pointer",
                                        isHighlighted ? "bg-primary/10 text-foreground" : "hover:bg-muted/60",
                                        isSelected && "bg-primary/15 font-semibold"
                                      )}
                                    >
                                      <div className="flex items-center gap-2 min-w-0">
                                        <span className="truncate font-medium text-foreground">
                                          {c.customer_name}
                                        </span>
                                        <span className="font-mono text-[11px] text-muted-foreground shrink-0">
                                          ({c.customer_code})
                                        </span>
                                        {isPartner ? (
                                          <Badge
                                            variant="outline"
                                            size="sm"
                                            className="border-primary/40 bg-primary/10 text-primary shrink-0"
                                          >
                                            Partner
                                          </Badge>
                                        ) : null}
                                      </div>
                                      <div className="flex items-center gap-2 shrink-0">
                                        <span className="font-mono text-[11px] text-muted-foreground">
                                          {c.phone_number || "-"}
                                        </span>
                                        {isSelected ? (
                                          <CheckCircle className="size-4 text-primary shrink-0" weight="fill" />
                                        ) : null}
                                      </div>
                                    </button>
                                  )
                                })
                              ) : (
                                <div className="p-4 text-center text-xs text-muted-foreground">
                                  Tidak ditemukan pelanggan dengan kata kunci{" "}
                                  <strong className="text-foreground">&ldquo;{customerSearch}&rdquo;</strong>.
                                </div>
                              )}
                            </div>
                          </ScrollArea>
                        </div>
                      ) : null}
                    </div>
                  </FormFieldWrapper>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormFieldWrapper label="Tanggal Reservasi (Booking Date)" required>
                      <DatePicker
                        value={parseYmdToDate(bookingDate)}
                        onChange={(date) => {
                          if (date) handleBookingDateChange(formatDateToYmd(date))
                        }}
                        placeholder="Pilih tanggal reservasi"
                      />
                    </FormFieldWrapper>

                    <FormFieldWrapper label="Status Akhir Booking" required>
                      <Select
                        value={targetStatus}
                        onValueChange={(val) => {
                          if (val) setTargetStatus(val as TargetStatus)
                        }}
                      >
                        <SelectTrigger className="bg-background">
                          <SelectValue placeholder="Pilih status akhir" />
                        </SelectTrigger>
                        <SelectContent>
                          {TARGET_STATUS_OPTIONS.map((opt) => (
                            <SelectItem key={opt.value} value={opt.value}>
                              {opt.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FormFieldWrapper>
                  </div>

                  <Separator />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <FormFieldWrapper label="Waktu Mulai / Check-In" hint="Zona WIB" required>
                      <div className="grid grid-cols-[1fr_110px] gap-2">
                        <DatePicker
                          value={parseYmdToDate(checkInDate)}
                          onChange={(date) => {
                            if (date) setCheckInDate(formatDateToYmd(date))
                          }}
                          placeholder="Tanggal"
                          formatString="d MMM yyyy"
                        />
                        <Input
                          type="time"
                          value={checkInTime}
                          onChange={(e) => setCheckInTime(e.target.value)}
                          required
                          className="font-mono bg-background"
                        />
                      </div>
                    </FormFieldWrapper>

                    <FormFieldWrapper label="Waktu Selesai / Check-Out" hint="Zona WIB" required>
                      <div className="grid grid-cols-[1fr_110px] gap-2">
                        <DatePicker
                          value={parseYmdToDate(checkOutDate)}
                          onChange={(date) => {
                            if (date) setCheckOutDate(formatDateToYmd(date))
                          }}
                          placeholder="Tanggal"
                          formatString="d MMM yyyy"
                        />
                        <Input
                          type="time"
                          value={checkOutTime}
                          onChange={(e) => setCheckOutTime(e.target.value)}
                          required
                          className="font-mono bg-background"
                        />
                      </div>
                    </FormFieldWrapper>
                  </div>
                </CardContent>
              </Card>

              {/* 2. Rincian Paket Wisata */}
              <Card className={cn(sectionCardClass, "border-border shadow-xs")}>
                <CardHeader className="border-b border-border/60 pb-4 flex flex-row items-center justify-between flex-wrap gap-2">
                  <div>
                    <CardTitle className="text-base flex items-center gap-2">
                      <Waves className="size-5 text-primary" weight="bold" />
                      <span>2. Rincian Paket Wahana</span>
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Tambahkan satu atau beberapa item paket wisata (Jetski, Parasailing, Drone, Wahana Partner).
                    </CardDescription>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addItemRow}
                    className="gap-1.5 border-primary/40 text-primary hover:bg-primary/10 hover:text-primary"
                  >
                    <Plus className="size-4" /> Tambah Paket
                  </Button>
                </CardHeader>
                <CardContent className="pt-4 space-y-3">
                  {items.map((row, idx) => {
                    const rateOpts = getRateOptions(row.item_type)
                    const lineGross = Math.max(0, Number(row.unit_price) || 0) * Math.max(1, Number(row.quantity) || 1)
                    const lineDisc = Math.min(lineGross, Math.max(0, Number(row.discount_amount) || 0))
                    const lineNet = Math.max(0, lineGross - lineDisc)

                    return (
                      <div
                        key={row.id}
                        className="rounded-xl border border-border/80 bg-muted/20 p-3.5 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" size="sm" className="border-primary/40 bg-primary/10 text-primary font-semibold">
                              Paket #{idx + 1}
                            </Badge>
                            <span className="text-xs font-medium text-muted-foreground">
                              {ITEM_TYPE_LABELS[row.item_type]}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-bold text-foreground">
                              {lineDisc > 0 ? (
                                <span className="line-through text-muted-foreground font-normal mr-1.5">
                                  {formatRupiah(lineGross)}
                                </span>
                              ) : null}
                              {formatRupiah(lineNet)}
                            </span>
                            <Button
                              type="button"
                              variant="destructive"
                              size="icon-sm"
                              onClick={() => removeItemRow(row.id)}
                              disabled={items.length <= 1}
                              title="Hapus baris"
                            >
                              <Trash className="size-4" />
                            </Button>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                          <div className="sm:col-span-4">
                            <FormFieldWrapper label="Tipe Wahana" required>
                              <Select
                                value={row.item_type}
                                onValueChange={(val) => {
                                  if (val) updateItem(row.id, { item_type: val as ItemRow["item_type"] })
                                }}
                              >
                                <SelectTrigger size="sm" className="bg-background">
                                  <SelectValue placeholder="Pilih tipe" />
                                </SelectTrigger>
                                <SelectContent>
                                  {(Object.keys(ITEM_TYPE_LABELS) as Array<ItemRow["item_type"]>).map((key) => (
                                    <SelectItem key={key} value={key}>
                                      {ITEM_TYPE_LABELS[key]}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </FormFieldWrapper>
                          </div>

                          <div className="sm:col-span-6">
                            <FormFieldWrapper label="Paket Tarif" required>
                              <Select
                                value={row.rate_id}
                                onValueChange={(val) => updateItem(row.id, { rate_id: val ? String(val) : "" })}
                              >
                                <SelectTrigger size="sm" className="bg-background">
                                  <SelectValue placeholder="Pilih paket tarif" />
                                </SelectTrigger>
                                <SelectContent>
                                  {rateOpts.map((opt) => (
                                    <SelectItem key={opt.id} value={opt.id}>
                                      {opt.name} — {formatRupiah(opt.price)}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </FormFieldWrapper>
                          </div>

                          <div className="sm:col-span-2">
                            <FormFieldWrapper label="Qty" required>
                              <Input
                                type="number"
                                min={1}
                                value={row.quantity}
                                onChange={(e) => updateItem(row.id, { quantity: Math.max(1, Number(e.target.value) || 1) })}
                                className="h-8 font-mono font-semibold bg-background"
                              />
                            </FormFieldWrapper>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <FormFieldWrapper label="Harga Satuan">
                            <RupiahInput
                              value={row.unit_price}
                              onValueChange={(val) => updateItem(row.id, { unit_price: val })}
                              className="h-8 dark:bg-input/30"
                            />
                          </FormFieldWrapper>
                          <FormFieldWrapper label="Diskon Nominal">
                            <RupiahInput
                              value={row.discount_amount}
                              onValueChange={(val) => updateItem(row.id, { discount_amount: val })}
                              className="h-8 dark:bg-input/30"
                            />
                          </FormFieldWrapper>
                        </div>
                      </div>
                    )
                  })}

                  <Separator className="my-2" />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <FormFieldWrapper label="Biaya Tambahan" hint="Opsional">
                      <RupiahInput
                        value={additionalFee}
                        onValueChange={setAdditionalFee}
                        className="dark:bg-input/30"
                      />
                    </FormFieldWrapper>
                    <FormFieldWrapper label="Keterangan Biaya Tambahan" hint="Opsional">
                      <Input
                        type="text"
                        value={additionalFeeNote}
                        onChange={(e) => setAdditionalFeeNote(e.target.value)}
                        placeholder="Misal: Banana boat tambahan..."
                        className="bg-background"
                      />
                    </FormFieldWrapper>
                  </div>
                </CardContent>
              </Card>

              {/* 3. Alokasi Kru & Armada Historis (Opsional) */}
              {targetStatus !== "CONFIRMED" && (hasJetskiItem || hasParasailingItem) ? (
                <Card className={cn(sectionCardClass, "border-border shadow-xs")}>
                  <CardHeader className="border-b border-border/60 pb-4">
                    <CardTitle className="text-base flex items-center gap-2">
                      <Users className="size-5 text-primary" weight="bold" />
                      <span>3. Kru &amp; Armada Historis (Opsional)</span>
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Isi jika ingin sesi historis ini muncul di Laporan Kinerja Kapten, Laporan Utilisasi Jetski, dan Laporan Pilot Drone.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-4">
                    {hasJetskiItem ? (
                      <div className="space-y-4">
                        <FormFieldWrapper
                          label="Captain Jetski (Bisa Pilih Lebih dari 1)"
                          hint={`${selectedCaptainIds.length} kapten dipilih`}
                        >
                          <div className="flex flex-wrap gap-1.5 rounded-lg border border-border/70 bg-muted/20 p-2.5">
                            {captains.map((c) => {
                              const active = selectedCaptainIds.includes(c.captain_id)
                              return (
                                <Button
                                  key={c.captain_id}
                                  type="button"
                                  size="xs"
                                  variant={active ? "default" : "outline"}
                                  onClick={() => toggleCaptainId(c.captain_id)}
                                >
                                  {c.name}
                                </Button>
                              )
                            })}
                          </div>
                        </FormFieldWrapper>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <FormFieldWrapper label="Pilot Drone Jetski">
                            <Select
                              value={selectedPilotDroneJetskiId || NONE_OPTION}
                              onValueChange={(val) =>
                                setSelectedPilotDroneJetskiId(!val || val === NONE_OPTION ? "" : String(val))
                              }
                            >
                              <SelectTrigger size="sm" className="bg-background">
                                <SelectValue placeholder="Tidak dipilih" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value={NONE_OPTION}>-- Tidak dipilih --</SelectItem>
                                {pilotDroneJetskis.map((p) => (
                                  <SelectItem
                                    key={p.pilot_drone_jetski_id}
                                    value={String(p.pilot_drone_jetski_id)}
                                  >
                                    {p.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </FormFieldWrapper>
                        </div>

                        <FormFieldWrapper
                          label="Pilih Armada Jetski"
                          hint={`${selectedJetskiIds.length} unit dipilih`}
                        >
                          <ScrollArea className="h-32 rounded-lg border border-border/70 bg-muted/20">
                            <div className="flex flex-wrap gap-1.5 p-2.5">
                              {jetskis.map((j) => {
                                const active = selectedJetskiIds.includes(j.jetski_id)
                                return (
                                  <Button
                                    key={j.jetski_id}
                                    type="button"
                                    size="xs"
                                    variant={active ? "default" : "outline"}
                                    onClick={() => toggleJetskiId(j.jetski_id)}
                                    className="font-mono"
                                  >
                                    {j.jetski_code || j.jetski_name}
                                  </Button>
                                )
                              })}
                            </div>
                          </ScrollArea>
                        </FormFieldWrapper>
                      </div>
                    ) : null}

                    {hasJetskiItem && hasParasailingItem ? <Separator /> : null}

                    {hasParasailingItem ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <FormFieldWrapper label="Pilot Parasailing">
                          <Select
                            value={selectedPilotParasailingId || NONE_OPTION}
                            onValueChange={(val) =>
                              setSelectedPilotParasailingId(!val || val === NONE_OPTION ? "" : String(val))
                            }
                          >
                            <SelectTrigger size="sm" className="bg-background">
                              <SelectValue placeholder="Tidak dipilih" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value={NONE_OPTION}>-- Tidak dipilih --</SelectItem>
                              {pilotDroneParasailings.map((p) => (
                                <SelectItem
                                  key={p.pilot_drone_parasailing_id}
                                  value={String(p.pilot_drone_parasailing_id)}
                                >
                                  {p.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </FormFieldWrapper>

                        <FormFieldWrapper label="Pilot Drone Parasailing">
                          <Select
                            value={selectedPilotDroneParasailingId || NONE_OPTION}
                            onValueChange={(val) =>
                              setSelectedPilotDroneParasailingId(!val || val === NONE_OPTION ? "" : String(val))
                            }
                          >
                            <SelectTrigger size="sm" className="bg-background">
                              <SelectValue placeholder="Sama dengan Pilot Parasailing" />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value={NONE_OPTION}>-- Sama dengan Pilot Parasailing --</SelectItem>
                              {pilotDroneParasailings.map((p) => (
                                <SelectItem
                                  key={p.pilot_drone_parasailing_id}
                                  value={String(p.pilot_drone_parasailing_id)}
                                >
                                  {p.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </FormFieldWrapper>
                      </div>
                    ) : null}
                  </CardContent>
                </Card>
              ) : null}

              {/* 4. Pembayaran Custom */}
              <Card className={cn(sectionCardClass, "border-border shadow-xs")}>
                <CardHeader className="border-b border-border/60 pb-4 flex flex-row items-center justify-between flex-wrap gap-2">
                  <div>
                    <CardTitle className="text-base flex items-center gap-2">
                      <CreditCard className="size-5 text-primary" weight="bold" />
                      <span>4. Pembayaran Custom</span>
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Catat satu atau lebih kwitansi pembayaran (split payment) sesuai tanggal transfer/tunai aktual.
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Button
                      type="button"
                      variant="secondary"
                      size="sm"
                      onClick={fillFullPayment}
                      disabled={pricing.grandTotal <= 0}
                    >
                      Isi Lunas ({formatRupiah(pricing.grandTotal)})
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addPaymentRow}
                      className="gap-1.5 border-primary/40 text-primary hover:bg-primary/10 hover:text-primary"
                    >
                      <Plus className="size-4" /> Split Bayar
                    </Button>
                  </div>
                </CardHeader>
                <CardContent className="pt-4 space-y-3">
                  {payments.length === 0 ? (
                    <div className="rounded-lg border border-dashed border-border bg-muted/20 p-4 text-center text-xs text-muted-foreground">
                      Belum ada pembayaran. Klik <strong className="text-foreground">&ldquo;Isi Lunas&rdquo;</strong> atau{" "}
                      <strong className="text-primary">&ldquo;Split Bayar&rdquo;</strong> untuk menambahkan kwitansi.
                    </div>
                  ) : (
                    payments.map((p, idx) => (
                      <div
                        key={p.id}
                        className="rounded-xl border border-border/80 bg-muted/20 p-3.5 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant="outline" size="sm" className="border-primary/40 bg-primary/10 text-primary font-semibold">
                            Kwitansi #{idx + 1}
                          </Badge>
                          <Button
                            type="button"
                            variant="destructive"
                            size="icon-sm"
                            onClick={() => removePaymentRow(p.id)}
                            title="Hapus kwitansi"
                          >
                            <Trash className="size-4" />
                          </Button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                          <div className="sm:col-span-5">
                            <FormFieldWrapper label="Metode Pembayaran" required>
                              <Select
                                value={p.payment_method_id}
                                onValueChange={(val) =>
                                  setPayments((prev) =>
                                    prev.map((row) =>
                                      row.id === p.id ? { ...row, payment_method_id: val ? String(val) : "" } : row
                                    )
                                  )
                                }
                              >
                                <SelectTrigger size="sm" className="bg-background">
                                  <SelectValue placeholder="Pilih metode" />
                                </SelectTrigger>
                                <SelectContent>
                                  {paymentMethods.map((m) => (
                                    <SelectItem key={m.payment_method_id} value={String(m.payment_method_id)}>
                                      {m.payment_method_name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </FormFieldWrapper>
                          </div>

                          <div className="sm:col-span-7">
                            <FormFieldWrapper label="Tanggal & Jam Bayar" hint="WIB">
                              <div className="grid grid-cols-[1fr_105px] gap-2">
                                <DatePicker
                                  value={parseYmdToDate(p.payment_date)}
                                  onChange={(date) => {
                                    if (date) {
                                      const nextYmd = formatDateToYmd(date)
                                      setPayments((prev) =>
                                        prev.map((row) =>
                                          row.id === p.id ? { ...row, payment_date: nextYmd } : row
                                        )
                                      )
                                    }
                                  }}
                                  placeholder="Tanggal bayar"
                                  formatString="d MMM yyyy"
                                  className="h-8"
                                />
                                <Input
                                  type="time"
                                  value={p.payment_time}
                                  onChange={(e) =>
                                    setPayments((prev) =>
                                      prev.map((row) =>
                                        row.id === p.id ? { ...row, payment_time: e.target.value } : row
                                      )
                                    )
                                  }
                                  className="h-8 font-mono bg-background"
                                />
                              </div>
                            </FormFieldWrapper>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <FormFieldWrapper label="Nominal Pembayaran">
                            <RupiahInput
                              value={p.amount}
                              onValueChange={(val) =>
                                setPayments((prev) =>
                                  prev.map((row) => (row.id === p.id ? { ...row, amount: val } : row))
                                )
                              }
                              className="h-8 dark:bg-input/30"
                            />
                          </FormFieldWrapper>

                          <FormFieldWrapper label="No. Referensi / Bukti Transfer" hint="Opsional">
                            <Input
                              type="text"
                              value={p.reference_number}
                              onChange={(e) =>
                                setPayments((prev) =>
                                  prev.map((row) =>
                                    row.id === p.id ? { ...row, reference_number: e.target.value } : row
                                  )
                                )
                              }
                              placeholder="Misal: TRF-BRI-21112026..."
                              className="h-8 bg-background"
                            />
                          </FormFieldWrapper>
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Ringkasan & Alasan Audit (Sidebar Kanan) */}
            <div className="lg:col-span-4 space-y-6">
              <Card className={cn(sectionCardClass, "border-primary/30 shadow-xs sticky top-4")}>
                <CardHeader className="border-b border-border/60 pb-4">
                  <CardTitle className="text-base flex items-center gap-2">
                    <ShieldCheck className="size-5 text-primary" weight="bold" />
                    <span>Ringkasan &amp; Alasan Audit</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-4 space-y-4">
                  <div className="rounded-xl border border-border/60 bg-muted/40 p-3.5 space-y-2 text-xs">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Subtotal:</span>
                      <span className="font-mono font-medium">{formatRupiah(pricing.subtotal)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Total Diskon:</span>
                      <span className="font-mono text-rose-600 dark:text-rose-400">
                        -{formatRupiah(pricing.totalDiscount)}
                      </span>
                    </div>

                    <Separator className="my-1.5" />

                    <div className="flex justify-between text-sm font-bold">
                      <span>Grand Total:</span>
                      <span className="font-mono text-primary">{formatRupiah(pricing.grandTotal)}</span>
                    </div>
                    <div className="flex justify-between pt-1">
                      <span className="text-muted-foreground">Total Pembayaran Custom:</span>
                      <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                        {formatRupiah(pricing.totalPaid)}
                      </span>
                    </div>
                    {pricing.balance > 0 ? (
                      <div className="flex justify-between text-amber-600 dark:text-amber-400 font-semibold">
                        <span>Kurang Bayar:</span>
                        <span className="font-mono">{formatRupiah(pricing.balance)}</span>
                      </div>
                    ) : null}
                  </div>

                  <FormFieldWrapper label="Catatan Reservasi" hint="Opsional">
                    <Input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Catatan tambahan untuk tamu/kasir..."
                      className="bg-background"
                    />
                  </FormFieldWrapper>

                  <FormFieldWrapper
                    label="Alasan Pembuatan Custom"
                    hint={`${trimmedReasonLen}/10 min. karakter`}
                    required
                  >
                    <Textarea
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      required
                      minLength={10}
                      rows={3}
                      placeholder="Contoh: Staf kasir lupa input transaksi walk-in tanggal 21 Nov 2026, diinput susulan oleh Admin berdasarkan bukti transfer BRI."
                      className="bg-background border-primary/40 focus-visible:border-primary focus-visible:ring-primary/30"
                    />
                    <p className="mt-1.5 text-[11px] text-muted-foreground">
                      Tercatat permanen pada <code>system_activity_log</code> (<code>BOOKING_CUSTOM_CREATE</code>) dan tampil di laporan.
                    </p>
                  </FormFieldWrapper>

                  <Button
                    type="submit"
                    disabled={isSubmitting || trimmedReasonLen < 10 || !customerId}
                    className="w-full font-semibold"
                  >
                    {isSubmitting ? <Spinner className="size-4" /> : <ShieldCheck className="size-4" weight="bold" />}
                    <span>Simpan Reservasi Custom Admin</span>
                  </Button>
                </CardContent>
              </Card>
            </div>
          </form>
        )}
      </div>
    </PermissionGate>
  )
}
