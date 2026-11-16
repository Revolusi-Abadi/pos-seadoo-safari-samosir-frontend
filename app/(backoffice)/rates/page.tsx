"use client"

import { PageHeader } from "@/components/page-header"
import {
  AirplaneTilt,
  ArrowClockwise,
  CurrencyCircleDollar,
  HandCoins,
  Handshake,
  Parachute,
  PencilSimple,
  Plus,
  Waves,
} from "@phosphor-icons/react"
import { useEffect, useMemo, useState } from "react"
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
import { RupiahInput } from "@/components/ui/rupiah-input"
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
import { PermissionGate } from "@/components/permission-gate"
import { Spinner } from "@/components/ui/spinner"
import {
  ApiError,
  createDroneRate,
  createJetskiRate,
  createParasailingRate,
  createPartnerRate,
  getDroneRates,
  getJetskiRates,
  getParasailingRates,
  getPartnerRates,
  updateDroneRate,
  updateJetskiRate,
  updateParasailingRate,
  updatePartnerRate,
  type DroneRate,
  type JetskiRate,
  type ParasailingRate,
  type PartnerRate,
} from "@/lib/api-client"
import { sectionHeroClass } from "@/lib/ui-style"
import { cn, formatRupiah } from "@/lib/utils"

type RateTab = "JETSKI" | "PARASAILING" | "DRONE_JETSKI" | "DRONE_PARASAILING" | "WAHANA_PARTNER"

