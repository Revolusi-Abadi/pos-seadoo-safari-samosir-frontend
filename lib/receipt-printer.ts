import { formatRupiah, formatWibDateTime } from "@/lib/utils"

export type PaperProfile = "76mm" | "58mm" | "80mm"

export interface ReceiptItem {
  name: string
  category?: "JETSKI" | "PARASAILING" | "DRONE_JETSKI" | "DRONE_PARASAILING" | "DRONE" | string
  categoryLabel?: string
  qty: number
  price: number
  total: number
}

export interface ReceiptPaymentHistoryItem {
  paymentNumber?: string
  paymentType: "DP" | "PELUNASAN" | "FULL" | "SPLIT" | string
  category?: "DP" | "PELUNASAN" | string
  paymentMethodName: string
  paymentDate: string | Date
  amount: number
  referenceNumber?: string
}

export interface ReceiptData {
  receiptNumber: string
  bookingNumber: string
  customerName: string
  phoneNumber?: string
  transactionDate: string | Date
  cashierName?: string
  items: ReceiptItem[]
  subtotal: number
  discountAmount?: number
  additionalFee?: number
  additionalFeeNote?: string
  grandTotal: number
  paymentHistory?: ReceiptPaymentHistoryItem[]
  paidAmountThisTime: number
  paymentMethodName: string
  paymentType?: "DP" | "FULL" | "CUSTOM" | string
  totalPaidSoFar: number
  remainingBalance: number
  outletName?: string
  outletPhone?: string
  notes?: string
}

/**
 * Membuka jendela dialog print browser yang langsung terhubung ke driver OS / Windows Print Spooler.
 * Dikalibrasi presisi untuk Epson TM-U220 (Dot Matrix 76mm / 63.5mm printable area) agar tidak buram dan tidak terpotong.
 */
