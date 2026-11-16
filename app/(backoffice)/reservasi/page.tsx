"use client"

import { PageHeader } from "@/components/page-header"
import {
  AirplaneTilt,
  CalendarCheck,
  CaretDown,
  CheckCircle,
  Clock,
  CreditCard,
  CurrencyCircleDollar,
  Handshake,
  Info,
  MagnifyingGlass,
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
  WarningCircle,
  Waves,
  X,
} from "@phosphor-icons/react"
import { type FormEvent, useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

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
import { DatePicker } from "@/components/ui/date-picker"
import { Input } from "@/components/ui/input"
import { RupiahInput } from "@/components/ui/rupiah-input"
import { FormFieldWrapper } from "@/components/ui/form-field-wrapper"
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
  getPartnerRates,
  getPaymentMethods,
  type Customer,
  type DroneRate,
  type JetskiRate,
  type ParasailingRate,
  type PartnerRate,
  type PaymentMethod,
} from "@/lib/api-client"
import {
  sectionCardClass,
  sectionHeroClass,
} from "@/lib/ui-style"
import { cn, formatRupiah, formatWibDateFull, isFlyboardRate, isPaddleBoardRate, isDroneFORate } from "@/lib/utils"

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

export type PartnerRowItem = {
  id: string
  partner_rate_id: string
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
  const router = useRouter()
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
  const [partnerRates, setPartnerRates] = useState<PartnerRate[]>([])
  const [droneRates, setDroneRates] = useState<DroneRate[]>([])
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([])

  const droneJetskiRates = useMemo(
    () => droneRates.filter((r) => !r.service_type || r.service_type === "JETSKI"),
    [droneRates]
  )

  const droneParasailingRates = useMemo(
    () => droneRates.filter((r) => r.service_type === "PARASAILING"),
    [droneRates]
  )

  const droneRateFO = useMemo(() => {
    return droneJetskiRates.find((r) => isDroneFORate(r.rate_name)) || droneJetskiRates[0]
  }, [droneJetskiRates])

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Form State - Customer
  const [customerMode, setCustomerMode] = useState<"EXISTING" | "NEW">("EXISTING")
  const [selectedCustomerId, setSelectedCustomerId] = useState<string>("")
  const [customerSearchQuery, setCustomerSearchQuery] = useState<string>("")
  const [isCustomerDropdownOpen, setIsCustomerDropdownOpen] = useState<boolean>(false)
  const [highlightedCustomerIndex, setHighlightedCustomerIndex] = useState<number>(0)
  const customerDropdownRef = useRef<HTMLDivElement>(null)
  const customerSearchInputRef = useRef<HTMLInputElement>(null)
  const [newCustomerName, setNewCustomerName] = useState<string>("")
  const [newCustomerPhone, setNewCustomerPhone] = useState<string>("")

  const selectedCustomerObj = useMemo(
    () => customers.find((c) => String(c.customer_id) === selectedCustomerId) || null,
    [customers, selectedCustomerId]
  )

  const formatCustomerDisplay = (c: Customer) => c.customer_name || ""

  const filteredCustomers = useMemo(() => {
    const q = customerSearchQuery.trim().toLowerCase()
    if (!q) return customers
    if (
      selectedCustomerObj &&
      q === formatCustomerDisplay(selectedCustomerObj).toLowerCase()
    ) {
      return customers
    }
    return customers.filter((c) => {
      const name = (c.customer_name || "").toLowerCase()
      const phone = (c.phone_number || "").toLowerCase()
      const fullDisplay = formatCustomerDisplay(c).toLowerCase()
      const isPartner = c.customer_type === "CUSTOMER_PARTNER"
      const partnerTag = isPartner ? "partner mitra" : "reguler regular"
      return (
        name.includes(q) ||
        phone.includes(q) ||
        fullDisplay.includes(q) ||
        partnerTag.includes(q)
      )
    })
  }, [customers, customerSearchQuery, selectedCustomerObj])

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        customerDropdownRef.current &&
        !customerDropdownRef.current.contains(event.target as Node)
      ) {
        setIsCustomerDropdownOpen(false)
        if (selectedCustomerObj) {
          setCustomerSearchQuery(formatCustomerDisplay(selectedCustomerObj))
        }
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [selectedCustomerObj])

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

  const [enablePartner, setEnablePartner] = useState<boolean>(false)
  const [partnerRows, setPartnerRows] = useState<PartnerRowItem[]>([])

  // Pisahkan Drone Jetski vs Drone Parasailing
  const [enableDroneJetski, setEnableDroneJetski] = useState<boolean>(false)
  const [droneJetskiRows, setDroneJetskiRows] = useState<DroneRowItem[]>([])

  const [enableDroneParasailing, setEnableDroneParasailing] = useState<boolean>(false)
  const [droneParasailingRows, setDroneParasailingRows] = useState<DroneRowItem[]>([])

  // Deteksi Paket Khusus: Flyboard & Paddle Board
  const flyboardQuota = useMemo(() => {
    if (!enableJetski) return 0
    return jetskiRows.reduce((acc, row) => {
      const r = jetskiRates.find((rate) => String(rate.jetski_rate_id) === row.jetski_rate_id)
      return isFlyboardRate(r?.rate_name) ? acc + Math.max(1, Number(row.quantity) || 1) : acc
    }, 0)
  }, [enableJetski, jetskiRows, jetskiRates])

  const hasFlyboardSelected = flyboardQuota > 0

  const hasPaddleBoardSelected = useMemo(() => {
    if (!enableJetski) return false
    return jetskiRows.some((row) => {
      const r = jetskiRates.find((rate) => String(rate.jetski_rate_id) === row.jetski_rate_id)
      return isPaddleBoardRate(r?.rate_name)
    })
  }, [enableJetski, jetskiRows, jetskiRates])

  const isOnlyPaddleBoard = useMemo(() => {
    if (!enableJetski || jetskiRows.length === 0 || enableParasailing) return false
    return jetskiRows.every((row) => {
      const r = jetskiRates.find((rate) => String(rate.jetski_rate_id) === row.jetski_rate_id)
      return isPaddleBoardRate(r?.rate_name)
    })
  }, [enableJetski, jetskiRows, jetskiRates, enableParasailing])

  // Opsi pilihan paket drone yang dapat dipilih
  const selectableDroneJetskiRates = useMemo(() => {
    if (isOnlyPaddleBoard) {
      const fo = droneJetskiRates.filter((r) => isDroneFORate(r.rate_name))
      return fo.length > 0 ? fo : droneJetskiRates
    }
    return droneJetskiRates
  }, [isOnlyPaddleBoard, droneJetskiRates])

  // Auto-include Drone FO jika memilih Flyboard
  useEffect(() => {
    if (hasFlyboardSelected && droneRateFO) {
      setEnableDroneJetski(true)
      setDroneJetskiRows((prev) => {
        const hasFO = prev.some((r) => {
          const rate = droneRates.find((dr) => String(dr.drone_rate_id) === r.drone_rate_id)
          return isDroneFORate(rate?.rate_name)
        })
        if (!hasFO) {
          return [
            ...prev,
            {
              id: String(Date.now()),
              drone_rate_id: String(droneRateFO.drone_rate_id),
              quantity: 1,
              discount_amount: "",
              discount_percent: "",
            },
          ]
        }
        return prev
      })
    }
  }, [hasFlyboardSelected, droneRateFO, droneRates])

  // Normalisasi pilihan drone ke FO jika hanya memesan Paddle Board
  useEffect(() => {
    if (isOnlyPaddleBoard && droneRateFO) {
      setDroneJetskiRows((prev) =>
        prev.map((r) => {
          const rate = droneRates.find((dr) => String(dr.drone_rate_id) === r.drone_rate_id)
          if (rate && !isDroneFORate(rate.rate_name)) {
            return { ...r, drone_rate_id: String(droneRateFO.drone_rate_id) }
          }
          return r
        })
      )
    }
  }, [isOnlyPaddleBoard, droneRateFO, droneRates])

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
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)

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

  const didMountRef = useRef(false)
  useEffect(() => {
    if (didMountRef.current) return
    didMountRef.current = true

    setIsLoading(true)
    Promise.all([
      getCustomers(),
      getJetskiRates(),
      getParasailingRates(),
      getPartnerRates(),
      getDroneRates(),
      getPaymentMethods(),
    ])
      .then(([custList, jRates, pRates, ptRates, dRates, pMethods]) => {
        setCustomers(custList || [])
        if (custList && custList.length > 0) {
          setSelectedCustomerId(String(custList[0].customer_id))
          setCustomerSearchQuery(formatCustomerDisplay(custList[0]))
        }

        setJetskiRates(jRates || [])
        if (jRates && jRates.length > 0) {
          setJetskiRows((prev) =>
            prev.map((r) => (r.jetski_rate_id ? r : { ...r, jetski_rate_id: String(jRates[0].jetski_rate_id) }))
          )
        }

        setParasailingRates(pRates || [])
        setPartnerRates(ptRates || [])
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
        setEnableDroneJetski(false)
        setDroneJetskiRows([])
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
        setEnableDroneParasailing(false)
        setDroneParasailingRows([])
      }
      return next
    })
  }

  function updateParasailingRow(id: string, field: keyof ParasailingRowItem, value: any) {
    setParasailingRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)))
  }

  // Handlers Wahana Partner
  function addPartnerRow() {
    const defaultRateId = partnerRates[0] ? String(partnerRates[0].partner_rate_id) : ""
    setPartnerRows((prev) => [
      ...prev,
      { id: String(Date.now()), partner_rate_id: defaultRateId, quantity: 1, discount_amount: "", discount_percent: "" },
    ])
    setEnablePartner(true)
  }

  function removePartnerRow(id: string) {
    setPartnerRows((prev) => {
      const next = prev.filter((r) => r.id !== id)
      if (next.length === 0) {
        setEnablePartner(false)
      }
      return next
    })
  }

  function updatePartnerRow(id: string, field: keyof PartnerRowItem, value: any) {
    setPartnerRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)))
  }

  // Handlers Drone Jetski
  function addDroneJetskiRow() {
    if (jetskiRows.length === 0) {
      toast.error("Tambahkan minimal satu paket Jetski terlebih dahulu sebelum menambah sesi drone jetski.")
      return
    }
    const defaultRateId = droneJetskiRates[0]
      ? String(droneJetskiRates[0].drone_rate_id)
      : droneRates[0]
      ? String(droneRates[0].drone_rate_id)
      : ""
    setDroneJetskiRows((prev) => [
      ...prev,
      { id: String(Date.now()), drone_rate_id: defaultRateId, quantity: 1, discount_amount: "", discount_percent: "" },
    ])
    setEnableDroneJetski(true)
  }

  function removeDroneJetskiRow(id: string) {
    setDroneJetskiRows((prev) => {
      const next = prev.filter((r) => r.id !== id)
      if (next.length === 0) {
        setEnableDroneJetski(false)
      }
      return next
    })
  }

  function updateDroneJetskiRow(id: string, field: keyof DroneRowItem, value: any) {
    setDroneJetskiRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)))
  }

  // Handlers Drone Parasailing
  function addDroneParasailingRow() {
    if (parasailingRows.length === 0) {
      toast.error("Tambahkan minimal satu paket Parasailing terlebih dahulu sebelum menambah sesi drone parasailing.")
      return
    }
    const defaultRateId = droneParasailingRates[0]
      ? String(droneParasailingRates[0].drone_rate_id)
      : droneRates[0]
      ? String(droneRates[0].drone_rate_id)
      : ""
    setDroneParasailingRows((prev) => [
      ...prev,
      { id: String(Date.now()), drone_rate_id: defaultRateId, quantity: 1, discount_amount: "", discount_percent: "" },
    ])
    setEnableDroneParasailing(true)
  }

  function removeDroneParasailingRow(id: string) {
    setDroneParasailingRows((prev) => {
      const next = prev.filter((r) => r.id !== id)
      if (next.length === 0) {
        setEnableDroneParasailing(false)
      }
      return next
    })
  }

  function updateDroneParasailingRow(id: string, field: keyof DroneRowItem, value: any) {
    setDroneParasailingRows((prev) => prev.map((r) => (r.id === id ? { ...r, [field]: value } : r)))
  }

  // ==========================================
  // KALKULASI FINANSIAL SECARA REAKTIF & PREVIEW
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
      const duration = 30 // fallback
      if (duration > maxDuration) maxDuration = duration

      const qty = Math.max(1, Number(row.quantity) || 1)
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
      const duration = 15 // fallback
      if (duration > maxDuration) maxDuration = duration

      const qty = Math.max(1, Number(row.quantity) || 1)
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

  const partnerBreakdown = useMemo(() => {
    if (!enablePartner || partnerRows.length === 0) {
      return { items: [], totalGross: 0, totalDisc: 0, totalNet: 0, totalCommission: 0, totalQty: 0, maxDuration: 0 }
    }

    let totalGross = 0
    let totalDisc = 0
    let totalNet = 0
    let totalCommission = 0
    let totalQty = 0
    let maxDuration = 15

    const items = partnerRows.map((row) => {
      const rate = partnerRates.find((r) => String(r.partner_rate_id) === row.partner_rate_id) ?? partnerRates[0]
      const price = rate?.price || 0
      const commission = rate?.commission || 0
      const duration = 15

      const qty = Math.max(1, Number(row.quantity) || 1)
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
      totalCommission += commission * qty

      return {
        row,
        rate,
        price,
        commission,
        duration,
        qty,
        gross,
        disc,
        net,
      }
    })

    return { items, totalGross, totalDisc, totalNet, totalCommission, totalQty, maxDuration }
  }, [enablePartner, partnerRows, partnerRates])

  const droneJetskiBreakdown = useMemo(() => {
    if (!enableDroneJetski || droneJetskiRows.length === 0) {
      return { items: [], totalGross: 0, totalDisc: 0, totalNet: 0, totalQty: 0 }
    }

    let totalGross = 0
    let totalDisc = 0
    let totalNet = 0
    let totalQty = 0
    let remainingFreeQuota = flyboardQuota

    const items = droneJetskiRows.map((row) => {
      const rate = droneRates.find((r) => String(r.drone_rate_id) === row.drone_rate_id) ?? droneRates[0]
      const isFO = isDroneFORate(rate?.rate_name)
      const qty = Math.max(1, Number(row.quantity) || 1)
      totalQty += qty
      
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
      } else if (isOnlyPaddleBoard && isFO) {
        price = 200000
        isSpecialPaddleBoard = true
      }

      const gross = price * qty
      const pct = isFreeIncluded ? 0 : Math.min(100, Math.max(0, Number(row.discount_percent) || 0))
      const amt = isFreeIncluded ? 0 : Math.max(0, Number(row.discount_amount) || 0)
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
        isFreeIncluded,
        isSpecialPaddleBoard,
      }
    })

    return { items, totalGross, totalDisc, totalNet, totalQty }
  }, [enableDroneJetski, droneJetskiRows, droneRates, flyboardQuota, isOnlyPaddleBoard])

  const droneParasailingBreakdown = useMemo(() => {
    if (!enableDroneParasailing || droneParasailingRows.length === 0) {
      return { items: [], totalGross: 0, totalDisc: 0, totalNet: 0, totalQty: 0 }
    }

    let totalGross = 0
    let totalDisc = 0
    let totalNet = 0
    let totalQty = 0

    const items = droneParasailingRows.map((row) => {
      const rate = droneRates.find((r) => String(r.drone_rate_id) === row.drone_rate_id) ?? droneRates[0]
      const price = rate?.price || 0
      const qty = Math.max(1, Number(row.quantity) || 1)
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
  }, [enableDroneParasailing, droneParasailingRows, droneRates])

  const parsedAdditionalFee = useMemo(() => Math.max(0, Number(additionalFee) || 0), [additionalFee])

  // Total Durasi & Financial Akumulasi
  const durationMinutes = useMemo(() => {
    return Math.max(jetskiBreakdown.maxDuration, parasailingBreakdown.maxDuration, 30)
  }, [jetskiBreakdown.maxDuration, parasailingBreakdown.maxDuration])

  const subtotalGross = useMemo(() => {
    return (
      jetskiBreakdown.totalGross +
      parasailingBreakdown.totalGross +
      partnerBreakdown.totalGross +
      droneJetskiBreakdown.totalGross +
      droneParasailingBreakdown.totalGross +
      parsedAdditionalFee
    )
  }, [
    jetskiBreakdown.totalGross,
    parasailingBreakdown.totalGross,
    partnerBreakdown.totalGross,
    droneJetskiBreakdown.totalGross,
    droneParasailingBreakdown.totalGross,
    parsedAdditionalFee,
  ])

  const totalItemDiscounts = useMemo(() => {
    return (
      jetskiBreakdown.totalDisc +
      parasailingBreakdown.totalDisc +
      partnerBreakdown.totalDisc +
      droneJetskiBreakdown.totalDisc +
      droneParasailingBreakdown.totalDisc
    )
  }, [
    jetskiBreakdown.totalDisc,
    parasailingBreakdown.totalDisc,
    partnerBreakdown.totalDisc,
    droneJetskiBreakdown.totalDisc,
    droneParasailingBreakdown.totalDisc,
  ])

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

  // Perhitungan MDR / Admin Fee untuk Pembayaran Reservasi
  const reservationFeeCalculation = useMemo(() => {
    if (paymentOption === "NONE") {
      return {
        singleFeePct: 0,
        singleBase: 0,
        singleFeeAmt: 0,
        singleTotal: 0,
        splitFeeTotal: 0,
        splitTotalWithFee: 0,
      }
    }

    const singlePm = paymentMethods.find((m) => String(m.payment_method_id) === selectedPaymentMethodId)
    const singleFeePct = Number(singlePm?.fee_percentage || 0)
    const singleBase = targetPaymentAmount
    const singleFeeAmt = singleFeePct > 0 ? (singleBase * singleFeePct) / 100 : 0
    const singleTotal = singleBase + singleFeeAmt

    const splitFeeTotal = splitItems.reduce((acc, it) => {
      const pm = paymentMethods.find((m) => String(m.payment_method_id) === it.payment_method_id)
      const feePct = Number(pm?.fee_percentage || 0)
      const amt = Number(it.amount) || 0
      return acc + (feePct > 0 ? (amt * feePct) / 100 : 0)
    }, 0)
    const totalSplitBase = splitItems.reduce((acc, it) => acc + (Number(it.amount) || 0), 0)
    const splitTotalWithFee = totalSplitBase + splitFeeTotal

    return {
      singleFeePct,
      singleBase,
      singleFeeAmt,
      singleTotal,
      splitFeeTotal,
      splitTotalWithFee,
    }
  }, [paymentOption, selectedPaymentMethodId, targetPaymentAmount, paymentMethods, splitItems])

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

  function handleCreateBooking(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const hasJetski = enableJetski && jetskiBreakdown.items.length > 0
    const hasParasailing = enableParasailing && parasailingBreakdown.items.length > 0
    const hasPartner = enablePartner && partnerBreakdown.items.length > 0
    const hasDroneJetski = enableDroneJetski && droneJetskiBreakdown.items.length > 0
    const hasDroneParasailing = enableDroneParasailing && droneParasailingBreakdown.items.length > 0

    if (!hasJetski && !hasParasailing && !hasPartner && !hasDroneJetski && !hasDroneParasailing) {
      toast.error("Pilih minimal salah satu paket wisata (Jetski, Parasailing, atau Wahana Partner).")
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

    for (let i = 0; i < partnerRows.length; i++) {
      const pct = Number(partnerRows[i].discount_percent) || 0
      const amt = Number(partnerRows[i].discount_amount) || 0
      if (pct < 0 || pct > 100) {
        toast.error(`Diskon persen pada Wahana Partner #${i + 1} harus berada di antara 0% sampai 100%.`)
        return
      }
      if (amt < 0) {
        toast.error(`Diskon nominal pada Wahana Partner #${i + 1} tidak boleh bernilai negatif.`)
        return
      }
    }

    for (let i = 0; i < droneJetskiRows.length; i++) {
      const pct = Number(droneJetskiRows[i].discount_percent) || 0
      const amt = Number(droneJetskiRows[i].discount_amount) || 0
      if (pct < 0 || pct > 100) {
        toast.error(`Diskon persen pada Drone Jetski #${i + 1} harus berada di antara 0% sampai 100%.`)
        return
      }
      if (amt < 0) {
        toast.error(`Diskon nominal pada Drone Jetski #${i + 1} tidak boleh bernilai negatif.`)
        return
      }
    }

    for (let i = 0; i < droneParasailingRows.length; i++) {
      const pct = Number(droneParasailingRows[i].discount_percent) || 0
      const amt = Number(droneParasailingRows[i].discount_amount) || 0
      if (pct < 0 || pct > 100) {
        toast.error(`Diskon persen pada Drone Parasailing #${i + 1} harus berada di antara 0% sampai 100%.`)
        return
      }
      if (amt < 0) {
        toast.error(`Diskon nominal pada Drone Parasailing #${i + 1} tidak boleh bernilai negatif.`)
        return
      }
    }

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

    // Buka pop-up konfirmasi untuk re-check kasir
    setIsConfirmOpen(true)
  }

  async function handleExecuteCreateBooking() {
    setIsSubmitting(true)
    try {
      let finalCustomerId: number | null = null

      // 1. Buat Customer Baru jika perlu
      if (customerMode === "NEW") {
        const createdCust = await createCustomer({
          customer_name: newCustomerName.trim(),
          phone_number: newCustomerPhone.trim(),
        })
        finalCustomerId = createdCust.customer_id
        setCustomers((prev) => [createdCust, ...prev])
        setSelectedCustomerId(String(createdCust.customer_id))
      } else {
        finalCustomerId = Number(selectedCustomerId)
      }

      if (!finalCustomerId) {
        toast.error("Gagal mendapatkan ID customer.")
        return
      }

      // 2. Siapkan Details Multi-Item (Jetski, Parasailing, Drone Jetski, Drone Parasailing)
      const details = []
      if (enableJetski && jetskiBreakdown.items.length > 0) {
        for (const item of jetskiBreakdown.items) {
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
      }

      if (enableParasailing && parasailingBreakdown.items.length > 0) {
        for (const item of parasailingBreakdown.items) {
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
      }

      if (enablePartner && partnerBreakdown.items.length > 0) {
        for (const item of partnerBreakdown.items) {
          if (item.rate) {
            details.push({
              item_type: "WAHANA_PARTNER" as const,
              partner_rate_id: item.rate.partner_rate_id,
              quantity: item.qty,
              unit_price: item.price,
              price: item.price,
              discount_percent: Number(item.row.discount_percent) || 0,
              discount_amount: Number(item.row.discount_amount) || 0,
            })
          }
        }
      }

      if (enableDroneJetski && droneJetskiBreakdown.items.length > 0) {
        for (const item of droneJetskiBreakdown.items) {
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
      }

      if (enableDroneParasailing && droneParasailingBreakdown.items.length > 0) {
        for (const item of droneParasailingBreakdown.items) {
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
      }

      const newBooking = await createBooking({
        customer_id: finalCustomerId,
        booking_date: selectedDate,
        start_time: calculatedTimes.startIso,
        end_time: calculatedTimes.endIso,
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

      const effectivePaidWithFee = isSplitPayment
        ? reservationFeeCalculation.splitTotalWithFee
        : reservationFeeCalculation.singleTotal
      const feeMdrAmt = isSplitPayment
        ? reservationFeeCalculation.splitFeeTotal
        : reservationFeeCalculation.singleFeeAmt
      const feeNote = feeMdrAmt > 0
        ? ` (termasuk Biaya MDR: ${formatRupiah(feeMdrAmt)})`
        : ""

      toast.success(
        paymentOption === "FULL"
          ? `Reservasi & Pembayaran Lunas ${formatRupiah(effectivePaidWithFee)}${feeNote} Berhasil!`
          : paymentOption === "DP"
            ? `Reservasi & DP ${formatRupiah(effectivePaidWithFee)}${feeNote} Berhasil! Sisa pokok: ${formatRupiah(remainingBill)}`
            : `Reservasi Berhasil Dibuat! (Belum Bayar)`
      )

      setIsConfirmOpen(false)
      // Arahkan langsung ke halaman Pembayaran
      router.push("/pembayaran")
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal menyimpan reservasi."
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <PageHeader className={sectionHeroClass}>
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">
          FORMULIR RESERVASI WISATA
        </p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">
          Reservasi Baru
        </h1>
        <p className="text-muted-foreground">
          Buat jadwal reservasi wahana Jetski, Parasailing, dan dokumentasi Drone untuk tamu terdaftar maupun tamu baru.
        </p>
      </PageHeader>

      <PermissionGate permission="BOOKING_MANAGE">
        <form onSubmit={handleCreateBooking} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start pb-12">
          {/* KOLOM KIRI: INPUT PELANGGAN, JADWAL, & PAKET WISATA */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-5">

          {/* 1. DATA PELANGGAN */}
          <Card className={cn(sectionCardClass, "border-border shadow-xs overflow-visible relative z-20")}>
            <CardHeader className="pb-3 border-b border-border/50">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <CardTitle className="text-sm font-bold text-foreground tracking-wider flex items-center gap-2">
                  <User className="size-4 text-orange-500" weight="bold" />
                  <span>Data Pelanggan</span>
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
                <div ref={customerDropdownRef} className="relative">
                  <label className="text-xs font-semibold text-muted-foreground">
                    Pilih / Cari Pelanggan Terdaftar
                  </label>

                  {/* Input Pencarian / Trigger */}
                  <div className="relative mt-1">
                    <MagnifyingGlass className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      ref={customerSearchInputRef}
                      type="text"
                      value={customerSearchQuery}
                      placeholder="Ketik nama pelanggan, nomor HP, atau 'partner'..."
                      onFocus={() => {
                        if (!customerSearchQuery && selectedCustomerObj) {
                          setCustomerSearchQuery(formatCustomerDisplay(selectedCustomerObj))
                        }
                        setIsCustomerDropdownOpen(true)
                        setHighlightedCustomerIndex(0)
                      }}
                      onChange={(e) => {
                        setCustomerSearchQuery(e.target.value)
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
                            setSelectedCustomerId(String(picked.customer_id))
                            setCustomerSearchQuery(formatCustomerDisplay(picked))
                            setIsCustomerDropdownOpen(false)
                          }
                        } else if (e.key === "Escape") {
                          setIsCustomerDropdownOpen(false)
                          if (selectedCustomerObj) {
                            setCustomerSearchQuery(formatCustomerDisplay(selectedCustomerObj))
                          }
                        }
                      }}
                      className={cn(
                        "bg-background pl-9 pr-16 text-xs font-medium",
                        selectedCustomerObj && !isCustomerDropdownOpen && "border-orange-500/50 font-semibold text-foreground"
                      )}
                    />

                    <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                      {selectedCustomerObj?.phone_number && !isCustomerDropdownOpen && (
                        <span className="font-mono text-xs text-muted-foreground hidden sm:inline">
                          {selectedCustomerObj.phone_number}
                        </span>
                      )}
                      {selectedCustomerObj?.customer_type === "CUSTOMER_PARTNER" && !isCustomerDropdownOpen && (
                        <Badge
                          variant="secondary"
                          className="bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30 text-[10px] py-0 px-1.5 font-semibold"
                        >
                          Partner
                        </Badge>
                      )}
                      {(customerSearchQuery || selectedCustomerId) && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCustomerId("")
                            setCustomerSearchQuery("")
                            setIsCustomerDropdownOpen(true)
                            customerSearchInputRef.current?.focus()
                          }}
                          className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                          title="Hapus pilihan / bersihkan pencarian"
                        >
                          <X className="size-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setIsCustomerDropdownOpen((prev) => !prev)}
                        className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors"
                        tabIndex={-1}
                      >
                        <CaretDown
                          className={cn(
                            "size-3.5 transition-transform duration-150",
                            isCustomerDropdownOpen && "rotate-180"
                          )}
                        />
                      </button>
                    </div>
                  </div>

                  {/* Dropdown Hasil Pencarian */}
                  {isCustomerDropdownOpen && (
                    <div className="absolute z-50 mt-1.5 w-full rounded-xl border border-border bg-popover text-popover-foreground shadow-lg overflow-hidden">
                      <div className="flex items-center justify-between border-b border-border/60 bg-muted/40 px-3 py-1.5 text-[11px] text-muted-foreground">
                        <span>
                          Menampilkan <strong>{filteredCustomers.length}</strong> dari{" "}
                          {customers.length} pelanggan
                        </span>
                        {customerSearchQuery.trim() &&
                          (!selectedCustomerObj ||
                            customerSearchQuery.trim().toLowerCase() !==
                              formatCustomerDisplay(selectedCustomerObj).toLowerCase()) && (
                            <span className="font-mono text-[10px] text-orange-600 dark:text-orange-400">
                              Filter: &ldquo;{customerSearchQuery.trim()}&rdquo;
                            </span>
                          )}
                      </div>

                      <div className="max-h-64 overflow-y-auto divide-y divide-border/40">
                        {filteredCustomers.length > 0 ? (
                          filteredCustomers.map((c, idx) => {
                            const isSelected = String(c.customer_id) === selectedCustomerId
                            const isHighlighted = idx === highlightedCustomerIndex
                            const isPartner = c.customer_type === "CUSTOMER_PARTNER"
                            return (
                              <button
                                key={c.customer_id}
                                type="button"
                                onMouseEnter={() => setHighlightedCustomerIndex(idx)}
                                onClick={() => {
                                  setSelectedCustomerId(String(c.customer_id))
                                  setCustomerSearchQuery(formatCustomerDisplay(c))
                                  setIsCustomerDropdownOpen(false)
                                }}
                                className={cn(
                                  "flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition-colors cursor-pointer",
                                  isHighlighted
                                    ? "bg-orange-500/10 text-foreground"
                                    : "hover:bg-muted/60",
                                  isSelected && "bg-orange-500/15 font-semibold"
                                )}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span className="truncate font-medium text-foreground">
                                    {c.customer_name}
                                  </span>
                                  {isPartner && (
                                    <Badge
                                      variant="secondary"
                                      className="bg-purple-500/15 text-purple-700 dark:text-purple-300 border-purple-500/30 text-[10px] py-0 px-1.5 font-semibold shrink-0"
                                    >
                                      Partner
                                    </Badge>
                                  )}
                                </div>
                                <div className="flex items-center gap-2 shrink-0">
                                  <span className="font-mono text-xs text-muted-foreground">
                                    {c.phone_number || "No HP -"}
                                  </span>
                                  {isSelected && (
                                    <CheckCircle
                                      className="size-4 text-orange-500 shrink-0"
                                      weight="fill"
                                    />
                                  )}
                                </div>
                              </button>
                            )
                          })
                        ) : (
                          <div className="p-4 text-center space-y-2.5">
                            <p className="text-xs text-muted-foreground">
                              Tidak ditemukan pelanggan dengan kata kunci{" "}
                              <strong className="text-foreground">
                                &ldquo;{customerSearchQuery}&rdquo;
                              </strong>
                              .
                            </p>
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                const q = customerSearchQuery.trim()
                                const isNumeric = /^[0-9+\-\s]+$/.test(q)
                                if (isNumeric) {
                                  setNewCustomerPhone(q)
                                } else {
                                  setNewCustomerName(q)
                                }
                                setCustomerMode("NEW")
                                setIsCustomerDropdownOpen(false)
                              }}
                              className="h-7 gap-1.5 text-xs border-orange-500/40 text-orange-600 dark:text-orange-400 hover:bg-orange-500/10"
                            >
                              <Plus className="size-3.5" />
                              Buat Pelanggan Baru &ldquo;{customerSearchQuery.trim()}&rdquo;
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  <p className="text-[11px] text-muted-foreground mt-1.5">
                    Ketik <span className="font-semibold text-foreground">Nama Pelanggan</span>,{" "}
                    <span className="font-semibold text-foreground">Nomor HP</span>, atau{" "}
                    <span className="font-semibold text-purple-600 dark:text-purple-400">Partner</span>{" "}
                    untuk mencari cepat.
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
                <FormFieldWrapper label="Tanggal Sewa" required>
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
                </FormFieldWrapper>

                <FormFieldWrapper
                  label={isFlexibleSchedule ? "Status Jam Kedatangan" : "Jam Mulai (Opsional)"}
                  hint={isFlexibleSchedule ? "Seharian" : "Bebas/Fleksibel"}
                >
                  {isFlexibleSchedule ? (
                    <div className="flex items-center justify-between px-3 py-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-xs text-emerald-700 dark:text-emerald-300 font-medium h-9">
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
                      className="bg-background font-mono"
                    />
                  )}
                </FormFieldWrapper>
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
            <div className="rounded-xl border border-orange-500/40 bg-orange-500/5 p-3.5 sm:p-4 space-y-3.5 shadow-xs">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between border-b border-orange-500/20 pb-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 font-bold text-foreground">
                    <Waves className="size-5 text-orange-500 shrink-0" weight="bold" />
                    <span className="text-sm">Paket Jetski</span>
                  </div>
                  {jetskiBreakdown.totalQty > 0 ? (
                    <Badge variant="secondary" className="text-[10px] font-bold px-2 py-0.5">
                      {jetskiBreakdown.totalQty} Unit
                    </Badge>
                  ) : null}
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-2 flex-wrap">
                  {jetskiBreakdown.totalNet > 0 ? (
                    <Badge variant="outline" className="border-orange-500/40 text-orange-600 dark:text-orange-400 bg-orange-500/10 font-bold px-2.5 py-1 text-xs">
                      Subtotal: {formatRupiah(jetskiBreakdown.totalNet)}
                    </Badge>
                  ) : null}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={addJetskiRow}
                    className="h-8 text-xs gap-1 border-orange-500/40 text-orange-600 dark:text-orange-400 hover:bg-orange-500/10 font-semibold"
                  >
                    <Plus className="size-3.5" /> Tambah Paket
                  </Button>
                </div>
              </div>

              {jetskiRows.length > 0 ? (
                <div className="space-y-2.5 pt-1">
                  {jetskiRows.map((row, idx) => {
                    const selectedRate = jetskiRates.find((r) => String(r.jetski_rate_id) === row.jetski_rate_id)
                    const linePrice = (selectedRate?.price || 0) * (row.quantity || 1)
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
                                ({formatRupiah(selectedRate.price)}/unit)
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

                        <div className="grid gap-2.5 sm:grid-cols-12">
                          <div className="sm:col-span-8">
                            <label className="text-xs font-semibold text-muted-foreground">Pilih Paket Tarif *</label>
                            <Select
                              value={row.jetski_rate_id}
                              onValueChange={(val) => updateJetskiRow(row.id, "jetski_rate_id", val ?? "")}
                            >
                              <SelectTrigger className="mt-1 bg-card">
                                <SelectValue placeholder="Pilih Paket Tarif" />
                              </SelectTrigger>
                              <SelectContent>
                                {jetskiRates.map((rate) => (
                                  <SelectItem key={rate.jetski_rate_id} value={String(rate.jetski_rate_id)}>
                                    {rate.rate_name} — {formatRupiah(rate.price)}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          {/* bagian fix quantity form */}
                          <div className="sm:col-span-4">
                            <label className="text-xs font-semibold text-muted-foreground">
                              Quantity (Unit) *
                            </label>

                            <Input
                              type="number"
                              min="0"
                              value={row.quantity}
                              onChange={(e) =>
                                updateJetskiRow(
                                  row.id,
                                  "quantity",
                                  e.target.value === "" ? "" : parseInt(e.target.value, 10)
                                )
                              }
                              className="mt-1 font-mono font-bold bg-card"
                            />
                          </div>
                        </div>

                        {/* Diskon per Baris Jetski */}
                        <div className="grid gap-2.5 sm:grid-cols-2 pt-1 border-t border-border/50">
                          <div>
                            <label className="text-[11px] font-medium text-muted-foreground">Diskon Nominal (Rp)</label>
                            <div className="mt-1">
                              <RupiahInput
                                placeholder="0"
                                value={row.discount_amount}
                                onChange={(e) => updateJetskiRow(row.id, "discount_amount", e.target.value)}
                                className="font-mono bg-card"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="text-[11px] font-medium text-muted-foreground">Diskon Persen (%)</label>
                            <div className="relative mt-1">
                              <Input
                                type="number"
                                min="0"
                                max="100"
                                step="1"
                                placeholder="0"
                                value={row.discount_percent}
                                onChange={(e) => updateJetskiRow(row.id, "discount_percent", e.target.value)}
                                className="font-mono pr-7 bg-card"
                              />
                              <span className="absolute right-3 top-2.5 text-xs text-muted-foreground font-semibold">%</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="p-3 text-center text-xs text-muted-foreground bg-background/50 rounded-lg border border-dashed border-border">
                  Tidak ada paket jetski yang dipilih. Klik tombol <span className="font-semibold text-orange-600">+ Tambah Paket</span> di atas jika tamu ingin menyewa jetski.
                </div>
              )}

              {/* Sub-Panel Add-on: Dokumentasi Drone Jetski */}
              <div className="rounded-xl border border-orange-500/30 bg-orange-500/10 p-3 sm:p-3.5 space-y-3 mt-2">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-orange-500/20 pb-2.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 font-bold text-foreground">
                      <AirplaneTilt className="size-4 text-orange-500 shrink-0" weight="bold" />
                      <span className="text-xs sm:text-sm">Dokumentasi Drone Jetski (Add-on)</span>
                    </div>
                    {droneJetskiBreakdown.totalQty > 0 ? (
                      <Badge variant="secondary" className="text-[10px] font-bold px-2 py-0.5">
                        {droneJetskiBreakdown.totalQty} Sesi
                      </Badge>
                    ) : null}
                    {hasFlyboardSelected ? (
                      <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[10px] font-bold px-2 py-0.5">
                        Include Flyboard (FO Rp 0)
                      </Badge>
                    ) : isOnlyPaddleBoard ? (
                      <Badge className="bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30 text-[10px] font-bold px-2 py-0.5">
                        Khusus Paddle Board (FO Rp 200k)
                      </Badge>
                    ) : null}
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-2 flex-wrap">
                    {droneJetskiBreakdown.totalNet > 0 ? (
                      <Badge variant="outline" className="border-orange-500/40 text-orange-600 dark:text-orange-400 bg-orange-500/10 font-bold px-2 py-0.5 text-xs">
                        + {formatRupiah(droneJetskiBreakdown.totalNet)}
                      </Badge>
                    ) : null}
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={addDroneJetskiRow}
                      disabled={jetskiRows.length === 0}
                      className="h-7 text-xs gap-1 border-orange-500/40 text-orange-600 dark:text-orange-400 hover:bg-orange-500/20 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Plus className="size-3" /> Tambah Sesi Drone
                    </Button>
                  </div>
                </div>

                {droneJetskiRows.length > 0 ? (
                  <div className="space-y-2 pt-0.5">
                    {droneJetskiRows.map((row, idx) => {
                      const selectedRate = droneRates.find((r) => String(r.drone_rate_id) === row.drone_rate_id)
                      const breakdownItem = droneJetskiBreakdown.items[idx]
                      const effectiveUnitPrice = breakdownItem?.price ?? (selectedRate?.price || 0)
                      const isFreeFlyboard = breakdownItem?.isFreeIncluded ?? false
                      const isSpecialPaddle = breakdownItem?.isSpecialPaddleBoard ?? false

                      const linePrice = breakdownItem?.gross ?? (effectiveUnitPrice * (row.quantity || 1))
                      const disc = breakdownItem?.disc ?? 0
                      const lineNet = breakdownItem?.net ?? Math.max(0, linePrice - disc)

                      // Hitung sisa kuota untuk baris ke-idx guna tampilan dropdown yang akurat
                      const freeUsedBeforeThisRow = droneJetskiRows.slice(0, idx).reduce((acc, prevRow) => {
                        const prevRate = droneRates.find((r) => String(r.drone_rate_id) === prevRow.drone_rate_id)
                        if (isDroneFORate(prevRate?.rate_name)) {
                          return acc + Math.max(1, Number(prevRow.quantity) || 1)
                        }
                        return acc
                      }, 0)
                      const remainingQuotaForThisRow = Math.max(0, flyboardQuota - freeUsedBeforeThisRow)

                      return (
                        <div
                          key={row.id}
                          className="rounded-lg border border-orange-500/20 bg-background p-3 space-y-3 text-xs shadow-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-orange-600 dark:text-orange-400 flex items-center gap-1.5 flex-wrap">
                              <span>Drone Jetski #{idx + 1}</span>
                              {selectedRate ? (
                                <span className="text-muted-foreground text-[11px] font-normal">
                                  ({formatRupiah(effectiveUnitPrice)}/sesi)
                                </span>
                              ) : null}
                              {isFreeFlyboard ? (
                                <Badge className="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 text-[10px] font-bold">
                                  Termasuk (Gratis)
                                </Badge>
                              ) : isSpecialPaddle ? (
                                <Badge className="bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30 text-[10px] font-bold">
                                  Tarif Khusus
                                </Badge>
                              ) : null}
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-foreground">
                                {disc > 0 ? <span className="line-through text-muted-foreground mr-1.5">{formatRupiah(linePrice)}</span> : null}
                                {formatRupiah(lineNet)}
                              </span>
                              <button
                                type="button"
                                onClick={() => removeDroneJetskiRow(row.id)}
                                className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                                title="Hapus drone jetski ini"
                              >
                                <Trash className="size-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="grid gap-2.5 sm:grid-cols-12">
                            <div className="sm:col-span-8">
                              <label className="text-xs font-semibold text-muted-foreground">Pilih Paket Drone *</label>
                              <Select
                                value={row.drone_rate_id}
                                onValueChange={(val) => updateDroneJetskiRow(row.id, "drone_rate_id", val ?? "")}
                              >
                                <SelectTrigger className="mt-1 bg-card">
                                  <SelectValue placeholder="Pilih Paket Drone" />
                                </SelectTrigger>
                                <SelectContent>
                                  {selectableDroneJetskiRates.map((dr) => {
                                    const isDrFO = isDroneFORate(dr.rate_name)
                                    let displayPrice = dr.price
                                    if (isDrFO && remainingQuotaForThisRow > 0) displayPrice = 0
                                    else if (isOnlyPaddleBoard && isDrFO) displayPrice = 200000

                                    return (
                                      <SelectItem key={dr.drone_rate_id} value={String(dr.drone_rate_id)}>
                                        {dr.rate_name} — {displayPrice === 0 ? "Gratis (Include)" : formatRupiah(displayPrice)}
                                      </SelectItem>
                                    )
                                  })}
                                </SelectContent>
                              </Select>
                            </div>
                            {/* fix droneJetski */}
                            <div className="sm:col-span-4">
                              <label className="text-xs font-semibold text-muted-foreground">
                                Quantity (Sesi) *
                              </label>

                              <Input
                                type="number"
                                min="0"
                                value={row.quantity}
                                onChange={(e) =>
                                  updateDroneJetskiRow(
                                    row.id,
                                    "quantity",
                                    e.target.value === ""
                                      ? ""
                                      : parseInt(e.target.value, 10)
                                  )
                                }
                                className="mt-1 font-mono font-bold bg-card"
                              />
                            </div>
                          </div>

                          {/* Diskon per Baris Drone Jetski */}
                          <div className="grid gap-2.5 sm:grid-cols-2 pt-1 border-t border-border/50">
                            <div>
                              <label className="text-[11px] font-medium text-muted-foreground">Diskon Nominal (Rp)</label>
                              <div className="mt-1">
                                <RupiahInput
                                  placeholder="0"
                                  value={row.discount_amount}
                                  onChange={(e) => updateDroneJetskiRow(row.id, "discount_amount", e.target.value)}
                                  className="font-mono bg-card"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="text-[11px] font-medium text-muted-foreground">Diskon Persen (%)</label>
                              <div className="relative mt-1">
                                <Input
                                  type="number"
                                  min="0"
                                  max="100"
                                  step="1"
                                  placeholder="0"
                                  value={row.discount_percent}
                                  onChange={(e) => updateDroneJetskiRow(row.id, "discount_percent", e.target.value)}
                                  className="font-mono pr-7 bg-card"
                                />
                                <span className="absolute right-3 top-2.5 text-xs text-muted-foreground font-semibold">%</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <p className="text-center text-[11px] text-muted-foreground py-1">
                    {jetskiRows.length === 0
                      ? "Pilih minimal satu paket Jetski terlebih dahulu untuk menambahkan dokumentasi drone."
                      : "Belum ada dokumentasi drone untuk trip jetski ini. Klik + Tambah Sesi Drone jika tamu menginginkan dokumentasi foto/video udara."}
                  </p>
                )}
              </div>
            </div>

            {/* 3.2 PAKET PARASAILING (MULTI-ITEM REPEATER) */}
            <div className="rounded-xl border border-sky-500/40 bg-sky-500/5 p-3.5 sm:p-4 space-y-3.5 shadow-xs">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between border-b border-sky-500/20 pb-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 font-bold text-foreground">
                    <Parachute className="size-5 text-sky-500 shrink-0" weight="bold" />
                    <span className="text-sm">Paket Parasailing</span>
                  </div>
                  {parasailingBreakdown.totalQty > 0 ? (
                    <Badge variant="secondary" className="text-[10px] font-bold px-2 py-0.5">
                      {parasailingBreakdown.totalQty} Tiket
                    </Badge>
                  ) : null}
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-2 flex-wrap">
                  {parasailingBreakdown.totalNet > 0 ? (
                    <Badge variant="outline" className="border-sky-500/40 text-sky-600 dark:text-sky-400 bg-sky-500/10 font-bold px-2.5 py-1 text-xs">
                      Subtotal: {formatRupiah(parasailingBreakdown.totalNet)}
                    </Badge>
                  ) : null}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={addParasailingRow}
                    className="h-8 text-xs gap-1 border-sky-500/40 text-sky-600 dark:text-sky-400 hover:bg-sky-500/10 font-semibold"
                  >
                    <Plus className="size-3.5" /> Tambah Paket
                  </Button>
                </div>
              </div>

              {parasailingRows.length > 0 ? (
                <div className="space-y-2.5 pt-1">
                  {parasailingRows.map((row, idx) => {
                    const selectedRate = parasailingRates.find((r) => String(r.parasailing_rate_id) === row.parasailing_rate_id)
                    const linePrice = (selectedRate?.price || 0) * (row.quantity || 1)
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
                                ({formatRupiah(selectedRate.price)}/tiket)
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

                        <div className="grid gap-2.5 sm:grid-cols-12">
                          <div className="sm:col-span-8">
                            <label className="text-xs font-semibold text-muted-foreground">Pilih Paket Parasailing *</label>
                            <Select
                              value={row.parasailing_rate_id}
                              onValueChange={(val) => updateParasailingRow(row.id, "parasailing_rate_id", val ?? "")}
                            >
                              <SelectTrigger className="mt-1 h-9 bg-card">
                                <SelectValue placeholder="Pilih Paket Parasailing" />
                              </SelectTrigger>
                              <SelectContent>
                                {parasailingRates.map((pr) => (
                                  <SelectItem key={pr.parasailing_rate_id} value={String(pr.parasailing_rate_id)}>
                                    {pr.rate_name} — {formatRupiah(pr.price)}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="sm:col-span-4">
                            <label className="text-xs font-semibold text-muted-foreground">Quantity (Tiket) *</label>
                            <Input
                              type="number"
                              min="0"
                              value={row.quantity}
                              onChange={(e) => updateParasailingRow(row.id, "quantity", e.target.value === "" ? "" : parseInt(e.target.value, 10))}
                              className="mt-1 h-9 font-mono font-bold bg-card"
                            />
                          </div>
                        </div>

                        {/* Diskon per Baris Parasailing */}
                        <div className="grid gap-2.5 sm:grid-cols-2 pt-1 border-t border-border/50">
                          <div>
                            <label className="text-[11px] font-medium text-muted-foreground">Diskon Nominal (Rp)</label>
                            <div className="mt-1">
                              <RupiahInput
                                placeholder="0"
                                value={row.discount_amount}
                                onChange={(e) => updateParasailingRow(row.id, "discount_amount", e.target.value)}
                                className="h-9 font-mono bg-card"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="text-[11px] font-medium text-muted-foreground">Diskon Persen (%)</label>
                            <div className="relative mt-1">
                              <Input
                                type="number"
                                min="0"
                                max="100"
                                step="1"
                                placeholder="0"
                                value={row.discount_percent}
                                onChange={(e) => updateParasailingRow(row.id, "discount_percent", e.target.value)}
                                className="h-9 font-mono pr-7 bg-card"
                              />
                              <span className="absolute right-3 top-2.5 text-xs text-muted-foreground font-semibold">%</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="p-3 text-center text-xs text-muted-foreground bg-background/50 rounded-lg border border-dashed border-border">
                  Tidak ada paket parasailing yang dipilih. Klik <span className="font-semibold text-sky-600">+ Tambah Paket</span> jika tamu memesan parasailing.
                </div>
              )}

              {/* Sub-Panel Add-on: Dokumentasi Drone Parasailing */}
              <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-3 sm:p-3.5 space-y-3 mt-2">
                <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between border-b border-sky-500/20 pb-2.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5 font-bold text-foreground">
                      <AirplaneTilt className="size-4 text-sky-500 shrink-0" weight="bold" />
                      <span className="text-xs sm:text-sm">Dokumentasi Drone Parasailing (Add-on)</span>
                    </div>
                    {droneParasailingBreakdown.totalQty > 0 ? (
                      <Badge variant="secondary" className="text-[10px] font-bold px-2 py-0.5">
                        {droneParasailingBreakdown.totalQty} Sesi
                      </Badge>
                    ) : null}
                  </div>
                  <div className="flex items-center justify-between sm:justify-end gap-2 flex-wrap">
                    {droneParasailingBreakdown.totalNet > 0 ? (
                      <Badge variant="outline" className="border-sky-500/40 text-sky-600 dark:text-sky-400 bg-sky-500/10 font-bold px-2 py-0.5 text-xs">
                        + {formatRupiah(droneParasailingBreakdown.totalNet)}
                      </Badge>
                    ) : null}
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={addDroneParasailingRow}
                      disabled={parasailingRows.length === 0}
                      className="h-7 text-xs gap-1 border-sky-500/40 text-sky-600 dark:text-sky-400 hover:bg-sky-500/20 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Plus className="size-3" /> Tambah Sesi Drone
                    </Button>
                  </div>
                </div>

                {droneParasailingRows.length > 0 ? (
                  <div className="space-y-2 pt-0.5">
                    {droneParasailingRows.map((row, idx) => {
                      const selectedRate = droneRates.find((r) => String(r.drone_rate_id) === row.drone_rate_id)
                      const linePrice = (selectedRate?.price || 0) * (row.quantity || 1)
                      const pctVal = (linePrice * Math.min(100, Math.max(0, Number(row.discount_percent) || 0))) / 100
                      const disc = Math.min(linePrice, pctVal + Math.max(0, Number(row.discount_amount) || 0))
                      const lineNet = Math.max(0, linePrice - disc)

                      return (
                        <div
                          key={row.id}
                          className="rounded-lg border border-sky-500/20 bg-background p-2.5 space-y-2 text-xs shadow-xs"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-sky-600 dark:text-sky-400 flex items-center gap-1.5">
                              <span>Drone Parasailing #{idx + 1}</span>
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
                                onClick={() => removeDroneParasailingRow(row.id)}
                                className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                              >
                                <Trash className="size-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="grid gap-2.5 sm:grid-cols-12">
                            <div className="sm:col-span-8">
                              <label className="text-xs font-semibold text-muted-foreground">Pilih Paket Drone *</label>
                              <Select
                                value={row.drone_rate_id}
                                onValueChange={(val) => updateDroneParasailingRow(row.id, "drone_rate_id", val ?? "")}
                              >
                                <SelectTrigger className="mt-1 h-9 bg-card">
                                  <SelectValue placeholder="Pilih Paket Drone" />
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
                              <label className="text-xs font-semibold text-muted-foreground">
                                Quantity (Sesi) *
                              </label>

                              <Input
                                type="number"
                                min="0"
                                value={row.quantity}
                                onChange={(e) =>
                                  updateDroneParasailingRow(
                                    row.id,
                                    "quantity",
                                    e.target.value === "" ? "" : Number(e.target.value)
                                  )
                                }
                                className="mt-1 h-9 font-mono font-bold bg-card"
                              />
                            </div>
                          </div>

                          {/* Diskon per Baris Drone Parasailing */}
                          <div className="grid gap-2.5 sm:grid-cols-2 pt-1 border-t border-border/50">
                            <div>
                              <label className="text-[11px] font-medium text-muted-foreground">Diskon Nominal (Rp)</label>
                              <div className="mt-1">
                                <RupiahInput
                                  placeholder="0"
                                  value={row.discount_amount}
                                  onChange={(e) => updateDroneParasailingRow(row.id, "discount_amount", e.target.value)}
                                  className="h-9 font-mono bg-card"
                                />
                              </div>
                            </div>
                            <div>
                              <label className="text-[11px] font-medium text-muted-foreground">Diskon Persen (%)</label>
                              <div className="relative mt-1">
                                <Input
                                  type="number"
                                  min="0"
                                  max="100"
                                  step="1"
                                  placeholder="0"
                                  value={row.discount_percent}
                                  onChange={(e) => updateDroneParasailingRow(row.id, "discount_percent", e.target.value)}
                                  className="h-9 font-mono pr-7 bg-card"
                                />
                                <span className="absolute right-3 top-2.5 text-xs text-muted-foreground font-semibold">%</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <p className="text-center text-[11px] text-muted-foreground py-1">
                    {parasailingRows.length === 0
                      ? "Pilih minimal satu paket Parasailing terlebih dahulu untuk menambahkan dokumentasi drone."
                      : "Belum ada dokumentasi drone untuk trip parasailing ini. Klik + Tambah Sesi Drone jika tamu menginginkan dokumentasi foto/video udara."}
                  </p>
                )}
              </div>
            </div>

            {/* 3.3 PAKET WAHANA PARTNER (PIHAK KETIGA) */}
            <div className="rounded-xl border border-teal-500/40 bg-teal-500/5 p-3.5 sm:p-4 space-y-3.5 shadow-xs">
              <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between border-b border-teal-500/20 pb-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="flex items-center gap-1.5 font-bold text-foreground">
                    <Handshake className="size-5 text-teal-600 dark:text-teal-400 shrink-0" weight="bold" />
                    <span className="text-sm">Wahana Partner (Pihak Luar)</span>
                  </div>
                  {partnerBreakdown.totalQty > 0 ? (
                    <Badge variant="secondary" className="text-[10px] font-bold px-2 py-0.5">
                      {partnerBreakdown.totalQty} Tiket
                    </Badge>
                  ) : null}
                </div>
                <div className="flex items-center justify-between sm:justify-end gap-2 flex-wrap">
                  {partnerBreakdown.totalNet > 0 ? (
                    <Badge variant="outline" className="border-teal-500/40 text-teal-700 dark:text-teal-300 bg-teal-500/10 font-bold px-2.5 py-1 text-xs">
                      Subtotal: {formatRupiah(partnerBreakdown.totalNet)}
                    </Badge>
                  ) : null}
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={addPartnerRow}
                    className="h-8 text-xs gap-1 border-teal-500/40 text-teal-700 dark:text-teal-300 hover:bg-teal-500/10 font-semibold"
                  >
                    <Plus className="size-3.5" /> Tambah Wahana Partner
                  </Button>
                </div>
              </div>

              {partnerRows.length > 0 ? (
                <div className="space-y-2.5 pt-1">
                  {partnerRows.map((row, idx) => {
                    const selectedRate = partnerRates.find((r) => String(r.partner_rate_id) === row.partner_rate_id)
                    const linePrice = (selectedRate?.price || 0) * (row.quantity || 1)
                    const pctVal = (linePrice * Math.min(100, Math.max(0, Number(row.discount_percent) || 0))) / 100
                    const disc = Math.min(linePrice, pctVal + Math.max(0, Number(row.discount_amount) || 0))
                    const lineNet = Math.max(0, linePrice - disc)

                    return (
                      <div
                        key={row.id}
                        className="rounded-lg border border-border/80 bg-background p-3 space-y-2.5 text-xs shadow-xs"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-teal-700 dark:text-teal-300 flex items-center gap-1.5">
                            <span>Wahana Partner #{idx + 1}</span>
                            {selectedRate ? (
                              <span className="text-muted-foreground text-[11px] font-normal">
                                ({formatRupiah(selectedRate.price)}/tiket · Komisi: {formatRupiah(selectedRate.commission)})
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
                              onClick={() => removePartnerRow(row.id)}
                              className="text-rose-500 hover:text-rose-700 p-1 cursor-pointer"
                            >
                              <Trash className="size-4" />
                            </button>
                          </div>
                        </div>

                        <div className="grid gap-2.5 sm:grid-cols-12">
                          <div className="sm:col-span-8">
                            <label className="text-xs font-semibold text-muted-foreground">
                              Paket Wahana Partner *
                            </label>
                            <Select
                              value={row.partner_rate_id}
                              onValueChange={(val) => updatePartnerRow(row.id, "partner_rate_id", val)}
                            >
                              <SelectTrigger className="mt-1 h-9 text-xs bg-card">
                                <SelectValue placeholder="Pilih wahana partner..." />
                              </SelectTrigger>
                              <SelectContent>
                                {partnerRates.map((pr) => (
                                  <SelectItem key={pr.partner_rate_id} value={String(pr.partner_rate_id)}>
                                    {pr.rate_name} — {formatRupiah(pr.price)}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="sm:col-span-4">
                            <label className="text-xs font-semibold text-muted-foreground">
                              Quantity (Tiket) *
                            </label>
                            <Input
                              type="number"
                              min="1"
                              value={row.quantity}
                              onChange={(e) =>
                                updatePartnerRow(
                                  row.id,
                                  "quantity",
                                  e.target.value === "" ? "" : Number(e.target.value)
                                )
                              }
                              className="mt-1 h-9 font-mono font-bold bg-card"
                            />
                          </div>
                        </div>

                        {/* Diskon per Baris Wahana Partner */}
                        <div className="grid gap-2.5 sm:grid-cols-2 pt-1 border-t border-border/50">
                          <div>
                            <label className="text-[11px] font-medium text-muted-foreground">Diskon Nominal (Rp)</label>
                            <div className="mt-1">
                              <RupiahInput
                                placeholder="0"
                                value={row.discount_amount}
                                onChange={(e) => updatePartnerRow(row.id, "discount_amount", e.target.value)}
                                className="h-9 font-mono bg-card"
                              />
                            </div>
                          </div>
                          <div>
                            <label className="text-[11px] font-medium text-muted-foreground">Diskon Persen (%)</label>
                            <div className="relative mt-1">
                              <Input
                                type="number"
                                min="0"
                                max="100"
                                step="1"
                                placeholder="0"
                                value={row.discount_percent}
                                onChange={(e) => updatePartnerRow(row.id, "discount_percent", e.target.value)}
                                className="h-9 font-mono pr-7 bg-card"
                              />
                              <span className="absolute right-3 top-2.5 text-xs text-muted-foreground font-semibold">%</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              ) : (
                <div className="p-3 text-center text-xs text-muted-foreground bg-background/50 rounded-lg border border-dashed border-border">
                  Tidak ada wahana partner yang dipilih. Klik <span className="font-semibold text-teal-600 dark:text-teal-400">+ Tambah Wahana Partner</span> jika tamu memesan aktivitas rekanan pihak ketiga (Banana Boat, Donut Boat, dll).
                </div>
              )}
            </div>

            {/* 3.5 BIAYA TAMBAHAN KUSTOM */}
            <div className="rounded-xl border border-border bg-card p-4 space-y-3">
              <span className="text-xs font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
                <Plus className="size-3.5 text-amber-500" />
                <span>Biaya Tambahan Manual / Khusus (Opsional)</span>
              </span>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-[11px] font-semibold text-muted-foreground">Nominal Biaya Tambahan (Rp)</label>
                  <RupiahInput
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
          </div>

          {/* KOLOM KANAN: RINGKASAN TAGIHAN, PEMBAYARAN & SUBMIT (STICKY DI DESKTOP) */}
          <div className="lg:col-span-5 xl:col-span-4 space-y-5 lg:sticky lg:top-6">
            {/* 4. RINGKASAN TAGIHAN */}
            <div className="rounded-xl border border-orange-500/30 bg-orange-500/5 p-4 space-y-3 shadow-xs">
              <p className="text-xs font-bold text-orange-600 dark:text-orange-400 uppercase tracking-wider flex items-center gap-1.5">
                <Receipt className="size-4" weight="bold" />
                <span>4. Ringkasan Rincian Tagihan</span>
              </p>

              <div className="space-y-1.5 text-xs">
                {jetskiBreakdown.items.length === 0 &&
                parasailingBreakdown.items.length === 0 &&
                partnerBreakdown.items.length === 0 &&
                droneJetskiBreakdown.items.length === 0 &&
                droneParasailingBreakdown.items.length === 0 &&
                parsedAdditionalFee <= 0 ? (
                  <p className="text-muted-foreground italic py-2 text-center border border-dashed border-orange-500/20 rounded-lg bg-background/50">
                    Belum ada paket wisata yang dipilih.
                  </p>
                ) : null}

                {jetskiBreakdown.items.map((it, idx) => (
                  <div key={it.row.id} className="flex justify-between gap-2 text-muted-foreground">
                    <span className="truncate">Jetski #{idx + 1} ({it.qty} Unit · {it.rate?.rate_name || "-"}):</span>
                    <span className="font-mono font-medium text-foreground shrink-0">
                      {it.disc > 0 ? (
                        <span className="line-through text-muted-foreground mr-1.5">{formatRupiah(it.gross)}</span>
                      ) : null}
                      {formatRupiah(it.net)}
                    </span>
                  </div>
                ))}

                {parasailingBreakdown.items.map((it, idx) => (
                  <div key={it.row.id} className="flex justify-between gap-2 text-muted-foreground">
                    <span className="truncate">Parasailing #{idx + 1} ({it.qty} Tiket · {it.rate?.rate_name || "-"}):</span>
                    <span className="font-mono font-medium text-foreground shrink-0">
                      {it.disc > 0 ? (
                        <span className="line-through text-muted-foreground mr-1.5">{formatRupiah(it.gross)}</span>
                      ) : null}
                      {formatRupiah(it.net)}
                    </span>
                  </div>
                ))}

                {partnerBreakdown.items.map((it, idx) => (
                  <div key={it.row.id} className="flex justify-between gap-2 text-muted-foreground">
                    <span className="truncate">Partner #{idx + 1} ({it.qty} Tiket · {it.rate?.rate_name || "-"}):</span>
                    <span className="font-mono font-medium text-foreground shrink-0">
                      {it.disc > 0 ? (
                        <span className="line-through text-muted-foreground mr-1.5">{formatRupiah(it.gross)}</span>
                      ) : null}
                      {formatRupiah(it.net)}
                    </span>
                  </div>
                ))}

                {droneJetskiBreakdown.items.map((it, idx) => (
                  <div key={it.row.id} className="flex justify-between gap-2 text-muted-foreground">
                    <span className="truncate">Drone Jetski #{idx + 1} ({it.qty} Sesi · {it.rate?.rate_name || "-"}):</span>
                    <span className="font-mono font-medium text-foreground shrink-0">
                      {it.disc > 0 ? (
                        <span className="line-through text-muted-foreground mr-1.5">{formatRupiah(it.gross)}</span>
                      ) : null}
                      {formatRupiah(it.net)}
                    </span>
                  </div>
                ))}

                {droneParasailingBreakdown.items.map((it, idx) => (
                  <div key={it.row.id} className="flex justify-between gap-2 text-muted-foreground">
                    <span className="truncate">Drone Parasailing #{idx + 1} ({it.qty} Sesi · {it.rate?.rate_name || "-"}):</span>
                    <span className="font-mono font-medium text-foreground shrink-0">
                      {it.disc > 0 ? (
                        <span className="line-through text-muted-foreground mr-1.5">{formatRupiah(it.gross)}</span>
                      ) : null}
                      {formatRupiah(it.net)}
                    </span>
                  </div>
                ))}

                {parsedAdditionalFee > 0 ? (
                  <div className="flex justify-between gap-2 text-muted-foreground">
                    <span className="truncate">Biaya Tambahan ({additionalFeeNote || "Kustom"}):</span>
                    <span className="font-mono font-medium text-foreground shrink-0">{formatRupiah(parsedAdditionalFee)}</span>
                  </div>
                ) : null}

                {totalItemDiscounts > 0 ? (
                  <div className="flex justify-between text-emerald-600 dark:text-emerald-400 border-t border-border/60 pt-1 font-semibold">
                    <span>Total Potongan Diskon:</span>
                    <span className="font-mono">- {formatRupiah(totalItemDiscounts)}</span>
                  </div>
                ) : null}
              </div>

              <div className="border-t border-orange-500/30 pt-2.5 flex items-center justify-between text-sm font-bold text-foreground">
                <span>Total Tagihan Reservasi:</span>
                <span className="font-mono text-orange-600 dark:text-orange-400 text-lg sm:text-xl">
                  {formatRupiah(grandTotal)}
                </span>
              </div>
            </div>

            {/* 5. PEMBAYARAN & DP (DOWN PAYMENT) */}
            <Card className={cn(sectionCardClass, "border-emerald-500/30 bg-emerald-500/5 shadow-xs")}>
              <CardHeader className="pb-3 border-b border-emerald-500/20">
                <div className="flex flex-col gap-2.5">
                  <CardTitle className="text-sm font-bold text-foreground uppercase tracking-wider flex items-center gap-2">
                    <CurrencyCircleDollar className="size-5 text-emerald-600 dark:text-emerald-400" weight="bold" />
                    <span>5. Status Pembayaran & DP</span>
                  </CardTitle>
                  <div className="grid grid-cols-3 gap-1 p-1 bg-card rounded-lg border border-border text-xs">
                    <button
                      type="button"
                      onClick={() => setPaymentOption("NONE")}
                      className={cn(
                        "py-1.5 px-2 rounded-md font-semibold text-xs transition-all cursor-pointer",
                        paymentOption === "NONE" ? "bg-muted text-foreground font-bold shadow-xs" : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      Bayar Nanti
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentOption("DP")}
                      className={cn(
                        "py-1.5 px-2 rounded-md font-semibold text-xs transition-all cursor-pointer",
                        paymentOption === "DP" ? "bg-amber-500 text-white font-bold shadow-xs" : "text-muted-foreground hover:text-foreground"
                      )}
                    >
                      Uang Muka (DP)
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentOption("FULL")}
                      className={cn(
                        "py-1.5 px-2 rounded-md font-semibold text-xs transition-all cursor-pointer",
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
                          <span className="text-[11px] font-normal">Wajib diisi</span>
                        </label>
                        <RupiahInput
                          placeholder="Masukkan nominal DP"
                          value={dpAmount}
                          onChange={(e) => setDpAmount(e.target.value)}
                          className="font-mono text-sm font-bold bg-background"
                          quickPresets={[
                            { label: `DP 50% (${formatRupiah(Math.round(grandTotal * 0.5))})`, value: Math.round(grandTotal * 0.5) },
                            { label: `DP 30% (${formatRupiah(Math.round(grandTotal * 0.3))})`, value: Math.round(grandTotal * 0.3) },
                            { label: `Lunas (${formatRupiah(grandTotal)})`, value: grandTotal },
                          ]}
                          required
                        />
                        {parsedDpAmount > 0 ? (
                          <div className="flex justify-between text-xs font-medium text-amber-900 dark:text-amber-200 pt-1">
                            <span>Sisa Tagihan Nanti:</span>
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

                            <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                              <div>
                                <label className="text-xs font-semibold text-muted-foreground">Metode Pembayaran *</label>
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
                                  <SelectTrigger className="mt-1 bg-card">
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
                                    className="font-mono font-semibold bg-card"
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
                                placeholder="Contoh: TRF-BCA-984128"
                                value={item.reference_number}
                                onChange={(e) => {
                                  setSplitItems((prev) => {
                                    const next = [...prev]
                                    next[idx] = { ...next[idx], reference_number: e.target.value }
                                    return next
                                  })
                                }}
                                className="mt-1 bg-card"
                              />
                            </div>
                          </div>
                        ))}

                        {reservationFeeCalculation.splitFeeTotal > 0 ? (
                          <div className="rounded-lg bg-orange-500/10 border border-orange-500/30 p-2.5 text-xs space-y-1.5 animate-in fade-in">
                            <div className="flex justify-between text-muted-foreground">
                              <span>Akumulasi Tagihan Pokok ({paymentOption === "FULL" ? "Pelunasan" : "DP"}):</span>
                              <span className="font-mono font-bold text-foreground">
                                {formatRupiah(targetPaymentAmount)}
                              </span>
                            </div>
                            <div className="flex justify-between text-orange-600 dark:text-orange-400 font-medium border-t border-orange-500/20 pt-1">
                              <span>Total Biaya MDR / Admin Split:</span>
                              <span className="font-mono font-bold">
                                +{formatRupiah(reservationFeeCalculation.splitFeeTotal)}
                              </span>
                            </div>
                            <div className="flex justify-between border-t border-orange-500/30 pt-1 font-bold text-foreground">
                              <span>Total Ditagihkan ke Tamu:</span>
                              <span className="font-mono text-sm text-orange-600 dark:text-orange-400">
                                {formatRupiah(reservationFeeCalculation.splitTotalWithFee)}
                              </span>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    ) : (
                      <div className="grid gap-3 grid-cols-1">
                        <div>
                          <label className="text-xs font-semibold text-muted-foreground">Metode Pembayaran *</label>
                          <Select value={selectedPaymentMethodId} onValueChange={(val) => setSelectedPaymentMethodId(val ?? "")}>
                            <SelectTrigger className="mt-1 bg-card">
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
                        <div>
                          <label className="text-xs font-semibold text-muted-foreground">No. Referensi / EDC / QRIS ID (Opsional)</label>
                          <Input
                            placeholder="Contoh: TRF-BCA-984128"
                            value={paymentRefNumber}
                            onChange={(e) => setPaymentRefNumber(e.target.value)}
                            className="mt-1 bg-card"
                          />
                        </div>

                        {reservationFeeCalculation.singleFeePct > 0 ? (
                          <div className="rounded-lg bg-orange-500/10 border border-orange-500/30 p-2.5 text-xs space-y-1.5 animate-in fade-in">
                            <div className="flex justify-between text-muted-foreground">
                              <span>Pokok Pembayaran ({paymentOption === "FULL" ? "Pelunasan" : "DP"}):</span>
                              <span className="font-mono font-medium text-foreground">
                                {formatRupiah(reservationFeeCalculation.singleBase)}
                              </span>
                            </div>
                            <div className="flex justify-between text-orange-600 dark:text-orange-400 font-medium">
                              <span>Biaya MDR / Admin ({reservationFeeCalculation.singleFeePct}%):</span>
                              <span className="font-mono font-bold">
                                +{formatRupiah(reservationFeeCalculation.singleFeeAmt)}
                              </span>
                            </div>
                            <div className="flex justify-between border-t border-orange-500/20 pt-1 font-bold text-foreground">
                              <span>Total Ditagihkan ke Tamu:</span>
                              <span className="font-mono text-sm text-orange-600 dark:text-orange-400">
                                {formatRupiah(reservationFeeCalculation.singleTotal)}
                              </span>
                            </div>
                          </div>
                        ) : null}
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* 6. CATATAN & SUBMIT */}
            <Card className={cn(sectionCardClass, "border-border shadow-xs")}>
              <CardContent className="p-4 space-y-3">
                <div>
                  <label className="text-xs font-semibold text-muted-foreground">Catatan Khusus / Special Request Tamu</label>
                  <Input
                    placeholder="Contoh: Tamu VIP rombongan keluarga, butuh pelampung anak..."
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    className="mt-1 text-xs bg-background"
                  />
                </div>

                <Button
                  type="submit"
                  disabled={isSubmitting}
                  className="w-full h-11 bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs sm:text-sm shadow-md gap-2 cursor-pointer"
                >
                  {isSubmitting ? (
                    <Spinner className="size-5" />
                  ) : (
                    <CheckCircle className="size-5 shrink-0" weight="bold" />
                  )}
                  <span className="truncate">
                    {paymentOption === "FULL"
                      ? `Simpan & Bayar Lunas (${formatRupiah(isSplitPayment ? reservationFeeCalculation.splitTotalWithFee : reservationFeeCalculation.singleTotal)})`
                      : paymentOption === "DP"
                        ? `Simpan & Catat DP (${formatRupiah(isSplitPayment ? reservationFeeCalculation.splitTotalWithFee : reservationFeeCalculation.singleTotal)})`
                        : `Simpan Reservasi (Bayar Nanti)`}
                  </span>
                </Button>
              </CardContent>
            </Card>
          </div>
        </form>

        {/* POP-UP MODAL KONFIRMASI RESERVASI & PEMBAYARAN */}
        <Dialog open={isConfirmOpen} onOpenChange={(open) => !isSubmitting && setIsConfirmOpen(open)}>
          <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto p-0 gap-0">
            <DialogHeader className="p-5 pb-3.5 border-b border-border bg-muted/20">
              <div className="flex items-center gap-2 text-orange-600 dark:text-orange-400">
                <Receipt className="size-6" weight="duotone" />
                <DialogTitle className="text-lg font-bold">
                  Konfirmasi & Periksa Ulang Reservasi
                </DialogTitle>
              </div>
              <DialogDescription className="text-xs text-muted-foreground">
                Mohon re-check kembali seluruh rincian pemesanan tamu sebelum disimpan ke sistem kasir.
              </DialogDescription>
            </DialogHeader>

            <div className="p-5 space-y-4 text-xs">
              {/* 1. DATA TAMU & JADWAL */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-border/80 bg-muted/20 p-3 space-y-1.5">
                  <span className="font-bold text-foreground flex items-center gap-1.5 text-[11px] text-muted-foreground uppercase tracking-wider">
                    <User className="size-3.5 text-orange-500" />
                    <span>Data Pelanggan</span>
                  </span>
                  <div className="pt-0.5 space-y-0.5">
                    <p className="font-bold text-foreground text-sm">
                      {customerMode === "NEW"
                        ? newCustomerName || "-"
                        : customers.find((c) => String(c.customer_id) === selectedCustomerId)?.customer_name || "-"}
                    </p>
                    <p className="font-mono text-muted-foreground text-xs">
                      {customerMode === "NEW"
                        ? newCustomerPhone || "-"
                        : customers.find((c) => String(c.customer_id) === selectedCustomerId)?.phone_number || "-"}
                    </p>
                    <Badge variant={customerMode === "NEW" ? "warning" : "outline"} className="text-[10px] mt-1">
                      {customerMode === "NEW" ? "Pelanggan Baru" : "Pelanggan Terdaftar"}
                    </Badge>
                  </div>
                </div>

                <div className="rounded-xl border border-border/80 bg-muted/20 p-3 space-y-1.5">
                  <span className="font-bold text-foreground flex items-center gap-1.5 text-[11px] text-muted-foreground uppercase tracking-wider">
                    <Clock className="size-3.5 text-orange-500" />
                    <span>Jadwal & Waktu Wisata</span>
                  </span>
                  <div className="pt-0.5 space-y-1">
                    <div className="flex items-center gap-1.5 text-foreground font-semibold">
                      <CalendarCheck className="size-3.5 text-primary" />
                      <span>{formatWibDateFull(selectedDate)}</span>
                    </div>
                    <div className="flex items-center gap-1.5 text-muted-foreground font-mono">
                      <Clock className="size-3.5" />
                      <span>
                        {isFlexibleSchedule
                          ? "Jadwal Fleksibel (Kapan Saja)"
                          : `${startTime} - ${calculatedTimes.endTimeStr} WIB (${durationMinutes} Menit)`}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. RINCIAN PAKET & LAYANAN */}
              <div className="rounded-xl border border-border/80 bg-card p-3.5 space-y-2.5">
                <span className="font-bold text-foreground flex items-center gap-1.5 text-[11px] text-muted-foreground uppercase tracking-wider">
                  <Waves className="size-3.5 text-orange-500" />
                  <span>Rincian Paket & Layanan Dipilih</span>
                </span>

                <div className="space-y-1.5 divide-y divide-border/50 text-xs">
                  {enableJetski &&
                    jetskiBreakdown.items.map((item, idx) => (
                      <div key={`j-${idx}`} className="pt-1.5 first:pt-0 flex justify-between items-center">
                        <div>
                          <span className="font-semibold text-foreground">{item.rate?.rate_name}</span>
                          <span className="text-muted-foreground font-mono ml-1.5">x{item.qty}</span>
                          {item.row.discount_percent || item.row.discount_amount ? (
                            <span className="text-[10px] text-rose-500 ml-1.5">
                              (Diskon: {item.row.discount_percent ? `${item.row.discount_percent}%` : ""}{" "}
                              {item.row.discount_amount ? formatRupiah(Number(item.row.discount_amount)) : ""})
                            </span>
                          ) : null}
                        </div>
                        <span className="font-mono font-bold text-foreground">{formatRupiah(item.net)}</span>
                      </div>
                    ))}

                  {enableParasailing &&
                    parasailingBreakdown.items.map((item, idx) => (
                      <div key={`p-${idx}`} className="pt-1.5 first:pt-0 flex justify-between items-center">
                        <div>
                          <span className="font-semibold text-foreground">{item.rate?.rate_name}</span>
                          <span className="text-muted-foreground font-mono ml-1.5">x{item.qty}</span>
                          {item.row.discount_percent || item.row.discount_amount ? (
                            <span className="text-[10px] text-rose-500 ml-1.5">
                              (Diskon: {item.row.discount_percent ? `${item.row.discount_percent}%` : ""}{" "}
                              {item.row.discount_amount ? formatRupiah(Number(item.row.discount_amount)) : ""})
                            </span>
                          ) : null}
                        </div>
                        <span className="font-mono font-bold text-foreground">{formatRupiah(item.net)}</span>
                      </div>
                    ))}

                  {enablePartner &&
                    partnerBreakdown.items.map((item, idx) => (
                      <div key={`pt-${idx}`} className="pt-1.5 first:pt-0 flex justify-between items-center">
                        <div>
                          <span className="font-semibold text-foreground">{item.rate?.rate_name} (Wahana Partner)</span>
                          <span className="text-muted-foreground font-mono ml-1.5">x{item.qty}</span>
                          {item.row.discount_percent || item.row.discount_amount ? (
                            <span className="text-[10px] text-rose-500 ml-1.5">
                              (Diskon: {item.row.discount_percent ? `${item.row.discount_percent}%` : ""}{" "}
                              {item.row.discount_amount ? formatRupiah(Number(item.row.discount_amount)) : ""})
                            </span>
                          ) : null}
                        </div>
                        <span className="font-mono font-bold text-foreground">{formatRupiah(item.net)}</span>
                      </div>
                    ))}

                  {enableDroneJetski &&
                    droneJetskiBreakdown.items.map((item, idx) => (
                      <div key={`dj-${idx}`} className="pt-1.5 first:pt-0 flex justify-between items-center">
                        <div>
                          <span className="font-semibold text-foreground">{item.rate?.rate_name} (Drone Jetski)</span>
                          <span className="text-muted-foreground font-mono ml-1.5">x{item.qty}</span>
                        </div>
                        <span className="font-mono font-bold text-foreground">{formatRupiah(item.net)}</span>
                      </div>
                    ))}

                  {enableDroneParasailing &&
                    droneParasailingBreakdown.items.map((item, idx) => (
                      <div key={`dp-${idx}`} className="pt-1.5 first:pt-0 flex justify-between items-center">
                        <div>
                          <span className="font-semibold text-foreground">{item.rate?.rate_name} (Drone Parasailing)</span>
                          <span className="text-muted-foreground font-mono ml-1.5">x{item.qty}</span>
                        </div>
                        <span className="font-mono font-bold text-foreground">{formatRupiah(item.net)}</span>
                      </div>
                    ))}

                  {parsedAdditionalFee > 0 ? (
                    <div className="pt-1.5 flex justify-between items-center text-muted-foreground">
                      <span>Biaya Tambahan ({additionalFeeNote || "Lainnya"})</span>
                      <span className="font-mono font-semibold">{formatRupiah(parsedAdditionalFee)}</span>
                    </div>
                  ) : null}

                  {totalItemDiscounts > 0 ? (
                    <div className="pt-1.5 flex justify-between items-center text-rose-600 dark:text-rose-400">
                      <span>Total Potongan Diskon</span>
                      <span className="font-mono font-semibold">-{formatRupiah(totalItemDiscounts)}</span>
                    </div>
                  ) : null}
                </div>

                <div className="border-t border-border pt-2 flex justify-between items-center text-sm font-bold">
                  <span>Total Tagihan (Grand Total):</span>
                  <span className="font-mono font-extrabold text-orange-600 dark:text-orange-400 text-base">
                    {formatRupiah(grandTotal)}
                  </span>
                </div>
              </div>

              {/* 3. INFORMASI PEMBAYARAN */}
              <div className="rounded-xl border border-border/80 bg-muted/20 p-3.5 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-foreground flex items-center gap-1.5 text-[11px] text-muted-foreground uppercase tracking-wider">
                    <CreditCard className="size-3.5 text-orange-500" />
                    <span>Status & Rencana Pembayaran</span>
                  </span>
                  <Badge
                    variant={
                      paymentOption === "FULL"
                        ? "success"
                        : paymentOption === "DP"
                        ? "info"
                        : "danger"
                    }
                  >
                    {paymentOption === "FULL"
                      ? "LUNAS 100%"
                      : paymentOption === "DP"
                      ? "DP (UANG MUKA)"
                      : "BAYAR NANTI (BELUM BAYAR)"}
                  </Badge>
                </div>

                {paymentOption !== "NONE" ? (
                  <div className="space-y-2 pt-1 border-t border-border/50 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Pokok Tagihan yang Dibayar:</span>
                      <span className="font-mono font-medium text-foreground">
                        {formatRupiah(targetPaymentAmount)}
                      </span>
                    </div>

                    {(isSplitPayment ? reservationFeeCalculation.splitFeeTotal : reservationFeeCalculation.singleFeeAmt) > 0 ? (
                      <div className="flex justify-between items-center text-orange-600 dark:text-orange-400 font-semibold">
                        <span>Biaya MDR / Admin ({isSplitPayment ? "Split" : `${reservationFeeCalculation.singleFeePct}%`}):</span>
                        <span className="font-mono font-bold">
                          +{formatRupiah(isSplitPayment ? reservationFeeCalculation.splitFeeTotal : reservationFeeCalculation.singleFeeAmt)}
                        </span>
                      </div>
                    ) : null}

                    <div className="flex justify-between items-center border-t border-border/40 pt-1 font-bold">
                      <span className="text-foreground">Total Ditagihkan ke Tamu:</span>
                      <span className="font-mono font-extrabold text-emerald-600 dark:text-emerald-400 text-sm">
                        {formatRupiah(isSplitPayment ? reservationFeeCalculation.splitTotalWithFee : reservationFeeCalculation.singleTotal)}
                      </span>
                    </div>

                    {paymentOption === "DP" ? (
                      <div className="flex justify-between items-center text-amber-600 dark:text-amber-400 font-semibold pt-1 border-t border-border/40">
                        <span>Sisa Pelunasan di Lokasi:</span>
                        <span className="font-mono font-bold">{formatRupiah(remainingBill)}</span>
                      </div>
                    ) : null}

                    {/* Metode Bayar */}
                    <div className="p-2.5 rounded-lg bg-background border border-border/70 space-y-1.5">
                      <div className="flex justify-between text-muted-foreground">
                        <span>Format Bayar:</span>
                        <span className="font-semibold text-foreground">
                          {isSplitPayment ? "Split Payment (Metode Terpisah)" : "Pembayaran Tunggal"}
                        </span>
                      </div>

                      {!isSplitPayment ? (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Metode Bayar:</span>
                          <span className="font-medium text-foreground">
                            {paymentMethods.find((m) => String(m.payment_method_id) === selectedPaymentMethodId)?.payment_method_name || "-"}
                            {paymentRefNumber ? ` (Ref: ${paymentRefNumber})` : ""}
                          </span>
                        </div>
                      ) : (
                        <div className="space-y-1 pt-1 border-t border-border/50">
                          {splitItems.map((sp, idx) => (
                            <div key={sp.id} className="flex justify-between text-[11px]">
                              <span className="text-muted-foreground">
                                Split #{idx + 1}: {paymentMethods.find((m) => String(m.payment_method_id) === sp.payment_method_id)?.payment_method_name || "-"}
                              </span>
                              <span className="font-mono font-bold text-foreground">
                                {formatRupiah(Number(sp.amount) || 0)}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-muted-foreground italic pt-1 border-t border-border/50">
                    Tagihan sebesar {formatRupiah(grandTotal)} akan dicatat sebagai belum bayar dan dilunasi kemudian hari.
                  </p>
                )}
              </div>

              {/* 4. CATATAN KHUSUS (JIKA ADA) */}
              {notes.trim() ? (
                <div className="rounded-lg border border-border/60 bg-muted/30 p-2.5 space-y-1">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase">Catatan Tamu:</span>
                  <p className="text-xs text-foreground italic">{notes}</p>
                </div>
              ) : null}
            </div>

            <DialogFooter className="p-4 border-t border-border bg-muted/20 gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsConfirmOpen(false)}
                disabled={isSubmitting}
                className="cursor-pointer"
              >
                Cek Kembali / Ubah
              </Button>
              <Button
                type="button"
                size="sm"
                onClick={handleExecuteCreateBooking}
                disabled={isSubmitting}
                className="bg-orange-500 hover:bg-orange-600 text-white font-bold gap-1.5 cursor-pointer"
              >
                {isSubmitting ? <Spinner className="size-4" /> : <CheckCircle className="size-4" weight="bold" />}
                <span>{isSubmitting ? "Menyimpan..." : "Ya, Simpan & Terbitkan Reservasi"}</span>
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </PermissionGate>
    </div>
  )
}
