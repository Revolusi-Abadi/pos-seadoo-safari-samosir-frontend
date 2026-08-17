import type { AuthUser } from "@/lib/api-client"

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
  2: "KASIR",
  3: "SPV",
  4: "OPR",
}

const rolePermissions: Record<Role, readonly Permission[]> = {
  ADMIN: permissions,
  SPV: [
    "CUSTOMER_VIEW",
    "BOOKING_VIEW",
    "ORDER_VIEW",
    "PAYMENT_VIEW",
    "AUTH_VOID",
    "AUTH_EXTENSION",
    "OPERATION_VIEW",
    "FUEL_VIEW",
    "REPORT_VIEW",
  ],
  KASIR: [
    "CUSTOMER_MANAGE",
    "CUSTOMER_VIEW",
    "BOOKING_MANAGE",
    "BOOKING_VIEW",
    "ORDER_MANAGE",
    "ORDER_VIEW",
    "PAYMENT_MANAGE",
    "PAYMENT_VIEW",
    "OPERATION_VIEW",
  ],
  OPR: [
    "OPERATION_EXECUTE",
    "OPERATION_VIEW",
    "FUEL_MANAGE",
    "FUEL_VIEW",
    "BOOKING_VIEW",
  ],
}

export const routePermissions: Record<string, Permission> = {
  "/dashboard": "REPORT_VIEW",
  "/reservasi": "BOOKING_VIEW",
  "/operasional": "OPERATION_VIEW",
  "/pembayaran": "PAYMENT_VIEW",
  "/inventory-bbm": "FUEL_VIEW",
  "/customers": "CUSTOMER_VIEW",
  "/users": "USER_MANAGE",
  "/reports": "REPORT_VIEW",
}

export function getRole(user: AuthUser | null): Role | null {
  return user ? roleById[user.role_id] ?? null : null
}

export function hasPermission(user: AuthUser | null, permission: Permission) {
  const role = getRole(user)
  return role ? rolePermissions[role].includes(permission) : false
}

export function getDefaultRoute(user: AuthUser | null) {
  return Object.keys(routePermissions).find((route) => hasPermission(user, routePermissions[route])) ?? "/login"
}
