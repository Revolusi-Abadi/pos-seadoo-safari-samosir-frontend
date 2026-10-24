"use client"

import { useState } from "react"
import { useQuery } from "@tanstack/react-query"
import Link from "next/link"
import {
  ArrowClockwise,
  ArrowRight,
  ChatCircleDots,
  CheckCircle,
  Clock,
  Gauge,
  UploadSimple,
  Users,
  WarningCircle,
} from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { PageHeader } from "@/components/page-header"
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Skeleton } from "@/components/ui/skeleton"
import { panelCardClass, sectionCardClass } from "@/lib/ui-style"
import { cn } from "@/lib/utils"
import { PilotDeliveryModal } from "@/components/pilot-delivery-modal"
import {
  type PilotDutyItem,
  getPilotDashboard,
  ApiError,
} from "@/lib/api-client"

export default function PilotDashboardPage() {
  const {
    data: stats,
    isFetching: isLoading,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ["pilot", "dashboard"],
    queryFn: getPilotDashboard,
  })
  const error =
    queryError instanceof ApiError
      ? queryError.message
      : queryError
        ? "Gagal memuat statistik dashboard pilot."
        : null

  const [selectedDuty, setSelectedDuty] = useState<PilotDutyItem | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  async function loadData() {
    await refetch()
  }

  function handleOpenUpload(duty: PilotDutyItem) {
    setSelectedDuty(duty)
    setIsModalOpen(true)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void loadData()}
              disabled={isLoading}
              className="gap-1.5"
            >
              <ArrowClockwise
                className={cn("size-4", isLoading && "animate-spin")}
              />
              Segarkan Data
            </Button>
            <Button
              render={<Link href="/pilot/deliveries" />}
              nativeButton={false}
              variant="outline"
              size="sm"
              className="gap-1.5"
            >
              Lihat Semua Data
              <ArrowRight className="size-4" />
            </Button>
          </>
        }
      >
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">
          Portal Pilot Drone
        </p>
        <h1 className="mt-1 font-heading text-3xl leading-tight font-semibold text-foreground md:text-4xl">
          Dashboard Pilot Drone
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {stats?.pilot_name
            ? `Halo, ${stats.pilot_name}! Pantau tugas sesi drone dan bukti pengiriman file editan ke customer.`
            : "Pantau tugas sesi drone dan bukti pengiriman file editan ke customer."}
        </p>
      </PageHeader>

      {error ? (
        <Alert variant="destructive">
          <WarningCircle className="size-5" weight="fill" />
          <AlertTitle>Gagal Memuat Dashboard Pilot</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {(isLoading || stats) && (
        <MetricCardGrid cols={4}>
          <MetricCard
            title="Customer Ditangani"
            value={stats?.total_handled ?? "—"}
            description="Total sesi customer yang ditugaskan"
            tone="blue"
            icon={<Users className="size-5" weight="duotone" />}
            isLoading={isLoading}
          />
          <MetricCard
            title="Belum Upload Berkas"
            value={stats?.pending_uploads ?? "—"}
            description="Customer menunggu bukti kirim editan"
            tone="amber"
            icon={<Clock className="size-5" weight="duotone" />}
            isLoading={isLoading}
          />
          <MetricCard
            title="Berkas Terkirim"
            value={stats?.completed_uploads ?? "—"}
            description="Bukti kirim file berhasil tersimpan"
            tone="emerald"
            icon={<CheckCircle className="size-5" weight="duotone" />}
            isLoading={isLoading}
          />
          <MetricCard
            title="Tingkat Penyelesaian"
            value={stats ? `${stats.completion_rate.toFixed(0)}%` : "—"}
            description="Persentase tugas dengan bukti kirim"
            tone="orange"
            icon={<Gauge className="size-5" weight="duotone" />}
            isLoading={isLoading}
          />
        </MetricCardGrid>
      )}

      {isLoading ? (
        <Card
          className={sectionCardClass}
          aria-busy="true"
          aria-label="Memuat antrean pengiriman"
        >
          <CardHeader>
            <Skeleton className="h-5 w-64 max-w-full" />
            <Skeleton className="h-4 w-96 max-w-full" />
          </CardHeader>
          <CardContent className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }, (_, index) => (
              <Skeleton key={index} className="h-56 rounded-lg" />
            ))}
          </CardContent>
        </Card>
      ) : !error && stats ? (
        <>
          {/* Section: Antrean Customer Belum Upload */}
          <Card className={sectionCardClass}>
            <CardHeader>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Clock className="size-4 text-amber-600" />
                    Antrean Mendesak: Belum Upload Bukti Kirim
                  </CardTitle>
                  <p className="text-xs text-muted-foreground">
                    Daftar sesi customer terbaru yang belum diunggah bukti
                    pengiriman file editannya.
                  </p>
                </div>

                {stats.pending_uploads > 5 && (
                  <Button
                    render={<Link href="/pilot/deliveries?status=PENDING" />}
                    nativeButton={false}
                    variant="ghost"
                    size="sm"
                    className="text-xs text-orange-600"
                  >
                    Lihat Semua ({stats.pending_uploads})
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {stats.recent_pending && stats.recent_pending.length > 0 ? (
                <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                  {stats.recent_pending.map((duty) => (
                    <Card
                      key={duty.id}
                      className={cn(
                        panelCardClass,
                        "flex flex-col justify-between p-4 transition-colors hover:border-primary/40"
                      )}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Badge
                            variant={
                              duty.service_type === "JETSKI"
                                ? "jetski"
                                : "parasailing"
                            }
                          >
                            {duty.service_type}
                          </Badge>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            {duty.booking_number !== "-"
                              ? duty.booking_number
                              : duty.operation_number}
                          </span>
                        </div>

                        <div>
                          <h3 className="text-sm font-semibold text-foreground">
                            {duty.customer_name}
                          </h3>
                          <p className="mt-0.5 text-xs text-muted-foreground">
                            {duty.package_name} ({duty.quantity} Sesi)
                          </p>
                        </div>

                        <div className="space-y-0.5 border-t border-border/50 pt-1 text-[11px] text-muted-foreground">
                          <div>
                            Waktu Sesi:{" "}
                            <span className="font-medium text-foreground">
                              {new Date(duty.session_date).toLocaleString(
                                "id-ID",
                                {
                                  dateStyle: "medium",
                                  timeStyle: "short",
                                }
                              )}
                            </span>
                          </div>
                          {duty.customer_phone && (
                            <div className="flex items-center gap-1.5 pt-0.5">
                              <ChatCircleDots className="size-3.5 shrink-0 text-emerald-600" />
                              <a
                                href={`https://wa.me/${duty.customer_phone.replace(/\D/g, "")}`}
                                target="_blank"
                                rel="noreferrer"
                                className="font-mono text-[11px] text-emerald-600 hover:underline"
                              >
                                {duty.customer_phone}
                              </a>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="mt-3 border-t border-border pt-3">
                        <Button
                          size="sm"
                          onClick={() => handleOpenUpload(duty)}
                          className="w-full gap-1.5"
                        >
                          <UploadSimple className="size-3.5" />
                          Upload Bukti Kirim
                        </Button>
                      </div>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-emerald-500/30 bg-emerald-500/5 p-8 text-center">
                  <div className="mb-3 flex size-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
                    <CheckCircle className="size-6" weight="fill" />
                  </div>
                  <h3 className="text-sm font-bold text-foreground">
                    Semua Berkas Sudah Di-upload!
                  </h3>
                  <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                    Kerja bagus! Tidak ada customer yang menunggu bukti
                    pengiriman file editan saat ini.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </>
      ) : null}

      {/* Modal Upload Bukti Kirim */}
      <PilotDeliveryModal
        open={isModalOpen}
        onOpenChange={setIsModalOpen}
        dutyItem={selectedDuty}
        onSuccess={loadData}
      />
    </div>
  )
}
