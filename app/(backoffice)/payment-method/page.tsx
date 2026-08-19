"use client"

import {
  ArrowClockwise,
  CaretDown,
  CaretUp,
  CheckCircle,
  CreditCard,
  MagnifyingGlass,
  Wallet,
  WarningCircle,
  XCircle,
} from "@phosphor-icons/react"
import { type FormEvent, useEffect, useMemo, useState } from "react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { StatusBadge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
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
  getPaymentMethods,
  type PaymentMethod,
} from "@/lib/api-client"
import { metricCardClass, sectionCardClass, sectionHeroClass } from "@/lib/ui-style"
import { cn } from "@/lib/utils"

const statusFilterOptions = [
  { value: "ALL", label: "Semua Status" },
  { value: "ACTIVE", label: "Aktif" },
  { value: "INACTIVE", label: "Nonaktif" },
] as const

type SortKey = "payment_method_code" | "payment_method_name" | "is_active" | "created_at"
type SortDirection = "asc" | "desc"

export default function PaymentMethodPage() {
  const [methods, setMethods] = useState<PaymentMethod[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchInput, setSearchInput] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<(typeof statusFilterOptions)[number]["value"]>("ALL")
  const [sortKey, setSortKey] = useState<SortKey>("payment_method_code")
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc")

  function loadData() {
    setIsLoading(true)
    setError(null)

    getPaymentMethods()
      .then((data) => {
        setMethods(data)
        toast.success("Data metode pembayaran berhasil diperbarui.")
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat data metode pembayaran."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  useEffect(() => {
    getPaymentMethods()
      .then(setMethods)
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat data metode pembayaran."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }, [])

  const summary = useMemo(() => {
    return {
      total: methods.length,
      active: methods.filter((m) => m.is_active).length,
      inactive: methods.filter((m) => !m.is_active).length,
    }
  }, [methods])

  const visibleMethods = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase()

    const filtered = methods.filter((item) => {
      const matchesKeyword =
        keyword.length === 0 ||
        item.payment_method_name.toLowerCase().includes(keyword) ||
        item.payment_method_code.toLowerCase().includes(keyword)

      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" ? item.is_active : !item.is_active)

      return matchesKeyword && matchesStatus
    })

    return [...filtered].sort((a, b) => {
      if (sortKey === "is_active") {
        const valA = a.is_active ? 1 : 0
        const valB = b.is_active ? 1 : 0
        return sortDirection === "asc" ? valA - valB : valB - valA
      }

      const valA = String(a[sortKey] ?? "").toLowerCase()
      const valB = String(b[sortKey] ?? "").toLowerCase()
      const result = valA.localeCompare(valB)
      return sortDirection === "asc" ? result : -result
    })
  }, [methods, searchTerm, statusFilter, sortKey, sortDirection])

  function handleSearchSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSearchTerm(searchInput)
  }

  function toggleSort(key: SortKey) {
    if (key === sortKey) {
      setSortDirection((direction) => (direction === "asc" ? "desc" : "asc"))
      return
    }
    setSortKey(key)
    setSortDirection("asc")
  }

  function renderSortIcon(key: SortKey) {
    if (key !== sortKey) return null
    return sortDirection === "asc" ? <CaretUp className="size-3" /> : <CaretDown className="size-3" />
  }

  function formatDate(dateString?: string) {
    if (!dateString) return "-"
    try {
      return new Date(dateString).toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    } catch {
      return dateString
    }
  }

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className={sectionHeroClass}>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">
              MASTER DATA
            </p>
            <h1 className="mt-1 font-heading text-3xl font-semibold text-foreground md:text-4xl">
              Metode Pembayaran
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Kelola kanal dan metode pembayaran yang diterima dalam transaksi reservasi dan kasir.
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
          <AlertTitle>Gagal Memuat Metode Pembayaran</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* Summary Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className={cn(metricCardClass, "border-l-4 border-l-orange-500")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Kanal Pembayaran
            </CardTitle>
            <div className="flex size-8 items-center justify-center rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400">
              <Wallet className="size-4" weight="duotone" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-foreground">{summary.total}</div>
            <p className="mt-1 text-xs text-muted-foreground">Metode terdaftar di sistem</p>
          </CardContent>
        </Card>

        <Card className={cn(metricCardClass, "border-l-4 border-l-emerald-500")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Metode Aktif
            </CardTitle>
            <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <CheckCircle className="size-4" weight="duotone" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">
              {summary.active}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Dapat digunakan saat checkout</p>
          </CardContent>
        </Card>

        <Card className={cn(metricCardClass, "border-l-4 border-l-zinc-500 dark:border-l-zinc-400")}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Metode Nonaktif
            </CardTitle>
            <div className="flex size-8 items-center justify-center rounded-lg bg-zinc-500/10 text-zinc-600 dark:text-zinc-400">
              <XCircle className="size-4" weight="duotone" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-zinc-600 dark:text-zinc-400">
              {summary.inactive}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">Dinonaktifkan sementara</p>
          </CardContent>
        </Card>
      </div>

      {/* Main Table Card */}
      <Card className={sectionCardClass}>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CreditCard className="size-5 text-orange-500" />
            <CardTitle>Daftar Metode Pembayaran</CardTitle>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <form onSubmit={handleSearchSubmit} className="flex flex-1 gap-2">
              <Input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Cari kode atau nama metode pembayaran..."
                aria-label="Cari metode pembayaran"
              />
              <Button type="submit" variant="outline">
                <MagnifyingGlass className="size-4" /> Cari
              </Button>
            </form>

            <Select
              items={statusFilterOptions}
              value={statusFilter}
              onValueChange={(val) => {
                if (val) setStatusFilter(val as (typeof statusFilterOptions)[number]["value"])
              }}
            >
              <SelectTrigger className="w-full md:w-48" aria-label="Filter status metode">
                <SelectValue placeholder="Pilih status" />
              </SelectTrigger>
              <SelectContent>
                {statusFilterOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {isLoading ? (
            <p className="text-sm text-muted-foreground">Memuat metode pembayaran...</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <button
                      type="button"
                      onClick={() => toggleSort("payment_method_code")}
                      className="flex items-center gap-1 font-semibold"
                    >
                      Kode Metode {renderSortIcon("payment_method_code")}
                    </button>
                  </TableHead>

                  <TableHead>
                    <button
                      type="button"
                      onClick={() => toggleSort("payment_method_name")}
                      className="flex items-center gap-1 font-semibold"
                    >
                      Nama Metode {renderSortIcon("payment_method_name")}
                    </button>
                  </TableHead>

                  <TableHead>
                    <button
                      type="button"
                      onClick={() => toggleSort("created_at")}
                      className="flex items-center gap-1 font-semibold"
                    >
                      Dibuat Pada {renderSortIcon("created_at")}
                    </button>
                  </TableHead>

                  <TableHead>
                    <button
                      type="button"
                      onClick={() => toggleSort("is_active")}
                      className="flex items-center gap-1 font-semibold"
                    >
                      Status {renderSortIcon("is_active")}
                    </button>
                  </TableHead>
                </TableRow>
              </TableHeader>

              <TableBody>
                {visibleMethods.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-sm text-muted-foreground">
                      Tidak ada data metode pembayaran yang cocok.
                    </TableCell>
                  </TableRow>
                ) : (
                  visibleMethods.map((item) => (
                    <TableRow key={item.payment_method_id} className="transition-colors hover:bg-muted/30">
                      <TableCell className="font-mono font-semibold text-orange-600 dark:text-orange-400">
                        {item.payment_method_code}
                      </TableCell>
                      <TableCell className="font-medium text-foreground">
                        {item.payment_method_name}
                      </TableCell>
                      <TableCell className="text-muted-foreground text-xs">
                        {formatDate(item.created_at)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge active={item.is_active} />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
