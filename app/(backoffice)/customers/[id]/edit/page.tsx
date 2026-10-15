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
import { ApiError, getCustomers, type Customer, updateCustomer } from "@/lib/api-client"
import { sectionCardClass, sectionHeroClass } from "@/lib/ui-style"

export default function EditCustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const customerId = Number(resolvedParams.id)
  const router = useRouter()

  const [customer, setCustomer] = useState<Customer | null>(null)
  const [customerName, setCustomerName] = useState("")
  const [customerType, setCustomerType] = useState<"CUSTOMER_NON_PARTNER" | "CUSTOMER_PARTNER">("CUSTOMER_NON_PARTNER")
  const [phoneNumber, setPhoneNumber] = useState("")
  const [identityNumber, setIdentityNumber] = useState("")
  const [email, setEmail] = useState("")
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
        const customers = await getCustomers()
        const current = customers.find((c) => c.customer_id === customerId)
        if (!current) {
          toast.error(`Pelanggan #${customerId} tidak ditemukan.`)
          router.push("/customers")
          return
        }

        setCustomer(current)
        setCustomerName(current.customer_name)
        setCustomerType(current.customer_type === "CUSTOMER_PARTNER" ? "CUSTOMER_PARTNER" : "CUSTOMER_NON_PARTNER")
        setPhoneNumber(current.phone_number || "")
        setIdentityNumber(current.identity_number || "")
        setEmail(current.email || "")
        setAddress(current.address || "")
        setIsActive(current.is_active !== false)
      } catch (err) {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat data pelanggan."
        setError(msg)
        toast.error(msg)
      } finally {
        setIsLoading(false)
      }
    }

    if (customerId) {
      loadData()
    }
  }, [customerId, router])

  const isDirty = Boolean(
    customer && (
      customerName !== customer.customer_name ||
      customerType !== (customer.customer_type || "CUSTOMER_NON_PARTNER") ||
      phoneNumber !== (customer.phone_number || "") ||
      identityNumber !== (customer.identity_number || "") ||
      email !== (customer.email || "") ||
      address !== (customer.address || "") ||
      isActive !== (customer.is_active !== false)
    )
  )

  function handleCancel() {
    if (isDirty) {
      setShowCancelDialog(true)
    } else {
      router.push("/customers")
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (!customerName.trim()) {
      const msg = "Nama pelanggan wajib diisi."
      setError(msg)
      toast.error(msg)
      return
    }

    setIsSubmitting(true)

    try {
      await updateCustomer(customerId, {
        customer_name: customerName.trim(),
        customer_type: customerType,
        phone_number: phoneNumber.trim() || undefined,
        identity_number: identityNumber.trim() || undefined,
        email: email.trim() || undefined,
        address: address.trim() || undefined,
        is_active: isActive,
      })
      toast.success(`Data pelanggan ${customer?.customer_code || ""} berhasil diperbarui!`)
      router.push("/customers")
    } catch (requestError) {
      const msg = requestError instanceof ApiError ? requestError.message : "Gagal memperbarui pelanggan."
      setError(msg)
      toast.error(msg)
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-3">
        <Spinner className="size-8 text-orange-500" />
        <p className="text-sm text-muted-foreground">Memuat data pelanggan...</p>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <PageHeader className={sectionHeroClass}>
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500">
          MASTER DATA
        </p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">
          Edit Pelanggan:{" "}
          <span className="font-mono text-orange-500">
            {customer?.customer_code}
          </span>
        </h1>
        <p className="text-muted-foreground">
          Perbarui profil data kontak, identitas KTP/Paspor, dan status keanggotaan.
        </p>
      </PageHeader>

      <Button variant="outline" type="button" onClick={handleCancel}>
        <ArrowLeft className="size-4" /> Kembali ke Daftar Pelanggan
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
          <CardTitle>Informasi Pelanggan</CardTitle>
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
                <FieldLabel htmlFor="customer_code">Kode Pelanggan</FieldLabel>
                <Input
                  id="customer_code"
                  name="customer_code"
                  value={customer?.customer_code || ""}
                  disabled
                  className="bg-muted font-mono"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="customer_name">
                  Nama Lengkap <span className="text-rose-500">*</span>
                </FieldLabel>
                <Input
                  id="customer_name"
                  name="customer_name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="contoh: Budi Santoso"
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="customer_type">
                  Tipe Pelanggan <span className="text-rose-500">*</span>
                </FieldLabel>
                <Select
                  value={customerType}
                  onValueChange={(val) => setCustomerType(val as "CUSTOMER_NON_PARTNER" | "CUSTOMER_PARTNER")}
                >
                  <SelectTrigger id="customer_type" className="w-full">
                    <SelectValue placeholder="Pilih tipe pelanggan" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="CUSTOMER_NON_PARTNER">Customer Non-Partner (Biasa)</SelectItem>
                    <SelectItem value="CUSTOMER_PARTNER">Customer Partner</SelectItem>
                  </SelectContent>
                </Select>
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

              <Field>
                <FieldLabel htmlFor="identity_number">
                  Nomor Identitas (NIK / Paspor) <span className="text-xs font-normal text-muted-foreground">(Opsional)</span>
                </FieldLabel>
                <Input
                  id="identity_number"
                  name="identity_number"
                  value={identityNumber}
                  onChange={(e) => setIdentityNumber(e.target.value)}
                  placeholder="contoh: 1201010101900001"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="email">
                  Alamat Email <span className="text-xs font-normal text-muted-foreground">(Opsional)</span>
                </FieldLabel>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contoh: budi@example.com"
                />
              </Field>

              <Field className="md:col-span-2">
                <div className="flex items-center justify-between rounded-xl border border-border bg-card p-4">
                  <div className="space-y-0.5">
                    <FieldLabel htmlFor="is_active" className="font-semibold text-foreground cursor-pointer">
                      Status Keanggotaan Member
                    </FieldLabel>
                    <p className="text-xs text-muted-foreground">
                      {isActive ? "Customer berstatus aktif dan dapat melakukan reservasi/transaksi." : "Customer dinonaktifkan."}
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
                  Alamat / Asal Domisili <span className="text-xs font-normal text-muted-foreground">(Opsional)</span>
                </FieldLabel>
                <Input
                  id="address"
                  name="address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="contoh: Jl. Sudirman No. 10, Jakarta Selatan"
                />
              </Field>
            </FieldGroup>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button variant="outline" type="button" onClick={handleCancel}>
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting || !isDirty} className="bg-orange-500 text-white hover:bg-orange-600">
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
        onConfirm={() => router.push("/customers")}
      />
    </div>
  )
}
