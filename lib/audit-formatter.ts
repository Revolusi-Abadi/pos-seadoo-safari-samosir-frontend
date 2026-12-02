import { formatRupiah, formatWibDate, formatWibDateTime } from "./utils"

export interface HumanReadableDiff {
  key: string
  label: string
  type: "added" | "removed" | "changed"
  beforeValRaw?: unknown
  afterValRaw?: unknown
  beforeDisplay: string
  afterDisplay: string
  isComplex?: boolean
  complexDiffDetails?: Array<{
    title: string
    before?: string
    after?: string
    status: "added" | "removed" | "changed" | "unchanged"
  }>
}

const FIELD_LABEL_MAP: Record<string, string> = {
  // Booking Fields
  booking_id: "ID Booking",
  booking_number: "Nomor Booking",
  entity_code: "Nomor Dokumen / Kode Entitas",
  customer_id: "ID Pelanggan",
  customer_name: "Nama Pelanggan",
  booking_date: "Tanggal Reservasi",
  start_time: "Waktu Mulai",
  end_time: "Waktu Selesai",
  duration_minutes: "Durasi Sewa",
  additional_fee: "Biaya Tambahan",
  additional_fee_note: "Catatan Biaya Tambahan",
  subtotal: "Subtotal Tagihan",
  discount_percent: "Diskon Persen",
  discount_amount: "Nominal Diskon",
  grand_total: "Total Tagihan Akhir",
  status: "Status Reservasi",
  checked_in_at: "Waktu Check-In",
  notes: "Catatan Reservasi",
  details: "Rincian Paket Wahana",
  crews: "Penugasan Kru / Pilot",
  order: "Data Tagihan (Order)",
  payments: "Riwayat Pembayaran",
  extensions: "Perpanjangan Sewa",
  jetski_operations: "Sesi Operasional Jetski",
  parasailing_operations: "Sesi Operasional Parasailing",
  created_at: "Waktu Dibuat",
  updated_at: "Waktu Diperbarui",
  created_by: "Dibuat Oleh (User ID)",
  updated_by: "Diperbarui Oleh (User ID)",

  // Customer Fields
  customer_code: "Kode Pelanggan",
  identity_number: "No. Identitas / KTP",
  phone_number: "No. Telepon / WhatsApp",
  email: "Email",
  address: "Alamat",
  is_active: "Status Aktif",

  // Payment & Order Fields
  order_id: "ID Order",
  order_number: "Nomor Order",
  payment_id: "ID Pembayaran",
  payment_number: "Nomor Kwitansi",
  payment_method_id: "ID Metode Pembayaran",
  payment_date: "Tanggal Pembayaran",
  payment_status: "Status Pembayaran",
  paid_amount: "Nominal Dibayar",
  balance_amount: "Sisa Tagihan",
  amount: "Nominal Pembayaran",
  reference_number: "Nomor Referensi / Bukti Transfer",
  verification_status: "Status Verifikasi",

  // Master Data & Operations
  jetski_id: "ID Jetski",
  jetski_code: "Kode Armada",
  jetski_name: "Nama Armada",
  hour_meter: "Total Hour Meter",
  hour_meter_start: "Hour Meter Awal",
  hour_meter_end: "Hour Meter Akhir",
  fuel_level_start: "Level BBM Awal (%)",
  fuel_level_end: "Level BBM Akhir (%)",
  fuel_added: "BBM Ditambahkan (Liter)",
  fuel_cost: "Biaya BBM",
  kilometer_start: "KM Awal",
  kilometer_end: "KM Akhir",
  damage_reason: "Alasan Kerusakan / Ganti Unit",
  rate_name: "Nama Paket Tarif",
  price: "Harga Satuan",
  unit_price: "Harga Satuan",
  unit_price_snapshot: "Harga Satuan (Snapshot)",
  quantity: "Jumlah (Qty)",
  booking_status: "Status Booking",
  units: "Kondisi Unit Armada",
  operator: "Petugas Pelaksana",
  reason: "Alasan Pembatalan / Aksi",
  undone_jetski_count: "Jumlah Unit Jetski Dibatalkan Check-In",
  undone_parasailing_count: "Jumlah Sesi Parasailing Dibatalkan Check-In",
  reopened_jetski_count: "Jumlah Unit Jetski Dibuka Kembali",
  reopened_parasailing_count: "Jumlah Sesi Parasailing Dibuka Kembali",
  is_custom_entry: "Entri Custom Admin",
  entry_source: "Sumber Input Transaksi",
  custom_entry_reason: "Alasan Entri Custom Admin",
  sync_operations: "Sinkronisasi Sesi Operasional",
  sync_payments: "Sinkronisasi Tanggal Pembayaran",
  synced_jetski_ops: "Operasi Jetski Disinkronkan",
  synced_parasailing_ops: "Operasi Parasailing Disinkronkan",
  synced_partner_ops: "Operasi Wahana Partner Disinkronkan",
  synced_payments: "Pembayaran Disinkronkan",
  created_payments_count: "Jumlah Kwitansi Custom Dibuat",
  created_jetski_ops: "Jumlah Sesi Jetski Historis",
  created_parasailing_ops: "Jumlah Sesi Parasailing Historis",
  created_partner_ops: "Jumlah Sesi Partner Historis",
  date_mismatch: "Check-In di Luar Jadwal Reservasi",
  confirm_date_mismatch: "Konfirmasi Beda Tanggal Check-In",
}

