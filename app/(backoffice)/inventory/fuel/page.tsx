"use client"

import {
  CaretDown,
  CaretUp,
  Clock,
  CurrencyCircleDollar,
  Drop,
  GasPump,
  Info,
  MagnifyingGlass,
  Plus,
  Waves,
} from "@phosphor-icons/react"
import { type FormEvent, useEffect, useMemo, useState } from "react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { metricCardClass, sectionCardClass, sectionHeroClass } from "@/lib/ui-style"
import { formatRupiah } from "@/lib/utils"

export type FuelTransaction = {
  fuel_transaction_id: number
  fuel_transaction_code: string
  jetski_code: string
  jetski_name: string
  outlet_name: string
  transaction_date: string
  fuel_type: string
  liters: number
  cost_per_liter: number
  total_cost: number
  hour_meter_at_fill: number
  operator_name: string
  notes?: string
}

const mockFuelTransactions: FuelTransaction[] = [
  {
    fuel_transaction_id: 1,
    fuel_transaction_code: "BBM-20260818-001",
    jetski_code: "JSK-001",
    jetski_name: "Sea-Doo GTX 230 Samosir Blue",
    outlet_name: "Samosir Base Beach",
    transaction_date: "2026-08-18",
    fuel_type: "Pertamax Turbo (RON 98)",
    liters: 45.0,
    cost_per_liter: 15400,
    total_cost: 693000,
    hour_meter_at_fill: 124.5,
    operator_name: "Togar Situmorang",
    notes: "Pengisian penuh sebelum trip charter pulau",
  },
  {
    fuel_transaction_id: 2,
    fuel_transaction_code: "BBM-20260818-002",
    jetski_code: "JSK-002",
    jetski_name: "Sea-Doo Spark Trixx Red Sun",
    outlet_name: "Samosir Base Beach",
    transaction_date: "2026-08-18",
    fuel_type: "Pertamax Turbo (RON 98)",
    liters: 30.0,
    cost_per_liter: 15400,
    total_cost: 462000,
    hour_meter_at_fill: 89.2,
    operator_name: "Budi Santoso",
    notes: "Top-up harian operasional",
  },
  {
    fuel_transaction_id: 3,
    fuel_transaction_code: "BBM-20260817-001",
    jetski_code: "JSK-003",
    jetski_name: "Sea-Doo RXT-X 300 Stealth",
    outlet_name: "Tomok Pier Marina",
    transaction_date: "2026-08-17",
    fuel_type: "Pertamax Turbo (RON 98)",
    liters: 50.0,
    cost_per_liter: 15400,
    total_cost: 770000,
    hour_meter_at_fill: 210.8,
    operator_name: "Togar Situmorang",
    notes: "Selesai maintenance berkala & pengisian",
  },
]

type SortKey = "transaction_date" | "fuel_transaction_code" | "liters" | "total_cost" | "hour_meter_at_fill"
type SortDirection = "asc" | "desc"

