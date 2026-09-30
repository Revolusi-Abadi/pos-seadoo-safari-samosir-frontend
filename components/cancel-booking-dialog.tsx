"use client"

import { Trash, WarningCircle } from "@phosphor-icons/react"
import { useState } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { ApiError, deleteBooking, type Booking } from "@/lib/api-client"
import { formatRupiah } from "@/lib/utils"

type CancelBookingDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  booking: Booking | null
  onSuccess?: (booking: Booking) => void
}

const QUICK_REASONS = [
  "Cuaca Buruk / Gelombang Danau Tinggi",
  "Pelanggan Batal Sepihak",
  "Jadwal Ulang (Reschedule)",
  "Kendala Teknis Armada / Kerusakan Unit",
  "Kesalahan Input Jadwal Kasir",
] as const

export function CancelBookingDialog({
  open,
  onOpenChange,
  booking,
  onSuccess,
}: CancelBookingDialogProps) {
  const [reason, setReason] = useState("")
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!booking) return null

  function resetState() {
    setReason("")
    setError(null)
    setIsDeleting(false)
  }

  function handleClose() {
    resetState()
    onOpenChange(false)
  }

  async function handleConfirm() {
    if (!booking) return
    const trimmedReason = reason.trim()

    if (!trimmedReason || trimmedReason.length < 5) {
      setError("Alasan pembatalan (remark) wajib diisi minimal 5 karakter.")
      return
    }

    setIsDeleting(true)
    setError(null)

    try {
      await deleteBooking(booking.booking_id, trimmedReason)
      toast.success(
        `Booking ${booking.booking_number} berhasil dibatalkan dan seluruh transaksi terkait telah di-VOID.`
      )
      handleClose()
      onSuccess?.(booking)
    } catch (err: any) {
      const msg = err instanceof ApiError ? err.message : err.message || "Gagal membatalkan booking."
      setError(msg)
      toast.error(msg)
    } finally {
      setIsDeleting(false)
    }
  }

  const isCompleted = booking.status === "COMPLETED" || booking.status === "UNSETTLED"
  const hasPaid = (booking.grand_total ?? 0) > 0

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <div className="flex items-center gap-2 text-rose-600 dark:text-rose-400">
            <WarningCircle className="size-6" weight="bold" />
            <DialogTitle className="text-base font-bold">
              Batalkan Booking & Hapus Transaksi
            </DialogTitle>
          </div>
          <DialogDescription className="text-xs">
            Tindakan ini akan membatalkan booking (status menjadi CANCELLED), me-VOID pembayaran terkait, dan mencatat alasan pembatalan ke catatan booking.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3.5 my-2 text-xs">
          <div className="p-3 rounded-lg border border-border bg-muted/40 space-y-1.5">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Nomor Booking:</span>
              <span className="font-mono font-bold text-primary">{booking.booking_number}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Nama Tamu:</span>
              <span className="font-semibold text-foreground">
                {booking.customer?.customer_name || "Tamu"}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Status Saat Ini:</span>
              <span className="font-medium text-foreground">{booking.status}</span>
            </div>
            {hasPaid && (
              <div className="flex justify-between items-center pt-1 border-t border-border/60">
                <span className="text-muted-foreground">Total Tagihan:</span>
                <span className="font-bold text-destructive">
                  {formatRupiah(booking.grand_total)}
                </span>
              </div>
            )}
          </div>

          {isCompleted && (
            <div className="p-2.5 rounded-lg border border-rose-500/40 bg-rose-500/10 text-rose-800 dark:text-rose-300 font-semibold text-xs space-y-1">
              <p>⚠️ Peringatan Otorisasi Admin / Finance (Status COMPLETED):</p>
              <p className="font-normal text-[11px]">
                Reservasi ini telah selesai checkout. Melakukan pembatalan akan mengubah status reservasi menjadi CANCELLED dan me-VOID seluruh kwitansi pembayaran kasir terkait.
              </p>
            </div>
          )}

          {error && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
              {error}
            </div>
          )}

          {/* Form Input Alasan / Remark */}
          <FieldGroup className="space-y-2 pt-1">
            <Field>
              <div className="flex items-center justify-between">
                <FieldLabel htmlFor="cancel_reason" className="text-xs font-semibold text-foreground">
                  Alasan Pembatalan / Remark <span className="text-destructive">*</span>
                </FieldLabel>
                <span className="text-[11px] text-muted-foreground">
                  {reason.trim().length} karakter
                </span>
              </div>

              {/* Template Alasan Cepat */}
              <div className="flex flex-wrap gap-1.5 my-1.5">
                {QUICK_REASONS.map((qr) => (
                  <button
                    key={qr}
                    type="button"
                    onClick={() => {
                      setReason(qr)
                      setError(null)
                    }}
                    className={`px-2 py-0.5 rounded text-[11px] font-medium border transition-colors cursor-pointer ${
                      reason === qr
                        ? "bg-rose-500 text-white border-rose-500"
                        : "bg-background text-muted-foreground border-border hover:border-foreground/40 hover:text-foreground"
                    }`}
                  >
                    {qr}
                  </button>
                ))}
              </div>

              <Textarea
                id="cancel_reason"
                name="cancel_reason"
                rows={3}
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value)
                  if (error) setError(null)
                }}
                placeholder="Tuliskan keterangan / alasan mengapa reservasi ini dibatalkan atau dihapus..."
                className="text-xs resize-none"
                required
              />
              <p className="text-[11px] text-muted-foreground mt-1">
                Catatan ini akan tersimpan permanen pada data booking dan laporan audit sistem.
              </p>
            </Field>
          </FieldGroup>
        </div>

        <DialogFooter className="pt-2 gap-2 sm:gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleClose}
            disabled={isDeleting}
          >
            Batal
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            onClick={handleConfirm}
            disabled={isDeleting || reason.trim().length < 5}
            className="bg-rose-600 hover:bg-rose-700 text-white font-semibold gap-1.5 cursor-pointer disabled:opacity-40"
          >
            {isDeleting ? <Spinner className="size-4" /> : <Trash className="size-4" />}
            <span>Ya, Batalkan & Void</span>
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
