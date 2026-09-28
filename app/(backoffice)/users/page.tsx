"use client"

import {
  ArrowClockwise,
  CreditCard,
  CurrencyCircleDollar,
  Key,
  PencilSimple,
  Plus,
  ShieldCheck,
  Trash,
  UserGear,
  Waves,
} from "@phosphor-icons/react"
import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { ColumnDef, DataTable } from "@/components/ui/data-table"
import { DeleteUserDialog } from "@/components/delete-user-dialog"
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
import { ResetPasswordDialog } from "@/components/reset-password-dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { StatusBadge } from "@/components/ui/status-badge"
import { useSessionUser } from "@/hooks/use-session-user"
import { ApiError, getUsers, type BackofficeUser } from "@/lib/api-client"
import { sectionHeroClass } from "@/lib/ui-style"
import { cn } from "@/lib/utils"

const roleFilterOptions = [
  { value: "ALL", label: "Semua Role" },
  { value: "1", label: "Administrator" },
  { value: "2", label: "Supervisor" },
  { value: "3", label: "Kasir" },
  { value: "4", label: "Operator Lapangan" },
  { value: "5", label: "Finance" },
] as const

function getRoleLabel(roleId: number) {
  switch (roleId) {
    case 1:
      return "Administrator"
    case 2:
      return "Supervisor"
    case 3:
      return "Kasir"
    case 4:
      return "Operator Lapangan"
    case 5:
      return "Finance"
    default:
      return `Role #${roleId}`
  }
}

