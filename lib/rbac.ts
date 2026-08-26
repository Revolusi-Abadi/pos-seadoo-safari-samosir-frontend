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
  "OPERATION_EXECUTE",
  "OPERATION_VIEW",
  "FUEL_MANAGE",
  "FUEL_VIEW",
  "REPORT_VIEW",
  "AUDIT_VIEW",
] as const

export type Permission = (typeof permissions)[number]
export type Role = "ADMIN" | "SPV" | "KASIR" | "OPR"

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
  "/operasional": "OPERATION_VIEW",
  "/operasional-jetski": "OPERATION_VIEW",
  "/operasional-jetski/antrean": "OPERATION_VIEW",
  "/operasional-jetski/sesi-aktif": "OPERATION_VIEW",
  "/operasional-jetski/armada": "OPERATION_VIEW",
  "/operasional-parasailing": "OPERATION_VIEW",
  "/operasional-parasailing/antrean": "OPERATION_VIEW",
  "/operasional-parasailing/sesi-aktif": "OPERATION_VIEW",
  "/antrean": "OPERATION_VIEW",
  "/update-paket": "AUTH_VOID",
  "/jetski": "OPERATION_VIEW",
  "/jetski/create": "OPERATION_VIEW",
  "/equipment": "MASTER_MANAGE",
  "/equipment/create": "MASTER_MANAGE",
  "/pembayaran": "PAYMENT_VIEW",
  "/payment-method": "PAYMENT_VIEW",
  "/customers": "CUSTOMER_VIEW",
  "/customers/create": "CUSTOMER_MANAGE",
  "/users": "USER_MANAGE",
  "/users/create": "USER_MANAGE",
  "/roles": "USER_MANAGE",
  "/outlets": "MASTER_MANAGE",
  "/rates/jetski": "MASTER_MANAGE",
  "/rates/parasailing": "MASTER_MANAGE",
  "/rates/drone": "MASTER_MANAGE",
  "/rates/drone-jetski": "MASTER_MANAGE",
  "/rates/drone-parasailing": "MASTER_MANAGE",
  "/inventory/fuel": "FUEL_VIEW",
  "/reports/reservasi": "REPORT_VIEW",
  "/reports/pendapatan": "REPORT_VIEW",
  "/reports/utilisasi": "REPORT_VIEW",
  "/reports/bbm": "REPORT_VIEW",
  "/reports/audit": "REPORT_VIEW",
}

export function hasPermission(user: AuthUser | null, permission: Permission) {
  return user ? user.permissions.includes(permission) : false
}

export function getDefaultRoute(user: AuthUser | null) {
  return Object.keys(routePermissions).find((route) => hasPermission(user, routePermissions[route])) ?? "/login"
}
