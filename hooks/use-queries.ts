"use client"

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"

import {
  createCustomer,
  createJetski,
  createOutlet,
  getAuditLogs,
  getBookingById,
  getBookingReport,
  getBookings,
  getCustomers,
  getDashboardReport,
  getDroneRates,
  getEquipments,
  getEquipmentTypes,
  getFuelReport,
  getJetskiRates,
  getJetskis,
  getOutlets,
  getParasailingRates,
  getPaymentMethods,
  getPermissions,
  getRevenueReport,
  getRoles,
  getScheduler,
  getUOMs,
  getUsers,
  getUtilizationReport,
  updateCustomer,
  updateJetski,
  updateOutlet,
  type CreateCustomerInput,
  type CreateJetskiInput,
  type CreateOutletInput,
  type UpdateCustomerInput,
  type UpdateJetskiInput,
  type UpdateOutletInput,
} from "@/lib/api-client"
import { queryKeys } from "@/lib/query-keys"

/* ==========================================================================
 * QUERIES (Data Fetching dengan Caching & Automatic Background Refresh)
 * ========================================================================== */

export function useDashboardQuery() {
  return useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: getDashboardReport,
  })
}

export function useJetskisQuery() {
  return useQuery({
    queryKey: queryKeys.jetskis.all,
    queryFn: getJetskis,
  })
}

export function useOutletsQuery() {
  return useQuery({
    queryKey: queryKeys.outlets.all,
    queryFn: getOutlets,
  })
}

export function useCustomersQuery() {
  return useQuery({
    queryKey: queryKeys.customers.all,
    queryFn: getCustomers,
  })
}

export function useBookingsQuery(status?: string, date?: string, customerId?: number) {
  return useQuery({
    queryKey: queryKeys.bookings.all(status, date, customerId),
    queryFn: () => getBookings(status, date, customerId),
  })
}

export function useBookingDetailQuery(id?: number) {
  return useQuery({
    queryKey: queryKeys.bookings.detail(id ?? 0),
    queryFn: () => getBookingById(id!),
    enabled: Boolean(id && id > 0),
  })
}

export function useSchedulerQuery(date?: string, outletId?: number) {
  return useQuery({
    queryKey: queryKeys.scheduler(date, outletId),
    queryFn: () => getScheduler(date, outletId),
  })
}

export function useJetskiRatesQuery() {
  return useQuery({
    queryKey: queryKeys.rates.jetski,
    queryFn: getJetskiRates,
  })
}

export function useParasailingRatesQuery() {
  return useQuery({
    queryKey: queryKeys.rates.parasailing,
    queryFn: getParasailingRates,
  })
}

export function useDroneRatesQuery(serviceType?: "JETSKI" | "PARASAILING") {
  return useQuery({
    queryKey: queryKeys.rates.drone(serviceType),
    queryFn: () => getDroneRates(serviceType),
  })
}

export function useEquipmentsQuery() {
  return useQuery({
    queryKey: queryKeys.equipment.all,
    queryFn: getEquipments,
  })
}

export function useEquipmentTypesQuery() {
  return useQuery({
    queryKey: queryKeys.equipment.types,
    queryFn: getEquipmentTypes,
  })
}

export function useUOMsQuery() {
  return useQuery({
    queryKey: queryKeys.equipment.uoms,
    queryFn: getUOMs,
  })
}

export function useUsersQuery() {
  return useQuery({
    queryKey: queryKeys.users.all,
    queryFn: getUsers,
  })
}

export function useRolesQuery() {
  return useQuery({
    queryKey: queryKeys.roles.all,
    queryFn: getRoles,
  })
}

export function usePermissionsQuery() {
  return useQuery({
    queryKey: queryKeys.roles.permissions,
    queryFn: getPermissions,
  })
}

export function usePaymentMethodsQuery() {
  return useQuery({
    queryKey: queryKeys.paymentMethods.all,
    queryFn: getPaymentMethods,
  })
}

export function useAuditLogsQuery(
  dateFrom?: string,
  dateTo?: string,
  limit?: number,
  activityCode?: string,
  entityType?: string,
  entityCode?: string
) {
  return useQuery({
    queryKey: queryKeys.auditLogs(dateFrom, dateTo, limit, activityCode, entityType, entityCode),
    queryFn: () => getAuditLogs(dateFrom, dateTo, limit, activityCode, entityType, entityCode),
  })
}

export function useRevenueReportQuery(startDate?: string, endDate?: string) {
  return useQuery({
    queryKey: queryKeys.reports.revenue(startDate, endDate),
    queryFn: () => getRevenueReport(startDate, endDate),
  })
}

export function useBookingReportQuery(startDate?: string, endDate?: string, status?: string) {
  return useQuery({
    queryKey: queryKeys.reports.booking(startDate, endDate, status),
    queryFn: () => getBookingReport(startDate, endDate, status),
  })
}

export function useUtilizationReportQuery(startDate?: string, endDate?: string) {
  return useQuery({
    queryKey: queryKeys.reports.utilization(startDate, endDate),
    queryFn: () => getUtilizationReport(startDate, endDate),
  })
}

export function useFuelReportQuery(startDate?: string, endDate?: string) {
  return useQuery({
    queryKey: queryKeys.reports.fuel(startDate, endDate),
    queryFn: () => getFuelReport(startDate, endDate),
  })
}

/* ==========================================================================
 * MUTATIONS (Aksi Tambah/Ubah Data dengan Auto-Invalidation Cache)
 * ========================================================================== */

export function useCreateJetskiMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateJetskiInput) => createJetski(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.jetskis.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
    },
  })
}

export function useUpdateJetskiMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpdateJetskiInput }) => updateJetski(id, input),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.jetskis.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.jetskis.detail(variables.id) })
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard })
    },
  })
}

export function useCreateCustomerMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateCustomerInput) => createCustomer(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.customers.all })
    },
  })
}

export function useUpdateCustomerMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpdateCustomerInput }) => updateCustomer(id, input),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.customers.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.customers.detail(variables.id) })
    },
  })
}

export function useCreateOutletMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateOutletInput) => createOutlet(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.outlets.all })
    },
  })
}

export function useUpdateOutletMutation() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: UpdateOutletInput }) => updateOutlet(id, input),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: queryKeys.outlets.all })
      queryClient.invalidateQueries({ queryKey: queryKeys.outlets.detail(variables.id) })
    },
  })
}
