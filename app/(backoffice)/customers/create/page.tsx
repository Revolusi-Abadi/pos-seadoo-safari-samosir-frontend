"use client"

import { ArrowLeft, Plus } from "@phosphor-icons/react"
import { type FormEvent, useState } from "react"
import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ApiError, createCustomer } from "@/lib/api-client"
import { sectionCardClass, sectionHeroClass } from "@/lib/ui-style"

export default function CreateCustomerPage() {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsSubmitting(true)

    const formData = new FormData(event.currentTarget)
    try {
      await createCustomer({
        customer_name: String(formData.get("customer_name") ?? "").trim(),
        phone_number: String(formData.get("phone_number") ?? "").trim(),
        identity_number: String(formData.get("identity_number") ?? "").trim(),
        email: String(formData.get("email") ?? "").trim(),
        address: String(formData.get("address") ?? "").trim(),
      })
      router.push("/customers")
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : "Gagal menambahkan pelanggan.")
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className={sectionHeroClass}>
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500">MASTER DATA</p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Tambah Pelanggan</h1>
        <p className="text-muted-foreground">Lengkapi data pelanggan baru untuk proses reservasi dan transaksi.</p>
      </div>

      <Button variant="outline" onClick={() => router.push("/customers")}>
        <ArrowLeft className="size-4" /> Kembali ke Daftar Pelanggan
      </Button>

      {error ? <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-700">{error}</p> : null}

      <Card className={sectionCardClass}>
        <CardHeader><CardTitle>Data Pelanggan</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <FieldGroup className="grid gap-4 md:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="customer_name">Nama Pelanggan</FieldLabel>
                <Input id="customer_name" name="customer_name" placeholder="Nama pelanggan" required />
              </Field>
              <Field>
                <FieldLabel htmlFor="phone_number">Nomor Telepon</FieldLabel>
                <Input id="phone_number" name="phone_number" placeholder="Nomor telepon" required />
              </Field>
              <Field>
                <FieldLabel htmlFor="identity_number">Nomor Identitas</FieldLabel>
                <Input id="identity_number" name="identity_number" placeholder="Nomor identitas" required />
              </Field>
              <Field>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input id="email" name="email" type="email" placeholder="Email" required />
              </Field>
              <Field className="md:col-span-2">
                <FieldLabel htmlFor="address">Alamat</FieldLabel>
                <Input id="address" name="address" placeholder="Alamat" required />
              </Field>
            </FieldGroup>

            <Button type="submit" disabled={isSubmitting} className="bg-orange-500 text-white hover:bg-orange-600">
              <Plus className="size-4" /> {isSubmitting ? "Menyimpan..." : "Tambah Pelanggan"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