export function printThermalReceiptWeb(data: ReceiptData, paperProfile: PaperProfile = "76mm") {
  // Area cetak fisik: Epson TM-U220 = 63.5mm (40 CPL), Thermal 80mm = 72mm (48 CPL), Thermal 58mm = 48mm (32 CPL)
  let widthCss = "63.5mm"
  if (paperProfile === "80mm") widthCss = "72mm"
  if (paperProfile === "58mm") widthCss = "48mm"

  const newWindow = window.open("", "_blank", "width=420,height=650")
  if (!newWindow) {
    alert("Pop-up browser diblokir. Harap izinkan pop-up untuk mencetak struk.")
    return
  }

  const dateFormatted = formatWibDateTime(data.transactionDate)
  const isLunas = data.remainingBalance <= 0

  const html = `
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <title>Struk - ${data.receiptNumber || data.bookingNumber}</title>
  <style>
    @page {
      size: auto;
      margin: 0mm !important;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      -webkit-font-smoothing: none !important;
      -moz-osx-font-smoothing: unset !important;
      font-smooth: never !important;
      text-rendering: optimizeSpeed !important;
      image-rendering: pixelated !important;
    }
    html, body {
      background-color: #fff !important;
      color: #000000 !important;
      width: ${widthCss};
      max-width: ${widthCss};
      margin: 0 auto;
      padding: 1mm 1.5mm;
      font-family: 'Lucida Console', 'Courier New', Courier, Monaco, monospace !important;
      font-size: 10.5px;
      font-weight: 700 !important;
      line-height: 1.25;
      letter-spacing: -0.15px;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    .text-center { text-align: center; }
    .text-right { text-align: right; }
    .text-left { text-align: left; }
    .font-bold { font-weight: 800 !important; }
    .divider {
      border-top: 1px dashed #000;
      margin: 4px 0;
    }
    .double-divider {
      border-top: 2px solid #000;
      margin: 5px 0;
    }
    .header h1 {
      font-size: 12px;
      font-weight: 800 !important;
      text-transform: uppercase;
      letter-spacing: 0.2px;
      margin-bottom: 1px;
    }
    .header p {
      font-size: 9.5px;
      font-weight: 700;
      line-height: 1.2;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
    }
    .meta-table td, .summary-table td {
      padding: 1px 0;
      vertical-align: top;
      font-size: 10px;
      font-weight: 700;
      overflow: hidden;
      white-space: nowrap;
    }
    .meta-table td.label-col { width: 34%; }
    .meta-table td.val-col { width: 66%; text-align: right; }
    .summary-table td.label-col { width: 48%; }
    .summary-table td.val-col { width: 52%; text-align: right; }

    .item-row {
      margin-bottom: 3px;
    }
    .item-name {
      font-weight: 800 !important;
      font-size: 10.5px;
      line-height: 1.2;
      word-break: break-word;
    }
    .item-calc {
      display: flex;
      justify-content: space-between;
      font-size: 10px;
      font-weight: 700;
      margin-top: 1px;
    }
    .status-badge {
      display: inline-block;
      padding: 2px 4px;
      margin-top: 3px;
      border: 1px solid #000;
      font-weight: 800 !important;
      font-size: 10px;
      text-align: center;
    }
    .no-print {
      margin-bottom: 8px;
      padding: 6px;
      background: #f0f0f0;
      text-align: center;
      border-radius: 4px;
    }
    @media print {
      .no-print { display: none !important; }
      body { width: 100%; padding: 0 1mm; }
    }
  </style>
</head>
<body>
  <div class="no-print">
    <button onclick="window.print()" style="padding: 6px 14px; font-weight: bold; cursor: pointer; border-radius: 4px; border: 1px solid #999; background: #fff;">
      🖨️ Cetak Struk
    </button>
  </div>

  <div class="header text-center">
    <h1>${data.outletName || "SEADOO SAFARI SAMOSIR"}</h1>
    <p>Danau Toba, Sumatera Utara</p>
    <p>WA/Call: ${data.outletPhone || "+6282369595172"}</p>
  </div>

  <div class="divider"></div>

  <table class="meta-table">
    <tr>
      <td class="label-col">No. Struk</td>
      <td class="val-col font-bold">${data.receiptNumber || "-"}</td>
    </tr>
    <tr>
      <td class="label-col">No. Booking</td>
      <td class="val-col font-bold">${data.bookingNumber}</td>
    </tr>
    <tr>
      <td class="label-col">Waktu</td>
      <td class="val-col">${dateFormatted}</td>
    </tr>
    <tr>
      <td class="label-col">Tamu</td>
      <td class="val-col font-bold">${data.customerName}</td>
    </tr>
    ${
      data.phoneNumber
        ? `
    <tr>
      <td class="label-col">No. HP</td>
      <td class="val-col">${data.phoneNumber}</td>
    </tr>
    `
        : ""
    }
    ${
      data.cashierName
        ? `
    <tr>
      <td class="label-col">Kasir</td>
      <td class="val-col">${data.cashierName}</td>
    </tr>
    `
        : ""
    }
  </table>

  <div class="divider"></div>

  <!-- DAFTAR ITEM -->
  <div class="item-list">
    ${data.items
      .map(
        (it) => `
      <div class="item-row">
        <div class="item-name">${it.name}</div>
        <div class="item-calc">
          <span>${it.qty} x ${formatRupiah(it.price)}</span>
          <span class="font-bold">${formatRupiah(it.total)}</span>
        </div>
      </div>
    `
      )
      .join("")}
  </div>

  <div class="divider"></div>

  <table class="summary-table">
    <tr>
      <td class="label-col">Subtotal</td>
      <td class="val-col font-bold">${formatRupiah(data.subtotal)}</td>
    </tr>
    ${
      (data.discountAmount || 0) > 0
        ? `
    <tr>
      <td class="label-col">Diskon</td>
      <td class="val-col">- ${formatRupiah(data.discountAmount || 0)}</td>
    </tr>
    `
        : ""
    }
    ${
      (data.additionalFee || 0) > 0
        ? `
    <tr>
      <td class="label-col">Biaya Lain</td>
      <td class="val-col">+ ${formatRupiah(data.additionalFee || 0)}</td>
    </tr>
    `
        : ""
    }
    <tr class="font-bold" style="border-top: 1px dotted #000;">
      <td class="label-col" style="padding-top: 2px;">TOTAL TAGIHAN</td>
      <td class="val-col" style="padding-top: 2px;">${formatRupiah(data.grandTotal)}</td>
    </tr>
  </table>

  <div class="divider"></div>

  ${
    data.paymentHistory && data.paymentHistory.length > 0
      ? (() => {
          const dpItems = data.paymentHistory.filter((p) => p.category === "DP")
          const pelunasanItems = data.paymentHistory.filter(
            (p) => p.category === "PELUNASAN" || (!p.category && p !== dpItems[0])
          )
          const otherItems = data.paymentHistory.filter(
            (p) => p.category !== "DP" && p.category !== "PELUNASAN"
          )

          let htmlOutput = `<div style="margin-bottom: 3px;">`

          if (dpItems.length > 0) {
            htmlOutput += `
            <div style="font-weight: 800; font-size: 9.5px; margin-bottom: 2px; text-transform: uppercase; border-bottom: 1px dotted #000; padding-bottom: 1px;">
              [ UANG MUKA (DP) ]
            </div>
            ${dpItems
              .map(
                (ph) => `
              <div style="margin-bottom: 3px; font-size: 9.5px; padding-top: 1px;">
                <div style="display: flex; justify-content: space-between; font-weight: 800;">
                  <span>${ph.paymentType.replace(" (DP)", "")}</span>
                  <span>${formatRupiah(ph.amount)}</span>
                </div>
                <div style="font-size: 9px; margin-top: 1px;">
                  ${ph.paymentMethodName} ${ph.paymentNumber ? `(${ph.paymentNumber})` : ""}
                </div>
              </div>
            `
              )
              .join("")}
            `
          }

          if (pelunasanItems.length > 0) {
            htmlOutput += `
            <div style="font-weight: 800; font-size: 9.5px; margin-top: 3px; margin-bottom: 2px; text-transform: uppercase; border-bottom: 1px dotted #000; padding-bottom: 1px;">
              [ PELUNASAN ]
            </div>
            ${pelunasanItems
              .map(
                (ph) => `
              <div style="margin-bottom: 3px; font-size: 9.5px; padding-top: 1px;">
                <div style="display: flex; justify-content: space-between; font-weight: 800;">
                  <span>${ph.paymentType.replace(" (Pelunasan)", "")}</span>
                  <span>${formatRupiah(ph.amount)}</span>
                </div>
                <div style="font-size: 9px; margin-top: 1px;">
                  ${ph.paymentMethodName} ${ph.paymentNumber ? `(${ph.paymentNumber})` : ""}
                </div>
              </div>
            `
              )
              .join("")}
            `
          }

          if (otherItems.length > 0 && dpItems.length === 0 && pelunasanItems.length === 0) {
            htmlOutput += `
            ${otherItems
              .map(
                (ph) => `
              <div style="margin-bottom: 3px; font-size: 9.5px;">
                <div style="display: flex; justify-content: space-between; font-weight: 800;">
                  <span>${ph.paymentType}</span>
                  <span>${formatRupiah(ph.amount)}</span>
                </div>
                <div style="font-size: 9px;">
                  ${ph.paymentMethodName}
                </div>
              </div>
            `
              )
              .join("")}
            `
          }

          htmlOutput += `</div><div class="divider" style="border-top: 1px dotted #000;"></div>`
          return htmlOutput
        })()
      : `
  <table class="summary-table">
    <tr>
      <td class="label-col">Metode Bayar</td>
      <td class="val-col font-bold">${data.paymentMethodName}</td>
    </tr>
    <tr>
      <td class="label-col">Bayar Ini</td>
      <td class="val-col font-bold">${formatRupiah(data.paidAmountThisTime)}</td>
    </tr>
  </table>
  `
  }

  <table class="summary-table">
    <tr>
      <td class="label-col font-bold">Total Masuk</td>
      <td class="val-col font-bold">${formatRupiah(data.totalPaidSoFar)}</td>
    </tr>
    <tr class="font-bold" style="border-top: 1px dotted #000;">
      <td class="label-col" style="padding-top: 2px;">Sisa Tagihan</td>
      <td class="val-col" style="padding-top: 2px;">${formatRupiah(data.remainingBalance)}</td>
    </tr>
  </table>

  <div class="text-center" style="margin-top: 6px;">
    <div class="status-badge">
      ${isLunas ? "*** STATUS: LUNAS 100% ***" : `*** DP TERBAYAR (SISA: ${formatRupiah(data.remainingBalance)}) ***`}
    </div>
  </div>

  ${
    data.notes
      ? `
  <div style="font-size: 9px; margin-top: 5px; text-align: center; font-style: italic;">
    Catatan: ${data.notes}
  </div>
  `
      : ""
  }

  <div class="double-divider"></div>

  <div class="text-center" style="font-size: 9px; margin-top: 3px;">
    <p class="font-bold">Terima Kasih Atas Kunjungan Anda!</p>
    <p>Selamat Menikmati Liburan di Samosir</p>
  </div>

  <script>
    window.onload = function() {
      setTimeout(function() {
        window.print();
      }, 300);
    };
  </script>
</body>
</html>
`

  newWindow.document.open()
  newWindow.document.write(html)
  newWindow.document.close()
}

