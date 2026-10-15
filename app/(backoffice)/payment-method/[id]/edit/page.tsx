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
import {
  ApiError,
  getPaymentMethods,
  type PaymentMethod,
  updatePaymentMethod,
} from "@/lib/api-client"
import { sectionCardClass, sectionHeroClass } from "@/lib/ui-style"

export default function EditPaymentMethodPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const methodId = Number(resolvedParams.id)
  const router = useRouter()

  const [method, setMethod] = useState<PaymentMethod | null>(null)
  const [methodCode, setMethodCode] = useState("")
  const [methodName, setMethodName] = useState("")
  const [isActive, setIsActive] = useState(true)
  const [isLoading, setIsLoading] = useState(true)

  const [showCancelDialog, setShowCancelDialog] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadData() {
      setIsLoading(true)
      try {
        const methods = await getPaymentMethods()
        const current = methods.find((m) => m.payment_method_id === methodId)
        if (!current) {
          toast.error(`Metode pembayaran #${methodId} tidak ditemukan.`)
          router.push("/payment-method")
          return
        }

        setMethod(current)
        setMethodCode(current.payment_method_code)
        setMethodName(current.payment_method_name)
        setIsActive(current.is_active !== false)
      } catch (err) {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat data metode pembayaran."
        setError(msg)
        toast.error(msg)
      } finally {
        setIsLoading(false)
      }
    }

    if (methodId) {
      loadData()
    }
  }, [methodId, router])

  const isDirty = Boolean(
    method && (
      methodCode !== method.payment_method_code ||
      methodName !== method.payment_method_name ||
      isActive !== (method.is_active !== false)
    )
  )

  function handleCancel() {
    if (isDirty) {
      setShowCancelDialog(true)
    } else {
      router.push("/payment-method")
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (!methodCode.trim()) {
      const msg = "Kode metode pembayaran wajib diisi."
      setError(msg)
      toast.error(msg)
      return
    }

    if (!methodName.trim()) {
      const msg = "Nama metode pembayaran wajib diisi."
      setError(msg)
      toast.error(msg)
      return
    }

    setIsSubmitting(true)

    try {
      await updatePaymentMethod(methodId, {
        payment_method_code: methodCode.trim().toUpperCase(),
        payment_method_name: methodName.trim(),
        is_active: isActive,
      })
      toast.success(`Metode pembayaran ${methodCode.trim().toUpperCase()} berhasil diperbarui!`)
      router.push("/payment-method")
    } catch (requestError) {
      const msg = requestError instanceof ApiError ? requestError.message : "Gagal memperbarui metode pembayaran."
      setError(msg)
      toast.error(msg)
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-3">
        <Spinner className="size-8 text-primary" />
        <p className="text-sm text-muted-foreground">Memuat data metode pembayaran...</p>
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
          Edit Metode Pembayaran:{" "}
          <span className="font-mono text-primary">
            {method?.payment_method_code}
          </span>
        </h1>
        <p className="text-muted-foreground">
          Perbarui nama kanal transfer, QRIS, EDC, atau status aktif kasir.
        </p>
      </PageHeader>

      <Button variant="outline" type="button" onClick={handleCancel}>
        <ArrowLeft className="size-4" /> Kembali ke Daftar Metode Pembayaran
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
          <CardTitle>Informasi Kanal Pembayaran</CardTitle>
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
                <FieldLabel htmlFor="payment_method_code">
                  Kode Metode <span className="text-destructive">*</span>
                </FieldLabel>
                <Input
                  id="payment_method_code"
                  name="payment_method_code"
                  value={methodCode}
                  onChange={(e) => setMethodCode(e.target.value.toUpperCase())}
                  placeholder="contoh: CASH, QRIS, TF_BCA"
                  className="font-mono uppercase"
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="payment_method_name">
                  Nama Channel / Bank <span className="text-destructive">*</span>
                </FieldLabel>
                <Input
                  id="payment_method_name"
                  name="payment_method_name"
                  value={methodName}
                  onChange={(e) => setMethodName(e.target.value)}
                  placeholder="contoh: QRIS BCA, Transfer Mandiri"
                  required
                />
              </Field>

              <Field className="md:col-span-2">
                <div className="flex items-center justify-between rounded-xl border border-border bg-card p-4">
                  <div className="space-y-0.5">
                    <FieldLabel htmlFor="is_active" className="font-semibold text-foreground cursor-pointer">
                      Status Penerimaan di Kasir
                    </FieldLabel>
                    <p className="text-xs text-muted-foreground">
                      {isActive ? "Metode pembayaran aktif dan dapat dipilih di kasir." : "Metode dinonaktifkan (disembunyikan dari kasir)."}
                    </p>
                  </div>
                  <Switch
                    id="is_active"
                    checked={isActive}
                    onCheckedChange={setIsActive}
                  />
                </div>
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
        onConfirm={() => router.push("/payment-method")}
      />
    </div>
  )
}
