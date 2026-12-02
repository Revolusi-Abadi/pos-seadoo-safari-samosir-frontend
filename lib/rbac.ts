import type { AuthUser } from "@/lib/api-client"

// Canonical permission list kept only for typing/UI options; actual grants come from the JWT `permissions` claim.
export const permissions = [
  "USER_MANAGE",
  "MASTER_MANAGE",
  "CUSTOMER_MANAGE",
  "CUSTOMER_VIEW",
  "BOOKING_MANAGE",
  "BOOKING_VIEW",
  "ORDER_MANAGE",
  "ORDER_VIEW",
  "PAYMENT_MANAGE",
  "PAYMENT_VIEW",
  "AUTH_VOID",
  "AUTH_EXTENSION",
  "BOOKING_CUSTOM_MANAGE",
  "OPERATION_EXECUTE",
  "OPERATION_VIEW",
  "FUEL_MANAGE",
  "FUEL_VIEW",
  "REPORT_VIEW",
  "AUDIT_VIEW",
  "PILOT_DELIVERY",
] as const

export type Permission = (typeof permissions)[number]
export type Role = "ADMIN" | "SPV" | "KASIR" | "OPR" | "FINANCE" | "PILOT"

export type RoleDefinition = {
  id: number
  code: Role
  label: string
  description: string
}

export const ROLES: readonly RoleDefinition[] = [
  { id: 1, code: "ADMIN", label: "ADMIN", description: "Administrator" },
  { id: 2, code: "SPV", label: "SPV", description: "Supervisor" },
  { id: 3, code: "KASIR", label: "KASIR", description: "Kasir / Front Desk" },
  { id: 4, code: "OPR", label: "OPR", description: "Operator Lapangan" },
  { id: 5, code: "FINANCE", label: "FINANCE", description: "Finance" },
  { id: 6, code: "PILOT", label: "PILOT", description: "Pilot Drone" },
] as const

export const roleById: Record<number, RoleDefinition> = Object.fromEntries(
  ROLES.map((role) => [role.id, role])
)

export const roleLabels: Record<number, string> = Object.fromEntries(
  ROLES.map((role) => [role.id, role.label])
)

export const roleDescriptions: Record<number, string> = Object.fromEntries(
  ROLES.map((role) => [role.id, role.description])
)

export const roleFilterOptions = [
  { value: "ALL", label: "Semua Role" },
  ...ROLES.map((role) => ({
    value: String(role.id),
    label: `${role.label} (${role.description})`,
  })),
] as const

export function getRole(user: AuthUser | null): Role | null {
  return user ? roleById[user.role_id]?.code ?? null : null
}

export function getRoleLabel(roleId: number): string {
  return roleLabels[roleId] ?? `Role ${roleId}`
}

export function getRoleDescription(roleId: number): string {
  return roleDescriptions[roleId] ?? `Role ${roleId}`
}

export const routePermissions: Record<string, Permission> = {
  "/dashboard": "REPORT_VIEW",
  "/reservasi": "BOOKING_VIEW",
  "/reservasi-custom": "BOOKING_CUSTOM_MANAGE",
  "/operasional": "OPERATION_VIEW",
  "/operasional-jetski": "OPERATION_VIEW",
  "/operasional-parasailing": "OPERATION_VIEW",
  "/operasional-partner": "OPERATION_VIEW",
  "/antrean": "BOOKING_VIEW",
  "/update-paket": "AUTH_VOID",
  "/jetski": "OPERATION_VIEW",
  "/crew": "MASTER_MANAGE",
  "/captains": "MASTER_MANAGE",
  "/pilots": "MASTER_MANAGE",
  "/equipment": "MASTER_MANAGE",
  "/pembayaran": "PAYMENT_VIEW",
  "/close-transaksi": "PAYMENT_MANAGE",
  "/closing-today": "REPORT_VIEW",
  "/payment-method": "PAYMENT_VIEW",
  "/bbm": "MASTER_MANAGE",
  "/customers": "CUSTOMER_VIEW",
  "/users": "USER_MANAGE",
  "/roles": "USER_MANAGE",
  "/outlets": "MASTER_MANAGE",
  "/rates": "MASTER_MANAGE",
  "/inventory": "FUEL_VIEW",
  "/inventory/fuel": "FUEL_VIEW",
  "/reports": "REPORT_VIEW",
  "/reports/reservasi": "REPORT_VIEW",
  "/reports/pendapatan": "REPORT_VIEW",
  "/reports/top-selling": "REPORT_VIEW",
  "/reports/captain": "REPORT_VIEW",
  "/reports/utilisasi": "REPORT_VIEW",
  "/reports/bbm": "REPORT_VIEW",
  "/reports/drone": "REPORT_VIEW",
  "/reports/customer-partner": "REPORT_VIEW",
  "/reports/wahana-partner": "REPORT_VIEW",
  "/reports/audit": "REPORT_VIEW",
  "/pilot": "PILOT_DELIVERY",
  "/pilot/dashboard": "PILOT_DELIVERY",
  "/pilot/deliveries": "PILOT_DELIVERY",
}

