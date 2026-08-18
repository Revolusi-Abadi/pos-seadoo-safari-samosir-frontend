"use client"

import { Buildings, CaretDown, CaretUp, MagnifyingGlass } from "@phosphor-icons/react"
import { useMemo, useState } from "react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { sectionCardClass, sectionHeroClass } from "@/lib/ui-style"

// Placeholder data only; backend outlet endpoint is not documented yet.
type Outlet = {
  outlet_id: number
  outlet_code: string
  outlet_name: string
  address: string
  phone_number: string
  status: "ACTIVE" | "INACTIVE"
}

const dummyOutlets: Outlet[] = [
  { outlet_id: 1, outlet_code: "OUT-001", outlet_name: "Outlet Samosir Utara", address: "Jl. Danau Toba No. 1, Samosir", phone_number: "0812-3456-7890", status: "ACTIVE" },
  { outlet_id: 2, outlet_code: "OUT-002", outlet_name: "Outlet Tuktuk", address: "Jl. Tuktuk Siadong, Samosir", phone_number: "0813-2233-4455", status: "ACTIVE" },
  { outlet_id: 3, outlet_code: "OUT-003", outlet_name: "Outlet Ambarita", address: "Jl. Pantai Ambarita, Samosir", phone_number: "0857-1122-3344", status: "INACTIVE" },
  { outlet_id: 4, outlet_code: "OUT-004", outlet_name: "Outlet Pangururan", address: "Jl. Pangururan Raya, Samosir", phone_number: "0821-9988-7766", status: "ACTIVE" },
]

const statusOptions = [
  { value: "ALL", label: "Semua Status" },
  { value: "ACTIVE", label: "Aktif" },
  { value: "INACTIVE", label: "Nonaktif" },
] as const

type SortKey = "outlet_code" | "outlet_name" | "phone_number" | "status"
type SortDirection = "asc" | "desc"

export default function OutletsPage() {
  const [searchInput, setSearchInput] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState<(typeof statusOptions)[number]["value"]>("ALL")
  const [sortKey, setSortKey] = useState<SortKey>("outlet_code")
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc")

  const outlets = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase()

    const filtered = dummyOutlets.filter((outlet) => {
      const matchesKeyword =
        keyword.length === 0 ||
        outlet.outlet_name.toLowerCase().includes(keyword) ||
        outlet.outlet_code.toLowerCase().includes(keyword) ||
        outlet.address.toLowerCase().includes(keyword)
      const matchesStatus = statusFilter === "ALL" || outlet.status === statusFilter
      return matchesKeyword && matchesStatus
    })

    const sorted = [...filtered].sort((a, b) => {
      const result = a[sortKey].localeCompare(b[sortKey])
      return sortDirection === "asc" ? result : -result
    })

    return sorted
  }, [searchTerm, statusFilter, sortKey, sortDirection])

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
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
      <div className={sectionHeroClass}>
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500">MASTER DATA</p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Outlet</h1>
        <p className="text-muted-foreground">Kelola daftar outlet Seadoo Safari Samosir.</p>
      </div>

      <Card className={sectionCardClass}>
        <CardHeader className="flex flex-row items-center gap-2">
          <Buildings className="size-5 text-orange-500" />
          <CardTitle>Daftar Outlet</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <form onSubmit={handleSearchSubmit} className="flex flex-1 gap-2">
              <Input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Cari nama, kode, atau alamat outlet..."
                aria-label="Cari outlet"
              />
              <Button type="submit" variant="outline">
                <MagnifyingGlass className="size-4" /> Cari
              </Button>
            </form>

            <select
              value={statusFilter}
              onChange={(event) => setStatusFilter(event.target.value as (typeof statusOptions)[number]["value"])}
              className="h-9 rounded-md border border-input bg-background px-3 text-sm md:w-48"
              aria-label="Filter status outlet"
            >
              {statusOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </div>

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
                  <button type="button" onClick={() => toggleSort("status")} className="flex items-center gap-1">
                    Status {renderSortIcon("status")}
                  </button>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {outlets.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-sm text-muted-foreground">
                    Tidak ada outlet yang cocok.
                  </TableCell>
                </TableRow>
              ) : (
                outlets.map((outlet) => (
                  <TableRow key={outlet.outlet_id}>
                    <TableCell className="font-semibold text-orange-600">{outlet.outlet_code}</TableCell>
                    <TableCell>{outlet.outlet_name}</TableCell>
                    <TableCell>{outlet.address}</TableCell>
                    <TableCell>{outlet.phone_number}</TableCell>
                    <TableCell>
                      <Badge className={outlet.status === "ACTIVE" ? "bg-emerald-500/15 text-emerald-700" : "bg-muted text-muted-foreground"}>
                        {outlet.status === "ACTIVE" ? "Aktif" : "Nonaktif"}
                      </Badge>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
