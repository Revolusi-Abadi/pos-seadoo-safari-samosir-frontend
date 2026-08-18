"use client"

import { ArrowLeft, Plus } from "@phosphor-icons/react"
import { type FormEvent, useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ApiError, createUser, getOutlets, type Outlet } from "@/lib/api-client"
import { ROLES } from "@/lib/rbac"
import { sectionCardClass, sectionHeroClass } from "@/lib/ui-style"

export default function CreateUserPage() {
  const router = useRouter()
  const [outlets, setOutlets] = useState<Outlet[]>([])
  const [isLoadingOutlets, setIsLoadingOutlets] = useState(true)
  const [roleId, setRoleId] = useState("")
  const [outletId, setOutletId] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getOutlets()
      .then(setOutlets)
      .catch((requestError) => {
        console.error("Gagal memuat outlet:", requestError)
      })
      .finally(() => {
        setIsLoadingOutlets(false)
      })
  }, [])

  const roleSelectItems = useMemo(() => {
    return ROLES.map((r) => ({
      value: String(r.id),
      label: r.description,
    }))
  }, [])

  const outletSelectItems = useMemo(() => {
    return outlets.map((o) => ({
      value: String(o.outlet_id),
      label: `${o.outlet_name} (${o.outlet_code})${o.is_active === false ? " - Nonaktif" : ""}`,
    }))
  }, [outlets])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!roleId) {
      setError("Silakan pilih role terlebih dahulu.")
      return
    }
    if (!outletId) {
      setError("Silakan pilih outlet terlebih dahulu.")
      return
    }
    setError(null)
    setIsSubmitting(true)

    const formData = new FormData(event.currentTarget)
    try {
      await createUser({
        username: String(formData.get("username") ?? "").trim(),
        user_name: String(formData.get("user_name") ?? "").trim(),
        email: String(formData.get("email") ?? "").trim(),
        phone_number: String(formData.get("phone_number") ?? "").trim(),
        role_id: Number(roleId),
        outlet_id: Number(outletId),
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
                <Select
                  name="role_id"
                  items={roleSelectItems}
                  value={roleId}
                  onValueChange={(val) => {
                    if (val) setRoleId(val)
                  }}
                >
                  <SelectTrigger id="role_id" className="w-full">
                    <SelectValue placeholder="Pilih role" />
                  </SelectTrigger>
                  <SelectContent>
                    {ROLES.map((role) => (
                      <SelectItem key={role.id} value={String(role.id)}>
                        {role.description}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel htmlFor="outlet_id">Outlet</FieldLabel>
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
