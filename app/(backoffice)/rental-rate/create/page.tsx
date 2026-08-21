"use client"

import { ArrowLeft, Check, WarningCircle } from "@phosphor-icons/react"
import { type FormEvent, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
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
import { ApiError, createRentalRate } from "@/lib/api-client"
import { sectionCardClass, sectionHeroClass } from "@/lib/ui-style"

export default function CreateRentalRatePage() {
  const router = useRouter()
  const [rateCode, setRateCode] = useState("")
  const [durationMinutes, setDurationMinutes] = useState<number>(30)
  const [price, setPrice] = useState<number>(750000)
  const [effectiveFrom, setEffectiveFrom] = useState<string>(() => new Date().toISOString().split("T")[0])
  const [effectiveTo, setEffectiveTo] = useState<string>("")
  const [status, setStatus] = useState<"ACTIVE" | "INACTIVE">("ACTIVE")

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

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
      await createRentalRate({
        rate_code: rateCode.trim() || undefined,
        duration_minutes: Number(durationMinutes),
        price: Number(price),
        effective_from: new Date(effectiveFrom).toISOString(),
        effective_to: effectiveTo ? new Date(effectiveTo).toISOString() : null,
        status,
      })

      toast.success("Tarif sewa baru berhasil ditambahkan!")
      router.push("/rental-rate")
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal menambahkan tarif sewa."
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
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Tambah Tarif Sewa</h1>
            <p className="text-muted-foreground">Buat paket tarif dan harga sewa jetski baru.</p>
          </div>
          <div>
            <Button
              variant="outline"
              size="sm"
              render={<Link href="/rental-rate" />}
              className="gap-1.5"
            >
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
          <CardTitle className="text-base font-semibold text-foreground">Formulir Tarif Sewa</CardTitle>
        </CardHeader>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-6">
            <FieldGroup className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="rate_code">Kode Tarif (Opsional)</FieldLabel>
                <Input
                  id="rate_code"
                  value={rateCode}
                  onChange={(e) => setRateCode(e.target.value)}
                  placeholder="Misal: RATE-30M (Otomatis jika kosong)"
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
              <Button
                type="button"
                variant="outline"
                render={<Link href="/rental-rate" />}
                disabled={isSubmitting}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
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
                    Simpan Tarif
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
