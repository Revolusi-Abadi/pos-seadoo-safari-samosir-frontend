"use client"

import { ArrowLeft, Check, WarningCircle } from "@phosphor-icons/react"
import { type FormEvent, use, useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { CancelConfirmDialog } from "@/components/ui/cancel-confirm-dialog"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { ApiError, getRentalRates, type RentalRate, updateRentalRate } from "@/lib/api-client"
import { sectionCardClass, sectionHeroClass } from "@/lib/ui-style"

export default function EditRentalRatePage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const rateId = Number(resolvedParams.id)
  const router = useRouter()

  const [isLoadingData, setIsLoadingData] = useState(true)
  const [initialData, setInitialData] = useState<RentalRate | null>(null)
  const [showCancelDialog, setShowCancelDialog] = useState(false)

  const [rateCode, setRateCode] = useState("")
  const [durationMinutes, setDurationMinutes] = useState<number>(30)
  const [price, setPrice] = useState<number>(750000)
  const [effectiveFrom, setEffectiveFrom] = useState<string>("")
  const [effectiveTo, setEffectiveTo] = useState<string>("")
  const [status, setStatus] = useState<"ACTIVE" | "INACTIVE">("ACTIVE")

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    setIsLoadingData(true)
    getRentalRates()
      .then((rates) => {
        const found = rates.find((r) => r.rental_rate_id === rateId)
        if (!found) {
          toast.error("Data tarif sewa tidak ditemukan.")
          router.replace("/rental-rate")
          return
        }

        setInitialData(found)
        setRateCode(found.rate_code || "")
        setDurationMinutes(found.duration_minutes)
        setPrice(found.price)
        setEffectiveFrom(
          found.effective_from ? new Date(found.effective_from).toISOString().split("T")[0] : ""
        )
        setEffectiveTo(
          found.effective_to ? new Date(found.effective_to).toISOString().split("T")[0] : ""
        )
        setStatus(found.status || "ACTIVE")
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat data tarif sewa."
        setErrorMessage(msg)
        toast.error(msg)
      })
      .finally(() => {
        setIsLoadingData(false)
      })
  }, [rateId, router])

  const isFormDirty = useMemo(() => {
    if (!initialData) return false
    const initEffectiveFrom = initialData.effective_from
      ? new Date(initialData.effective_from).toISOString().split("T")[0]
      : ""
    const initEffectiveTo = initialData.effective_to
      ? new Date(initialData.effective_to).toISOString().split("T")[0]
      : ""

    return (
      durationMinutes !== initialData.duration_minutes ||
      price !== initialData.price ||
      effectiveFrom !== initEffectiveFrom ||
      effectiveTo !== initEffectiveTo ||
      status !== initialData.status
    )
  }, [initialData, durationMinutes, price, effectiveFrom, effectiveTo, status])

  function handleCancel() {
    if (isFormDirty) {
      setShowCancelDialog(true)
    } else {
      router.push("/rental-rate")
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!durationMinutes || durationMinutes <= 0) {
      toast.error("Durasi sewa harus lebih dari 0 menit.")
      return
    }
    if (price <= 0) {
      toast.error("Harga sewa harus lebih dari Rp 0.")
      return
    }
    if (!effectiveFrom) {
      toast.error("Tanggal berlaku mulai wajib diisi.")
      return
    }

    setIsSubmitting(true)
    setErrorMessage(null)

    try {
      await updateRentalRate(rateId, {
        duration_minutes: Number(durationMinutes),
        price: Number(price),
        effective_from: new Date(effectiveFrom).toISOString(),
        effective_to: effectiveTo ? new Date(effectiveTo).toISOString() : null,
        status,
      })

      toast.success("Data tarif sewa berhasil diperbarui!")
      router.push("/rental-rate")
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal memperbarui tarif sewa."
      setErrorMessage(msg)
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className={sectionHeroClass}>
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">MASTER DATA</p>
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">
              Edit Tarif Sewa {initialData ? `(${initialData.rate_code})` : ""}
            </h1>
            <p className="text-muted-foreground">Perbarui durasi, harga tarif sewa, atau masa berlaku.</p>
          </div>
          <div>
            <Button variant="outline" size="sm" onClick={handleCancel} className="gap-1.5">
              <ArrowLeft className="size-4" />
              Kembali ke Daftar
            </Button>
          </div>
        </div>
      </div>

      {errorMessage ? (
        <Alert variant="destructive">
          <WarningCircle className="size-5" weight="fill" />
          <AlertTitle>Terjadi Kesalahan</AlertTitle>
          <AlertDescription>{errorMessage}</AlertDescription>
        </Alert>
      ) : null}

      <Card className={sectionCardClass}>
        <CardHeader className="border-b border-border/80 pb-4">
          <CardTitle className="text-base font-semibold text-foreground">Formulir Perubahan Tarif</CardTitle>
          <CardAction>
            {isFormDirty ? (
              <span className="text-xs font-medium text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2 py-1 rounded border border-amber-500/20">
                Ada perubahan belum disimpan
              </span>
            ) : null}
          </CardAction>
        </CardHeader>
        <CardContent className="pt-6">
          {isLoadingData ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-muted-foreground">
              <Spinner className="size-6 text-orange-500" />
              <p className="text-sm">Memuat data tarif sewa...</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <FieldGroup className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                <Field>
                  <FieldLabel htmlFor="rate_code">Kode Tarif</FieldLabel>
                  <Input
                    id="rate_code"
                    value={rateCode}
                    disabled
                    className="bg-muted font-mono text-muted-foreground cursor-not-allowed"
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="status">Status Tarif *</FieldLabel>
                  <Select value={status} onValueChange={(val) => setStatus(val as "ACTIVE" | "INACTIVE")}>
                    <SelectTrigger id="status" className="w-full">
                      <SelectValue placeholder="Pilih Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACTIVE">Aktif (ACTIVE)</SelectItem>
                      <SelectItem value="INACTIVE">Nonaktif (INACTIVE)</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>

                <Field>
                  <FieldLabel htmlFor="duration_minutes">Durasi Sewa (Menit) *</FieldLabel>
                  <Input
                    id="duration_minutes"
                    type="number"
                    min={1}
                    step={1}
                    required
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value))}
                    placeholder="Misal: 15, 30, 60, 120"
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="price">Harga Tarif Sewa (Rp) *</FieldLabel>
                  <Input
                    id="price"
                    type="number"
                    min={0}
                    step={5000}
                    required
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    placeholder="Misal: 750000"
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="effective_from">Berlaku Mulai Tanggal *</FieldLabel>
                  <Input
                    id="effective_from"
                    type="date"
                    required
                    value={effectiveFrom}
                    onChange={(e) => setEffectiveFrom(e.target.value)}
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="effective_to">Berlaku Sampai Tanggal (Opsional)</FieldLabel>
                  <Input
                    id="effective_to"
                    type="date"
                    value={effectiveTo}
                    onChange={(e) => setEffectiveTo(e.target.value)}
                  />
                </Field>
              </FieldGroup>

              <div className="flex justify-end gap-3 pt-4 border-t border-border">
                <Button type="button" variant="outline" onClick={handleCancel} disabled={isSubmitting}>
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={isSubmitting || !isFormDirty}
                  className="bg-orange-500 text-white hover:bg-orange-600 gap-1.5 shadow-sm"
                >
                  {isSubmitting ? (
                    <>
                      <Spinner className="size-4" />
                      Menyimpan...
                    </>
                  ) : (
                    <>
                      <Check className="size-4" />
                      Simpan Perubahan
                    </>
                  )}
                </Button>
              </div>
            </form>
          )}
        </CardContent>
      </Card>

      <CancelConfirmDialog
        open={showCancelDialog}
        onOpenChange={setShowCancelDialog}
        onConfirm={() => router.push("/rental-rate")}
      />
    </div>
  )
}
