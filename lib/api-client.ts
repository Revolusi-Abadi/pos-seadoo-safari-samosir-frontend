const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "/api"

const TOKEN_STORAGE_KEY = "seadoo_jwt_token"
const USER_STORAGE_KEY = "seadoo_user"
const SESSION_EVENT = "seadoo-session-change"
let cachedSessionRaw: string | null | undefined
let cachedSessionUser: AuthUser | null = null

export type ApiEnvelope<T> = {
  status: "success" | "error"
  code: number
  message: string
  data?: T
  errors?: string
  timestamp: string
}

export class ApiError extends Error {
  code: number
  errors?: string

  constructor(message: string, code: number, errors?: string) {
    super(message)
    this.name = "ApiError"
    this.code = code
    this.errors = errors
  }
}

export type AuthUser = {
  user_id: number
  username: string
  role_id: number
  outlet_id: number | null
  role_name: string
  user_name: string
  permissions: string[]
  exp: number
}

type JwtClaims = {
  exp: number
  permissions: string[]
  role_id: number
  role_name: string
  user_id: number
  user_name: string
  username: string
}

// Decodes the JWT payload (base64url) without verifying the signature; the API is the source of trust.
function decodeJwtClaims(token: string): JwtClaims | null {
  try {
    const payload = token.split(".")[1]
    if (!payload) return null
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/")
    const json = decodeURIComponent(
      atob(base64)
        .split("")
        .map((char) => `%${char.charCodeAt(0).toString(16).padStart(2, "0")}`)
        .join("")
    )
    return JSON.parse(json) as JwtClaims
  } catch {
    return null
  }
}

export function isTokenExpired(exp: number) {
  return Date.now() >= exp * 1000
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null
  const token = window.localStorage.getItem(TOKEN_STORAGE_KEY)
  if (!token) return null
  const user = getSessionUser()
  if (user && isTokenExpired(user.exp)) {
    clearSession()
    return null
  }
  return token
}

export function setSession(token: string, outletId: number | null) {
  if (typeof window === "undefined") return
  const claims = decodeJwtClaims(token)
  if (!claims) {
    throw new ApiError("Token JWT tidak valid.", 0)
  }
  const user: AuthUser = {
    user_id: claims.user_id,
    username: claims.username,
    role_id: claims.role_id,
    outlet_id: outletId,
    role_name: claims.role_name,
    user_name: claims.user_name,
    permissions: claims.permissions,
    exp: claims.exp,
  }
  window.localStorage.setItem(TOKEN_STORAGE_KEY, token)
  window.localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(user))
  window.dispatchEvent(new Event(SESSION_EVENT))
}

export function getSessionUser(): AuthUser | null {
  if (typeof window === "undefined") return null
  const raw = window.localStorage.getItem(USER_STORAGE_KEY)
  if (raw === cachedSessionRaw) return cachedSessionUser
  cachedSessionRaw = raw
  if (!raw) {
    cachedSessionUser = null
    return null
  }
  try {
    cachedSessionUser = JSON.parse(raw) as AuthUser
  } catch {
    cachedSessionUser = null
  }
  return cachedSessionUser
}

export function clearSession() {
  if (typeof window === "undefined") return
  window.localStorage.removeItem(TOKEN_STORAGE_KEY)
  window.localStorage.removeItem(USER_STORAGE_KEY)
  window.dispatchEvent(new Event(SESSION_EVENT))
}

export function subscribeToSession(listener: () => void) {
  if (typeof window === "undefined") return () => undefined
  window.addEventListener(SESSION_EVENT, listener)
  window.addEventListener("storage", listener)
  return () => {
    window.removeEventListener(SESSION_EVENT, listener)
    window.removeEventListener("storage", listener)
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getToken()
  const headers = new Headers(options.headers)
  headers.set("Content-Type", "application/json")
  if (token) {
    headers.set("Authorization", `Bearer ${token}`)
  }

  console.log("API request")
  console.log("  path:", path)
  console.log("  method:", options.method ?? "awkoakwo")
  console.log("  headers:", Object.fromEntries(headers.entries()))
  console.log("  body:", options.body)
  console.log("  options:", options)
  console.log("  URL Front-End:", window.location.href)


  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers })
  } catch {
    throw new ApiError("Tidak dapat terhubung ke server API.", 0)
  }

  const envelope = (await response.json().catch(() => null)) as ApiEnvelope<T> | null

  console.log("API response")
  console.log("  status:", response.status)
  console.log("  headers:", Object.fromEntries(response.headers.entries()))
  console.log("  body:", envelope)

  if (!response.ok || !envelope || envelope.status === "error") {
    throw new ApiError(
      envelope?.message ?? `Permintaan gagal (${response.status})`,
      envelope?.code ?? response.status,
      envelope?.errors
    )
  }

  return envelope.data as T
}

export function apiGet<T>(path: string) {
  return request<T>(path, { method: "GET" })
}

export function apiPost<T>(path: string, body?: unknown) {
  return request<T>(path, { method: "POST", body: body ? JSON.stringify(body) : undefined })
}

export function apiPut<T>(path: string, body?: unknown) {
  return request<T>(path, { method: "PUT", body: body ? JSON.stringify(body) : undefined })
}

