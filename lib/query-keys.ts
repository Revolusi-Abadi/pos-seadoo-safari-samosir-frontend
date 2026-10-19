/**
 * Query Key Factory tersentralisasi untuk menjaga konsistensi invalidasi cache
 */
export const queryKeys = {
  dashboard: ["dashboard"] as const,
  jetskis: {
    all: ["jetskis"] as const,
    detail: (id: number) => ["jetskis", id] as const,
  },
  outlets: {
    all: ["outlets"] as const,
    detail: (id: number) => ["outlets", id] as const,
  },
  customers: {
    all: ["customers"] as const,
    detail: (id: number) => ["customers", id] as const,
  },
  bookings: {
    all: (status?: string, date?: string, customerId?: number) =>
      ["bookings", { status, date, customerId }] as const,
    detail: (id: number) => ["bookings", "detail", id] as const,
  },
  scheduler: (date?: string, outletId?: number) =>
    ["scheduler", { date, outletId }] as const,
  rates: {
    jetski: ["rates", "jetski"] as const,
    parasailing: ["rates", "parasailing"] as const,
    drone: (serviceType?: "JETSKI" | "PARASAILING") =>
      ["rates", "drone", { serviceType }] as const,
  },
  equipment: {
    all: ["equipment"] as const,
    types: ["equipment", "types"] as const,
    uoms: ["equipment", "uoms"] as const,
  },
  users: {
    all: ["users"] as const,
    detail: (id: number) => ["users", id] as const,
  },
  roles: {
    all: ["roles"] as const,
    permissions: ["roles", "permissions"] as const,
  },
  paymentMethods: {
    all: ["payment-methods"] as const,
  },
  reports: {
    revenue: (startDate?: string, endDate?: string) =>
      ["reports", "revenue", { startDate, endDate }] as const,
    booking: (startDate?: string, endDate?: string, status?: string) =>
      ["reports", "booking", { startDate, endDate, status }] as const,
    utilization: (startDate?: string, endDate?: string) =>
      ["reports", "utilization", { startDate, endDate }] as const,
    fuel: (startDate?: string, endDate?: string) =>
      ["reports", "fuel", { startDate, endDate }] as const,
  },
  auditLogs: (
    dateFrom?: string,
    dateTo?: string,
    limit?: number,
    activityCode?: string,
    entityType?: string,
    entityCode?: string
  ) =>
    [
      "audit-logs",
      { dateFrom, dateTo, limit, activityCode, entityType, entityCode },
    ] as const,
  closing: {
    cashierToday: ["closing", "today", "cashier"] as const,
    cashierByDate: (date?: string) => ["closing", "today", "cashier", { date }] as const,
    financeToday: ["closing", "today", "finance"] as const,
    financeByDate: (date?: string) => ["closing", "today", "finance", { date }] as const,
  },
}
