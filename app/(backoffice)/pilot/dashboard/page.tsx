"use client"

import { useState, useEffect, useCallback } from "react"
import Link from "next/link"
import {
  ArrowRight,
  ChatCircleDots,
  CheckCircle,
  Clock,
  Gauge,
  Sparkle,
  UploadSimple,
  Users,
  VideoCamera,
  WarningCircle,
} from "@phosphor-icons/react"

import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Spinner } from "@/components/ui/spinner"
import { PilotDeliveryModal } from "@/components/pilot-delivery-modal"
import {
  type PilotDashboardStats,
  type PilotDutyItem,
  getPilotDashboard,
  ApiError,
} from "@/lib/api-client"

export default function PilotDashboardPage() {
  const [stats, setStats] = useState<PilotDashboardStats | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [selectedDuty, setSelectedDuty] = useState<PilotDutyItem | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  const loadData = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      const data = await getPilotDashboard()
      setStats(data)
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Gagal memuat statistik dashboard pilot."
      )
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  function handleOpenUpload(duty: PilotDutyItem) {
    setSelectedDuty(duty)
    setIsModalOpen(true)
  }

  return (
    <div className="flex-1 space-y-6 p-6 md:p-8">
      {/* Header Halaman */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex size-8 items-center justify-center rounded-lg bg-orange-500/10 text-orange-600 dark:bg-orange-500/20 dark:text-orange-400">
              <VideoCamera weight="bold" className="size-4.5" />
            </span>
            <h1 className="text-xl font-bold tracking-tight text-foreground md:text-2xl">
              Dashboard Pilot Drone
            </h1>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            {stats?.pilot_name
              ? `Selamat datang, ${stats.pilot_name}! Pantau tugas sesi drone dan kelengkapan bukti pengiriman file editan.`
              : "Pantau tugas sesi drone dan kelengkapan bukti pengiriman file editan ke customer."}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            render={<Link href="/pilot/deliveries" />}
            variant="outline"
            size="sm"
            className="text-xs gap-1.5"
          >
            Lihat Semua Data
            <ArrowRight className="size-3.5" />
          </Button>
        </div>
      </div>

      {/* Loading & Error State */}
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
      ) : stats ? (
        <>
          {/* KPI Cards Grid */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* 1. Customer Ditangani */}
            <Card className="rounded-2xl border shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Customer Ditangani
                </CardTitle>
                <div className="flex size-8 items-center justify-center rounded-xl bg-blue-500/10 text-blue-600 dark:bg-blue-500/20 dark:text-blue-400">
                  <Users className="size-4" weight="fill" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-foreground">
                  {stats.total_handled}
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Total sesi customer yang ditugaskan
                </p>
              </CardContent>
            </Card>

            {/* 2. Belum Upload Berkas (Pending) */}
            <Card className="rounded-2xl border shadow-xs border-amber-500/30 bg-amber-500/5 dark:bg-amber-500/10">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-semibold text-amber-700 dark:text-amber-400 uppercase tracking-wider">
                  Belum Upload Berkas
                </CardTitle>
                <div className="flex size-8 items-center justify-center rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400">
                  <Clock className="size-4" weight="fill" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-baseline gap-2">
                  <div className="text-2xl font-bold text-amber-700 dark:text-amber-400">
                    {stats.pending_uploads}
                  </div>
                  {stats.pending_uploads > 0 && (
                    <Badge variant="outline" className="border-amber-500/40 text-[10px] text-amber-700 dark:text-amber-300">
                      Perlu Upload
                    </Badge>
                  )}
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Customer menunggu bukti kirim editan
                </p>
              </CardContent>
            </Card>

            {/* 3. Berkas Terkirim */}
            <Card className="rounded-2xl border shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Berkas Terkirim
                </CardTitle>
                <div className="flex size-8 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400">
                  <CheckCircle className="size-4" weight="fill" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">
                  {stats.completed_uploads}
                </div>
                <p className="mt-1 text-[11px] text-muted-foreground">
                  Bukti kirim file berhasil tersimpan
                </p>
              </CardContent>
            </Card>

            {/* 4. Kelengkapan Tugas */}
            <Card className="rounded-2xl border shadow-xs">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Tingkat Penyelesaian
                </CardTitle>
                <div className="flex size-8 items-center justify-center rounded-xl bg-orange-500/10 text-orange-600 dark:bg-orange-500/20 dark:text-orange-400">
                  <Gauge className="size-4" weight="fill" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
                  {stats.completion_rate.toFixed(0)}%
                </div>
                {/* Progress bar */}
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full bg-orange-500 transition-all duration-300"
                    style={{ width: `${Math.min(stats.completion_rate, 100)}%` }}
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Section: Antrean Customer Belum Upload */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-foreground md:text-base flex items-center gap-2">
                  <Clock className="size-4 text-amber-600" />
                  Antrean Mendesak: Belum Upload Bukti Kirim
                </h2>
                <p className="text-xs text-muted-foreground">
                  Daftar sesi customer terbaru yang belum diunggah bukti pengiriman file editannya.
                </p>
              </div>

              {stats.pending_uploads > 5 && (
                <Button
                  render={<Link href="/pilot/deliveries?status=PENDING" />}
                  variant="ghost"
                  size="sm"
                  className="text-xs text-orange-600"
                >
                  Lihat Semua ({stats.pending_uploads})
                </Button>
              )}
            </div>

            {stats.recent_pending && stats.recent_pending.length > 0 ? (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                {stats.recent_pending.map((duty) => (
                  <Card
                    key={duty.id}
                    className="flex flex-col justify-between rounded-xl border border-amber-500/20 bg-card p-4 shadow-2xs hover:border-orange-500/40 transition-colors"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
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
                        <span className="font-mono text-[11px] text-muted-foreground">
                          {duty.booking_number !== "-" ? duty.booking_number : duty.operation_number}
                        </span>
                      </div>

                      <div>
                        <h3 className="font-semibold text-sm text-foreground">
                          {duty.customer_name}
                        </h3>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {duty.package_name} ({duty.quantity} Sesi)
                        </p>
                      </div>

                      <div className="text-[11px] text-muted-foreground space-y-0.5 pt-1 border-t border-border/50">
                        <div>
                          Waktu Sesi:{" "}
                          <span className="font-medium text-foreground">
                            {new Date(duty.session_date).toLocaleString("id-ID", {
                              dateStyle: "medium",
                              timeStyle: "short",
                            })}
                          </span>
                        </div>
                        {duty.customer_phone && (
                          <div className="flex items-center gap-1.5 pt-0.5">
                            <ChatCircleDots className="size-3.5 text-emerald-600 shrink-0" />
                            <a
                              href={`https://wa.me/${duty.customer_phone.replace(/\D/g, "")}`}
                              target="_blank"
                              rel="noreferrer"
                              className="text-emerald-600 hover:underline font-mono text-[11px]"
                            >
                              {duty.customer_phone}
                            </a>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 mt-3 border-t border-border">
                      <Button
                        size="sm"
                        onClick={() => handleOpenUpload(duty)}
                        className="w-full bg-orange-600 hover:bg-orange-700 text-white text-xs gap-1.5 shadow-xs"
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
                <div className="flex size-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-400 mb-3">
                  <CheckCircle className="size-6" weight="fill" />
                </div>
                <h3 className="text-sm font-bold text-foreground">
                  Semua Berkas Sudah Di-upload!
                </h3>
                <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                  Kerja bagus! Tidak ada customer yang menunggu bukti pengiriman file editan saat ini.
                </p>
              </div>
            )}
          </div>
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
