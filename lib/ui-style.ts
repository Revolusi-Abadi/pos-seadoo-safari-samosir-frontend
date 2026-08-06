export type StatusTone = "success" | "warning" | "info" | "danger" | "neutral"

type LocaleCode = "id" | "en"

const statusAliasMap: Record<LocaleCode, Record<string, StatusTone>> = {
  id: {
    tersedia: "success",
    "siap operasi": "success",
    lunas: "success",
    baik: "success",
    aktif: "success",
    "sistem aktif": "success",

    digunakan: "warning",
    "sedang digunakan": "warning",
    deposit: "warning",
    "perlu servis": "warning",
    "perlu perhatian": "warning",

    cicilan: "info",
    terjadwal: "info",

    maintenance: "danger",
    rusak: "danger",
    "dalam perbaikan": "danger",
    "melebihi waktu": "danger",
    pending: "danger",
    "sistem nonaktif": "danger",
  },
  en: {
    available: "success",
    "ready to operate": "success",
    paid: "success",
    good: "success",
    active: "success",
    "system active": "success",

    inuse: "warning",
    "in use": "warning",
    partial: "warning",
    deposit: "warning",
    "needs service": "warning",
    warning: "warning",

    installment: "info",
    scheduled: "info",

    maintenance: "danger",
    damaged: "danger",
    "under repair": "danger",
    overtime: "danger",
    pending: "danger",
    "system inactive": "danger",
  },
}

const toneToBadgeClass: Record<StatusTone, string> = {
  success:
    "bg-emerald-500/12 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  warning:
    "bg-amber-500/15 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300",
  info: "bg-blue-500/15 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
  danger: "bg-rose-500/15 text-rose-700 dark:bg-rose-500/20 dark:text-rose-300",
  neutral: "bg-muted text-muted-foreground",
}

function normalizeStatus(status: string) {
  return status.trim().toLowerCase().replace(/\s+/g, " ")
}

export function getStatusTone(status: string, locale: LocaleCode = "id"): StatusTone {
  const normalized = normalizeStatus(status)
  return statusAliasMap[locale][normalized] ?? "neutral"
}

export function getToneBadgeClass(tone: StatusTone) {
  return toneToBadgeClass[tone]
}

export function getStatusBadgeClass(status: string, locale: LocaleCode = "id") {
  return getToneBadgeClass(getStatusTone(status, locale))
}

export const sectionHeroClass = "rounded-3xl border border-border bg-card p-6 shadow-sm"
export const sectionCardClass = "rounded-3xl border border-border shadow-sm"
export const metricCardClass = "rounded-2xl border shadow-sm"
export const panelCardClass = "rounded-2xl border border-border bg-card shadow-xs"
