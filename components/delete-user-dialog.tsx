"use client"

import { Trash, WarningCircle } from "@phosphor-icons/react"
import { useState } from "react"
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
import { Spinner } from "@/components/ui/spinner"
import { ApiError, deleteUser, type BackofficeUser } from "@/lib/api-client"

type DeleteUserDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: BackofficeUser | null
  onSuccess: () => void
}

export function DeleteUserDialog({ open, onOpenChange, user, onSuccess }: DeleteUserDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false)

  if (!user) return null

  async function handleDelete() {
    if (!user) return
    setIsDeleting(true)
    try {
      await deleteUser(user.user_id)
      toast.success(`Pengguna @${user.username} berhasil dihapus dari sistem.`)
      onOpenChange(false)
      onSuccess()
    } catch (err) {
      if (err instanceof ApiError) {
        // Jika server mengembalikan 409 Conflict karena data historis ada, akun telah dinonaktifkan
        if (err.code === 409) {
          toast.warning(err.message, { duration: 6000 })
          onOpenChange(false)
          onSuccess()
          return
        }
        toast.error(err.message)
      } else {
        toast.error("Gagal menghapus pengguna.")
      }
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader className="flex flex-row items-start gap-3">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive dark:bg-destructive/20">
            <Trash className="size-5" weight="duotone" />
          </div>
          <div className="space-y-1">
            <DialogTitle>Hapus Pengguna?</DialogTitle>
            <DialogDescription>
              Apakah Anda yakin ingin menghapus akun{" "}
              <strong className="text-foreground font-mono">@{user.username}</strong> ({user.user_name})?
            </DialogDescription>
          </div>
        </DialogHeader>

        <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-400 flex items-start gap-2">
          <WarningCircle className="size-4 shrink-0 mt-0.5" weight="fill" />
          <div>
            Jika pengguna sudah memiliki riwayat transaksi operasional, akun akan dinonaktifkan otomatis demi integritas data dan riwayat audit.
          </div>
        </div>

        <DialogFooter className="gap-2 sm:gap-3 pt-2">
          <Button variant="outline" type="button" onClick={() => onOpenChange(false)} disabled={isDeleting}>
            Batal
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={isDeleting}
            className="gap-2"
          >
            {isDeleting ? (
              <>
                <Spinner className="size-4" /> Menghapus...
              </>
            ) : (
              <>
                <Trash className="size-4" /> Ya, Hapus Pengguna
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
