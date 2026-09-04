import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatWibDate(dateStr?: string | Date | null): string {
  if (!dateStr) return "-"
  try {
    const d = typeof dateStr === "string" ? new Date(dateStr) : dateStr
    if (isNaN(d.getTime())) {
      // Fallback jika format string date murni YYYY-MM-DD
      if (typeof dateStr === "string" && dateStr.includes("-")) {
        const [year, month, day] = dateStr.split("T")[0].split("-")
        return `${day}/${month}/${year}`
      }
      return String(dateStr)
    }
    return new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    }).format(d)
  } catch {
    return String(dateStr)
  }
}

export function formatWibDateFull(dateStr?: string | Date | null): string {
  if (!dateStr) return "-"
  try {
    const d = typeof dateStr === "string" ? new Date(dateStr) : dateStr
    if (isNaN(d.getTime())) {
      if (typeof dateStr === "string" && dateStr.includes("-")) {
        const [year, month, day] = dateStr.split("T")[0].split("-")
        return `${day}/${month}/${year}`
      }
      return String(dateStr)
    }
    return new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(d)
  } catch {
    return String(dateStr)
  }
}

export function formatWibTime(dateStr?: string | Date | null): string {
  if (!dateStr) return "-"
  try {
    const d = typeof dateStr === "string" ? new Date(dateStr) : dateStr
    if (isNaN(d.getTime())) return "-"
    return new Intl.DateTimeFormat("id-ID", {
      timeZone: "Asia/Jakarta",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(d)
  } catch {
    return "-"
  }
}

export function formatWibDateTime(dateStr?: string | Date | null): string {
  if (!dateStr) return "-"
  return `${formatWibDate(dateStr)} ${formatWibTime(dateStr)} WIB`
}

export function formatWibDateTimeFull(dateStr?: string | Date | null): string {
  if (!dateStr) return "-"
  return `${formatWibDateFull(dateStr)}, ${formatWibTime(dateStr)} WIB`
}

/**
 * Mengembalikan tanggal hari ini dalam format YYYY-MM-DD sesuai zona waktu Asia/Jakarta (WIB).
 * Menghindari bug toISOString() yang berbasis UTC (bergeser ke kemarin pada jam dini hari).
 */
export function getTodayWibDateString(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date())
  return parts // format en-CA menghasilkan YYYY-MM-DD
}

/**
 * Mengembalikan tanggal 1 bulan berjalan dalam format YYYY-MM-DD sesuai zona waktu Asia/Jakarta (WIB).
 */
export function getFirstDayOfCurrentMonthWibDateString(): string {
  const todayWib = getTodayWibDateString() // e.g. "2026-08-25"
  const [year, month] = todayWib.split("-")
  return `${year}-${month}-01`
}

/**
 * Helper deteksi jenis paket khusus (Flyboard, Paddle Board, Drone FO)
 */
export function isFlyboardRate(rateName?: string | null): boolean {
  if (!rateName) return false
  return rateName.toLowerCase().includes("flyboard")
}

export function isPaddleBoardRate(rateName?: string | null): boolean {
  if (!rateName) return false
  return rateName.toLowerCase().includes("paddle")
}

export function isDroneFORate(rateName?: string | null): boolean {
  if (!rateName) return false
  const upper = rateName.toUpperCase()
  return upper.includes("FO") || upper.includes("FILE ONLY")
}
