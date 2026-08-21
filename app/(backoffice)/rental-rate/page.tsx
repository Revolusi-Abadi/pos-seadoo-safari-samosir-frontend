"use client"

import {
  ArrowClockwise,
  CurrencyCircleDollar,
  PencilSimple,
  Plus,
  Timer,
  WarningCircle,
} from "@phosphor-icons/react"
import { useEffect, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { StatusBadge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ColumnDef, DataTable } from "@/components/ui/data-table"
import { PermissionGate } from "@/components/permission-gate"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { ApiError, getRentalRates, type RentalRate } from "@/lib/api-client"
import { sectionHeroClass } from "@/lib/ui-style"
import { cn, formatRupiah } from "@/lib/utils"

export default function RentalRatesPage() {
  const [rates, setRates] = useState<RentalRate[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [lastUpdated, setLastUpdated] = useState<string>("")
  const [statusFilter, setStatusFilter] = useState<string>("ALL")

  function loadData(silent = false) {
    if (!silent) setIsLoading(true)
    setError(null)

    getRentalRates()
      .then((data) => {
        setRates(data)
        setLastUpdated(
          new Date().toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        )
        if (silent) {
          toast.success("Data tarif sewa berhasil diperbarui.")
        }
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat data tarif sewa."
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

  const filteredData = rates.filter((item) => {
    if (statusFilter !== "ALL" && item.status !== statusFilter) return false
    return true
  })

  const columns: ColumnDef<RentalRate>[] = [
    {
      key: "rate_code",
      header: "Kode Tarif",
      accessorKey: "rate_code",
      sortable: true,
      className: "font-mono font-semibold text-orange-600 dark:text-orange-400",
    },
    {
      key: "duration_minutes",
      header: "Durasi Sewa",
      sortable: true,
      cell: (item) => (
        <div className="flex items-center gap-1.5 font-medium text-foreground">
          <Timer className="size-4 text-muted-foreground" />
          <span>{item.duration_minutes} Menit</span>
        </div>
      ),
    },
    {
      key: "price",
      header: "Harga Tarif (Rp)",
      sortable: true,
      align: "right",
      className: "font-mono font-semibold text-foreground text-sm",
      cell: (item) => formatRupiah(item.price),
    },
    {
      key: "effective_from",
      header: "Berlaku Mulai",
      sortable: true,
      cell: (item) => (
        <span className="text-xs text-muted-foreground">
          {item.effective_from ? new Date(item.effective_from).toLocaleDateString("id-ID") : "-"}
        </span>
      ),
    },
    {
      key: "effective_to",
      header: "Berlaku Sampai",
      cell: (item) => (
        <span className="text-xs text-muted-foreground">
          {item.effective_to ? new Date(item.effective_to).toLocaleDateString("id-ID") : "Selamanya"}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      align: "center",
      sortable: true,
      cell: (item) => <StatusBadge status={item.status} />,
    },
    {
      key: "actions",
      header: "Aksi",
      align: "right",
      cell: (item) => (
        <PermissionGate permission="MASTER_MANAGE">
          <Button
            size="sm"
            variant="outline"
            render={<Link href={`/rental-rate/${item.rental_rate_id}/edit`} />}
            className="gap-1.5 text-xs h-8 border-border hover:bg-muted/80 text-foreground"
          >
            <PencilSimple className="size-3.5" />
            Edit
          </Button>
        </PermissionGate>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className={sectionHeroClass}>
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">MASTER DATA</p>
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Tarif Sewa (Rental Rate)</h1>
            <p className="text-muted-foreground">
              Kelola harga paket sewa jetski, durasi bermain, serta periode masa berlaku tarif.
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
              Segarkan
            </Button>
            <PermissionGate permission="MASTER_MANAGE">
              <Button
                render={<Link href="/rental-rate/create" />}
                className="bg-orange-500 text-white hover:bg-orange-600 gap-1.5 shadow-sm"
              >
                <Plus className="size-4" />
                Tambah Tarif Sewa
              </Button>
            </PermissionGate>
          </div>
        </div>
      </div>

      {error ? (
        <Alert variant="destructive">
          <WarningCircle className="size-5" weight="fill" />
          <AlertTitle>Gagal Memuat Tarif Sewa</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* Main Table */}
      <DataTable
        title="Daftar Tarif Sewa Jetski"
        lastUpdated={lastUpdated}
        icon={<CurrencyCircleDollar className="size-5 text-orange-500" />}
        data={filteredData}
        columns={columns}
        isLoading={isLoading}
        searchPlaceholder="Cari kode tarif atau durasi..."
        searchableKey={(item) => `${item.rate_code} ${item.duration_minutes} Menit`}
        emptyTitle="Belum Ada Tarif Sewa"
        emptyDescription="Belum ada data tarif sewa yang terdaftar. Klik 'Tambah Tarif Sewa' untuk membuat tarif baru."
        filterSlot={
          <div className="w-full sm:w-48">
            <Select value={statusFilter} onValueChange={(val) => setStatusFilter(val || "ALL")}>
              <SelectTrigger id="status_filter" className="w-full">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">Semua Status</SelectItem>
                <SelectItem value="ACTIVE">Aktif (ACTIVE)</SelectItem>
                <SelectItem value="INACTIVE">Nonaktif (INACTIVE)</SelectItem>
              </SelectContent>
            </Select>
          </div>
        }
      />
    </div>
  )
}
