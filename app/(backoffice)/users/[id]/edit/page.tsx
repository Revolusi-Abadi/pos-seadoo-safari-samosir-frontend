"use client"

import { PageHeader } from "@/components/page-header"
import { ArrowLeft, Check, Key, Trash, WarningCircle } from "@phosphor-icons/react"
import { type FormEvent, use, useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { CancelConfirmDialog } from "@/components/ui/cancel-confirm-dialog"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { DeleteUserDialog } from "@/components/delete-user-dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { ResetPasswordDialog } from "@/components/reset-password-dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { useSessionUser } from "@/hooks/use-session-user"
import {
  ApiError,
  getOutlets,
  getUsers,
  getPilotDroneJetskis,
  getPilotDroneParasailings,
  type BackofficeUser,
  type Outlet,
  type PilotDroneJetski,
  type PilotDroneParasailing,
  updateUser,
} from "@/lib/api-client"
import { ROLES } from "@/lib/rbac"
import { sectionCardClass, sectionHeroClass } from "@/lib/ui-style"
import { cn } from "@/lib/utils"

export default function EditUserPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params)
  const userId = Number(resolvedParams.id)
  const router = useRouter()

  const [user, setUser] = useState<BackofficeUser | null>(null)
  const [outlets, setOutlets] = useState<Outlet[]>([])
  const [pilotDroneJetskis, setPilotDroneJetskis] = useState<PilotDroneJetski[]>([])
  const [pilotDroneParasailings, setPilotDroneParasailings] = useState<PilotDroneParasailing[]>([])
  const [isLoading, setIsLoading] = useState(true)

  // Form states
  const [userName, setUserName] = useState("")
  const [roleId, setRoleId] = useState("")
  const [outletId, setOutletId] = useState("")
  const [pilotDroneJetskiId, setPilotDroneJetskiId] = useState("")
  const [pilotDroneParasailingId, setPilotDroneParasailingId] = useState("")

  const currentUser = useSessionUser()
  const [showCancelDialog, setShowCancelDialog] = useState(false)
  const [showResetPassword, setShowResetPassword] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    async function loadData() {
      setIsLoading(true)
      try {
        const [allOutlets, allUsers, pdjList, pdpList] = await Promise.all([
          getOutlets(),
          getUsers(),
          getPilotDroneJetskis().catch(() => []),
          getPilotDroneParasailings().catch(() => []),
        ])
        setOutlets(allOutlets)
        setPilotDroneJetskis(pdjList)
        setPilotDroneParasailings(pdpList)

        const current = allUsers.find((u) => u.user_id === userId)
        if (!current) {
          toast.error(`Pengguna #${userId} tidak ditemukan.`)
          router.push("/users")
          return
        }

        setUser(current)
        setUserName(current.user_name)
        setRoleId(String(current.role_id))
        setOutletId(current.outlet_id ? String(current.outlet_id) : "")
        setPilotDroneJetskiId(current.pilot_drone_jetski_id ? String(current.pilot_drone_jetski_id) : "")
        setPilotDroneParasailingId(current.pilot_drone_parasailing_id ? String(current.pilot_drone_parasailing_id) : "")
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
      roleId !== String(user.role_id) ||
      outletId !== (user.outlet_id ? String(user.outlet_id) : "") ||
      pilotDroneJetskiId !== (user.pilot_drone_jetski_id ? String(user.pilot_drone_jetski_id) : "") ||
      pilotDroneParasailingId !== (user.pilot_drone_parasailing_id ? String(user.pilot_drone_parasailing_id) : "")
    )
  }, [user, userName, roleId, outletId, pilotDroneJetskiId, pilotDroneParasailingId])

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
        role_id: Number(roleId),
        outlet_id: outletId ? Number(outletId) : null,
        pilot_drone_jetski_id: pilotDroneJetskiId ? Number(pilotDroneJetskiId) : null,
        pilot_drone_parasailing_id: pilotDroneParasailingId ? Number(pilotDroneParasailingId) : null,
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
      <PageHeader className={sectionHeroClass}>
        <p className="text-xs font-semibold tracking-[0.16em] text-primary">
          MASTER DATA
        </p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">
          Edit Pengguna:{" "}
          <span className="font-mono text-primary">@{user?.username}</span>
        </h1>
        <p className="text-muted-foreground">
          Perbarui nama, peran role (RBAC), dan penempatan outlet operator.
        </p>
      </PageHeader>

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
              <span className="font-semibold text-destructive">*</span> Kolom wajib diisi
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
                  Nama Lengkap <span className="text-destructive">*</span>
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
                <FieldLabel htmlFor="role_id">
                  Role / Wewenang <span className="text-destructive">*</span>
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

              {roleId === "6" && (
                <div className="rounded-xl border border-orange-500/30 bg-orange-500/5 p-4 space-y-3">
                  <div>
                    <p className="text-xs font-semibold text-orange-700 dark:text-orange-400">
                      Tautkan Akun ke Profil Master Pilot Drone (Opsional)
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">
                      Pilih identitas pilot agar penugasan operasional Jetski & Parasailing terhubung otomatis ke akun ini.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <Field>
                      <FieldLabel className="text-xs font-medium">Pilot Drone Jetski</FieldLabel>
                      <Select
                        value={pilotDroneJetskiId}
                        onValueChange={(val) => setPilotDroneJetskiId(val ?? "")}
                      >
                        <SelectTrigger className="w-full text-xs">
                          <SelectValue placeholder="Pilih Pilot Jetski" />
                        </SelectTrigger>
                        <SelectContent>
                          {pilotDroneJetskis.map((pj) => (
                            <SelectItem key={pj.pilot_drone_jetski_id} value={String(pj.pilot_drone_jetski_id)} className="text-xs">
                              {pj.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>

                    <Field>
                      <FieldLabel className="text-xs font-medium">Pilot Drone Parasailing</FieldLabel>
                      <Select
                        value={pilotDroneParasailingId}
                        onValueChange={(val) => setPilotDroneParasailingId(val ?? "")}
                      >
                        <SelectTrigger className="w-full text-xs">
                          <SelectValue placeholder="Pilih Pilot Parasailing" />
                        </SelectTrigger>
                        <SelectContent>
                          {pilotDroneParasailings.map((pp) => (
                            <SelectItem key={pp.pilot_drone_parasailing_id} value={String(pp.pilot_drone_parasailing_id)} className="text-xs">
                              {pp.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                  </div>
                </div>
              )}
            </FieldGroup>

            <div className="flex items-center justify-end gap-3 pt-2">
              <Button variant="outline" type="button" onClick={handleCancel}>
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting || !isDirty}>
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

      <Card className={cn(sectionCardClass, "border-destructive/20")}>
        <CardHeader>
          <CardTitle className="text-base text-foreground flex items-center gap-2">
            <WarningCircle className="size-5 text-amber-500" /> Pengaturan Keamanan & Tindakan Akun
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-lg border border-border bg-muted/40">
            <div>
              <p className="text-sm font-semibold text-foreground">Reset Password Pengguna</p>
              <p className="text-xs text-muted-foreground">
                Atur ulang password jika pengguna lupa password masuk ke sistem POS.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowResetPassword(true)}
              className="gap-1.5 text-xs text-amber-600 hover:text-amber-700 hover:bg-amber-500/10 dark:text-amber-400 cursor-pointer shrink-0"
            >
              <Key className="size-4" /> Reset Password
            </Button>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 p-3.5 rounded-lg border border-destructive/20 bg-destructive/5">
            <div>
              <p className="text-sm font-semibold text-destructive">Hapus Akun Pengguna</p>
              <p className="text-xs text-muted-foreground">
                Hapus pengguna secara permanen, atau nonaktifkan otomatis jika akun memiliki riwayat transaksi/audit operasional.
              </p>
            </div>
            <Button
              type="button"
              variant="destructive"
              onClick={() => setShowDeleteDialog(true)}
              disabled={
                currentUser?.user_id === user?.user_id ||
                user?.user_code === "USR-000" ||
                user?.role_id === 1 ||
                user?.username === "admin"
              }
              className="gap-1.5 text-xs cursor-pointer shrink-0 disabled:opacity-40"
              title={
                currentUser?.user_id === user?.user_id
                  ? "Tidak dapat menghapus akun sendiri"
                  : user?.user_code === "USR-000" || user?.role_id === 1
                  ? "Akun Administrator utama tidak dapat dihapus"
                  : "Hapus Pengguna"
              }
            >
              <Trash className="size-4" /> Hapus Pengguna
            </Button>
          </div>
        </CardContent>
      </Card>

      <CancelConfirmDialog
        open={showCancelDialog}
        onOpenChange={setShowCancelDialog}
        onConfirm={() => router.push("/users")}
      />

      <ResetPasswordDialog
        open={showResetPassword}
        onOpenChange={setShowResetPassword}
        user={user}
      />

      <DeleteUserDialog
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        user={user}
        onSuccess={() => router.push("/users")}
      />
    </div>
  )
}
