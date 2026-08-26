import { formatRupiah, formatWibDateTime } from "@/lib/utils"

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
  notes?: string
}

/**
 * Membuka jendela pop-up / tab baru dengan format struk thermal 58mm / 80mm dan memicu dialog print browser.
 * Sangat kompatibel dengan semua printer thermal (Bluetooth, USB, Wi-Fi) melalui driver print OS.
 */
export function printThermalReceiptWeb(data: ReceiptData, paperWidth: "58mm" | "80mm" = "58mm") {
  const widthPx = paperWidth === "80mm" ? "300px" : "240px"
  const newWindow = window.open("", "_blank", "width=400,height=600")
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
      margin: 0;
    }
    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
      font-family: 'Courier New', Courier, monospace, monospace;
    }
    body {
      background-color: #fff;
      color: #000;
      width: ${widthPx};
      margin: 0 auto;
      padding: 12px 8px;
      font-size: 11px;
      line-height: 1.35;
    }
    .text-center { text-align: center; }
    .text-right { text-align: right; }
    .text-left { text-align: left; }
    .font-bold { font-weight: bold; }
    .divider {
      border-top: 1px dashed #000;
      margin: 6px 0;
    }
    .double-divider {
      border-top: 1px double #000;
      margin: 6px 0;
    }
    .header h1 {
      font-size: 13px;
      font-weight: bold;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .header p {
      font-size: 9.5px;
    }
    .meta-table, .item-table, .summary-table {
      width: 100%;
      font-size: 10px;
    }
    .meta-table td, .summary-table td {
      padding: 1px 0;
      vertical-align: top;
    }
    .item-row {
      margin-bottom: 4px;
    }
    .item-name {
      font-weight: bold;
    }
    .item-calc {
      display: flex;
      justify-content: space-between;
      font-size: 9.5px;
    }
    .status-badge {
      display: inline-block;
      padding: 2px 6px;
      margin-top: 4px;
      border: 1px solid #000;
      font-weight: bold;
      font-size: 11px;
      text-align: center;
    }
    .no-print {
      margin-bottom: 10px;
      padding: 6px;
      background: #eee;
      text-align: center;
    }
    @media print {
      .no-print { display: none !important; }
      body { width: 100%; padding: 4px; }
    }
  </style>
</head>
<body>
  <div class="no-print">
    <button onclick="window.print()" style="padding: 5px 12px; font-weight: bold; cursor: pointer;">Cetak Struk</button>
  </div>

  <div class="header text-center">
    <h1>SEADOO SAFARI SAMOSIR</h1>
    <p>Danau Toba, Sumatera Utara</p>
    <p>WhatsApp / Call: 0812-6216-2182</p>
  </div>

  <div class="divider"></div>

  <table class="meta-table">
    <tr>
      <td>No. Struk</td>
      <td>: ${data.receiptNumber || "-"}</td>
    </tr>
    <tr>
      <td>No. Booking</td>
      <td>: ${data.bookingNumber}</td>
    </tr>
    <tr>
      <td>Waktu</td>
      <td>: ${dateFormatted}</td>
    </tr>
    <tr>
      <td>Tamu</td>
      <td>: ${data.customerName}${data.phoneNumber ? ` (${data.phoneNumber})` : ""}</td>
    </tr>
    ${data.cashierName ? `<tr><td>Kasir</td><td>: ${data.cashierName}</td></tr>` : ""}
  </table>

  <div class="divider"></div>

  <div class="items-container">
    ${
      data.items.length === 0
        ? `<div class="text-center" style="font-size: 9px;">- Layanan Jetski Safari -</div>`
        : data.items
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
            .join("")
    }
  </div>

  <div class="divider"></div>

  <table class="summary-table">
    <tr>
      <td>Subtotal</td>
      <td class="text-right font-bold">${formatRupiah(data.subtotal)}</td>
    </tr>
    ${
      (data.discountAmount || 0) > 0
        ? `
    <tr>
      <td>Diskon</td>
      <td class="text-right">- ${formatRupiah(data.discountAmount || 0)}</td>
    </tr>
    `
        : ""
    }
    ${
      (data.additionalFee || 0) > 0
        ? `
    <tr>
      <td>Biaya Tambahan${data.additionalFeeNote ? ` (${data.additionalFeeNote})` : ""}</td>
      <td class="text-right">+ ${formatRupiah(data.additionalFee || 0)}</td>
    </tr>
    `
        : ""
    }
    <tr class="font-bold" style="border-top: 1px dotted #000;">
      <td style="padding-top: 2px;">Total Tagihan</td>
      <td class="text-right" style="padding-top: 2px;">${formatRupiah(data.grandTotal)}</td>
    </tr>
  </table>

  <div class="divider"></div>

  ${
    data.paymentHistory && data.paymentHistory.length > 0
      ? (() => {
          const dpItems = data.paymentHistory.filter((p) => p.category === "DP")
          const pelunasanItems = data.paymentHistory.filter((p) => p.category === "PELUNASAN" || (!p.category && p !== dpItems[0]))
          const otherItems = data.paymentHistory.filter((p) => p.category !== "DP" && p.category !== "PELUNASAN")

          let htmlOutput = `<div style="margin-bottom: 4px;">`

          if (dpItems.length > 0) {
            htmlOutput += `
            <div style="font-weight: bold; font-size: 10px; margin-bottom: 2px; text-transform: uppercase; border-bottom: 1px dotted #000; padding-bottom: 2px;">
              UANG MUKA (DP)
            </div>
            ${dpItems
              .map(
                (ph) => `
              <div style="margin-bottom: 4px; font-size: 10.5px; padding-top: 2px;">
                <div style="display: flex; justify-content: space-between; font-weight: bold;">
                  <span>${ph.paymentType.replace(" (DP)", "")}</span>
                  <span>${formatRupiah(ph.amount)}</span>
                </div>
                <div style="font-size: 9.5px; color: #222; font-weight: 600; margin-top: 1px;">
                  ${ph.paymentMethodName}
                </div>
                <div style="font-size: 9px; color: #666; display: flex; justify-content: space-between; margin-top: 1px;">
                  <span>${formatWibDateTime(ph.paymentDate).replace(" WIB", "")}</span>
                  <span>${ph.paymentNumber || ""}</span>
                </div>
              </div>
            `
              )
              .join("")}
            `
          }

          if (pelunasanItems.length > 0) {
            htmlOutput += `
            <div style="font-weight: bold; font-size: 10px; margin-top: 4px; margin-bottom: 2px; text-transform: uppercase; border-bottom: 1px dotted #000; padding-bottom: 2px;">
              PELUNASAN
            </div>
            ${pelunasanItems
              .map(
                (ph) => `
              <div style="margin-bottom: 4px; font-size: 10.5px; padding-top: 2px;">
                <div style="display: flex; justify-content: space-between; font-weight: bold;">
                  <span>${ph.paymentType.replace(" (Pelunasan)", "")}</span>
                  <span>${formatRupiah(ph.amount)}</span>
                </div>
                <div style="font-size: 9.5px; color: #222; font-weight: 600; margin-top: 1px;">
                  ${ph.paymentMethodName}
                </div>
                <div style="font-size: 9px; color: #666; display: flex; justify-content: space-between; margin-top: 1px;">
                  <span>${formatWibDateTime(ph.paymentDate).replace(" WIB", "")}</span>
                  <span>${ph.paymentNumber || ""}</span>
                </div>
              </div>
            `
              )
              .join("")}
            `
          }

          if (otherItems.length > 0 && dpItems.length === 0 && pelunasanItems.length === 0) {
            htmlOutput += `
            <div style="font-weight: bold; font-size: 10px; margin-bottom: 2px; text-transform: uppercase;">
              PEMBAYARAN
            </div>
            ${otherItems
              .map(
                (ph) => `
              <div style="margin-bottom: 4px; font-size: 10.5px;">
                <div style="display: flex; justify-content: space-between; font-weight: bold;">
                  <span>${ph.paymentType}</span>
                  <span>${formatRupiah(ph.amount)}</span>
                </div>
                <div style="font-size: 9.5px; color: #222; font-weight: 600;">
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
      <td>Metode Pembayaran</td>
      <td class="text-right font-bold">${data.paymentMethodName}</td>
    </tr>
    <tr>
      <td>Bayar Transaksi Ini</td>
      <td class="text-right font-bold">${formatRupiah(data.paidAmountThisTime)}</td>
    </tr>
  </table>
  `
  }

  <table class="summary-table">
    <tr>
      <td class="font-bold">Total Masuk (Akumulasi)</td>
      <td class="text-right font-bold">${formatRupiah(data.totalPaidSoFar)}</td>
    </tr>
    <tr class="font-bold" style="border-top: 1px dotted #000;">
      <td style="padding-top: 2px;">Sisa Tagihan</td>
      <td class="text-right" style="padding-top: 2px;">${formatRupiah(data.remainingBalance)}</td>
    </tr>
  </table>

  <div class="text-center" style="margin-top: 8px;">
    <div class="status-badge">
      ${isLunas ? "STATUS: LUNAS 100%" : `STATUS: DP TERBAYAR (SISA: ${formatRupiah(data.remainingBalance)})`}
    </div>
  </div>

  ${
    data.notes
      ? `
  <div style="font-size: 9px; margin-top: 6px; text-align: center; font-style: italic;">
    Catatan: ${data.notes}
  </div>
  `
      : ""
  }

  <div class="double-divider"></div>

  <div class="text-center" style="font-size: 9.5px; margin-top: 4px;">
    <p class="font-bold">Terima Kasih Atas Kunjungan Anda!</p>
    <p>Selamat Menikmati Liburan di Samosir</p>
  </div>

  <script>
    window.onload = function() {
      setTimeout(function() {
        window.print();
      }, 350);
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
 * ESC/POS Binary Generator untuk Printer Thermal Bluetooth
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

  // Mode Huruf Tebal
  bold(enable: boolean): this {
    this.buffer.push(0x1b, 0x45, enable ? 1 : 0) // ESC E n
    return this
  }

  // Ukuran Font (Double Height/Width)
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
  twoColumn(left: string, right: string, maxChars: number = 32): this {
    const spaceCount = Math.max(1, maxChars - left.length - right.length)
    const lineStr = left + " ".repeat(spaceCount) + right
    return this.line(lineStr)
  }

  // Garis Pembatas
  divider(char: string = "-", maxChars: number = 32): this {
    return this.line(char.repeat(maxChars))
  }

  // Feed Baris & Cut Paper
  feed(lines: number = 3): this {
    for (let i = 0; i < lines; i++) {
      this.buffer.push(0x0a)
    }
    return this
  }

  cut(): this {
    this.buffer.push(0x1d, 0x56, 0x42, 0x00) // GS V 'B' 0
    return this
  }

  getBytes(): Uint8Array {
    return new Uint8Array(this.buffer)
  }
}

/**
 * Helper untuk menyusun data biner ESC/POS dari ReceiptData
 */
export function buildEscPosReceiptBuffer(data: ReceiptData, maxChars: number = 32): Uint8Array {
  const isLunas = data.remainingBalance <= 0
  const dateFormatted = formatWibDateTime(data.transactionDate)

  const enc = new EscPosEncoder()
  enc.init()
  enc.align("center").bold(true).size(true, false).line("SEADOO SAFARI SAMOSIR")
  enc.size(false, false).bold(false).line("Danau Toba, Sumatera Utara")
  enc.line("WA/Call: 0812-6216-2182")
  enc.divider("=", maxChars)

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
    const pelunasanItems = data.paymentHistory.filter((p) => p.category === "PELUNASAN" || (!p.category && p !== dpItems[0]))

    if (dpItems.length > 0) {
      enc.bold(true).line("[ UANG MUKA (DP) ]").bold(false)
      for (const ph of dpItems) {
        enc.bold(true).twoColumn(` ${ph.paymentType.replace(" (DP)", "")}`, formatRupiah(ph.amount), maxChars).bold(false)
        enc.line(`   ${ph.paymentMethodName}`)
      }
    }

    if (pelunasanItems.length > 0) {
      if (dpItems.length > 0) enc.divider(".", maxChars)
      enc.bold(true).line("[ PELUNASAN ]").bold(false)
      for (const ph of pelunasanItems) {
        enc.bold(true).twoColumn(` ${ph.paymentType.replace(" (Pelunasan)", "")}`, formatRupiah(ph.amount), maxChars).bold(false)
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
  enc.feed(3)
  enc.cut()

  return enc.getBytes()
}

/**
 * Mencetak Struk Langsung via Web Bluetooth API (ESC/POS)
 */
export async function printThermalReceiptBluetooth(data: ReceiptData, maxChars: number = 32): Promise<void> {
  const nav = navigator as unknown as { bluetooth?: { requestDevice(options: unknown): Promise<any> } }
  if (!nav.bluetooth) {
    throw new Error("Web Bluetooth tidak didukung pada browser ini. Silakan gunakan tombol Cetak Pop-up atau Cetak USB.")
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

  const bytes = buildEscPosReceiptBuffer(data, maxChars)

  // Kirim data per chunk (512 bytes) agar buffer bluetooth stabil
  const chunkSize = 512
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.slice(i, i + chunkSize)
    await writeCharacteristic.writeValue(chunk)
  }
}

/**
 * Mencetak Struk Langsung via USB Menggunakan ESC/POS (Web Serial / Virtual COM Port)
 * Web Serial adalah standar paling umum & kompatibel untuk thermal receipt printer USB di Windows/Linux/Mac.
 */
export async function printThermalReceiptUsb(data: ReceiptData, maxChars: number = 32): Promise<void> {
  const nav = navigator as any

  // 1. Coba Web Serial API (Sangat kompatibel dengan printer thermal POS USB di desktop)
  if (nav.serial) {
    let port: any = null
    try {
      port = await nav.serial.requestPort()
    } catch (err: any) {
      if (err?.name === "NotFoundError") {
        throw new Error("Pemilihan printer USB dibatalkan.")
      }
      throw new Error(err?.message || "Gagal memilih port USB printer.")
    }

    if (!port) {
      throw new Error("Port USB printer tidak ditemukan.")
    }

    try {
      await port.open({ baudRate: 9600 })
      const bytes = buildEscPosReceiptBuffer(data, maxChars)
      const writer = port.writable.getWriter()
      await writer.write(bytes)
      writer.releaseLock()
      await port.close()
      return
    } catch (err: any) {
      if (port && port.readable) {
        try { await port.close() } catch {}
      }
      throw new Error(err?.message || "Gagal mengirim data ESC/POS ke printer USB.")
    }
  }

  // 2. Fallback WebUSB API jika Web Serial tidak tersedia di browser tersebut
  if (nav.usb) {
    let device: any = null
    try {
      device = await nav.usb.requestDevice({ filters: [] })
    } catch (err: any) {
      if (err?.name === "NotFoundError") {
        throw new Error("Pemilihan printer USB dibatalkan.")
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

      let targetInterface = device.configuration.interfaces.find((iface: any) =>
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

      const bytes = buildEscPosReceiptBuffer(data, maxChars)
      await device.transferOut(outEndpoint.endpointNumber, bytes)
      await device.close()
      return
    } catch (err: any) {
      if (device && device.opened) {
        try { await device.close() } catch {}
      }
      throw new Error(err?.message || "Gagal mencetak melalui WebUSB.")
    }
  }

  throw new Error("Browser Anda belum mendukung Web Serial / WebUSB API. Silakan gunakan Google Chrome / Microsoft Edge atau tombol Cetak Pop-up.")
}