export function apiDelete<T>(path: string) {
  return request<T>(path, { method: "DELETE" })
}

export type LoginResponse = {
  token: string
  user_id: number
  username: string
  role_id: number
  outlet_id: number | null
}

export function login(username: string, password: string) {
  return apiPost<LoginResponse>("/auth/login", { username, password })
}

export type JetskiStatus =
  | "AVAILABLE"
  | "IN_USE"
  | "MAINTENANCE"
  | "OUT_OF_SERVICE"

export type Jetski = {
  jetski_id: number
  jetski_code: string
  jetski_name: string
  registration_number?: string | null
  status: JetskiStatus
  hour_meter: number
  outlet_id?: number | null
  outlet?: Outlet | null
  created_at?: string
  created_by?: number | null
  updated_at?: string | null
  updated_by?: number | null
}

export function getJetskis() {
  return apiGet<Jetski[]>("/backoffice/jetskis")
}

export type CreateJetskiInput = {
  jetski_name: string
  registration_number?: string
  status?: JetskiStatus
  hour_meter?: number
  outlet_id: number
}

export function createJetski(input: CreateJetskiInput) {
  return apiPost<Jetski>("/backoffice/jetskis", input)
}

export type UpdateJetskiInput = {
  jetski_name: string
  registration_number?: string
  status: JetskiStatus
  hour_meter: number
  outlet_id?: number | null
}

export function updateJetski(id: number, input: UpdateJetskiInput) {
  return apiPut<Jetski>(`/backoffice/jetskis/${id}`, input)
}

export type DashboardReport = {
  revenue_today: number
  revenue_mtd: number
  revenue_ytd: number
  booking_today: number
  active_rental: number
  available_jetski: number
  reserved_jetski: number
  in_use_jetski: number
  maintenance_jetski: number
  total_jetski: number
}

export function getDashboardReport() {
  return apiGet<DashboardReport>("/backoffice/reports/dashboard")
}

export type Customer = {
  customer_id: number
  customer_code: string
  customer_name: string
  phone_number?: string | null
  identity_number?: string | null
  email?: string | null
  address?: string | null
  is_active: boolean
  created_at: string
  created_by?: number | null
  updated_at?: string | null
  updated_by?: number | null
}

export function getCustomers() {
  return apiGet<Customer[]>("/backoffice/customers")
}

export type CreateCustomerInput = {
  customer_name: string
  phone_number?: string
  identity_number?: string
  email?: string
  address?: string
}

export function createCustomer(input: CreateCustomerInput) {
  return apiPost<Customer>("/backoffice/customers", input)
}

export type UpdateCustomerInput = {
  customer_name: string
  phone_number?: string
  identity_number?: string
  email?: string
  address?: string
  is_active: boolean
}

export function updateCustomer(id: number, input: UpdateCustomerInput) {
  return apiPut<Customer>(`/backoffice/customers/${id}`, input)
}

export type BackofficeUser = {
  user_id: number
  user_code: string
  username: string
  user_name: string
  email?: string | null
  phone_number?: string | null
  role_id: number
  outlet_id?: number | null
  is_active: boolean
  created_at?: string
  created_by?: number | null
  updated_at?: string | null
  updated_by?: number | null
}

export type CreateUserInput = {
  username: string
  user_name: string
  email?: string
  phone_number?: string
  role_id: number
  outlet_id: number
  password: string
}

export function getUsers() {
  return apiGet<BackofficeUser[]>("/backoffice/users")
}

export function createUser(input: CreateUserInput) {
  return apiPost<BackofficeUser>("/backoffice/users", input)
}

export type UpdateUserInput = {
  user_name: string
  email?: string
  phone_number?: string
  role_id: number
  outlet_id?: number | null
}

export function updateUser(id: number, input: UpdateUserInput) {
  return apiPut<BackofficeUser>(`/backoffice/users/${id}`, input)
}

export function updateUserStatus(id: number, isActive: boolean) {
  return apiPut<BackofficeUser>(`/backoffice/users/${id}/status`, { is_active: isActive })
}

export type Outlet = {
  outlet_id: number
  outlet_code: string
  outlet_name: string
  address?: string | null
  phone_number?: string | null
  is_active: boolean
  created_at?: string
  created_by?: number | null
  updated_at?: string | null
  updated_by?: number | null
}

export function getOutlets() {
  return apiGet<Outlet[]>("/backoffice/outlets")
}

export type CreateOutletInput = {
  outlet_name: string
  address?: string
  phone_number?: string
}

export function createOutlet(input: CreateOutletInput) {
  return apiPost<Outlet>("/backoffice/outlets", input)
}

export type UpdateOutletInput = {
  outlet_name: string
  address?: string
  phone_number?: string
  is_active?: boolean
}

export function updateOutlet(id: number, input: UpdateOutletInput) {
  return apiPut<Outlet>(`/backoffice/outlets/${id}`, input)
}

export type PaymentMethod = {
  payment_method_id: number
  payment_method_code: string
  payment_method_name: string
  is_active: boolean
  created_at?: string
  updated_at?: string
}

export function getPaymentMethods() {
  return apiGet<PaymentMethod[]>("/backoffice/payment-methods")
}

