"use client"

import { ArrowLeft, Check, WarningCircle } from "@phosphor-icons/react"
import { type FormEvent, useEffect, useMemo, useState } from "react"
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
import {
  ApiError,
  createJetski,
  getOutlets,
  type JetskiStatus,
  type Outlet,
} from "@/lib/api-client"
import { sectionCardClass, sectionHeroClass } from "@/lib/ui-style"

const statusSelectOptions: { value: JetskiStatus; label: string }[] = [
  { value: "AVAILABLE", label: "Tersedia (AVAILABLE)" },
  { value: "RESERVED", label: "Dipesan (RESERVED)" },
  { value: "IN_USE", label: "Digunakan (IN_USE)" },
  { value: "MAINTENANCE", label: "Maintenance (MAINTENANCE)" },
  { value: "OUT_OF_SERVICE", label: "Out of Service (OUT_OF_SERVICE)" },
]

export default function CreateJetskiPage() {
  const router = useRouter()
  const [outlets, setOutlets] = useState<Outlet[]>([])
  const [isLoadingOutlets, setIsLoadingOutlets] = useState(true)

  // Form states
  const [jetskiName, setJetskiName] = useState("")
  const [registrationNumber, setRegistrationNumber] = useState("")
  const [outletId, setOutletId] = useState("")
  const [status, setStatus] = useState<JetskiStatus>("AVAILABLE")
  const [hourMeter, setHourMeter] = useState("0")

  // UI states
  const [showCancelDialog, setShowCancelDialog] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getOutlets()
      .then(setOutlets)
      .catch((requestError) => {
        const msg = requestError instanceof ApiError ? requestError.message : "Gagal memuat daftar outlet."
        toast.error(msg)
      })
      .finally(() => {
        setIsLoadingOutlets(false)
      })
  }, [])

  const outletSelectItems = useMemo(() => {
    return outlets.map((o) => ({
      value: String(o.outlet_id),
      label: `${o.outlet_name} (${o.outlet_code})${o.is_active === false ? " - Nonaktif" : ""}`,
    }))
  }, [outlets])

  const isDirty = Boolean(
    jetskiName ||
    registrationNumber ||
    outletId ||
    status !== "AVAILABLE" ||
    (hourMeter !== "0" && hourMeter !== "")
  )

  function handleCancel() {
    if (isDirty) {
      setShowCancelDialog(true)
    } else {
      router.push("/jetski")
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (!jetskiName.trim()) {
      const msg = "Nama unit jetski wajib diisi."
      setError(msg)
      toast.error(msg)
      return
    }

    if (!outletId) {
      const msg = "Silakan pilih outlet penempatan jetski."
      setError(msg)
      toast.error(msg)
      return
    }

    const parsedHourMeter = Number(hourMeter)
    if (isNaN(parsedHourMeter) || parsedHourMeter < 0) {
      const msg = "Jam mesin (hour meter) harus berupa angka positif."
      setError(msg)
      toast.error(msg)
      return
    }

    setIsSubmitting(true)

    try {
      await createJetski({
        jetski_name: jetskiName.trim(),
        registration_number: registrationNumber.trim() || undefined,
        outlet_id: Number(outletId),
        status,
        hour_meter: parsedHourMeter,
      })
      toast.success("Unit jetski baru berhasil ditambahkan!")
      router.push("/jetski")
    } catch (requestError) {
      const msg = requestError instanceof ApiError ? requestError.message : "Gagal menambahkan jetski."
      setError(msg)
      toast.error(msg)
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className={sectionHeroClass}>
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500">MASTER DATA</p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Tambah Jetski</h1>
        <p className="text-muted-foreground">Daftarkan unit armada jetski baru untuk operasional outlet.</p>
      </div>

      <Button variant="outline" type="button" onClick={handleCancel}>
        <ArrowLeft className="size-4" /> Kembali ke Daftar Jetski
      </Button>

      {error ? (
        <Alert variant="destructive">
          <WarningCircle className="size-5" weight="fill" />
          <AlertTitle>Gagal Menyimpan Data</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <Card className={sectionCardClass}>
        <CardHeader>
          <CardTitle>Informasi Jetski</CardTitle>
          <CardAction>
            <p className="text-xs text-muted-foreground">
              <span className="font-semibold text-rose-500">*</span> Kolom wajib diisi
            </p>
          </CardAction>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <FieldGroup className="grid gap-4 md:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="jetski_name">
                  Nama Unit Jetski <span className="text-rose-500">*</span>
                </FieldLabel>
                <Input
                  id="jetski_name"
                  name="jetski_name"
                  value={jetskiName}
                  onChange={(e) => setJetskiName(e.target.value)}
                  placeholder="contoh: Sea-Doo Spark Trixx 3UP"
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="registration_number">
                  Nomor Registrasi <span className="text-xs font-normal text-muted-foreground">(Opsional)</span>
                </FieldLabel>
                <Input
                  id="registration_number"
                  name="registration_number"
                  value={registrationNumber}
                  onChange={(e) => setRegistrationNumber(e.target.value)}
                  placeholder="contoh: B-4521-SD"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="outlet_id">
                  Outlet Penempatan <span className="text-rose-500">*</span>
                </FieldLabel>
                <Select
                  name="outlet_id"
                  items={outletSelectItems}
                  value={outletId}
                  onValueChange={(val) => {
                    if (val) setOutletId(val)
                  }}
                  disabled={isLoadingOutlets}
                >
                  <SelectTrigger id="outlet_id" className="w-full disabled:opacity-50">
                    <SelectValue placeholder={isLoadingOutlets ? "Memuat daftar outlet..." : "Pilih outlet"} />
                  </SelectTrigger>
                  <SelectContent>
                    {outlets.map((outlet) => (
                      <SelectItem key={outlet.outlet_id} value={String(outlet.outlet_id)}>
                        {outlet.outlet_name} ({outlet.outlet_code}){outlet.is_active === false ? " - Nonaktif" : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="status">
                  Status Awal <span className="text-xs font-normal text-muted-foreground">(Opsional)</span>
                </FieldLabel>
                <Select
                  name="status"
                  items={statusSelectOptions}
                  value={status}
                  onValueChange={(val) => {
                    if (val) setStatus(val as JetskiStatus)
                  }}
                >
                  <SelectTrigger id="status" className="w-full">
                    <SelectValue placeholder="Pilih status awal" />
                  </SelectTrigger>
                  <SelectContent>
                    {statusSelectOptions.map((opt) => (
                      <SelectItem key={opt.value} value={opt.value}>
                        {opt.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field className="md:col-span-2">
                <FieldLabel htmlFor="hour_meter">
                  Jam Mesin Awal (Hour Meter) <span className="text-rose-500">*</span>
                </FieldLabel>
                <Input
                  id="hour_meter"
                  name="hour_meter"
                  type="number"
                  step="0.1"
                  min="0"
                  value={hourMeter}
                  onChange={(e) => setHourMeter(e.target.value)}
                  placeholder="0.00"
                  required
                />
              </Field>
            </FieldGroup>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button variant="outline" type="button" onClick={handleCancel}>
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting} className="bg-orange-500 text-white hover:bg-orange-600">
                {isSubmitting ? (
                  <>
                    <Spinner className="size-4" /> Menyimpan...
                  </>
                ) : (
                  <>
                    <Check className="size-4" weight="bold" /> Tambah Jetski
                  </>
                )}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <CancelConfirmDialog
        open={showCancelDialog}
        onOpenChange={setShowCancelDialog}
        onConfirm={() => router.push("/jetski")}
      />
    </div>
  )
}