/**
 * ESC/POS Binary Generator untuk Printer Dot Matrix (Epson TM-U220) & Thermal
 */
export class EscPosEncoder {
  private buffer: number[] = []

  // Inisialisasi printer
  init(): this {
    this.buffer.push(0x1b, 0x40) // ESC @
    return this
  }

  // Perataan Teks (0: Left, 1: Center, 2: Right)
  align(alignment: "left" | "center" | "right"): this {
    const val = alignment === "center" ? 1 : alignment === "right" ? 2 : 0
    this.buffer.push(0x1b, 0x61, val) // ESC a n
    return this
  }

  // Mode Huruf Tebal (Emphasized)
  bold(enable: boolean): this {
    this.buffer.push(0x1b, 0x45, enable ? 1 : 0) // ESC E n
    return this
  }

  // Mode Double Strike (Jarum memukul dua kali per titik untuk dot matrix sangat tebal & pekat)
  doubleStrike(enable: boolean): this {
    this.buffer.push(0x1b, 0x47, enable ? 1 : 0) // ESC G n
    return this
  }

  // Ukuran Font Thermal (Double Height/Width)
  size(doubleWidth: boolean = false, doubleHeight: boolean = false): this {
    let n = 0
    if (doubleWidth) n |= 0x20
    if (doubleHeight) n |= 0x01
    this.buffer.push(0x1d, 0x21, n) // GS ! n
    return this
  }

