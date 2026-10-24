"use client"

import { useState } from "react"
import { useSearchParams } from "next/navigation"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import {
  ArrowClockwise,
  ChatCircleDots,
  CheckCircle,
  Clock,
  Eye,
  FileText,
  UploadSimple,
  WarningCircle,
} from "@phosphor-icons/react"

import { PageHeader } from "@/components/page-header"
import { PilotDeliveryModal } from "@/components/pilot-delivery-modal"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { DataTable, type ColumnDef } from "@/components/ui/data-table"
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
import {
  ApiError,
  getPilotDeliveries,
  type PilotDutyItem,
} from "@/lib/api-client"
import { cn, formatWibDateTime } from "@/lib/utils"

export default function PilotDeliveriesPage() {
  const searchParams = useSearchParams()
  const queryClient = useQueryClient()
  const initialStatus = searchParams.get("status")
  const [statusFilter, setStatusFilter] = useState(
    initialStatus === "PENDING" || initialStatus === "DELIVERED"
      ? initialStatus
      : "ALL"
  )
  const [serviceTypeFilter, setServiceTypeFilter] = useState("ALL")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")
  const [selectedDuty, setSelectedDuty] = useState<PilotDutyItem | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  const {
    data,
    isFetching,
    error: queryError,
    refetch,
    dataUpdatedAt,
  } = useQuery({
    queryKey: [
      "pilot",
      "deliveries",
      statusFilter,
      serviceTypeFilter,
      dateFrom,
      dateTo,
    ],
    queryFn: () =>
      getPilotDeliveries({
        status: statusFilter,
        service_type: serviceTypeFilter,
        date_from: dateFrom,
        date_to: dateTo,
      }),
  })
  const deliveries = Array.isArray(data) ? data : []
  const error =
    queryError instanceof ApiError
      ? queryError.message
      : queryError
        ? "Gagal memuat daftar pengiriman berkas pilot."
        : null
  const pendingCount = deliveries.filter(
    (duty) => duty.delivery_status === "PENDING"
  ).length
  const completedCount = deliveries.filter(
    (duty) => duty.delivery_status === "DELIVERED"
  ).length

  function handleOpenUpload(duty: PilotDutyItem) {
    setSelectedDuty(duty)
    setIsModalOpen(true)
  }

  async function handleSuccess() {
    await queryClient.invalidateQueries({ queryKey: ["pilot"] })
  }

  function resetFilters() {
    setStatusFilter("ALL")
    setServiceTypeFilter("ALL")
    setDateFrom("")
    setDateTo("")
  }

  const columns: ColumnDef<PilotDutyItem>[] = [
    {
      key: "customer",
      header: "Customer",
      accessorKey: "customer_name",
      sortable: true,
      cell: (duty) => (
        <div>
          <p className="text-sm font-semibold">{duty.customer_name}</p>
          {duty.customer_phone ? (
            <a
              href={`https://wa.me/${duty.customer_phone.replace(/\D/g, "")}`}
              target="_blank"
              rel="noreferrer"
              className="mt-0.5 inline-flex items-center gap-1.5 font-mono text-xs text-emerald-600 hover:underline dark:text-emerald-400"
            >
              <ChatCircleDots className="size-3.5" />
              {duty.customer_phone}
            </a>
          ) : (
            <span className="text-xs text-muted-foreground">—</span>
          )}
        </div>
      ),
    },
    {
      key: "booking",
      header: "No. Booking / Sesi",
      cell: (duty) => (
        <span className="font-mono text-xs">
          {duty.booking_number !== "-"
            ? duty.booking_number
            : duty.operation_number}
        </span>
      ),
    },
    {
      key: "service",
      header: "Layanan",
      accessorKey: "service_type",
      sortable: true,
      cell: (duty) => (
        <Badge
          variant={duty.service_type === "JETSKI" ? "jetski" : "parasailing"}
        >
          {duty.service_type}
        </Badge>
      ),
    },
    {
      key: "package",
      header: "Paket Drone",
      accessorKey: "package_name",
      sortable: true,
      cell: (duty) => (
        <div>
          <p className="font-medium">{duty.package_name}</p>
          <p className="text-xs text-muted-foreground">
            {duty.quantity} Sesi / Unit
          </p>
        </div>
      ),
    },
    {
      key: "date",
      header: "Waktu Sesi",
      accessorKey: "session_date",
      sortable: true,
      cell: (duty) => (
        <span className="text-xs text-muted-foreground">
          {formatWibDateTime(duty.session_date)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status Bukti",
      align: "center",
      cell: (duty) =>
        duty.delivery_status === "DELIVERED" ? (
          <div className="inline-flex flex-col items-center gap-1">
            <Badge variant="success">
              <CheckCircle className="size-3" weight="fill" />
              Terkirim
            </Badge>
            {duty.delivery?.delivered_at && (
              <span className="text-xs text-muted-foreground">
                {formatWibDateTime(duty.delivery.delivered_at)}
              </span>
            )}
          </div>
        ) : (
          <Badge variant="warning">
            <Clock className="size-3" />
            Belum Upload
          </Badge>
        ),
    },
    {
      key: "actions",
      header: "Aksi",
      align: "right",
      cell: (duty) => (
        <div className="inline-flex items-center gap-1.5">
          {duty.delivery_status === "DELIVERED" ? (
            <>
              {duty.delivery?.proof_file_path && (
                <Button
                  render={
                    <a
                      href={duty.delivery.proof_file_path}
                      target="_blank"
                      rel="noreferrer"
                    />
                  }
                  nativeButton={false}
                  variant="ghost"
                  size="sm"
                  className="gap-1.5"
                >
                  <Eye className="size-4" />
                  Lihat File
                </Button>
              )}
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleOpenUpload(duty)}
              >
                Edit Bukti
              </Button>
            </>
          ) : (
            <Button
              size="sm"
              onClick={() => handleOpenUpload(duty)}
              className="gap-1.5"
            >
              <UploadSimple className="size-4" />
              Upload Bukti
            </Button>
          )}
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <PageHeader
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => void refetch()}
            disabled={isFetching}
            className="gap-1.5"
          >
            <ArrowClockwise
              className={cn("size-4", isFetching && "animate-spin")}
            />
            Segarkan Data
          </Button>
        }
      >
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">
          Portal Pilot Drone
        </p>
        <h1 className="mt-1 font-heading text-3xl leading-tight font-semibold text-foreground md:text-4xl">
          Bukti Kirim File Editan
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Kelola bukti pengiriman foto dan video dokumentasi editan untuk
          customer yang Anda tangani.
        </p>
      </PageHeader>

      {error && (
        <Alert variant="destructive">
          <WarningCircle className="size-5" weight="fill" />
          <AlertTitle>Gagal Memuat Bukti Kirim</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <MetricCardGrid cols={3}>
        <MetricCard
          title="Total Penugasan"
          value={data ? deliveries.length : "—"}
          description="Sesuai filter status, layanan, dan tanggal"
          tone="blue"
          icon={<FileText className="size-5" weight="duotone" />}
          isLoading={isFetching}
        />
        <MetricCard
          title="Belum Upload"
          value={data ? pendingCount : "—"}
          description="Menunggu bukti kirim pada hasil filter"
          tone="amber"
          icon={<Clock className="size-5" weight="duotone" />}
          isLoading={isFetching}
        />
        <MetricCard
          title="Berkas Terkirim"
          value={data ? completedCount : "—"}
          description="Bukti kirim tersimpan pada hasil filter"
          tone="emerald"
          icon={<CheckCircle className="size-5" weight="duotone" />}
          isLoading={isFetching}
        />
      </MetricCardGrid>

      <DataTable
        title="Daftar Bukti Kirim"
        description="Unggah bukti pengiriman atau perbarui bukti yang sudah tersimpan."
        icon={<UploadSimple className="size-5" />}
        columns={columns}
        data={deliveries}
        isLoading={isFetching}
        lastUpdated={dataUpdatedAt ? new Date(dataUpdatedAt) : undefined}
        getRowKey={(duty) => duty.id}
        searchableKey={(duty) =>
          [
            duty.customer_name,
            duty.customer_phone,
            duty.booking_number,
            duty.operation_number,
            duty.package_name,
          ].join(" ")
        }
        searchPlaceholder="Cari customer, no. booking, atau sesi..."
        filters={[
          {
            key: "status",
            label: "Status Bukti",
            value: statusFilter,
            onChange: setStatusFilter,
            options: [
              { value: "ALL", label: "Semua Status" },
              { value: "PENDING", label: "Belum Upload" },
              { value: "DELIVERED", label: "Terkirim" },
            ],
          },
          {
            key: "service",
            label: "Layanan",
            value: serviceTypeFilter,
            onChange: setServiceTypeFilter,
            options: [
              { value: "ALL", label: "Semua Layanan" },
              { value: "JETSKI", label: "Jetski" },
              { value: "PARASAILING", label: "Parasailing" },
            ],
          },
        ]}
        showDateFilter
        startDateLabel="Tanggal Awal"
        endDateLabel="Tanggal Akhir"
        startDate={dateFrom}
        endDate={dateTo}
        onDateRangeChange={(startDate, endDate) => {
          setDateFrom(startDate)
          setDateTo(endDate)
        }}
        onResetFilters={resetFilters}
        emptyTitle={error ? "Data Gagal Dimuat" : "Tidak Ada Data Ditemukan"}
        emptyDescription={
          error
            ? "Gunakan Segarkan Data untuk mencoba kembali."
            : "Belum ada sesi penugasan customer yang sesuai dengan filter pencarian ini."
        }
      />
      <PilotDeliveryModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        dutyItem={selectedDuty}
        onSuccess={handleSuccess}
      />
    </div>
  )
}
