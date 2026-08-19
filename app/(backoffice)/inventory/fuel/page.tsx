"use client"

import {
  ArrowClockwise,
  CaretDown,
  CaretUp,
  Clock,
  CurrencyCircleDollar,
  Drop,
  GasPump,
  MagnifyingGlass,
  Plus,
  Waves,
  WarningCircle,
} from "@phosphor-icons/react"
import { type FormEvent, useEffect, useMemo, useState } from "react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Spinner } from "@/components/ui/spinner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  ApiError,
  createFuelTransaction,
  getFuelTransactions,
  getJetskis,
  type FuelTransaction,
  type Jetski,
} from "@/lib/api-client"
import { metricCardClass, sectionCardClass, sectionHeroClass } from "@/lib/ui-style"
import { cn, formatRupiah } from "@/lib/utils"

type SortKey = "transaction_date" | "fuel_transaction_number" | "fuel_added" | "fuel_cost"
type SortDirection = "asc" | "desc"

export default function FuelInventoryPage() {
  const [transactions, setTransactions] = useState<FuelTransaction[]>([])
  const [jetskis, setJetskis] = useState<Jetski[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchInput, setSearchInput] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [sortKey, setSortKey] = useState<SortKey>("transaction_date")
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc")

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [modalDate, setModalDate] = useState<string>(() => new Date().toISOString().split("T")[0])
  const [modalJetskiId, setModalJetskiId] = useState<string>("")
  const [modalLiters, setModalLiters] = useState<string>("30")
  const [modalCost, setModalCost] = useState<string>("462000")
  const [modalRef, setModalRef] = useState<string>("")

  function loadData() {
    setIsLoading(true)
    setError(null)

    Promise.all([
      getFuelTransactions(),
      getJetskis(),
    ])
      .then(([fuelList, jetskiList]) => {
        setTransactions(fuelList)
        setJetskis(jetskiList)
        if (jetskiList.length > 0 && !modalJetskiId) {
          setModalJetskiId(String(jetskiList[0].jetski_id))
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

  const stats = useMemo(() => {
    const totalLiters = transactions.reduce((acc, t) => acc + (t.fuel_added || 0), 0)
    const totalCost = transactions.reduce((acc, t) => acc + (t.fuel_cost || 0), 0)
    const totalTrx = transactions.length
    const avgConsumption = totalTrx > 0 ? (totalLiters / totalTrx).toFixed(1) : "0"
    return { totalLiters, totalCost, totalTrx, avgConsumption }
  }, [transactions])

  const visibleTransactions = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase()

    const filtered = transactions.filter((trx) => {
      const jName = trx.jetski?.jetski_name ?? ""
      const jCode = trx.jetski?.jetski_code ?? ""
      const docNo = trx.fuel_transaction_number ?? ""

      return (
        keyword.length === 0 ||
        docNo.toLowerCase().includes(keyword) ||
        jName.toLowerCase().includes(keyword) ||
        jCode.toLowerCase().includes(keyword)
      )
    })

    return [...filtered].sort((a, b) => {
      let result = 0
      if (sortKey === "fuel_added" || sortKey === "fuel_cost") {
        result = (a[sortKey] || 0) - (b[sortKey] || 0)
      } else {
        result = String(a[sortKey] || "").localeCompare(String(b[sortKey] || ""))
      }
      return sortDirection === "asc" ? result : -result
    })
  }, [transactions, searchTerm, sortKey, sortDirection])

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSearchTerm(searchInput)
  }

  function handleSort(column: SortKey) {
    if (sortKey === column) {
      setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"))
    } else {
      setSortKey(column)
      setSortDirection("asc")
    }
  }

  function renderSortIcon(column: SortKey) {
    if (sortKey !== column) return null
    return sortDirection === "asc" ? (
      <CaretUp className="inline size-3.5 ml-1" />
    ) : (
      <CaretDown className="inline size-3.5 ml-1" />
    )
  }

  async function handleCreateFuel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!modalJetskiId) {
      toast.error("Pilih armada jetski.")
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
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <Card className={metricCardClass}>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total Pengisian</p>
              <h3 className="mt-1 text-2xl font-bold text-foreground">
                {isLoading ? "..." : `${stats.totalLiters.toFixed(1)} L`}
              </h3>
              <p className="mt-1 text-[11px] text-muted-foreground">{stats.totalTrx} kali pengisian</p>
            </div>
            <div className="flex size-11 items-center justify-center rounded-xl bg-orange-500/10 text-orange-500">
              <Drop className="size-6" weight="duotone" />
            </div>
          </CardContent>
        </Card>

        <Card className={metricCardClass}>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total Biaya BBM</p>
              <h3 className="mt-1 text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                {isLoading ? "..." : formatRupiah(stats.totalCost)}
              </h3>
              <p className="mt-1 text-[11px] text-muted-foreground">Pengeluaran bahan bakar</p>
            </div>
            <div className="flex size-11 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-500">
              <CurrencyCircleDollar className="size-6" weight="duotone" />
            </div>
          </CardContent>
        </Card>

        <Card className={metricCardClass}>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Rata-rata Isi / Sesi</p>
              <h3 className="mt-1 text-2xl font-bold text-sky-600 dark:text-sky-400">
                {isLoading ? "..." : `${stats.avgConsumption} L`}
              </h3>
              <p className="mt-1 text-[11px] text-muted-foreground">Volume per pengisian</p>
            </div>
            <div className="flex size-11 items-center justify-center rounded-xl bg-sky-500/10 text-sky-500">
              <GasPump className="size-6" weight="duotone" />
            </div>
          </CardContent>
        </Card>

        <Card className={metricCardClass}>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Jenis BBM Standar</p>
              <h3 className="mt-1 text-xl font-bold text-foreground">RON 98</h3>
              <p className="mt-1 text-[11px] text-muted-foreground">Pertamax Turbo</p>
            </div>
            <div className="flex size-11 items-center justify-center rounded-xl bg-purple-500/10 text-purple-500">
              <Clock className="size-6" weight="duotone" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Table Card */}
      <Card className={sectionCardClass}>
        <CardHeader className="gap-3 border-b border-border/80">
          <div>
            <CardTitle className="text-lg font-semibold text-foreground">Riwayat Pengisian BBM</CardTitle>
            <p className="text-xs text-muted-foreground">
              Menampilkan {visibleTransactions.length} rekaman pengisian bahan bakar armada
            </p>
          </div>
          <CardAction>
            <Button
              onClick={() => setIsModalOpen(true)}
              className="bg-orange-500 text-white hover:bg-orange-600 gap-1.5"
            >
              <Plus className="size-4" weight="bold" /> Catat Pengisian BBM
            </Button>
          </CardAction>
        </CardHeader>

        <CardContent className="space-y-4 pt-5">
          {/* Search Bar */}
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2">
            <div className="relative flex-1">
              <MagnifyingGlass className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Cari kode transaksi atau armada jetski..."
                className="pl-9"
              />
            </div>
            <Button type="submit" variant="secondary">
              Cari
            </Button>
          </form>

          {/* Table */}
          <div className="rounded-xl border border-border overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="cursor-pointer" onClick={() => handleSort("transaction_date")}>
                    Tanggal {renderSortIcon("transaction_date")}
                  </TableHead>
                  <TableHead className="cursor-pointer" onClick={() => handleSort("fuel_transaction_number")}>
                    Kode Transaksi {renderSortIcon("fuel_transaction_number")}
                  </TableHead>
                  <TableHead>Armada Jetski</TableHead>
                  <TableHead className="cursor-pointer text-right" onClick={() => handleSort("fuel_added")}>
                    Liter Masuk {renderSortIcon("fuel_added")}
                  </TableHead>
                  <TableHead className="cursor-pointer text-right" onClick={() => handleSort("fuel_cost")}>
                    Total Biaya {renderSortIcon("fuel_cost")}
                  </TableHead>
                  <TableHead>No. Referensi / Struk</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading && transactions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                      Memuat data transaksi BBM...
                    </TableCell>
                  </TableRow>
                ) : visibleTransactions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-32 text-center text-muted-foreground">
                      Belum ada transaksi pengisian BBM.
                    </TableCell>
                  </TableRow>
                ) : (
                  visibleTransactions.map((trx) => (
                    <TableRow key={trx.fuel_transaction_id}>
                      <TableCell className="text-xs text-muted-foreground font-mono">
                        {trx.transaction_date ? trx.transaction_date.split("T")[0] : "-"}
                      </TableCell>
                      <TableCell className="font-mono text-xs font-semibold text-orange-600 dark:text-orange-400">
                        {trx.fuel_transaction_number}
                      </TableCell>
                      <TableCell className="font-medium text-foreground">
                        <div className="flex items-center gap-1.5">
                          <Waves className="size-4 text-orange-500 shrink-0" />
                          <span>{trx.jetski?.jetski_name || `Unit #${trx.jetski_id}`}</span>
                        </div>
                        <span className="text-[11px] text-muted-foreground font-mono">
                          {trx.jetski?.jetski_code} ({trx.jetski?.outlet?.outlet_name || "Samosir"})
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-bold text-foreground">
                        {(trx.fuel_added || 0).toFixed(1)} L
                      </TableCell>
                      <TableCell className="text-right font-semibold text-emerald-600 dark:text-emerald-400">
                        {formatRupiah(trx.fuel_cost || 0)}
                      </TableCell>
                      <TableCell className="text-xs font-mono text-muted-foreground">
                        {trx.reference_number || "-"}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Record Fuel Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Catat Pengisian Bahan Bakar</DialogTitle>
            <DialogDescription>
              Input data pengisian BBM untuk unit armada jetski operasional.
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

              <div className="grid grid-cols-2 gap-3">
                <Field>
                  <FieldLabel htmlFor="fuel_liters">Volume (Liter) *</FieldLabel>
                  <Input
                    id="fuel_liters"
                    type="number"
                    step="0.1"
                    min="0.1"
                    value={modalLiters}
                    onChange={(e) => {
                      const l = Number(e.target.value) || 0
                      setModalLiters(e.target.value)
                      setModalCost(String(Math.round(l * 15400)))
                    }}
                    required
                  />
                </Field>

                <Field>
                  <FieldLabel htmlFor="fuel_cost">Total Biaya (Rp)</FieldLabel>
                  <Input
                    id="fuel_cost"
                    type="number"
                    min="0"
                    step="1000"
                    value={modalCost}
                    onChange={(e) => setModalCost(e.target.value)}
                  />
                </Field>
              </div>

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
