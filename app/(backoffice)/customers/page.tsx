"use client"

import {
  ArrowClockwise,
  CaretDown,
  CaretUp,
  MagnifyingGlass,
  Plus,
  Users,
  WarningCircle,
} from "@phosphor-icons/react"
import { type FormEvent, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { PermissionGate } from "@/components/permission-gate"
import { StatusBadge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
import { ApiError, getCustomers, type Customer } from "@/lib/api-client"
import { sectionCardClass, sectionHeroClass } from "@/lib/ui-style"
import { cn } from "@/lib/utils"

const statusFilterOptions = [
  { value: "ALL", label: "Semua Status" },
  { value: "ACTIVE", label: "Aktif" },
  { value: "INACTIVE", label: "Nonaktif" },
] as const

type SortKey = "customer_code" | "customer_name" | "identity_number" | "phone_number" | "email" | "address" | "is_active"
type SortDirection = "asc" | "desc"

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchInput, setSearchInput] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<(typeof statusFilterOptions)[number]["value"]>("ALL")
  const [sortKey, setSortKey] = useState<SortKey>("customer_code")
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc")

  function loadData() {
    setIsLoading(true)
    setError(null)

    getCustomers()
      .then((data) => {
        setCustomers(data)
        toast.success("Data pelanggan berhasil diperbarui.")
      })
      .catch((requestError) => {
        const msg = requestError instanceof ApiError ? requestError.message : "Gagal memuat data pelanggan."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => setIsLoading(false))
  }

  useEffect(() => {
    getCustomers()
      .then(setCustomers)
      .catch((requestError) => {
        const msg = requestError instanceof ApiError ? requestError.message : "Gagal memuat data pelanggan."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => setIsLoading(false))
  }, [])

  const visibleCustomers = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase()

    const filtered = customers.filter((customer) => {
      const matchesKeyword =
        keyword.length === 0 ||
        customer.customer_name.toLowerCase().includes(keyword) ||
        customer.customer_code.toLowerCase().includes(keyword) ||
        (customer.identity_number?.toLowerCase().includes(keyword) ?? false) ||
        (customer.phone_number?.toLowerCase().includes(keyword) ?? false) ||
        (customer.email?.toLowerCase().includes(keyword) ?? false) ||
        (customer.address?.toLowerCase().includes(keyword) ?? false)
      const matchesStatus =
        statusFilter === "ALL" || (statusFilter === "ACTIVE" ? customer.is_active : !customer.is_active)
      return matchesKeyword && matchesStatus
    })

    const sorted = [...filtered].sort((a, b) => {
      if (sortKey === "is_active") {
        const valA = a.is_active ? 1 : 0
        const valB = b.is_active ? 1 : 0
        return sortDirection === "asc" ? valA - valB : valB - valA
      }
      const valA = a[sortKey] ?? ""
      const valB = b[sortKey] ?? ""
      const result = valA.localeCompare(valB)
      return sortDirection === "asc" ? result : -result
    })

    return sorted
  }, [customers, searchTerm, statusFilter, sortKey, sortDirection])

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

  return (
    <div className="space-y-5">
      {/* Hero Header */}
      <div className={sectionHeroClass}>
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">MASTER DATA</p>
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Pelanggan</h1>
            <p className="text-muted-foreground">Kelola informasi pelanggan untuk proses reservasi dan transaksi.</p>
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
          <AlertTitle>Gagal Memuat Data Pelanggan</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <Card className={sectionCardClass}>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Users className="size-5 text-orange-500" />
            <CardTitle>Daftar Pelanggan</CardTitle>
          </div>
          <PermissionGate permission="CUSTOMER_MANAGE">
            <CardAction>
              <Button render={<Link href="/customers/create" />} nativeButton={false} className="bg-orange-500 text-white hover:bg-orange-600">
                <Plus className="size-4" /> Tambah Pelanggan
              </Button>
            </CardAction>
          </PermissionGate>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <form onSubmit={handleSearchSubmit} className="flex flex-1 gap-2">
              <Input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Cari nama, kode, no. identitas, atau telepon..."
                aria-label="Cari pelanggan"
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
              <SelectTrigger className="w-full md:w-48" aria-label="Filter status pelanggan">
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
            <p className="text-sm text-muted-foreground">Memuat pelanggan...</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <button type="button" onClick={() => toggleSort("customer_code")} className="flex items-center gap-1">
                      Kode {renderSortIcon("customer_code")}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button type="button" onClick={() => toggleSort("customer_name")} className="flex items-center gap-1">
                      Nama {renderSortIcon("customer_name")}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button type="button" onClick={() => toggleSort("identity_number")} className="flex items-center gap-1">
                      No. Identitas {renderSortIcon("identity_number")}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button type="button" onClick={() => toggleSort("phone_number")} className="flex items-center gap-1">
                      Telepon {renderSortIcon("phone_number")}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button type="button" onClick={() => toggleSort("email")} className="flex items-center gap-1">
                      Email {renderSortIcon("email")}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button type="button" onClick={() => toggleSort("address")} className="flex items-center gap-1">
                      Alamat {renderSortIcon("address")}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button type="button" onClick={() => toggleSort("is_active")} className="flex items-center gap-1">
                      Status {renderSortIcon("is_active")}
                    </button>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleCustomers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center text-sm text-muted-foreground">
                      Tidak ada pelanggan yang cocok.
                    </TableCell>
                  </TableRow>
                ) : (
                  visibleCustomers.map((customer) => (
                    <TableRow key={customer.customer_id}>
                      <TableCell className="font-semibold text-orange-600">{customer.customer_code}</TableCell>
                      <TableCell>{customer.customer_name}</TableCell>
                      <TableCell>{customer.identity_number ?? "-"}</TableCell>
                      <TableCell>{customer.phone_number ?? "-"}</TableCell>
                      <TableCell>{customer.email ?? "-"}</TableCell>
                      <TableCell className="max-w-xs truncate">{customer.address ?? "-"}</TableCell>
                      <TableCell><StatusBadge active={customer.is_active} /></TableCell>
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
