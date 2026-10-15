"use client"

import { PageHeader } from "@/components/page-header"
import { ArrowLeft, Check, WarningCircle } from "@phosphor-icons/react"
import { type FormEvent, use, useEffect, useState } from "react"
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
import { Switch } from "@/components/ui/switch"
import { ApiError, getOutlets, type Outlet, updateOutlet } from "@/lib/api-client"
import { sectionCardClass, sectionHeroClass } from "@/lib/ui-style"

export default function EditOutletPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const outletId = Number(resolvedParams.id)
  const router = useRouter()

  const [outlet, setOutlet] = useState<Outlet | null>(null)
  const [outletName, setOutletName] = useState("")
  const [phoneNumber, setPhoneNumber] = useState("")
  const [address, setAddress] = useState("")
  const [isActive, setIsActive] = useState(true)
  const [isLoading, setIsLoading] = useState(true)

  const [showCancelDialog, setShowCancelDialog] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadData() {
      setIsLoading(true)
      try {
        const outlets = await getOutlets()
        const current = outlets.find((o) => o.outlet_id === outletId)
        if (!current) {
          toast.error(`Outlet #${outletId} tidak ditemukan.`)
          router.push("/outlets")
          return
        }

        setOutlet(current)
        setOutletName(current.outlet_name)
        setPhoneNumber(current.phone_number || "")
        setAddress(current.address || "")
        setIsActive(current.is_active !== false)
      } catch (err) {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat data outlet."
        setError(msg)
        toast.error(msg)
      } finally {
        setIsLoading(false)
      }
    }

    if (outletId) {
      loadData()
    }
  }, [outletId, router])

  const isDirty = Boolean(
    outlet && (
      outletName !== outlet.outlet_name ||
      phoneNumber !== (outlet.phone_number || "") ||
      address !== (outlet.address || "") ||
      isActive !== (outlet.is_active !== false)
    )
  )

  function handleCancel() {
    if (isDirty) {
      setShowCancelDialog(true)
    } else {
      router.push("/outlets")
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (!outletName.trim()) {
      const msg = "Nama outlet wajib diisi."
      setError(msg)
      toast.error(msg)
      return
    }

    setIsSubmitting(true)

    try {
      await updateOutlet(outletId, {
        outlet_name: outletName.trim(),
        phone_number: phoneNumber.trim() || undefined,
        address: address.trim() || undefined,
        is_active: isActive,
      })
      toast.success(`Outlet ${outlet?.outlet_code || ""} berhasil diperbarui!`)
      router.push("/outlets")
    } catch (requestError) {
      const msg = requestError instanceof ApiError ? requestError.message : "Gagal memperbarui outlet."
      setError(msg)
      toast.error(msg)
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-3">
        <Spinner className="size-8 text-primary" />
        <p className="text-sm text-muted-foreground">Memuat data outlet...</p>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <PageHeader className={sectionHeroClass}>
        <p className="text-xs font-semibold tracking-[0.16em] text-primary">
          MASTER DATA
        </p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">
          Edit Outlet:{" "}
          <span className="font-mono text-primary">{outlet?.outlet_code}</span>
        </h1>
        <p className="text-muted-foreground">
          Perbarui informasi pos dermaga, kontak, dan alamat operasional.
        </p>
      </PageHeader>

      <Button variant="outline" type="button" onClick={handleCancel}>
        <ArrowLeft className="size-4" /> Kembali ke Daftar Outlet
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
          <CardTitle>Informasi Outlet</CardTitle>
          <CardAction>
            <p className="text-xs text-muted-foreground">
              <span className="font-semibold text-destructive">*</span> Kolom wajib diisi
            </p>
          </CardAction>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <FieldGroup className="grid gap-4 md:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="outlet_code">Kode Outlet</FieldLabel>
                <Input
                  id="outlet_code"
                  name="outlet_code"
                  value={outlet?.outlet_code || ""}
                  disabled
                  className="bg-muted font-mono"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="outlet_name">
                  Nama Outlet / Pos Dermaga <span className="text-destructive">*</span>
                </FieldLabel>
                <Input
                  id="outlet_name"
                  name="outlet_name"
                  value={outletName}
                  onChange={(e) => setOutletName(e.target.value)}
                  placeholder="contoh: Dermaga Tuktuk Siadong"
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="phone_number">
                  Nomor Telepon / WhatsApp <span className="text-xs font-normal text-muted-foreground">(Opsional)</span>
                </FieldLabel>
                <Input
                  id="phone_number"
                  name="phone_number"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="contoh: 081234567890"
                />
              </Field>

              <Field className="md:col-span-2">
                <div className="flex items-center justify-between rounded-xl border border-border bg-card p-4">
                  <div className="space-y-0.5">
                    <FieldLabel htmlFor="is_active" className="font-semibold text-foreground cursor-pointer">
                      Status Operasional Outlet
                    </FieldLabel>
                    <p className="text-xs text-muted-foreground">
                      {isActive ? "Outlet aktif dan dapat digunakan untuk transaksi/operasional." : "Outlet nonaktif (tidak menerima transaksi baru)."}
                    </p>
                  </div>
                  <Switch
                    id="is_active"
                    checked={isActive}
                    onCheckedChange={setIsActive}
                  />
                </div>
              </Field>

              <Field className="md:col-span-2">
                <FieldLabel htmlFor="address">
                  Alamat Lengkap <span className="text-xs font-normal text-muted-foreground">(Opsional)</span>
                </FieldLabel>
                <Input
                  id="address"
                  name="address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="contoh: Jl. Lingkar Tuktuk, Samosir, Sumatera Utara"
                />
              </Field>
            </FieldGroup>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button variant="outline" type="button" onClick={handleCancel}>
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting || !isDirty}>
                {isSubmitting ? (
                  <>
                    <Spinner className="size-4" /> Menyimpan Perubahan...
                  </>
                ) : (
                  <>
                    <Check className="size-4" weight="bold" /> Simpan Perubahan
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
        onConfirm={() => router.push("/outlets")}
      />
    </div>
  )
}
