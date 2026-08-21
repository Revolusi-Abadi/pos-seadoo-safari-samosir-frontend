"use client"

import {
  ArrowClockwise,
  CheckCircle,
  CreditCard,
  PencilSimple,
  Wallet,
  WarningCircle,
  XCircle,
} from "@phosphor-icons/react"
import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { ColumnDef, DataTable } from "@/components/ui/data-table"
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { StatusBadge } from "@/components/ui/status-badge"
import { ApiError, getPaymentMethods, type PaymentMethod } from "@/lib/api-client"
import { sectionHeroClass } from "@/lib/ui-style"
import { cn } from "@/lib/utils"

const statusOptions = [
  { value: "ALL", label: "Semua Status" },
  { value: "ACTIVE", label: "Aktif" },
  { value: "INACTIVE", label: "Nonaktif" },
] as const

export default function PaymentMethodsPage() {
  const [methods, setMethods] = useState<PaymentMethod[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [statusFilter, setStatusFilter] = useState<(typeof statusOptions)[number]["value"]>("ALL")

  function loadData(isManual = false) {
    setIsLoading(true)
    setError(null)

    getPaymentMethods()
      .then((data) => {
        setMethods(data)
        if (isManual) {
          toast.success("Data metode pembayaran berhasil diperbarui.")
        }
      })
      .catch((requestError) => {
        const msg = requestError instanceof ApiError ? requestError.message : "Gagal memuat metode pembayaran."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => setIsLoading(false))
  }

  useEffect(() => {
    loadData()
  }, [])

  const summary = useMemo(() => {
    const total = methods.length
    const active = methods.filter((m) => m.is_active).length
    const inactive = methods.filter((m) => !m.is_active).length
    return { total, active, inactive }
  }, [methods])

  const filteredMethods = useMemo(() => {
    if (statusFilter === "ALL") return methods
    if (statusFilter === "ACTIVE") return methods.filter((m) => m.is_active)
    return methods.filter((m) => !m.is_active)
  }, [methods, statusFilter])

  const columns: ColumnDef<PaymentMethod>[] = [
    {
      key: "payment_method_code",
      header: "Kode Metode",
      accessorKey: "payment_method_code",
      sortable: true,
      className: "font-semibold text-orange-600 dark:text-orange-400 font-mono",
    },
    {
      key: "payment_method_name",
      header: "Nama Channel / Bank",
      accessorKey: "payment_method_name",
      sortable: true,
      className: "font-medium text-foreground",
    },
    {
      key: "created_at",
      header: "Didaftarkan Pada",
      sortable: true,
      className: "text-muted-foreground font-mono text-xs",
      cell: (m) => (m.created_at ? new Date(m.created_at).toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" }) : "-"),
    },
    {
      key: "is_active",
      header: "Status Kasir",
      align: "center",
      cell: (m) => <StatusBadge active={m.is_active} />,
    },
    {
      key: "action",
      header: "Aksi",
      align: "center",
      cell: (m) => (
        <Button
          size="sm"
          variant="outline"
          render={<Link href={`/payment-method/${m.payment_method_id}/edit`} />}
          className="h-8 gap-1 px-2.5 text-xs text-muted-foreground hover:text-foreground"
        >
          <PencilSimple className="size-3.5" /> Edit
        </Button>
      ),
    },
  ]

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
          <AlertTitle>Gagal Memuat Metode Pembayaran</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* Summary Metric Cards */}
      <MetricCardGrid cols={3}>
        <MetricCard
          title="Total Kanal Pembayaran"
          value={summary.total}
          description="Metode terdaftar di sistem"
          tone="orange"
          icon={<Wallet className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Metode Aktif"
          value={summary.active}
          description="Dapat digunakan saat checkout"
          tone="emerald"
          icon={<CheckCircle className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Metode Nonaktif"
          value={summary.inactive}
          description="Dinonaktifkan sementara"
          tone="neutral"
          icon={<XCircle className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
      </MetricCardGrid>

      <DataTable
        title="Daftar Metode Pembayaran"
        icon={<CreditCard className="size-5 text-orange-500" />}
        columns={columns}
        data={filteredMethods}
        isLoading={isLoading}
        searchPlaceholder="Cari kode atau nama metode pembayaran..."
        filterSlot={
          <Select
            value={statusFilter}
            onValueChange={(val) => {
              if (val) setStatusFilter(val as (typeof statusOptions)[number]["value"])
            }}
          >
            <SelectTrigger className="w-full md:w-48" aria-label="Filter status metode bayar">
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
        }
      />
    </div>
  )
}
