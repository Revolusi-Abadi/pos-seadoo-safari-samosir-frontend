"use client"

import {
  ArrowClockwise,
  PencilSimple,
  Plus,
  Users,
  WarningCircle,
} from "@phosphor-icons/react"
import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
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
import { StatusBadge } from "@/components/ui/status-badge"
import { ApiError, getCustomers, type Customer } from "@/lib/api-client"
import { sectionHeroClass } from "@/lib/ui-style"
import { cn } from "@/lib/utils"

const statusFilterOptions = [
  { value: "ALL", label: "Semua Status" },
  { value: "ACTIVE", label: "Aktif" },
  { value: "INACTIVE", label: "Nonaktif" },
] as const

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<(typeof statusFilterOptions)[number]["value"]>("ALL")

  function loadData(isManual = false) {
    setIsLoading(true)
    setError(null)

    getCustomers()
      .then((data) => {
        setCustomers(data)
        if (isManual) {
          toast.success("Data pelanggan berhasil diperbarui.")
        }
      })
      .catch((requestError) => {
        const msg = requestError instanceof ApiError ? requestError.message : "Gagal memuat data pelanggan."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => setIsLoading(false))
  }

  useEffect(() => {
    loadData()
  }, [])

  const filteredCustomers = useMemo(() => {
    if (statusFilter === "ALL") return customers
    if (statusFilter === "ACTIVE") return customers.filter((c) => c.is_active)
    return customers.filter((c) => !c.is_active)
  }, [customers, statusFilter])

  const columns: ColumnDef<Customer>[] = [
    {
      key: "customer_code",
      header: "Kode Pelanggan",
      accessorKey: "customer_code",
      sortable: true,
      className: "font-semibold text-orange-600 dark:text-orange-400 font-mono",
    },
    {
      key: "customer_name",
      header: "Nama Pelanggan",
      accessorKey: "customer_name",
      sortable: true,
      className: "font-medium text-foreground",
    },
    {
      key: "identity_number",
      header: "No. Identitas",
      accessorKey: "identity_number",
      sortable: true,
      className: "font-mono text-muted-foreground",
      cell: (c) => c.identity_number || "-",
    },
    {
      key: "phone_number",
      header: "Telepon",
      accessorKey: "phone_number",
      sortable: true,
      className: "font-mono text-muted-foreground",
      cell: (c) => c.phone_number || "-",
    },
    {
      key: "email",
      header: "Email",
      accessorKey: "email",
      sortable: true,
      className: "text-muted-foreground",
      cell: (c) => c.email || "-",
    },
    {
      key: "address",
      header: "Alamat",
      accessorKey: "address",
      cell: (c) => (
        <span className="max-w-xs truncate block text-muted-foreground" title={c.address || ""}>
          {c.address || "-"}
        </span>
      ),
    },
    {
      key: "is_active",
      header: "Status",
      align: "center",
      cell: (c) => <StatusBadge active={c.is_active} />,
    },
    {
      key: "action",
      header: "Aksi",
      align: "center",
      cell: (c) => (
        <PermissionGate permission="CUSTOMER_MANAGE">
          <Button
            size="sm"
            variant="outline"
            render={<Link href={`/customers/${c.customer_id}/edit`} />}
            className="h-8 gap-1 px-2.5 text-xs text-muted-foreground hover:text-foreground"
          >
            <PencilSimple className="size-3.5" /> Edit
          </Button>
        </PermissionGate>
      ),
    },
  ]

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
              onClick={() => loadData(true)}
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

      <DataTable
        title="Daftar Pelanggan"
        icon={<Users className="size-5 text-orange-500" />}
        columns={columns}
        data={filteredCustomers}
        isLoading={isLoading}
        searchPlaceholder="Cari nama, kode, no. identitas, atau telepon..."
        filterSlot={
          <Select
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
        }
        actionSlot={
          <PermissionGate permission="CUSTOMER_MANAGE">
            <Button render={<Link href="/customers/create" />} className="bg-orange-500 text-white hover:bg-orange-600">
              <Plus className="size-4" /> Tambah Pelanggan
            </Button>
          </PermissionGate>
        }
      />
    </div>
  )
}
