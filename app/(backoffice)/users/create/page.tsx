"use client"

import { ArrowLeft, Plus } from "@phosphor-icons/react"
import { type FormEvent, useState } from "react"
import { useRouter } from "next/navigation"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
          <form onSubmit={handleSubmit} className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            <Input name="username" placeholder="Username" required />
            <Input name="user_name" placeholder="Nama lengkap" required />
            <Input name="email" type="email" placeholder="Email" required />
            <Input name="phone_number" placeholder="Nomor telepon" required />
            <select name="role_id" defaultValue="2" className="h-9 rounded-md border border-input bg-background px-3 text-sm" aria-label="Role">
              <option value="1">ADMIN</option><option value="2">KASIR</option><option value="3">SPV</option><option value="4">OPR</option>
            </select>
            <Input name="outlet_id" type="number" min="1" defaultValue="1" required />
            <Input name="password" type="password" placeholder="Password" required />
            <Button type="submit" disabled={isSubmitting} className="bg-orange-500 text-white hover:bg-orange-600">
              <Plus className="size-4" /> {isSubmitting ? "Menyimpan..." : "Tambah Pengguna"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
