"use client"

import { ChartBar, Drop, Gauge, Money } from "@phosphor-icons/react"
import { useEffect, useState } from "react"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ApiError, apiGet } from "@/lib/api-client"
import { sectionCardClass, sectionHeroClass } from "@/lib/ui-style"

type ReportData = Record<string, unknown> | unknown[]

type ReportDefinition = {
  title: string
  description: string
  path: string
  icon: typeof ChartBar
}

const reports: ReportDefinition[] = [
  { title: "Ringkasan Eksekutif", description: "KPI operasional saat ini", path: "/backoffice/reports/dashboard", icon: ChartBar },
  { title: "Pendapatan", description: "Ringkasan revenue dan pembayaran", path: "/backoffice/reports/revenue", icon: Money },
  { title: "Utilisasi Jetski", description: "Penggunaan unit rental", path: "/backoffice/reports/utilization", icon: Gauge },
  { title: "Konsumsi BBM", description: "Pemakaian bahan bakar armada", path: "/backoffice/reports/fuel", icon: Drop },
]

function reportPreview(data: ReportData) {
  if (Array.isArray(data)) return `${data.length} data tersedia`
  return Object.entries(data).slice(0, 4).map(([key, value]) => `${key.replace(/_/g, " ")}: ${String(value)}`)
}

export default function ReportsPage() {
  const [data, setData] = useState<Record<string, ReportData>>({})
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all(reports.map(async (report) => [report.path, await apiGet<ReportData>(report.path)] as const))
      .then((entries) => setData(Object.fromEntries(entries)))
      .catch((requestError) => setError(requestError instanceof ApiError ? requestError.message : "Gagal memuat laporan."))
  }, [])

  return (
    <div className="space-y-5">
      <div className={sectionHeroClass}>
        <p className="text-xs font-semibold tracking-[0.16em] text-orange-500">EXECUTIVE REPORTS</p>
        <h1 className="mt-2 font-heading text-4xl font-semibold text-foreground">Laporan Operasional</h1>
        <p className="text-muted-foreground">Pantau performa bisnis, armada, dan penggunaan bahan bakar.</p>
      </div>

      {error ? <p className="rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-700">{error}</p> : null}

      <div className="grid gap-4 md:grid-cols-2">
        {reports.map((report) => {
          const Icon = report.icon
          const preview = data[report.path]
          const summary = preview ? reportPreview(preview) : null
          return (
            <Card key={report.path} className={sectionCardClass}>
              <CardHeader className="flex flex-row items-start gap-3">
                <div className="flex size-9 items-center justify-center rounded-lg bg-orange-500/10 text-orange-600"><Icon className="size-5" /></div>
                <div><CardTitle>{report.title}</CardTitle><p className="mt-1 text-sm text-muted-foreground">{report.description}</p></div>
              </CardHeader>
              <CardContent>
                {!summary ? <p className="text-sm text-muted-foreground">Memuat laporan...</p> : Array.isArray(summary) ? (
                  <dl className="grid gap-2 text-sm">{summary.map((line) => <div key={line} className="rounded-md bg-muted/50 px-3 py-2 text-muted-foreground">{line}</div>)}</dl>
                ) : <p className="rounded-md bg-muted/50 px-3 py-2 text-sm text-muted-foreground">{summary}</p>}
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
