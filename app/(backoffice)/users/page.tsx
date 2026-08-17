"use client"

import { Plus, UserGear } from "@phosphor-icons/react"
import { type FormEvent, useEffect, useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ApiError, createUser, getUsers, type BackofficeUser } from "@/lib/api-client"
import { sectionCardClass, sectionHeroClass } from "@/lib/ui-style"

const roleLabels: Record<number, string> = {
  1: "ADMIN",
  2: "KASIR",
  3: "SPV",
  4: "OPR",
}

export default function UsersPage() {
  const [users, setUsers] = useState<BackofficeUser[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    getUsers()
      .then(setUsers)
      .catch((requestError) => setError(requestError instanceof ApiError ? requestError.message : "Gagal memuat pengguna."))
      .finally(() => setIsLoading(false))
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSuccess(null)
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
      setUsers(await getUsers())
      event.currentTarget.reset()
      setSuccess("Pengguna berhasil ditambahkan.")
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : "Gagal menambahkan pengguna.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className={sectionHeroClass}>
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500">MASTER DATA</p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Pengguna</h1>
        <p className="text-muted-foreground">Atur akun operator dan role akses untuk setiap outlet.</p>
      </div>

      <Card className={sectionCardClass}>
        <CardHeader><CardTitle>Tambah Pengguna</CardTitle></CardHeader>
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

      {error ? <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-700">{error}</p> : null}
      {success ? <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-700">{success}</p> : null}

      <Card className={sectionCardClass}>
        <CardHeader className="flex flex-row items-center gap-2"><UserGear className="size-5 text-orange-500" /><CardTitle>Daftar Pengguna</CardTitle></CardHeader>
        <CardContent>
          {isLoading ? <p className="text-sm text-muted-foreground">Memuat pengguna...</p> : (
            <Table>
              <TableHeader><TableRow><TableHead>Kode</TableHead><TableHead>Nama</TableHead><TableHead>Username</TableHead><TableHead>Role</TableHead><TableHead>Outlet</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
              <TableBody>{users.map((user) => (
                <TableRow key={user.user_id}>
                  <TableCell className="font-semibold text-orange-600">{user.user_code}</TableCell>
                  <TableCell>{user.user_name}</TableCell>
                  <TableCell>{user.username}</TableCell>
                  <TableCell>{roleLabels[user.role_id] ?? `Role ${user.role_id}`}</TableCell>
                  <TableCell>{user.outlet_id ?? "-"}</TableCell>
                  <TableCell><Badge className={user.is_active ? "bg-emerald-500/15 text-emerald-700" : "bg-muted text-muted-foreground"}>{user.is_active ? "Aktif" : "Nonaktif"}</Badge></TableCell>
                </TableRow>
              ))}</TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
