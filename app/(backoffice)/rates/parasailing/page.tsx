"use client"

import {
  ArrowClockwise,
  Clock,
  CurrencyCircleDollar,
  Parachute,
  PencilSimple,
  Plus,
} from "@phosphor-icons/react"
import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { ColumnDef, DataTable } from "@/components/ui/data-table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
import { PermissionGate } from "@/components/permission-gate"
import { Spinner } from "@/components/ui/spinner"
import {
  ApiError,
  createParasailingRate,
  getParasailingRates,
  updateParasailingRate,
  type ParasailingRate,
} from "@/lib/api-client"
import { sectionHeroClass } from "@/lib/ui-style"
import { cn, formatRupiah } from "@/lib/utils"

export default function ParasailingRatePage() {
  const [rates, setRates] = useState<ParasailingRate[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Modal State (Create & Edit)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingRate, setEditingRate] = useState<ParasailingRate | null>(null)
  const [rateName, setRateName] = useState<string>("")
  const [durationMinutes, setDurationMinutes] = useState<string>("")
  const [price, setPrice] = useState<string>("")
  const [remark, setRemark] = useState<string>("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  function loadData(silent = false) {
    if (!silent) setIsLoading(true)
    setError(null)

    getParasailingRates()
      .then((res) => {
        setRates(res || [])
        if (silent) {
          toast.success("Data tarif parasailing berhasil diperbarui.")
        }
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat data tarif parasailing."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => setIsLoading(false))
  }

  useEffect(() => {
    loadData()
  }, [])

  // Metric Calculation
  const metrics = useMemo(() => {
    const total = rates.length
    const minPrice = total > 0 ? Math.min(...rates.map((r) => r.price)) : 0
    const maxPrice = total > 0 ? Math.max(...rates.map((r) => r.price)) : 0
    return { total, minPrice, maxPrice }
  }, [rates])

  function handleOpenCreateModal() {
    setEditingRate(null)
    setRateName("")
    setDurationMinutes("")
    setPrice("")
    setRemark("")
    setIsModalOpen(true)
  }

  function handleOpenEditModal(rate: ParasailingRate) {
    setEditingRate(rate)
    setRateName(rate.rate_name)
    setDurationMinutes(String(rate.duration_minutes))
    setPrice(String(rate.price))
    setRemark(rate.remark || "")
    setIsModalOpen(true)
  }

  async function handleSaveRate(e: React.FormEvent) {
    e.preventDefault()
    const numPrice = Number(price)
    const numDuration = Number(durationMinutes)

    if (!rateName.trim()) {
      toast.error("Nama paket tarif parasailing wajib diisi.")
      return
    }
    if (!numDuration || numDuration <= 0) {
      toast.error("Durasi harus lebih dari 0 menit.")
      return
    }
    if (!numPrice || numPrice <= 0) {
      toast.error("Harga tarif harus lebih dari Rp 0.")
      return
    }

    setIsSubmitting(true)
    try {
      const payload = {
        rate_name: rateName.trim(),
        duration_minutes: numDuration,
        price: numPrice,
        remark: remark.trim() || undefined,
      }

      if (editingRate) {
        await updateParasailingRate(editingRate.parasailing_rate_id, payload)
        toast.success(`Tarif paket parasailing "${payload.rate_name}" berhasil diperbarui!`)
      } else {
        await createParasailingRate(payload)
        toast.success("Tarif paket parasailing baru berhasil ditambahkan!")
      }

      setIsModalOpen(false)
      loadData(true)
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal menyimpan tarif parasailing."
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  const columns: ColumnDef<ParasailingRate>[] = [
    {
      key: "rate_name",
      header: "Tipe / Nama Paket",
      accessorKey: "rate_name",
      sortable: true,
      className: "font-semibold text-foreground",
    },
    {
      key: "duration_minutes",
      header: "Durasi",
      accessorKey: "duration_minutes",
      sortable: true,
      cell: (item) => (
        <span className="inline-flex items-center gap-1 font-medium text-foreground">
          <Clock className="size-3.5 text-muted-foreground" />
          {item.duration_minutes} Menit
        </span>
      ),
    },
    {
      key: "price",
      header: "Harga",
      accessorKey: "price",
      sortable: true,
      className: "font-mono font-bold text-foreground text-base",
      cell: (item) => formatRupiah(item.price),
    },
    {
      key: "remark",
      header: "Remark / Keterangan",
      accessorKey: "remark",
      cell: (item) => item.remark || "-",
    },
    {
      key: "created_by",
      header: "Dibuat Oleh",
      cell: (item) => item.creator?.user_name || (item.created_by ? `User #${item.created_by}` : "-"),
    },
    {
      key: "action",
      header: "Aksi",
      align: "center",
      cell: (item) => (
        <PermissionGate permission="MASTER_MANAGE">
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleOpenEditModal(item)}
            className="h-8 gap-1 px-2.5 text-xs text-muted-foreground hover:text-foreground cursor-pointer"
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
            <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">MASTER DATA</p>
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Tarif Parasailing</h1>
            <p className="text-muted-foreground">
              Kelola dan perbarui paket harga wahana Parasailing (Single, Double, Triple, Quadruple).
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

      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Gagal Memuat Data Tarif Parasailing</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* Metric Cards Summary Standar */}
      <MetricCardGrid cols={3}>
        <MetricCard
          title="Total Paket Parasailing"
          value={metrics.total}
          description="Pilihan paket wahana parasailing aktif"
          tone="sky"
          icon={<Parachute className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Tarif Terendah"
          value={metrics.minPrice > 0 ? formatRupiah(metrics.minPrice) : "Rp 0"}
          description="Paket Single 1 orang"
          tone="emerald"
          icon={<CurrencyCircleDollar className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Tarif Tertinggi"
          value={metrics.maxPrice > 0 ? formatRupiah(metrics.maxPrice) : "Rp 0"}
          description="Paket Quadruple 4 orang"
          tone="orange"
          icon={<CurrencyCircleDollar className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
      </MetricCardGrid>

      {/* Data Table Standar dengan tombol ActionSlot Tambah Tarif */}
      <DataTable
        title="Daftar Paket Tarif Parasailing"
        icon={<Parachute className="size-5 text-sky-500" />}
        columns={columns}
        data={rates}
        isLoading={isLoading}
        searchPlaceholder="Cari tipe paket, durasi, atau nominal tarif..."
        actionSlot={
          <PermissionGate permission="MASTER_MANAGE">
            <Button onClick={handleOpenCreateModal} className="bg-sky-600 text-white hover:bg-sky-700">
              <Plus className="size-4" /> Tambah Tarif Parasailing
            </Button>
          </PermissionGate>
        }
      />

      {/* Dialog Tambah / Edit Tarif */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingRate ? "Edit Paket Tarif Parasailing" : "Tambah Paket Tarif Parasailing"}</DialogTitle>
            <DialogDescription>
              {editingRate
                ? "Perbarui informasi tipe paket, durasi waktu wahana, atau nominal harga tarif."
                : "Masukkan detail tipe paket (Single/Double/dsb), durasi sewa, dan nominal harga."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveRate} className="space-y-4">
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="rate_name" className="required">
                  Tipe / Nama Paket
                </FieldLabel>
                <Input
                  id="rate_name"
                  placeholder="Contoh: Single / Double / Triple / Quadruple"
                  value={rateName}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setRateName(e.target.value)}
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="duration_minutes" className="required">
                  Durasi Wahana (Menit)
                </FieldLabel>
                <Input
                  id="duration_minutes"
                  type="number"
                  placeholder="Contoh: 10"
                  value={durationMinutes}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDurationMinutes(e.target.value)}
                  className="font-mono text-base"
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="price" className="required">
                  Harga Tarif (Rp)
                </FieldLabel>
                <Input
                  id="price"
                  type="number"
                  placeholder="Contoh: 700000"
                  value={price}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setPrice(e.target.value)}
                  className="font-mono text-base"
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="remark">Remark / Keterangan</FieldLabel>
                <Input
                  id="remark"
                  placeholder="Contoh: Paket Single 1 Tamu - 10 menit"
                  value={remark}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setRemark(e.target.value)}
                />
              </Field>
            </FieldGroup>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting} className="bg-sky-600 text-white hover:bg-sky-700 font-semibold">
                {isSubmitting ? (
                  <span className="flex items-center gap-1.5">
                    <Spinner className="size-4" /> Menyimpan...
                  </span>
                ) : editingRate ? (
                  "Perbarui Tarif"
                ) : (
                  "Simpan Tarif"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
