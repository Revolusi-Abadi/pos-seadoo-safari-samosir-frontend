"use client"

import { PageHeader } from "@/components/page-header"
import { ArrowLeft, Check, WarningCircle } from "@phosphor-icons/react"
import { type FormEvent, useState } from "react"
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
import { ApiError, createCustomer } from "@/lib/api-client"
import { sectionCardClass, sectionHeroClass } from "@/lib/ui-style"

export default function CreateCustomerPage() {
  const router = useRouter()
  const [customerName, setCustomerName] = useState("")
  const [customerType, setCustomerType] = useState<"CUSTOMER_NON_PARTNER" | "CUSTOMER_PARTNER">("CUSTOMER_NON_PARTNER")
  const [phoneNumber, setPhoneNumber] = useState("")
  const [identityNumber, setIdentityNumber] = useState("")
  const [email, setEmail] = useState("")
  const [address, setAddress] = useState("")

  const [showCancelDialog, setShowCancelDialog] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isDirty = Boolean(customerName || phoneNumber || identityNumber || email || address || customerType !== "CUSTOMER_NON_PARTNER")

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
      await createCustomer({
        customer_name: customerName.trim(),
        customer_type: customerType,
        phone_number: phoneNumber.trim() || undefined,
        identity_number: identityNumber.trim() || undefined,
        email: email.trim() || undefined,
        address: address.trim() || undefined,
      })
      toast.success("Pelanggan baru berhasil ditambahkan!")
      router.push("/customers")
    } catch (requestError) {
      const msg = requestError instanceof ApiError ? requestError.message : "Gagal menambahkan pelanggan."
      setError(msg)
      toast.error(msg)
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader className={sectionHeroClass}>
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500">
          MASTER DATA
        </p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">
          Tambah Pelanggan
        </h1>
        <p className="text-muted-foreground">
          Lengkapi data pelanggan baru untuk proses reservasi dan transaksi.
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
                <FieldLabel htmlFor="customer_name">
                  Nama Pelanggan <span className="text-rose-500">*</span>
                </FieldLabel>
                <Input
                  id="customer_name"
                  name="customer_name"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="contoh: Andi Pratama"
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
                  Nomor Telepon <span className="text-xs font-normal text-muted-foreground">(Opsional)</span>
                </FieldLabel>
                <Input
                  id="phone_number"
                  name="phone_number"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="081234567890"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="identity_number">
                  Nomor Identitas <span className="text-xs font-normal text-muted-foreground">(Opsional)</span>
                </FieldLabel>
                <Input
                  id="identity_number"
                  name="identity_number"
                  value={identityNumber}
                  onChange={(e) => setIdentityNumber(e.target.value)}
                  placeholder="contoh: 3201234567890001"
                />
              </Field>
              <Field>
                <FieldLabel htmlFor="email">
                  Email <span className="text-xs font-normal text-muted-foreground">(Opsional)</span>
                </FieldLabel>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="contoh: pelanggan@domain.com"
                />
              </Field>
              <Field className="md:col-span-2">
                <FieldLabel htmlFor="address">
                  Alamat <span className="text-xs font-normal text-muted-foreground">(Opsional)</span>
                </FieldLabel>
                <Input
                  id="address"
                  name="address"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="contoh: Jl. Raya Samosir No. 12, Tuktuk Siadong"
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
                    <Check className="size-4" weight="bold" /> Tambah Pelanggan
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
