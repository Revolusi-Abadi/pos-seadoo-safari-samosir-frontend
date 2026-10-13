"use client"

import { useState, useEffect, useRef, type FormEvent, type ChangeEvent } from "react"
import {
  ArrowSquareOut,
  CheckCircle,
  CloudArrowUp,
  FileText,
  Image as ImageIcon,
  Link as LinkIcon,
  UploadSimple,
  WarningCircle,
  X,
} from "@phosphor-icons/react"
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
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Spinner } from "@/components/ui/spinner"
import {
  type PilotDutyItem,
  uploadPilotDeliveryProof,
  deletePilotDeliveryProof,
  ApiError,
} from "@/lib/api-client"

type PilotDeliveryModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  dutyItem: PilotDutyItem | null
  onSuccess: () => void
}

export function PilotDeliveryModal({
  open,
  onOpenChange,
  dutyItem,
  onSuccess,
}: PilotDeliveryModalProps) {
  const [file, setFile] = useState<File | null>(null)
  const [filePreview, setFilePreview] = useState<string | null>(null)
  const [cloudLink, setCloudLink] = useState("")
  const [notes, setNotes] = useState("")
  const [deliveredAt, setDeliveredAt] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)

  // Inisialisasi form state saat dialog dibuka / dutyItem berganti
  useEffect(() => {
    if (dutyItem && open) {
      setFile(null)
      setFilePreview(null)
      setError(null)
      if (dutyItem.delivery) {
        setCloudLink(dutyItem.delivery.cloud_link ?? "")
        setNotes(dutyItem.delivery.notes ?? "")
        if (dutyItem.delivery.delivered_at) {
          const d = new Date(dutyItem.delivery.delivered_at)
          const localIso = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
            .toISOString()
            .slice(0, 16)
          setDeliveredAt(localIso)
        } else {
          setDeliveredAt(new Date().toISOString().slice(0, 16))
        }
      } else {
        setCloudLink("")
        setNotes("")
        const now = new Date()
        const localIso = new Date(now.getTime() - now.getTimezoneOffset() * 60000)
          .toISOString()
          .slice(0, 16)
        setDeliveredAt(localIso)
      }
    }
  }, [dutyItem, open])

  function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const selected = e.target.files?.[0]
    if (!selected) return

    // Validasi tipe file
    const validTypes = ["image/jpeg", "image/png", "image/webp", "application/pdf"]
    if (!validTypes.includes(selected.type)) {
      setError("Format file tidak didukung. Harap pilih gambar (JPG, PNG, WEBP) atau PDF.")
      return
    }

    // Validasi ukuran max 10MB
    if (selected.size > 10 * 1024 * 1024) {
      setError("Ukuran file maksimal 10 MB.")
      return
    }

    setError(null)
    setFile(selected)

    if (selected.type.startsWith("image/")) {
      const url = URL.createObjectURL(selected)
      setFilePreview(url)
    } else {
      setFilePreview(null)
    }
  }

  function handleRemoveSelectedFile() {
    setFile(null)
    if (filePreview) {
      URL.revokeObjectURL(filePreview)
      setFilePreview(null)
    }
    if (fileInputRef.current) {
      fileInputRef.current.value = ""
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!dutyItem) return

    setError(null)

    // Jika belum ada file yang sudah terupload sebelumnya, file baru wajib diunggah
    if (!dutyItem.delivery && !file) {
      setError("Harap pilih file bukti pengiriman (screenshot chat WhatsApp / transfer).")
      return
    }

    setIsSubmitting(true)
    try {
      const formData = new FormData()
      if (dutyItem.booking_id) {
        formData.append("booking_id", String(dutyItem.booking_id))
      }
      if (dutyItem.operation_id) {
        formData.append("operation_id", String(dutyItem.operation_id))
      }
      formData.append("service_type", dutyItem.service_type)
      if (cloudLink.trim()) {
        formData.append("cloud_link", cloudLink.trim())
      }
      if (notes.trim()) {
        formData.append("notes", notes.trim())
      }
      if (deliveredAt) {
        formData.append("delivered_at", new Date(deliveredAt).toISOString())
      }
      if (file) {
        formData.append("file", file)
      }

      await uploadPilotDeliveryProof(formData)
      toast.success(
        dutyItem.delivery
          ? "Bukti pengiriman editan berhasil diperbarui!"
          : "Bukti pengiriman editan berhasil diunggah!"
      )
      onSuccess()
      onOpenChange(false)
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal mengunggah bukti pengiriman."
      setError(msg)
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleDeleteExisting() {
    if (!dutyItem?.delivery?.delivery_id) return
    if (!confirm("Apakah Anda yakin ingin menghapus bukti pengiriman ini?")) return

    setIsDeleting(true)
    try {
      await deletePilotDeliveryProof(dutyItem.delivery.delivery_id)
      toast.success("Bukti pengiriman berhasil dihapus.")
      onSuccess()
      onOpenChange(false)
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal menghapus bukti pengiriman."
      toast.error(msg)
    } finally {
      setIsDeleting(false)
    }
  }

  const existingProof = dutyItem?.delivery

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base font-bold text-foreground">
            <CloudArrowUp className="size-5 text-orange-600" />
            {existingProof ? "Bukti Pengiriman File Editan" : "Upload Bukti Kirim File Editan"}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Unggah tangkapan layar (screenshot) bukti pengiriman foto/video editan ke customer via WhatsApp atau cloud storage.
          </DialogDescription>
        </DialogHeader>

        {dutyItem && (
          <form onSubmit={handleSubmit} className="space-y-4 pt-1">
            {/* Info Customer & Sesi */}
            <div className="rounded-xl border border-muted bg-muted/40 p-3 text-xs space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Customer:</span>
                <span className="font-semibold text-foreground">{dutyItem.customer_name}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">No. Booking / Sesi:</span>
                <span className="font-mono font-medium text-foreground">
                  {dutyItem.booking_number !== "-" ? dutyItem.booking_number : dutyItem.operation_number}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Paket Drone:</span>
                <span className="font-medium text-orange-600 dark:text-orange-400">
                  {dutyItem.package_name} ({dutyItem.quantity} Sesi/Paket)
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Waktu Sesi:</span>
                <span>{new Date(dutyItem.session_date).toLocaleString("id-ID")}</span>
              </div>
            </div>

            {/* Jika sudah ada bukti sebelumnya */}
            {existingProof && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                    <CheckCircle className="size-4" weight="fill" />
                    Berkas Telah Diunggah
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="h-6 text-[11px] text-destructive hover:bg-destructive/10"
                    disabled={isDeleting}
                    onClick={handleDeleteExisting}
                  >
                    {isDeleting ? <Spinner className="size-3" /> : "Hapus Berkas"}
                  </Button>
                </div>

                <div className="flex items-center gap-2">
                  <a
                    href={existingProof.proof_file_path}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-orange-600 hover:underline font-medium"
                  >
                    <ArrowSquareOut className="size-3.5" />
                    Lihat Berkas Bukti ({existingProof.original_file_name || "Buka File"})
                  </a>
                </div>

                {existingProof.cloud_link && (
                  <div className="text-xs text-muted-foreground flex items-center gap-1 truncate">
                    <LinkIcon className="size-3 shrink-0" />
                    <a
                      href={existingProof.cloud_link}
                      target="_blank"
                      rel="noreferrer"
                      className="hover:underline text-blue-600 dark:text-blue-400 truncate"
                    >
                      {existingProof.cloud_link}
                    </a>
                  </div>
                )}
              </div>
            )}

            {/* Error Banner */}
            {error && (
              <div className="flex items-center gap-2 rounded-lg bg-rose-500/10 p-2.5 text-xs text-rose-600 dark:text-rose-400">
                <WarningCircle className="size-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Dropzone File Upload */}
            <Field className="space-y-1.5">
              <FieldLabel className="text-xs font-semibold">
                {existingProof ? "Ganti File Bukti Kirim (Opsional)" : "Pilih File Bukti Kirim *"}
              </FieldLabel>
              <div
                onClick={() => fileInputRef.current?.click()}
                className="group relative flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-border p-4 text-center hover:border-orange-500/60 hover:bg-orange-500/5 cursor-pointer transition-colors"
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />

                {filePreview ? (
                  <div className="relative group/prev">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={filePreview}
                      alt="Preview Bukti"
                      className="max-h-40 rounded-lg object-contain shadow-xs"
                    />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleRemoveSelectedFile()
                      }}
                      className="absolute -top-2 -right-2 rounded-full bg-rose-600 p-1 text-white shadow-sm hover:bg-rose-700"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                ) : file ? (
                  <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                    <FileText className="size-5 text-orange-600" />
                    <span className="truncate max-w-[200px]">{file.name}</span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleRemoveSelectedFile()
                      }}
                      className="text-muted-foreground hover:text-destructive"
                    >
                      <X className="size-3.5" />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex size-10 items-center justify-center rounded-full bg-orange-100 text-orange-600 dark:bg-orange-500/20 dark:text-orange-400 mb-2 group-hover:scale-105 transition-transform">
                      <UploadSimple className="size-5" />
                    </div>
                    <span className="text-xs font-semibold text-foreground">
                      Klik untuk memilih file
                    </span>
                    <span className="text-[11px] text-muted-foreground mt-0.5">
                      Screenshot WA / bukti transfer (JPG, PNG, WEBP, atau PDF, maks. 10MB)
                    </span>
                  </>
                )}
              </div>
            </Field>

            {/* Input Google Drive / Cloud Link */}
            <Field className="space-y-1.5">
              <FieldLabel className="text-xs font-semibold flex items-center gap-1.5">
                <LinkIcon className="size-3.5 text-muted-foreground" />
                Link Google Drive / Cloud Storage (Opsional)
              </FieldLabel>
              <Input
                type="url"
                value={cloudLink}
                onChange={(e) => setCloudLink(e.target.value)}
                placeholder="https://drive.google.com/drive/folders/..."
                className="text-xs"
              />
              <span className="text-[10px] text-muted-foreground">
                Sertakan tautan folder cloud jika file hasil editan berukuran besar.
              </span>
            </Field>

            {/* Waktu Pengiriman */}
            <Field className="space-y-1.5">
              <FieldLabel className="text-xs font-semibold">Waktu Pengiriman</FieldLabel>
              <Input
                type="datetime-local"
                value={deliveredAt}
                onChange={(e) => setDeliveredAt(e.target.value)}
                className="text-xs"
              />
            </Field>

            {/* Catatan Pilot */}
            <Field className="space-y-1.5">
              <FieldLabel className="text-xs font-semibold">Catatan Tambahan (Opsional)</FieldLabel>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Contoh: Sudah dikirim 6 video reels dan 12 foto resolusi tinggi ke no WhatsApp customer."
                rows={2}
                className="text-xs resize-none"
              />
            </Field>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
              >
                Batal
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={isSubmitting}
                className="bg-orange-600 hover:bg-orange-700 text-white font-medium gap-1.5"
              >
                {isSubmitting && <Spinner className="size-3.5" />}
                {existingProof ? "Perbarui Bukti Kirim" : "Simpan Bukti Pengiriman"}
              </Button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}

