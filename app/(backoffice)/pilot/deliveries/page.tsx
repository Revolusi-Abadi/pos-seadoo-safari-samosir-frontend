"use client"

import { useState, useEffect, useCallback } from "react"
import { useSearchParams } from "next/navigation"
import {
  ArrowSquareOut,
  ChatCircleDots,
  CheckCircle,
  Clock,
  Eye,
  FileText,
  Funnel,
  MagnifyingGlass,
  Plus,
  Sparkle,
  UploadSimple,
  VideoCamera,
  WarningCircle,
} from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Spinner } from "@/components/ui/spinner"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { PilotDeliveryModal } from "@/components/pilot-delivery-modal"
import {
  type PilotDutyItem,
  getPilotDeliveries,
  ApiError,
} from "@/lib/api-client"

export default function PilotDeliveriesPage() {
  const searchParams = useSearchParams()
  const initialStatus = searchParams.get("status") ?? "ALL"

  const [deliveries, setDeliveries] = useState<PilotDutyItem[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Filter state
  const [statusFilter, setStatusFilter] = useState(initialStatus)
  const [serviceTypeFilter, setServiceTypeFilter] = useState("ALL")
  const [searchTerm, setSearchTerm] = useState("")
  const [dateFrom, setDateFrom] = useState("")
  const [dateTo, setDateTo] = useState("")

  // Modal state
  const [selectedDuty, setSelectedDuty] = useState<PilotDutyItem | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  const loadData = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await getPilotDeliveries({
        status: statusFilter,
        service_type: serviceTypeFilter,
        search: searchTerm,
        date_from: dateFrom,
        date_to: dateTo,
      })
      setDeliveries(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Gagal memuat daftar pengiriman berkas pilot."
      )
    } finally {
      setIsLoading(false)
    }
  }, [statusFilter, serviceTypeFilter, searchTerm, dateFrom, dateTo])

  useEffect(() => {
    loadData()
  }, [loadData])

  function handleOpenUpload(duty: PilotDutyItem) {
    setSelectedDuty(duty)
    setIsModalOpen(true)
  }

  // Ringkasan jumlah (defensive check)
  const safeDeliveries = Array.isArray(deliveries) ? deliveries : []
  const pendingCount = safeDeliveries.filter((d) => d.delivery_status === "PENDING").length
  const completedCount = safeDeliveries.filter((d) => d.delivery_status === "DELIVERED").length

  return (
    <div className="flex-1 space-y-6 p-6 md:p-8">
      {/* Header */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex size-8 items-center justify-center rounded-lg bg-orange-500/10 text-orange-600 dark:bg-orange-500/20 dark:text-orange-400">
              <UploadSimple weight="bold" className="size-4.5" />
            </span>
            <h1 className="text-xl font-bold tracking-tight text-foreground md:text-2xl">
              Bukti Kirim File Editan
            </h1>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            Daftar seluruh customer yang Anda tangani. Unggah bukti screenshot pengiriman foto & video dokumentasi editan.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={loadData}
          disabled={isLoading}
          className="text-xs self-start sm:self-auto"
        >
          {isLoading ? <Spinner className="size-3.5 mr-1" /> : null}
          Segarkan Data
        </Button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-xs">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Status Tabs */}
          <Tabs
            value={statusFilter}
            onValueChange={(val) => setStatusFilter(val)}
            className="w-full md:w-auto"
          >
            <TabsList className="grid w-full grid-cols-3 md:w-auto">
              <TabsTrigger value="ALL" className="text-xs">
                Semua ({safeDeliveries.length})
              </TabsTrigger>
              <TabsTrigger value="PENDING" className="text-xs text-amber-600 dark:text-amber-400">
                Belum Upload ({pendingCount})
              </TabsTrigger>
              <TabsTrigger value="DELIVERED" className="text-xs text-emerald-600 dark:text-emerald-400">
                Terkirim ({completedCount})
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {/* Search Box */}
          <div className="relative w-full md:w-72">
            <MagnifyingGlass className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Cari customer, no booking..."
              className="pl-9 text-xs"
            />
          </div>
        </div>

        {/* Baris Filter Tambahan */}
        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-border/50 text-xs">
          <div className="flex items-center gap-1.5 text-muted-foreground">
            <Funnel className="size-3.5" />
            <span>Filter:</span>
          </div>

          {/* Filter Layanan */}
          <Select
            value={serviceTypeFilter}
            onValueChange={(val) => setServiceTypeFilter(val ?? "ALL")}
          >
            <SelectTrigger className="h-8 text-xs w-[140px]">
              <SelectValue placeholder="Semua Layanan" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL" className="text-xs">Semua Layanan</SelectItem>
              <SelectItem value="JETSKI" className="text-xs">Jetski</SelectItem>
              <SelectItem value="PARASAILING" className="text-xs">Parasailing</SelectItem>
            </SelectContent>
          </Select>

          {/* Filter Tanggal */}
          <div className="flex items-center gap-1.5 ml-auto">
            <span className="text-muted-foreground text-[11px]">Tanggal:</span>
            <Input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="h-8 text-xs w-[130px]"
            />
            <span className="text-muted-foreground text-[11px]">-</span>
            <Input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="h-8 text-xs w-[130px]"
            />
            {(dateFrom || dateTo || searchTerm || serviceTypeFilter !== "ALL") && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchTerm("")
                  setServiceTypeFilter("ALL")
                  setDateFrom("")
                  setDateTo("")
                }}
                className="h-8 text-[11px] text-muted-foreground hover:text-foreground"
              >
                Reset
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Content / Table */}
      {isLoading ? (
        <div className="flex min-h-[300px] items-center justify-center">
          <Spinner className="size-8 text-orange-600" />
        </div>
      ) : error ? (
        <div className="flex min-h-[200px] flex-col items-center justify-center gap-3 rounded-2xl border border-destructive/20 bg-destructive/5 p-6 text-center text-xs">
          <WarningCircle className="size-8 text-destructive" />
          <p className="font-semibold text-destructive">{error}</p>
          <Button size="sm" variant="outline" onClick={loadData}>
            Coba Lagi
          </Button>
        </div>
      ) : safeDeliveries.length === 0 ? (
        <div className="flex min-h-[250px] flex-col items-center justify-center rounded-2xl border border-dashed border-border p-8 text-center">
          <FileText className="size-10 text-muted-foreground/50 mb-2" />
          <h3 className="text-sm font-semibold text-foreground">Tidak Ada Data Ditemukan</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm">
            Belum ada sesi penugasan customer yang sesuai dengan filter pencarian ini.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border bg-card shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b bg-muted/50 font-semibold text-muted-foreground">
                <tr>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">No. Booking / Sesi</th>
                  <th className="py-3 px-4">Layanan</th>
                  <th className="py-3 px-4">Paket Drone</th>
                  <th className="py-3 px-4">Waktu Sesi</th>
                  <th className="py-3 px-4 text-center">Status Bukti</th>
                  <th className="py-3 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {safeDeliveries.map((duty) => {
                  const isDelivered = duty.delivery_status === "DELIVERED"
                  return (
                    <tr
                      key={duty.id}
                      className="hover:bg-muted/30 transition-colors"
                    >
                      {/* Customer Info */}
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-foreground text-sm">
                          {duty.customer_name}
                        </div>
                        {duty.customer_phone ? (
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <ChatCircleDots className="size-3.5 text-emerald-600 shrink-0" />
                            <a
                              href={`https://wa.me/${duty.customer_phone.replace(/\D/g, "")}`}
                              target="_blank"
                              rel="noreferrer"
                              className="font-mono text-[11px] text-emerald-600 hover:underline"
                            >
                              {duty.customer_phone}
                            </a>
                          </div>
                        ) : (
                          <span className="text-[11px] text-muted-foreground">-</span>
                        )}
                      </td>

                      {/* No Booking */}
                      <td className="py-3.5 px-4 font-mono text-[11px] text-foreground font-medium">
                        {duty.booking_number !== "-" ? duty.booking_number : duty.operation_number}
                      </td>

                      {/* Layanan */}
                      <td className="py-3.5 px-4">
                        <Badge
                          variant="secondary"
                          className={
                            duty.service_type === "JETSKI"
                              ? "bg-blue-500/10 text-blue-700 dark:text-blue-400 text-[10px]"
                              : "bg-purple-500/10 text-purple-700 dark:text-purple-400 text-[10px]"
                          }
                        >
                          {duty.service_type}
                        </Badge>
                      </td>

                      {/* Paket Drone */}
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-foreground">
                          {duty.package_name}
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          {duty.quantity} Sesi / Unit
                        </div>
                      </td>

                      {/* Waktu Sesi */}
                      <td className="py-3.5 px-4 text-muted-foreground text-[11px]">
                        {new Date(duty.session_date).toLocaleString("id-ID", {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </td>

                      {/* Status Bukti */}
                      <td className="py-3.5 px-4 text-center">
                        {isDelivered ? (
                          <div className="inline-flex flex-col items-center gap-1">
                            <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 text-[10px] gap-1">
                              <CheckCircle className="size-3" weight="fill" />
                              Terkirim
                            </Badge>
                            {duty.delivery?.delivered_at && (
                              <span className="text-[9px] text-muted-foreground">
                                {new Date(duty.delivery.delivered_at).toLocaleDateString("id-ID")}
                              </span>
                            )}
                          </div>
                        ) : (
                          <Badge
                            variant="outline"
                            className="border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-400 text-[10px] gap-1"
                          >
                            <Clock className="size-3" />
                            Belum Upload
                          </Badge>
                        )}
                      </td>

                      {/* Aksi */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {isDelivered ? (
                            <>
                              {duty.delivery?.proof_file_path && (
                                <a
                                  href={duty.delivery.proof_file_path}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="inline-flex items-center h-8 px-2 rounded-md text-xs font-medium text-orange-600 gap-1 hover:bg-orange-500/10 transition-colors"
                                >
                                  <Eye className="size-3.5" />
                                  Lihat File
                                </a>
                              )}
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleOpenUpload(duty)}
                                className="h-8 text-xs"
                              >
                                Edit Bukti
                              </Button>
                            </>
                          ) : (
                            <Button
                              size="sm"
                              onClick={() => handleOpenUpload(duty)}
                              className="h-8 bg-orange-600 hover:bg-orange-700 text-white text-xs gap-1.5 shadow-xs"
                            >
                              <UploadSimple className="size-3.5" />
                              Upload Bukti
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal Upload & Detail Bukti Kirim */}
      <PilotDeliveryModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        dutyItem={selectedDuty}
        onSuccess={loadData}
      />
    </div>
  )
}