  // Tulis Teks String (ASCII / Latin1)
  text(str: string): this {
    for (let i = 0; i < str.length; i++) {
      const code = str.charCodeAt(i)
      this.buffer.push(code < 128 ? code : 0x20) // Fallback non-ascii to space
    }
    return this
  }

  // Tulis Baris Teks Baru
  line(str: string = ""): this {
    if (str) this.text(str)
    this.buffer.push(0x0a) // LF
    return this
  }

  // Baris Dua Kolom Kiri & Kanan Rata (e.g. Total ........... Rp 100.000)
  twoColumn(left: string, right: string, maxChars: number = 40): this {
    const spaceCount = Math.max(1, maxChars - left.length - right.length)
    const lineStr = left + " ".repeat(spaceCount) + right
    return this.line(lineStr)
  }

  // Garis Pembatas
  divider(char: string = "-", maxChars: number = 40): this {
    return this.line(char.repeat(maxChars))
  }

  // Feed Baris
  feed(lines: number = 4): this {
    for (let i = 0; i < lines; i++) {
      this.buffer.push(0x0a)
    }
    return this
  }

  // Cut Paper (Thermal / Model with Auto-cutter)
  cut(): this {
    this.buffer.push(0x1d, 0x56, 0x42, 0x00) // GS V 'B' 0
    return this
  }