export type CreatePaymentMethodInput = {
  payment_method_code?: string
  payment_method_name: string
}

export function createPaymentMethod(input: CreatePaymentMethodInput) {
  return apiPost<PaymentMethod>("/backoffice/payment-methods", input)
}

export type UpdatePaymentMethodInput = {
  payment_method_code?: string
  payment_method_name: string
  is_active: boolean
}

export function updatePaymentMethod(id: number, input: UpdatePaymentMethodInput) {
  return apiPut<PaymentMethod>(`/backoffice/payment-methods/${id}`, input)
}

export type JetskiRate = {
  jetski_rate_id: number
  rate_name: string
  duration_minutes: number
  price: number
  remark?: string | null
  created_at: string
  created_by?: number | null
  creator?: BackofficeUser | null
}

export type CreateJetskiRateInput = {
  rate_name: string
  duration_minutes: number
  price: number
  remark?: string
}

export type ParasailingRate = {
  parasailing_rate_id: number
  rate_name: string
  duration_minutes: number
  price: number
  remark?: string | null
  created_at: string
  created_by?: number | null
  creator?: BackofficeUser | null
}

export type CreateParasailingRateInput = {
  rate_name: string
  duration_minutes: number
  price: number
  remark?: string
}
export type DroneRate = {
  drone_rate_id: number
  rate_name: string
  price: number
  captain_commission?: number
  pilot_commission?: number // backward compatible
  remark?: string | null
  created_at: string
  created_by?: number | null
  creator?: BackofficeUser | null
}

export type CreateDroneRateInput = {
  rate_name: string
  price: number
  captain_commission?: number
  pilot_commission?: number
  remark?: string
}

export function getJetskiRates() {
  return apiGet<JetskiRate[]>("/backoffice/rates/jetski")
}

export function createJetskiRate(input: CreateJetskiRateInput) {
  return apiPost<JetskiRate>("/backoffice/rates/jetski", input)
}

export function updateJetskiRate(id: number, input: CreateJetskiRateInput) {
  return apiPut<JetskiRate>(`/backoffice/rates/jetski/${id}`, input)
}

export function deleteJetskiRate(id: number) {
  return apiDelete<void>(`/backoffice/rates/jetski/${id}`)
}

export function getParasailingRates() {
  return apiGet<ParasailingRate[]>("/backoffice/rates/parasailing")
}

export function createParasailingRate(input: CreateParasailingRateInput) {
  return apiPost<ParasailingRate>("/backoffice/rates/parasailing", input)
}

export function updateParasailingRate(id: number, input: CreateParasailingRateInput) {
  return apiPut<ParasailingRate>(`/backoffice/rates/parasailing/${id}`, input)
}

export function deleteParasailingRate(id: number) {
  return apiDelete<void>(`/backoffice/rates/parasailing/${id}`)
}

export function getDroneRates() {
  return apiGet<DroneRate[]>("/backoffice/rates/drone")
}

export function createDroneRate(input: CreateDroneRateInput) {
  return apiPost<DroneRate>("/backoffice/rates/drone", input)
}

export function updateDroneRate(id: number, input: CreateDroneRateInput) {
  return apiPut<DroneRate>(`/backoffice/rates/drone/${id}`, input)
}

export function deleteDroneRate(id: number) {
  return apiDelete<void>(`/backoffice/rates/drone/${id}`)
}

/* ==========================================
 * EQUIPMENT & MASTER
 * ========================================== */
export type EquipmentType = {
  equipment_type_id: number
  type_code: string
  type_name: string
  description?: string | null
  is_active: boolean
}

export function getEquipmentTypes() {
  return apiGet<EquipmentType[]>("/backoffice/equipment-types")
}

export type UOM = {
  uom_id: number
  uom_code: string
  uom_name: string
  is_active: boolean
}

export function getUOMs() {
  return apiGet<UOM[]>("/backoffice/uoms")
}

/* ==========================================
 * MASTER DATA: EQUIPMENTS
 * ========================================== */
export type Equipment = {
  equipment_id: number
  equipment_code: string
  equipment_name: string
  equipment_type_id?: number | null
  equipment_type?: EquipmentType | null
  rental_price: number
  uom_id: number
  uom?: UOM | null
  status: "ACTIVE" | "INACTIVE" | "MAINTENANCE"
  created_at?: string
  created_by?: number | null
  updated_at?: string | null
  updated_by?: number | null
}

export type CreateEquipmentInput = {
  equipment_code?: string
  equipment_name: string
  equipment_type_id?: number | null
  rental_price: number
  uom_id: number
  status: string
}

export function getEquipments() {
  return apiGet<Equipment[]>("/backoffice/equipments")
}

export function createEquipment(input: CreateEquipmentInput) {
  return apiPost<Equipment>("/backoffice/equipments", input)
}

export type UpdateEquipmentInput = {
  equipment_name: string
  equipment_type_id?: number | null
  rental_price: number
  uom_id: number
  status: string
}

export function updateEquipment(id: number, input: UpdateEquipmentInput) {
  return apiPut<Equipment>(`/backoffice/equipments/${id}`, input)
}

