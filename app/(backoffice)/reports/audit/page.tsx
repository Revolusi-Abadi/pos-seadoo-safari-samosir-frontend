"use client"

import { PageHeader } from "@/components/page-header"
import {
  ArrowClockwise,
  Eye,
  FileText,
  FileXls,
  Funnel,
  Printer,
  ShieldCheck,
  WarningCircle,
} from "@phosphor-icons/react"
import { useMemo, useState } from "react"
import { toast } from "sonner"

import { AuditLogDetailModal } from "@/components/audit-log-detail-modal"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ColumnDef, DataTable, DataTableFilterConfig } from "@/components/ui/data-table"
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
import { useAuditLogsQuery } from "@/hooks/use-queries"
import { ApiError, type SystemActivityLog } from "@/lib/api-client"
import { exportReportToExcel } from "@/lib/excel-exporter"
import { printReportDocument } from "@/lib/report-printer"
import { sectionHeroClass } from "@/lib/ui-style"
import { cn, formatWibDateTime, getFirstDayOfCurrentMonthWibDateString, getTodayWibDateString } from "@/lib/utils"

/**
 * Utilitas untuk menormalisasi payload audit (mendukung objek JSONB native atau string JSON ter-escape)
 */
function parseAuditPayload(raw: unknown): Record<string, unknown> | null {
  if (!raw) return null
  if (typeof raw === "object") {
    if (Object.keys(raw).length === 0) return null
    return raw as Record<string, unknown>
  }
  if (typeof raw === "string") {
    const trimmed = raw.trim()
    if (!trimmed || trimmed === "null" || trimmed === "{}" || trimmed === '""') return null
    try {
      const parsed = JSON.parse(trimmed)
      if (parsed && typeof parsed === "object") {
        return Object.keys(parsed).length > 0 ? (parsed as Record<string, unknown>) : null
      }
    } catch {
      return { _raw_text: raw }
    }
  }
  return null
}

const ACTIVITY_CODE_LABELS: Record<string, string> = {
  ALL: "Semua Aktivitas",
  BOOKING_CREATE: "Buat Booking (BOOKING_CREATE)",
  BOOKING_CUSTOM_CREATE: "Reservasi Custom Admin (BOOKING_CUSTOM_CREATE)",
  BOOKING_ADJUST_DATES: "Koreksi Tanggal Admin (BOOKING_ADJUST_DATES)",
  BOOKING_UPDATE: "Edit Booking (BOOKING_UPDATE)",
  BOOKING_CANCEL: "Batalkan Booking (BOOKING_CANCEL)",
  BOOKING_CONFIRM: "Konfirmasi Booking (BOOKING_CONFIRM)",
  PAYMENT_CREATE: "Input Pembayaran (PAYMENT_CREATE)",
  PAYMENT_VOID: "Batalkan Pembayaran (PAYMENT_VOID)",
  PAYMENT_REFUND: "Refund Pembayaran (PAYMENT_REFUND)",
  RENTAL_START: "Check-in Operasional (RENTAL_START)",
  RENTAL_FINISH: "Check-out Operasional (RENTAL_FINISH)",
  RENTAL_UNDO_CHECK_IN: "Batal Check-In Operasional (RENTAL_UNDO_CHECK_IN)",
  RENTAL_UNDO_CHECKIN: "Batal Check-In Operasional (RENTAL_UNDO_CHECK_IN)",
  RENTAL_UNDO_CHECK_OUT: "Batal Check-Out Operasional (RENTAL_UNDO_CHECK_OUT)",
  RENTAL_UNDO_CHECKOUT: "Batal Check-Out Operasional (RENTAL_UNDO_CHECK_OUT)",
  OPERATION_CHECKIN: "Check-in Tamu (OPERATION_CHECKIN)",
  OPERATION_CHECKOUT: "Check-out Tamu (OPERATION_CHECKOUT)",
  JETSKI_STATUS_CHANGE: "Ubah Status Jetski (JETSKI_STATUS_CHANGE)",
}

const ENTITY_TYPE_LABELS: Record<string, string> = {
  ALL: "Semua Modul",
  BOOKING: "Booking / Reservasi",
  PAYMENT: "Pembayaran",
  ORDER: "Tagihan (Order)",
  JETSKI: "Jetski",
  PARASAILING: "Parasailing",
  CUSTOMER: "Pelanggan",
  USER: "Pengguna / User",
  OPERATION: "Operasional",
  FUEL: "Bahan Bakar",
}

