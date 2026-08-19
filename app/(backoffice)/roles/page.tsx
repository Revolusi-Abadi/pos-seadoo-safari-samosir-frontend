"use client"

import {
  ArrowClockwise,
  Check,
  Key,
  LockSimple,
  ShieldCheck,
  WarningCircle,
  X,
} from "@phosphor-icons/react"
import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  ApiError,
  getRoles,
  type Role,
} from "@/lib/api-client"
import { metricCardClass, sectionCardClass, sectionHeroClass } from "@/lib/ui-style"
import { cn } from "@/lib/utils"

const allPermissionCategories = [
  {
    category: "Transaksi & POS",
    perms: [
      { key: "BOOKING_VIEW", label: "Lihat Jadwal & Reservasi" },
      { key: "BOOKING_MANAGE", label: "Buat & Ubah Reservasi" },
      { key: "ORDER_VIEW", label: "Lihat Rental Order/POS" },
      { key: "ORDER_MANAGE", label: "Input Transaksi Kasir" },
      { key: "PAYMENT_VIEW", label: "Lihat Riwayat Pembayaran" },
      { key: "PAYMENT_MANAGE", label: "Proses Pembayaran & Cetak Struk" },
      { key: "AUTH_VOID", label: "Otorisasi Void / Refund Transaksi" },
      { key: "AUTH_EXTENSION", label: "Otorisasi Perpanjangan Sewa" },
    ],
  },
  {
    category: "Operasional Armada & Lapangan",
    perms: [
      { key: "OPERATION_VIEW", label: "Lihat Status Armada & Timetable" },
      { key: "OPERATION_EXECUTE", label: "Start Rental & Finish Check-in/out" },
      { key: "FUEL_VIEW", label: "Lihat Transaksi Pengisian BBM" },
      { key: "FUEL_MANAGE", label: "Input Transaksi Konsumsi BBM" },
    ],
  },
  {
    category: "Master Data & Administrasi",
    perms: [
      { key: "CUSTOMER_VIEW", label: "Lihat Data Pelanggan" },
      { key: "CUSTOMER_MANAGE", label: "Kelola Master Pelanggan" },
      { key: "MASTER_MANAGE", label: "Kelola Master Jetski, Outlet, & Equipment" },
      { key: "USER_MANAGE", label: "Kelola Akun Operator & Pengguna" },
      { key: "REPORT_VIEW", label: "Akses Dashboard KPI & Rekapan Laporan" },
    ],
  },
]

