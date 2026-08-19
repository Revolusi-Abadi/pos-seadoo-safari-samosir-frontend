"use client"

import {
  ArrowClockwise,
  CaretDown,
  CaretUp,
  MagnifyingGlass,
  Plus,
  UserGear,
  WarningCircle,
} from "@phosphor-icons/react"
import { type FormEvent, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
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
import { ApiError, getUsers, type BackofficeUser } from "@/lib/api-client"
import { getRoleLabel, roleFilterOptions } from "@/lib/rbac"
import { sectionCardClass, sectionHeroClass } from "@/lib/ui-style"
import { cn } from "@/lib/utils"

type SortKey = "user_code" | "user_name" | "username"
type SortDirection = "asc" | "desc"

export default function UsersPage() {
  const [users, setUsers] = useState<BackofficeUser[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchInput, setSearchInput] = useState("")
  const [searchTerm, setSearchTerm] = useState("")
  const [roleFilter, setRoleFilter] = useState<(typeof roleFilterOptions)[number]["value"]>("ALL")
  const [sortKey, setSortKey] = useState<SortKey>("user_code")
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc")

  function loadData() {
    setIsLoading(true)
    setError(null)

    getUsers()
      .then((data) => {
        setUsers(data)
        toast.success("Data pengguna berhasil diperbarui.")
      })
      .catch((requestError) => {
        const msg = requestError instanceof ApiError ? requestError.message : "Gagal memuat data pengguna."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => setIsLoading(false))
  }

  useEffect(() => {
    getUsers()
      .then(setUsers)
      .catch((requestError) => {
        const msg = requestError instanceof ApiError ? requestError.message : "Gagal memuat data pengguna."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => setIsLoading(false))
  }, [])

  const visibleUsers = useMemo(() => {
    const keyword = searchTerm.trim().toLowerCase()

    const filtered = users.filter((user) => {
      const matchesKeyword =
        keyword.length === 0 ||
        user.user_name.toLowerCase().includes(keyword) ||
        user.user_code.toLowerCase().includes(keyword) ||
        user.username.toLowerCase().includes(keyword)
      const matchesRole = roleFilter === "ALL" || user.role_id === Number(roleFilter)
      return matchesKeyword && matchesRole
    })

    return [...filtered].sort((a, b) => {
      const result = a[sortKey].localeCompare(b[sortKey])
      return sortDirection === "asc" ? result : -result
    })
  }, [users, searchTerm, roleFilter, sortKey, sortDirection])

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
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Pengguna</h1>
            <p className="text-muted-foreground">Atur akun operator dan role akses untuk setiap outlet.</p>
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
          <AlertTitle>Gagal Memuat Data Pengguna</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      <Card className={sectionCardClass}>
        <CardHeader className="flex flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <UserGear className="size-5 text-orange-500" />
            <CardTitle>Daftar Pengguna</CardTitle>
          </div>
          <CardAction>
            <Button render={<Link href="/users/create" />} nativeButton={false} className="bg-orange-500 text-white hover:bg-orange-600">
              <Plus className="size-4" /> Tambah Pengguna
            </Button>
          </CardAction>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 md:flex-row md:items-center">
            <form onSubmit={handleSearchSubmit} className="flex flex-1 gap-2">
              <Input
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Cari nama, kode, atau username..."
                aria-label="Cari pengguna"
              />
              <Button type="submit" variant="outline">
                <MagnifyingGlass className="size-4" /> Cari
              </Button>
            </form>

            <Select
              items={roleFilterOptions}
              value={roleFilter}
              onValueChange={(val) => {
                if (val) setRoleFilter(val as (typeof roleFilterOptions)[number]["value"])
              }}
            >
              <SelectTrigger className="w-full md:w-56" aria-label="Filter role pengguna">
                <SelectValue placeholder="Pilih role" />
              </SelectTrigger>
              <SelectContent>
                {roleFilterOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {isLoading ? (
            <p className="text-sm text-muted-foreground">Memuat pengguna...</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <button type="button" onClick={() => toggleSort("user_code")} className="flex items-center gap-1">
                      Kode {renderSortIcon("user_code")}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button type="button" onClick={() => toggleSort("user_name")} className="flex items-center gap-1">
                      Nama Lengkap {renderSortIcon("user_name")}
                    </button>
                  </TableHead>
                  <TableHead>
                    <button type="button" onClick={() => toggleSort("username")} className="flex items-center gap-1">
                      Username {renderSortIcon("username")}
                    </button>
                  </TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {visibleUsers.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-sm text-muted-foreground">
                      Tidak ada pengguna yang cocok.
                    </TableCell>
                  </TableRow>
                ) : (
                  visibleUsers.map((user) => (
                    <TableRow key={user.user_id}>
                      <TableCell className="font-semibold text-orange-600">{user.user_code}</TableCell>
                      <TableCell>{user.user_name}</TableCell>
                      <TableCell>{user.username}</TableCell>
                      <TableCell>{getRoleLabel(user.role_id)}</TableCell>
                      <TableCell><StatusBadge active={user.is_active} /></TableCell>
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
