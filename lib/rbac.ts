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

const roleById: Record<number, Role> = {
  1: "ADMIN",
  2: "SPV",
  3: "KASIR",
  4: "OPR",
}

export const routePermissions: Record<string, Permission> = {
  "/dashboard": "REPORT_VIEW",
  "/reservasi": "BOOKING_VIEW",
  "/operasional": "OPERATION_VIEW",
  "/pembayaran": "PAYMENT_VIEW",
  "/inventory-bbm": "FUEL_VIEW",
  "/customers": "CUSTOMER_VIEW",
  "/customers/create": "CUSTOMER_MANAGE",
  "/users": "USER_MANAGE",
  "/users/create": "USER_MANAGE",
  "/outlets": "MASTER_MANAGE",
  "/reports": "REPORT_VIEW",
}

export function getRole(user: AuthUser | null): Role | null {
  return user ? roleById[user.role_id] ?? null : null
}

export function hasPermission(user: AuthUser | null, permission: Permission) {
  return user ? user.permissions.includes(permission) : false
}

export function getDefaultRoute(user: AuthUser | null) {
  return Object.keys(routePermissions).find((route) => hasPermission(user, routePermissions[route])) ?? "/login"
}
