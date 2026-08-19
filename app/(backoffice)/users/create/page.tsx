"use client"

import { ArrowLeft, Check, Eye, EyeSlash, WarningCircle } from "@phosphor-icons/react"
import { type FormEvent, useEffect, useMemo, useState } from "react"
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
import { ApiError, createUser, getOutlets, type Outlet } from "@/lib/api-client"
import { ROLES } from "@/lib/rbac"
import { sectionCardClass, sectionHeroClass } from "@/lib/ui-style"

export default function CreateUserPage() {
  const router = useRouter()
  const [outlets, setOutlets] = useState<Outlet[]>([])
  const [isLoadingOutlets, setIsLoadingOutlets] = useState(true)

  // Form states
  const [username, setUsername] = useState("")
  const [userName, setUserName] = useState("")
  const [email, setEmail] = useState("")
  const [phoneNumber, setPhoneNumber] = useState("")
  const [roleId, setRoleId] = useState("")
  const [outletId, setOutletId] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")

  // UI states
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)
  const [showCancelDialog, setShowCancelDialog] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    getOutlets()
      .then(setOutlets)
      .catch((requestError) => {
        const msg = requestError instanceof ApiError ? requestError.message : "Gagal memuat daftar outlet."
        toast.error(msg)
      })
      .finally(() => {
        setIsLoadingOutlets(false)
      })
  }, [])

  const roleSelectItems = useMemo(() => {
    return ROLES.filter((r) => r.code !== "ADMIN").map((r) => ({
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

  const isDirty = Boolean(
    username ||
    userName ||
    email ||
    phoneNumber ||
    roleId ||
    outletId ||
    password ||
    confirmPassword
  )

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

    if (!roleId) {
      const msg = "Silakan pilih role terlebih dahulu."
      setError(msg)
      toast.error(msg)
      return
    }

    if (!outletId) {
      const msg = "Silakan pilih outlet terlebih dahulu."
      setError(msg)
      toast.error(msg)
      return
    }

    if (!username.trim() || !userName.trim() || !password || !confirmPassword) {
      const msg = "Semua kolom yang bertanda * wajib diisi."
      setError(msg)
      toast.error(msg)
      return
    }

    if (password.length < 8) {
      const msg = "Password minimal harus 8 karakter."
      setError(msg)
      toast.error(msg)
      return
    }

    if (password !== confirmPassword) {
      const msg = "Konfirmasi password tidak cocok dengan password."
      setError(msg)
      toast.error(msg)
      return
    }

    setIsSubmitting(true)

    try {
      await createUser({
        username: username.trim(),
        user_name: userName.trim(),
        email: email.trim() || undefined,
        phone_number: phoneNumber.trim() || undefined,
        role_id: Number(roleId),
        outlet_id: Number(outletId),
        password,
      })
      toast.success("Pengguna baru berhasil ditambahkan!")
      router.push("/users")
    } catch (requestError) {
      const msg = requestError instanceof ApiError ? requestError.message : "Gagal menambahkan pengguna."
      setError(msg)
      toast.error(msg)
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
          <CardTitle>Informasi Pengguna</CardTitle>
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
                <FieldLabel htmlFor="username">
                  Username <span className="text-rose-500">*</span>
                </FieldLabel>
                <Input
                  id="username"
                  name="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="contoh: john.doe"
                  required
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
                  placeholder="contoh: Budi Santoso"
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
                  placeholder="contoh@seadoosafari.com"
                />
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
                <FieldLabel htmlFor="role_id">
                  Role <span className="text-rose-500">*</span>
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
                    {ROLES.filter((role) => role.code !== "ADMIN").map((role) => (
                      <SelectItem key={role.id} value={String(role.id)}>
                        {role.description}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field>
                <FieldLabel htmlFor="outlet_id">
                  Outlet <span className="text-rose-500">*</span>
                </FieldLabel>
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
              <Field>
                <FieldLabel htmlFor="password">
                  Password <span className="text-rose-500">*</span>
                </FieldLabel>
                <div className="relative">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimal 8 karakter"
                    className="pr-10"
                    required
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition hover:text-foreground focus:outline-hidden"
                    aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                  >
                    {showPassword ? <EyeSlash className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </Field>
              <Field>
                <FieldLabel htmlFor="confirm_password">
                  Konfirmasi Password <span className="text-rose-500">*</span>
                </FieldLabel>
                <div className="relative">
                  <Input
                    id="confirm_password"
                    name="confirm_password"
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Ulangi kata sandi"
                    className="pr-10"
                    required
                  />
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition hover:text-foreground focus:outline-hidden"
                    aria-label={showConfirmPassword ? "Sembunyikan konfirmasi password" : "Tampilkan konfirmasi password"}
                  >
                    {showConfirmPassword ? <EyeSlash className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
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
                    <Check className="size-4" weight="bold" /> Tambah Pengguna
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
