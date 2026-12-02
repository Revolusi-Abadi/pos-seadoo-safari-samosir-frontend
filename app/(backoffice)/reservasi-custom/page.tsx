"use client"

import { PageHeader } from "@/components/page-header"
import { PermissionGate } from "@/components/permission-gate"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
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
import { formatRupiah, getTodayWibDateString } from "@/lib/utils"
import {
  CalendarBlank,
  CheckCircle,
  CreditCard,
  Plus,
  ShieldCheck,
  ShieldWarning,
  Trash,
  Users,
  WarningCircle,
  Waves,
} from "@phosphor-icons/react"
import Link from "next/link"
import { useEffect, useMemo, useState, type FormEvent } from "react"
import { toast } from "sonner"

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
  payment_date: string // YYYY-MM-DDTHH:mm
  reference_number: string
  notes: string
}

function wibLocalToIso(localVal: string): string {
  if (!localVal) return new Date().toISOString()
  if (localVal.length === 16) return `${localVal}:00+07:00`
  return `${localVal}+07:00`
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

  // Form states
  const [customerSearch, setCustomerSearch] = useState("")
  const [customerId, setCustomerId] = useState("")
  const [bookingDate, setBookingDate] = useState(todayWib)
  const [targetStatus, setTargetStatus] = useState<"COMPLETED" | "CHECKED_IN" | "CONFIRMED" | "UNSETTLED">("COMPLETED")
  const [checkInLocal, setCheckInLocal] = useState(`${todayWib}T10:00`)
  const [checkOutLocal, setCheckOutLocal] = useState(`${todayWib}T10:30`)
  const [additionalFee, setAdditionalFee] = useState("0")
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
      payment_date: `${todayWib}T10:00`,
      reference_number: "",
      notes: "",
    },
  ])

  // Optional crew & fleet assignment (historical)
  const [selectedJetskiIds, setSelectedJetskiIds] = useState<number[]>([])
  const [selectedCaptainId, setSelectedCaptainId] = useState("")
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
        setPaymentMethods((pms || []).filter((m) => m.is_active !== false))
        setJetskis(jsks || [])
        setCaptains(caps || [])
        setPilotDroneJetskis(pdjs || [])
        setPilotDroneParasailings(pdps || [])
        if (pms && pms.length > 0) {
          setPayments((prev) =>
            prev.map((row, idx) =>
              idx === 0 && !row.payment_method_id
                ? { ...row, payment_method_id: String(pms[0].payment_method_id) }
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

  // Sync default timestamps when bookingDate changes
  function handleBookingDateChange(nextDate: string) {
    setBookingDate(nextDate)
    if (nextDate) {
      const inTimePart = checkInLocal.split("T")[1] || "10:00"
      const outTimePart = checkOutLocal.split("T")[1] || "10:30"
      setCheckInLocal(`${nextDate}T${inTimePart}`)
      setCheckOutLocal(`${nextDate}T${outTimePart}`)
      setPayments((prev) =>
        prev.map((p) => ({
          ...p,
          payment_date: `${nextDate}T${p.payment_date.split("T")[1] || "10:00"}`,
        }))
      )
    }
  }

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase()
    if (!q) return customers.slice(0, 100)
    return customers
      .filter(
        (c) =>
          (c.customer_name || "").toLowerCase().includes(q) ||
          (c.customer_code || "").toLowerCase().includes(q) ||
          (c.phone_number || "").toLowerCase().includes(q)
      )
      .slice(0, 100)
  }, [customers, customerSearch])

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
        payment_date: `${bookingDate}T10:00`,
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
          payment_date: checkInLocal || `${bookingDate}T10:00`,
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
        payment_date: p.payment_date ? wibLocalToIso(p.payment_date) : undefined,
        reference_number: p.reference_number.trim() || undefined,
        notes: p.notes.trim() || undefined,
      }))

    const startIso = wibLocalToIso(checkInLocal)
    const endIso = wibLocalToIso(checkOutLocal)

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
        pilot_jetski_ids: selectedCaptainId ? [Number(selectedCaptainId)] : undefined,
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
      <div className="space-y-6">
        <PageHeader className={sectionHeroClass}>
          <div className="flex items-center gap-2">
            <p className="text-xs font-semibold tracking-[0.16em] text-violet-600 dark:text-violet-400 uppercase">
              ADMIN OVERRIDE &amp; BACKDATED ENTRY
            </p>
            <Badge
              variant="outline"
              className="border-violet-500/50 bg-violet-500/15 text-violet-700 dark:text-violet-300 text-[10px] font-semibold"
            >
              Audit Trail Aktif
            </Badge>
          </div>
          <h1 className="mt-2 font-heading text-3xl sm:text-4xl font-semibold text-foreground">
            Reservasi Custom Admin
          </h1>
          <p className="text-muted-foreground max-w-3xl">
            Buat reservasi susulan atau backdated dengan tanggal reservasi, pembayaran, check-in, dan check-out yang dapat diatur bebas oleh Admin.
            Seluruh transaksi diberi prefix <code className="font-mono font-semibold">BKG-CST-...</code>, badge <strong>Custom Admin</strong>, dan tercatat khusus pada Audit Activity Log.
          </p>
        </PageHeader>

        {/* Guardrail Info Banner */}
        <Alert className="border-violet-500/40 bg-violet-500/10 text-violet-950 dark:text-violet-100">
          <ShieldWarning className="size-5 text-violet-600 dark:text-violet-400" weight="duotone" />
          <AlertTitle className="font-semibold">Guardrail Keamanan &amp; Akuntansi Aktif</AlertTitle>
          <AlertDescription className="text-xs space-y-1 mt-1">
            <p>
              1. <strong>System Time Immutable:</strong> Waktu pembuatan sistem (<code>created_at</code>) tetap tercatat waktu aktual saat ini; hanya tanggal bisnis (booking, bayar, check-in/out) yang di-custom.
            </p>
            <p>
              2. <strong>Closing Period Lock:</strong> Pembuatan transaksi ke tanggal yang jurnal closing-nya sudah berstatus <strong>APPROVED</strong> oleh Finance akan ditolak otomatis.
            </p>
            <p>
              3. <strong>Isolasi Armada Real-Time:</strong> Untuk status historis <strong>COMPLETED / UNSETTLED</strong>, status &amp; hour meter armada jetski saat ini di danau <strong>tidak diubah</strong>.
            </p>
          </AlertDescription>
        </Alert>

        {createdBooking ? (
          <Alert className="border-emerald-500/40 bg-emerald-500/10 text-emerald-950 dark:text-emerald-100">
            <CheckCircle className="size-5 text-emerald-600 dark:text-emerald-400" weight="fill" />
            <AlertTitle className="font-bold">
              Reservasi Custom Berhasil Dibuat: <span className="font-mono">{createdBooking.booking_number}</span>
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
          <div className="flex h-48 items-center justify-center rounded-xl border bg-card">
            <Spinner className="size-6 text-violet-600" />
            <span className="ml-2 text-sm text-muted-foreground">Memuat master data...</span>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                {/* 1. Pelanggan & Jadwal Custom */}
                <Card className={sectionCardClass}>
                  <CardHeader className="border-b border-border/60 pb-4">
                    <CardTitle className="text-base flex items-center gap-2">
                      <CalendarBlank className="size-5 text-violet-600" />
                      <span>1. Pelanggan &amp; Tanggal Operasional Custom</span>
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Atur pelanggan, tanggal bisnis, status akhir transaksi, serta waktu check-in &amp; check-out (zona WIB).
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-foreground block">Cari Pelanggan</label>
                        <Input
                          type="text"
                          value={customerSearch}
                          onChange={(e) => setCustomerSearch(e.target.value)}
                          placeholder="Ketik nama / kode / nomor WA pelanggan..."
                          className="h-9 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-foreground block">Pilih Pelanggan *</label>
                        <select
                          value={customerId}
                          onChange={(e) => setCustomerId(e.target.value)}
                          required
                          className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-xs shadow-2xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                        >
                          <option value="">-- Pilih Pelanggan --</option>
                          {filteredCustomers.map((c) => (
                            <option key={c.customer_id} value={c.customer_id}>
                              {c.customer_name} ({c.customer_code}){c.customer_type === "CUSTOMER_PARTNER" ? " [PARTNER]" : ""}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-foreground block">Tanggal Reservasi (Booking Date) *</label>
                        <Input
                          type="date"
                          value={bookingDate}
                          onChange={(e) => handleBookingDateChange(e.target.value)}
                          required
                          className="h-9 text-xs font-mono"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-foreground block">Status Akhir Booking *</label>
                        <select
                          value={targetStatus}
                          onChange={(e) => setTargetStatus(e.target.value as any)}
                          className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-xs shadow-2xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                        >
                          <option value="COMPLETED">COMPLETED (Selesai Main &amp; Lunas — Masuk Lap. Pendapatan)</option>
                          <option value="UNSETTLED">UNSETTLED (Selesai Main, Belum Lunas)</option>
                          <option value="CHECKED_IN">CHECKED_IN (Sedang Beroperasi / Aktif)</option>
                          <option value="CONFIRMED">CONFIRMED (Belum Check-In)</option>
                        </select>
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-foreground block">
                          Waktu Mulai / Check-In (WIB) *
                        </label>
                        <Input
                          type="datetime-local"
                          value={checkInLocal}
                          onChange={(e) => setCheckInLocal(e.target.value)}
                          required
                          className="h-9 text-xs font-mono"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-foreground block">
                          Waktu Selesai / Check-Out (WIB) *
                        </label>
                        <Input
                          type="datetime-local"
                          value={checkOutLocal}
                          onChange={(e) => setCheckOutLocal(e.target.value)}
                          required
                          className="h-9 text-xs font-mono"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* 2. Rincian Paket Wisata */}
                <Card className={sectionCardClass}>
                  <CardHeader className="border-b border-border/60 pb-4 flex flex-row items-center justify-between">
                    <div>
                      <CardTitle className="text-base flex items-center gap-2">
                        <Waves className="size-5 text-orange-500" />
                        <span>2. Rincian Paket Wahana</span>
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Tambahkan satu atau beberapa item paket wisata (Jetski, Parasailing, Drone, Wahana Partner).
                      </CardDescription>
                    </div>
                    <Button type="button" variant="outline" size="sm" onClick={addItemRow} className="gap-1.5">
                      <Plus className="size-4" /> Tambah Paket
                    </Button>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-3">
                    {items.map((row, idx) => {
                      const rateOpts = getRateOptions(row.item_type)
                      return (
                        <div
                          key={row.id}
                          className="rounded-lg border border-border/80 bg-muted/20 p-3 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
                        >
                          <div className="sm:col-span-3 space-y-1">
                            <label className="text-[11px] font-semibold text-muted-foreground block">
                              Tipe #{idx + 1}
                            </label>
                            <select
                              value={row.item_type}
                              onChange={(e) => updateItem(row.id, { item_type: e.target.value as ItemRow["item_type"] })}
                              className="flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
                            >
                              <option value="JETSKI">Jetski</option>
                              <option value="PARASAILING">Parasailing</option>
                              <option value="DRONE_JETSKI">Drone Jetski</option>
                              <option value="DRONE_PARASAILING">Drone Parasailing</option>
                              <option value="WAHANA_PARTNER">Wahana Partner</option>
                            </select>
                          </div>
                          <div className="sm:col-span-3 space-y-1">
                            <label className="text-[11px] font-semibold text-muted-foreground block">Paket Tarif *</label>
                            <select
                              value={row.rate_id}
                              onChange={(e) => updateItem(row.id, { rate_id: e.target.value })}
                              required
                              className="flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
                            >
                              <option value="">-- Pilih Paket --</option>
                              {rateOpts.map((opt) => (
                                <option key={opt.id} value={opt.id}>
                                  {opt.name} ({formatRupiah(opt.price)})
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="sm:col-span-1 space-y-1">
                            <label className="text-[11px] font-semibold text-muted-foreground block">Qty</label>
                            <Input
                              type="number"
                              min={1}
                              value={row.quantity}
                              onChange={(e) => updateItem(row.id, { quantity: Number(e.target.value) || 1 })}
                              className="h-8 text-xs font-mono"
                            />
                          </div>
                          <div className="sm:col-span-2 space-y-1">
                            <label className="text-[11px] font-semibold text-muted-foreground block">Harga Satuan</label>
                            <Input
                              type="number"
                              min={0}
                              value={row.unit_price}
                              onChange={(e) => updateItem(row.id, { unit_price: Number(e.target.value) || 0 })}
                              className="h-8 text-xs font-mono"
                            />
                          </div>
                          <div className="sm:col-span-2 space-y-1">
                            <label className="text-[11px] font-semibold text-muted-foreground block">Diskon (Rp)</label>
                            <Input
                              type="number"
                              min={0}
                              value={row.discount_amount}
                              onChange={(e) => updateItem(row.id, { discount_amount: Number(e.target.value) || 0 })}
                              className="h-8 text-xs font-mono"
                            />
                          </div>
                          <div className="sm:col-span-1 flex justify-end">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => removeItemRow(row.id)}
                              disabled={items.length <= 1}
                              className="h-8 w-8 p-0 text-rose-600 hover:bg-rose-500/10"
                              title="Hapus baris"
                            >
                              <Trash className="size-4" />
                            </Button>
                          </div>
                        </div>
                      )
                    })}

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-border/50">
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-foreground block">Biaya Tambahan (Opsional, Rp)</label>
                        <Input
                          type="number"
                          min={0}
                          value={additionalFee}
                          onChange={(e) => setAdditionalFee(e.target.value)}
                          className="h-8 text-xs font-mono"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-foreground block">Keterangan Biaya Tambahan</label>
                        <Input
                          type="text"
                          value={additionalFeeNote}
                          onChange={(e) => setAdditionalFeeNote(e.target.value)}
                          placeholder="Misal: Banana boat tambahan..."
                          className="h-8 text-xs"
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* 3. Alokasi Kru & Armada Historis (Opsional) */}
                {targetStatus !== "CONFIRMED" ? (
                  <Card className={sectionCardClass}>
                    <CardHeader className="border-b border-border/60 pb-4">
                      <CardTitle className="text-base flex items-center gap-2">
                        <Users className="size-5 text-sky-600" />
                        <span>3. Kru &amp; Armada Historis (Opsional untuk Lap. Kapten &amp; Pilot Drone)</span>
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Isi jika ingin sesi historis ini muncul di Laporan Kinerja Kapten, Laporan Utilisasi Jetski, dan Laporan Pilot Drone.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="pt-4 space-y-4">
                      {hasJetskiItem ? (
                        <div className="space-y-3">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            <div className="space-y-1">
                              <label className="text-xs font-semibold text-foreground block">Captain Jetski</label>
                              <select
                                value={selectedCaptainId}
                                onChange={(e) => setSelectedCaptainId(e.target.value)}
                                className="flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
                              >
                                <option value="">-- Tidak dipilih --</option>
                                {captains.map((c) => (
                                  <option key={c.captain_id} value={c.captain_id}>
                                    {c.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="space-y-1">
                              <label className="text-xs font-semibold text-foreground block">Pilot Drone Jetski</label>
                              <select
                                value={selectedPilotDroneJetskiId}
                                onChange={(e) => setSelectedPilotDroneJetskiId(e.target.value)}
                                className="flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
                              >
                                <option value="">-- Tidak dipilih --</option>
                                {pilotDroneJetskis.map((p) => (
                                  <option key={p.pilot_drone_jetski_id} value={p.pilot_drone_jetski_id}>
                                    {p.name}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>
                          <div className="space-y-1.5">
                            <label className="text-xs font-semibold text-foreground block">
                              Pilih Armada Jetski ({selectedJetskiIds.length} dipilih)
                            </label>
                            <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto p-2 rounded-lg border border-border/70 bg-muted/20">
                              {jetskis.map((j) => {
                                const active = selectedJetskiIds.includes(j.jetski_id)
                                return (
                                  <button
                                    key={j.jetski_id}
                                    type="button"
                                    onClick={() => toggleJetskiId(j.jetski_id)}
                                    className={`px-2 py-1 rounded-md text-[11px] font-mono border transition cursor-pointer ${
                                      active
                                        ? "bg-violet-600 text-white border-violet-600 font-semibold"
                                        : "bg-background text-foreground border-border hover:border-violet-500/50"
                                    }`}
                                  >
                                    {j.jetski_code || j.jetski_name}
                                  </button>
                                )
                              })}
                            </div>
                          </div>
                        </div>
                      ) : null}

                      {hasParasailingItem ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-border/50">
                          <div className="space-y-1">
                            <label className="text-xs font-semibold text-foreground block">Pilot Parasailing</label>
                            <select
                              value={selectedPilotParasailingId}
                              onChange={(e) => setSelectedPilotParasailingId(e.target.value)}
                              className="flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
                            >
                              <option value="">-- Tidak dipilih --</option>
                              {pilotDroneParasailings.map((p) => (
                                <option key={p.pilot_drone_parasailing_id} value={p.pilot_drone_parasailing_id}>
                                  {p.name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="space-y-1">
                            <label className="text-xs font-semibold text-foreground block">Pilot Drone Parasailing</label>
                            <select
                              value={selectedPilotDroneParasailingId}
                              onChange={(e) => setSelectedPilotDroneParasailingId(e.target.value)}
                              className="flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
                            >
                              <option value="">-- Sama dengan Pilot Parasailing --</option>
                              {pilotDroneParasailings.map((p) => (
                                <option key={p.pilot_drone_parasailing_id} value={p.pilot_drone_parasailing_id}>
                                  {p.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      ) : null}
                    </CardContent>
                  </Card>
                ) : null}

                {/* 4. Pembayaran Custom */}
                <Card className={sectionCardClass}>
                  <CardHeader className="border-b border-border/60 pb-4 flex flex-row items-center justify-between flex-wrap gap-2">
                    <div>
                      <CardTitle className="text-base flex items-center gap-2">
                        <CreditCard className="size-5 text-emerald-600" />
                        <span>4. Pembayaran Custom (Bisa Split &amp; Tanggal Bayar Custom)</span>
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Catat satu atau lebih kwitansi pembayaran sesuai tanggal transfer/tunai aktual.
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button type="button" variant="secondary" size="sm" onClick={fillFullPayment}>
                        Isi Lunas ({formatRupiah(pricing.grandTotal)})
                      </Button>
                      <Button type="button" variant="outline" size="sm" onClick={addPaymentRow} className="gap-1">
                        <Plus className="size-4" /> Split Bayar
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-3">
                    {payments.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center py-3">
                        Belum ada pembayaran. Klik &ldquo;Isi Lunas&rdquo; atau &ldquo;Split Bayar&rdquo; untuk menambahkan kwitansi.
                      </p>
                    ) : (
                      payments.map((p, idx) => (
                        <div
                          key={p.id}
                          className="rounded-lg border border-border/80 bg-muted/20 p-3 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
                        >
                          <div className="sm:col-span-3 space-y-1">
                            <label className="text-[11px] font-semibold text-muted-foreground block">
                              Metode #{idx + 1}
                            </label>
                            <select
                              value={p.payment_method_id}
                              onChange={(e) =>
                                setPayments((prev) =>
                                  prev.map((row) => (row.id === p.id ? { ...row, payment_method_id: e.target.value } : row))
                                )
                              }
                              className="flex h-8 w-full rounded-md border border-input bg-background px-2 text-xs"
                            >
                              <option value="">-- Pilih Metode --</option>
                              {paymentMethods.map((m) => (
                                <option key={m.payment_method_id} value={m.payment_method_id}>
                                  {m.payment_method_name}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div className="sm:col-span-3 space-y-1">
                            <label className="text-[11px] font-semibold text-muted-foreground block">Tanggal Bayar (WIB)</label>
                            <Input
                              type="datetime-local"
                              value={p.payment_date}
                              onChange={(e) =>
                                setPayments((prev) =>
                                  prev.map((row) => (row.id === p.id ? { ...row, payment_date: e.target.value } : row))
                                )
                              }
                              className="h-8 text-xs font-mono"
                            />
                          </div>
                          <div className="sm:col-span-2 space-y-1">
                            <label className="text-[11px] font-semibold text-muted-foreground block">Nominal (Rp)</label>
                            <Input
                              type="number"
                              min={0}
                              value={p.amount}
                              onChange={(e) =>
                                setPayments((prev) =>
                                  prev.map((row) => (row.id === p.id ? { ...row, amount: Number(e.target.value) || 0 } : row))
                                )
                              }
                              className="h-8 text-xs font-mono"
                            />
                          </div>
                          <div className="sm:col-span-3 space-y-1">
                            <label className="text-[11px] font-semibold text-muted-foreground block">No. Ref / Catatan</label>
                            <Input
                              type="text"
                              value={p.reference_number}
                              onChange={(e) =>
                                setPayments((prev) =>
                                  prev.map((row) => (row.id === p.id ? { ...row, reference_number: e.target.value } : row))
                                )
                              }
                              placeholder="Opsional..."
                              className="h-8 text-xs"
                            />
                          </div>
                          <div className="sm:col-span-1 flex justify-end">
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => removePaymentRow(p.id)}
                              className="h-8 w-8 p-0 text-rose-600 hover:bg-rose-500/10"
                              title="Hapus kwitansi"
                            >
                              <Trash className="size-4" />
                            </Button>
                          </div>
                        </div>
                      ))
                    )}
                  </CardContent>
                </Card>
              </div>

              {/* Ringkasan & Alasan Audit (Sidebar Kanan) */}
              <div className="space-y-6">
                <Card className={`${sectionCardClass} border-violet-500/30 sticky top-4`}>
                  <CardHeader className="border-b border-border/60 pb-4">
                    <CardTitle className="text-base flex items-center gap-2">
                      <ShieldCheck className="size-5 text-violet-600" />
                      <span>Ringkasan &amp; Alasan Audit</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-4">
                    <div className="rounded-lg bg-muted/40 p-3.5 space-y-2 text-xs">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Subtotal:</span>
                        <span className="font-mono font-medium">{formatRupiah(pricing.subtotal)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Total Diskon:</span>
                        <span className="font-mono text-rose-600">-{formatRupiah(pricing.totalDiscount)}</span>
                      </div>
                      <div className="flex justify-between border-t border-border/60 pt-2 text-sm font-bold">
                        <span>Grand Total:</span>
                        <span className="font-mono text-foreground">{formatRupiah(pricing.grandTotal)}</span>
                      </div>
                      <div className="flex justify-between pt-1">
                        <span className="text-muted-foreground">Total Pembayaran Custom:</span>
                        <span className="font-mono font-semibold text-emerald-600">
                          {formatRupiah(pricing.totalPaid)}
                        </span>
                      </div>
                      {pricing.balance > 0 ? (
                        <div className="flex justify-between text-amber-600 font-semibold">
                          <span>Kurang Bayar:</span>
                          <span className="font-mono">{formatRupiah(pricing.balance)}</span>
                        </div>
                      ) : null}
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-foreground block">Catatan Reservasi (Opsional)</label>
                      <Input
                        type="text"
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Catatan tambahan untuk tamu/kasir..."
                        className="h-9 text-xs"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-violet-700 dark:text-violet-300 block">
                        Alasan Pembuatan Reservasi Custom (Wajib min. 10 karakter) *
                      </label>
                      <textarea
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        required
                        minLength={10}
                        rows={3}
                        placeholder="Contoh: Staf kasir lupa input transaksi walk-in tanggal 21 Nov 2026, diinput susulan oleh Admin berdasarkan bukti transfer BRI."
                        className="flex w-full rounded-md border border-violet-500/40 bg-background px-3 py-2 text-xs shadow-2xs focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-violet-500"
                      />
                      <p className="text-[11px] text-muted-foreground">
                        Tercatat permanen pada <code>system_activity_log</code> (<code>BOOKING_CUSTOM_CREATE</code>) dan tampil di laporan.
                      </p>
                    </div>

                    <Button
                      type="submit"
                      disabled={isSubmitting || reason.trim().length < 10 || !customerId}
                      className="w-full bg-violet-600 hover:bg-violet-700 text-white font-semibold gap-2"
                    >
                      {isSubmitting ? <Spinner className="size-4" /> : <ShieldCheck className="size-4" />}
                      <span>Simpan Reservasi Custom Admin</span>
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </form>
        )}
      </div>
    </PermissionGate>
  )
}