  getBytes(): Uint8Array {
    return new Uint8Array(this.buffer)
  }
}

export interface EscPosOptions {
  maxChars?: number
  isDotMatrix?: boolean
  autoCut?: boolean
}

/**
 * Helper untuk menyusun data biner ESC/POS dari ReceiptData
 * Mendukung profil Epson TM-U220 (Dot Matrix 40 CPL dengan Double-Strike) dan Thermal 58mm/80mm
 */
export function buildEscPosReceiptBuffer(
  data: ReceiptData,
  options?: number | EscPosOptions
): Uint8Array {
  let maxChars = 40
  let isDotMatrix = false
  let autoCut = true

  if (typeof options === "number") {
    maxChars = options
  } else if (options) {
    maxChars = options.maxChars ?? (options.isDotMatrix ? 40 : 32)
    isDotMatrix = options.isDotMatrix ?? false
    autoCut = options.autoCut ?? !isDotMatrix
  }

  const isLunas = data.remainingBalance <= 0
  const dateFormatted = formatWibDateTime(data.transactionDate)

  const enc = new EscPosEncoder()
  enc.init()

  if (isDotMatrix) {
    enc.doubleStrike(true) // Aktifkan pukulan ganda agar pita hitam pekat
  }

  // Header
  enc.align("center").bold(true)
  if (!isDotMatrix) {
    enc.size(true, false)
  }
  enc.line(data.outletName || "SEADOO SAFARI SAMOSIR")
  if (!isDotMatrix) {
    enc.size(false, false)
  }
  enc.bold(false)
  enc.line("Danau Toba, Sumatera Utara")
  enc.line(`WA/Call: ${data.outletPhone || "+6282369595172"}`)
  enc.divider("=", maxChars)

  // Meta Info
  enc.align("left")
  enc.twoColumn("No. Struk", data.receiptNumber || "-", maxChars)
  enc.twoColumn("No. Booking", data.bookingNumber, maxChars)
  enc.twoColumn("Waktu", dateFormatted.replace(" WIB", ""), maxChars)
  enc.twoColumn("Tamu", data.customerName, maxChars)
  if (data.cashierName) {
    enc.twoColumn("Kasir", data.cashierName, maxChars)
  }
  enc.divider("-", maxChars)

  // Items
  for (const item of data.items) {
    enc.bold(true).line(item.name).bold(false)
    enc.twoColumn(` ${item.qty}x ${formatRupiah(item.price)}`, formatRupiah(item.total), maxChars)
  }
  enc.divider("-", maxChars)

  // Subtotal & Disc
  enc.twoColumn("Subtotal", formatRupiah(data.subtotal), maxChars)
  if ((data.discountAmount || 0) > 0) {
    enc.twoColumn("Diskon", `-${formatRupiah(data.discountAmount || 0)}`, maxChars)
  }
  if ((data.additionalFee || 0) > 0) {
    enc.twoColumn("Biaya Lain", `+${formatRupiah(data.additionalFee || 0)}`, maxChars)
  }
  enc.bold(true).twoColumn("TOTAL TAGIHAN", formatRupiah(data.grandTotal), maxChars).bold(false)
  enc.divider("-", maxChars)

  // Payment Breakdown
  if (data.paymentHistory && data.paymentHistory.length > 0) {
    const dpItems = data.paymentHistory.filter((p) => p.category === "DP")
    const pelunasanItems = data.paymentHistory.filter(
      (p) => p.category === "PELUNASAN" || (!p.category && p !== dpItems[0])
    )

    if (dpItems.length > 0) {
      enc.bold(true).line("[ UANG MUKA (DP) ]").bold(false)
      for (const ph of dpItems) {
        enc.bold(true).twoColumn(
          ` ${ph.paymentType.replace(" (DP)", "")}`,
          formatRupiah(ph.amount),
          maxChars
        ).bold(false)
        enc.line(`   ${ph.paymentMethodName}`)
      }
    }

    if (pelunasanItems.length > 0) {
      if (dpItems.length > 0) enc.divider(".", maxChars)
      enc.bold(true).line("[ PELUNASAN ]").bold(false)
      for (const ph of pelunasanItems) {
        enc.bold(true).twoColumn(
          ` ${ph.paymentType.replace(" (Pelunasan)", "")}`,
          formatRupiah(ph.amount),
          maxChars
        ).bold(false)
        enc.line(`   ${ph.paymentMethodName}`)
      }
    }
    enc.divider("-", maxChars)
  } else {
    enc.twoColumn("Metode", data.paymentMethodName, maxChars)
    enc.bold(true).twoColumn("Bayar Sekarang", formatRupiah(data.paidAmountThisTime), maxChars).bold(false)
  }

  enc.twoColumn("Total Diterima", formatRupiah(data.totalPaidSoFar), maxChars)
  enc.bold(true).twoColumn("Sisa Tagihan", formatRupiah(data.remainingBalance), maxChars).bold(false)

  enc.feed(1)
  enc.align("center").bold(true)
  if (isLunas) {
    enc.line("*** STATUS: LUNAS 100% ***")
  } else {
    enc.line(`*** DP TERBAYAR (SISA: ${formatRupiah(data.remainingBalance)}) ***`)
  }
  enc.bold(false)

  enc.divider("=", maxChars)
  enc.line("Terima Kasih Atas Kunjungan Anda")
  enc.line("Selamat Menikmati Trip!")

  // Feed lines melewati tear bar (5 baris untuk dot matrix manual tear-off)
  enc.feed(isDotMatrix ? 5 : 3)

  if (autoCut) {
    enc.cut()
  }

  return enc.getBytes()
}