export function getRequiredPermissionForRoute(pathname: string): Permission | null {
  // Exact match first
  if (routePermissions[pathname]) {
    return routePermissions[pathname]
  }

  // Prefix match sorted by length descending
  const matchedPrefix = Object.keys(routePermissions)
    .sort((a, b) => b.length - a.length)
    .find((route) => pathname === route || pathname.startsWith(route + "/"))

  return matchedPrefix ? routePermissions[matchedPrefix] : null
}

export function isRouteAllowedForFinance(pathname: string): boolean {
  const forbiddenPrefixes = [
    "/dashboard",
    "/reservasi",
    "/operasional",
    "/operasional-jetski",
    "/operasional-parasailing",
    "/operasional-partner",
    "/jetski",
    "/rates",
    "/crew",
    "/equipment",
    "/customers",
    "/payment-method",
    "/outlets",
    "/users",
    "/roles",
    "/inventory",
    "/pembayaran",
    "/close-transaksi",
  ]
  return !forbiddenPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix + "/")
  )
}

export function canAccessRoute(user: AuthUser | null, pathname: string): boolean {
  if (!user) return false

  const isFinance = user.role_name?.toUpperCase() === "FINANCE" || user.role_id === 5
  if (isFinance) {
    if (!isRouteAllowedForFinance(pathname)) {
      return false
    }
  }

  // Kasir & pengguna lain yang memiliki PAYMENT_VIEW atau BOOKING_VIEW diizinkan melihat Laporan Pendapatan, Laporan Pilot Drone, & Laporan Reservasi
  const bookingOrPaymentViewAllowedReports = ["/reports/pendapatan", "/reports/drone", "/reports/reservasi"]
  if (bookingOrPaymentViewAllowedReports.some((route) => pathname === route || pathname.startsWith(route + "/"))) {
    return hasPermission(user, "REPORT_VIEW") || hasPermission(user, "PAYMENT_VIEW") || hasPermission(user, "BOOKING_VIEW")
  }

  const requiredPermission = getRequiredPermissionForRoute(pathname)
  if (!requiredPermission) return true

  return hasPermission(user, requiredPermission)
}

export function hasPermission(user: AuthUser | null, permission: Permission) {
  if (!user) return false

  // Strict guard for FINANCE role
  const isFinance = user.role_name?.toUpperCase() === "FINANCE" || user.role_id === 5
  if (isFinance) {
    const allowedFinancePermissions: readonly Permission[] = [
      "REPORT_VIEW",
      "AUDIT_VIEW",
      "AUTH_VOID",
      "BOOKING_VIEW",
      "OPERATION_VIEW",
    ]
    if (!allowedFinancePermissions.includes(permission)) {
      return false
    }
  }

  return user.permissions.includes(permission)
}

export function getDefaultRoute(user: AuthUser | null) {
  if (!user) return "/login"

  const isFinance = user.role_name?.toUpperCase() === "FINANCE" || user.role_id === 5
  if (isFinance) return "/antrean"

  const isPilot = user.role_name?.toUpperCase() === "PILOT" || user.role_id === 6
  if (isPilot) return "/pilot/dashboard"

  if (hasPermission(user, "REPORT_VIEW")) return "/dashboard"
  if (hasPermission(user, "AUTH_VOID")) return "/update-paket"
  if (hasPermission(user, "BOOKING_VIEW")) return "/reservasi"
  if (hasPermission(user, "OPERATION_VIEW")) return "/operasional-jetski/antrean"
  if (hasPermission(user, "PAYMENT_VIEW")) return "/pembayaran"
  return Object.keys(routePermissions).find((route) => hasPermission(user, routePermissions[route])) ?? "/login"
}