export default function MasterRatesPage() {
  const [activeTab, setActiveTab] = useState<RateTab>("JETSKI")

  // Data State
  const [jetskiRates, setJetskiRates] = useState<JetskiRate[]>([])
  const [parasailingRates, setParasailingRates] = useState<ParasailingRate[]>([])
  const [droneRates, setDroneRates] = useState<DroneRate[]>([])
  const [partnerRates, setPartnerRates] = useState<PartnerRate[]>([])

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Modal State (Create & Edit)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [rateName, setRateName] = useState<string>("")
  const [price, setPrice] = useState<string>("")
  const [pilotCommission, setPilotCommission] = useState<string>("")
  const [remark, setRemark] = useState<string>("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  function loadAllData(isManual = false) {
    setIsLoading(true)
    setError(null)

    Promise.all([getJetskiRates(), getParasailingRates(), getDroneRates(), getPartnerRates()])
      .then(([jRates, pRates, dRates, ptRates]) => {
        setJetskiRates(jRates || [])
        setParasailingRates(pRates || [])
        setDroneRates(dRates || [])
        setPartnerRates(ptRates || [])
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

  // Filter Drone Rates
  const droneJetskiRates = useMemo(
    () => droneRates.filter((r) => !r.service_type || r.service_type === "JETSKI"),
    [droneRates]
  )

  const droneParasailingRates = useMemo(
    () => droneRates.filter((r) => r.service_type === "PARASAILING"),
    [droneRates]
  )

  // Modal Open Handlers
  function handleOpenCreate() {
    setEditingId(null)
    if (activeTab === "DRONE_PARASAILING") {
      setRateName("Cinematic (CM)")
      setPrice("200000")
      setPilotCommission("50000")
      setRemark("Dokumentasi Drone Parasailing Cinematic (CM)")
    } else {
      setRateName("")
      setPrice("")
      setPilotCommission("")
      setRemark("")
    }
    setIsModalOpen(true)
  }

  function handleOpenEditJetski(rate: JetskiRate) {
    setEditingId(rate.jetski_rate_id)
    setRateName(rate.rate_name)
    setPrice(String(rate.price))
    setPilotCommission("")
    setRemark(rate.remark || "")
    setIsModalOpen(true)
  }

  function handleOpenEditParasailing(rate: ParasailingRate) {
    setEditingId(rate.parasailing_rate_id)
    setRateName(rate.rate_name)
    setPrice(String(rate.price))
    setPilotCommission("")
    setRemark(rate.remark || "")
    setIsModalOpen(true)
  }

  function handleOpenEditDrone(rate: DroneRate) {
    setEditingId(rate.drone_rate_id)
    setRateName(rate.rate_name)
    setPrice(String(rate.price))
    setPilotCommission(String(rate.captain_commission ?? rate.pilot_commission ?? 0))
    setRemark(rate.remark || "")
    setIsModalOpen(true)
  }

  function handleOpenEditPartner(rate: PartnerRate) {
    setEditingId(rate.partner_rate_id)
    setRateName(rate.rate_name)
    setPrice(String(rate.price))
    setPilotCommission(String(rate.commission))
    setRemark(rate.remark || "")
    setIsModalOpen(true)
  }

  // Submit Handler
  async function handleSaveRate(e: React.FormEvent) {
    e.preventDefault()
    if (!rateName.trim()) {
      toast.error("Nama paket tarif wajib diisi.")
      return
    }

    const numPrice = Number(price)
    if (!numPrice || numPrice <= 0) {
      toast.error("Nominal harga harus lebih dari Rp 0.")
      return
    }

    setIsSubmitting(true)
    try {
      if (activeTab === "JETSKI") {
        const payload = {
          rate_name: rateName.trim(),
          price: numPrice,
          remark: remark.trim() || undefined,
        }

        if (editingId) {
          await updateJetskiRate(editingId, payload)
          toast.success("Tarif Jetski berhasil diperbarui.")
        } else {
          await createJetskiRate(payload)
          toast.success("Tarif Jetski baru berhasil ditambahkan.")
        }
      } else if (activeTab === "PARASAILING") {
        const payload = {
          rate_name: rateName.trim(),
          price: numPrice,
          remark: remark.trim() || undefined,
        }

        if (editingId) {
          await updateParasailingRate(editingId, payload)
          toast.success("Tarif Parasailing berhasil diperbarui.")
        } else {
          await createParasailingRate(payload)
          toast.success("Tarif Parasailing baru berhasil ditambahkan.")
        }
      } else if (activeTab === "DRONE_JETSKI") {
        const numCommission = Number(pilotCommission || 0)
        const payload = {
          service_type: "JETSKI" as const,
          rate_name: rateName.trim(),
          price: numPrice,
          captain_commission: numCommission,
          pilot_commission: numCommission,
          remark: remark.trim() || undefined,
        }

        if (editingId) {
          await updateDroneRate(editingId, payload)
          toast.success("Tarif Drone Jetski berhasil diperbarui.")
        } else {
          await createDroneRate(payload)
          toast.success("Tarif Drone Jetski baru berhasil ditambahkan.")
        }
      } else if (activeTab === "DRONE_PARASAILING") {
        const numCommission = Number(pilotCommission || 0)
        const payload = {
          service_type: "PARASAILING" as const,
          rate_name: rateName.trim(),
          price: numPrice,
          captain_commission: numCommission,
          pilot_commission: numCommission,
          remark: remark.trim() || undefined,
        }

        if (editingId) {
          await updateDroneRate(editingId, payload)
          toast.success("Tarif Drone Parasailing berhasil diperbarui.")
        } else {
          await createDroneRate(payload)
          toast.success("Tarif Drone Parasailing baru berhasil ditambahkan.")
        }
      } else if (activeTab === "WAHANA_PARTNER") {
        const numCommission = Number(pilotCommission || 0)
        const payload = {
          rate_name: rateName.trim(),
          price: numPrice,
          commission: numCommission,
          remark: remark.trim() || undefined,
        }

        if (editingId) {
          await updatePartnerRate(editingId, payload)
          toast.success("Tarif Wahana Partner berhasil diperbarui.")
        } else {
          await createPartnerRate(payload)
          toast.success("Tarif Wahana Partner baru berhasil ditambahkan.")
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
      header: "Nama Paket Jetski",
      sortable: true,
      cell: (item) => <span className="font-semibold text-foreground text-xs">{item.rate_name}</span>,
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
      key: "captain_commission",
      header: "Komisi Pilot",
      align: "right",
      sortable: true,
      cell: (item) => {
        const comm = item.captain_commission ?? item.pilot_commission ?? 0
        return (
          <span className="font-mono text-xs font-semibold text-emerald-600 dark:text-emerald-400">
            {comm > 0 ? formatRupiah(comm) : "-"}
          </span>
        )
      },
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

  // 4. Table Columns Partner Rates
  const partnerColumns: ColumnDef<PartnerRate>[] = [
    {
      key: "rate_name",
      header: "Nama Paket Wahana Partner",
      sortable: true,
      cell: (item) => <span className="font-semibold text-foreground text-xs">{item.rate_name}</span>,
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
      key: "commission",
      header: "Komisi Penyedia (Rekanan)",
      align: "right",
      sortable: true,
      cell: (item) => (
        <span className="font-mono text-xs font-semibold text-teal-600 dark:text-teal-400">
          {item.commission > 0 ? formatRupiah(item.commission) : "-"}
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
            onClick={() => handleOpenEditPartner(item)}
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
          MASTER DATA HARGA & TIKET
        </p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">
          Tarif Layanan & Wisata
        </h1>
        <p className="text-muted-foreground">
          Kelola master tarif tiket wisata: Paket Jetski, Speedboat Parasailing,
          Drone Jetski, dan Drone Parasailing.
        </p>
      </PageHeader>

      {error ? (
        <Alert variant="destructive">
          <AlertTitle>Gagal Memuat Data Tarif</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* Metric Cards Summary */}
      <MetricCardGrid cols={5}>
        <MetricCard
          title="Paket Jetski"
          value={jetskiRates.length}
          description="Pilihan durasi safari jetski"
          tone="orange"
          icon={<Waves className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Paket Parasailing"
          value={parasailingRates.length}
          description="Wahana terbang speedboat"
          tone="indigo"
          icon={<Parachute className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Wahana Partner"
          value={partnerRates.length}
          description="Pihak rekanan eksternal"
          tone="emerald"
          icon={<Handshake className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Drone Jetski"
          value={droneJetskiRates.length}
          description="Paket dokumentasi jetski"
          tone="purple"
          icon={<AirplaneTilt className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Drone Parasailing"
          value={droneParasailingRates.length}
          description="Dokumentasi Cinematic (CM)"
          tone="sky"
          icon={<HandCoins className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
      </MetricCardGrid>

      {/* Tab Navigation & Content */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(val as RateTab)}
        className="w-full space-y-4"
      >
        <div className="overflow-x-auto pb-1">
          <TabsList className="inline-flex h-auto p-1 bg-muted/60 border border-border/60 rounded-xl gap-1 flex-wrap">
            <TabsTrigger
              value="JETSKI"
              className="gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg data-active:bg-background data-active:text-sky-600 dark:data-active:text-sky-400 data-active:shadow-xs data-active:border data-active:border-sky-500/30 transition-all cursor-pointer"
            >
              <Waves className="size-4 text-sky-500" />
              <span>Tarif Jetski ({jetskiRates.length})</span>
            </TabsTrigger>

            <TabsTrigger
              value="PARASAILING"
              className="gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg data-active:bg-background data-active:text-indigo-600 dark:data-active:text-indigo-400 data-active:shadow-xs data-active:border data-active:border-indigo-500/30 transition-all cursor-pointer"
            >
              <Parachute className="size-4 text-indigo-500" />
              <span>Tarif Parasailing ({parasailingRates.length})</span>
            </TabsTrigger>

            <TabsTrigger
              value="WAHANA_PARTNER"
              className="gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg data-active:bg-background data-active:text-teal-600 dark:data-active:text-teal-400 data-active:shadow-xs data-active:border data-active:border-teal-500/30 transition-all cursor-pointer"
            >
              <Handshake className="size-4 text-teal-500" />
              <span>Wahana Partner ({partnerRates.length})</span>
            </TabsTrigger>

            <TabsTrigger
              value="DRONE_JETSKI"
              className="gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg data-active:bg-background data-active:text-purple-600 dark:data-active:text-purple-400 data-active:shadow-xs data-active:border data-active:border-purple-500/30 transition-all cursor-pointer"
            >
              <AirplaneTilt className="size-4 text-purple-500" />
              <span>Tarif Drone Jetski ({droneJetskiRates.length})</span>
            </TabsTrigger>

            <TabsTrigger
              value="DRONE_PARASAILING"
              className="gap-2 px-3.5 py-2 text-xs font-semibold rounded-lg data-active:bg-background data-active:text-emerald-600 dark:data-active:text-emerald-400 data-active:shadow-xs data-active:border data-active:border-emerald-500/30 transition-all cursor-pointer"
            >
              <AirplaneTilt className="size-4 text-emerald-500" />
              <span>Tarif Drone Parasailing ({droneParasailingRates.length})</span>
            </TabsTrigger>
          </TabsList>
        </div>

        <TabsContent value="JETSKI" className="focus-visible:outline-none">
          <DataTable
            title="Daftar Tarif Paket Jetski"
            icon={<Waves className="size-5 text-sky-500" />}
            columns={jetskiColumns}
            data={jetskiRates}
            isLoading={isLoading}
            searchPlaceholder="Cari nama paket jetski..."
            searchableKey={(item) => item.rate_name}
            actionSlot={
              <PermissionGate permission="MASTER_MANAGE">
                <Button
                  onClick={handleOpenCreate}
                  className="font-semibold gap-1.5"
                >
                  <Plus className="size-4" weight="bold" />
                  <span>Tambah Tarif Jetski</span>
                </Button>
              </PermissionGate>
            }
          />
        </TabsContent>

        <TabsContent value="PARASAILING" className="focus-visible:outline-none">
          <DataTable
            title="Daftar Tarif Parasailing Boat"
            icon={<Parachute className="size-5 text-indigo-500" />}
            columns={parasailingColumns}
            data={parasailingRates}
            isLoading={isLoading}
            searchPlaceholder="Cari nama paket parasailing..."
            searchableKey={(item) => item.rate_name}
            actionSlot={
              <PermissionGate permission="MASTER_MANAGE">
                <Button
                  onClick={handleOpenCreate}
                  className="font-semibold gap-1.5"
                >
                  <Plus className="size-4" weight="bold" />
                  <span>Tambah Tarif Parasailing</span>
                </Button>
              </PermissionGate>
            }
          />
        </TabsContent>

        <TabsContent value="WAHANA_PARTNER" className="focus-visible:outline-none">
          <DataTable
            title="Daftar Tarif Wahana Partner (Pihak Ketiga)"
            icon={<Handshake className="size-5 text-teal-500" />}
            columns={partnerColumns}
            data={partnerRates}
            isLoading={isLoading}
            searchPlaceholder="Cari nama wahana partner..."
            searchableKey={(item) => item.rate_name}
            actionSlot={
              <PermissionGate permission="MASTER_MANAGE">
                <Button
                  onClick={handleOpenCreate}
                  className="font-semibold gap-1.5 bg-teal-600 hover:bg-teal-700 text-white"
                >
                  <Plus className="size-4" weight="bold" />
                  <span>Tambah Tarif Wahana Partner</span>
                </Button>
              </PermissionGate>
            }
          />
        </TabsContent>

        <TabsContent value="DRONE_JETSKI" className="focus-visible:outline-none">
          <DataTable
            title="Daftar Tarif Dokumentasi Drone Safari Jetski"
            icon={<AirplaneTilt className="size-5 text-purple-500" />}
            columns={droneColumns}
            data={droneJetskiRates}
            isLoading={isLoading}
            searchPlaceholder="Cari nama paket drone jetski..."
            searchableKey={(item) => item.rate_name}
            actionSlot={
              <PermissionGate permission="MASTER_MANAGE">
                <Button
                  onClick={handleOpenCreate}
                  className="font-semibold gap-1.5 bg-purple-600 hover:bg-purple-700 text-white"
                >
                  <Plus className="size-4" weight="bold" />
                  <span>Tambah Tarif Drone Jetski</span>
                </Button>
              </PermissionGate>
            }
          />
        </TabsContent>

        <TabsContent value="DRONE_PARASAILING" className="focus-visible:outline-none">
          <DataTable
            title="Daftar Tarif Dokumentasi Drone Parasailing"
            icon={<AirplaneTilt className="size-5 text-emerald-500" />}
            columns={droneColumns}
            data={droneParasailingRates}
            isLoading={isLoading}
            searchPlaceholder="Cari nama paket drone parasailing..."
            searchableKey={(item) => item.rate_name}
            actionSlot={
              droneParasailingRates.length === 0 ? (
                <PermissionGate permission="MASTER_MANAGE">
                  <Button
                    onClick={handleOpenCreate}
                    className="font-semibold gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    <Plus className="size-4" weight="bold" />
                    <span>Tambah Tarif Drone Parasailing</span>
                  </Button>
                </PermissionGate>
              ) : undefined
            }
          />
        </TabsContent>
      </Tabs>

      {/* Create / Edit Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <DialogTitle className="text-base font-bold text-foreground">
                {editingId
                  ? activeTab === "JETSKI"
                    ? "Edit Tarif Jetski"
                    : activeTab === "PARASAILING"
                      ? "Edit Tarif Parasailing"
                      : activeTab === "DRONE_JETSKI"
                        ? "Edit Tarif Drone Jetski"
                        : activeTab === "DRONE_PARASAILING"
                          ? "Edit Tarif Drone Parasailing"
                          : "Edit Tarif Wahana Partner"
                  : activeTab === "JETSKI"
                    ? "Tambah Tarif Jetski"
                    : activeTab === "PARASAILING"
                      ? "Tambah Tarif Parasailing"
                      : activeTab === "DRONE_JETSKI"
                        ? "Tambah Tarif Drone Jetski"
                        : activeTab === "DRONE_PARASAILING"
                          ? "Tambah Tarif Drone Parasailing"
                          : "Tambah Tarif Wahana Partner"}
              </DialogTitle>
            </div>
            <DialogDescription className="text-xs">
              Konfigurasi harga satuan, komisi rekanan/pilot, dan keterangan layanan wisata.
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
                        : activeTab === "WAHANA_PARTNER"
                          ? "contoh: Banana Boat / Donut Boat / ATV"
                          : activeTab === "DRONE_JETSKI"
                            ? "contoh: File Only (FO) / Cinematic (CM)"
                            : "contoh: Cinematic (CM)"
                  }
                  className="mt-1 text-xs"
                  required
                  autoFocus
                />
              </Field>

              <Field>
                <FieldLabel className="text-xs font-semibold text-foreground">
                  Harga Tiket (Rp) *
                </FieldLabel>
                <RupiahInput
                  value={price}
                  onValueChange={(val) => setPrice(String(val))}
                  placeholder="contoh: 200.000"
                  className="mt-1 font-mono text-xs"
                  required
                />
              </Field>

              {activeTab === "DRONE_JETSKI" || activeTab === "DRONE_PARASAILING" || activeTab === "WAHANA_PARTNER" ? (
                <Field>
                  <FieldLabel className="text-xs font-semibold text-foreground">
                    {activeTab === "WAHANA_PARTNER" ? "Komisi Penyedia / Rekanan (Rp) *" : "Komisi Pilot (Rp) *"}
                  </FieldLabel>
                  <RupiahInput
                    value={pilotCommission}
                    onValueChange={(val) => setPilotCommission(String(val))}
                    placeholder="contoh: 50.000"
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
