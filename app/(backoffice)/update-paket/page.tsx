"use client"

import {
  ArrowClockwise,
  CalendarCheck,
  CheckCircle,
  Clock,
  CreditCard,
  CurrencyCircleDollar,
  LockKeyOpen,
  NotePencil,
  Receipt,
  User,
  WarningCircle,
} from "@phosphor-icons/react"
import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { ColumnDef, DataTable } from "@/components/ui/data-table"
import { Spinner } from "@/components/ui/spinner"
import { PermissionGate } from "@/components/permission-gate"
import {
  ApiError,
  approveBookingChangeRequest,
  getBookingChangeRequests,
  rejectBookingChangeRequest,
  type Booking,
  type BookingChangeRequest,
} from "@/lib/api-client"
import {
  sectionCardClass,
  sectionHeroClass,
} from "@/lib/ui-style"
import { cn, formatRupiah } from "@/lib/utils"

export type BookingPaymentItem = {
  request_id: number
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
  reason: string
  request_status: "PENDING" | "APPROVED" | "REJECTED" | "COMPLETED"
  isUnlocked: boolean
  rawRequest: BookingChangeRequest
}

import { useSessionUser } from "@/hooks/use-session-user"
import { hasPermission } from "@/lib/rbac"

export default function UpdatePaketPage() {
  const sessionUser = useSessionUser()
  const isAuthorized = hasPermission(sessionUser, "AUTH_VOID")

  const [requests, setRequests] = useState<BookingChangeRequest[]>([])
  const [isLoading, setIsLoading] = useState<boolean>(true)
  const [error, setError] = useState<string | null>(null)
  const [selectedRequestForApproval, setSelectedRequestForApproval] = useState<BookingChangeRequest | null>(null)
  const [isApproving, setIsApproving] = useState<boolean>(false)

  function loadData() {
    if (!isAuthorized) {
      setIsLoading(false)
      return
    }

    setIsLoading(true)
    setError(null)

    getBookingChangeRequests()
      .then((data) => {
        setRequests(data || [])
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat data pengajuan perubahan paket."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  useEffect(() => {
    if (isAuthorized) {
      loadData()
    } else {
      setIsLoading(false)
    }
  }, [isAuthorized])

  // Bentuk baris data untuk table
  const tableData: BookingPaymentItem[] = useMemo(() => {
    return requests.map((req) => {
      const b = req.booking
      const validPayments = b?.payments?.filter((p) => p.status !== "VOID" && p.status !== "REFUNDED") || []
      const paid = validPayments.reduce((sum, p) => sum + p.amount, 0) || b?.order?.paid_amount || 0
      const grandTotal = b?.grand_total || 0
      const balance = Math.max(0, grandTotal - paid)

      let status_payment: "LUNAS" | "DP" | "BELUM_BAYAR" = "BELUM_BAYAR"
      if (paid >= grandTotal && grandTotal > 0) {
        status_payment = "LUNAS"
      } else if (paid > 0 || b?.status === "PAYMENT") {
        status_payment = "DP"
      }

      const latestPayment = validPayments.length > 0 ? validPayments[validPayments.length - 1] : null
      const isUnlocked = req.status === "APPROVED" || (b?.notes?.includes("[EDIT_UNLOCKED]") ?? false)

      return {
        request_id: req.request_id,
        booking_id: req.booking_id,
        booking_number: b?.booking_number || `BKG-${req.booking_id}`,
        booking_date: b?.booking_date,
        start_time: b?.start_time || "",
        end_time: b?.end_time || "",
        duration_minutes: b?.duration_minutes || 30,
        customer_name: b?.customer?.customer_name || "Pelanggan",
        phone_number: b?.customer?.phone_number,
        grand_total: grandTotal,
        paid_amount: paid,
        balance_amount: balance,
        status_payment,
        payment_number: latestPayment?.payment_number || null,
        reason: req.reason,
        request_status: req.status,
        isUnlocked,
        rawRequest: req,
      }
    })
  }, [requests])

  async function handleConfirmApprove() {
    if (!selectedRequestForApproval) return

    setIsApproving(true)
    try {
      await approveBookingChangeRequest(
        selectedRequestForApproval.request_id,
        `Disetujui SPV pada ${new Date().toLocaleTimeString("id-ID")}`
      )

      const bkgNum = selectedRequestForApproval.booking?.booking_number || String(selectedRequestForApproval.booking_id)
      toast.success(
        `Izin ubah paket untuk booking ${bkgNum.slice(-7)} berhasil disetujui & kunci edit telah dibuka untuk kasir!`
      )
      setSelectedRequestForApproval(null)
      loadData()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal menyetujui perubahan paket."
      toast.error(msg)
    } finally {
      setIsApproving(false)
    }
  }

  const columns: ColumnDef<BookingPaymentItem>[] = [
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
      header: "Nominal Bayar / Sisa",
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
      cell: (item) => (
        <PermissionGate permission="AUTH_VOID">
          {item.isUnlocked ? (
            <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 text-[11px] font-semibold gap-1 py-1">
              <CheckCircle className="size-3.5" /> Disetujui (Kasir Siap Edit)
            </Badge>
          ) : (
            <Button
              size="sm"
              onClick={() => setSelectedRequestForApproval(item.rawRequest)}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-1.5 shadow-sm text-xs h-8"
            >
              <CheckCircle className="size-3.5" /> Approve
            </Button>
          )}
        </PermissionGate>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className={sectionHeroClass}>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-emerald-600 uppercase">
              SUPERVISOR & FINANCE CONTROL
            </p>
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">
              Update Paket
            </h1>
            <p className="text-muted-foreground">
              Otorisasi dan pembukaan izin ubah paket (*Unlock Edit*) untuk transaksi lunas/DP yang diajukan oleh kasir.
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
          <AlertTitle>Gagal Memuat Data</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* Full 1 Halaman Data Table */}
      <DataTable
        title="Daftar Pengajuan Otorisasi Ubah Paket"
        icon={<Receipt className="size-5 text-emerald-500" />}
        columns={columns}
        data={tableData}
        isLoading={isLoading}
        showDateFilter
        dateKey="booking_date"
        searchPlaceholder="Cari nomor payment, kode booking, atau nama tamu..."
        searchableKey={(item) =>
          `${item.booking_number} ${item.payment_number || ""} ${item.customer_name} ${item.phone_number || ""}`
        }
        className="border-emerald-500/40"
      />

      {/* Modal Pop Up Konfirmasi Approve: "setujui perubahan paket?" */}
      <Dialog
        open={Boolean(selectedRequestForApproval)}
        onOpenChange={(open) => {
          if (!open) setSelectedRequestForApproval(null)
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-2 text-emerald-600">
              <CheckCircle className="size-6" weight="fill" />
              <DialogTitle className="text-lg font-bold">
                Setujui Perubahan Paket?
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs pt-1">
              Menyetujui pengajuan ini akan membuka izin bagi kasir untuk mengubah rincian paket, durasi sewa, maupun jadwal tamu di menu Kasir / Pembayaran.
            </DialogDescription>
          </DialogHeader>

          {selectedRequestForApproval ? (
            <div className="my-3 p-3.5 rounded-xl border border-border/80 bg-muted/30 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Kode Booking:</span>
                <span className="font-mono font-bold text-orange-600 dark:text-orange-400">
                  {selectedRequestForApproval.booking?.booking_number
                    ? selectedRequestForApproval.booking.booking_number.slice(-7)
                    : selectedRequestForApproval.booking_id}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Nama Tamu:</span>
                <span className="font-semibold text-foreground">
                  {selectedRequestForApproval.booking?.customer?.customer_name || "Tamu Walk-in"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Tagihan:</span>
                <span className="font-mono font-bold text-foreground">
                  {formatRupiah(selectedRequestForApproval.booking?.grand_total || 0)}
                </span>
              </div>
              <div className="flex justify-between border-t border-border/60 pt-2 text-[11px]">
                <span className="text-muted-foreground">Alasan Pengajuan:</span>
                <span className="font-medium text-foreground">{selectedRequestForApproval.reason}</span>
              </div>
            </div>
          ) : null}

          <DialogFooter className="gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSelectedRequestForApproval(null)}
              disabled={isApproving}
            >
              Batal
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleConfirmApprove}
              disabled={isApproving}
              className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-1.5"
            >
              {isApproving ? <Spinner className="size-4" /> : <LockKeyOpen className="size-4" />}
              Ya, Setujui & Buka Kunci Kasir
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