export default function UsersPage() {
  const currentUser = useSessionUser()
  const [users, setUsers] = useState<BackofficeUser[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [roleFilter, setRoleFilter] = useState<(typeof roleFilterOptions)[number]["value"]>("ALL")
  const [resetTargetUser, setResetTargetUser] = useState<BackofficeUser | null>(null)
  const [deleteTargetUser, setDeleteTargetUser] = useState<BackofficeUser | null>(null)

  function loadData(isManual = false) {
    setIsLoading(true)
    getUsers()
      .then((data) => {
        setUsers(data)
        if (isManual) {
          toast.success("Data pengguna berhasil diperbarui.")
        }
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat pengguna."
        toast.error(msg)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  useEffect(() => {
    loadData()
  }, [])

  // Calculate Metric Counts
  const counts = useMemo(() => {
    const total = users.length
    const admin = users.filter((u) => u.role_id === 1).length
    const spv = users.filter((u) => u.role_id === 2).length
    const kasir = users.filter((u) => u.role_id === 3).length
    const opr = users.filter((u) => u.role_id === 4).length
    const finance = users.filter((u) => u.role_id === 5).length
    return { total, admin, spv, kasir, opr, finance }
  }, [users])

  const filteredUsers = useMemo(() => {
    if (roleFilter === "ALL") return users
    return users.filter((user) => String(user.role_id) === roleFilter)
  }, [users, roleFilter])

  const columns: ColumnDef<BackofficeUser>[] = [
    {
      key: "user_code",
      header: "Kode Pengguna",
      accessorKey: "user_code",
      sortable: true,
      className: "font-semibold text-primary font-mono",
    },
    {
      key: "user_name",
      header: "Nama Lengkap",
      accessorKey: "user_name",
      sortable: true,
      className: "font-medium text-foreground",
    },
    {
      key: "username",
      header: "Username",
      accessorKey: "username",
      sortable: true,
    },
    {
      key: "role_id",
      header: "Role Akses",
      sortable: true,
      cell: (u) => (
        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-muted text-foreground">
          {getRoleLabel(u.role_id)}
        </span>
      ),
    },
    {
      key: "is_active",
      header: "Status",
      align: "center",
      cell: (u) => <StatusBadge active={u.is_active} />,
    },
    {
      key: "action",
      header: "Aksi",
      align: "center",
      cell: (u) => {
        const isSelf = currentUser?.user_id === u.user_id
        const isSuperAdmin = u.user_code === "USR-000" || u.role_id === 1 || u.username === "admin"

        return (
          <div className="flex items-center justify-center gap-1.5">
            <Button
              size="sm"
              variant="outline"
              render={<Link href={`/users/${u.user_id}/edit`} />}
              className="h-8 gap-1 px-2.5 text-xs text-muted-foreground hover:text-foreground"
              title="Edit Data Pengguna"
            >
              <PencilSimple className="size-3.5" /> Edit
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => setResetTargetUser(u)}
              className="h-8 gap-1 px-2 text-xs text-amber-600 hover:text-amber-700 hover:bg-amber-500/10 dark:text-amber-400 cursor-pointer"
              title="Reset Password Pengguna"
            >
              <Key className="size-3.5" /> Reset
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => setDeleteTargetUser(u)}
              disabled={isSelf || isSuperAdmin}
              className="h-8 gap-1 px-2 text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-500/10 dark:text-rose-400 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
              title={
                isSelf
                  ? "Tidak dapat menghapus akun sendiri"
                  : isSuperAdmin
                  ? "Akun Administrator utama tidak dapat dihapus"
                  : "Hapus Pengguna"
              }
            >
              <Trash className="size-3.5" /> Hapus
            </Button>
          </div>
        )
      },
    },
  ]

  return (
    <div className="space-y-6">
      <div className={sectionHeroClass}>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-primary uppercase">
              MASTER DATA
            </p>
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Pengguna</h1>
            <p className="text-muted-foreground">
              Kelola akun staf, hak akses, dan perizinan sistem POS Seadoo Safari Samosir.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadData(true)}
              disabled={isLoading}
              className="gap-1.5"
            >
              <ArrowClockwise className={cn("size-4", isLoading && "animate-spin")} />
              Segarkan Data
            </Button>
          </div>
        </div>
      </div>

      <MetricCardGrid cols={5}>
        <MetricCard
          title="Administrator"
          value={counts.admin}
          description="Akses penuh sistem"
          tone="orange"
          icon={<ShieldCheck className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Supervisor"
          value={counts.spv}
          description="Otorisasi & pengawas"
          tone="sky"
          icon={<Key className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Kasir / Front Desk"
          value={counts.kasir}
          description="POS & transaksi kasir"
          tone="emerald"
          icon={<CreditCard className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Finance"
          value={counts.finance}
          description="Laporan & otorisasi"
          tone="rose"
          icon={<CurrencyCircleDollar className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Operator Lapangan"
          value={counts.opr}
          description="Check-in/out armada"
          tone="amber"
          icon={<Waves className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
      </MetricCardGrid>

      <DataTable
        title="Daftar Pengguna"
        icon={<UserGear className="size-5 text-primary" />}
        columns={columns}
        data={filteredUsers}
        isLoading={isLoading}
        searchPlaceholder="Cari nama, kode, atau username..."
        filters={[
          {
            key: "role",
            label: "Role Pengguna",
            value: roleFilter,
            onChange: (val) => setRoleFilter(val as (typeof roleFilterOptions)[number]["value"]),
            options: roleFilterOptions.map((opt) => ({
              label: opt.label,
              value: opt.value,
              badgeCount:
                opt.value === "ALL"
                  ? users.length
                  : users.filter((u) => String(u.role_id) === opt.value).length,
            })),
          },
        ]}
        onResetFilters={roleFilter !== "ALL" ? () => setRoleFilter("ALL") : undefined}
        actionSlot={
          <Button render={<Link href="/users/create" />}>
            <Plus className="size-4" /> Tambah Pengguna
          </Button>
        }
      />

      <ResetPasswordDialog
        open={!!resetTargetUser}
        onOpenChange={(open) => {
          if (!open) setResetTargetUser(null)
        }}
        user={resetTargetUser}
      />

      <DeleteUserDialog
        open={!!deleteTargetUser}
        onOpenChange={(open) => {
          if (!open) setDeleteTargetUser(null)
        }}
        user={deleteTargetUser}
        onSuccess={() => loadData()}
      />
    </div>
  )
}