/* ==========================================
 * ROLES & PERMISSIONS
 * ========================================== */
export type Permission = {
  permission_id: number
  permission_code: string
  permission_name: string
  module_name: string
  description?: string | null
  is_active: boolean
}

export type RolePermission = {
  role_permission_id: number
  role_id: number
  permission_id: number
  permission?: Permission | null
}

export type Role = {
  role_id: number
  role_code: string
  role_name: string
  description?: string | null
  is_active: boolean
  permissions?: Permission[]
  role_permissions?: RolePermission[]
}

export function getRoles() {
  return apiGet<Role[]>("/backoffice/roles")
}

export function getPermissions() {
  return apiGet<Permission[]>("/backoffice/roles/permissions")
}

export function updateRolePermissions(roleId: number, permissionIds: number[]) {
  return apiPut<{ message: string }>(`/backoffice/roles/${roleId}/permissions`, {
    permission_ids: permissionIds,
  })
}

/* ==========================================
 * SCHEDULER & DISPATCHER
 * ========================================== */
export type SlotDTO = {
  time: string
  status: "AVAILABLE" | "RESERVED" | "IN_USE" | "MAINTENANCE" | "OUT_OF_SERVICE"
  booking_id?: number
  booking_number?: string
  customer_name?: string
  operation_number?: string
}

export type JetskiScheduleRow = {
  jetski_id: number
  jetski_code: string
  jetski_name: string
  status: "AVAILABLE" | "IN_USE" | "MAINTENANCE" | "OUT_OF_SERVICE"
  fuel_level: number
  hour_meter: number
  slots: SlotDTO[]
}

export type SchedulerResponse = {
  date: string
  total_jetskis: number
  available_count: number
  reserved_count: number
  in_use_count: number
  maintenance_count: number
  out_of_service_count: number
  jetski_rows: JetskiScheduleRow[]
}

export function getScheduler(date?: string, outletId?: number) {
  const params = new URLSearchParams()
  if (date) params.set("date", date)
  if (outletId) params.set("outlet_id", String(outletId))
  const qs = params.toString()
  return apiGet<SchedulerResponse>(`/backoffice/scheduler${qs ? `?${qs}` : ""}`)
}

export type BookingDetail = {
  booking_detail_id: number
  booking_id: number
  item_type: "JETSKI" | "PARASAILING" | "DRONE" | "DRONE_JETSKI" | "DRONE_PARASAILING"
  jetski_rate_id?: number | null
  jetski_rate?: JetskiRate | null
  parasailing_rate_id?: number | null
  parasailing_rate?: ParasailingRate | null
  drone_rate_id?: number | null
  drone_rate?: DroneRate | null
  quantity: number
  rate_name_snapshot?: string | null
  unit_price_snapshot?: number
  unit_price?: number
  duration_minutes: number
  discount_percent?: number
  discount_amount?: number
  subtotal?: number
  amount?: number
  jetski_id?: number | null
  jetski?: Jetski | null
  jetski_code_snapshot?: string | null
  jetski_name_snapshot?: string | null
  pilot_jetski_id?: number | null
  pilot_jetski?: PilotJetski | null
  pilot_parasailing_id?: number | null
  pilot_parasailing?: PilotParasailing | null
  captain_id?: number | null
  captain?: Captain | null
  // backward compatibility fields
  captain_jetski_id?: number | null
  captain_jetski?: PilotJetski | null
  captain_parasailing_id?: number | null
  captain_parasailing?: PilotParasailing | null
  pilot_id?: number | null
  pilot?: Captain | null
}

export type BookingCrew = {
  booking_crew_id?: number
  booking_id?: number
  crew_role: "PILOT_JETSKI" | "PILOT_PARASAILING" | "CAPTAIN" | "PILOT_DRONE_JETSKI" | "PILOT_DRONE_PARASAILING"
  pilot_jetski_id?: number | null
  pilot_jetski?: PilotJetski | null
  pilot_parasailing_id?: number | null
  pilot_parasailing?: PilotParasailing | null
  captain_id?: number | null
  captain?: Captain | null
  pilot_drone_jetski_id?: number | null
  pilot_drone_jetski?: PilotDroneJetski | null
  pilot_drone_parasailing_id?: number | null
  pilot_drone_parasailing?: PilotDroneParasailing | null
}

