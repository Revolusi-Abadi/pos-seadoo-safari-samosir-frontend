"use client"

import { Plus, Users } from "@phosphor-icons/react"
import { type FormEvent, useEffect, useState } from "react"

import { PermissionGate } from "@/components/permission-gate"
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
import { ApiError, createCustomer, getCustomers, type Customer } from "@/lib/api-client"
import { sectionCardClass, sectionHeroClass } from "@/lib/ui-style"

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    getCustomers()
      .then(setCustomers)
      .catch((requestError) => setError(requestError instanceof ApiError ? requestError.message : "Gagal memuat pelanggan."))
      .finally(() => setIsLoading(false))
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    setSuccess(null)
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
      setCustomers(await getCustomers())
      event.currentTarget.reset()
      setSuccess("Pelanggan berhasil ditambahkan.")
    } catch (requestError) {
      setError(requestError instanceof ApiError ? requestError.message : "Gagal menambahkan pelanggan.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-5">
      <div className={sectionHeroClass}>
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500">MASTER DATA</p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Pelanggan</h1>
        <p className="text-muted-foreground">Kelola informasi pelanggan untuk proses reservasi dan transaksi.</p>
      </div>

      <PermissionGate permission="CUSTOMER_MANAGE">
        <Card className={sectionCardClass}>
          <CardHeader><CardTitle>Tambah Pelanggan</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              <Input name="customer_name" placeholder="Nama pelanggan" required />
              <Input name="phone_number" placeholder="Nomor telepon" required />
              <Input name="identity_number" placeholder="Nomor identitas" required />
              <Input name="email" type="email" placeholder="Email" required />
              <Input name="address" placeholder="Alamat" required />
              <Button type="submit" disabled={isSubmitting} className="bg-orange-500 text-white hover:bg-orange-600">
                <Plus className="size-4" /> {isSubmitting ? "Menyimpan..." : "Tambah Pelanggan"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </PermissionGate>

      {error ? <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-700">{error}</p> : null}
      {success ? <p className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-700">{success}</p> : null}

      <Card className={sectionCardClass}>
        <CardHeader className="flex flex-row items-center gap-2">
          <Users className="size-5 text-orange-500" />
          <CardTitle>Daftar Pelanggan</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? <p className="text-sm text-muted-foreground">Memuat pelanggan...</p> : (
            <Table>
              <TableHeader><TableRow><TableHead>Kode</TableHead><TableHead>Nama</TableHead><TableHead>Telepon</TableHead><TableHead>Email</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
              <TableBody>{customers.map((customer) => (
                <TableRow key={customer.customer_id}>
                  <TableCell className="font-semibold text-orange-600">{customer.customer_code}</TableCell>
                  <TableCell>{customer.customer_name}</TableCell>
                  <TableCell>{customer.phone_number}</TableCell>
                  <TableCell>{customer.email}</TableCell>
                  <TableCell><Badge className={customer.is_active ? "bg-emerald-500/15 text-emerald-700" : "bg-muted text-muted-foreground"}>{customer.is_active ? "Aktif" : "Nonaktif"}</Badge></TableCell>
                </TableRow>
              ))}</TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
