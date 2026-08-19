"use client"

import {
  ArrowClockwise,
  Buildings,
  CaretDown,
  CaretUp,
  MagnifyingGlass,
  Plus,
  WarningCircle,
} from "@phosphor-icons/react"
import Link from "next/link"
import { type FormEvent, useEffect, useMemo, useState } from "react"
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
import { ApiError, getOutlets, type Outlet } from "@/lib/api-client"
import { sectionCardClass, sectionHeroClass } from "@/lib/ui-style"
import { cn } from "@/lib/utils"

const statusOptions = [
  { value: "ALL", label: "Semua Status" },
  { value: "ACTIVE", label: "Aktif" },
  { value: "INACTIVE", label: "Nonaktif" },
] as const

type SortKey = "outlet_code" | "outlet_name" | "phone_number" | "is_active"
type SortDirection = "asc" | "desc"

export default function OutletsPage() {
  const [outlets, setOutlets] = useState<Outlet[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchInput, setSearchInput] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<(typeof statusOptions)[number]["value"]>("ALL")
  const [sortKey, setSortKey] = useState<SortKey>("outlet_code")
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc")

  function loadData() {
    setIsLoading(true)
    setError(null)

    getOutlets()
      .then((data) => {
        setOutlets(data)
        toast.success("Data outlet berhasil diperbarui.")
      })
      .catch((requestError) => {
        const msg = requestError instanceof ApiError ? requestError.message : "Gagal memuat data outlet."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => setIsLoading(false))
  }

  useEffect(() => {
    getOutlets()
      .then(setOutlets)
      .catch((requestError) => {
        const msg = requestError instanceof ApiError ? requestError.message : "Gagal memuat data outlet."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => setIsLoading(false))
  }, [])

  const visibleOutlets = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase()

    const filtered = outlets.filter((outlet) => {
      const matchesKeyword =
        keyword.length === 0 ||
        outlet.outlet_name.toLowerCase().includes(keyword) ||
        outlet.outlet_code.toLowerCase().includes(keyword) ||
        (outlet.address?.toLowerCase().includes(keyword) ?? false)
      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && outlet.is_active) ||
        (statusFilter === "INACTIVE" && !outlet.is_active)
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
  }, [outlets, searchTerm, statusFilter, sortKey, sortDirection])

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
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Outlet</h1>
            <p className="text-muted-foreground">Kelola daftar outlet Seadoo Safari Samosir.</p>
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
          <AlertTitle>Gagal Memuat Data Outlet</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <Card className={sectionCardClass}>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Buildings className="size-5 text-orange-500" />
            <CardTitle>Daftar Outlet</CardTitle>
          </div>
          <PermissionGate permission="MASTER_MANAGE">
            <CardAction>
              <Button render={<Link href="/outlets/create" />} nativeButton={false} className="bg-orange-500 text-white hover:bg-orange-600">
                <Plus className="size-4" /> Tambah Outlet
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
                placeholder="Cari nama, kode, atau alamat..."
                aria-label="Cari outlet"
              />
              <Button type="submit" variant="outline">
                <MagnifyingGlass className="size-4" /> Cari
              </Button>
            </form>

            <Select
              items={statusOptions}
              value={statusFilter}
              onValueChange={(val) => {
                if (val) setStatusFilter(val as (typeof statusOptions)[number]["value"])
              }}
            >
              <SelectTrigger className="w-full md:w-48" aria-label="Filter status outlet">
                <SelectValue placeholder="Pilih status" />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {isLoading ? (
            <p className="text-sm text-muted-foreground">Memuat outlet...</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <button type="button" onClick={() => toggleSort("outlet_code")} className="flex items-center gap-1">
                      Kode {renderSortIcon("outlet_code")}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button type="button" onClick={() => toggleSort("outlet_name")} className="flex items-center gap-1">
                      Nama {renderSortIcon("outlet_name")}
                    </button>
                  </TableHead>
                  <TableHead>Alamat</TableHead>
                  <TableHead>
                    <button type="button" onClick={() => toggleSort("phone_number")} className="flex items-center gap-1">
                      Telepon {renderSortIcon("phone_number")}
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
                {visibleOutlets.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-sm text-muted-foreground">
                      Tidak ada outlet yang cocok.
                    </TableCell>
                  </TableRow>
                ) : (
                  visibleOutlets.map((outlet) => (
                    <TableRow key={outlet.outlet_id}>
                      <TableCell className="font-semibold text-orange-600">{outlet.outlet_code}</TableCell>
                      <TableCell>{outlet.outlet_name}</TableCell>
                      <TableCell>{outlet.address ?? "-"}</TableCell>
                      <TableCell>{outlet.phone_number ?? "-"}</TableCell>
                      <TableCell>
                        <StatusBadge active={outlet.is_active} />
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
