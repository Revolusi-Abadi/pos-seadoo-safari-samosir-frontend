"use client"

import {
  Check,
  Info,
  Key,
  LockSimple,
  ShieldCheck,
  X,
} from "@phosphor-icons/react"
import { useState } from "react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { metricCardClass, sectionCardClass, sectionHeroClass } from "@/lib/ui-style"
import { cn } from "@/lib/utils"

type RoleRow = {
  role_id: number
  role_code: string
  role_name: string
  description: string
  total_users: number
  is_system: boolean
  permissions: string[]
}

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

const rolesData: RoleRow[] = [
  {
    role_id: 1,
    role_code: "ADMIN",
    role_name: "Super Administrator",
    description: "Akses penuh ke seluruh konfigurasi master, pembatalan void, audit log, dan laporan keuangan.",
    total_users: 2,
    is_system: true,
    permissions: [
      "BOOKING_VIEW",
      "BOOKING_MANAGE",
      "ORDER_VIEW",
      "ORDER_MANAGE",
      "PAYMENT_VIEW",
      "PAYMENT_MANAGE",
      "AUTH_VOID",
      "AUTH_EXTENSION",
      "OPERATION_VIEW",
      "OPERATION_EXECUTE",
      "FUEL_VIEW",
      "FUEL_MANAGE",
      "CUSTOMER_VIEW",
      "CUSTOMER_MANAGE",
      "MASTER_MANAGE",
      "USER_MANAGE",
      "REPORT_VIEW",
    ],
  },
  {
    role_id: 2,
    role_code: "SPV",
    role_name: "Supervisor Outlet",
    description: "Pengawas operasional outlet, otorisasi perpanjangan, void/refund kasir, dan rekapan harian.",
    total_users: 3,
    is_system: false,
    permissions: [
      "BOOKING_VIEW",
      "BOOKING_MANAGE",
      "ORDER_VIEW",
      "ORDER_MANAGE",
      "PAYMENT_VIEW",
      "PAYMENT_MANAGE",
      "AUTH_VOID",
      "AUTH_EXTENSION",
      "OPERATION_VIEW",
      "OPERATION_EXECUTE",
      "FUEL_VIEW",
      "FUEL_MANAGE",
      "CUSTOMER_VIEW",
      "CUSTOMER_MANAGE",
      "REPORT_VIEW",
    ],
  },
  {
    role_id: 3,
    role_code: "KASIR",
    role_name: "Kasir / Front Desk",
    description: "Menangani pembuatan booking, registrasi pelanggan, pembayaran POS, dan cetak invoice/struk.",
    total_users: 4,
    is_system: false,
    permissions: [
      "BOOKING_VIEW",
      "BOOKING_MANAGE",
      "ORDER_VIEW",
      "ORDER_MANAGE",
      "PAYMENT_VIEW",
      "PAYMENT_MANAGE",
      "OPERATION_VIEW",
      "CUSTOMER_VIEW",
      "CUSTOMER_MANAGE",
    ],
  },
  {
    role_id: 4,
    role_code: "OPR",
    role_name: "Operator / Teknisi Lapangan",
    description: "Mengelola pelepasan jetski (start), check-in selesai sewa, inspeksi fisik, dan pengisian BBM.",
    total_users: 5,
    is_system: false,
    permissions: [
      "OPERATION_VIEW",
      "OPERATION_EXECUTE",
      "FUEL_VIEW",
      "FUEL_MANAGE",
    ],
  },
]

export default function RolesPage() {
  const [selectedRole, setSelectedRole] = useState<RoleRow>(rolesData[0])

  return (
    <div className="space-y-6">
      {/* REST API Status Alert */}
      <Alert variant="info" className="border-sky-500/30 bg-sky-500/10 text-sky-950 dark:text-sky-200">
        <Info className="size-5 text-sky-600 dark:text-sky-400" />
        <div>
          <AlertTitle className="font-semibold text-sky-900 dark:text-sky-100">
            Status Integrasi API: Mock Data Mode
          </AlertTitle>
          <AlertDescription className="text-sky-800 dark:text-sky-300">
            REST API untuk Master Role & Matriks Permission (<code className="font-mono text-xs">/api/backoffice/roles</code>) belum disediakan oleh backend Golang. Halaman ini menyajikan matriks role berdasarkan Dokumen Spesifikasi Teknis TSD v0.1 (Section 3.3).
          </AlertDescription>
        </div>
      </Alert>

      {/* Hero Header */}
      <div className={sectionHeroClass}>
        <div>
          <p className="text-xs font-semibold tracking-[0.16em] text-orange-500">MASTER DATA</p>
          <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Role & Hak Akses</h1>
          <p className="text-muted-foreground">
            Kelola matriks wewenang keamanan berbasis Role-Based Access Control (RBAC) untuk seluruh staf operasional.
          </p>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Card className={metricCardClass}>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total Role Terdaftar</p>
              <h3 className="mt-1 text-2xl font-bold text-foreground">{rolesData.length}</h3>
              <p className="mt-1 text-[11px] text-muted-foreground">Tingkatan wewenang</p>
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
              <h3 className="mt-1 text-2xl font-bold text-foreground">17</h3>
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
              <p className="mt-1 text-[11px] text-muted-foreground">Checked in API & UI</p>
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
            {rolesData.map((role) => {
              const isSelected = selectedRole.role_id === role.role_id
              return (
                <div
                  key={role.role_id}
                  onClick={() => setSelectedRole(role)}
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
                        <p className="text-xs text-muted-foreground">{role.total_users} Pengguna Aktif</p>
                      </div>
                    </div>
                    {role.is_system && (
                      <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
                        Sistem
                      </span>
                    )}
                  </div>
                  <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                    {role.description}
                  </p>
                </div>
              )
            })}
          </div>
        </div>

        {/* Permission Matrix for Selected Role */}
        <div className="lg:col-span-7">
          <Card className={sectionCardClass}>
            <CardHeader className="border-b border-border/80">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-lg font-semibold text-foreground">
                    Matriks Hak Akses: {selectedRole.role_name}
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">
                    Memiliki {selectedRole.permissions.length} dari 17 hak akses yang aktif.
                  </p>
                </div>
                <span className="rounded-full bg-orange-500/10 px-3 py-1 font-mono text-xs font-semibold text-orange-600 dark:text-orange-400">
                  {selectedRole.role_code}
                </span>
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
                      const hasPerm = selectedRole.permissions.includes(perm.key)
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
