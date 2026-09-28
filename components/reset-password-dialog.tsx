"use client"

import { Eye, EyeSlash, Key } from "@phosphor-icons/react"
import { useState, type FormEvent } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { ApiError, resetUserPassword, type BackofficeUser } from "@/lib/api-client"

type ResetPasswordDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: BackofficeUser | null
}

export function ResetPasswordDialog({ open, onOpenChange, user }: ResetPasswordDialogProps) {
  const [newPassword, setNewPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")

  const [showNew, setShowNew] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)

  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function resetState() {
    setNewPassword("")
    setConfirmPassword("")
    setShowNew(false)
    setShowConfirm(false)
    setError(null)
    setIsSubmitting(false)
  }

  function handleClose() {
    resetState()
    onOpenChange(false)
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!user) return
    setError(null)

    if (!newPassword || newPassword.length < 6) {
      setError("Password baru minimal 6 karakter.")
      return
    }

    if (newPassword !== confirmPassword) {
      setError("Konfirmasi password baru tidak cocok.")
      return
    }

    setIsSubmitting(true)
    try {
      await resetUserPassword(user.user_id, newPassword)
      toast.success(`Password untuk pengguna @${user.username} berhasil di-reset!`)
      handleClose()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal mereset password pengguna."
      setError(msg)
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-md">
        <DialogHeader className="flex flex-row items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/10 text-amber-600 dark:bg-amber-500/20 dark:text-amber-400">
            <Key className="size-5" weight="duotone" />
          </div>
          <div className="space-y-1">
            <DialogTitle>Reset Password Pengguna</DialogTitle>
            <DialogDescription>
              Atur ulang password untuk akun{" "}
              <strong className="text-foreground font-mono">@{user?.username}</strong> ({user?.user_name}).
            </DialogDescription>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 pt-2">
          {error && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
              {error}
            </div>
          )}

          <FieldGroup className="space-y-3">
            <Field>
              <FieldLabel htmlFor="admin_new_password">Password Baru (min. 6 karakter)</FieldLabel>
              <div className="relative">
                <Input
                  id="admin_new_password"
                  name="new_password"
                  type={showNew ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Masukkan password baru untuk user"
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowNew(!showNew)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                  tabIndex={-1}
                >
                  {showNew ? <EyeSlash className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </Field>

            <Field>
              <FieldLabel htmlFor="admin_confirm_password">Konfirmasi Password Baru</FieldLabel>
              <div className="relative">
                <Input
                  id="admin_confirm_password"
                  name="confirm_password"
                  type={showConfirm ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi password baru di atas"
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirm(!showConfirm)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                  tabIndex={-1}
                >
                  {showConfirm ? <EyeSlash className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </Field>
          </FieldGroup>

          <DialogFooter className="gap-2 sm:gap-3 pt-2">
            <Button variant="outline" type="button" onClick={handleClose} disabled={isSubmitting}>
              Batal
            </Button>
            <Button type="submit" disabled={isSubmitting} className="gap-2">
              {isSubmitting ? (
                <>
                  <Spinner className="size-4" /> Memproses...
                </>
              ) : (
                <>
                  <Key className="size-4" /> Simpan Password
                </>
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
