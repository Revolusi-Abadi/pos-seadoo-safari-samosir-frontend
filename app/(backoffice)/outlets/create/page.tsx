"use client"

import { ArrowLeft, Plus } from "@phosphor-icons/react"
import { type FormEvent, useState } from "react"
import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ApiError, createOutlet } from "@/lib/api-client"
import { sectionCardClass, sectionHeroClass } from "@/lib/ui-style"

export default function CreateOutletPage() {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsSubmitting(true)

    const formData = new FormData(event.currentTarget)
    try {
      await createOutlet({
        outlet_name: String(formData.get("outlet_name") ?? "").trim(),
        phone_number: String(formData.get("phone_number") ?? "").trim(),
        address: String(formData.get("address") ?? "").trim(),
      })
      router.push("/outlets")
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : "Gagal menambahkan outlet.")
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className={sectionHeroClass}>
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500">MASTER DATA</p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Tambah Outlet</h1>
        <p className="text-muted-foreground">Lengkapi data outlet baru untuk dikelola.</p>
      </div>

      <Button variant="outline" onClick={() => router.push("/outlets")}>
        <ArrowLeft className="size-4" /> Kembali ke Daftar Outlet
      </Button>

      {error ? <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-700">{error}</p> : null}

      <Card className={sectionCardClass}>
        <CardHeader><CardTitle>Data Outlet</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <FieldGroup className="grid gap-4 md:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="outlet_name">Nama Outlet</FieldLabel>
                <Input id="outlet_name" name="outlet_name" placeholder="Nama outlet" required />
              </Field>
              <Field>
                <FieldLabel htmlFor="phone_number">Nomor Telepon</FieldLabel>
                <Input id="phone_number" name="phone_number" placeholder="Nomor telepon" required />
              </Field>
              <Field className="md:col-span-2">
                <FieldLabel htmlFor="address">Alamat</FieldLabel>
                <Input id="address" name="address" placeholder="Alamat outlet" required />
              </Field>
            </FieldGroup>

            <Button type="submit" disabled={isSubmitting} className="bg-orange-500 text-white hover:bg-orange-600">
              <Plus className="size-4" /> {isSubmitting ? "Menyimpan..." : "Tambah Outlet"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
