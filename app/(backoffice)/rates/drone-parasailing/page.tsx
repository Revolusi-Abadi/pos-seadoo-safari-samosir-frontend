"use client"

import {
  AirplaneTilt,
  ArrowClockwise,
  CurrencyCircleDollar,
  HandCoins,
  Parachute,
  PencilSimple,
  Plus,
} from "@phosphor-icons/react"
import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ColumnDef, DataTable } from "@/components/ui/data-table"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { RupiahInput } from "@/components/ui/rupiah-input"
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
import { PermissionGate } from "@/components/permission-gate"
import { Spinner } from "@/components/ui/spinner"
import {
  ApiError,
  createDroneRate,
  getDroneRates,
  updateDroneRate,
  type DroneRate,
} from "@/lib/api-client"
import { sectionHeroClass } from "@/lib/ui-style"
import { cn, formatRupiah } from "@/lib/utils"

export default function DroneParasailingRatePage() {
  const [rates, setRates] = useState<DroneRate[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Modal State (Create & Edit)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingRate, setEditingRate] = useState<DroneRate | null>(null)
  const [rateName, setRateName] = useState<string>("Cinematic (CM)")
  const [price, setPrice] = useState<string>("200000")
  const [pilotCommission, setPilotCommission] = useState<string>("50000")
  const [remark, setRemark] = useState<string>("Dokumentasi Drone Parasailing Cinematic (CM)")
  const [isSubmitting, setIsSubmitting] = useState(false)

  function loadData(silent = false) {
    if (!silent) setIsLoading(true)
    setError(null)

    getDroneRates("PARASAILING")
      .then((res) => {
        setRates(res || [])
        if (silent) {
          toast.success("Data tarif dokumentasi drone parasailing berhasil diperbarui.")
        }
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat data tarif drone parasailing."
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
    const currentRate = rates[0]
    const currentPrice = currentRate ? currentRate.price : 200000
    const currentCommission = currentRate ? (currentRate.captain_commission ?? currentRate.pilot_commission ?? 50000) : 50000
    return { total, currentPrice, currentCommission }
  }, [rates])

  function handleOpenCreateModal() {
    setEditingRate(null)
    setRateName("Cinematic (CM)")
    setPrice("200000")
    setPilotCommission("50000")
    setRemark("Dokumentasi Drone Parasailing Cinematic (CM)")
    setIsModalOpen(true)
  }

  function handleOpenEditModal(rate: DroneRate) {
    setEditingRate(rate)
    setRateName(rate.rate_name)
    setPrice(String(rate.price))
    setPilotCommission(String(rate.captain_commission ?? rate.pilot_commission ?? 0))
    setRemark(rate.remark || "")
    setIsModalOpen(true)
  }

  async function handleSaveRate(e: React.FormEvent) {
    e.preventDefault()
    const numPrice = Number(price)
    const numCommission = Number(pilotCommission || 0)

    if (!rateName.trim()) {
      toast.error("Nama paket tarif drone parasailing wajib diisi.")
      return
    }
    if (!numPrice || numPrice <= 0) {
      toast.error("Harga tarif harus lebih dari Rp 0.")
      return
    }

    setIsSubmitting(true)
    try {
      const payload = {
        service_type: "PARASAILING" as const,
        rate_name: rateName.trim(),
        price: numPrice,
        captain_commission: numCommission,
        pilot_commission: numCommission,
        remark: remark.trim() || undefined,
      }

      if (editingRate) {
        await updateDroneRate(editingRate.drone_rate_id, payload)
        toast.success(`Tarif paket drone parasailing "${payload.rate_name}" berhasil diperbarui!`)
      } else {
        await createDroneRate(payload)
        toast.success("Tarif paket drone parasailing baru berhasil ditambahkan!")
      }

      setIsModalOpen(false)
      loadData(true)
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal menyimpan tarif drone parasailing."
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  const columns: ColumnDef<DroneRate>[] = [
    {
      key: "rate_name",
      header: "Nama Paket Drone Parasailing",
      accessorKey: "rate_name",
      sortable: true,
      className: "font-semibold text-foreground",
    },
    {
      key: "price",
      header: "Harga Paket",
      accessorKey: "price",
      sortable: true,
      className: "font-mono font-bold text-foreground text-base",
      cell: (item) => formatRupiah(item.price),
    },
    {
      key: "pilot_commission",
      header: "Komisi Pilot Drone",
      accessorKey: "pilot_commission",
      sortable: true,
      cell: (item) => {
        const comm = item.captain_commission ?? item.pilot_commission ?? 0
        return (
          <span className="font-mono font-medium text-emerald-600 dark:text-emerald-400">
            {comm > 0 ? formatRupiah(comm) : "-"}
          </span>
        )
      },
    },
    {
      key: "remark",
      header: "Keterangan",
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
            <p className="text-xs font-semibold tracking-[0.16em] text-indigo-500 uppercase">MASTER DATA TARIF</p>
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Tarif Drone Parasailing</h1>
            <p className="text-muted-foreground">
              Master data paket dokumentasi drone untuk wahana Parasailing: <strong>Cinematic (CM) - Rp 200.000</strong> (Komisi Pilot Rp 50.000).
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
          <AlertTitle>Gagal Memuat Data Tarif Drone Parasailing</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* Metric Cards Summary Standar */}
      <MetricCardGrid cols={3}>
        <MetricCard
          title="Paket Dokumentasi"
          value={rates[0]?.rate_name || "Cinematic (CM)"}
          description="Standar video cinematic parasailing"
          tone="indigo"
          icon={<Parachute className="size-5 text-indigo-500" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Tarif Tamu (Harga Paket)"
          value={formatRupiah(metrics.currentPrice)}
          description="Biaya add-on dokumentasi per sesi"
          tone="sky"
          icon={<CurrencyCircleDollar className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Komisi Pilot Drone"
          value={formatRupiah(metrics.currentCommission)}
          description="Hak komisi profesional pilot per sesi"
          tone="emerald"
          icon={<HandCoins className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
      </MetricCardGrid>

      {/* Data Table Standar dengan tombol ActionSlot Tambah Tarif */}
      <DataTable
        title="Daftar Paket Tarif Drone Parasailing"
        icon={<AirplaneTilt className="size-5 text-indigo-500" />}
        columns={columns}
        data={rates}
        isLoading={isLoading}
        searchPlaceholder="Cari paket drone parasailing..."
        actionSlot={
          rates.length === 0 ? (
            <PermissionGate permission="MASTER_MANAGE">
              <Button onClick={handleOpenCreateModal} className="bg-indigo-600 text-white hover:bg-indigo-700">
                <Plus className="size-4" /> Inisialisasi Paket Drone Parasailing
              </Button>
            </PermissionGate>
          ) : undefined
        }
      />

      {/* Dialog Tambah / Edit Tarif */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingRate ? "Edit Paket Tarif Drone Parasailing" : "Tambah Paket Tarif Drone Parasailing"}</DialogTitle>
            <DialogDescription>
              Perbarui harga tarif tamu atau komisi pilot drone untuk aktivitas Parasailing.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveRate} className="space-y-4">
            <FieldGroup>
              <Field>
                <FieldLabel htmlFor="p_rate_name" className="required">
                  Nama Paket Drone
                </FieldLabel>
                <Input
                  id="p_rate_name"
                  placeholder="Cinematic (CM)"
                  value={rateName}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setRateName(e.target.value)}
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="p_price" className="required">
                  Harga Tarif Tamu (Rp)
                </FieldLabel>
                <RupiahInput
                  id="p_price"
                  placeholder="200.000"
                  value={price}
                  onValueChange={(val) => setPrice(String(val))}
                  className="font-mono text-base"
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="p_pilot_commission">Komisi Pilot Drone (Rp)</FieldLabel>
                <RupiahInput
                  id="p_pilot_commission"
                  placeholder="50.000"
                  value={pilotCommission}
                  onValueChange={(val) => setPilotCommission(String(val))}
                  className="font-mono text-base"
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="p_remark">Keterangan / Deskripsi Paket</FieldLabel>
                <Input
                  id="p_remark"
                  placeholder="Dokumentasi Drone Parasailing Cinematic (CM)"
                  value={remark}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setRemark(e.target.value)}
                />
              </Field>
            </FieldGroup>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting} className="bg-indigo-600 text-white hover:bg-indigo-700 font-semibold">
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
