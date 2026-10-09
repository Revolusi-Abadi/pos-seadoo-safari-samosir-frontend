"use client"

import {
  ArrowClockwise,
  CheckCircle,
  CurrencyCircleDollar,
  Drop,
  GasPump,
  PencilSimple,
  Plus,
  Trash,
  WarningCircle,
} from "@phosphor-icons/react"
import { type FormEvent, useEffect, useMemo, useState } from "react"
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
import { RupiahInput } from "@/components/ui/rupiah-input"
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
import { PermissionGate } from "@/components/permission-gate"
import { Spinner } from "@/components/ui/spinner"
import { StatusBadge } from "@/components/ui/status-badge"
import { Switch } from "@/components/ui/switch"
import {
  ApiError,
  createBBM,
  deleteBBM,
  getBBMList,
  updateBBM,
  type BBM,
} from "@/lib/api-client"
import { sectionHeroClass } from "@/lib/ui-style"
import { cn, formatRupiah } from "@/lib/utils"

const statusOptions = [
  { value: "ALL", label: "Semua Status" },
  { value: "ACTIVE", label: "Aktif" },
  { value: "INACTIVE", label: "Nonaktif" },
] as const

export default function MasterBBMPage() {
  const [bbmList, setBbmList] = useState<BBM[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<(typeof statusOptions)[number]["value"]>("ALL")

  // Create Modal State
  const [createModalOpen, setCreateModalOpen] = useState(false)
  const [newCode, setNewCode] = useState("")
  const [newName, setNewName] = useState("")
  const [newPrice, setNewPrice] = useState("13700")
  const [newDesc, setNewDesc] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [createError, setCreateError] = useState<string | null>(null)

  // Edit Modal State
  const [editModalOpen, setEditModalOpen] = useState(false)
  const [editingBBM, setEditingBBM] = useState<BBM | null>(null)
  const [editCode, setEditCode] = useState("")
  const [editName, setEditName] = useState("")
  const [editPrice, setEditPrice] = useState("0")
  const [editDesc, setEditDesc] = useState("")
  const [editIsActive, setEditIsActive] = useState(true)
  const [isEditSubmitting, setIsEditSubmitting] = useState(false)
  const [editError, setEditError] = useState<string | null>(null)

  function loadData(isManual = false) {
    setIsLoading(true)
    setError(null)

    getBBMList()
      .then((data) => {
        setBbmList(data)
        if (isManual) {
          toast.success("Data master BBM berhasil diperbarui.")
        }
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat master BBM."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => setIsLoading(false))
  }

  useEffect(() => {
    loadData()
  }, [])

  // Metrics
  const stats = useMemo(() => {
    const total = bbmList.length
    const active = bbmList.filter((b) => b.is_active).length
    const prices = bbmList.map((b) => b.price_per_liter).filter((p) => p > 0)
    const avgPrice = prices.length > 0 ? prices.reduce((a, b) => a + b, 0) / prices.length : 0

    return {
      total,
      active,
      avgPrice,
    }
  }, [bbmList])

  // Filtered List
  const filteredBBMs = useMemo(() => {
    if (statusFilter === "ALL") return bbmList
    if (statusFilter === "ACTIVE") return bbmList.filter((b) => b.is_active)
    return bbmList.filter((b) => !b.is_active)
  }, [bbmList, statusFilter])

  // Handlers Create
  function handleOpenCreate() {
    setNewCode("")
    setNewName("")
    setNewPrice("13700")
    setNewDesc("")
    setCreateError(null)
    setCreateModalOpen(true)
  }

  async function handleCreateSubmit(e: FormEvent) {
    e.preventDefault()
    if (!newName.trim()) {
      setCreateError("Nama jenis BBM wajib diisi.")
      return
    }

    const priceNum = Number(newPrice)
    if (isNaN(priceNum) || priceNum < 0) {
      setCreateError("Harga per liter tidak boleh bernilai negatif.")
      return
    }

    setIsSubmitting(true)
    setCreateError(null)

    try {
      await createBBM({
        bbm_code: newCode.trim() || undefined,
        bbm_name: newName.trim(),
        price_per_liter: priceNum,
        description: newDesc.trim() || undefined,
        is_active: true,
      })
      toast.success(`Jenis BBM "${newName.trim()}" berhasil ditambahkan!`)
      setCreateModalOpen(false)
      loadData()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal menambahkan jenis BBM."
      setCreateError(msg)
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Handlers Edit
  function handleOpenEdit(b: BBM) {
    setEditingBBM(b)
    setEditCode(b.bbm_code)
    setEditName(b.bbm_name)
    setEditPrice(String(b.price_per_liter))
    setEditDesc(b.description || "")
    setEditIsActive(b.is_active)
    setEditError(null)
    setEditModalOpen(true)
  }

  async function handleEditSubmit(e: FormEvent) {
    e.preventDefault()
    if (!editingBBM) return
    if (!editName.trim()) {
      setEditError("Nama jenis BBM wajib diisi.")
      return
    }

    const priceNum = Number(editPrice)
    if (isNaN(priceNum) || priceNum < 0) {
      setEditError("Harga per liter tidak boleh bernilai negatif.")
      return
    }

    setIsEditSubmitting(true)
    setEditError(null)

    try {
      await updateBBM(editingBBM.bbm_id, {
        bbm_code: editCode.trim() || undefined,
        bbm_name: editName.trim(),
        price_per_liter: priceNum,
        description: editDesc.trim() || undefined,
        is_active: editIsActive,
      })
      toast.success(`Jenis BBM "${editName.trim()}" berhasil diperbarui!`)
      setEditModalOpen(false)
      loadData()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal memperbarui jenis BBM."
      setEditError(msg)
      toast.error(msg)
    } finally {
      setIsEditSubmitting(false)
    }
  }

  async function handleDeleteBBM(b: BBM) {
    if (!confirm(`Yakin ingin menonaktifkan atau menghapus jenis BBM "${b.bbm_name}"?`)) return
    try {
      await deleteBBM(b.bbm_id)
      toast.success(`Jenis BBM "${b.bbm_name}" berhasil diproses.`)
      loadData()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal menghapus jenis BBM."
      toast.error(msg)
    }
  }

  const columns: ColumnDef<BBM>[] = [
    {
      key: "bbm_code",
      header: "Kode BBM",
      accessorKey: "bbm_code",
      sortable: true,
      className: "font-mono text-xs font-semibold text-orange-600 dark:text-orange-400",
      cell: (b) => <span className="px-2 py-0.5 rounded bg-orange-500/10 border border-orange-500/20">{b.bbm_code}</span>,
    },
    {
      key: "bbm_name",
      header: "Jenis BBM",
      accessorKey: "bbm_name",
      sortable: true,
      cell: (b) => (
        <div className="flex items-center gap-2 font-medium text-foreground">
          <GasPump className="size-4 text-orange-500 shrink-0" weight="duotone" />
          <span>{b.bbm_name}</span>
        </div>
      ),
    },
    {
      key: "price_per_liter",
      header: "Harga / Liter",
      accessorKey: "price_per_liter",
      sortable: true,
      align: "right",
      className: "font-mono font-bold text-emerald-600 dark:text-emerald-400",
      cell: (b) => `${formatRupiah(b.price_per_liter)} / L`,
    },
    {
      key: "description",
      header: "Deskripsi / RON",
      accessorKey: "description",
      className: "text-xs text-muted-foreground",
      cell: (b) => b.description || "-",
    },
    {
      key: "is_active",
      header: "Status",
      accessorKey: "is_active",
      sortable: true,
      cell: (b) => <StatusBadge active={b.is_active} />,
    },
    {
      key: "actions",
      header: "Aksi",
      align: "center",
      className: "text-center",
      cell: (b) => (
        <PermissionGate permission="MASTER_MANAGE">
          <div className="flex items-center justify-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleOpenEdit(b)}
              className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
              title="Edit Data BBM"
            >
              <PencilSimple className="size-4" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleDeleteBBM(b)}
              className="h-8 w-8 p-0 text-rose-500/80 hover:text-rose-600 hover:bg-rose-500/10"
              title="Hapus / Nonaktifkan BBM"
            >
              <Trash className="size-4" />
            </Button>
          </div>
        </PermissionGate>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className={cn(sectionHeroClass, "flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between")}>
        <div>
          <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">MASTER DATA</p>
          <h1 className="mt-1 font-heading text-3xl font-semibold text-foreground">Master BBM (Bahan Bakar Minyak)</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Kelola daftar jenis bahan bakar armada dan konfigurasi harga per liter untuk perhitungan otomatis biaya transaksi pengisian BBM.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => loadData(true)} disabled={isLoading} className="gap-1.5 text-xs">
            <ArrowClockwise className={cn("size-3.5", isLoading && "animate-spin")} />
            Refresh
          </Button>
          <PermissionGate permission="MASTER_MANAGE">
            <Button onClick={handleOpenCreate} className="gap-1.5 bg-orange-500 text-white hover:bg-orange-600 text-xs font-semibold">
              <Plus className="size-4" weight="bold" />
              Tambah Jenis BBM
            </Button>
          </PermissionGate>
        </div>
      </div>

      {error ? (
        <Alert variant="destructive">
          <WarningCircle className="size-4" />
          <AlertTitle>Gagal Memuat Master BBM</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* Metrics */}
      <MetricCardGrid cols={3}>
        <MetricCard
          title="Total Jenis BBM"
          value={String(stats.total)}
          description="BBM terdaftar di sistem"
          tone="orange"
          icon={<GasPump className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="BBM Aktif Digunakan"
          value={String(stats.active)}
          description="Tersedia di form pengisian"
          tone="emerald"
          icon={<CheckCircle className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Rata-rata Harga / Liter"
          value={formatRupiah(Math.round(stats.avgPrice))}
          description="Harga referensi bahan bakar"
          tone="sky"
          icon={<CurrencyCircleDollar className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
      </MetricCardGrid>

      {/* DataTable */}
      <DataTable
        title="Daftar Master BBM"
        icon={<GasPump className="size-5 text-orange-500" />}
        columns={columns}
        data={filteredBBMs}
        isLoading={isLoading}
        searchPlaceholder="Cari nama BBM atau kode..."
        searchableKey={(item) => `${item.bbm_name} ${item.bbm_code} ${item.description || ""}`}
        filters={[
          {
            key: "status",
            label: "Status",
            value: statusFilter,
            onChange: (val: string) => setStatusFilter(val as "ALL" | "ACTIVE" | "INACTIVE"),
            options: statusOptions.map((o) => ({ label: o.label, value: o.value })),
          },
        ]}
        emptyTitle="Belum Ada Data Master BBM"
        emptyDescription="Tambahkan jenis bahan bakar seperti Pertamax, Pertalite, atau Solar untuk mulai mencatat pengisian."
        actionSlot={
          <Button
            onClick={() => {
              setNewCode("")
              setNewName("")
              setNewPrice("13700")
              setNewDesc("")
              setCreateError(null)
              setCreateModalOpen(true)
            }}
            className="bg-orange-500 text-white hover:bg-orange-600 gap-1.5"
          >
            <Plus className="size-4" weight="bold" /> Tambah Jenis BBM
          </Button>
        }
      />

      {/* MODAL CREATE */}
      <Dialog open={createModalOpen} onOpenChange={setCreateModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Tambah Jenis BBM Baru</DialogTitle>
            <DialogDescription>
              Masukkan jenis bahan bakar dan harga satuan per liter untuk perhitungan otomatis biaya operasional.
            </DialogDescription>
          </DialogHeader>

          {createError ? (
            <Alert variant="destructive" className="py-2 text-xs">
              <WarningCircle className="size-4" />
              <AlertDescription>{createError}</AlertDescription>
            </Alert>
          ) : null}

          <form onSubmit={handleCreateSubmit} className="space-y-4">
            <FieldGroup className="space-y-3">
              <Field>
                <FieldLabel htmlFor="create_name">Nama Jenis BBM *</FieldLabel>
                <Input
                  id="create_name"
                  placeholder="contoh: Pertamax, Pertalite, Solar"
                  value={newName}
                  onChange={(e) => {
                    setNewName(e.target.value)
                    if (!newCode || newCode === newName.toUpperCase().replace(/\s+/g, "_")) {
                      setNewCode(e.target.value.toUpperCase().replace(/\s+/g, "_"))
                    }
                  }}
                  required
                  autoFocus
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="create_code">Kode BBM (Opsional)</FieldLabel>
                <Input
                  id="create_code"
                  placeholder="contoh: PERTAMAX"
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value.toUpperCase())}
                  className="font-mono text-xs"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="create_price">Harga Satuan per Liter (Rp) *</FieldLabel>
                <RupiahInput
                  id="create_price"
                  value={newPrice}
                  onChange={(e) => setNewPrice(e.target.value)}
                  placeholder="13.700"
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="create_desc">Deskripsi / Spesifikasi Oktan</FieldLabel>
                <Input
                  id="create_desc"
                  placeholder="contoh: RON 92, Standar Rekomendasi Mesin Rotax"
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                />
              </Field>
            </FieldGroup>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setCreateModalOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting} className="bg-orange-500 text-white hover:bg-orange-600">
                {isSubmitting ? <Spinner className="size-4 mr-1.5" /> : <Plus className="size-4 mr-1.5" />}
                Simpan Master BBM
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL EDIT */}
      <Dialog open={editModalOpen} onOpenChange={setEditModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Jenis BBM</DialogTitle>
            <DialogDescription>
              Perbarui harga per liter atau detail jenis bahan bakar.
            </DialogDescription>
          </DialogHeader>

          {editError ? (
            <Alert variant="destructive" className="py-2 text-xs">
              <WarningCircle className="size-4" />
              <AlertDescription>{editError}</AlertDescription>
            </Alert>
          ) : null}

          <form onSubmit={handleEditSubmit} className="space-y-4">
            <FieldGroup className="space-y-3">
              <Field>
                <FieldLabel htmlFor="edit_name">Nama Jenis BBM *</FieldLabel>
                <Input
                  id="edit_name"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="edit_code">Kode BBM</FieldLabel>
                <Input
                  id="edit_code"
                  value={editCode}
                  onChange={(e) => setEditCode(e.target.value.toUpperCase())}
                  className="font-mono text-xs"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="edit_price">Harga Satuan per Liter (Rp) *</FieldLabel>
                <RupiahInput
                  id="edit_price"
                  value={editPrice}
                  onChange={(e) => setEditPrice(e.target.value)}
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="edit_desc">Deskripsi / Spesifikasi Oktan</FieldLabel>
                <Input
                  id="edit_desc"
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                />
              </Field>

              <div className="flex items-center justify-between rounded-lg border border-border p-3">
                <div className="space-y-0.5">
                  <FieldLabel htmlFor="edit_is_active">Status Aktif</FieldLabel>
                  <p className="text-xs text-muted-foreground">
                    BBM yang aktif dapat dipilih saat pencatatan pengisian bahan bakar.
                  </p>
                </div>
                <Switch
                  id="edit_is_active"
                  checked={editIsActive}
                  onCheckedChange={setEditIsActive}
                />
              </div>
            </FieldGroup>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setEditModalOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isEditSubmitting} className="bg-orange-500 text-white hover:bg-orange-600">
                {isEditSubmitting ? <Spinner className="size-4 mr-1.5" /> : <PencilSimple className="size-4 mr-1.5" />}
                Simpan Perubahan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