export default function LaporanAuditPage() {
  const [startDate, setStartDate] = useState<string>(getFirstDayOfCurrentMonthWibDateString)
  const [endDate, setEndDate] = useState<string>(getTodayWibDateString)

  const {
    data = [],
    isLoading,
    isFetching,
    error: queryError,
    refetch,
    dataUpdatedAt,
  } = useAuditLogsQuery(startDate, endDate)

  const lastUpdated = dataUpdatedAt
    ? new Date(dataUpdatedAt).toLocaleTimeString("id-ID", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
      })
    : ""

  const error = queryError instanceof ApiError
    ? queryError.message
    : queryError
    ? "Gagal memuat audit log."
    : null

  // Filter dropdown state
  const [selectedActivityCode, setSelectedActivityCode] = useState<string>("ALL")
  const [selectedEntityType, setSelectedEntityType] = useState<string>("ALL")

  // State untuk modal inspeksi detail snapshot
  const [selectedLog, setSelectedLog] = useState<SystemActivityLog | null>(null)

  async function handleRefresh() {
    try {
      const res = await refetch()
      if (res.isSuccess) {
        toast.success("Audit activity log berhasil diperbarui.")
      } else {
        toast.error("Gagal memuat audit log.")
      }
    } catch {
      toast.error("Gagal memuat audit log.")
    }
  }

  function handleDateRangeChange(start: string, end: string) {
    setStartDate(start)
    setEndDate(end)
  }

  // Filter data berdasarkan Kode Aktivitas dan Modul Entitas
  const filteredData = useMemo(() => {
    return data.filter((item) => {
      const matchActivity = selectedActivityCode === "ALL" || item.activity_code === selectedActivityCode
      const matchEntity = selectedEntityType === "ALL" || item.entity_type === selectedEntityType
      return matchActivity && matchEntity
    })
  }, [data, selectedActivityCode, selectedEntityType])

  // Opsi Dropdown Kode Aktivitas dengan Badge Count Dinamis
  const activityCodeOptions = useMemo(() => {
    const subset = data.filter(
      (item) => selectedEntityType === "ALL" || item.entity_type === selectedEntityType
    )
    const counts: Record<string, number> = {}
    for (const item of subset) {
      if (item.activity_code) {
        counts[item.activity_code] = (counts[item.activity_code] || 0) + 1
      }
    }

    const uniqueCodes = Array.from(
      new Set([...Object.keys(counts), ...Object.keys(ACTIVITY_CODE_LABELS).filter((k) => k !== "ALL")])
    ).filter((code) => counts[code] !== undefined || ACTIVITY_CODE_LABELS[code])

    const options = [
      {
        label: "Semua Kode Aktivitas",
        value: "ALL",
        badgeCount: subset.length,
      },
      ...uniqueCodes
        .filter((code) => counts[code] !== undefined && counts[code] > 0)
        .map((code) => ({
          label: ACTIVITY_CODE_LABELS[code] || code,
          value: code,
          badgeCount: counts[code] || 0,
        })),
    ]

    if (
      selectedActivityCode !== "ALL" &&
      !options.some((o) => o.value === selectedActivityCode)
    ) {
      options.push({
        label: ACTIVITY_CODE_LABELS[selectedActivityCode] || selectedActivityCode,
        value: selectedActivityCode,
        badgeCount: 0,
      })
    }

    return options
  }, [data, selectedEntityType, selectedActivityCode])

  // Opsi Dropdown Modul/Entitas dengan Badge Count Dinamis
  const entityTypeOptions = useMemo(() => {
    const subset = data.filter(
      (item) => selectedActivityCode === "ALL" || item.activity_code === selectedActivityCode
    )
    const counts: Record<string, number> = {}
    for (const item of subset) {
      if (item.entity_type) {
        counts[item.entity_type] = (counts[item.entity_type] || 0) + 1
      }
    }

    const uniqueEntities = Array.from(
      new Set([...Object.keys(counts), ...Object.keys(ENTITY_TYPE_LABELS).filter((k) => k !== "ALL")])
    ).filter((entity) => counts[entity] !== undefined || ENTITY_TYPE_LABELS[entity])

    const options = [
      {
        label: "Semua Modul",
        value: "ALL",
        badgeCount: subset.length,
      },
      ...uniqueEntities
        .filter((entity) => counts[entity] !== undefined && counts[entity] > 0)
        .map((entity) => ({
          label: ENTITY_TYPE_LABELS[entity] || entity,
          value: entity,
          badgeCount: counts[entity] || 0,
        })),
    ]

    if (
      selectedEntityType !== "ALL" &&
      !options.some((o) => o.value === selectedEntityType)
    ) {
      options.push({
        label: ENTITY_TYPE_LABELS[selectedEntityType] || selectedEntityType,
        value: selectedEntityType,
        badgeCount: 0,
      })
    }

    return options
  }, [data, selectedActivityCode, selectedEntityType])

  const tableFilters: DataTableFilterConfig[] = [
    {
      key: "activity_code",
      label: "Kode Aktivitas",
      icon: <Funnel className="size-3.5 text-orange-500" />,
      value: selectedActivityCode,
      onChange: setSelectedActivityCode,
      width: "w-44",
      options: activityCodeOptions,
    },
    {
      key: "entity_type",
      label: "Entitas / Modul",
      icon: <Funnel className="size-3.5 text-orange-500" />,
      value: selectedEntityType,
      onChange: setSelectedEntityType,
      width: "w-44",
      options: entityTypeOptions,
    },
  ]

  function handleExportExcel() {
    if (filteredData.length === 0) {
      toast.error("Data log audit belum tersedia.")
      return
    }

    exportReportToExcel({
      filename: `Laporan_Audit_Log_${startDate}_sd_${endDate}`,
      title: "AUDIT ACTIVITY LOG SISTEM",
      subtitle: "Rekam jejak seluruh aktivitas sistem, perubahan data, dan aksi pengguna",
      period: { start: startDate, end: endDate },
      kpis: [
        { label: "Total Aktivitas", value: `${filteredData.length} Log Tercatat` },
      ],
      sheetName: "Audit Trail Log",
      headers: [
        "Waktu & Tanggal",
        "Pengguna / User",
        "Kode Aktivitas",
        "Entitas / Modul",
        "Nomor Dokumen",
        "ID Entitas",
        "Data Sebelum (Before)",
        "Data Sesudah (After)",
        "IP Address",
        "Keterangan / Rincian",
      ],
      rows: filteredData.map((log) => {
        const before = parseAuditPayload(log.before_data)
        const after = parseAuditPayload(log.after_data)
        return [
          formatWibDateTime(log.created_at),
          log.user?.user_name || log.user?.username || `User #${log.user_id || "System"}`,
          log.activity_code,
          log.entity_type,
          log.entity_code || "-",
          log.entity_id || "-",
          before ? JSON.stringify(before) : "-",
          after ? JSON.stringify(after) : "-",
          log.ip_address || "-",
          log.details || "-",
        ]
      }),
    })
    toast.success("File Excel berhasil diunduh.")
  }

  // Render badge atau tombol preview ringkas untuk sel kolom before/after
  function renderPayloadCell(payloadRaw: unknown, emptyLabel: string, item: SystemActivityLog) {
    const payload = parseAuditPayload(payloadRaw)
    if (!payload) {
      return <span className="text-xs text-muted-foreground/60 italic">{emptyLabel}</span>
    }

    const keys = Object.keys(payload)
    let snippet = ""
    if (keys.length === 1) {
      const valStr = String(payload[keys[0]])
      snippet = `${keys[0]}: ${valStr.length > 15 ? valStr.slice(0, 15) + "…" : valStr}`
    } else {
      snippet = `${keys.length} properti (${keys.slice(0, 2).join(", ")}${keys.length > 2 ? "…" : ""})`
    }

    return (
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          setSelectedLog(item)
        }}
        className="group inline-flex items-center gap-1.5 max-w-[190px] px-2.5 py-1 text-[11px] rounded-lg border border-border/80 bg-muted/40 hover:bg-muted hover:border-orange-500/40 text-foreground transition text-left cursor-pointer shadow-2xs"
        title="Klik untuk melihat detail perbandingan data"
      >
        <FileText className="size-3.5 shrink-0 text-orange-500 group-hover:scale-110 transition-transform" />
        <span className="truncate">{snippet}</span>
      </button>
    )
  }

  const columns: ColumnDef<SystemActivityLog>[] = [
    {
      key: "created_at",
      header: "Waktu Aktivitas",
      accessorKey: "created_at",
      sortable: true,
      cell: (item) => (
        <span className="font-mono text-xs text-muted-foreground">
          {item.created_at ? new Date(item.created_at).toLocaleString("id-ID") : "-"}
        </span>
      ),
    },
    {
      key: "user",
      header: "Petugas / User",
      sortable: true,
      cell: (item) => (
        <span className="font-medium text-foreground text-xs">
          {item.user?.user_name || item.user?.username || `User #${item.user_id || "System"}`}
        </span>
      ),
    },
    {
      key: "activity_code",
      header: "Kode Aktivitas",
      accessorKey: "activity_code",
      sortable: true,
      cell: (item) => {
        const isCustomAudit =
          item.activity_code === "BOOKING_CUSTOM_CREATE" ||
          item.activity_code === "BOOKING_ADJUST_DATES"
        return (
          <Badge
            variant="outline"
            className={cn(
              "font-mono text-xs",
              isCustomAudit
                ? "border-violet-500/50 text-violet-700 dark:text-violet-300 bg-violet-500/15 font-semibold"
                : "border-orange-500/40 text-orange-600 dark:text-orange-400 bg-orange-500/10"
            )}
          >
            {item.activity_code}
          </Badge>
        )
      },
    },
    {
      key: "entity_type",
      header: "Entitas / Dokumen",
      accessorKey: "entity_type",
      sortable: true,
      cell: (item) => (
        <div className="flex flex-col">
          <span className="font-mono text-xs font-semibold text-foreground">
            {item.entity_code || `${item.entity_type} #${item.entity_id}`}
          </span>
          {item.entity_code ? (
            <span className="font-mono text-[10px] text-muted-foreground">
              {item.entity_type} #{item.entity_id}
            </span>
          ) : null}
        </div>
      ),
    },
    {
      key: "before_data",
      header: "Data Sebelum (Before)",
      cell: (item) => renderPayloadCell(item.before_data, "— (Awal)", item),
    },
    {
      key: "after_data",
      header: "Data Sesudah (After)",
      cell: (item) => renderPayloadCell(item.after_data, "— (Dihapus)", item),
    },
    {
      key: "details",
      header: "Keterangan / Rincian",
      accessorKey: "details",
      cell: (item) => <span className="text-xs text-muted-foreground">{item.details || "-"}</span>,
    },
    {
      key: "ip_address",
      header: "IP Address",
      align: "right",
      cell: (item) => <span className="font-mono text-xs text-muted-foreground">{item.ip_address || "-"}</span>,
    },
    {
      key: "actions",
      header: "Aksi",
      align: "center",
      cell: (item) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={(e) => {
            e.stopPropagation()
            setSelectedLog(item)
          }}
          className="h-7 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground"
          title="Lihat Detail Snapshot"
        >
          <Eye className="size-3.5 text-orange-500" />
          <span className="sr-only md:not-sr-only md:inline-block">Detail</span>
        </Button>
      ),
    },
  ]

  function handlePrintReport() {
    if (filteredData.length === 0) {
      toast.error("Data log audit belum tersedia.")
      return
    }

    printReportDocument({
      title: "Audit Activity Log",
      subtitle: "Rekam jejak seluruh aktivitas sistem, perubahan data, dan aksi pengguna",
      period: { start: startDate, end: endDate },
      kpis: [
        {
          label: "Total Aktivitas",
          value: `${filteredData.length} Aktivitas`,
          description: "Log tercatat pada periode ini",
        },
      ],
      sections: [
        {
          title: "Daftar Aktivitas Audit",
          headers: ["Waktu", "Pengguna (User)", "Aktivitas", "Modul / Entitas", "No. Dokumen", "Data Sebelum", "Data Sesudah", "Keterangan"],
          rows: filteredData.map((log) => {
            const before = parseAuditPayload(log.before_data)
            const after = parseAuditPayload(log.after_data)
            const beforeText = before ? (JSON.stringify(before).length > 25 ? `${JSON.stringify(before).slice(0, 25)}...` : JSON.stringify(before)) : "-"
            const afterText = after ? (JSON.stringify(after).length > 25 ? `${JSON.stringify(after).slice(0, 25)}...` : JSON.stringify(after)) : "-"

            return [
              formatWibDateTime(log.created_at),
              log.user?.user_name || log.user?.username || `User #${log.user_id || "System"}`,
              log.activity_code,
              `${log.entity_type} #${log.entity_id}`,
              log.entity_code || "-",
              beforeText,
              afterText,
              log.details || "-",
            ]
          }),
          alignments: ["left", "left", "left", "left", "left", "left", "left", "left"],
        },
      ],
    })
  }

  const isFiltered = selectedActivityCode !== "ALL" || selectedEntityType !== "ALL"

  return (
    <div className="space-y-6">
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
              Segarkan
            </Button>
            <Button
              onClick={handleExportExcel}
              variant="outline"
              size="sm"
              disabled={isLoading || filteredData.length === 0}
              className="gap-1.5 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
            >
              <FileXls className="size-4" /> Export Excel
            </Button>
            <Button
              onClick={handlePrintReport}
              variant="outline"
              size="sm"
              disabled={isLoading || filteredData.length === 0}
              className="gap-1.5"
            >
              <Printer className="size-4" /> Cetak Laporan
            </Button>
          </>
        }
      >
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">
          LAPORAN & AUDIT
        </p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">
          Audit Activity Log
        </h1>
        <p className="text-muted-foreground">
          Rekam jejak seluruh aktivitas sistem, perubahan data, transaksi, dan aksi
          pengguna backoffice.
        </p>
      </PageHeader>

      {error ? (
        <Alert variant="destructive">
          <WarningCircle className="size-5" weight="fill" />
          <AlertTitle>Gagal Memuat Log Audit</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* KPI Cards */}
      <MetricCardGrid cols={2}>
        <MetricCard
          title="Total Aktivitas Tercatat"
          value={isFiltered ? `${filteredData.length} / ${data.length}` : data.length}
          description={
            isFiltered
              ? "Log aktivitas terfilter dari total periode ini"
              : "Seluruh log aktivitas sistem pada periode ini"
          }
          tone="orange"
          icon={<ShieldCheck className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Status Keamanan Sistem"
          value="Aktif & Terpantau"
          description="Logging mutasi dan audit berjalan normal"
          tone="emerald"
          icon={<ShieldCheck className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
      </MetricCardGrid>

      {/* Data Table dengan Built-in Date Range & Activity/Entity Dropdown Filters */}
      <DataTable
        title="Daftar Audit Activity Log"
        lastUpdated={lastUpdated}
        icon={<ShieldCheck className="size-5 text-orange-500" />}
        data={filteredData}
        columns={columns}
        isLoading={isLoading}
        showDateFilter
        startDate={startDate}
        endDate={endDate}
        onDateRangeChange={handleDateRangeChange}
        filters={tableFilters}
        onResetFilters={() => {
          setSelectedActivityCode("ALL")
          setSelectedEntityType("ALL")
        }}
        onRowClick={(item) => setSelectedLog(item)}
        searchPlaceholder="Cari nomor booking/dokumen, aktivitas, modul, user, isi data..."
        searchableKey={(item) => {
          const b = typeof item.before_data === "string" ? item.before_data : JSON.stringify(item.before_data || "")
          const a = typeof item.after_data === "string" ? item.after_data : JSON.stringify(item.after_data || "")
          return `${item.activity_code} ${item.entity_type} ${item.entity_id} ${item.entity_code || ""} ${item.details || ""} ${item.user?.username || ""} ${item.user?.user_name || ""} ${b} ${a}`
        }}
        emptyTitle="Belum Ada Log Aktivitas"
        emptyDescription="Tidak ditemukan rekam jejak aktivitas sistem yang sesuai dengan filter atau periode tanggal ini."
      />

      {/* MODAL DIALOG DETAIL & PERBANDINGAN SNAPSHOT DATA (HUMAN-READABLE & DEVELOPER MODE) */}
      <AuditLogDetailModal
        log={selectedLog}
        open={selectedLog !== null}
        onOpenChange={(open) => !open && setSelectedLog(null)}
      />
    </div>
  )
}
