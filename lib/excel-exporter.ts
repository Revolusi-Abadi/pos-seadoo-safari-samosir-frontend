import * as XLSX from "xlsx"
import { formatWibDate, formatWibTime } from "@/lib/utils"

export interface ExcelKPI {
  label: string
  value: string | number
  description?: string
}

export interface ExcelSheetData {
  sheetName: string
  title?: string
  subtitle?: string
  kpis?: ExcelKPI[]
  headers: string[]
  rows: (string | number | null | undefined)[][]
}

export interface ExportExcelOptions {
  filename: string
  title: string
  subtitle?: string
  period?: { start: string; end: string }
  kpis?: ExcelKPI[]
  sheets?: ExcelSheetData[]
  // Shortcut jika hanya 1 sheet:
  headers?: string[]
  rows?: (string | number | null | undefined)[][]
  sheetName?: string
}

export function exportReportToExcel(options: ExportExcelOptions) {
  const wb = XLSX.utils.book_new()
  const printTimeStr = `${formatWibDate(new Date())} ${formatWibTime(new Date())} WIB`
  const periodStr = options.period
    ? `${formatWibDate(options.period.start)} s/d ${formatWibDate(options.period.end)}`
    : "Semua Periode"

  // 1. Jika disediakan multiple sheets
  if (options.sheets && options.sheets.length > 0) {
    options.sheets.forEach((sheet) => {
      const wsData: (string | number)[][] = []

      // Header Metadata
      wsData.push(["SEADOO SAFARI SAMOSIR - LAPORAN BISNIS & OPERASIONAL"])
      wsData.push([sheet.title || options.title])
      if (sheet.subtitle || options.subtitle) {
        wsData.push([sheet.subtitle || options.subtitle || ""])
      }
      wsData.push([`Periode: ${periodStr}`, `Dicetak Pada: ${printTimeStr}`])
      wsData.push([]) // baris kosong

      // KPIs jika ada
      const activeKpis = sheet.kpis || (wsData.length <= 5 ? options.kpis : undefined)
      if (activeKpis && activeKpis.length > 0) {
        wsData.push(["--- RINGKASAN EKSEKUTIF / METRIK UTAMA ---"])
        activeKpis.forEach((kpi) => {
          wsData.push([kpi.label, kpi.value, kpi.description || ""])
        })
        wsData.push([]) // baris kosong
      }

      // Tabel Data
      wsData.push(sheet.headers)
      sheet.rows.forEach((row) => {
        wsData.push(row.map((cell) => (cell === null || cell === undefined ? "-" : cell)))
      })

      const ws = XLSX.utils.aoa_to_sheet(wsData)
      autoFitColumns(ws, wsData)
      XLSX.utils.book_append_sheet(wb, ws, sanitizeSheetName(sheet.sheetName))
    })
  } else if (options.headers && options.rows) {
    // 2. Single sheet shortcut
    const wsData: (string | number)[][] = []

    // Header Metadata
    wsData.push(["SEADOO SAFARI SAMOSIR - LAPORAN BISNIS & OPERASIONAL"])
    wsData.push([options.title])
    if (options.subtitle) {
      wsData.push([options.subtitle])
    }
    wsData.push([`Periode: ${periodStr}`, `Dicetak Pada: ${printTimeStr}`])
    wsData.push([]) // baris kosong

    // KPIs jika ada
    if (options.kpis && options.kpis.length > 0) {
      wsData.push(["--- RINGKASAN EKSEKUTIF / METRIK UTAMA ---"])
      options.kpis.forEach((kpi) => {
        wsData.push([kpi.label, kpi.value, kpi.description || ""])
      })
      wsData.push([]) // baris kosong
    }

    // Tabel Data
    wsData.push(options.headers)
    options.rows.forEach((row) => {
      wsData.push(row.map((cell) => (cell === null || cell === undefined ? "-" : cell)))
    })

    const ws = XLSX.utils.aoa_to_sheet(wsData)
    autoFitColumns(ws, wsData)
    XLSX.utils.book_append_sheet(wb, ws, sanitizeSheetName(options.sheetName || "Laporan"))
  }

  // Tulis file dan download ke browser
  const finalFilename = options.filename.endsWith(".xlsx") ? options.filename : `${options.filename}.xlsx`
  XLSX.writeFile(wb, finalFilename)
}

function sanitizeSheetName(name: string): string {
  // Nama sheet di Excel maksimal 31 karakter dan tidak boleh mengandung karakter khusus tertentu
  return name.replace(/[\\/*?:[\]]/g, "").substring(0, 31) || "Sheet1"
}

function autoFitColumns(ws: XLSX.WorkSheet, data: (string | number)[][]) {
  const colWidths: number[] = []

  data.forEach((row) => {
    row.forEach((cell, colIndex) => {
      const cellLen = cell ? String(cell).length : 0
      if (!colWidths[colIndex] || cellLen > colWidths[colIndex]) {
        colWidths[colIndex] = cellLen
      }
    })
  })

  ws["!cols"] = colWidths.map((len) => ({
    wch: Math.min(Math.max(len + 3, 12), 50), // Min 12, Max 50 karakter
  }))
}
