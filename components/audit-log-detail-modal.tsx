"use client"

import {
  ArrowsLeftRight,
  Check,
  Code,
  Copy,
  FileText,
  Package,
  Sparkle,
  User,
  WarningCircle,
  X,
} from "@phosphor-icons/react"
import { useMemo, useState } from "react"
import { toast } from "sonner"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  buildHumanReadableDiffs,
  generateAuditNarrativeStory,
  type HumanReadableDiff,
} from "@/lib/audit-formatter"
import { type SystemActivityLog } from "@/lib/api-client"
import { cn, formatWibDateTime } from "@/lib/utils"

export interface AuditLogDetailModalProps {
  log: SystemActivityLog | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

/**
 * Utilitas untuk menormalisasi payload audit JSON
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

export function AuditLogDetailModal({
  log,
  open,
  onOpenChange,
}: AuditLogDetailModalProps) {
  const [activeTab, setActiveTab] = useState<"visual" | "json">("visual")
  const [copiedSection, setCopiedSection] = useState<string | null>(null)

  const activeBefore = useMemo(() => (log ? parseAuditPayload(log.before_data) : null), [log])
  const activeAfter = useMemo(() => (log ? parseAuditPayload(log.after_data) : null), [log])

  // Bangun daftar diff terstruktur yang mudah dipahami
  const readableDiffs = useMemo(() => {
    return buildHumanReadableDiffs(activeBefore, activeAfter)
  }, [activeBefore, activeAfter])

  // Hasilkan cerita narasi otomatis
  const narrativeStory = useMemo(() => {
    if (!log) return ""
    const userName = log.user?.user_name || log.user?.username || `User #${log.user_id || "System"}`
    return generateAuditNarrativeStory(
      log.activity_code,
      userName,
      log.entity_type,
      log.entity_id,
      log.created_at,
      readableDiffs,
      log.entity_code
    )
  }, [log, readableDiffs])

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

  if (!log) return null

  const actorName = log.user?.user_name || log.user?.username || `User #${log.user_id || "System"}`

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <Badge
              variant="outline"
              className="font-mono text-xs uppercase px-2.5 py-0.5 border-orange-500/40 text-orange-600 dark:text-orange-400 bg-orange-500/10 font-bold"
            >
              {log.activity_code}
            </Badge>
            {log.entity_code ? (
              <Badge variant="secondary" className="font-mono text-xs px-2.5 py-0.5">
                {log.entity_code}
              </Badge>
            ) : null}
            <span className="text-xs text-muted-foreground font-mono">
              Log ID #{log.log_id}
            </span>
          </div>
          <DialogTitle className="text-xl font-bold tracking-tight text-foreground">
            Detail Snapshot Perubahan Data
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Rekam jejak mutasi data pada modul {log.entity_type} {log.entity_code ? `(${log.entity_code})` : `(ID: #${log.entity_id})`}
          </DialogDescription>
        </DialogHeader>

        {/* Ringkasan Meta Informasi Petugas & Waktu */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-3.5 rounded-xl border border-border/80 bg-muted/30 text-xs my-2">
          <div>
            <p className="text-muted-foreground font-medium flex items-center gap-1">
              <User className="size-3.5 text-orange-500" />
              <span>Petugas / User</span>
            </p>
            <p className="font-semibold text-foreground mt-0.5 truncate" title={actorName}>
              {actorName}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground font-medium">Waktu Transaksi</p>
            <p className="font-mono font-semibold text-foreground mt-0.5">
              {formatWibDateTime(log.created_at)}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground font-medium">Entitas & Nomor Dokumen</p>
            <p className="font-mono font-semibold text-foreground mt-0.5 truncate" title={log.entity_code || `${log.entity_type} #${log.entity_id}`}>
              {log.entity_code ? `${log.entity_code}` : `${log.entity_type} #${log.entity_id}`}
            </p>
          </div>
          <div>
            <p className="text-muted-foreground font-medium">IP Address</p>
            <p className="font-mono text-foreground mt-0.5">
              {log.ip_address || "—"}
            </p>
          </div>
        </div>

        {/* Tab View: Visual Ringkas vs JSON Raw */}
        <Tabs
          value={activeTab}
          onValueChange={(val) => setActiveTab(val as "visual" | "json")}
          className="w-full space-y-4 pt-1"
        >
          <TabsList className="grid w-full grid-cols-2 h-9 p-1 bg-muted/60 border border-border/60 rounded-lg">
            <TabsTrigger
              value="visual"
              className="text-xs gap-1.5 font-semibold transition-all data-active:bg-primary data-active:text-primary-foreground data-active:shadow-xs data-active:font-bold"
            >
              <FileText className="size-3.5" />
              <span>Ringkasan Visual</span>
            </TabsTrigger>
            <TabsTrigger
              value="json"
              className="text-xs gap-1.5 font-semibold transition-all data-active:bg-primary data-active:text-primary-foreground data-active:shadow-xs data-active:font-bold"
            >
              <Code className="size-3.5" />
              <span>Mode JSON</span>
            </TabsTrigger>
          </TabsList>

