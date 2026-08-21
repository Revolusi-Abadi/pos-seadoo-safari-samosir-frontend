"use client"

import { ArrowLeft, Check, WarningCircle } from "@phosphor-icons/react"
import { type FormEvent, use, useEffect, useMemo, useState } from "react"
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
import {
  ApiError,
  getOutlets,
  getUsers,
  type BackofficeUser,
  type Outlet,
  updateUser,
} from "@/lib/api-client"
import { ROLES } from "@/lib/rbac"
import { sectionCardClass, sectionHeroClass } from "@/lib/ui-style"

export default function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const userId = Number(resolvedParams.id)
  const router = useRouter()

  const [user, setUser] = useState<BackofficeUser | null>(null)
  const [outlets, setOutlets] = useState<Outlet[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Form states
  const [userName, setUserName] = useState("")
  const [email, setEmail] = useState("")
  const [phoneNumber, setPhoneNumber] = useState("")
  const [roleId, setRoleId] = useState("")
  const [outletId, setOutletId] = useState("")

  // UI states
  const [showCancelDialog, setShowCancelDialog] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadData() {
      setIsLoading(true)
      try {
        const [allOutlets, allUsers] = await Promise.all([getOutlets(), getUsers()])
        setOutlets(allOutlets)

        const current = allUsers.find((u) => u.user_id === userId)
        if (!current) {
          toast.error(`Pengguna #${userId} tidak ditemukan.`)
          router.push("/users")
          return
        }

        setUser(current)
        setUserName(current.user_name)
        setEmail(current.email || "")
        setPhoneNumber(current.phone_number || "")
        setRoleId(String(current.role_id))
        setOutletId(current.outlet_id ? String(current.outlet_id) : "")
      } catch (err) {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat data pengguna."
        setError(msg)
        toast.error(msg)
      } finally {
        setIsLoading(false)
      }
    }

    if (userId) {
      loadData()
    }
  }, [userId, router])

  const roleSelectItems = useMemo(() => {
    return ROLES.map((r) => ({
      value: String(r.id),
      label: `${r.code} — ${r.description}`,
    }))
  }, [])

  const isDirty = useMemo(() => {
    if (!user) return false
    return (
      userName !== user.user_name ||
      email !== (user.email || "") ||
      phoneNumber !== (user.phone_number || "") ||
      roleId !== String(user.role_id) ||
      outletId !== (user.outlet_id ? String(user.outlet_id) : "")
    )
  }, [user, userName, email, phoneNumber, roleId, outletId])

  function handleCancel() {
    if (isDirty) {
      setShowCancelDialog(true)
    } else {
      router.push("/users")
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)

    if (!userName.trim()) {
      const msg = "Nama lengkap wajib diisi."
      setError(msg)
      toast.error(msg)
      return
    }

    if (!roleId) {
      const msg = "Silakan pilih role pengguna."
      setError(msg)
      toast.error(msg)
      return
    }

    setIsSubmitting(true)

    try {
      await updateUser(userId, {
        user_name: userName.trim(),
        email: email.trim() || undefined,
        phone_number: phoneNumber.trim() || undefined,
        role_id: Number(roleId),
        outlet_id: outletId ? Number(outletId) : null,
      })
      toast.success(`Akun pengguna ${user?.username || ""} berhasil diperbarui!`)
      router.push("/users")
    } catch (requestError) {
      const msg = requestError instanceof ApiError ? requestError.message : "Gagal memperbarui pengguna."
      setError(msg)
      toast.error(msg)
      setIsSubmitting(false)
    }
  }

  if (isLoading) {
    return (
      <div className="flex min-h-[400px] flex-col items-center justify-center gap-3">
        <Spinner className="size-8 text-orange-500" />
        <p className="text-sm text-muted-foreground">Memuat data pengguna...</p>
      </div>
    )
  }

  return (
    <div className="space-y-5">
      <div className={sectionHeroClass}>
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500">MASTER DATA</p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">
          Edit Pengguna: <span className="font-mono text-orange-500">@{user?.username}</span>
        </h1>
        <p className="text-muted-foreground">Perbarui nama, kontak, peran role (RBAC), dan penempatan outlet operator.</p>
      </div>

      <Button variant="outline" type="button" onClick={handleCancel}>
        <ArrowLeft className="size-4" /> Kembali ke Daftar Pengguna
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
          <CardTitle>Informasi Akun</CardTitle>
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
                <FieldLabel htmlFor="username">Username (ID Login)</FieldLabel>
                <Input
                  id="username"
                  name="username"
                  value={user?.username || ""}
                  disabled
                  className="bg-muted font-mono"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="user_name">
                  Nama Lengkap <span className="text-rose-500">*</span>
                </FieldLabel>
                <Input
                  id="user_name"
                  name="user_name"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  placeholder="contoh: Zulfiansyah"
                  required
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
                  placeholder="contoh: staff@seadoosamosir.com"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="phone_number">
                  Nomor Telepon / WA <span className="text-xs font-normal text-muted-foreground">(Opsional)</span>
                </FieldLabel>
                <Input
                  id="phone_number"
                  name="phone_number"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  placeholder="contoh: 08123456789"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="role_id">
                  Role / Wewenang <span className="text-rose-500">*</span>
                </FieldLabel>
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
                        {role.code} — {role.description}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="outlet_id">
                  Penempatan Pos Dermaga / Outlet
                </FieldLabel>
                <Select
                  name="outlet_id"
                  value={outletId}
                  onValueChange={(val) => {
                    if (val) setOutletId(val)
                  }}
                >
                  <SelectTrigger id="outlet_id" className="w-full">
                    <SelectValue placeholder="Pilih outlet penempatan" />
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
        onConfirm={() => router.push("/users")}
      />
    </div>
  )
}
