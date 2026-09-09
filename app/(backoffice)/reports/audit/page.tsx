"use client"

import {
  ArrowClockwise,
  ArrowsLeftRight,
  Check,
  Code,
  Copy,
  Eye,
  FileXls,
  Printer,
  ShieldCheck,
  WarningCircle,
} from "@phosphor-icons/react"
import { useEffect, useState } from "react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ColumnDef, DataTable } from "@/components/ui/data-table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
import { ApiError, getAuditLogs, type SystemActivityLog } from "@/lib/api-client"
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

/**
 * Mendeteksi perbedaan antara snapshot data sebelum dan sesudah
 */
function getObjectDiffSummary(
  before: Record<string, unknown> | null,
  after: Record<string, unknown> | null
) {
  if (!before && !after) return []
  const beforeKeys = before ? Object.keys(before) : []
  const afterKeys = after ? Object.keys(after) : []
  const allKeys = Array.from(new Set([...beforeKeys, ...afterKeys]))

  const changes: {
    key: string
    type: "added" | "removed" | "changed"
    beforeVal?: unknown
    afterVal?: unknown
  }[] = []

  for (const k of allKeys) {
    const hasBefore = before && Object.prototype.hasOwnProperty.call(before, k)
    const hasAfter = after && Object.prototype.hasOwnProperty.call(after, k)

    if (!hasBefore && hasAfter) {
      changes.push({ key: k, type: "added", afterVal: after[k] })
    } else if (hasBefore && !hasAfter) {
      changes.push({ key: k, type: "removed", beforeVal: before[k] })
    } else if (hasBefore && hasAfter) {
      const bVal = JSON.stringify(before[k])
      const aVal = JSON.stringify(after[k])
      if (bVal !== aVal) {
        changes.push({ key: k, type: "changed", beforeVal: before[k], afterVal: after[k] })
      }
    }
  }

  return changes
}

