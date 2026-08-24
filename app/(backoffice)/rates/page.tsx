"use client"

import {
  AirplaneTilt,
  ArrowClockwise,
  Clock,
  CurrencyCircleDollar,
  HandCoins,
  Parachute,
  PencilSimple,
  Plus,
  Tag,
  Waves,
} from "@phosphor-icons/react"
import { useEffect, useMemo, useState } from "react"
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
import { Spinner } from "@/components/ui/spinner"
import {
  ApiError,
  createDroneRate,
  createJetskiRate,
  createParasailingRate,
  getDroneRates,
  getJetskiRates,
  getParasailingRates,
  updateDroneRate,
  updateJetskiRate,
  updateParasailingRate,
  type DroneRate,
  type JetskiRate,
  type ParasailingRate,
} from "@/lib/api-client"
import { sectionHeroClass } from "@/lib/ui-style"
import { cn, formatRupiah } from "@/lib/utils"

type RateTab = "JETSKI" | "PARASAILING" | "DRONE"

export default function MasterRatesPage() {
  const [activeTab, setActiveTab] = useState<RateTab>("JETSKI")

  // Data State
  const [jetskiRates, setJetskiRates] = useState<JetskiRate[]>([])
  const [parasailingRates, setParasailingRates] = useState<ParasailingRate[]>([])
  const [droneRates, setDroneRates] = useState<DroneRate[]>([])

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Modal State (Create & Edit)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [rateName, setRateName] = useState<string>("")
  const [durationMinutes, setDurationMinutes] = useState<string>("")
  const [price, setPrice] = useState<string>("")
  const [pilotCommission, setPilotCommission] = useState<string>("")
  const [remark, setRemark] = useState<string>("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  function loadAllData(isManual = false) {
    setIsLoading(true)
    setError(null)

    Promise.all([getJetskiRates(), getParasailingRates(), getDroneRates()])
      .then(([jRates, pRates, dRates]) => {
        setJetskiRates(jRates || [])
        setParasailingRates(pRates || [])
        setDroneRates(dRates || [])
        if (isManual) {
          toast.success("Seluruh data tarif berhasil diperbarui.")
        }
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat data master tarif."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => setIsLoading(false))
  }

  useEffect(() => {
    loadAllData()
  }, [])

  // Modal Open Handlers
  function handleOpenCreate() {
    setEditingId(null)
    setRateName("")
    setDurationMinutes("")
    setPrice("")
    setPilotCommission("")
    setRemark("")
    setIsModalOpen(true)
  }

  function handleOpenEditJetski(rate: JetskiRate) {
    setEditingId(rate.jetski_rate_id)
    setRateName(rate.rate_name)
    setDurationMinutes(String(rate.duration_minutes))
    setPrice(String(rate.price))
    setPilotCommission("")
    setRemark(rate.remark || "")
    setIsModalOpen(true)
  }

  function handleOpenEditParasailing(rate: ParasailingRate) {
    setEditingId(rate.parasailing_rate_id)
    setRateName(rate.rate_name)
    setDurationMinutes(String(rate.duration_minutes))
    setPrice(String(rate.price))
    setPilotCommission("")
    setRemark(rate.remark || "")
    setIsModalOpen(true)
  }

  function handleOpenEditDrone(rate: DroneRate) {
    setEditingId(rate.drone_rate_id)
    setRateName(rate.rate_name)
    setDurationMinutes("")
    setPrice(String(rate.price))
    setPilotCommission(String(rate.pilot_commission))
    setRemark(rate.remark || "")
    setIsModalOpen(true)
  }

  // Save Handlers
  async function handleSaveRate(e: React.FormEvent) {
    e.preventDefault()
    const numPrice = Number(price)
    const numDuration = Number(durationMinutes)
    const numCommission = Number(pilotCommission)

    if (!rateName.trim()) {
      toast.error("Nama tarif wajib diisi.")
      return
    }

    if (isNaN(numPrice) || numPrice < 0) {
      toast.error("Harga harus berupa angka valid (minimal Rp 0).")
      return
    }

    if (activeTab !== "DRONE" && (isNaN(numDuration) || numDuration <= 0)) {
      toast.error("Durasi harus lebih besar dari 0 menit.")
      return
    }

    if (activeTab === "DRONE" && (isNaN(numCommission) || numCommission < 0)) {
      toast.error("Komisi pilot harus berupa angka valid (minimal Rp 0).")
      return
    }

    setIsSubmitting(true)
    try {
      if (activeTab === "JETSKI") {
        if (editingId) {
          await updateJetskiRate(editingId, {
            rate_name: rateName.trim(),
            duration_minutes: numDuration,
            price: numPrice,
            remark: remark.trim() || undefined,
          })
          toast.success(`Tarif Jetski "${rateName}" berhasil diperbarui.`)
        } else {
          await createJetskiRate({
            rate_name: rateName.trim(),
            duration_minutes: numDuration,
            price: numPrice,
            remark: remark.trim() || undefined,
          })
          toast.success(`Tarif Jetski "${rateName}" berhasil ditambahkan.`)
        }
      } else if (activeTab === "PARASAILING") {
        if (editingId) {
          await updateParasailingRate(editingId, {
            rate_name: rateName.trim(),
            duration_minutes: numDuration,
            price: numPrice,
            remark: remark.trim() || undefined,
          })
          toast.success(`Tarif Parasailing "${rateName}" berhasil diperbarui.`)
        } else {
          await createParasailingRate({
            rate_name: rateName.trim(),
            duration_minutes: numDuration,
            price: numPrice,
            remark: remark.trim() || undefined,
          })
          toast.success(`Tarif Parasailing "${rateName}" berhasil ditambahkan.`)
        }
      } else {
        if (editingId) {
          await updateDroneRate(editingId, {
            rate_name: rateName.trim(),
            price: numPrice,
            pilot_commission: numCommission,
            remark: remark.trim() || undefined,
          })
          toast.success(`Tarif Drone "${rateName}" berhasil diperbarui.`)
        } else {
          await createDroneRate({
            rate_name: rateName.trim(),
            price: numPrice,
            pilot_commission: numCommission,
            remark: remark.trim() || undefined,
          })
          toast.success(`Tarif Drone "${rateName}" berhasil ditambahkan.`)
        }
      }

      setIsModalOpen(false)
      loadAllData()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal menyimpan tarif."
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  // 1. Table Columns Jetski Rates
  const jetskiColumns: ColumnDef<JetskiRate>[] = [
    {
      key: "rate_name",
      header: "Nama Paket Tarif",
      sortable: true,
      cell: (item) => <span className="font-semibold text-foreground text-xs">{item.rate_name}</span>,
    },
    {
      key: "duration_minutes",
      header: "Durasi Sewa",
      sortable: true,
      cell: (item) => (
        <span className="font-mono text-xs font-semibold text-orange-600 dark:text-orange-400">
          {item.duration_minutes} Menit
        </span>
      ),
    },
    {
      key: "price",
      header: "Harga Tiket",
      align: "right",
      sortable: true,
      cell: (item) => (
        <span className="font-mono text-xs font-bold text-foreground">
          {formatRupiah(item.price)}
        </span>
      ),
    },
    {
      key: "remark",
      header: "Keterangan",
      cell: (item) => (
        <span className="text-xs text-muted-foreground">{item.remark || "-"}</span>
      ),
    },
    {
      key: "action",
      header: "Aksi",
      align: "right",
      cell: (item) => (
        <PermissionGate permission="MASTER_MANAGE">
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleOpenEditJetski(item)}
            className="h-8 text-xs gap-1 border-border"
          >
            <PencilSimple className="size-3.5 text-muted-foreground" />
            <span>Edit</span>
          </Button>
        </PermissionGate>
      ),
    },
  ]

  // 2. Table Columns Parasailing Rates
  const parasailingColumns: ColumnDef<ParasailingRate>[] = [
    {
      key: "rate_name",
      header: "Nama Paket Parasailing",
      sortable: true,
      cell: (item) => <span className="font-semibold text-foreground text-xs">{item.rate_name}</span>,
    },
    {
      key: "duration_minutes",
      header: "Durasi Waktu",
      sortable: true,
      cell: (item) => (
        <span className="font-mono text-xs font-semibold text-sky-600 dark:text-sky-400">
          {item.duration_minutes} Menit
        </span>
      ),
    },
    {
      key: "price",
      header: "Harga Tiket",
      align: "right",
      sortable: true,
      cell: (item) => (
        <span className="font-mono text-xs font-bold text-foreground">
          {formatRupiah(item.price)}
        </span>
      ),
    },
    {
      key: "remark",
      header: "Keterangan",
      cell: (item) => (
        <span className="text-xs text-muted-foreground">{item.remark || "-"}</span>
      ),
    },
    {
      key: "action",
      header: "Aksi",
      align: "right",
      cell: (item) => (
        <PermissionGate permission="MASTER_MANAGE">
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleOpenEditParasailing(item)}
            className="h-8 text-xs gap-1 border-border"
          >
            <PencilSimple className="size-3.5 text-muted-foreground" />
            <span>Edit</span>
          </Button>
        </PermissionGate>
      ),
    },
  ]

  // 3. Table Columns Drone Rates
  const droneColumns: ColumnDef<DroneRate>[] = [
    {
      key: "rate_name",
      header: "Paket Dokumentasi Drone",
      sortable: true,
      cell: (item) => <span className="font-semibold text-foreground text-xs">{item.rate_name}</span>,
    },
    {
      key: "price",
      header: "Harga Sewa",
      align: "right",
      sortable: true,
      cell: (item) => (
        <span className="font-mono text-xs font-bold text-foreground">
          {formatRupiah(item.price)}
        </span>
      ),
    },
    {
      key: "pilot_commission",
      header: "Komisi Captain",
      align: "right",
      sortable: true,
      cell: (item) => (
        <span className="font-mono text-xs font-semibold text-purple-600 dark:text-purple-400">
          {formatRupiah(item.captain_commission ?? item.pilot_commission ?? 0)}
        </span>
      ),
    },
    {
      key: "remark",
      header: "Keterangan",
      cell: (item) => (
        <span className="text-xs text-muted-foreground">{item.remark || "-"}</span>
      ),
    },
    {
      key: "action",
      header: "Aksi",
      align: "right",
      cell: (item) => (
        <PermissionGate permission="MASTER_MANAGE">
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleOpenEditDrone(item)}
            className="h-8 text-xs gap-1 border-border"
          >
            <PencilSimple className="size-3.5 text-muted-foreground" />
            <span>Edit</span>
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
              MASTER DATA HARGA & TIKET
            </p>
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">
              Tarif Layanan & Wisata
            </h1>
            <p className="text-muted-foreground">
              Kelola master tarif tiket wisata: Paket Safari Jetski, Speedboat Parasailing, dan Dokumentasi Drone.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadAllData(true)}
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
          <AlertTitle>Gagal Memuat Data Tarif</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* Metric Cards Summary */}
      <MetricCardGrid cols={3}>
        <MetricCard
          title="Paket Safari Jetski"
          value={jetskiRates.length}
          description="Pilihan tarif armada jetski"
          tone="orange"
          icon={<Waves className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Paket Parasailing"
          value={parasailingRates.length}
          description="Pilihan tarif parasailing boat"
          tone="sky"
          icon={<Parachute className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Paket Drone"
          value={droneRates.length}
          description="Pilihan tarif foto & video udara"
          tone="purple"
          icon={<AirplaneTilt className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
      </MetricCardGrid>

      {/* Tab Navigation */}
      <div className="flex items-center gap-1.5 p-1 bg-muted/50 rounded-xl border border-border w-fit text-xs font-semibold">
        <button
          type="button"
          onClick={() => setActiveTab("JETSKI")}
          className={cn(
            "flex items-center gap-2 px-3.5 py-2 rounded-lg transition-all cursor-pointer",
            activeTab === "JETSKI"
              ? "bg-background text-orange-600 dark:text-orange-400 shadow-xs border border-orange-500/30 font-bold"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Waves className="size-4 text-orange-500" />
          <span>Tarif Jetski ({jetskiRates.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("PARASAILING")}
          className={cn(
            "flex items-center gap-2 px-3.5 py-2 rounded-lg transition-all cursor-pointer",
            activeTab === "PARASAILING"
              ? "bg-background text-sky-600 dark:text-sky-400 shadow-xs border border-sky-500/30 font-bold"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <Parachute className="size-4 text-sky-500" />
          <span>Tarif Parasailing ({parasailingRates.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("DRONE")}
          className={cn(
            "flex items-center gap-2 px-3.5 py-2 rounded-lg transition-all cursor-pointer",
            activeTab === "DRONE"
              ? "bg-background text-purple-600 dark:text-purple-400 shadow-xs border border-purple-500/30 font-bold"
              : "text-muted-foreground hover:text-foreground"
          )}
        >
          <AirplaneTilt className="size-4 text-purple-500" />
          <span>Tarif Drone ({droneRates.length})</span>
        </button>
      </div>

      {/* Active Tab Table */}
      {activeTab === "JETSKI" ? (
        <DataTable
          title="Daftar Tarif Paket Safari Jetski"
          icon={<Waves className="size-5 text-orange-500" />}
          columns={jetskiColumns}
          data={jetskiRates}
          isLoading={isLoading}
          searchPlaceholder="Cari nama paket jetski..."
          searchableKey={(item) => item.rate_name}
          actionSlot={
            <PermissionGate permission="MASTER_MANAGE">
              <Button
                onClick={handleOpenCreate}
                className="bg-orange-500 hover:bg-orange-600 text-white font-semibold gap-1.5"
              >
                <Plus className="size-4" weight="bold" />
                <span>Tambah Tarif Jetski</span>
              </Button>
            </PermissionGate>
          }
        />
      ) : activeTab === "PARASAILING" ? (
        <DataTable
          title="Daftar Tarif Parasailing Boat"
          icon={<Parachute className="size-5 text-sky-500" />}
          columns={parasailingColumns}
          data={parasailingRates}
          isLoading={isLoading}
          searchPlaceholder="Cari nama paket parasailing..."
          searchableKey={(item) => item.rate_name}
          actionSlot={
            <PermissionGate permission="MASTER_MANAGE">
              <Button
                onClick={handleOpenCreate}
                className="bg-orange-500 hover:bg-orange-600 text-white font-semibold gap-1.5"
              >
                <Plus className="size-4" weight="bold" />
                <span>Tambah Tarif Parasailing</span>
              </Button>
            </PermissionGate>
          }
        />
      ) : (
        <DataTable
          title="Daftar Tarif Dokumentasi Drone"
          icon={<AirplaneTilt className="size-5 text-purple-500" />}
          columns={droneColumns}
          data={droneRates}
          isLoading={isLoading}
          searchPlaceholder="Cari nama paket drone..."
          searchableKey={(item) => item.rate_name}
          actionSlot={
            <PermissionGate permission="MASTER_MANAGE">
              <Button
                onClick={handleOpenCreate}
                className="bg-orange-500 hover:bg-orange-600 text-white font-semibold gap-1.5"
              >
                <Plus className="size-4" weight="bold" />
                <span>Tambah Tarif Drone</span>
              </Button>
            </PermissionGate>
          }
        />
      )}

      {/* Modal Form Tambah / Edit */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-2 text-orange-500">
              <Tag className="size-6" weight="bold" />
              <DialogTitle className="text-lg font-bold text-foreground">
                {editingId
                  ? activeTab === "JETSKI"
                    ? "Edit Tarif Jetski"
                    : activeTab === "PARASAILING"
                    ? "Edit Tarif Parasailing"
                    : "Edit Tarif Drone"
                  : activeTab === "JETSKI"
                  ? "Tambah Tarif Jetski"
                  : activeTab === "PARASAILING"
                  ? "Tambah Tarif Parasailing"
                  : "Tambah Tarif Drone"}
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs">
              Konfigurasi harga satuan, durasi penggunaan, dan komisi layanan wisata.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveRate} className="space-y-3.5 my-2">
            <FieldGroup>
              <Field>
                <FieldLabel className="text-xs font-semibold text-foreground">
                  Nama Paket Tarif *
                </FieldLabel>
                <Input
                  value={rateName}
                  onChange={(e) => setRateName(e.target.value)}
                  placeholder={
                    activeTab === "JETSKI"
                      ? "contoh: Photo Trip (PT)"
                      : activeTab === "PARASAILING"
                      ? "contoh: Single Parasailing"
                      : "contoh: Video & Foto Udara (Full Trip)"
                  }
                  className="mt-1 text-xs"
                  required
                  autoFocus
                />
              </Field>

              {activeTab !== "DRONE" ? (
                <Field>
                  <FieldLabel className="text-xs font-semibold text-foreground">
                    Durasi Sewa (Menit) *
                  </FieldLabel>
                  <Input
                    type="number"
                    min="1"
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(e.target.value)}
                    placeholder="contoh: 30"
                    className="mt-1 font-mono text-xs"
                    required
                  />
                </Field>
              ) : null}

              <Field>
                <FieldLabel className="text-xs font-semibold text-foreground">
                  Harga Tiket (Rp) *
                </FieldLabel>
                <Input
                  type="number"
                  min="0"
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="contoh: 900000"
                  className="mt-1 font-mono text-xs"
                  required
                />
              </Field>

              {activeTab === "DRONE" ? (
                <Field>
                  <FieldLabel className="text-xs font-semibold text-foreground">
                    Komisi Pilot (Rp) *
                  </FieldLabel>
                  <Input
                    type="number"
                    min="0"
                    value={pilotCommission}
                    onChange={(e) => setPilotCommission(e.target.value)}
                    placeholder="contoh: 150000"
                    className="mt-1 font-mono text-xs"
                    required
                  />
                </Field>
              ) : null}

              <Field>
                <FieldLabel className="text-xs font-semibold text-foreground">
                  Keterangan / Remark (Opsional)
                </FieldLabel>
                <Input
                  value={remark}
                  onChange={(e) => setRemark(e.target.value)}
                  placeholder="Catatan tambahan paket"
                  className="mt-1 text-xs"
                />
              </Field>
            </FieldGroup>

            <DialogFooter className="gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsModalOpen(false)}
                disabled={isSubmitting}
              >
                Batal
              </Button>
              <Button
                type="submit"
                disabled={isSubmitting}
                className="bg-orange-500 hover:bg-orange-600 text-white font-semibold gap-1.5"
              >
                {isSubmitting ? <Spinner className="size-4" /> : null}
                <span>{editingId ? "Simpan Perubahan" : "Simpan Tarif"}</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
