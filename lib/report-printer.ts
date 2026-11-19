import { formatWibDate, formatWibTime } from "@/lib/utils"

export interface ReportKPI {
  label: string
  value: string | number
  description?: string
}

export interface ReportSection {
  title?: string
  headers: string[]
  rows: (string | number)[][]
  alignments?: ("left" | "center" | "right")[]
}

export interface PrintReportOptions {
  title: string
  subtitle?: string
  period?: { start: string; end: string }
  orientation?: "portrait" | "landscape"
  kpis?: ReportKPI[]
  sections?: ReportSection[]
  summaryNotes?: string[]
}

export function printReportDocument(options: PrintReportOptions) {
  const newWindow = window.open("", "_blank")
  if (!newWindow) {
    alert("Pop-up browser diblokir. Harap izinkan pop-up untuk mencetak laporan.")
    return
  }

  const printTimeStr = `${formatWibDate(new Date())} ${formatWibTime(new Date())} WIB`
  const periodStr = options.period
    ? `${formatWibDate(options.period.start)} s/d ${formatWibDate(options.period.end)}`
    : "Semua Periode"

  const htmlContent = `
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>${options.title} - Seadoo Safari Samosir</title>
  <style>
    @page {
      size: A4 ${options.orientation || "portrait"};
      margin: 15mm 12mm 15mm 12mm;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    }
    body {
      background-color: #fff;
      color: #111;
      padding: 24px;
      font-size: 11px;
      line-height: 1.4;
    }
    /* Header Kop */
    .header {
      border-bottom: 2px solid #000;
      padding-bottom: 12px;
      margin-bottom: 16px;
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
    }
    .header-left h1 {
      font-size: 18px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      color: #000;
    }
    .header-left h2 {
      font-size: 14px;
      font-weight: 700;
      color: #d97706;
      margin-top: 2px;
    }
    .header-left p {
      font-size: 10px;
      color: #555;
      margin-top: 2px;
    }
    .header-right {
      text-align: right;
      font-size: 10px;
      color: #444;
    }
    .header-right .badge {
      display: inline-block;
      padding: 3px 8px;
      background-color: #f3f4f6;
      border: 1px solid #d1d5db;
      border-radius: 4px;
      font-weight: 600;
      margin-bottom: 4px;
    }
    /* KPI Grid */
    .kpi-container {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(130px, 1fr));
      gap: 8px;
      margin-bottom: 16px;
    }
    .kpi-card {
      border: 1px solid #e5e7eb;
      background-color: #f9fafb;
      padding: 8px 10px;
      border-radius: 4px;
    }
    .kpi-label {
      font-size: 9px;
      text-transform: uppercase;
      font-weight: 600;
      color: #6b7280;
    }
    .kpi-value {
      font-size: 14px;
      font-weight: 700;
      color: #111827;
      margin-top: 2px;
    }
    .kpi-desc {
      font-size: 8.5px;
      color: #9ca3af;
      margin-top: 1px;
    }
    /* Section & Table */
    .section-title {
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      margin-top: 16px;
      margin-bottom: 6px;
      color: #1f2937;
      border-left: 3px solid #f97316;
      padding-left: 6px;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 14px;
      font-size: 10px;
    }
    th {
      background-color: #f3f4f6;
      color: #374151;
      font-weight: 700;
      text-align: left;
      padding: 6px 8px;
      border: 1px solid #d1d5db;
    }
    td {
      padding: 5px 8px;
      border: 1px solid #e5e7eb;
      color: #1f2937;
    }
    tr:nth-child(even) td {
      background-color: #fafafa;
    }
    .align-left { text-align: left; }
    .align-center { text-align: center; }
    .align-right { text-align: right; font-family: monospace, sans-serif; }
    tr.subtotal-row td {
      background-color: #f3f4f6 !important;
      font-weight: 700 !important;
      border-top: 1px solid #9ca3af;
      border-bottom: 1.5px solid #6b7280;
    }
    tr.grandtotal-row td {
      background-color: #e5e7eb !important;
      font-weight: 800 !important;
      font-size: 11px;
      border-top: 2px solid #374151;
      border-bottom: 2px solid #374151;
    }
    
    /* Notes & Footer */
    .notes-box {
      border: 1px dashed #d1d5db;
      background-color: #fefce8;
      padding: 8px 10px;
      border-radius: 4px;
      font-size: 9.5px;
      margin-top: 10px;
      margin-bottom: 20px;
    }
    .signatures {
      display: flex;
      justify-content: space-between;
      margin-top: 32px;
      page-break-inside: avoid;
    }
    .sig-block {
      text-align: center;
      width: 180px;
    }
    .sig-line {
      margin-top: 50px;
      border-top: 1px solid #333;
      padding-top: 4px;
      font-weight: 600;
      font-size: 10px;
    }
    .sig-role {
      font-size: 9px;
      color: #666;
    }
    @media print {
      body {
        padding: 0;
      }
      .no-print {
        display: none !important;
      }
    }
  </style>
</head>
<body>
  <div class="no-print" style="margin-bottom: 16px; padding: 8px 12px; background: #fffbeb; border: 1px solid #fde68a; border-radius: 6px; display: flex; justify-content: space-between; align-items: center;">
    <span style="font-weight: 600; color: #b45309;">Pratinjau Dokumen Cetak</span>
    <button onclick="window.print()" style="padding: 6px 14px; background: #f97316; color: #fff; border: none; border-radius: 4px; font-weight: bold; cursor: pointer;">Cetak Sekarang</button>
  </div>

  <div class="header">
    <div class="header-left">
      <h1>PT. SEADOO SAFARI SAMOSIR</h1>
      <h2>${options.title}</h2>
      ${options.subtitle ? `<p>${options.subtitle}</p>` : ""}
    </div>
    <div class="header-right">
      <div class="badge">Periode: ${periodStr}</div>
      <p>Dicetak: ${printTimeStr}</p>
    </div>
  </div>

  ${
    options.kpis && options.kpis.length > 0
      ? `
  <div class="kpi-container">
    ${options.kpis
      .map(
        (kpi) => `
      <div class="kpi-card">
        <div class="kpi-label">${kpi.label}</div>
        <div class="kpi-value">${kpi.value}</div>
        ${kpi.description ? `<div class="kpi-desc">${kpi.description}</div>` : ""}
      </div>
    `
      )
      .join("")}
  </div>
  `
      : ""
  }

  ${
    options.sections && options.sections.length > 0
      ? options.sections
          .map(
            (sec) => `
    ${sec.title ? `<div class="section-title">${sec.title}</div>` : ""}
    <table>
      <thead>
        <tr>
          ${sec.headers
            .map(
              (h, idx) => `
            <th class="align-${sec.alignments?.[idx] || "left"}">${h}</th>
          `
            )
            .join("")}
        </tr>
      </thead>
      <tbody>
        ${
          sec.rows.length === 0
            ? `<tr><td colspan="${sec.headers.length}" class="align-center" style="color: #9ca3af; padding: 12px;">Tidak ada data yang tersedia.</td></tr>`
            : sec.rows
                .map((row) => {
                  const isSubtotal = row.some((c) => typeof c === "string" && (c.startsWith("Subtotal") || c.includes("Subtotal")))
                  const isGrandTotal = row.some((c) => typeof c === "string" && (c.includes("TOTAL KESELURUHAN") || c.includes("Grand Total")))
                  const rowClass = isGrandTotal ? "grandtotal-row" : isSubtotal ? "subtotal-row" : ""
                  return `
            <tr class="${rowClass}">
              ${row
                .map(
                  (cell, cIdx) => `
                <td class="align-${sec.alignments?.[cIdx] || "left"}">${cell ?? "-"}</td>
              `
                )
                .join("")}
            </tr>
          `
                })
                .join("")
        }
      </tbody>
    </table>
  `
          )
          .join("")
      : ""
  }

  ${
    options.summaryNotes && options.summaryNotes.length > 0
      ? `
  <div class="notes-box">
    <strong>Catatan / Ringkasan:</strong>
    <ul style="margin-left: 16px; margin-top: 4px;">
      ${options.summaryNotes.map((n) => `<li>${n}</li>`).join("")}
    </ul>
  </div>
  `
      : ""
  }

  <div class="signatures">
    <div class="sig-block">
      <div>Dibuat Oleh,</div>
      <div class="sig-line">Accounting</div>
      <div class="sig-role">Seadoo Safari Samosir</div>
    </div>
    <div class="sig-block">
      <div>Disetujui & Diketahui,</div>
      <div class="sig-line">General Manager</div>
      <div class="sig-role">Seadoo Safari Samosir</div>
    </div>
  </div>

  <script>
    window.onload = function() {
      setTimeout(function() {
        window.print();
      }, 400);
    };
  </script>
</body>
</html>
  `

  newWindow.document.open()
  newWindow.document.write(htmlContent)
  newWindow.document.close()
}