export default function FuelInventoryPage() {
  const [transactions, setTransactions] = useState<FuelTransaction[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchInput, setSearchInput] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [sortKey, setSortKey] = useState<SortKey>("transaction_date")
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc")

  useEffect(() => {
    const timer = setTimeout(() => {
      setTransactions(mockFuelTransactions)
      setIsLoading(false)
    }, 200)
    return () => clearTimeout(timer)
  }, [])

  const stats = useMemo(() => {
    const totalLiters = transactions.reduce((acc, t) => acc + t.liters, 0)
    const totalCost = transactions.reduce((acc, t) => acc + t.total_cost, 0)
    const totalTrx = transactions.length
    const avgConsumption = totalTrx > 0 ? (totalLiters / totalTrx).toFixed(1) : "0"
    return { totalLiters, totalCost, totalTrx, avgConsumption }
  }, [transactions])

  const visibleTransactions = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase()

    const filtered = transactions.filter((trx) => {
      return (
        keyword.length === 0 ||
        trx.fuel_transaction_code.toLowerCase().includes(keyword) ||
        trx.jetski_name.toLowerCase().includes(keyword) ||
        trx.jetski_code.toLowerCase().includes(keyword) ||
        trx.operator_name.toLowerCase().includes(keyword)
      )
    })

    return [...filtered].sort((a, b) => {
      let result = 0
      if (sortKey === "liters" || sortKey === "total_cost" || sortKey === "hour_meter_at_fill") {
        result = a[sortKey] - b[sortKey]
      } else {
        result = a[sortKey].localeCompare(b[sortKey])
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
            REST API untuk Transaksi BBM & Efisiensi Bahan Bakar (<code className="font-mono text-xs">/api/backoffice/inventory/fuel</code>) belum dibuat di backend Golang. Skema tabel mengacu pada <code className="font-mono text-xs">app.trx_fuel</code> dalam Dokumen Teknis TSD v0.1 (Section 6.1 & 17.11).
          </AlertDescription>
        </div>
      </Alert>

      {/* Hero Header */}
      <div className={sectionHeroClass}>
        <div>
          <p className="text-xs font-semibold tracking-[0.16em] text-orange-500">INVENTORY</p>
          <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Transaksi BBM & Konsumsi Armada</h1>
          <p className="text-muted-foreground">
            Pencatatan pengisian bahan bakar jetski, audit biaya operasional, dan tracking konsumsi per jam mesin (*hour meter*).
          </p>
        </div>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <Card className={metricCardClass}>
          <CardContent className="flex items-center justify-between p-5">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Total Pengisian</p>
              <h3 className="mt-1 text-2xl font-bold text-foreground">{stats.totalLiters} L</h3>
              <p className="mt-1 text-[11px] text-muted-foreground">{stats.totalTrx} kali transaksi</p>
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
                {formatRupiah(stats.totalCost)}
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
                {stats.avgConsumption} L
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
              <p className="text-xs font-medium text-muted-foreground">Jenis BBM Utama</p>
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
            <Button className="bg-orange-500 text-white hover:bg-orange-600">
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
                placeholder="Cari kode transaksi, nama armada jetski, atau operator..."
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
                  <TableHead className="cursor-pointer" onClick={() => handleSort("fuel_transaction_code")}>
                    Kode Transaksi {renderSortIcon("fuel_transaction_code")}
                  </TableHead>
                  <TableHead>Armada Jetski</TableHead>
                  <TableHead>Jenis BBM</TableHead>
                  <TableHead className="cursor-pointer text-right" onClick={() => handleSort("liters")}>
                    Liter {renderSortIcon("liters")}
                  </TableHead>
                  <TableHead className="cursor-pointer text-right" onClick={() => handleSort("total_cost")}>
                    Total Biaya {renderSortIcon("total_cost")}
                  </TableHead>
                  <TableHead className="cursor-pointer text-right" onClick={() => handleSort("hour_meter_at_fill")}>
                    Hour Meter {renderSortIcon("hour_meter_at_fill")}
                  </TableHead>
                  <TableHead>Operator Lapangan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">
                      Memuat data transaksi BBM...
                    </TableCell>
                  </TableRow>
                ) : visibleTransactions.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">
                      Belum ada transaksi pengisian BBM.
                    </TableCell>
                  </TableRow>
                ) : (
                  visibleTransactions.map((trx) => (
                    <TableRow key={trx.fuel_transaction_id} className="hover:bg-muted/40">
                      <TableCell className="text-xs text-muted-foreground font-mono">
                        {trx.transaction_date}
                      </TableCell>
                      <TableCell className="font-mono text-xs font-semibold text-orange-600 dark:text-orange-400">
                        {trx.fuel_transaction_code}
                      </TableCell>
                      <TableCell className="font-medium text-foreground">
                        <div className="flex items-center gap-1.5">
                          <Waves className="size-4 text-orange-500 shrink-0" />
                          <span>{trx.jetski_name}</span>
                        </div>
                        <span className="text-[11px] text-muted-foreground font-mono">
                          {trx.jetski_code} ({trx.outlet_name})
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                          {trx.fuel_type}
                        </span>
                      </TableCell>
                      <TableCell className="text-right font-bold text-foreground">
                        {trx.liters.toFixed(1)} L
                      </TableCell>
                      <TableCell className="text-right font-semibold text-emerald-600 dark:text-emerald-400">
                        {formatRupiah(trx.total_cost)}
                      </TableCell>
                      <TableCell className="text-right font-mono text-xs text-foreground">
                        {trx.hour_meter_at_fill.toFixed(2)} Jam
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {trx.operator_name}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