/**
 * Mencetak Struk Langsung via Web Bluetooth API (ESC/POS)
 */
export async function printThermalReceiptBluetooth(
  data: ReceiptData,
  maxChars: number = 32
): Promise<void> {
  const nav = navigator as unknown as { bluetooth?: { requestDevice(options: unknown): Promise<any> } }
  if (!nav.bluetooth) {
    throw new Error(
      "Web Bluetooth tidak didukung pada browser ini. Silakan gunakan tombol 'Cetak Driver (Windows)' atau 'Cetak USB'."
    )
  }

  // Cari perangkat Bluetooth printer thermal
  const device = await nav.bluetooth.requestDevice({
    acceptAllDevices: true,
    optionalServices: [
      "000018f0-0000-1000-8000-00805f9b34fb", // Standar POS Printer Service
      "e7810a71-73ae-499d-8c15-faa9aef0c3f2", // Common thermal service
      "49535343-fe7d-4ae5-8fa9-9fafd205e455", // ISSC Transparent
    ],
  })

  if (!device || !device.gatt) {
    throw new Error("Perangkat Bluetooth tidak ditemukan atau gagal terhubung.")
  }

  const server = await device.gatt.connect()
  const services = await server.getPrimaryServices()
  if (services.length === 0) {
    throw new Error("Tidak ditemukan GATT service yang cocok pada printer bluetooth.")
  }

  let writeCharacteristic: any = null
  for (const service of services) {
    const characteristics = await service.getCharacteristics()
    for (const char of characteristics) {
      if (char.properties.write || char.properties.writeWithoutResponse) {
        writeCharacteristic = char
        break
      }
    }
    if (writeCharacteristic) break
  }

  if (!writeCharacteristic) {
    throw new Error("Karakteristik write ESC/POS tidak ditemukan pada printer bluetooth ini.")
  }

  const bytes = buildEscPosReceiptBuffer(data, { maxChars, isDotMatrix: false, autoCut: true })

  // Kirim data per chunk (512 bytes) agar buffer bluetooth stabil
  const chunkSize = 512
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.slice(i, i + chunkSize)
    await writeCharacteristic.writeValue(chunk)
  }
}

export interface UsbPrintOptions {
  paperProfile?: PaperProfile
  baudRate?: number
  isDotMatrix?: boolean
  autoCut?: boolean
}

/**
 * Mencetak Struk Langsung via USB / Virtual COM Port Menggunakan ESC/POS (Web Serial API)
 */