export default function RolesPage() {
  const [roles, setRoles] = useState<Role[]>([])
  const [selectedRoleId, setSelectedRoleId] = useState<number | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  function loadData() {
    setIsLoading(true)
    setError(null)

    getRoles()
      .then((data) => {
        setRoles(data)
        if (data.length > 0 && !selectedRoleId) {
          setSelectedRoleId(data[0].role_id)
        }
        toast.success("Data role & permission berhasil dimuat.")
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat data role dari API."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  useEffect(() => {
    getRoles()
      .then((data) => {
        setRoles(data)
        if (data.length > 0) {
          setSelectedRoleId(data[0].role_id)
        }
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat data role dari API."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }, [])

  const selectedRole = useMemo(() => {
    return roles.find((r) => r.role_id === selectedRoleId) ?? roles[0] ?? null
  }, [roles, selectedRoleId])

  const activePermissions = useMemo(() => {
    if (!selectedRole?.permissions) return new Set<string>()
    return new Set(selectedRole.permissions.map((p) => p.permission_code))
  }, [selectedRole])

  const totalDistinctPermissions = 17

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className={sectionHeroClass}>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">MASTER DATA</p>
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Role & Hak Akses</h1>
            <p className="text-muted-foreground">
              Kelola matriks wewenang keamanan berbasis Role-Based Access Control (RBAC) untuk seluruh staf operasional.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={loadData}
              disabled={isLoading}
              className="gap-1.5"
            >
              <ArrowClockwise className={cn("size-4", isLoading && "animate-spin")} />
              Segarkan Data
            </Button>
          </div>
        </div>
      </div>

      {error ? (
        <Alert variant="destructive">
          <WarningCircle className="size-5" weight="fill" />
          <AlertTitle>Gagal Memuat Data Role</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className={metricCardClass}>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total Role Terdaftar</p>
              <h3 className="mt-1 text-2xl font-bold text-foreground">
                {isLoading ? "..." : roles.length}
              </h3>
              <p className="mt-1 text-[11px] text-muted-foreground">Tingkatan wewenang sistem</p>
            </div>
            <div className="flex size-11 items-center justify-center rounded-xl bg-orange-500/10 text-orange-500">
              <ShieldCheck className="size-6" weight="duotone" />
            </div>
          </CardContent>
        </Card>

        <Card className={metricCardClass}>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Hak Akses Granular</p>
              <h3 className="mt-1 text-2xl font-bold text-foreground">{totalDistinctPermissions}</h3>
              <p className="mt-1 text-[11px] text-muted-foreground">Permissions keys</p>
            </div>
            <div className="flex size-11 items-center justify-center rounded-xl bg-sky-500/10 text-sky-500">
              <Key className="size-6" weight="duotone" />
            </div>
          </CardContent>
        </Card>

        <Card className={metricCardClass}>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Enforcement Keamanan</p>
              <h3 className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">JWT Strict</h3>
              <p className="mt-1 text-[11px] text-muted-foreground">Checked in API & UI Gate</p>
            </div>
            <div className="flex size-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
              <LockSimple className="size-6" weight="duotone" />
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Roles List */}
        <div className="lg:col-span-5 space-y-3">
          <h3 className="text-sm font-semibold tracking-wider text-muted-foreground uppercase">
            Pilih Tingkat Role
          </h3>
          <div className="space-y-3">
            {isLoading && roles.length === 0 ? (
              <p className="text-sm text-muted-foreground">Memuat daftar role...</p>
            ) : (
              roles.map((role) => {
                const isSelected = selectedRole?.role_id === role.role_id
                const permsCount = role.permissions?.length ?? 0
                return (
                  <div
                    key={role.role_id}
                    onClick={() => setSelectedRoleId(role.role_id)}
                    className={cn(
                      "cursor-pointer rounded-2xl border p-5 transition-all duration-200",
                      isSelected
                        ? "border-orange-500 bg-orange-500/5 ring-2 ring-orange-500/20 shadow-sm"
                        : "border-border bg-card hover:border-border/80 hover:bg-muted/30"
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <span
                          className={cn(
                            "flex size-8 items-center justify-center rounded-lg font-mono text-xs font-bold",
                            isSelected
                              ? "bg-orange-500 text-white"
                              : "bg-muted text-foreground"
                          )}
                        >
                          {role.role_code}
                        </span>
                        <div>
                          <h4 className="font-semibold text-foreground">{role.role_name}</h4>
                          <p className="text-xs text-muted-foreground">
                            {permsCount} Permission Aktif
                          </p>
                        </div>
                      </div>
                      <span className={cn(
                        "rounded-md px-2 py-0.5 text-[11px] font-medium",
                        role.is_active ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" : "bg-muted text-muted-foreground"
                      )}>
                        {role.is_active ? "Aktif" : "Nonaktif"}
                      </span>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>

        {/* Permission Matrix for Selected Role */}
        <div className="lg:col-span-7">
          <Card className={sectionCardClass}>
            <CardHeader className="border-b border-border/80">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-semibold text-foreground">
                    Matriks Hak Akses: {selectedRole?.role_name ?? "Pilih Role"}
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">
                    Memiliki {activePermissions.size} dari {totalDistinctPermissions} hak akses yang aktif.
                  </p>
                </div>
                {selectedRole ? (
                  <span className="rounded-full bg-orange-500/10 px-3 py-1 font-mono text-xs font-semibold text-orange-600 dark:text-orange-400">
                    {selectedRole.role_code}
                  </span>
                ) : null}
              </div>
            </CardHeader>

            <CardContent className="space-y-6 pt-5">
              {allPermissionCategories.map((category) => (
                <div key={category.category} className="space-y-3">
                  <h4 className="border-b border-border/60 pb-1 text-xs font-bold tracking-wider text-muted-foreground uppercase">
                    {category.category}
                  </h4>
                  <div className="space-y-2">
                    {category.perms.map((perm) => {
                      const hasPerm = activePermissions.has(perm.key)
                      return (
                        <div
                          key={perm.key}
                          className="flex items-center justify-between rounded-lg border border-border/50 bg-muted/20 px-3 py-2 text-sm"
                        >
                          <div>
                            <p className="font-medium text-foreground">{perm.label}</p>
                            <p className="font-mono text-[11px] text-muted-foreground">{perm.key}</p>
                          </div>
                          <div>
                            {hasPerm ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                                <Check className="size-3.5" weight="bold" /> Diizinkan
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                                <X className="size-3.5" /> Ditolak
                              </span>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
