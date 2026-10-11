"use client"

import {
  ArrowClockwise,
  CheckCircle,
  CreditCard,
  PencilSimple,
  Plus,
  Wallet,
  WarningCircle,
  XCircle,
} from "@phosphor-icons/react"
import { useEffect, useMemo, useState, FormEvent } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { ColumnDef, DataTable } from "@/components/ui/data-table"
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
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
import { PermissionGate } from "@/components/permission-gate"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import { StatusBadge } from "@/components/ui/status-badge"
import { Switch } from "@/components/ui/switch"
import {
  ApiError,
  createPaymentMethod,
  getPaymentMethods,
  updatePaymentMethod,
  type PaymentMethod,
} from "@/lib/api-client"
import { sectionHeroClass } from "@/lib/ui-style"
import { cn } from "@/lib/utils"

const statusOptions = [
  { value: "ALL", label: "Semua Status" },
  { value: "ACTIVE", label: "Aktif" },
  { value: "INACTIVE", label: "Nonaktif" },
] as const

export default function PaymentMethodsPage() {
  const [methods, setMethods] = useState<PaymentMethod[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<(typeof statusOptions)[number]["value"]>("ALL")

  // Create Modal State
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [newCode, setNewCode] = useState("")
  const [newName, setNewName] = useState("")
  const [newFeePercentage, setNewFeePercentage] = useState("0")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)

  // Edit Modal State
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [editingMethod, setEditingMethod] = useState<PaymentMethod | null>(null)
  const [editCode, setEditCode] = useState("")
  const [editName, setEditName] = useState("")
  const [editFeePercentage, setEditFeePercentage] = useState("0")
  const [editIsActive, setEditIsActive] = useState(true)
  const [isEditSubmitting, setIsEditSubmitting] = useState(false)
  const [editError, setEditError] = useState<string | null>(null)

  function loadData(isManual = false) {
    setIsLoading(true)
    setError(null)

    getPaymentMethods()
      .then((data) => {
        setMethods(data)
        if (isManual) {
          toast.success("Data metode pembayaran berhasil diperbarui.")
        }
      })
      .catch((requestError) => {
        const msg = requestError instanceof ApiError ? requestError.message : "Gagal memuat metode pembayaran."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => setIsLoading(false))
  }

  useEffect(() => {
    loadData()
  }, [])

  const summary = useMemo(() => {
    const total = methods.length
    const active = methods.filter((m) => m.is_active).length
    const inactive = methods.filter((m) => !m.is_active).length
    return { total, active, inactive }
  }, [methods])

  const filteredMethods = useMemo(() => {
    if (statusFilter === "ALL") return methods
    if (statusFilter === "ACTIVE") return methods.filter((m) => m.is_active)
    return methods.filter((m) => !m.is_active)
  }, [methods, statusFilter])

  const columns: ColumnDef<PaymentMethod>[] = [
    {
      key: "payment_method_code",
      header: "Kode Metode",
      accessorKey: "payment_method_code",
      sortable: true,
      className: "font-semibold text-orange-600 dark:text-orange-400 font-mono",
    },
    {
      key: "payment_method_name",
      header: "Nama Channel / Bank",
      accessorKey: "payment_method_name",
      sortable: true,
      className: "font-medium text-foreground",
    },
    {
      key: "fee_percentage",
      header: "Biaya MDR / Admin",
      accessorKey: "fee_percentage",
      sortable: true,
      align: "center",
      className: "text-center font-mono text-xs font-semibold whitespace-nowrap",
      cell: (m) => {
        const fee = Number(m.fee_percentage || 0)
        if (fee <= 0) {
          return (
            <span className="text-muted-foreground font-normal">
              0% (Gratis)
            </span>
          )
        }
        return (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold font-mono bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
            +{fee.toLocaleString("id-ID", { maximumFractionDigits: 2 })}%
          </span>
        )
      },
    },
    {
      key: "created_at",
      header: "Didaftarkan Pada",
      sortable: true,
      className: "text-muted-foreground font-mono text-xs",
      cell: (m) => (m.created_at ? new Date(m.created_at).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }) : "-"),
    },
    {
      key: "is_active",
      header: "Status Kasir",
      align: "center",
      cell: (m) => <StatusBadge active={m.is_active} />,
    },
    {
      key: "action",
      header: "Aksi",
      align: "center",
      cell: (m) => (
        <PermissionGate permission="PAYMENT_MANAGE">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setEditingMethod(m)
              setEditCode(m.payment_method_code)
              setEditName(m.payment_method_name)
              setEditFeePercentage(String(m.fee_percentage ?? 0))
              setEditIsActive(m.is_active !== false)
              setEditError(null)
              setEditModalOpen(true)
            }}
            className="h-8 gap-1 px-2.5 text-xs text-muted-foreground hover:text-foreground font-semibold"
          >
            <PencilSimple className="size-3.5" /> Edit
          </Button>
        </PermissionGate>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className={sectionHeroClass}>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">
              MASTER DATA
            </p>
            <h1 className="mt-1 font-heading text-3xl font-semibold text-foreground md:text-4xl">
              Metode Pembayaran
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Kelola kanal dan metode pembayaran yang diterima dalam transaksi reservasi dan kasir.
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
            <PermissionGate permission="PAYMENT_MANAGE">
              <Button
                size="sm"
                onClick={() => {
                  setNewCode("")
                  setNewName("")
                  setNewFeePercentage("0")
                  setCreateError(null)
                  setCreateModalOpen(true)
                }}
                className="bg-orange-500 hover:bg-orange-600 text-white gap-1.5 shadow-xs font-semibold"
              >
                <Plus className="size-4" />
                Tambah Metode
              </Button>
            </PermissionGate>
          </div>
        </div>
      </div>

      {error ? (
        <Alert variant="destructive">
          <WarningCircle className="size-5" weight="fill" />
          <AlertTitle>Gagal Memuat Metode Pembayaran</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* Summary Metric Cards */}
      <MetricCardGrid cols={3}>
        <MetricCard
          title="Total Kanal Pembayaran"
          value={summary.total}
          description="Metode terdaftar di sistem"
          tone="orange"
          icon={<Wallet className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Metode Aktif"
          value={summary.active}
          description="Dapat digunakan saat checkout"
          tone="emerald"
          icon={<CheckCircle className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Metode Nonaktif"
          value={summary.inactive}
          description="Dinonaktifkan sementara"
          tone="neutral"
          icon={<XCircle className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
      </MetricCardGrid>

      <DataTable
        title="Daftar Metode Pembayaran"
        icon={<CreditCard className="size-5 text-orange-500" />}
        columns={columns}
        data={filteredMethods}
        isLoading={isLoading}
        searchPlaceholder="Cari kode atau nama metode pembayaran..."
        filters={[
          {
            key: "status",
            label: "Status Metode",
            value: statusFilter,
            onChange: (val) => setStatusFilter(val as (typeof statusOptions)[number]["value"]),
            options: statusOptions.map((opt) => ({
              label: opt.label,
              value: opt.value,
              badgeCount:
                opt.value === "ALL"
                  ? methods.length
                  : methods.filter((m) => (opt.value === "ACTIVE" ? m.is_active : !m.is_active)).length,
            })),
          },
        ]}
        onResetFilters={statusFilter !== "ALL" ? () => setStatusFilter("ALL") : undefined}
      />

      {/* MODAL TAMBAH METODE PEMBAYARAN */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Tambah Metode Pembayaran</DialogTitle>
            <DialogDescription>
              Daftarkan kanal atau saluran pembayaran baru untuk kasir & reservasi.
            </DialogDescription>
          </DialogHeader>

          {createError ? (
            <Alert variant="destructive">
              <WarningCircle className="size-4" weight="fill" />
              <AlertDescription>{createError}</AlertDescription>
            </Alert>
          ) : null}

          <form
            onSubmit={async (e: FormEvent<HTMLFormElement>) => {
              e.preventDefault()
              setCreateError(null)

              if (!newName.trim()) {
                const msg = "Nama metode pembayaran wajib diisi."
                setCreateError(msg)
                toast.error(msg)
                return
              }

              setIsSubmitting(true)
              try {
                const created = await createPaymentMethod({
                  payment_method_code: newCode.trim().toUpperCase() || undefined,
                  payment_method_name: newName.trim(),
                  fee_percentage: Number(newFeePercentage) || 0,
                })
                toast.success(`Metode pembayaran ${created.payment_method_name} (${created.payment_method_code}) berhasil ditambahkan!`)
                setCreateModalOpen(false)
                loadData()
              } catch (err) {
                const msg = err instanceof ApiError ? err.message : "Gagal menambahkan metode pembayaran."
                setCreateError(msg)
                toast.error(msg)
              } finally {
                setIsSubmitting(false)
              }
            }}
            className="space-y-4 pt-2"
          >
            <Field>
              <FieldLabel htmlFor="new_payment_method_code">
                Kode Metode (Opsional)
              </FieldLabel>
              <Input
                id="new_payment_method_code"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                placeholder="contoh: QRIS_BCA, TF_BRI (Otomatis jika kosong)"
                className="font-mono uppercase text-xs"
              />
              <p className="text-[11px] text-muted-foreground mt-1">
                Kosongkan jika ingin dibuatkan kode otomatis oleh sistem (misal: PM004).
              </p>
            </Field>

            <Field>
              <FieldLabel htmlFor="new_payment_method_name">
                Nama Metode / Bank / E-Wallet <span className="text-rose-500">*</span>
              </FieldLabel>
              <Input
                id="new_payment_method_name"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="contoh: Transfer Mandiri, QRIS ShopeePay"
                className="text-xs"
                required
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="new_fee_percentage">
                Biaya MDR / Admin (%)
              </FieldLabel>
              <Input
                id="new_fee_percentage"
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={newFeePercentage}
                onChange={(e) => setNewFeePercentage(e.target.value)}
                placeholder="0 (misal: 1.5 untuk 1,5%, 0.3 untuk QRIS)"
                className="font-mono text-xs"
              />
              <p className="text-[11px] text-muted-foreground mt-1">
                Persentase biaya admin/MDR yang ditambahkan otomatis ke tagihan saat metode ini dipilih kasir.
              </p>
            </Field>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setCreateModalOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting} className="bg-orange-500 hover:bg-orange-600 text-white gap-1.5">
                {isSubmitting ? <Spinner className="size-4" /> : <Plus className="size-4" />}
                Simpan Metode
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL EDIT METODE PEMBAYARAN */}
      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Metode Pembayaran</DialogTitle>
            <DialogDescription>
              Perbarui kode, nama saluran pembayaran, atau status aktif kasir.
            </DialogDescription>
          </DialogHeader>

          {editError ? (
            <Alert variant="destructive">
              <WarningCircle className="size-4" weight="fill" />
              <AlertDescription>{editError}</AlertDescription>
            </Alert>
          ) : null}

          <form
            onSubmit={async (e: FormEvent<HTMLFormElement>) => {
              e.preventDefault()
              if (!editingMethod) return
              setEditError(null)

              if (!editCode.trim()) {
                const msg = "Kode metode pembayaran wajib diisi."
                setEditError(msg)
                toast.error(msg)
                return
              }

              if (!editName.trim()) {
                const msg = "Nama metode pembayaran wajib diisi."
                setEditError(msg)
                toast.error(msg)
                return
              }

              setIsEditSubmitting(true)
              try {
                const updated = await updatePaymentMethod(editingMethod.payment_method_id, {
                  payment_method_code: editCode.trim().toUpperCase(),
                  payment_method_name: editName.trim(),
                  fee_percentage: Number(editFeePercentage) || 0,
                  is_active: editIsActive,
                })
                toast.success(`Metode pembayaran ${updated.payment_method_code} berhasil diperbarui!`)
                setEditModalOpen(false)
                setEditingMethod(null)
                loadData()
              } catch (err) {
                const msg = err instanceof ApiError ? err.message : "Gagal memperbarui metode pembayaran."
                setEditError(msg)
                toast.error(msg)
              } finally {
                setIsEditSubmitting(false)
              }
            }}
            className="space-y-4 pt-2"
          >
            <Field>
              <FieldLabel htmlFor="edit_payment_method_code">
                Kode Metode <span className="text-rose-500">*</span>
              </FieldLabel>
              <Input
                id="edit_payment_method_code"
                value={editCode}
                onChange={(e) => setEditCode(e.target.value.toUpperCase())}
                placeholder="contoh: CASH, QRIS, TF_BCA"
                className="font-mono uppercase text-xs"
                required
              />
              <p className="text-[11px] text-muted-foreground mt-1">
                Kode unik identifikasi saluran bayar (tidak boleh bentrok).
              </p>
            </Field>

            <Field>
              <FieldLabel htmlFor="edit_payment_method_name">
                Nama Channel / Bank <span className="text-rose-500">*</span>
              </FieldLabel>
              <Input
                id="edit_payment_method_name"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder="contoh: QRIS BCA, Transfer Mandiri"
                className="text-xs"
                required
              />
            </Field>

            <Field>
              <FieldLabel htmlFor="edit_payment_method_fee">
                Biaya MDR / Admin (%)
              </FieldLabel>
              <Input
                id="edit_payment_method_fee"
                type="number"
                step="0.01"
                min="0"
                max="100"
                value={editFeePercentage}
                onChange={(e) => setEditFeePercentage(e.target.value)}
                placeholder="0 (misal: 1.5 untuk 1,5%, 0.3 untuk QRIS)"
                className="font-mono text-xs"
              />
              <p className="text-[11px] text-muted-foreground mt-1">
                Persentase biaya admin/MDR yang ditambahkan otomatis ke tagihan saat metode ini dipilih kasir.
              </p>
            </Field>

            <div className="flex items-center justify-between rounded-xl border border-border bg-card p-3">
              <div className="space-y-0.5">
                <FieldLabel htmlFor="edit_is_active" className="text-xs font-semibold text-foreground cursor-pointer">
                  Status Penerimaan di Kasir
                </FieldLabel>
                <p className="text-[11px] text-muted-foreground">
                  {editIsActive ? "Metode ini aktif dan muncul pada pilihan pembayaran." : "Metode dinonaktifkan dari kasir."}
                </p>
              </div>
              <Switch
                id="edit_is_active"
                checked={editIsActive}
                onCheckedChange={setEditIsActive}
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setEditModalOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isEditSubmitting} className="bg-orange-500 hover:bg-orange-600 text-white gap-1.5">
                {isEditSubmitting ? <Spinner className="size-4" /> : <PencilSimple className="size-4" />}
                Simpan Perubahan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
