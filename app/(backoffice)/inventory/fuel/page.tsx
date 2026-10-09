"use client"

import {
  ArrowClockwise,
  Clock,
  CurrencyCircleDollar,
  Drop,
  GasPump,
  Plus,
  Waves,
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import {
  ApiError,
  createFuelTransaction,
  getBBMList,
  getFuelTransactions,
  getJetskis,
  type BBM,
  type FuelTransaction,
  type Jetski,
} from "@/lib/api-client"
import { sectionHeroClass } from "@/lib/ui-style"
import { cn, formatRupiah } from "@/lib/utils"

export default function FuelInventoryPage() {
  const [transactions, setTransactions] = useState<FuelTransaction[]>([])
  const [jetskis, setJetskis] = useState<Jetski[]>([])
  const [bbmList, setBbmList] = useState<BBM[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [modalDate, setModalDate] = useState<string>(() => new Date().toISOString().split("T")[0])
  const [modalJetskiId, setModalJetskiId] = useState<string>("")
  const [modalBBMId, setModalBBMId] = useState<string>("")
  const [modalLiters, setModalLiters] = useState<string>("20")
  const [modalCost, setModalCost] = useState<string>("274000") // default estimate 20L
  const [modalRef, setModalRef] = useState<string>("")

  function loadData() {
    setIsLoading(true)
    setError(null)

    Promise.all([getFuelTransactions(), getJetskis(), getBBMList({ is_active: true })])
      .then(([fuelList, jetskiList, activeBBMList]) => {
        setTransactions(fuelList)
        setJetskis(jetskiList)
        setBbmList(activeBBMList)

        if (jetskiList.length > 0 && !modalJetskiId) {
          setModalJetskiId(String(jetskiList[0].jetski_id))
        }

        if (activeBBMList.length > 0) {
          setModalBBMId((prev) => {
            const current = prev || String(activeBBMList[0].bbm_id)
            const matchedBbm = activeBBMList.find((b) => String(b.bbm_id) === current) || activeBBMList[0]
            const litersNum = Number(modalLiters) || 0
            if (matchedBbm && litersNum > 0) {
              setModalCost(String(Math.round(litersNum * matchedBbm.price_per_liter)))
            }
            return String(matchedBbm.bbm_id)
          })
        }
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat data transaksi BBM."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  useEffect(() => {
    loadData()
  }, [])

  function handleBBMChange(bbmIdStr: string) {
    setModalBBMId(bbmIdStr)
    const selectedBBM = bbmList.find((b) => String(b.bbm_id) === bbmIdStr)
    const litersNum = Number(modalLiters) || 0
    if (selectedBBM && litersNum > 0) {
      setModalCost(String(Math.round(litersNum * selectedBBM.price_per_liter)))
    }
  }

  function handleLitersChange(val: string) {
    setModalLiters(val)
    const litersNum = Number(val) || 0
    const selectedBBM = bbmList.find((b) => String(b.bbm_id) === modalBBMId)
    if (selectedBBM && litersNum > 0) {
      setModalCost(String(Math.round(litersNum * selectedBBM.price_per_liter)))
    }
  }

  // Summary Metrics
  const stats = useMemo(() => {
    const totalTrx = transactions.length
    const totalLiters = transactions.reduce((sum, t) => sum + (t.fuel_added || 0), 0)
    const totalCost = transactions.reduce((sum, t) => sum + (t.fuel_cost || 0), 0)
    const avgConsumption = totalTrx > 0 ? (totalLiters / totalTrx).toFixed(1) : "0.0"

    return {
      totalTrx,
      totalLiters,
      totalCost,
      avgConsumption,
    }
  }, [transactions])

  const columns: ColumnDef<FuelTransaction>[] = [
    {
      key: "transaction_date",
      header: "Tanggal",
      accessorKey: "transaction_date",
      sortable: true,
      className: "text-xs text-muted-foreground font-mono",
      cell: (t) => (t.transaction_date ? t.transaction_date.split("T")[0] : "-"),
    },
    {
      key: "fuel_transaction_number",
      header: "Kode Transaksi",
      accessorKey: "fuel_transaction_number",
      sortable: true,
      className: "font-mono text-xs font-semibold text-orange-600 dark:text-orange-400",
    },
    {
      key: "jetski_name",
      header: "Armada Jetski",
      cell: (t) => (
        <div>
          <div className="flex items-center gap-1.5 font-medium text-foreground">
            <Waves className="size-4 text-orange-500 shrink-0" />
            <span>{t.jetski?.jetski_name || `Unit #${t.jetski_id}`}</span>
          </div>
          <span className="text-[11px] text-muted-foreground font-mono">
            {t.jetski?.jetski_code} ({t.jetski?.outlet?.outlet_name || "Samosir"})
          </span>
        </div>
      ),
    },
    {
      key: "bbm_name",
      header: "Jenis BBM",
      cell: (t) => {
        const name = t.bbm?.bbm_name || (t.bbm_id ? `BBM #${t.bbm_id}` : "-")
        return (
          <div className="flex items-center gap-1.5 font-medium text-foreground">
            <GasPump className="size-3.5 text-orange-500 shrink-0" />
            <span>{name}</span>
          </div>
        )
      },
    },
    {
      key: "fuel_added",
      header: "Liter Masuk",
      accessorKey: "fuel_added",
      sortable: true,
      align: "right",
      className: "font-bold text-foreground font-mono",
      cell: (t) => `${(t.fuel_added || 0).toFixed(1)} L`,
    },
    {
      key: "price_per_liter",
      header: "Harga / L",
      align: "right",
      className: "text-xs font-mono text-muted-foreground",
      cell: (t) => {
        const price = t.price_per_liter ?? t.bbm?.price_per_liter
        return price ? formatRupiah(price) : "-"
      },
    },
    {
      key: "fuel_cost",
      header: "Total Biaya",
      accessorKey: "fuel_cost",
      sortable: true,
      align: "right",
      className: "font-semibold text-emerald-600 dark:text-emerald-400 font-mono",
      cell: (t) => formatRupiah(t.fuel_cost || 0),
    },
    {
      key: "reference_number",
      header: "No. Referensi / Struk",
      accessorKey: "reference_number",
      className: "text-xs font-mono text-muted-foreground",
      cell: (t) => t.reference_number || "-",
    },
  ]

  const selectedBBM = useMemo(() => {
    return bbmList.find((b) => String(b.bbm_id) === modalBBMId) || null
  }, [bbmList, modalBBMId])

  async function handleCreateFuel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!modalJetskiId) {
      toast.error("Pilih armada jetski.")
      return
    }

    if (!modalBBMId) {
      toast.error("Pilih jenis BBM.")
      return
    }

    const litersNum = Number(modalLiters)
    if (isNaN(litersNum) || litersNum <= 0) {
      toast.error("Volume liter pengisian harus lebih dari 0.")
      return
    }

    setIsSubmitting(true)
    try {
      await createFuelTransaction({
        transaction_date: modalDate,
        jetski_id: Number(modalJetskiId),
        bbm_id: Number(modalBBMId),
        price_per_liter: selectedBBM?.price_per_liter,
        fuel_added: litersNum,
        fuel_used: 0,
        fuel_cost: modalCost ? Number(modalCost) : undefined,
        reference_number: modalRef || undefined,
      })

      toast.success("Transaksi pengisian BBM berhasil dicatat!")
      setIsModalOpen(false)
      setModalRef("")
      loadData()
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Gagal mencatat pengisian BBM."
      toast.error(msg)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className={sectionHeroClass}>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">INVENTORY & BBM</p>
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Transaksi BBM & Konsumsi Armada</h1>
            <p className="text-muted-foreground">
              Pencatatan pengisian bahan bakar jetski, audit biaya operasional, dan tracking konsumsi per jam mesin (*hour meter*).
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
            <Button
              onClick={() => setIsModalOpen(true)}
              className="bg-orange-500 text-white hover:bg-orange-600 gap-1.5"
            >
              <Plus className="size-4" weight="bold" /> Catat Pengisian BBM
            </Button>
          </div>
        </div>
      </div>

      {error ? (
        <Alert variant="destructive">
          <WarningCircle className="size-5" weight="fill" />
          <AlertTitle>Gagal Memuat Transaksi BBM</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* Metric Cards */}
      <MetricCardGrid cols={4}>
        <MetricCard
          title="Total Pengisian"
          value={`${stats.totalLiters.toFixed(1)} L`}
          description={`${stats.totalTrx} kali pengisian`}
          tone="orange"
          icon={<Drop className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Total Biaya BBM"
          value={formatRupiah(stats.totalCost)}
          description="Pengeluaran bahan bakar"
          tone="emerald"
          icon={<CurrencyCircleDollar className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Rata-rata Isi / Sesi"
          value={`${stats.avgConsumption} L`}
          description="Volume per pengisian"
          tone="sky"
          icon={<GasPump className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Jenis BBM Terdaftar"
          value={`${bbmList.length} Jenis`}
          description={selectedBBM ? `${selectedBBM.bbm_name} (${formatRupiah(selectedBBM.price_per_liter)}/L)` : "Master BBM Aktif"}
          tone="purple"
          icon={<Clock className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
      </MetricCardGrid>

      <DataTable
        title="Riwayat Pengisian BBM"
        icon={<Drop className="size-5 text-orange-500" />}
        columns={columns}
        data={transactions}
        isLoading={isLoading}
        showDateFilter
        dateKey="transaction_date"
        searchPlaceholder="Cari kode transaksi atau armada jetski..."
        actionSlot={
          <Button
            onClick={() => setIsModalOpen(true)}
            className="bg-orange-500 text-white hover:bg-orange-600 gap-1.5"
          >
            <Plus className="size-4" weight="bold" /> Catat Pengisian BBM
          </Button>
        }
      />

      {/* Record Fuel Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Catat Pengisian Bahan Bakar</DialogTitle>
            <DialogDescription>
              Input data pengisian BBM untuk unit armada jetski operasional. Biaya total dihitung otomatis berdasarkan jenis BBM.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleCreateFuel} className="space-y-4">
            <FieldGroup className="space-y-3">
              <Field>
                <FieldLabel htmlFor="fuel_date">Tanggal Pengisian *</FieldLabel>
                <Input
                  id="fuel_date"
                  type="date"
                  value={modalDate}
                  onChange={(e) => setModalDate(e.target.value)}
                  required
                />
              </Field>

              <Field>
                <FieldLabel htmlFor="fuel_jetski">Pilih Unit Jetski *</FieldLabel>
                <Select value={modalJetskiId} onValueChange={(val) => setModalJetskiId(val ?? "")}>
                  <SelectTrigger id="fuel_jetski">
                    <SelectValue placeholder="Pilih Armada Jetski" />
                  </SelectTrigger>
                  <SelectContent>
                    {jetskis.map((j) => (
                      <SelectItem key={j.jetski_id} value={String(j.jetski_id)}>
                        {j.jetski_code} — {j.jetski_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <Field>
                <FieldLabel htmlFor="fuel_bbm">Jenis BBM (Master BBM) *</FieldLabel>
                <Select value={modalBBMId} onValueChange={(val) => handleBBMChange(val ?? "")}>
                  <SelectTrigger id="fuel_bbm">
                    <SelectValue placeholder="Pilih Jenis BBM" />
                  </SelectTrigger>
                  <SelectContent>
                    {bbmList.map((b) => (
                      <SelectItem key={b.bbm_id} value={String(b.bbm_id)}>
                        {b.bbm_name} ({formatRupiah(b.price_per_liter)}/L)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field>
                  <FieldLabel htmlFor="fuel_liters">Volume (Liter) *</FieldLabel>
                  <Input
                    id="fuel_liters"
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={modalLiters}
                    onChange={(e) => handleLitersChange(e.target.value)}
                    required
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="fuel_cost">Total Biaya (Rp)</FieldLabel>
                  <RupiahInput
                    id="fuel_cost"
                    value={modalCost}
                    onChange={(e) => setModalCost(e.target.value)}
                    placeholder="0"
                  />
                </Field>
              </div>

              {selectedBBM && (
                <div className="text-xs text-muted-foreground bg-muted/40 rounded-lg p-2.5 border border-border/60">
                  <span className="font-semibold text-foreground">💡 Kalkulasi Otomatis:</span>{" "}
                  <span>{modalLiters || 0} L</span> ×{" "}
                  <span>{formatRupiah(selectedBBM.price_per_liter)}/L</span> ={" "}
                  <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono">
                    {formatRupiah(Number(modalCost) || 0)}
                  </span>
                </div>
              )}

              <Field>
                <FieldLabel htmlFor="fuel_ref">No. Struk SPBU / Referensi</FieldLabel>
                <Input
                  id="fuel_ref"
                  placeholder="contoh: STR-SPBU-8492"
                  value={modalRef}
                  onChange={(e) => setModalRef(e.target.value)}
                />
              </Field>
            </FieldGroup>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
                Batal
              </Button>
              <Button type="submit" disabled={isSubmitting} className="bg-orange-500 text-white hover:bg-orange-600">
                {isSubmitting ? <Spinner className="size-4 mr-1.5" /> : <Drop className="size-4 mr-1.5" />}
                Simpan Transaksi BBM
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
