"use client"

import { PageHeader } from "@/components/page-header"
import {
  AirplaneTilt,
  ArrowClockwise,
  IdentificationBadge,
  Parachute,
  PencilSimple,
  Plus,
  Trash,
  Waves,
} from "@phosphor-icons/react"
import { useEffect, useState } from "react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
  createCaptain,
  createPilotDroneJetski,
  createPilotDroneParasailing,
  deleteCaptain,
  deletePilotDroneJetski,
  deletePilotDroneParasailing,
  getCaptains,
  getPilotDroneJetskis,
  getPilotDroneParasailings,
  updateCaptain,
  updatePilotDroneJetski,
  updatePilotDroneParasailing,
  type Captain,
  type PilotDroneJetski,
  type PilotDroneParasailing,
} from "@/lib/api-client"
import { sectionHeroClass } from "@/lib/ui-style"
import { cn } from "@/lib/utils"

type CrewTab = "CAPTAIN_JETSKI" | "PILOT_DRONE_JETSKI" | "PILOT_DRONE_PARASAILING"

export default function MasterCrewPage() {
  const [activeTab, setActiveTab] = useState<CrewTab>("CAPTAIN_JETSKI")

  // Data State
  const [captains, setCaptains] = useState<Captain[]>([])
  const [pilotDroneJetskis, setPilotDroneJetskis] = useState<PilotDroneJetski[]>([])
  const [pilotDroneParasailings, setPilotDroneParasailings] = useState<PilotDroneParasailing[]>([])

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [crewName, setCrewName] = useState<string>("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Delete Confirmation Modal
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false)
  const [deletingItem, setDeletingItem] = useState<{ id: number; name: string } | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  function loadAllData(isManual = false) {
    setIsLoading(true)
    setError(null)

    Promise.all([getCaptains(), getPilotDroneJetskis(), getPilotDroneParasailings()])
      .then(([capList, pdjList, pdpList]) => {
        setCaptains(capList || [])
        setPilotDroneJetskis(pdjList || [])
        setPilotDroneParasailings(pdpList || [])
        if (isManual) {
          toast.success("Data master personil/crew berhasil diperbarui.")
        }
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat master data crew."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  useEffect(() => {
    loadAllData()
  }, [])

  function handleOpenCreate() {
    setEditingId(null)
    setCrewName("")
    setIsModalOpen(true)
  }

  function handleOpenEdit(id: number, name: string) {
    setEditingId(id)
    setCrewName(name)
    setIsModalOpen(true)
  }

  function handleOpenDelete(id: number, name: string) {
    setDeletingItem({ id, name })
    setDeleteConfirmOpen(true)
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const nameTrimmed = crewName.trim()
    if (!nameTrimmed) {
      toast.error("Nama personil wajib diisi.")
      return
    }

    setIsSubmitting(true)
    try {
      if (activeTab === "CAPTAIN_JETSKI") {
        if (editingId) {
          await updateCaptain(editingId, { name: nameTrimmed })
          toast.success("Berhasil memperbarui data Captain Jetski!")
        } else {
          await createCaptain({ name: nameTrimmed })
          toast.success("Berhasil menambahkan Captain Jetski baru!")
        }
      } else if (activeTab === "PILOT_DRONE_JETSKI") {
        if (editingId) {
          await updatePilotDroneJetski(editingId, { name: nameTrimmed })
          toast.success("Berhasil memperbarui data Pilot Drone Jetski!")
        } else {
          await createPilotDroneJetski({ name: nameTrimmed })
          toast.success("Berhasil menambahkan Pilot Drone Jetski baru!")
        }
      } else {
        if (editingId) {
          await updatePilotDroneParasailing(editingId, { name: nameTrimmed })
          toast.success("Berhasil memperbarui data Pilot Drone Parasailing!")
        } else {
          await createPilotDroneParasailing({ name: nameTrimmed })
          toast.success("Berhasil menambahkan Pilot Drone Parasailing baru!")
        }
      }

      setIsModalOpen(false)
      loadAllData()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal menyimpan data personil."
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleConfirmDelete() {
    if (!deletingItem) return

    setIsDeleting(true)
    try {
      if (activeTab === "CAPTAIN_JETSKI") {
        await deleteCaptain(deletingItem.id)
        toast.success(`Captain Jetski "${deletingItem.name}" berhasil dihapus.`)
      } else if (activeTab === "PILOT_DRONE_JETSKI") {
        await deletePilotDroneJetski(deletingItem.id)
        toast.success(`Pilot Drone Jetski "${deletingItem.name}" berhasil dihapus.`)
      } else {
        await deletePilotDroneParasailing(deletingItem.id)
        toast.success(`Pilot Drone Parasailing "${deletingItem.name}" berhasil dihapus.`)
      }

      setDeleteConfirmOpen(false)
      setDeletingItem(null)
      loadAllData()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal menghapus data."
      toast.error(msg)
    } finally {
      setIsDeleting(false)
    }
  }

  // 1. Columns Captain Jetski (Tanpa Kolom ID)
  const captainJetskiColumns: ColumnDef<Captain>[] = [
    {
      key: "name",
      header: "Nama Captain Jetski",
      cell: (item) => <span className="font-semibold text-foreground text-xs">{item.name}</span>,
    },
    {
      key: "action",
      header: "Aksi",
      align: "right",
      cell: (item) => (
        <div className="flex items-center justify-end gap-1.5">
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleOpenEdit(item.captain_id, item.name)}
            className="h-8 text-xs gap-1 border-border"
          >
            <PencilSimple className="size-3.5 text-muted-foreground" />
            <span>Edit</span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleOpenDelete(item.captain_id, item.name)}
            className="h-8 text-xs gap-1 text-destructive hover:text-destructive hover:bg-destructive/10"
          >
            <Trash className="size-3.5" />
            <span>Hapus</span>
          </Button>
        </div>
      ),
    },
  ]

  // 2. Columns Pilot Drone Jetski (Tanpa Kolom ID)
  const pilotDroneJetskiColumns: ColumnDef<PilotDroneJetski>[] = [
    {
      key: "name",
      header: "Nama Pilot Drone (Jetski)",
      cell: (item) => <span className="font-semibold text-foreground text-xs">{item.name}</span>,
    },
    {
      key: "action",
      header: "Aksi",
      align: "right",
      cell: (item) => (
        <div className="flex items-center justify-end gap-1.5">
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleOpenEdit(item.pilot_drone_jetski_id, item.name)}
            className="h-8 text-xs gap-1 border-border"
          >
            <PencilSimple className="size-3.5 text-muted-foreground" />
            <span>Edit</span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleOpenDelete(item.pilot_drone_jetski_id, item.name)}
            className="h-8 text-xs gap-1 text-destructive hover:text-destructive hover:bg-destructive/10"
          >
            <Trash className="size-3.5" />
            <span>Hapus</span>
          </Button>
        </div>
      ),
    },
  ]

  // 3. Columns Pilot Drone Parasailing (Tanpa Kolom ID)
  const pilotDroneParasailingColumns: ColumnDef<PilotDroneParasailing>[] = [
    {
      key: "name",
      header: "Nama Pilot Drone (Parasailing)",
      cell: (item) => <span className="font-semibold text-foreground text-xs">{item.name}</span>,
    },
    {
      key: "action",
      header: "Aksi",
      align: "right",
      cell: (item) => (
        <div className="flex items-center justify-end gap-1.5">
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleOpenEdit(item.pilot_drone_parasailing_id, item.name)}
            className="h-8 text-xs gap-1 border-border"
          >
            <PencilSimple className="size-3.5 text-muted-foreground" />
            <span>Edit</span>
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => handleOpenDelete(item.pilot_drone_parasailing_id, item.name)}
            className="h-8 text-xs gap-1 text-destructive hover:text-destructive hover:bg-destructive/10"
          >
            <Trash className="size-3.5" />
            <span>Hapus</span>
          </Button>
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <PageHeader
        className={sectionHeroClass}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadAllData(true)}
              disabled={isLoading}
              className="gap-1.5"
            >
              <ArrowClockwise
                className={cn("size-4", isLoading && "animate-spin")}
              />
              Segarkan Data
            </Button>
          </>
        }
      >
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">
          MASTER DATA PERSONIL
        </p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">
          Captain & Pilot Drone
        </h1>
        <p className="text-muted-foreground">
          Kelola master data personil: Captain Jetski, Pilot Drone Jetski, dan Pilot
          Drone Parasailing.
        </p>
      </PageHeader>

      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Gagal Memuat Data</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* Metric Cards Summary (3 Kategori) */}
      <MetricCardGrid cols={3}>
        <MetricCard
          title="Captain Jetski"
          value={captains.length}
          description="Pemandu Trip Jetski"
          tone="orange"
          icon={<Waves className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Pilot Drone Jetski"
          value={pilotDroneJetskis.length}
          description="Dokumentasi Udara Jetski"
          tone="purple"
          icon={<AirplaneTilt className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Pilot Drone Parasailing"
          value={pilotDroneParasailings.length}
          description="Dokumentasi Udara Parasailing"
          tone="sky"
          icon={<Parachute className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
      </MetricCardGrid>

      {/* Tab Navigation & Content */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(val as CrewTab)}
        className="w-full space-y-4"
      >
        <div className="overflow-x-auto pb-1">
          <TabsList className="inline-flex h-auto p-1 bg-muted/60 border border-border/60 rounded-xl gap-1 flex-wrap">
            <TabsTrigger
              value="CAPTAIN_JETSKI"
              className="gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg data-active:bg-background data-active:text-primary data-active:shadow-xs data-active:border data-active:border-primary/30 transition-all cursor-pointer"
            >
              <Waves className="size-4 text-primary" />
              <span>Captain Jetski ({captains.length})</span>
            </TabsTrigger>

            <TabsTrigger
              value="PILOT_DRONE_JETSKI"
              className="gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg data-active:bg-background data-active:text-purple-600 dark:data-active:text-purple-400 data-active:shadow-xs data-active:border data-active:border-purple-500/30 transition-all cursor-pointer"
            >
              <AirplaneTilt className="size-4 text-purple-500" />
              <span>Pilot Drone Jetski ({pilotDroneJetskis.length})</span>
            </TabsTrigger>

            <TabsTrigger
              value="PILOT_DRONE_PARASAILING"
              className="gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg data-active:bg-background data-active:text-sky-600 dark:data-active:text-sky-400 data-active:shadow-xs data-active:border data-active:border-sky-500/30 transition-all cursor-pointer"
            >
              <Parachute className="size-4 text-sky-500" />
              <span>Pilot Drone Parasailing ({pilotDroneParasailings.length})</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="CAPTAIN_JETSKI" className="focus-visible:outline-none">
          <DataTable
            title="Daftar Captain Jetski"
            icon={<Waves className="size-5 text-primary" />}
            columns={captainJetskiColumns}
            data={captains}
            isLoading={isLoading}
            searchPlaceholder="Cari nama captain jetski..."
            searchableKey={(item) => item.name}
            emptyTitle="Belum Ada Captain Jetski"
            emptyDescription="Klik tombol 'Tambah Captain Jetski' untuk mendaftarkan nama pemandu."
            actionSlot={
              <PermissionGate permission="MASTER_MANAGE">
                <Button
                  onClick={handleOpenCreate}
                  className="font-semibold gap-1.5"
                >
                  <Plus className="size-4" weight="bold" />
                  <span>Tambah Captain Jetski</span>
                </Button>
              </PermissionGate>
            }
          />
        </TabsContent>

        <TabsContent value="PILOT_DRONE_JETSKI" className="focus-visible:outline-none">
          <DataTable
            title="Daftar Pilot Drone Dokumentasi Jetski"
            icon={<AirplaneTilt className="size-5 text-purple-500" />}
            columns={pilotDroneJetskiColumns}
            data={pilotDroneJetskis}
            isLoading={isLoading}
            searchPlaceholder="Cari nama pilot drone jetski..."
            searchableKey={(item) => item.name}
            emptyTitle="Belum Ada Pilot Drone Jetski"
            emptyDescription="Klik tombol 'Tambah Pilot Drone Jetski' untuk mendaftarkan pilot drone dokumentasi jetski."
            actionSlot={
              <PermissionGate permission="MASTER_MANAGE">
                <Button
                  onClick={handleOpenCreate}
                  className="font-semibold gap-1.5"
                >
                  <Plus className="size-4" weight="bold" />
                  <span>Tambah Pilot Drone Jetski</span>
                </Button>
              </PermissionGate>
            }
          />
        </TabsContent>

        <TabsContent value="PILOT_DRONE_PARASAILING" className="focus-visible:outline-none">
          <DataTable
            title="Daftar Pilot Drone Dokumentasi Parasailing"
            icon={<Parachute className="size-5 text-sky-500" />}
            columns={pilotDroneParasailingColumns}
            data={pilotDroneParasailings}
            isLoading={isLoading}
            searchPlaceholder="Cari nama pilot drone parasailing..."
            searchableKey={(item) => item.name}
            emptyTitle="Belum Ada Pilot Drone Parasailing"
            emptyDescription="Klik tombol 'Tambah Pilot Drone Parasailing' untuk mendaftarkan pilot drone dokumentasi parasailing."
            actionSlot={
              <PermissionGate permission="MASTER_MANAGE">
                <Button
                  onClick={handleOpenCreate}
                  className="font-semibold gap-1.5"
                >
                  <Plus className="size-4" weight="bold" />
                  <span>Tambah Pilot Drone Parasailing</span>
                </Button>
              </PermissionGate>
            }
          />
        </TabsContent>
      </Tabs>

      {/* Modal Form Tambah / Edit */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-2 text-primary">
              <IdentificationBadge className="size-6" weight="bold" />
              <DialogTitle className="text-lg font-bold text-foreground">
                {editingId
                  ? activeTab === "CAPTAIN_JETSKI"
                    ? "Edit Captain Jetski"
                    : activeTab === "PILOT_DRONE_JETSKI"
                      ? "Edit Pilot Drone Jetski"
                      : "Edit Pilot Drone Parasailing"
                  : activeTab === "CAPTAIN_JETSKI"
                    ? "Tambah Captain Jetski"
                    : activeTab === "PILOT_DRONE_JETSKI"
                      ? "Tambah Pilot Drone Jetski"
                      : "Tambah Pilot Drone Parasailing"}
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs">
              Masukkan nama lengkap personil. Nama bersifat unik dan tidak boleh duplikat.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit} className="space-y-4 my-2">
            <FieldGroup>
              <Field>
                <FieldLabel className="text-xs font-semibold text-foreground">
                  Nama Personil <span className="text-destructive">*</span>
                </FieldLabel>
                <Input
                  value={crewName}
                  onChange={(e) => setCrewName(e.target.value)}
                  placeholder="contoh: Budi Siregar / Alex Pratama"
                  className="mt-1"
                  required
                  autoFocus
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
                className="font-semibold gap-1.5"
              >
                {isSubmitting ? <Spinner className="size-4" /> : null}
                <span>{editingId ? "Simpan Perubahan" : "Simpan Personil"}</span>
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Konfirmasi Hapus */}
      <Dialog open={deleteConfirmOpen} onOpenChange={setDeleteConfirmOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-2 text-destructive">
              <Trash className="size-6" weight="bold" />
              <DialogTitle className="text-lg font-bold text-foreground">
                Konfirmasi Hapus Personil
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs">
              Apakah Anda yakin ingin menghapus data personil{" "}
              <strong className="text-foreground font-semibold">
                &ldquo;{deletingItem?.name}&rdquo;
              </strong>
              ? Tindakan ini tidak dapat dibatalkan.
            </DialogDescription>
          </DialogHeader>

          <DialogFooter className="gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setDeleteConfirmOpen(false)}
              disabled={isDeleting}
            >
              Batal
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isDeleting}
              className="font-semibold gap-1.5"
            >
              {isDeleting ? <Spinner className="size-4" /> : <Trash className="size-4" />}
              <span>Hapus Data</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
