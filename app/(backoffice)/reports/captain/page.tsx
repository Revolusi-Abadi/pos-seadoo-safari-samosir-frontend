"use client"

import { PageHeader } from "@/components/page-header"
import {
  ArrowClockwise,
  Clock,
  FileText,
  FileXls,
  Funnel,
  IdentificationBadge,
  Printer,
  Sparkle,
  SteeringWheel,
  Trophy,
  Users,
  WarningCircle,
} from "@phosphor-icons/react"
import { useEffect, useMemo, useState } from "react"
import { toast } from "sonner"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge, StatusBadge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ColumnDef, DataTable, type DataTableFilterConfig } from "@/components/ui/data-table"
import { MetricCard, MetricCardGrid } from "@/components/ui/metric-card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  getCaptainReport,
  type CaptainDutyDetailDTO,
  type CaptainReportResponse,
  type CaptainSummaryDTO,
} from "@/lib/api-client"
import { exportReportToExcel } from "@/lib/excel-exporter"
import { printReportDocument } from "@/lib/report-printer"
import { sectionHeroClass } from "@/lib/ui-style"
import {
  cn,
  formatWibDate,
  formatWibDateTime,
  formatWibTime,
  getFirstDayOfCurrentMonthWibDateString,
  getTodayWibDateString,
} from "@/lib/utils"

export type GroupedCaptainReportRow = {
  id: string
  is_subtotal?: boolean
  is_grand_total?: boolean
  captain_no?: number | string
  captain_id?: number
  captain_name?: string
  customer_name: string
  package_name?: string
  play_time?: string
  guest_count: number | string
  session_count: number | string
  crew_count?: number
  co_captains?: string
}