export async function printThermalReceiptUsb(
  data: ReceiptData,
  options?: UsbPrintOptions
): Promise<void> {
  const nav = navigator as any
  const paperProfile = options?.paperProfile || "76mm"
  const isDotMatrix = options?.isDotMatrix ?? (paperProfile === "76mm")
  const maxChars = paperProfile === "76mm" ? 40 : paperProfile === "80mm" ? 48 : 32
  const autoCut = options?.autoCut ?? !isDotMatrix
  const baudRate = options?.baudRate || 9600

  // 1. Coba Web Serial API (Standar Virtual COM Port untuk Windows Epson TM-U220 & USB POS)
  if (nav.serial) {
    let port: any = null
    try {
      port = await nav.serial.requestPort()
    } catch (err: any) {
      if (err?.name === "NotFoundError") {
        throw new Error("Pemilihan port USB / COM dibatalkan.")
      }
      throw new Error(err?.message || "Gagal memilih port USB / COM printer.")
    }

    if (!port) {
      throw new Error("Port USB / COM printer tidak ditemukan.")
    }

    try {
      await port.open({
        baudRate,
        dataBits: 8,
        stopBits: 1,
        parity: "none",
      })

      const bytes = buildEscPosReceiptBuffer(data, { maxChars, isDotMatrix, autoCut })
      const writer = port.writable.getWriter()
      await writer.write(bytes)
      writer.releaseLock()
      await port.close()
      return
    } catch (err: any) {
      if (port && port.readable) {
        try {
          await port.close()
        } catch {}
      }

      const errMsg = err?.message || ""
      if (
        errMsg.includes("Failed to open") ||
        errMsg.includes("Access denied") ||
        errMsg.includes("busy")
      ) {
        throw new Error(
          "Port COM/USB sedang dikunci oleh driver Windows (Epson Spooler) atau aplikasi lain. Silakan gunakan tombol 'Cetak Driver (Windows)' untuk mencetak tanpa bentrok port."
        )
      }

      throw new Error(errMsg || "Gagal mengirim data ESC/POS ke printer USB / COM.")
    }
  }

  // 2. Fallback WebUSB API jika Web Serial tidak tersedia di browser
  if (nav.usb) {
    let device: any = null
    try {
      device = await nav.usb.requestDevice({ filters: [] })
    } catch (err: any) {
      if (err?.name === "NotFoundError") {
        throw new Error("Pemilihan perangkat USB dibatalkan.")
      }
      throw new Error(err?.message || "Gagal memilih perangkat USB.")
    }

    if (!device) {
      throw new Error("Perangkat USB tidak ditemukan.")
    }

    try {
      await device.open()
      if (device.configuration === null) {
        await device.selectConfiguration(1)
      }

      let targetInterface =
        device.configuration.interfaces.find((iface: any) =>
          iface.alternates.some((alt: any) => alt.interfaceClass === 7)
        ) || device.configuration.interfaces[0]

      if (!targetInterface) {
        await device.close()
        throw new Error("Interface printer tidak ditemukan pada perangkat USB ini.")
      }

      await device.claimInterface(targetInterface.interfaceNumber)
      const alternate = targetInterface.alternates[0]
      const outEndpoint = alternate.endpoints.find((ep: any) => ep.direction === "out")

      if (!outEndpoint) {
        await device.close()
        throw new Error("Endpoint transfer out tidak ditemukan pada printer USB ini.")
      }

      const bytes = buildEscPosReceiptBuffer(data, { maxChars, isDotMatrix, autoCut })
      await device.transferOut(outEndpoint.endpointNumber, bytes)
      await device.close()
      return
    } catch (err: any) {
      if (device && device.opened) {
        try {
          await device.close()
        } catch {}
      }
      throw new Error(err?.message || "Gagal mencetak melalui WebUSB.")
    }
  }

  throw new Error(
    "Browser Anda belum mendukung Web Serial / WebUSB API. Silakan gunakan tombol 'Cetak Driver (Windows)'."
  )
}