export default function LaporanAuditPage() {
  const [startDate, setStartDate] = useState<string>(getFirstDayOfCurrentMonthWibDateString)
  const [endDate, setEndDate] = useState<string>(getTodayWibDateString)

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [data, setData] = useState<SystemActivityLog[]>([])
  const [lastUpdated, setLastUpdated] = useState<string>("")

  // State untuk modal inspeksi detail snapshot
  const [selectedLog, setSelectedLog] = useState<SystemActivityLog | null>(null)
  const [copiedSection, setCopiedSection] = useState<string | null>(null)

  function loadData(sDate: string, eDate: string, isManual = false) {
    setIsLoading(true)
    setError(null)

    getAuditLogs(sDate, eDate)
      .then((res) => {
        setData(res)
        setLastUpdated(
          new Date().toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        )
        if (isManual) {
          toast.success("Audit activity log berhasil diperbarui.")
        }
      })
      .catch((err) => {
        const msg = err instanceof ApiError ? err.message : "Gagal memuat audit log."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  useEffect(() => {
    loadData(startDate, endDate)
  }, [])

  function handleDateRangeChange(start: string, end: string) {
    setStartDate(start)
    setEndDate(end)
    loadData(start, end, false)
  }

  function handleCopyToClipboard(text: string, section: string) {
    navigator.clipboard
      .writeText(text)
      .then(() => {
        setCopiedSection(section)
        toast.success(`JSON ${section} berhasil disalin!`)
        setTimeout(() => setCopiedSection(null), 2000)
      })
      .catch(() => {
        toast.error("Gagal menyalin data ke clipboard.")
      })
  }

  function handleExportExcel() {
    if (data.length === 0) {
      toast.error("Data log audit belum tersedia.")
      return
    }

    exportReportToExcel({
      filename: `Laporan_Audit_Log_${startDate}_sd_${endDate}`,
      title: "AUDIT ACTIVITY LOG SISTEM",
      subtitle: "Rekam jejak seluruh aktivitas sistem, perubahan data, dan aksi pengguna",
      period: { start: startDate, end: endDate },
      kpis: [
        { label: "Total Aktivitas", value: `${data.length} Log Tercatat` },
      ],
      sheetName: "Audit Trail Log",
      headers: [
        "Waktu & Tanggal",
        "Pengguna / User",
        "Kode Aktivitas",
        "Entitas / Modul",
        "ID Entitas",
        "Data Sebelum (Before)",
        "Data Sesudah (After)",
        "IP Address",
        "Keterangan / Rincian",
      ],
      rows: data.map((log) => {
        const before = parseAuditPayload(log.before_data)
        const after = parseAuditPayload(log.after_data)
        return [
          formatWibDateTime(log.created_at),
          log.user?.user_name || log.user?.username || `User #${log.user_id || "System"}`,
          log.activity_code,
          log.entity_type,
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
        className="group inline-flex items-center gap-1.5 max-w-[170px] px-2 py-0.5 text-[11px] font-mono rounded border border-border/80 bg-muted/40 hover:bg-muted hover:border-orange-500/40 text-foreground transition text-left cursor-pointer"
        title="Klik untuk melihat detail JSON"
      >
        <Code className="size-3 shrink-0 text-orange-500 group-hover:scale-110 transition-transform" />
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
      cell: (item) => (
        <Badge variant="outline" className="font-mono text-xs border-orange-500/40 text-orange-600 dark:text-orange-400 bg-orange-500/10">
          {item.activity_code}
        </Badge>
      ),
    },
    {
      key: "entity_type",
      header: "Entitas Terkait",
      accessorKey: "entity_type",
      sortable: true,
      cell: (item) => (
        <span className="font-mono text-xs text-foreground">
          {item.entity_type} #{item.entity_id}
        </span>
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
    if (data.length === 0) {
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
          value: `${data.length} Aktivitas`,
          description: "Log tercatat pada periode ini",
        },
      ],
      sections: [
        {
          title: "Daftar Aktivitas Audit",
          headers: ["Waktu", "Pengguna (User)", "Aktivitas", "Modul / Entitas", "Data Sebelum", "Data Sesudah", "Keterangan"],
          rows: data.map((log) => {
            const before = parseAuditPayload(log.before_data)
            const after = parseAuditPayload(log.after_data)
            const beforeText = before ? (JSON.stringify(before).length > 25 ? `${JSON.stringify(before).slice(0, 25)}...` : JSON.stringify(before)) : "-"
            const afterText = after ? (JSON.stringify(after).length > 25 ? `${JSON.stringify(after).slice(0, 25)}...` : JSON.stringify(after)) : "-"

            return [
              formatWibDateTime(log.created_at),
              log.user?.user_name || log.user?.username || `User #${log.user_id || "System"}`,
              log.activity_code,
              `${log.entity_type} #${log.entity_id}`,
              beforeText,
              afterText,
              log.details || "-",
            ]
          }),
          alignments: ["left", "left", "left", "left", "left", "left", "left"],
        },
      ],
    })
  }

  // Data terurai untuk dialog detail
  const activeBefore = selectedLog ? parseAuditPayload(selectedLog.before_data) : null
  const activeAfter = selectedLog ? parseAuditPayload(selectedLog.after_data) : null
  const activeDiffs = selectedLog ? getObjectDiffSummary(activeBefore, activeAfter) : []

  return (
    <div className="space-y-6">
      {/* Hero Header */}
      <div className={sectionHeroClass}>
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <p className="text-xs font-semibold tracking-[0.16em] text-orange-500 uppercase">LAPORAN & AUDIT</p>
            <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Audit Activity Log</h1>
            <p className="text-muted-foreground">
              Rekam jejak seluruh aktivitas sistem, perubahan data, transaksi, dan aksi pengguna backoffice.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => loadData(startDate, endDate, true)}
              disabled={isLoading}
              className="gap-1.5"
            >
              <ArrowClockwise className={cn("size-4", isLoading && "animate-spin")} />
              Segarkan
            </Button>
            <Button
              onClick={handleExportExcel}
              variant="outline"
              size="sm"
              disabled={isLoading || data.length === 0}
              className="gap-1.5 text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/30"
            >
              <FileXls className="size-4" /> Export Excel
            </Button>
            <Button
              onClick={handlePrintReport}
              variant="outline"
              size="sm"
              disabled={isLoading || data.length === 0}
              className="gap-1.5"
            >
              <Printer className="size-4" /> Cetak Laporan
            </Button>
          </div>
        </div>
      </div>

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
          value={data.length}
          description="Seluruh log aktivitas sistem pada periode ini"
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

      {/* Data Table dengan Built-in Date Range Filter */}
      <DataTable
        title="Daftar Audit Activity Log"
        lastUpdated={lastUpdated}
        icon={<ShieldCheck className="size-5 text-orange-500" />}
        data={data}
        columns={columns}
        isLoading={isLoading}
        showDateFilter
        startDate={startDate}
        endDate={endDate}
        onDateRangeChange={handleDateRangeChange}
        onRowClick={(item) => setSelectedLog(item)}
        searchPlaceholder="Cari kode aktivitas, entitas, user, isi data, atau keterangan..."
        searchableKey={(item) => {
          const b = typeof item.before_data === "string" ? item.before_data : JSON.stringify(item.before_data || "")
          const a = typeof item.after_data === "string" ? item.after_data : JSON.stringify(item.after_data || "")
          return `${item.activity_code} ${item.entity_type} ${item.entity_id} ${item.details || ""} ${item.user?.username || ""} ${item.user?.user_name || ""} ${b} ${a}`
        }}
        emptyTitle="Belum Ada Log Aktivitas"
        emptyDescription="Tidak ditemukan rekam jejak aktivitas sistem pada periode tanggal ini."
      />

      {/* MODAL DIALOG DETAIL & PERBANDINGAN SNAPSHOT DATA */}
      <Dialog open={selectedLog !== null} onOpenChange={(open) => !open && setSelectedLog(null)}>
        <DialogContent className="sm:max-w-4xl max-h-[90vh] flex flex-col p-6 overflow-hidden">
          <DialogHeader className="pb-3 border-b border-border">
            <div className="flex items-center gap-2 flex-wrap">
              <Badge variant="outline" className="font-mono text-xs border-orange-500/40 text-orange-600 dark:text-orange-400 bg-orange-500/10">
                {selectedLog?.activity_code}
              </Badge>
              <span className="text-xs text-muted-foreground font-mono">
                Log #{selectedLog?.log_id}
              </span>
            </div>
            <DialogTitle className="text-xl font-bold mt-1 text-foreground">
              Detail Snapshot Perubahan Data
            </DialogTitle>
            <DialogDescription className="text-xs text-muted-foreground">
              Rekam jejak mutasi data pada modul {selectedLog?.entity_type} (ID: #{selectedLog?.entity_id})
            </DialogDescription>
          </DialogHeader>

          {selectedLog ? (
            <div className="space-y-4 overflow-y-auto py-2 flex-1 pr-1 text-sm">
              {/* Metadata Banner */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-3 rounded-lg bg-muted/40 border border-border text-xs">
                <div>
                  <p className="text-muted-foreground font-medium">Petugas / User</p>
                  <p className="font-semibold text-foreground mt-0.5">
                    {selectedLog.user?.user_name || selectedLog.user?.username || `User #${selectedLog.user_id || "System"}`}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground font-medium">Waktu Transaksi</p>
                  <p className="font-mono text-foreground mt-0.5">
                    {formatWibDateTime(selectedLog.created_at)}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground font-medium">Entitas & Target ID</p>
                  <p className="font-mono text-foreground mt-0.5">
                    {selectedLog.entity_type} #{selectedLog.entity_id}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground font-medium">IP Address</p>
                  <p className="font-mono text-foreground mt-0.5">
                    {selectedLog.ip_address || "—"}
                  </p>
                </div>
              </div>

              {/* Ringkasan Perubahan Field (Diff Summary) */}
              {activeDiffs.length > 0 ? (
                <div className="space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Perubahan Terdeteksi ({activeDiffs.length} field)
                  </p>
                  <div className="flex flex-wrap gap-2 max-h-28 overflow-y-auto p-2 rounded-md bg-muted/30 border border-border">
                    {activeDiffs.map((diff) => {
                      if (diff.type === "changed") {
                        return (
                          <Badge
                            key={diff.key}
                            variant="outline"
                            className="text-[11px] font-mono border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400 gap-1"
                          >
                            <ArrowsLeftRight className="size-3" />
                            <span>{diff.key}:</span>
                            <span className="line-through opacity-70">{JSON.stringify(diff.beforeVal)}</span>
                            <span>→</span>
                            <span className="font-bold">{JSON.stringify(diff.afterVal)}</span>
                          </Badge>
                        )
                      }
                      if (diff.type === "added") {
                        return (
                          <Badge
                            key={diff.key}
                            variant="outline"
                            className="text-[11px] font-mono border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          >
                            + {diff.key}: {JSON.stringify(diff.afterVal)}
                          </Badge>
                        )
                      }
                      return (
                        <Badge
                          key={diff.key}
                          variant="outline"
                          className="text-[11px] font-mono border-rose-500/30 bg-rose-500/10 text-rose-600 dark:text-rose-400"
                        >
                          - {diff.key}: {JSON.stringify(diff.beforeVal)}
                        </Badge>
                      )
                    })}
                  </div>
                </div>
              ) : null}

              {/* Side-by-side JSON Snapshots */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Data Sebelum */}
                <div className="flex flex-col space-y-2 rounded-lg border border-border bg-card p-3 shadow-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="size-2 rounded-full bg-rose-500 inline-block" />
                      <span className="font-semibold text-xs text-foreground">Data Sebelum (Before)</span>
                    </div>
                    {activeBefore ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          handleCopyToClipboard(JSON.stringify(activeBefore, null, 2), "Sebelum")
                        }
                        className="h-6 px-2 text-[11px] gap-1 text-muted-foreground hover:text-foreground"
                      >
                        {copiedSection === "Sebelum" ? (
                          <Check className="size-3 text-emerald-500" />
                        ) : (
                          <Copy className="size-3" />
                        )}
                        Salin JSON
                      </Button>
                    ) : null}
                  </div>

                  {activeBefore ? (
                    <pre className="flex-1 p-3 rounded bg-muted/60 dark:bg-black/40 font-mono text-[11px] leading-relaxed text-foreground overflow-auto max-h-[300px] border border-border/60">
                      {JSON.stringify(activeBefore, null, 2)}
                    </pre>
                  ) : (
                    <div className="flex-1 min-h-[140px] flex flex-col items-center justify-center rounded bg-muted/20 border border-dashed border-border/80 text-muted-foreground text-xs p-4 text-center">
                      <p className="font-medium">Tidak Ada Snapshot Awal</p>
                      <p className="text-[11px] mt-1 text-muted-foreground/80">
                        Data baru dibuat (aksi CREATE atau inisiasi awal).
                      </p>
                    </div>
                  )}
                </div>

                {/* Data Sesudah */}
                <div className="flex flex-col space-y-2 rounded-lg border border-border bg-card p-3 shadow-xs">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1.5">
                      <span className="size-2 rounded-full bg-emerald-500 inline-block" />
                      <span className="font-semibold text-xs text-foreground">Data Sesudah (After)</span>
                    </div>
                    {activeAfter ? (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          handleCopyToClipboard(JSON.stringify(activeAfter, null, 2), "Sesudah")
                        }
                        className="h-6 px-2 text-[11px] gap-1 text-muted-foreground hover:text-foreground"
                      >
                        {copiedSection === "Sesudah" ? (
                          <Check className="size-3 text-emerald-500" />
                        ) : (
                          <Copy className="size-3" />
                        )}
                        Salin JSON
                      </Button>
                    ) : null}
                  </div>

                  {activeAfter ? (
                    <pre className="flex-1 p-3 rounded bg-muted/60 dark:bg-black/40 font-mono text-[11px] leading-relaxed text-foreground overflow-auto max-h-[300px] border border-border/60">
                      {JSON.stringify(activeAfter, null, 2)}
                    </pre>
                  ) : (
                    <div className="flex-1 min-h-[140px] flex flex-col items-center justify-center rounded bg-muted/20 border border-dashed border-border/80 text-muted-foreground text-xs p-4 text-center">
                      <p className="font-medium">Tidak Ada Snapshot Akhir</p>
                      <p className="text-[11px] mt-1 text-muted-foreground/80">
                        Data dihapus dari sistem (aksi DELETE atau purge).
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : null}

          <DialogFooter className="pt-3 border-t border-border flex items-center justify-between sm:justify-between">
            {selectedLog ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const fullLogJson = JSON.stringify(
                    {
                      log_id: selectedLog.log_id,
                      user: selectedLog.user,
                      activity_code: selectedLog.activity_code,
                      entity_type: selectedLog.entity_type,
                      entity_id: selectedLog.entity_id,
                      ip_address: selectedLog.ip_address,
                      created_at: selectedLog.created_at,
                      before_data: activeBefore,
                      after_data: activeAfter,
                    },
                    null,
                    2
                  )
                  handleCopyToClipboard(fullLogJson, "Semua Log")
                }}
                className="gap-1.5 text-xs"
              >
                {copiedSection === "Semua Log" ? (
                  <Check className="size-3.5 text-emerald-500" />
                ) : (
                  <Copy className="size-3.5" />
                )}
                Salin Seluruh Log (JSON)
              </Button>
            ) : <div />}
            <Button
              variant="default"
              size="sm"
              onClick={() => setSelectedLog(null)}
              className="text-xs"
            >
              Tutup
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
