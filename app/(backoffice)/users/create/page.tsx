"use client"

import { ArrowLeft, Plus } from "@phosphor-icons/react"
import { type FormEvent, useState } from "react"
import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ApiError, createUser } from "@/lib/api-client"
import { sectionCardClass, sectionHeroClass } from "@/lib/ui-style"

export default function CreateUserPage() {
  const router = useRouter()
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setIsSubmitting(true)

    const formData = new FormData(event.currentTarget)
    try {
      await createUser({
        username: String(formData.get("username") ?? "").trim(),
        user_name: String(formData.get("user_name") ?? "").trim(),
        email: String(formData.get("email") ?? "").trim(),
        phone_number: String(formData.get("phone_number") ?? "").trim(),
        role_id: Number(formData.get("role_id")),
        outlet_id: Number(formData.get("outlet_id")),
        password: String(formData.get("password") ?? ""),
      })
      router.push("/users")
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : "Gagal menambahkan pengguna.")
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className={sectionHeroClass}>
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500">MASTER DATA</p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Tambah Pengguna</h1>
        <p className="text-muted-foreground">Buat akun operator baru beserta role akses untuk outlet.</p>
      </div>

      <Button variant="outline" onClick={() => router.push("/users")}>
        <ArrowLeft className="size-4" /> Kembali ke Daftar Pengguna
      </Button>

      {error ? <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-700">{error}</p> : null}

      <Card className={sectionCardClass}>
        <CardHeader><CardTitle>Data Pengguna</CardTitle></CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            <FieldGroup className="grid gap-4 md:grid-cols-2">
              <Field>
                <FieldLabel htmlFor="username">Username</FieldLabel>
                <Input id="username" name="username" placeholder="Username" required />
              </Field>
              <Field>
                <FieldLabel htmlFor="user_name">Nama Lengkap</FieldLabel>
                <Input id="user_name" name="user_name" placeholder="Nama lengkap" required />
              </Field>
              <Field>
                <FieldLabel htmlFor="email">Email</FieldLabel>
                <Input id="email" name="email" type="email" placeholder="Email" required />
              </Field>
              <Field>
                <FieldLabel htmlFor="phone_number">Nomor Telepon</FieldLabel>
                <Input id="phone_number" name="phone_number" placeholder="Nomor telepon" required />
              </Field>
              <Field>
                <FieldLabel htmlFor="role_id">Role</FieldLabel>
                <select
                  id="role_id"
                  name="role_id"
                  defaultValue="2"
                  className="h-9 rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="1">ADMIN</option>
                  <option value="2">KASIR</option>
                  <option value="3">SPV</option>
                  <option value="4">OPR</option>
                </select>
              </Field>
              <Field>
                <FieldLabel htmlFor="outlet_id">Outlet</FieldLabel>
                <Input id="outlet_id" name="outlet_id" type="number" min="1" defaultValue="1" required />
              </Field>
              <Field className="md:col-span-2">
                <FieldLabel htmlFor="password">Password</FieldLabel>
                <Input id="password" name="password" type="password" placeholder="Password" required />
              </Field>
            </FieldGroup>

            <Button type="submit" disabled={isSubmitting} className="bg-orange-500 text-white hover:bg-orange-600">
              <Plus className="size-4" /> {isSubmitting ? "Menyimpan..." : "Tambah Pengguna"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
