"use client"

import { PageHeader } from "@/components/page-header"
import {
  ArrowClockwise,
  PencilSimple,
  Plus,
  Users,
  WarningCircle,
} from "@phosphor-icons/react"
import { useMemo, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { ColumnDef, DataTable } from "@/components/ui/data-table"
import { PermissionGate } from "@/components/permission-gate"
import { StatusBadge } from "@/components/ui/status-badge"
import { useCustomersQuery } from "@/hooks/use-queries"
import { ApiError, type Customer } from "@/lib/api-client"
import { sectionHeroClass } from "@/lib/ui-style"
import { cn } from "@/lib/utils"

const statusFilterOptions = [
  { value: "ALL", label: "Semua Status" },
  { value: "ACTIVE", label: "Aktif" },
  { value: "INACTIVE", label: "Nonaktif" },
] as const

const typeFilterOptions = [
  { value: "ALL", label: "Semua Tipe" },
  { value: "CUSTOMER_NON_PARTNER", label: "Non-Partner" },
  { value: "CUSTOMER_PARTNER", label: "Partner" },
] as const

export default function CustomersPage() {
  const {
    data: customers = [],
    isLoading,
    isFetching,
    error: queryError,
    refetch,
  } = useCustomersQuery()

  const [statusFilter, setStatusFilter] = useState<(typeof statusFilterOptions)[number]["value"]>("ALL")
  const [typeFilter, setTypeFilter] = useState<(typeof typeFilterOptions)[number]["value"]>("ALL")

  const error = queryError instanceof ApiError
    ? queryError.message
    : queryError
    ? "Gagal memuat data pelanggan."
    : null

  async function handleRefresh() {
    try {
      const res = await refetch()
      if (res.isSuccess) {
        toast.success("Data pelanggan berhasil diperbarui.")
      } else {
        toast.error("Gagal memuat data pelanggan.")
      }
    } catch {
      toast.error("Gagal memuat data pelanggan.")
    }
  }

  const filteredCustomers = useMemo(() => {
    return customers.filter((c) => {
      if (statusFilter === "ACTIVE" && !c.is_active) return false
      if (statusFilter === "INACTIVE" && c.is_active) return false
      const cType = c.customer_type || "CUSTOMER_NON_PARTNER"
      if (typeFilter !== "ALL" && cType !== typeFilter) return false
      return true
    })
  }, [customers, statusFilter, typeFilter])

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
      key: "customer_type",
      header: "Tipe",
      align: "center",
      cell: (c) =>
        c.customer_type === "CUSTOMER_PARTNER" ? (
          <span className="inline-flex items-center rounded-full bg-purple-50 px-2 py-0.5 text-xs font-semibold text-purple-700 ring-1 ring-inset ring-purple-700/10 dark:bg-purple-950/40 dark:text-purple-300 dark:ring-purple-400/30">
            Partner
          </span>
        ) : (
          <span className="inline-flex items-center rounded-full bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-600 ring-1 ring-inset ring-slate-500/10 dark:bg-slate-900/40 dark:text-slate-400 dark:ring-slate-400/20">
            Non-Partner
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
      <PageHeader
        className={sectionHeroClass}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRefresh}
              disabled={isLoading || isFetching}
              className="gap-1.5"
            >
              <ArrowClockwise
                className={cn(
                  "size-4",
                  (isLoading || isFetching) && "animate-spin",
                )}
              />
              Segarkan Data
            </Button>
          </>
        }
      >
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">
          MASTER DATA
        </p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">
          Pelanggan
        </h1>
        <p className="text-muted-foreground">
          Kelola informasi pelanggan untuk proses reservasi dan transaksi.
        </p>
      </PageHeader>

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
        filters={[
          {
            key: "type",
            label: "Tipe Pelanggan",
            value: typeFilter,
            onChange: (val) => setTypeFilter(val as (typeof typeFilterOptions)[number]["value"]),
            options: typeFilterOptions.map((opt) => ({
              label: opt.label,
              value: opt.value,
              badgeCount:
                opt.value === "ALL"
                  ? customers.length
                  : customers.filter((c) => (c.customer_type || "CUSTOMER_NON_PARTNER") === opt.value).length,
            })),
          },
          {
            key: "status",
            label: "Status Pelanggan",
            value: statusFilter,
            onChange: (val) => setStatusFilter(val as (typeof statusFilterOptions)[number]["value"]),
            options: statusFilterOptions.map((opt) => ({
              label: opt.label,
              value: opt.value,
              badgeCount:
                opt.value === "ALL"
                  ? customers.length
                  : customers.filter((c) => (opt.value === "ACTIVE" ? c.is_active : !c.is_active)).length,
            })),
          },
        ]}
        onResetFilters={
          statusFilter !== "ALL" || typeFilter !== "ALL"
            ? () => {
                setStatusFilter("ALL")
                setTypeFilter("ALL")
              }
            : undefined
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
