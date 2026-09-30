export type StatusTone = "success" | "warning" | "info" | "danger" | "neutral"

type LocaleCode = "id" | "en"

const statusAliasMap: Record<LocaleCode, Record<string, StatusTone>> = {
  id: {
    tersedia: "success",
    available: "success",
    "siap operasi": "success",
    lunas: "success",
    paid: "success",
    payment: "success",
    baik: "success",
    aktif: "success",
    "sistem aktif": "success",

    digunakan: "warning",
    "in_use": "warning",
    "in use": "warning",
    "sedang digunakan": "warning",
    deposit: "warning",
    unsettled: "warning",
    "belum lunas": "warning",
    "perlu servis": "warning",
    "perlu perhatian": "warning",
    
    dipesan: "info",
    reserved: "info",
    confirmed: "info",
    cicilan: "info",
    terjadwal: "info",

    maintenance: "danger",
    rusak: "danger",
    "dalam perbaikan": "danger",
    "melebihi waktu": "danger",
    pending: "danger",
    "sistem nonaktif": "danger",
    out_of_service: "danger",
    "out of service": "danger",
    "tidak beroperasi": "danger",
  },
  en: {
    available: "success",
    "ready to operate": "success",
    paid: "success",
    good: "success",
    active: "success",
    "system active": "success",

    inuse: "warning",
    in_use: "warning",
    "in use": "warning",
    partial: "warning",
    deposit: "warning",
    "needs service": "warning",
    warning: "warning",

    reserved: "info",
    installment: "info",
    scheduled: "info",

    maintenance: "danger",
    damaged: "danger",
    "under repair": "danger",
    overtime: "danger",
    pending: "danger",
    "system inactive": "danger",
    out_of_service: "danger",
    "out of service": "danger",
  },
}

const toneToBadgeClass: Record<StatusTone, string> = {
  success:
    "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30",
  warning:
    "bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30",
  info: "bg-sky-500/15 text-sky-700 dark:text-sky-300 border border-sky-500/30",
  danger: "bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30",
  neutral: "bg-muted text-muted-foreground border border-border",
}

export type ServiceType = "jetski" | "parasailing" | "drone"

export const serviceBadgeClasses: Record<ServiceType, string> = {
  jetski:
    "bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/30",
  parasailing:
    "bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border border-indigo-500/30",
  drone:
    "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30",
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

export const sectionHeroClass = "rounded-lg bg-transparent p-6"
export const sectionCardClass = "rounded-lg shadow-xl"
export const metricCardClass = "rounded-lg border shadow-sm"
export const panelCardClass = "rounded-lg border border-border bg-card shadow-xs"