export type Booking = {
  booking_id: number
  booking_number: string
  booking_date: string
  customer_id: number
  customer?: Customer | null
  start_time: string
  end_time: string
  duration_minutes: number
  pilot_jetski_id?: number | null
  pilot_jetski?: PilotJetski | null
  captain_jetski_id?: number | null
  captain_jetski?: PilotJetski | null
  parasailing_rate_id?: number | null
  parasailing_rate?: ParasailingRate | null
  parasailing_quantity?: number
  parasailing_price: number
  pilot_parasailing_id?: number | null
  pilot_parasailing?: PilotParasailing | null
  captain_parasailing_id?: number | null
  captain_parasailing?: PilotParasailing | null
  drone_jetski_rate_id?: number | null
  drone_jetski_rate?: DroneRate | null
  drone_jetski_quantity?: number
  drone_jetski_price?: number
  drone_parasailing_rate_id?: number | null
  drone_parasailing_rate?: DroneRate | null
  drone_parasailing_quantity?: number
  drone_parasailing_price?: number
  drone_rate_id?: number | null
  drone_rate?: DroneRate | null
  drone_quantity?: number
  drone_price: number
  captain_id?: number | null
  captain?: Captain | null
  pilot_id?: number | null
  pilot?: Captain | null
  additional_fee?: number
  additional_fee_note?: string | null
  subtotal?: number
  discount_percent?: number
  discount_amount?: number
  tax_amount?: number
  status: "DRAFT" | "CONFIRMED" | "PAYMENT" | "CHECKED_IN" | "COMPLETED" | "CANCELLED"
  grand_total: number
  notes?: string | null
  details?: BookingDetail[]
  crews?: BookingCrew[]
  order?: Order | null
  payments?: Payment[]
  rental_operations?: RentalOperation[]
  created_at?: string
  updated_at?: string
}

export type CreateBookingDetailInput = {
  item_type?: "JETSKI" | "PARASAILING" | "DRONE" | "DRONE_JETSKI" | "DRONE_PARASAILING"
  jetski_rate_id?: number
  parasailing_rate_id?: number
  drone_rate_id?: number
  quantity?: number
  unit_price?: number
  price?: number
  duration_minutes?: number
  discount_percent?: number
  discount_amount?: number
  jetski_id?: number
  pilot_jetski_id?: number
  captain_jetski_id?: number
}

export type CreateBookingInput = {
  customer_id: number
  outlet_id?: number
  booking_date: string
  start_time: string
  end_time: string
  duration_minutes?: number
  parasailing_rate_id?: number
  parasailing_quantity?: number
  pilot_parasailing_id?: number
  captain_parasailing_id?: number
  drone_jetski_rate_id?: number
  drone_jetski_quantity?: number
  drone_parasailing_rate_id?: number
  drone_parasailing_quantity?: number
  drone_rate_id?: number
  drone_quantity?: number
  captain_id?: number
  pilot_id?: number
  additional_fee?: number
  additional_fee_note?: string
  discount_percent?: number
  discount_amount?: number
  status?: "DRAFT" | "CONFIRMED"
  notes?: string
  details: CreateBookingDetailInput[]
}

export function getBookings(status?: string, date?: string, customerId?: number) {
  const params = new URLSearchParams()
  if (status) params.set("status", status)
  if (date) params.set("booking_date", date)
  if (customerId) params.set("customer_id", String(customerId))
  const qs = params.toString()
  return apiGet<Booking[]>(`/backoffice/bookings${qs ? `?${qs}` : ""}`)
}

export function getBookingById(id: number) {
  return apiGet<Booking>(`/backoffice/bookings/${id}`)
}

export function createBooking(input: CreateBookingInput) {
  return apiPost<Booking>("/backoffice/bookings", input)
}

export function updateBooking(id: number, input: Partial<CreateBookingInput>) {
  return apiPut<Booking>(`/backoffice/bookings/${id}`, input)
}

export function cancelBooking(id: number, reason?: string) {
  return apiPost<Booking>(`/backoffice/bookings/${id}/cancel`, { reason })
}

/* ==========================================
 * BOOKING CHANGE REQUESTS (PENGATURAN UPDATE PAKET)
 * ========================================== */
export type BookingChangeRequest = {
  request_id: number
  booking_id: number
  booking?: Booking | null
  requested_by: number
  reason: string
  status: "PENDING" | "APPROVED" | "REJECTED" | "COMPLETED"
  approved_by?: number | null
  approved_at?: string | null
  notes?: string | null
  created_at?: string
  updated_at?: string
}

export function getBookingChangeRequests(status?: string) {
  const qs = status && status !== "ALL" ? `?status=${status}` : ""
  return apiGet<BookingChangeRequest[]>(`/backoffice/booking-change-requests${qs}`)
}

export function createBookingChangeRequest(booking_id: number, reason?: string) {
  return apiPost<BookingChangeRequest>("/backoffice/booking-change-requests", {
    booking_id,
    reason,
  })
}

export function approveBookingChangeRequest(id: number, notes?: string) {
  return apiPost<{ message: string }>(`/backoffice/booking-change-requests/${id}/approve`, { notes })
}

export function rejectBookingChangeRequest(id: number, notes?: string) {
  return apiPost<{ message: string }>(`/backoffice/booking-change-requests/${id}/reject`, { notes })
}

/* ==========================================
 * RENTAL OPERATIONS (CHECK-IN & CHECK-OUT & EXTEND)
 * ========================================== */
export type RentalOperation = {
  rental_operation_id: number
  operation_number: string
  booking_id?: number | null
  booking?: Booking | null
  order_id?: number | null
  order?: Order | null
  customer_id?: number | null
  customer?: Customer | null
  jetski_id: number
  jetski?: Jetski | null
  pilot_jetski_id?: number | null
  pilot_jetski?: PilotJetski | null
  captain_jetski_id?: number | null
  captain_jetski?: PilotJetski | null
  check_in_time: string
  check_out_time?: string | null
  start_time: string
  end_time?: string | null
  fuel_level_start: number
  fuel_level_end?: number | null
  fuel_added: number
  fuel_consumption?: number | null
  kilometer_start: number
  kilometer_end?: number | null
  kilometer_usage?: number | null
  hour_meter_start: number
  hour_meter_end?: number | null
  engine_hour_usage?: number | null
  actual_duration_minutes?: number | null
  overtime_minutes?: number | null
  maintenance_indicator: boolean
  maintenance_note?: string | null
  status: "IN_USE" | "COMPLETED"
  created_at?: string
}