          {/* ========================================================= */}
          {/* TAB 1: RINGKASAN VISUAL (USER-FRIENDLY)                  */}
          {/* ========================================================= */}
          <TabsContent value="visual" className="space-y-4 pt-1 pb-3">
            {/* Narasi Ringkasan Otomatis */}
            <div className="rounded-xl border border-primary/30 bg-primary/5 p-3.5 text-xs text-foreground flex items-start gap-2.5 shadow-2xs">
              <Sparkle className="size-4 shrink-0 text-primary mt-0.5" weight="fill" />
              <div className="space-y-0.5">
                <p className="font-semibold text-primary">Ringkasan Aktivitas</p>
                <p className="leading-relaxed text-muted-foreground">
                  {narrativeStory}
                </p>
              </div>
            </div>

            {/* Tabel Perbandingan Field */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <ArrowsLeftRight className="size-3.5 text-orange-500" />
                  <span>Daftar Perubahan Data ({readableDiffs.length} Field)</span>
                </p>
                {readableDiffs.length === 0 ? (
                  <Badge variant="outline" className="text-[11px] text-muted-foreground">
                    Tidak ada perubahan terdeteksi
                  </Badge>
                ) : null}
              </div>

              {readableDiffs.length > 0 ? (
                <div className="overflow-hidden">
                  <Table className="text-xs">
                    <TableHeader className="text-[11px] border-b border-border/60">
                      <TableRow className="border-b border-border/60 hover:bg-transparent">
                        <TableHead className="w-[28%] font-bold text-foreground">Field / Bagian</TableHead>
                        <TableHead className="w-[32%] font-bold text-rose-600 dark:text-rose-400">Sebelum (Before)</TableHead>
                        <TableHead className="w-[32%] font-bold text-emerald-600 dark:text-emerald-400">Sesudah (After)</TableHead>
                        <TableHead className="w-[8%] text-center font-bold text-foreground">Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody className="[&_tr:last-child]:border-b-0">
                      {readableDiffs.map((diff) => (
                        <TableRow key={diff.key} className="hover:bg-muted/30 border-b border-border/40">
                          <TableCell className="font-semibold text-foreground align-top py-2.5">
                            <div>
                              <span>{diff.label}</span>
                              <span className="block font-mono text-[10px] text-muted-foreground font-normal">
                                {diff.key}
                              </span>
                            </div>
                          </TableCell>

                          {/* Kolom Sebelum */}
                          <TableCell className="align-top py-2.5">
                            {diff.type === "added" ? (
                              <span className="text-muted-foreground/60 italic text-[11px]">
                                (Belum ada data)
                              </span>
                            ) : (
                              <div className="rounded-md bg-rose-500/10 border border-rose-500/20 p-2 text-rose-700 dark:text-rose-300 font-medium">
                                <span className={cn(diff.type === "changed" && "line-through opacity-85")}>
                                  {diff.beforeDisplay}
                                </span>
                              </div>
                            )}
                          </TableCell>

                          {/* Kolom Sesudah */}
                          <TableCell className="align-top py-2.5">
                            {diff.type === "removed" ? (
                              <span className="text-muted-foreground/60 italic text-[11px]">
                                (Dikosongkan / Dihapus)
                              </span>
                            ) : (
                              <div className="rounded-md bg-emerald-500/10 border border-emerald-500/20 p-2 text-emerald-700 dark:text-emerald-300 font-bold">
                                <span>{diff.afterDisplay}</span>
                              </div>
                            )}
                          </TableCell>

                          {/* Badge Status */}
                          <TableCell className="text-center align-top py-2.5">
                            {diff.type === "changed" && (
                              <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30 text-[10px] py-0 px-1.5 font-semibold">
                                Diubah
                              </Badge>
                            )}
                            {diff.type === "added" && (
                              <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 text-[10px] py-0 px-1.5 font-semibold">
                                Baru
                              </Badge>
                            )}
                            {diff.type === "removed" && (
                              <Badge className="bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30 text-[10px] py-0 px-1.5 font-semibold">
                                Dihapus
                              </Badge>
                            )}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="p-6 text-center border border-dashed border-border rounded-xl bg-muted/20 text-muted-foreground text-xs">
                  <p className="font-semibold text-foreground">Tidak Ada Mutasi Kolom</p>
                  <p className="text-[11px] mt-1">Data snapshot sebelum dan sesudah bernilai identik atau hanya berupa log pencatatan.</p>
                </div>
              )}
            </div>

            {/* Bedah Khusus Rincian Paket Wahana (Jika ada diff kompleks pada details) */}
            {readableDiffs.find((d) => d.key === "details" && d.complexDiffDetails && d.complexDiffDetails.length > 0) ? (
              <div className="space-y-2 pt-2">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                  <Package className="size-3.5 text-orange-500" />
                  <span>Komparasi Detail Per Item Paket Wahana</span>
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {readableDiffs
                    .find((d) => d.key === "details")
                    ?.complexDiffDetails?.map((item, idx) => (
                      <div
                        key={idx}
                        className={cn(
                          "p-3 rounded-xl border text-xs space-y-1.5 transition-all",
                          item.status === "changed" && "border-amber-500/40 bg-amber-500/5",
                          item.status === "added" && "border-emerald-500/40 bg-emerald-500/5",
                          item.status === "removed" && "border-rose-500/40 bg-rose-500/5",
                          item.status === "unchanged" && "border-border bg-muted/20"
                        )}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-foreground">{item.title}</span>
                          {item.status === "changed" && (
                            <Badge className="bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/30 text-[10px] py-0">
                              Diubah
                            </Badge>
                          )}
                          {item.status === "added" && (
                            <Badge className="bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-500/30 text-[10px] py-0">
                              Ditambahkan
                            </Badge>
                          )}
                          {item.status === "removed" && (
                            <Badge className="bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/30 text-[10px] py-0">
                              Dihapus
                            </Badge>
                          )}
                        </div>
                        {item.before ? (
                          <div className="text-[11px] text-muted-foreground">
                            <span className="text-rose-600 dark:text-rose-400 font-semibold">Semula: </span>
                            <span className={cn(item.status === "changed" && "line-through")}>{item.before}</span>
                          </div>
                        ) : null}
                        {item.after ? (
                          <div className="text-[11px] text-foreground">
                            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Menjadi: </span>
                            <span className="font-bold">{item.after}</span>
                          </div>
                        ) : null}
                      </div>
                    ))}
                </div>
              </div>
            ) : null}
          </TabsContent>

          {/* ========================================================= */}
          {/* TAB 2: MODE JSON (DEVELOPER)                              */}
          {/* ========================================================= */}
          <TabsContent value="json" className="space-y-4 pt-1 pb-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Data Sebelum */}
              <div className="flex flex-col space-y-2 rounded-xl border border-border bg-card p-3.5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-rose-500 inline-block" />
                    <span className="font-bold text-xs text-foreground">Data Sebelum (Before)</span>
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
                  <pre className="flex-1 p-3 rounded-lg bg-muted/60 dark:bg-black/40 font-mono text-[11px] leading-relaxed text-foreground overflow-auto max-h-[320px] border border-border/60">
                    {JSON.stringify(activeBefore, null, 2)}
                  </pre>
                ) : (
                  <div className="flex-1 min-h-[160px] flex flex-col items-center justify-center rounded-lg bg-muted/20 border border-dashed border-border/80 text-muted-foreground text-xs p-4 text-center">
                    <p className="font-semibold text-foreground">Tidak Ada Snapshot Awal</p>
                    <p className="text-[11px] mt-1 text-muted-foreground">
                      Data baru dibuat (aksi CREATE atau inisiasi awal).
                    </p>
                  </div>
                )}
              </div>

              {/* Data Sesudah */}
              <div className="flex flex-col space-y-2 rounded-xl border border-border bg-card p-3.5 shadow-2xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-emerald-500 inline-block" />
                    <span className="font-bold text-xs text-foreground">Data Sesudah (After)</span>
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
                  <pre className="flex-1 p-3 rounded-lg bg-muted/60 dark:bg-black/40 font-mono text-[11px] leading-relaxed text-foreground overflow-auto max-h-[320px] border border-border/60">
                    {JSON.stringify(activeAfter, null, 2)}
                  </pre>
                ) : (
                  <div className="flex-1 min-h-[160px] flex flex-col items-center justify-center rounded-lg bg-muted/20 border border-dashed border-border/80 text-muted-foreground text-xs p-4 text-center">
                    <p className="font-semibold text-foreground">Tidak Ada Snapshot Akhir</p>
                    <p className="text-[11px] mt-1 text-muted-foreground">
                      Data dihapus dari sistem (aksi DELETE atau purge).
                    </p>
                  </div>
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>

        {/* Modal Footer */}
        <DialogFooter className="mt-5 pt-4 border-t border-border flex flex-row items-center justify-between sm:justify-between">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              const fullLogJson = JSON.stringify(
                {
                  log_id: log.log_id,
                  user: log.user,
                  activity_code: log.activity_code,
                  entity_type: log.entity_type,
                  entity_id: log.entity_id,
                  ip_address: log.ip_address,
                  created_at: log.created_at,
                  before_data: activeBefore,
                  after_data: activeAfter,
                },
                null,
                2
              )
              handleCopyToClipboard(fullLogJson, "Semua Log")
            }}
            className="gap-1.5 text-xs font-semibold"
          >
            {copiedSection === "Semua Log" ? (
              <Check className="size-3.5 text-emerald-500" />
            ) : (
              <Copy className="size-3.5 text-orange-500" />
            )}
            <span>Salin Seluruh Log (JSON)</span>
          </Button>

          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={() => onOpenChange(false)}
            className="text-xs font-semibold px-4"
          >
            Tutup
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