const CURRENCY_KEYS = new Set([
  "grand_total",
  "subtotal",
  "amount",
  "paid_amount",
  "balance_amount",
  "discount_amount",
  "additional_fee",
  "rental_price",
  "fuel_cost",
  "price",
  "unit_price",
  "unit_price_snapshot",
])

const DATE_KEYS = new Set([
  "booking_date",
  "payment_date",
  "transaction_date",
])

const DATETIME_KEYS = new Set([
  "start_time",
  "end_time",
  "checked_in_at",
  "created_at",
  "updated_at",
  "approved_at",
  "start_actual",
  "end_actual",
])

export function getHumanReadableFieldLabel(key: string): string {
  if (FIELD_LABEL_MAP[key]) return FIELD_LABEL_MAP[key]
  // Format snake_case to Title Case
  return key
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

export function formatSmartAuditValue(key: string, val: unknown): string {
  if (val === null || val === undefined) return "(Kosong)"
  if (typeof val === "boolean") return val ? "Ya / Aktif" : "Tidak / Nonaktif"

  if (typeof val === "number") {
    if (CURRENCY_KEYS.has(key)) return formatRupiah(val)
    if (key === "duration_minutes") return `${val} Menit`
    if (key === "discount_percent") return `${val}%`
    if (key === "fuel_level_start" || key === "fuel_level_end") return `${val}%`
    if (key === "fuel_added") return `${val} Liter`
    return String(val)
  }

  if (typeof val === "string") {
    const trimmed = val.trim()
    if (!trimmed) return "(Kosong)"
    if (DATE_KEYS.has(key)) return formatWibDate(trimmed)
    if (DATETIME_KEYS.has(key)) return formatWibDateTime(trimmed)
    if (trimmed === "[EDIT_UNLOCKED]") return "[EDIT_UNLOCKED] (Izin Edit Dibuka)"
    return trimmed
  }

  if (Array.isArray(val)) {
    if (val.length === 0) return "0 item (Kosong)"
    if (key === "details") {
      return formatBookingDetailsSummary(val)
    }
    return `${val.length} item data`
  }

  if (typeof val === "object") {
    return `${Object.keys(val as object).length} atribut data`
  }

  return String(val)
}

/**
 * Format ringkasan array details booking menjadi teks ramah pengguna
 */
function formatBookingDetailsSummary(details: any[]): string {
  if (!Array.isArray(details) || details.length === 0) return "Tidak ada wahana"

  return details
    .map((d) => {
      const qty = d.quantity || 1
      const rateName = d.rate_name_snapshot || d.jetski_rate?.rate_name || d.parasailing_rate?.rate_name || d.drone_rate?.rate_name || d.item_type || "Paket"
      const amount = d.amount ? ` (${formatRupiah(d.amount)})` : ""
      return `${qty}x ${rateName}${amount}`
    })
    .join(", ")
}

/**
 * Membedah perbedaan array details (sebelum vs sesudah) per item paket
 */
export function parseBookingDetailsDiff(
  beforeDetailsRaw: unknown,
  afterDetailsRaw: unknown
): Array<{
  title: string
  before?: string
  after?: string
  status: "added" | "removed" | "changed" | "unchanged"
}> {
  const beforeList = Array.isArray(beforeDetailsRaw) ? beforeDetailsRaw : []
  const afterList = Array.isArray(afterDetailsRaw) ? afterDetailsRaw : []

  const allItems: Array<{
    title: string
    before?: string
    after?: string
    status: "added" | "removed" | "changed" | "unchanged"
  }> = []

  const maxLen = Math.max(beforeList.length, afterList.length)
  for (let i = 0; i < maxLen; i++) {
    const b = beforeList[i]
    const a = afterList[i]

    if (b && !a) {
      const rate = b.rate_name_snapshot || b.jetski_rate?.rate_name || b.item_type || `Item #${i + 1}`
      allItems.push({
        title: `Item #${i + 1} (${rate})`,
        before: `${b.quantity || 1} unit — ${formatRupiah(b.amount || 0)}`,
        after: "(Dihapus)",
        status: "removed",
      })
    } else if (!b && a) {
      const rate = a.rate_name_snapshot || a.jetski_rate?.rate_name || a.item_type || `Item #${i + 1}`
      allItems.push({
        title: `Item #${i + 1} (${rate})`,
        before: "(Belum ada)",
        after: `${a.quantity || 1} unit — ${formatRupiah(a.amount || 0)}`,
        status: "added",
      })
    } else if (b && a) {
      const bRate = b.rate_name_snapshot || b.jetski_rate?.rate_name || b.item_type || `Item #${i + 1}`
      const aRate = a.rate_name_snapshot || a.jetski_rate?.rate_name || a.item_type || `Item #${i + 1}`
      const bStr = `${b.quantity || 1} unit ${bRate} (${formatRupiah(b.amount || 0)})`
      const aStr = `${a.quantity || 1} unit ${aRate} (${formatRupiah(a.amount || 0)})`

      const isChanged = bStr !== aStr || b.quantity !== a.quantity || b.amount !== a.amount
      allItems.push({
        title: `Item #${i + 1} (${aRate})`,
        before: bStr,
        after: aStr,
        status: isChanged ? "changed" : "unchanged",
      })
    }
  }

  return allItems
}

/**
 * Menghasilkan daftar diff yang telah diterjemahkan ke format human-friendly
 */
export function buildHumanReadableDiffs(
  before: Record<string, unknown> | null,
  after: Record<string, unknown> | null
): HumanReadableDiff[] {
  if (!before && !after) return []

  const beforeKeys = before ? Object.keys(before) : []
  const afterKeys = after ? Object.keys(after) : []
  const allKeys = Array.from(new Set([...beforeKeys, ...afterKeys]))

  // Abaikan field metadata internal yang tidak penting untuk nonteknis
  const IGNORED_KEYS = new Set(["audit_create", "audit_update", "creator", "updater", "extensions", "jetski_operations", "parasailing_operations", "crews"])

  const results: HumanReadableDiff[] = []

  for (const k of allKeys) {
    if (IGNORED_KEYS.has(k)) continue

    const hasBefore = before && Object.prototype.hasOwnProperty.call(before, k)
    const hasAfter = after && Object.prototype.hasOwnProperty.call(after, k)

    const beforeVal = hasBefore ? before[k] : undefined
    const afterVal = hasAfter ? after[k] : undefined

    const bStrJson = JSON.stringify(beforeVal)
    const aStrJson = JSON.stringify(afterVal)

    if (bStrJson === aStrJson) continue

    const label = getHumanReadableFieldLabel(k)

    if (k === "details") {
      const complexDetails = parseBookingDetailsDiff(beforeVal, afterVal)
      results.push({
        key: k,
        label,
        type: "changed",
        beforeValRaw: beforeVal,
        afterValRaw: afterVal,
        beforeDisplay: formatSmartAuditValue(k, beforeVal),
        afterDisplay: formatSmartAuditValue(k, afterVal),
        isComplex: true,
        complexDiffDetails: complexDetails,
      })
      continue
    }

    if (!hasBefore && hasAfter) {
      results.push({
        key: k,
        label,
        type: "added",
        afterValRaw: afterVal,
        beforeDisplay: "— (Belum Ada)",
        afterDisplay: formatSmartAuditValue(k, afterVal),
      })
    } else if (hasBefore && !hasAfter) {
      results.push({
        key: k,
        label,
        type: "removed",
        beforeValRaw: beforeVal,
        beforeDisplay: formatSmartAuditValue(k, beforeVal),
        afterDisplay: "— (Dikosongkan/Dihapus)",
      })
    } else {
      results.push({
        key: k,
        label,
        type: "changed",
        beforeValRaw: beforeVal,
        afterValRaw: afterVal,
        beforeDisplay: formatSmartAuditValue(k, beforeVal),
        afterDisplay: formatSmartAuditValue(k, afterVal),
      })
    }
  }

  return results
}

/**
 * Menghasilkan ringkasan narasi kalimat aktivitas secara otomatis
 */
export function generateAuditNarrativeStory(
  activityCode: string,
  userName: string,
  entityType: string,
  entityId: number | string,
  createdAt: string,
  diffs: HumanReadableDiff[],
  entityCode?: string | null
): string {
  const actor = userName || "Petugas Sistem"
  const target = entityCode ? `${entityType} #${entityCode}` : `${entityType} #${entityId || "-"}`
  const timeStr = formatWibDateTime(createdAt)

  if (activityCode === "RENTAL_UNDO_CHECK_IN" || activityCode === "RENTAL_UNDO_CHECKIN") {
    const reasonDiff = diffs.find((d) => d.key === "reason")
    const reasonText = reasonDiff?.afterDisplay ? ` dengan alasan "${reasonDiff.afterDisplay}"` : ""
    return `${actor} membatalkan Check-In operasional pada ${target} (${timeStr})${reasonText}.`
  }

  if (activityCode === "RENTAL_UNDO_CHECK_OUT" || activityCode === "RENTAL_UNDO_CHECKOUT") {
    const reasonDiff = diffs.find((d) => d.key === "reason")
    const reasonText = reasonDiff?.afterDisplay ? ` dengan alasan "${reasonDiff.afterDisplay}"` : ""
    return `${actor} membatalkan Check-Out (membuka kembali sesi) pada ${target} (${timeStr})${reasonText}.`
  }

  if (activityCode === "BOOKING_UPDATE" || (entityType === "BOOKING" && diffs.length > 0)) {
    const changedFields = diffs.map((d) => d.label)
    let detailsSnippet = ""

    const dateDiff = diffs.find((d) => d.key === "booking_date")
    const totalDiff = diffs.find((d) => d.key === "grand_total" || d.key === "subtotal")
    const itemDiff = diffs.find((d) => d.key === "details")

    const highlights: string[] = []
    if (dateDiff) {
      highlights.push(`mengubah tanggal reservasi dari ${dateDiff.beforeDisplay} menjadi ${dateDiff.afterDisplay}`)
    }
    if (itemDiff) {
      highlights.push(`memperbarui rincian paket wahana (${itemDiff.afterDisplay})`)
    }
    if (totalDiff) {
      highlights.push(`menyesuaikan tagihan dari ${totalDiff.beforeDisplay} menjadi ${totalDiff.afterDisplay}`)
    }

    if (highlights.length > 0) {
      detailsSnippet = `: ${highlights.join(", ")}`
    } else if (changedFields.length > 0) {
      detailsSnippet = ` pada bagian ${changedFields.slice(0, 3).join(", ")}${changedFields.length > 3 ? " dan lainnya" : ""}`
    }

    return `${actor} melakukan pembaruan data pada ${target} (${timeStr})${detailsSnippet}.`
  }

  if (activityCode === "BOOKING_CUSTOM_CREATE") {
    const reasonDiff = diffs.find((d) => d.key === "reason" || d.key === "custom_entry_reason")
    const dateDiff = diffs.find((d) => d.key === "booking_date")
    const reasonText = reasonDiff?.afterDisplay ? ` dengan alasan "${reasonDiff.afterDisplay}"` : ""
    const dateText = dateDiff?.afterDisplay ? ` untuk tanggal bisnis ${dateDiff.afterDisplay}` : ""
    return `${actor} membuat RESERVASI CUSTOM (Admin Override) pada ${target}${dateText} (dicatat ${timeStr})${reasonText}.`
  }

  if (activityCode === "BOOKING_ADJUST_DATES") {
    const reasonDiff = diffs.find((d) => d.key === "reason")
    const chkDiff = diffs.find((d) => d.key === "checked_in_at")
    const reasonText = reasonDiff?.afterDisplay ? ` dengan alasan "${reasonDiff.afterDisplay}"` : ""
    const chkText = chkDiff ? ` (Check-In: ${chkDiff.beforeDisplay} → ${chkDiff.afterDisplay})` : ""
    return `${actor} melakukan KOREKSI TANGGAL OPERASIONAL pada ${target}${chkText} (${timeStr})${reasonText}.`
  }

  if (activityCode === "BOOKING_CREATE") {
    return `${actor} membuat reservasi baru pada ${target} (${timeStr}).`
  }

  if (activityCode === "PAYMENT_CREATE") {
    return `${actor} mencatat penerimaan pembayaran untuk ${target} (${timeStr}).`
  }

  if (activityCode === "PAYMENT_VOID") {
    return `${actor} membatalkan (VOID) transaksi pembayaran ${target} (${timeStr}).`
  }

  if (activityCode === "OPERATION_CHECKIN" || activityCode === "RENTAL_START") {
    return `${actor} melakukan Check-In operasional untuk ${target} (${timeStr}).`
  }

  if (activityCode === "OPERATION_CHECKOUT" || activityCode === "RENTAL_FINISH") {
    return `${actor} menyelesaikan (Check-Out) sesi operasional untuk ${target} (${timeStr}).`
  }

  return `${actor} mengeksekusi aktivitas ${activityCode} pada ${target} (${timeStr}).`
}