export type JetskiCheckInItemInput = {
  jetski_id: number
  pilot_jetski_id?: number
  captain_jetski_id?: number
  fuel_level_start?: number
  kilometer_start?: number
  hour_meter_start?: number
}

export type ParasailingCheckInItemInput = {
  booking_detail_id?: number
  pilot_parasailing_id?: number
  captain_parasailing_id?: number
}

export type DroneCheckInItemInput = {
  booking_detail_id?: number
  captain_id?: number
  pilot_id?: number
}

export type StartRentalInput = {
  booking_id?: number
  order_id?: number
  customer_id?: number
  jetski_id?: number
  captain_ids?: number[]
  pilot_jetski_ids?: number[]
  pilot_drone_jetski_ids?: number[]
  pilot_drone_parasailing_ids?: number[]
  pilot_parasailing_ids?: number[]
  captain_id?: number
  pilot_jetski_id?: number
  captain_jetski_id?: number
  pilot_drone_jetski_id?: number
  pilot_drone_parasailing_id?: number
  pilot_parasailing_id?: number
  captain_parasailing_id?: number
  pilot_id?: number
  start_time: string
  fuel_level_start?: number
  kilometer_start?: number
  hour_meter_start?: number
  units?: JetskiCheckInItemInput[]
  parasailing_units?: ParasailingCheckInItemInput[]
  drone_units?: DroneCheckInItemInput[]
}

export type JetskiCheckOutItemInput = {
  rental_operation_id?: number
  jetski_id?: number
  hour_meter_end: number
  fuel_level_end: number
  kilometer_end?: number
  fuel_added?: number
  maintenance_note?: string
}

export type FinishRentalInput = {
  booking_id?: number
  units?: JetskiCheckOutItemInput[]
  rental_operation_id?: number
  end_time: string
  fuel_level_end?: number
  kilometer_end?: number
  hour_meter_end?: number
  fuel_added?: number
  maintenance_note?: string
}

export type ExtendBookingInput = {
  booking_id: number
  new_end_time: string
  additional_duration_minutes: number
  additional_amount: number
  reason: string
}

export function getOperations(params?: { status?: string; jetski_id?: number; booking_id?: number; date_from?: string; date_to?: string }) {
  const search = new URLSearchParams()
  if (params?.status) search.set("status", params.status)
  if (params?.jetski_id) search.set("jetski_id", String(params.jetski_id))
  if (params?.booking_id) search.set("booking_id", String(params.booking_id))
  if (params?.date_from) search.set("date_from", params.date_from)
  if (params?.date_to) search.set("date_to", params.date_to)
  const qs = search.toString()
  return apiGet<RentalOperation[]>(`/backoffice/operations${qs ? `?${qs}` : ""}`)
}

export function getOperation(id: number) {
  return apiGet<RentalOperation>(`/backoffice/operations/${id}`)
}

export type SwapJetskiInput = {
  rental_operation_id: number
  old_hour_meter_end: number
  old_fuel_level_end: number
  old_kilometer_end?: number
  old_fuel_added?: number
  damage_reason: string
  new_jetski_id: number
  new_fuel_level_start?: number
  new_kilometer_start?: number
  new_hour_meter_start?: number
}

export function startRental(input: StartRentalInput) {
  return apiPost<RentalOperation>("/backoffice/operations/start", input)
}

export function finishRental(input: FinishRentalInput) {
  return apiPost<RentalOperation>("/backoffice/operations/finish", input)
}

export function swapJetski(input: SwapJetskiInput) {
  return apiPost<{ old_operation: RentalOperation; new_operation: RentalOperation }>("/backoffice/operations/swap", input)
}

export function extendBooking(input: ExtendBookingInput) {
  return apiPost<unknown>("/backoffice/extensions", input)
}

/* ==========================================
 * ORDERS & PAYMENTS
 * ========================================== */
export type Order = {
  order_id: number
  order_number: string
  booking_id?: number | null
  customer_id: number
  customer?: Customer | null
  subtotal: number
  discount_amount: number
  tax_amount: number
  grand_total: number
  paid_amount: number
  balance_amount: number
  payment_status: "UNPAID" | "PARTIAL" | "PAID" | "VOID" | "REFUNDED"
  status: "OPEN" | "CLOSED" | "CANCELLED"
  created_at?: string
}

export type Payment = {
  payment_id: number
  payment_number: string
  order_id?: number | null
  order?: Order | null
  booking_id?: number | null
  booking?: Booking | null
  payment_method_id: number
  payment_method?: PaymentMethod | null
  payment_date: string
  amount: number
  reference_number?: string | null
  notes?: string | null
  status: "POSTED" | "VOID" | "REFUNDED"
  created_at?: string
}