export default function LaporanKinerjaKaptenPage() {
  const [startDate, setStartDate] = useState<string>(getFirstDayOfCurrentMonthWibDateString)
  const [endDate, setEndDate] = useState<string>(getTodayWibDateString)
  const [selectedCaptainFilter, setSelectedCaptainFilter] = useState<string>("ALL")
  const [activeTab, setActiveTab] = useState<"GROUPED" | "SUMMARY" | "DETAILS">("GROUPED")

  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [report, setReport] = useState<CaptainReportResponse | null>(null)
  const [knownCaptains, setKnownCaptains] = useState<{ id: string; name: string }[]>([])
  const [lastUpdated, setLastUpdated] = useState<string>("")

  function loadData(
    sDate: string,
    eDate: string,
    captainId = selectedCaptainFilter,
    isManual = false
  ) {
    setIsLoading(true)
    setError(null)

    getCaptainReport({
      date_from: sDate,
      date_to: eDate,
      captain_id: captainId,
    })
      .then((res: CaptainReportResponse) => {
        setReport(res)
        if ((!captainId || captainId === "ALL") && res.captain_summaries?.length) {
          setKnownCaptains(
            Array.from(
              new Map(
                res.captain_summaries.map((c: CaptainSummaryDTO) => [
                  String(c.captain_id),
                  { id: String(c.captain_id), name: c.captain_name },
                ])
              ).values()
            )
          )
        }
        setLastUpdated(
          new Date().toLocaleTimeString("id-ID", {
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
          })
        )
        if (isManual) {
          toast.success("Laporan kinerja kapten berhasil diperbarui.")
        }
      })
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : "Gagal memuat laporan kinerja kapten."
        setError(msg)
        toast.error(msg)
      })
      .finally(() => {
        setIsLoading(false)
      })
  }

  useEffect(() => {
    loadData(startDate, endDate, selectedCaptainFilter)
  }, [])

  function handleDateRangeChange(start: string, end: string) {
    setStartDate(start)
    setEndDate(end)
    loadData(start, end, selectedCaptainFilter, false)
  }

  function handleCaptainFilterChange(captainId: string) {
    setSelectedCaptainFilter(captainId)
    loadData(startDate, endDate, captainId, false)
  }

  function handleResetFilters() {
    setSelectedCaptainFilter("ALL")
    const start = getFirstDayOfCurrentMonthWibDateString()
    const end = getTodayWibDateString()
    setStartDate(start)
    setEndDate(end)
    loadData(start, end, "ALL", false)
  }

  // List opsi kapten unik untuk filter dropdown (tetap lengkap meski sedang memfilter 1 kapten)
  const uniqueCaptains: { id: string; name: string }[] = useMemo(() => {
    if (knownCaptains.length > 0) return knownCaptains
    return Array.from(
      new Map(
        (report?.captain_summaries || []).map((c: CaptainSummaryDTO) => [
          String(c.captain_id),
          { id: String(c.captain_id), name: c.captain_name },
        ])
      ).values()
    )
  }, [knownCaptains, report])

  const captainFilters = useMemo<DataTableFilterConfig[]>(() => {
    if (uniqueCaptains.length === 0) return []
    return [
      {
        key: "captain",
        label: "Pilih Kapten",
        icon: <SteeringWheel className="size-3.5 text-orange-500" />,
        value: selectedCaptainFilter,
        onChange: handleCaptainFilterChange,
        width: "w-52",
        options: [
          { label: "Semua Kapten", value: "ALL" },
          ...uniqueCaptains.map((c) => ({
            label: c.name,
            value: c.id,
          })),
        ],
      },
    ]
  }, [uniqueCaptains, selectedCaptainFilter])

  // Data terkelompok per kapten dengan rincian tamu, paket, jam main, dan baris subtotal (Format Gambar 2)
  const groupedReportRows = useMemo<GroupedCaptainReportRow[]>(() => {
    if (!report || !report.captain_summaries) return []

    const rows: GroupedCaptainReportRow[] = []
    let totalAllGuests = 0
    let totalAllSessions = 0

    const activeSummaries = report.captain_summaries.filter((cap) => {
      if (selectedCaptainFilter && selectedCaptainFilter !== "ALL") {
        return String(cap.captain_id) === selectedCaptainFilter
      }
      return true
    })

    activeSummaries.forEach((cap, capIdx) => {
      const capDuties = (report.duty_details || []).filter(
        (d) => d.captain_id === cap.captain_id
      )

      if (capDuties.length === 0) {
        rows.push({
          id: `cap-${cap.captain_id}-empty`,
          captain_no: capIdx + 1,
          captain_id: cap.captain_id,
          captain_name: cap.captain_name,
          customer_name: "Belum Ada Sesi Operasional",
          package_name: "-",
          play_time: "-",
          guest_count: 0,
          session_count: 0,
        })
        rows.push({
          id: `cap-${cap.captain_id}-subtotal`,
          is_subtotal: true,
          customer_name: `Subtotal ${cap.captain_name}`,
          guest_count: 0,
          session_count: 0,
        })
      } else {
        let subtotalGuests = 0
        capDuties.forEach((duty, dutyIdx) => {
          let timeFormatted = "-"
          if (duty.duty_date) {
            timeFormatted =
              startDate === endDate
                ? `${formatWibTime(duty.duty_date)} WIB`
                : `${formatWibDate(duty.duty_date)} ${formatWibTime(duty.duty_date)} WIB`
          }
          const unitCnt = duty.unit_count && duty.unit_count > 0 ? duty.unit_count : 1
          subtotalGuests += unitCnt

          rows.push({
            id: `duty-${duty.duty_id || duty.operation_number}-${dutyIdx}`,
            captain_no: dutyIdx === 0 ? capIdx + 1 : "",
            captain_id: cap.captain_id,
            captain_name: dutyIdx === 0 ? cap.captain_name : "",
            customer_name: duty.customer_name || "Tamu Walk-in",
            package_name: duty.package_name || "Paket Jetski",
            play_time: timeFormatted,
            guest_count: unitCnt,
            session_count: 1,
            crew_count: duty.crew_count,
            co_captains: duty.co_captains,
          })
        })

        const subtotalSessions = capDuties.length
        totalAllGuests += subtotalGuests
        totalAllSessions += subtotalSessions

        rows.push({
          id: `cap-${cap.captain_id}-subtotal`,
          is_subtotal: true,
          customer_name: `Subtotal ${cap.captain_name}`,
          guest_count: subtotalGuests,
          session_count: subtotalSessions,
        })
      }
    })

    if (rows.length > 0) {
      const grandGuests =
        !selectedCaptainFilter || selectedCaptainFilter === "ALL"
          ? report.total_clients_handled
          : totalAllGuests
      const grandSessions =
        !selectedCaptainFilter || selectedCaptainFilter === "ALL"
          ? report.total_sessions_count
          : totalAllSessions
      rows.push({
        id: "grand-total",
        is_grand_total: true,
        customer_name: "TOTAL KESELURUHAN (UNIK)",
        guest_count: grandGuests,
        session_count: grandSessions,
      })
    }

    return rows
  }, [report, selectedCaptainFilter, startDate, endDate])

  function handleExportExcel() {
    if (!report) {
      toast.error("Data laporan belum dimuat.")
      return
    }

    // Format berjenjang per kapten untuk sheet Excel (Gambar 2)
    const excelGroupedRows: (string | number)[][] = []
    let excelGrandGuests = 0
    let excelGrandSessions = 0

    const activeSummaries = (report.captain_summaries || []).filter((cap) => {
      if (selectedCaptainFilter && selectedCaptainFilter !== "ALL") {
        return String(cap.captain_id) === selectedCaptainFilter
      }
      return true
    })

    activeSummaries.forEach((cap, capIdx) => {
      const capDuties = (report.duty_details || []).filter(
        (d) => d.captain_id === cap.captain_id
      )

      if (capDuties.length === 0) {
        excelGroupedRows.push([
          capIdx + 1,
          cap.captain_name,
          "Belum ada sesi operasional",
          "-",
          "-",
          0,
          0,
        ])
        excelGroupedRows.push([
          "",
          "",
          `Subtotal ${cap.captain_name}`,
          "",
          "",
          0,
          0,
        ])
      } else {
        let subtotalGuests = 0
        capDuties.forEach((duty, dutyIdx) => {
          let timeFormatted = "-"
          if (duty.duty_date) {
            timeFormatted =
              startDate === endDate
                ? `${formatWibTime(duty.duty_date)} WIB`
                : `${formatWibDate(duty.duty_date)} ${formatWibTime(duty.duty_date)} WIB`
          }
          const unitCnt = duty.unit_count && duty.unit_count > 0 ? duty.unit_count : 1
          subtotalGuests += unitCnt
          const teamTag =
            duty.crew_count && duty.crew_count > 1
              ? ` [Tim ${duty.crew_count} Kapten: ${duty.co_captains || "-"}]`
              : ""

          excelGroupedRows.push([
            dutyIdx === 0 ? capIdx + 1 : "",
            dutyIdx === 0 ? cap.captain_name : "",
            `${duty.customer_name || "Tamu Walk-in"}${teamTag}`,
            duty.package_name || "Paket Jetski",
            timeFormatted,
            unitCnt,
            1,
          ])
        })

        const subtotalSessions = capDuties.length
        excelGrandGuests += subtotalGuests
        excelGrandSessions += subtotalSessions

        excelGroupedRows.push([
          "",
          "",
          `Subtotal ${cap.captain_name}`,
          "",
          "",
          subtotalGuests,
          subtotalSessions,
        ])
      }
    })

    if (excelGroupedRows.length > 0) {
      const grandGuestsVal =
        !selectedCaptainFilter || selectedCaptainFilter === "ALL"
          ? report.total_clients_handled
          : excelGrandGuests
      const grandSessionsVal =
        !selectedCaptainFilter || selectedCaptainFilter === "ALL"
          ? report.total_sessions_count
          : excelGrandSessions
      excelGroupedRows.push([
        "",
        "",
        "TOTAL KESELURUHAN (UNIK)",
        "",
        "",
        grandGuestsVal,
        grandSessionsVal,
      ])
    }

    exportReportToExcel({
      filename: `Laporan_Kinerja_Kapten_Jetski_${startDate}_sd_${endDate}`,
      title: "REKAPITULASI KINERJA DAN DETAIL PENUGASAN KAPTEN JETSKI",
      subtitle: `Rekapitulasi penanganan client dan sesi operasional kapten armada Jetski Seadoo Safari Samosir`,
      period: { start: startDate, end: endDate },
      sheets: [
        {
          sheetName: "Rekap Penugasan Kapten",
          title: "REKAPITULASI KINERJA DAN DETAIL PENUGASAN KAPTEN JETSKI",
          kpis: [
            { label: "Total Client Ditangani", value: `${report.total_clients_handled || 0} Orang` },
            { label: "Total Sesi Operasi", value: `${report.total_sessions_count || 0} Sesi` },
            { label: "Kapten Aktif Bertugas", value: `${report.active_captains_count || 0} Personil` },
          ],
          headers: [
            "No.",
            "Nama Kapten",
            "Nama Tamu",
            "Paket",
            "Jam Main",
            "Jumlah Tamu",
            "Total Sesi",
          ],
          rows: excelGroupedRows,
        },
        {
          sheetName: "Ringkasan Peringkat",
          title: "RINGKASAN PERINGKAT KINERJA KAPTEN",
          headers: [
            "Peringkat",
            "Nama Kapten",
            "Total Client Ditangani",
            "Tamu Unik",
            "Total Sesi Operasi",
          ],
          rows: (report.captain_summaries || []).map((c: CaptainSummaryDTO, idx: number) => [
            idx + 1,
            c.captain_name,
            c.total_clients_handled,
            c.unique_clients_count,
            c.total_sessions_count,
          ]),
        },
        {
          sheetName: "Log Lengkap Seluruh Sesi",
          title: "LOG RINCIAN SESI OPERASIONAL KAPTEN JETSKI",
          headers: [
            "Waktu Sesi",
            "No. Operasi",
            "No. Booking",
            "Nama Client / Tamu",
            "No. HP",
            "Nama Kapten",
            "Paket Wisata Jetski",
            "Unit Armada Jetski",
            "Durasi (Menit)",
            "Status",
          ],
          rows: (report.duty_details || []).map((d: CaptainDutyDetailDTO) => [
            formatWibDateTime(d.duty_date),
            d.operation_number || "-",
            d.booking_number || "-",
            d.customer_name || "-",
            d.phone_number || "-",
            d.captain_name,
            d.package_name || "-",
            d.fleet_unit || "-",
            d.duration_minutes || 0,
            d.status,
          ]),
        },
      ],
    })
    toast.success("File Excel berhasil diunduh.")
  }

  function handlePrintReport() {
    if (!report) {
      toast.error("Data laporan belum dimuat.")
      return
    }

    const printRows: (string | number)[][] = []
    let grandGuests = 0
    let grandSessions = 0

    const activeSummaries = (report.captain_summaries || []).filter((cap) => {
      if (selectedCaptainFilter && selectedCaptainFilter !== "ALL") {
        return String(cap.captain_id) === selectedCaptainFilter
      }
      return true
    })

    activeSummaries.forEach((cap, capIdx) => {
      const capDuties = (report.duty_details || []).filter(
        (d) => d.captain_id === cap.captain_id
      )

      if (capDuties.length === 0) {
        printRows.push([
          capIdx + 1,
          cap.captain_name,
          "Belum ada sesi operasional",
          "-",
          "-",
          0,
          0,
        ])
        printRows.push([
          "",
          "",
          `Subtotal ${cap.captain_name}`,
          "",
          "",
          0,
          0,
        ])
      } else {
        let subtotalGuests = 0
        capDuties.forEach((duty, dutyIdx) => {
          let timeFormatted = "-"
          if (duty.duty_date) {
            timeFormatted =
              startDate === endDate
                ? `${formatWibTime(duty.duty_date)} WIB`
                : `${formatWibDate(duty.duty_date)} ${formatWibTime(duty.duty_date)} WIB`
          }
          const unitCnt = duty.unit_count && duty.unit_count > 0 ? duty.unit_count : 1
          subtotalGuests += unitCnt
          const teamTag =
            duty.crew_count && duty.crew_count > 1 ? ` (Tim ${duty.crew_count} Kapten)` : ""

          printRows.push([
            dutyIdx === 0 ? capIdx + 1 : "",
            dutyIdx === 0 ? cap.captain_name : "",
            `${duty.customer_name || "Tamu Walk-in"}${teamTag}`,
            duty.package_name || "Paket Jetski",
            timeFormatted,
            unitCnt,
            1,
          ])
        })

        const subtotalSessions = capDuties.length
        grandGuests += subtotalGuests
        grandSessions += subtotalSessions

        printRows.push([
          "",
          "",
          `Subtotal ${cap.captain_name}`,
          "",
          "",
          subtotalGuests,
          subtotalSessions,
        ])
      }
    })

    if (printRows.length > 0) {
      const printGrandGuests =
        !selectedCaptainFilter || selectedCaptainFilter === "ALL"
          ? report.total_clients_handled
          : grandGuests
      const printGrandSessions =
        !selectedCaptainFilter || selectedCaptainFilter === "ALL"
          ? report.total_sessions_count
          : grandSessions
      printRows.push([
        "",
        "",
        "TOTAL KESELURUHAN (UNIK)",
        "",
        "",
        printGrandGuests,
        printGrandSessions,
      ])
    }

    printReportDocument({
      title: "REKAPITULASI KINERJA DAN DETAIL PENUGASAN KAPTEN JETSKI",
      subtitle: "Rekapitulasi penanganan tamu dan detail sesi operasional kapten armada jetski",
      period: { start: startDate, end: endDate },
      orientation: "portrait",
      kpis: [
        {
          label: "Total Client Ditangani",
          value: `${report.total_clients_handled || 0} Tamu`,
          description: "Total akumulasi client yang didampingi",
        },
        {
          label: "Total Sesi Operasi",
          value: `${report.total_sessions_count || 0} Sesi`,
          description: "Total kali penugasan operasional jetski",
        },
        {
          label: "Kapten Teraktif",
          value: report.most_active_captain || "-",
          description: `${report.most_active_captain_count || 0} client ditangani`,
        },
        {
          label: "Kapten Aktif Bertugas",
          value: `${report.active_captains_count || 0} Personil`,
          description: "Total kapten armada jetski",
        },
      ],
      sections: [
        {
          title: "Rekapitulasi Kinerja dan Detail Penugasan Kapten Jetski",
          headers: [
            "No.",
            "Nama Kapten",
            "Nama Tamu",
            "Paket",
            "Jam Main",
            "Jumlah Tamu",
            "Total Sesi",
          ],
          rows: printRows,
          alignments: ["center", "left", "left", "left", "center", "center", "center"],
        },
      ],
      summaryNotes: [
        "Laporan ini menghitung total client yang didampingi kapten jetski dari sesi operasional yang telah selesai atau sedang berjalan.",
        "Data diperbarui secara realtime dari transaksi operasional Jetski Seadoo Safari Samosir.",
      ],
    })
  }

  // Kolom Tabel Rekap Kinerja Berjenjang (Format Gambar 2)
  const groupedColumns: ColumnDef<GroupedCaptainReportRow>[] = [
    {
      key: "captain_no",
      header: "No.",
      align: "center",
      className: "w-14 text-center font-mono text-xs font-semibold",
      cell: (item) => (item.is_subtotal || item.is_grand_total ? "" : item.captain_no),
    },
    {
      key: "captain_name",
      header: "Nama Kapten",
      className: "w-36 font-semibold text-xs text-foreground whitespace-nowrap",
      cell: (item) => (item.is_subtotal || item.is_grand_total ? "" : item.captain_name),
    },
    {
      key: "customer_name",
      header: "Nama Tamu",
      cell: (item) => {
        if (item.is_grand_total) {
          return (
            <span className="font-extrabold text-xs tracking-wide text-foreground uppercase">
              {item.customer_name}
            </span>
          )
        }
        if (item.is_subtotal) {
          return (
            <span className="font-bold text-xs text-orange-600 dark:text-orange-400">
              {item.customer_name}
            </span>
          )
        }
        return (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-foreground">{item.customer_name}</span>
            {item.crew_count && item.crew_count > 1 ? (
              <Badge
                variant="outline"
                size="sm"
                title={item.co_captains ? `Tim Kapten: ${item.co_captains}` : undefined}
                className="border-primary/40 bg-primary/10 text-primary font-semibold"
              >
                Tim {item.crew_count} Kapten
              </Badge>
            ) : null}
          </div>
        )
      },
    },
    {
      key: "package_name",
      header: "Paket",
      cell: (item) =>
        item.is_subtotal || item.is_grand_total ? (
          ""
        ) : (
          <span className="text-xs text-muted-foreground whitespace-nowrap">
            {item.package_name || "-"}
          </span>
        ),
    },
    {
      key: "play_time",
      header: "Jam Main",
      align: "center",
      className: "text-center whitespace-nowrap",
      cell: (item) =>
        item.is_subtotal || item.is_grand_total ? (
          ""
        ) : (
          <span className="text-xs font-mono text-muted-foreground">
            {item.play_time || "-"}
          </span>
        ),
    },
    {
      key: "guest_count",
      header: "Jumlah Tamu",
      align: "center",
      className: "text-center w-28",
      cell: (item) => {
        if (item.is_grand_total) {
          return (
            <span className="font-extrabold font-mono text-xs text-foreground">
              {item.guest_count} Tamu
            </span>
          )
        }
        if (item.is_subtotal) {
          return (
            <span className="font-bold font-mono text-xs text-orange-600 dark:text-orange-400">
              {item.guest_count} Tamu
            </span>
          )
        }
        return <span className="font-mono text-xs text-muted-foreground">{item.guest_count}</span>
      },
    },
    {
      key: "session_count",
      header: "Total Sesi",
      align: "center",
      className: "text-center w-28",
      cell: (item) => {
        if (item.is_grand_total) {
          return (
            <span className="font-extrabold font-mono text-xs text-foreground">
              {item.session_count} Sesi
            </span>
          )
        }
        if (item.is_subtotal) {
          return (
            <span className="font-bold font-mono text-xs text-orange-600 dark:text-orange-400">
              {item.session_count} Sesi
            </span>
          )
        }
        return <span className="font-mono text-xs text-muted-foreground">{item.session_count}</span>
      },
    },
  ]

  function getGroupedRowClassName(item: GroupedCaptainReportRow) {
    if (item.is_grand_total) {
      return "bg-muted font-bold border-t-2 border-primary/40 hover:bg-muted"
    }
    if (item.is_subtotal) {
      return "bg-muted/60 font-semibold border-t border-border/70 hover:bg-muted/70"
    }
    return undefined
  }

  // Kolom Tabel Rekapitulasi per Kapten
  const summaryColumns: ColumnDef<CaptainSummaryDTO>[] = [
    {
      key: "rank",
      header: "Peringkat",
      align: "center",
      className: "w-16 text-center",
      cell: (_item, index) => {
        const rank = index + 1
        return (
          <div className="flex items-center justify-center">
            {rank === 1 ? (
              <span className="flex size-7 items-center justify-center rounded-full bg-amber-500/15 font-bold text-xs text-amber-600 dark:text-amber-400 border border-amber-500/30">
                1
              </span>
            ) : rank === 2 ? (
              <span className="flex size-7 items-center justify-center rounded-full bg-slate-500/15 font-bold text-xs text-slate-600 dark:text-slate-300 border border-slate-500/30">
                2
              </span>
            ) : rank === 3 ? (
              <span className="flex size-7 items-center justify-center rounded-full bg-amber-700/15 font-bold text-xs text-amber-800 dark:text-amber-600 border border-amber-700/30">
                3
              </span>
            ) : (
              <span className="font-mono text-xs text-muted-foreground">{rank}</span>
            )}
          </div>
        )
      },
    },
    {
      key: "captain_name",
      header: "Nama Kapten",
      accessorKey: "captain_name",
      sortable: true,
      cell: (item) => (
        <div className="flex items-center gap-2.5">
          <div className="size-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs">
            {item.captain_name.slice(0, 1).toUpperCase()}
          </div>
          <div>
            <span className="font-semibold text-foreground text-xs block">{item.captain_name}</span>
            <span className="text-[10px] text-muted-foreground">ID Kapten: #{item.captain_id}</span>
          </div>
        </div>
      ),
    },
    {
      key: "total_clients_handled",
      header: "Client Ditangani",
      accessorKey: "total_clients_handled",
      sortable: true,
      align: "center",
      className: "text-center",
      cell: (item) => (
        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold font-mono bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20">
          <Users className="size-3.5 text-emerald-600 dark:text-emerald-400" />
          {item.total_clients_handled} Client
        </span>
      ),
    },
    {
      key: "unique_clients_count",
      header: "Tamu Unik",
      accessorKey: "unique_clients_count",
      sortable: true,
      align: "center",
      className: "text-center",
      cell: (item) => (
        <span className="font-mono text-xs text-muted-foreground font-medium">
          {item.unique_clients_count} Tamu
        </span>
      ),
    },
    {
      key: "total_sessions_count",
      header: "Total Sesi Operasi",
      accessorKey: "total_sessions_count",
      sortable: true,
      align: "center",
      className: "text-center",
      cell: (item) => (
        <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-mono font-medium bg-muted text-foreground border border-border">
          {item.total_sessions_count} Sesi
        </span>
      ),
    },
    {
      key: "action",
      header: "Aksi",
      align: "center",
      className: "w-28 text-center",
      cell: (item) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            handleCaptainFilterChange(String(item.captain_id))
            setActiveTab("DETAILS")
          }}
          className="text-[11px] h-7 px-2.5 hover:bg-muted font-medium"
        >
          Lihat Sesi
        </Button>
      ),
    },
  ]

  // Kolom Tabel Rincian Sesi Operasi
  const detailColumns: ColumnDef<CaptainDutyDetailDTO>[] = [
    {
      key: "duty_date",
      header: "Waktu Sesi",
      sortable: true,
      className: "whitespace-nowrap",
      cell: (item) => (
        <div className="text-xs space-y-0.5">
          <span className="block font-medium text-foreground">{formatWibDate(item.duty_date)}</span>
          <span className="block text-[11px] text-muted-foreground font-mono">
            {formatWibTime(item.duty_date)} WIB
          </span>
        </div>
      ),
    },
    {
      key: "operation_number",
      header: "No. Operasi",
      accessorKey: "operation_number",
      sortable: true,
      className: "font-mono font-semibold text-sky-600 dark:text-sky-400 text-xs whitespace-nowrap",
    },
    {
      key: "booking_number",
      header: "No. Booking",
      accessorKey: "booking_number",
      sortable: true,
      className: "font-mono font-semibold text-orange-600 dark:text-orange-400 text-xs whitespace-nowrap",
    },
    {
      key: "customer_name",
      header: "Client / Tamu",
      sortable: true,
      cell: (item) => (
        <div className="text-xs space-y-0.5">
          <span className="font-semibold text-foreground block">{item.customer_name}</span>
          {item.phone_number ? (
            <span className="text-[11px] text-muted-foreground font-mono block">
              {item.phone_number}
            </span>
          ) : null}
        </div>
      ),
    },
    {
      key: "captain_name",
      header: "Nama Kapten",
      sortable: true,
      cell: (item) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-semibold text-foreground text-xs flex items-center gap-1.5">
            <SteeringWheel className="size-3.5 text-primary" />
            {item.captain_name}
          </span>
          {item.crew_count && item.crew_count > 1 ? (
            <Badge
              variant="outline"
              size="sm"
              title={item.co_captains ? `Tim Kapten: ${item.co_captains}` : undefined}
              className="border-primary/40 bg-primary/10 text-primary font-semibold"
            >
              Tim {item.crew_count}
            </Badge>
          ) : null}
        </div>
      ),
    },
    {
      key: "package_name",
      header: "Paket Wisata",
      sortable: true,
      cell: (item) => <span className="text-xs text-muted-foreground">{item.package_name || "-"}</span>,
    },
    {
      key: "fleet_unit",
      header: "Unit Jetski",
      sortable: true,
      cell: (item) => (
        <span className="text-xs font-mono font-medium text-foreground">
          {item.fleet_unit || "-"}
        </span>
      ),
    },
    {
      key: "duration_minutes",
      header: "Durasi",
      accessorKey: "duration_minutes",
      sortable: true,
      align: "center",
      className: "text-center",
      cell: (item) => (
        <span className="font-mono text-xs text-foreground font-medium">
          {item.duration_minutes || 0} Mnt
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      accessorKey: "status",
      sortable: true,
      align: "center",
      className: "text-center",
      cell: (item) => <StatusBadge status={item.status} />,
    },
  ]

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
              onClick={() =>
                loadData(startDate, endDate, selectedCaptainFilter, true)
              }
              disabled={isLoading}
              className="gap-1.5"
            >
              <ArrowClockwise
                className={cn("size-4", isLoading && "animate-spin")}
              />
              Segarkan
            </Button>
            <Button
              onClick={handleExportExcel}
              variant="outline"
              size="sm"
              disabled={isLoading || !report}
              className="gap-1.5"
            >
              <FileXls className="size-4 text-emerald-600 dark:text-emerald-400" />{" "}
              Export Excel
            </Button>
            <Button
              onClick={handlePrintReport}
              variant="outline"
              size="sm"
              disabled={isLoading || !report}
              className="gap-1.5"
            >
              <Printer className="size-4" /> Cetak Laporan
            </Button>
          </>
        }
      >
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">
            Reporting & Operasional
          </span>
        </div>
        <h1 className="text-2xl font-bold font-heading tracking-tight text-foreground md:text-3xl mt-1 flex items-center gap-2.5">
          <SteeringWheel className="size-7 text-primary" />
          Laporan Kinerja Kapten Jetski
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Pantau rekapitulasi jumlah tamu/client yang ditangani dan log penugasan
          operasional kapten armada Jetski.
        </p>
      </PageHeader>

      {error ? (
        <Alert variant="destructive">
          <WarningCircle className="size-5" weight="fill" />
          <AlertTitle>Gagal Memuat Laporan</AlertTitle>
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      ) : null}

      {/* KPI Cards */}
      <MetricCardGrid cols={4}>
        <MetricCard
          title="Total Client Ditangani"
          value={`${report?.total_clients_handled ?? 0} Orang`}
          description="Total client didampingi kapten jetski"
          tone="emerald"
          icon={<Users className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Total Sesi Operasi"
          value={`${report?.total_sessions_count ?? 0} Sesi`}
          description="Total keberangkatan jetski"
          tone="blue"
          icon={<Clock className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Kapten Teraktif"
          value={report?.most_active_captain || "-"}
          description={
            report?.most_active_captain
              ? `${report.most_active_captain_count || 0} client ditangani`
              : "Belum ada sesi"
          }
          tone="amber"
          icon={<SteeringWheel className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
        <MetricCard
          title="Kapten Aktif Bertugas"
          value={`${report?.active_captains_count ?? 0} Personil`}
          description="Kru kapten armada jetski"
          tone="purple"
          icon={<IdentificationBadge className="size-5" weight="duotone" />}
          isLoading={isLoading}
        />
      </MetricCardGrid>

      {/* Tabs Navigasi: Rekap Kinerja Berjenjang (Gambar 2), Peringkat Ringkas, & Log Seluruh Sesi */}
      <Tabs
        value={activeTab}
        onValueChange={(val) => setActiveTab(val as "GROUPED" | "SUMMARY" | "DETAILS")}
        className="space-y-4"
      >
        <div className="overflow-x-auto pb-1">
          <TabsList className="bg-muted/70 p-1 rounded-xl h-auto flex gap-1 min-w-max border border-border/60">
            <TabsTrigger
              value="GROUPED"
              className="gap-2 py-2 px-3 text-xs sm:text-sm font-semibold rounded-lg data-[state=active]:bg-orange-500 data-[state=active]:text-white data-[state=active]:shadow-xs transition-all cursor-pointer"
            >
              <Sparkle className="size-4" weight="bold" />
              <span>Rekap Kinerja Berjenjang ({report?.captain_summaries?.length ?? 0} Kapten)</span>
            </TabsTrigger>

            <TabsTrigger
              value="SUMMARY"
              className="gap-2 py-2 px-3 text-xs sm:text-sm font-semibold rounded-lg data-[state=active]:bg-orange-500 data-[state=active]:text-white data-[state=active]:shadow-xs transition-all cursor-pointer"
            >
              <Trophy className="size-4" weight="bold" />
              <span>Peringkat Ringkas ({report?.captain_summaries?.length ?? 0})</span>
            </TabsTrigger>

            <TabsTrigger
              value="DETAILS"
              className="gap-2 py-2 px-3 text-xs sm:text-sm font-semibold rounded-lg data-[state=active]:bg-orange-500 data-[state=active]:text-white data-[state=active]:shadow-xs transition-all cursor-pointer"
            >
              <FileText className="size-4" weight="bold" />
              <span>Log Rincian Sesi ({report?.duty_details?.length ?? 0})</span>
            </TabsTrigger>
          </TabsList>
        </div>

        {/* TAB 1: REKAP KINERJA BERJENJANG (FORMAT GAMBAR 2) */}
        <TabsContent value="GROUPED" className="space-y-4 mt-0">
          <DataTable
            title="Rekapitulasi Kinerja dan Detail Penugasan Kapten Jetski"
            description="Detail penanganan tamu, paket, dan sesi per kapten jetski beserta subtotal akumulasinya."
            lastUpdated={lastUpdated}
            icon={<SteeringWheel className="size-5 text-orange-500" />}
            data={groupedReportRows}
            columns={groupedColumns}
            isLoading={isLoading}
            rowClassName={getGroupedRowClassName}
            showDateFilter
            startDate={startDate}
            endDate={endDate}
            startDateLabel="Dari Tanggal"
            endDateLabel="Sampai Tanggal"
            onDateRangeChange={handleDateRangeChange}
            filters={captainFilters}
            onResetFilters={handleResetFilters}
            searchPlaceholder="Cari kapten, tamu, atau paket..."
            searchableKey={(item) =>
              `${item.captain_name || ""} ${item.customer_name || ""} ${item.package_name || ""}`
            }
            getRowKey={(item) => item.id}
            pageSize={100}
            emptyTitle="Tidak Ada Kinerja Kapten"
            emptyDescription="Tidak ada data sesi operasional kapten jetski yang tercatat pada rentang tanggal yang dipilih."
          />
        </TabsContent>

        {/* TAB 2: PERINGKAT RINGKAS (FORMAT GAMBAR 1) */}
        <TabsContent value="SUMMARY" className="space-y-4 mt-0">
          <DataTable
            title="Peringkat Ringkas Kinerja Kapten Jetski"
            description="Peringkat dan rangkuman jumlah client yang ditangani oleh masing-masing kapten armada Jetski."
            lastUpdated={lastUpdated}
            icon={<Trophy className="size-5 text-orange-500" />}
            data={report?.captain_summaries ?? []}
            columns={summaryColumns}
            isLoading={isLoading}
            showDateFilter
            startDate={startDate}
            endDate={endDate}
            startDateLabel="Dari Tanggal"
            endDateLabel="Sampai Tanggal"
            onDateRangeChange={handleDateRangeChange}
            filters={captainFilters}
            onResetFilters={handleResetFilters}
            searchPlaceholder="Cari nama kapten jetski..."
            searchableKey={(item) => item.captain_name}
            getRowKey={(item, idx) => `${item.captain_id}_${idx}`}
            emptyTitle="Tidak Ada Kinerja Kapten"
            emptyDescription="Tidak ada data sesi operasional kapten jetski yang tercatat pada rentang tanggal yang dipilih."
          />
        </TabsContent>

        {/* TAB 3: LOG RINCIAN SESI OPERASI */}
        <TabsContent value="DETAILS" className="space-y-4 mt-0">
          <DataTable
            title="Rincian Sesi Operasi Jetski per Booking"
            description="Log detail setiap sesi operasional jetski yang mendampingi client."
            lastUpdated={lastUpdated}
            icon={<FileText className="size-5 text-orange-500" />}
            data={report?.duty_details ?? []}
            columns={detailColumns}
            isLoading={isLoading}
            showDateFilter
            startDate={startDate}
            endDate={endDate}
            startDateLabel="Dari Tanggal"
            endDateLabel="Sampai Tanggal"
            onDateRangeChange={handleDateRangeChange}
            filters={captainFilters}
            onResetFilters={handleResetFilters}
            searchPlaceholder="Cari no operasi, booking, nama client, kapten, armada..."
            searchableKey={(item) =>
              `${item.operation_number} ${item.booking_number} ${item.customer_name} ${item.captain_name} ${item.fleet_unit} ${item.package_name}`
            }
            getRowKey={(item, idx) => `${item.duty_id || item.operation_number}_${idx}`}
            emptyTitle="Tidak Ada Sesi Operasi"
            emptyDescription="Tidak ada penugasan operasional kapten jetski tercatat pada periode atau filter yang dipilih."
          />
        </TabsContent>
      </Tabs>
    </div>
  )
}