export type CreatePaymentInput = {
  order_id?: number
  booking_id?: number
  payment_method_id: number
  payment_type?: "FULL" | "DP" | "CUSTOM"
  amount?: number
  reference_number?: string
  notes?: string
}

export function getOrders(params?: { payment_status?: string; customer_id?: number }) {
  const search = new URLSearchParams()
  if (params?.payment_status) search.set("payment_status", params.payment_status)
  if (params?.customer_id) search.set("customer_id", String(params.customer_id))
  const qs = search.toString()
  return apiGet<Order[]>(`/backoffice/orders${qs ? `?${qs}` : ""}`)
}

export function getPayments(params?: { order_id?: number; booking_id?: number; date_from?: string; date_to?: string }) {
  const search = new URLSearchParams()
  if (params?.order_id) search.set("order_id", String(params.order_id))
  if (params?.booking_id) search.set("booking_id", String(params.booking_id))
  if (params?.date_from) search.set("date_from", params.date_from)
  if (params?.date_to) search.set("date_to", params.date_to)
  const qs = search.toString()
  return apiGet<Payment[]>(`/backoffice/payments${qs ? `?${qs}` : ""}`)
}

export function createPayment(input: CreatePaymentInput) {
  return apiPost<Payment>("/backoffice/payments", input)
}

export function voidPayment(id: number, reason: string) {
  return apiPost<Payment>(`/backoffice/payments/${id}/void`, { reason })
}

export function refundPayment(id: number, amount: number, reason: string) {
  return apiPost<Payment>(`/backoffice/payments/${id}/refund`, { amount, reason })
}

/* ==========================================
 * FUEL INVENTORY
 * ========================================== */
export type FuelTransaction = {
  fuel_transaction_id: number
  fuel_transaction_number: string
  transaction_date: string
  jetski_id: number
  jetski?: Jetski | null
  fuel_added: number
  fuel_used: number
  fuel_cost?: number | null
  reference_number?: string | null
  created_at?: string
  created_by?: number | null
}

export type CreateFuelInput = {
  transaction_date: string
  jetski_id: number
  fuel_added: number
  fuel_used: number
  fuel_cost?: number
  reference_number?: string
}

export function getFuelTransactions(params?: { jetski_id?: number; date_from?: string; date_to?: string }) {
  const search = new URLSearchParams()
  if (params?.jetski_id) search.set("jetski_id", String(params.jetski_id))
  if (params?.date_from) search.set("date_from", params.date_from)
  if (params?.date_to) search.set("date_to", params.date_to)
  const qs = search.toString()
  return apiGet<FuelTransaction[]>(`/backoffice/fuel${qs ? `?${qs}` : ""}`)
}

export function createFuelTransaction(input: CreateFuelInput) {
  return apiPost<FuelTransaction>("/backoffice/fuel", input)
}

/* ==========================================
 * EXECUTIVE REPORTS
 * ========================================== */
export type BookingReportResponse = {
  total_bookings: number
  total_revenue: number
  total_duration_minutes: number
  completed_count: number
  cancelled_count: number
  bookings: Booking[]
}

export type MethodBreakdown = {
  payment_method_name: string
  total_amount: number
  transaction_count: number
}

export type StatusBreakdown = {
  status: string
  total_amount: number
  transaction_count: number
}

export type RevenueReportResponse = {
  total_collected_revenue: number
  total_outstanding_balance: number
  total_void_amount: number
  total_refund_amount: number
  method_breakdowns: MethodBreakdown[]
  status_breakdowns: StatusBreakdown[]
  payments: Payment[]
}

export type JetskiUtilizationDTO = {
  jetski_id: number
  jetski_code: string
  jetski_name: string
  current_status: string
  current_hour_meter: number
  total_rentals: number
  total_engine_hours_used: number
  total_kilometer_used: number
  total_fuel_consumed: number
  total_duration_minutes: number
}

export type FuelJetskiSummary = {
  jetski_id: number
  jetski_code: string
  jetski_name: string
  total_fuel_added: number
  total_fuel_used: number
  total_fuel_cost: number
  operation_fuel_start: number
  operation_fuel_end: number
  operation_fuel_added: number
  operation_total_consumption: number
}

export type SystemActivityLog = {
  log_id: number
  user_id?: number | null
  user?: BackofficeUser | null
  activity_code: string
  entity_type: string
  entity_id: number
  ip_address?: string | null
  details?: string | null
  created_at: string
}

export function getBookingReport(dateFrom?: string, dateTo?: string, status?: string) {
  const search = new URLSearchParams()
  if (dateFrom) search.set("date_from", dateFrom)
  if (dateTo) search.set("date_to", dateTo)
  if (status) search.set("status", status)
  const qs = search.toString()
  return apiGet<BookingReportResponse>(`/backoffice/reports/bookings${qs ? `?${qs}` : ""}`)
}

export function getRevenueReport(dateFrom?: string, dateTo?: string) {
  const search = new URLSearchParams()
  if (dateFrom) search.set("date_from", dateFrom)
  if (dateTo) search.set("date_to", dateTo)
  const qs = search.toString()
  return apiGet<RevenueReportResponse>(`/backoffice/reports/revenue${qs ? `?${qs}` : ""}`)
}

export function getUtilizationReport(dateFrom?: string, dateTo?: string) {
  const search = new URLSearchParams()
  if (dateFrom) search.set("date_from", dateFrom)
  if (dateTo) search.set("date_to", dateTo)
  const qs = search.toString()
  return apiGet<JetskiUtilizationDTO[]>(`/backoffice/reports/utilization${qs ? `?${qs}` : ""}`)
}

export function getFuelReport(dateFrom?: string, dateTo?: string) {
  const search = new URLSearchParams()
  if (dateFrom) search.set("date_from", dateFrom)
  if (dateTo) search.set("date_to", dateTo)
  const qs = search.toString()
  return apiGet<FuelJetskiSummary[]>(`/backoffice/reports/fuel${qs ? `?${qs}` : ""}`)
}

export function getAuditLogs(dateFrom?: string, dateTo?: string, limit = 100) {
  const search = new URLSearchParams()
  if (dateFrom) search.set("date_from", dateFrom)
  if (dateTo) search.set("date_to", dateTo)
  search.set("limit", String(limit))
  const qs = search.toString()
  return apiGet<SystemActivityLog[]>(`/backoffice/reports/audit-logs${qs ? `?${qs}` : ""}`)
}

// ==========================================
// CREW & STAFF (PILOT & CAPTAIN) MASTER APIS
// ==========================================
/* ==========================================
 * MASTER DATA: CREW (CAPTAIN JETSKI & PILOT DRONE)
 * ========================================== */
export type Captain = {
  captain_id: number
  name: string
  created_at?: string
  created_by?: number | null
}

export type PilotDroneJetski = {
  pilot_drone_jetski_id: number
  name: string
  created_at?: string
  created_by?: number | null
}

export type PilotDroneParasailing = {
  pilot_drone_parasailing_id: number
  name: string
  created_at?: string
  created_by?: number | null
}

// Backward Compatibility Types
export type PilotJetski = Captain
export type PilotParasailing = PilotDroneParasailing
export type CaptainJetski = Captain
export type CaptainParasailing = PilotDroneParasailing
export type Pilot = PilotDroneJetski

// 1. Captain Jetski API
export function getCaptains() {
  return apiGet<Captain[]>("/backoffice/crew/captains")
}
export function createCaptain(data: { name: string }) {
  return apiPost<Captain>("/backoffice/crew/captains", data)
}
export function updateCaptain(id: number, data: { name: string }) {
  return apiPut<Captain>(`/backoffice/crew/captains/${id}`, data)
}
export function deleteCaptain(id: number) {
  return apiDelete<void>(`/backoffice/crew/captains/${id}`)
}

// 2. Pilot Drone Jetski API
export function getPilotDroneJetskis() {
  return apiGet<PilotDroneJetski[]>("/backoffice/crew/pilot-drone-jetskis")
}
export function createPilotDroneJetski(data: { name: string }) {
  return apiPost<PilotDroneJetski>("/backoffice/crew/pilot-drone-jetskis", data)
}
export function updatePilotDroneJetski(id: number, data: { name: string }) {
  return apiPut<PilotDroneJetski>(`/backoffice/crew/pilot-drone-jetskis/${id}`, data)
}
export function deletePilotDroneJetski(id: number) {
  return apiDelete<void>(`/backoffice/crew/pilot-drone-jetskis/${id}`)
}

// 3. Pilot Drone Parasailing API
export function getPilotDroneParasailings() {
  return apiGet<PilotDroneParasailing[]>("/backoffice/crew/pilot-drone-parasailings")
}
export function createPilotDroneParasailing(data: { name: string }) {
  return apiPost<PilotDroneParasailing>("/backoffice/crew/pilot-drone-parasailings", data)
}
export function updatePilotDroneParasailing(id: number, data: { name: string }) {
  return apiPut<PilotDroneParasailing>(`/backoffice/crew/pilot-drone-parasailings/${id}`, data)
}
export function deletePilotDroneParasailing(id: number) {
  return apiDelete<void>(`/backoffice/crew/pilot-drone-parasailings/${id}`)
}

// Backward Compatibility Aliases
export const getPilotJetskis = getCaptains
export const createPilotJetski = createCaptain
export const updatePilotJetski = updateCaptain
export const deletePilotJetski = deleteCaptain

export const getPilotParasailings = getPilotDroneParasailings
export const createPilotParasailing = createPilotDroneParasailing
export const updatePilotParasailing = updatePilotDroneParasailing
export const deletePilotParasailing = deletePilotDroneParasailing

export const getCaptainJetskis = getCaptains
export const createCaptainJetski = createCaptain
export const updateCaptainJetski = updateCaptain
export const deleteCaptainJetski = deleteCaptain

export const getCaptainParasailings = getPilotDroneParasailings
export const createCaptainParasailing = createPilotDroneParasailing
export const updateCaptainParasailing = updatePilotDroneParasailing
export const deleteCaptainParasailing = deletePilotDroneParasailing

export const getPilots = getPilotDroneJetskis
export const createPilot = createPilotDroneJetski
export const updatePilot = updatePilotDroneJetski
export const deletePilot = deletePilotDroneJetski
