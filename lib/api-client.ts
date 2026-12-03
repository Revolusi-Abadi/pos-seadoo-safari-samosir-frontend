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
  let token = window.localStorage.getItem(TOKEN_STORAGE_KEY)
  if (!token) {
    const match = document.cookie.match(new RegExp(`(?:^|; )${TOKEN_STORAGE_KEY}=([^;]*)`))
    if (match) {
      token = decodeURIComponent(match[1])
    }
  }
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
  document.cookie = `${TOKEN_STORAGE_KEY}=${encodeURIComponent(token)}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`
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
  document.cookie = `${TOKEN_STORAGE_KEY}=; path=/; max-age=0; SameSite=Lax`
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
  if (!(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json")
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`)
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, { ...options, headers })
  } catch {
    throw new ApiError("Tidak dapat terhubung ke server API.", 0)
  }

  const envelope = (await response.json().catch(() => null)) as ApiEnvelope<T> | null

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

export function apiUpload<T>(path: string, formData: FormData) {
  return request<T>(path, { method: "POST", body: formData })
}

export function apiPut<T>(path: string, body?: unknown) {
  return request<T>(path, { method: "PUT", body: body ? JSON.stringify(body) : undefined })
}

export function apiDelete<T>(path: string, body?: unknown) {
  return request<T>(path, { method: "DELETE", body: body ? JSON.stringify(body) : undefined })
}

export function apiPatch<T>(path: string, body?: unknown) {
  return request<T>(path, { method: "PATCH", body: body ? JSON.stringify(body) : undefined })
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
  unearned_revenue?: number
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
  customer_type?: "CUSTOMER_NON_PARTNER" | "CUSTOMER_PARTNER"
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
  customer_type?: "CUSTOMER_NON_PARTNER" | "CUSTOMER_PARTNER"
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
  customer_type?: "CUSTOMER_NON_PARTNER" | "CUSTOMER_PARTNER"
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
  role_id: number
  outlet_id?: number | null
  pilot_drone_jetski_id?: number | null
  pilot_drone_jetski?: { pilot_drone_jetski_id: number; name: string } | null
  pilot_drone_parasailing_id?: number | null
  pilot_drone_parasailing?: { pilot_drone_parasailing_id: number; name: string } | null
  is_active: boolean
  created_at?: string
  created_by?: number | null
  updated_at?: string | null
  updated_by?: number | null
}

export type User = BackofficeUser

export type CreateUserInput = {
  username: string
  user_name: string
  role_id: number
  outlet_id?: number | null
  pilot_drone_jetski_id?: number | null
  pilot_drone_parasailing_id?: number | null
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
  role_id: number
  outlet_id?: number | null
  pilot_drone_jetski_id?: number | null
  pilot_drone_parasailing_id?: number | null
}

export function updateUser(id: number, input: UpdateUserInput) {
  return apiPut<BackofficeUser>(`/backoffice/users/${id}`, input)
}

export function updateUserStatus(id: number, isActive: boolean) {
  return apiPatch<BackofficeUser>(`/backoffice/users/${id}/status`, { is_active: isActive })
}

export function deleteUser(id: number) {
  return apiDelete<void>(`/backoffice/users/${id}`)
}

export type ChangePasswordInput = {
  current_password: string
  new_password: string
}

export function changeMyPassword(input: ChangePasswordInput) {
  return apiPatch<void>("/backoffice/auth/change-password", input)
}

export function resetUserPassword(id: number, newPassword: string) {
  return apiPatch<void>(`/backoffice/users/${id}/reset-password`, { new_password: newPassword })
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
  fee_percentage: number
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
  fee_percentage?: number
}

export function createPaymentMethod(input: CreatePaymentMethodInput) {
  return apiPost<PaymentMethod>("/backoffice/payment-methods", input)
}

export type UpdatePaymentMethodInput = {
  payment_method_code?: string
  payment_method_name: string
  fee_percentage?: number
  is_active: boolean
}

export function updatePaymentMethod(id: number, input: UpdatePaymentMethodInput) {
  return apiPut<PaymentMethod>(`/backoffice/payment-methods/${id}`, input)
}

export type JetskiRate = {
  jetski_rate_id: number
  rate_name: string
  price: number
  remark?: string | null
  created_at: string
  created_by?: number | null
  creator?: BackofficeUser | null
}

export type CreateJetskiRateInput = {
  rate_name: string
  price: number
  remark?: string
}

export type ParasailingRate = {
  parasailing_rate_id: number
  rate_name: string
  price: number
  remark?: string | null
  created_at: string
  created_by?: number | null
  creator?: BackofficeUser | null
}

export type CreateParasailingRateInput = {
  rate_name: string
  price: number
  remark?: string
}

export type PartnerRate = {
  partner_rate_id: number
  rate_name: string
  price: number
  commission: number
  remark?: string | null
  created_at: string
  created_by?: number | null
  creator?: BackofficeUser | null
}

export type CreatePartnerRateInput = {
  rate_name: string
  price: number
  commission: number
  remark?: string
}
export type DroneRate = {
  drone_rate_id: number
  service_type?: "JETSKI" | "PARASAILING"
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
  service_type?: "JETSKI" | "PARASAILING"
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

export function getPartnerRates() {
  return apiGet<PartnerRate[]>("/backoffice/rates/partner")
}

export function createPartnerRate(input: CreatePartnerRateInput) {
  return apiPost<PartnerRate>("/backoffice/rates/partner", input)
}

export function updatePartnerRate(id: number, input: CreatePartnerRateInput) {
  return apiPut<PartnerRate>(`/backoffice/rates/partner/${id}`, input)
}

export function deletePartnerRate(id: number) {
  return apiDelete<void>(`/backoffice/rates/partner/${id}`)
}

export function getDroneRates(serviceType?: "JETSKI" | "PARASAILING") {
  const query = serviceType ? `?service_type=${serviceType}` : ""
  return apiGet<DroneRate[]>(`/backoffice/rates/drone${query}`)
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
  item_type: "JETSKI" | "PARASAILING" | "DRONE" | "DRONE_JETSKI" | "DRONE_PARASAILING" | "WAHANA_PARTNER"
  jetski_rate_id?: number | null
  jetski_rate?: JetskiRate | null
  parasailing_rate_id?: number | null
  parasailing_rate?: ParasailingRate | null
  partner_rate_id?: number | null
  partner_rate?: PartnerRate | null
  drone_rate_id?: number | null
  drone_rate?: DroneRate | null
  quantity: number
  rate_name_snapshot?: string | null
  unit_price_snapshot?: number
  commission_snapshot?: number
  unit_price?: number
  discount_percent?: number
  discount_amount?: number
  subtotal?: number
  amount?: number
  jetski?: Jetski | null
  jetski_code_snapshot?: string | null
}

export type BookingCrew = {
  booking_crew_id?: number
  booking_id?: number
  crew_role: "PILOT_JETSKI" | "PILOT_PARASAILING" | "CAPTAIN" | "PILOT_DRONE_JETSKI" | "PILOT_DRONE_PARASAILING"
  pilot_jetski?: PilotJetski | null
  pilot_parasailing_id?: number | null
  pilot_parasailing?: PilotParasailing | null
  pilot_drone_jetski?: PilotDroneJetski | null
  pilot_drone_parasailing_id?: number | null
  pilot_drone_parasailing?: PilotDroneParasailing | null
}

export type TransactionAction = {
  transaction_action_id: number
  action_number: string
  entity_type: string
  entity_id: number
  action_type: string
  amount?: number | null
  reason: string
  created_at: string
  created_by?: number | null
  creator?: User | null
}

export type Booking = {
  booking_id: number
  booking_number: string
  booking_date: string
  customer_id: number
  customer?: Customer | null
  start_time: string
  end_time: string
  additional_fee?: number
  additional_fee_note?: string | null
  subtotal?: number
  discount_percent?: number
  discount_amount?: number
  tax_amount?: number
  status: "DRAFT" | "CONFIRMED" | "PAYMENT" | "CHECKED_IN" | "COMPLETED" | "UNSETTLED" | "CANCELLED"
  checked_in_at?: string | null
  grand_total: number
  notes?: string | null
  is_custom_entry?: boolean
  entry_source?: "POS" | "ADMIN_CUSTOM" | string
  custom_entry_reason?: string | null
  details?: BookingDetail[]
  crews?: BookingCrew[]
  order?: Order | null
  payments?: Payment[]
  jetski_operations?: JetskiOperation[]
  parasailing_operations?: ParasailingOperation[]
  partner_operations?: PartnerOperation[]
  transaction_actions?: TransactionAction[]
  activity_logs?: SystemActivityLog[]
  created_at?: string
  created_by?: number | null
  creator?: User | null
  updated_at?: string
  updated_by?: number | null
  updater?: User | null
}

export type CreateBookingDetailInput = {
  item_type?: "JETSKI" | "PARASAILING" | "DRONE" | "DRONE_JETSKI" | "DRONE_PARASAILING" | "WAHANA_PARTNER"
  jetski_rate_id?: number
  parasailing_rate_id?: number
  partner_rate_id?: number
  drone_rate_id?: number
  quantity?: number
  unit_price?: number
  price?: number
  discount_percent?: number
  discount_amount?: number
}

export type CreateBookingInput = {
  customer_id: number
  outlet_id?: number
  booking_date: string
  start_time: string
  end_time: string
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

export type AdjustBookingDatesInput = {
  booking_date: string // YYYY-MM-DD
  start_time?: string
  end_time?: string
  checked_in_at?: string
  sync_operations: boolean
  sync_payments?: boolean
  reason: string
}

export function adjustBookingDates(id: number, input: AdjustBookingDatesInput) {
  return apiPost<Booking>(`/backoffice/bookings/${id}/adjust-dates`, input)
}

export type CustomPaymentInput = {
  payment_method_id: number
  amount: number
  payment_date?: string
  reference_number?: string
  notes?: string
}

export type CreateCustomBookingInput = {
  customer_id: number
  outlet_id?: number
  booking_date: string // YYYY-MM-DD
  start_time: string
  end_time: string
  duration_minutes?: number
  target_status: "CONFIRMED" | "CHECKED_IN" | "COMPLETED" | "UNSETTLED"
  checked_in_at?: string
  checked_out_at?: string
  additional_fee?: number
  additional_fee_note?: string
  discount_percent?: number
  discount_amount?: number
  notes?: string
  details: CreateBookingDetailInput[]
  payments?: CustomPaymentInput[]
  jetski_ids?: number[]
  pilot_jetski_ids?: number[]
  pilot_drone_jetski_ids?: number[]
  pilot_parasailing_ids?: number[]
  pilot_drone_parasailing_ids?: number[]
  reason: string
}

export function createCustomBooking(input: CreateCustomBookingInput) {
  return apiPost<Booking>("/backoffice/bookings/custom", input)
}

export type SplitPaymentInput = {
  payment_method_id: number
  amount: number
  reference_number?: string
}

export type UpdateBookingInput = Partial<CreateBookingInput> & {
  update_payment_info?: boolean
  payment_method_id?: number
  payment_type?: "FULL" | "DP" | "CUSTOM"
  payment_amount?: number
  payment_reference?: string
  payment_notes?: string
  split_payments?: SplitPaymentInput[]
  auto_refund_overpaid?: boolean
}

export function updateBooking(id: number, input: UpdateBookingInput) {
  return apiPut<Booking>(`/backoffice/bookings/${id}`, input)
}

export function cancelBooking(id: number, reason: string) {
  return apiPost<Booking>(`/backoffice/bookings/${id}/cancel`, { reason })
}

export function deleteBooking(id: number, reason: string) {
  return apiDelete<{ booking_id: number; booking_number: string; reason?: string; notes?: string }>(
    `/backoffice/bookings/${id}`,
    { reason }
  )
}

export type UpdatePlanPaymentInput = {
  plan_payment_date: string // YYYY-MM-DD
  notes?: string
}

export function updateBookingPlanPayment(id: number, input: UpdatePlanPaymentInput) {
  return apiPut<{
    booking_id: number
    booking_number: string
    plan_payment_date: string
    booking_date: string
    notes?: string
  }>(`/backoffice/bookings/${id}/plan-payment`, input)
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
export type JetskiOperation = {
  jetski_operation_id: number
  operation_number: string
  booking_id?: number | null
  booking?: Booking | null
  booking_detail_id?: number | null
  booking_detail?: BookingDetail | null
  order_id?: number | null
  order?: Order | null
  customer_id?: number | null
  customer?: Customer | null
  jetski?: Jetski | null
  pilot_jetski?: PilotJetski | null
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
  overtime_minutes?: number | null
  maintenance_indicator: boolean
  maintenance_note?: string | null
  status: "IN_USE" | "COMPLETED"
  created_at?: string
}

export type ParasailingOperation = {
  parasailing_operation_id: number
  operation_number: string
  booking_id?: number | null
  booking?: Booking | null
  order_id?: number | null
  order?: Order | null
  customer_id?: number | null
  customer?: Customer | null
  pilot_parasailing_id?: number | null
  pilot_parasailing?: PilotParasailing | null
  check_in_time: string
  check_out_time?: string | null
  start_time: string
  end_time?: string | null
  overtime_minutes?: number | null
  status: "IN_USE" | "COMPLETED"
  created_at?: string
}

export type PartnerOperation = {
  partner_operation_id: number
  operation_number: string
  booking_id?: number | null
  booking?: Booking | null
  booking_detail_id?: number | null
  booking_detail?: BookingDetail | null
  order_id?: number | null
  order?: Order | null
  customer_id?: number | null
  customer?: Customer | null
  partner_rate_id?: number | null
  partner_rate?: PartnerRate | null
  check_in_time: string
  check_out_time?: string | null
  start_time: string
  end_time?: string | null
  actual_duration_minutes?: number | null
  notes?: string | null
  status: "IN_USE" | "COMPLETED"
  created_at?: string
}

export type JetskiCheckInItemInput = {
  booking_detail_id?: number
  jetski_id: number
  fuel_level_start?: number
  kilometer_start?: number
  hour_meter_start?: number
}

export type JetskiCheckInReq = {
  booking_id: number
  start_time: string
  pilot_jetski_ids?: number[]
  pilot_jetski_id?: number
  pilot_drone_jetski_ids?: number[]
  pilot_drone_jetski_id?: number
  units: JetskiCheckInItemInput[]
  confirm_date_mismatch?: boolean
  date_mismatch_reason?: string
}

export type JetskiCheckOutItemInput = {
  jetski_operation_id: number
  fuel_level_end: number
  kilometer_end: number
  hour_meter_end?: number
  fuel_added?: number
  maintenance_note?: string
}

export type JetskiCheckOutReq = {
  booking_id?: number
  end_time: string
  units: JetskiCheckOutItemInput[]
}

export type ParasailingCheckInItemInput = {
  booking_detail_id?: number
  pilot_parasailing_id?: number
}

export type ParasailingCheckInReq = {
  booking_id: number
  start_time: string
  pilot_parasailing_ids?: number[]
  pilot_parasailing_id?: number
  pilot_drone_parasailing_ids?: number[]
  pilot_drone_parasailing_id?: number
  units: ParasailingCheckInItemInput[]
  confirm_date_mismatch?: boolean
  date_mismatch_reason?: string
}

export type ParasailingCheckOutReq = {
  booking_id?: number
  end_time: string
  parasailing_operation_id?: number
}

export type PartnerCheckInItemInput = {
  booking_detail_id?: number
  partner_rate_id?: number
  notes?: string
}

export type PartnerCheckInReq = {
  booking_id: number
  start_time: string
  notes?: string
  units: PartnerCheckInItemInput[]
  confirm_date_mismatch?: boolean
  date_mismatch_reason?: string
}

export type PartnerCheckOutItemInput = {
  partner_operation_id: number
  notes?: string
}

export type PartnerCheckOutReq = {
  booking_id?: number
  end_time: string
  notes?: string
  partner_operation_id?: number
  units?: PartnerCheckOutItemInput[]
}

export type SwapJetskiReq = {
  jetski_operation_id: number
  old_hour_meter_end?: number
  old_fuel_level_end: number
  old_kilometer_end?: number
  old_fuel_added?: number
  damage_reason: string
  new_jetski_id: number
  new_fuel_level_start?: number
  new_kilometer_start?: number
  new_hour_meter_start?: number
}

// Backward compatibility params types
export function getOperations(params?: { status?: string; jetski_id?: number; booking_id?: number; date_from?: string; date_to?: string }) {
  const search = new URLSearchParams()
  if (params?.status) search.set("status", params.status)
  if (params?.jetski_id) search.set("jetski_id", String(params.jetski_id))
  if (params?.booking_id) search.set("booking_id", String(params.booking_id))
  if (params?.date_from) search.set("date_from", params.date_from)
  if (params?.date_to) search.set("date_to", params.date_to)
  const qs = search.toString()
  // This will still point to old operations array or a combined array handled by backend
  return apiGet<any[]>(`/backoffice/operations${qs ? `?${qs}` : ""}`)
}

export function getParasailingOperations() {
  return apiGet<ParasailingOperation[]>(`/backoffice/operations/parasailing`)
}

export function getJetskiOperations() {
  return apiGet<JetskiOperation[]>(`/backoffice/operations/jetski`)
}

export function checkInJetski(input: JetskiCheckInReq) {
  return apiPost<JetskiOperation[]>("/backoffice/operations/jetski/checkin", input)
}

export function checkOutJetski(input: JetskiCheckOutReq) {
  return apiPost<JetskiOperation[]>("/backoffice/operations/jetski/checkout", input)
}

export function checkInParasailing(input: ParasailingCheckInReq) {
  return apiPost<ParasailingOperation[]>("/backoffice/operations/parasailing/checkin", input)
}

export function checkOutParasailing(input: ParasailingCheckOutReq) {
  return apiPost<ParasailingOperation[]>("/backoffice/operations/parasailing/checkout", input)
}

export function getPartnerOperations() {
  return apiGet<PartnerOperation[]>(`/backoffice/operations/partner`)
}

export function checkInPartner(input: PartnerCheckInReq) {
  return apiPost<PartnerOperation[]>("/backoffice/operations/partner/checkin", input)
}

export function checkOutPartner(input: PartnerCheckOutReq) {
  return apiPost<PartnerOperation[]>("/backoffice/operations/partner/checkout", input)
}

export function swapJetski(input: SwapJetskiReq) {
  return apiPost<{ old_operation: JetskiOperation; new_operation: JetskiOperation }>("/backoffice/operations/jetski/swap", input)
}

export type UndoOperationReq = {
  booking_id?: number
  jetski_operation_id?: number
  parasailing_operation_id?: number
  partner_operation_id?: number
  service_type?: "ALL" | "JETSKI" | "PARASAILING" | "PARTNER"
  reason: string
}

export function undoCheckInOperation(input: UndoOperationReq) {
  return apiPost<{
    booking_id: number
    undone_jetski_count: number
    undone_parasailing_count: number
    reason: string
  }>("/backoffice/operations/jetski/undo-checkin", input)
}

export function undoCheckOutOperation(input: UndoOperationReq) {
  return apiPost<{
    booking_id: number
    reopened_jetski_count: number
    reopened_parasailing_count: number
    reason: string
  }>("/backoffice/operations/jetski/undo-checkout", input)
}

export function undoCheckInJetski(input: UndoOperationReq) {
  return undoCheckInOperation({ ...input, service_type: input.service_type || "JETSKI" })
}

export function undoCheckOutJetski(input: UndoOperationReq) {
  return undoCheckOutOperation({ ...input, service_type: input.service_type || "JETSKI" })
}

export function undoCheckInParasailing(input: UndoOperationReq) {
  return apiPost<{
    booking_id: number
    undone_jetski_count: number
    undone_parasailing_count: number
    reason: string
  }>("/backoffice/operations/parasailing/undo-checkin", input)
}

export function undoCheckOutParasailing(input: UndoOperationReq) {
  return apiPost<{
    booking_id: number
    reopened_jetski_count: number
    reopened_parasailing_count: number
    reason: string
  }>("/backoffice/operations/parasailing/undo-checkout", input)
}

export type ExtendBookingInput = {
  booking_id: number
  new_end_time: string
  additional_duration_minutes: number
  additional_amount: number
  reason: string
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
  booking?: Booking | null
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
  customer_name?: string | null
  payment_method_id: number
  payment_method?: PaymentMethod | null
  payment_type?: string | null
  payment_date: string
  base_amount?: number
  fee_percentage?: number
  fee_amount?: number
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
 * MASTER BBM (BAHAN BAKAR MINYAK)
 * ========================================== */
export type BBM = {
  bbm_id: number
  bbm_code: string
  bbm_name: string
  price_per_liter: number
  description?: string | null
  is_active: boolean
  created_at?: string
  created_by?: number | null
}

export type CreateBBMInput = {
  bbm_code?: string
  bbm_name: string
  price_per_liter: number
  description?: string
  is_active?: boolean
}

export type UpdateBBMInput = {
  bbm_code?: string
  bbm_name: string
  price_per_liter: number
  description?: string
  is_active?: boolean
}

export function getBBMList(params?: { is_active?: boolean }) {
  const qs = params?.is_active !== undefined ? `?is_active=${params.is_active}` : ""
  return apiGet<BBM[]>(`/backoffice/bbm${qs}`)
}

export function getBBMByID(id: number) {
  return apiGet<BBM>(`/backoffice/bbm/${id}`)
}

export function createBBM(input: CreateBBMInput) {
  return apiPost<BBM>("/backoffice/bbm", input)
}

export function updateBBM(id: number, input: UpdateBBMInput) {
  return apiPut<BBM>(`/backoffice/bbm/${id}`, input)
}

export function deleteBBM(id: number) {
  return apiDelete<{ message: string }>(`/backoffice/bbm/${id}`)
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
  bbm_id?: number | null
  bbm?: BBM | null
  price_per_liter?: number | null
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
  bbm_id?: number
  price_per_liter?: number
  fuel_added: number
  fuel_used: number
  fuel_cost?: number
  reference_number?: string
}

export function getFuelTransactions(params?: { jetski_id?: number; bbm_id?: number; date_from?: string; date_to?: string }) {
  const search = new URLSearchParams()
  if (params?.jetski_id) search.set("jetski_id", String(params.jetski_id))
  if (params?.bbm_id) search.set("bbm_id", String(params.bbm_id))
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
  total_gross_revenue?: number
  total_discount?: number
  total_net_revenue?: number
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

export type DronePilotSummaryDTO = {
  pilot_id: number
  pilot_name: string
  service_type: "JETSKI" | "PARASAILING"
  duty_count: number
  total_commission: number
}

export type DroneDutyDetailDTO = {
  duty_id: string
  operation_number: string
  booking_id: number
  booking_number: string
  customer_name: string
  service_type: "JETSKI" | "PARASAILING"
  pilot_id: number
  pilot_name: string
  rate_name: string
  quantity: number
  price: number
  commission: number
  duty_date: string
  status: string
  delivery_status?: "PENDING" | "DELIVERED"
  proof_file_path?: string | null
  cloud_link?: string | null
  delivered_at?: string | null
}

export type DroneReportResponse = {
  total_duties: number
  active_pilots_count: number
  total_commission: number
  pilot_summaries: DronePilotSummaryDTO[]
  duty_details: DroneDutyDetailDTO[]
}

export type SystemActivityLog = {
  log_id: number
  user_id?: number | null
  user?: BackofficeUser | null
  activity_code: string
  entity_type: string
  entity_id: number
  entity_code?: string | null
  before_data?: Record<string, unknown> | string | null
  after_data?: Record<string, unknown> | string | null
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

export function getDroneReport(dateFrom?: string, dateTo?: string, serviceType?: string, pilotId?: string) {
  const search = new URLSearchParams()
  if (dateFrom) search.set("date_from", dateFrom)
  if (dateTo) search.set("date_to", dateTo)
  if (serviceType && serviceType !== "ALL") search.set("service_type", serviceType)
  if (pilotId && pilotId !== "ALL") search.set("pilot_id", pilotId)
  const qs = search.toString()
  return apiGet<DroneReportResponse>(`/backoffice/reports/drone${qs ? `?${qs}` : ""}`)
}

export type PartnerSummaryItem = {
  customer_id: number
  customer_code: string
  customer_name: string
  phone_number: string
  total_bookings: number
  total_packages: number
  total_amount: number
}

export type PartnerBookingDetailItem = {
  booking_detail_id: number
  booking_id: number
  booking_number: string
  booking_date: string
  start_time: string
  customer_id: number
  customer_code: string
  customer_name: string
  phone_number: string
  item_type: string
  rate_name_snapshot: string
  quantity: number
  unit_price_snapshot: number
  discount_amount: number
  amount: number
  booking_status: string
  payment_status: string
}

export type CustomerPartnerReportResponse = {
  total_partners: number
  total_bookings: number
  total_packages: number
  total_revenue: number
  summaries: PartnerSummaryItem[]
  details: PartnerBookingDetailItem[]
}

export function getCustomerPartnerReport(dateFrom?: string, dateTo?: string, customerId?: string) {
  const search = new URLSearchParams()
  if (dateFrom) search.set("date_from", dateFrom)
  if (dateTo) search.set("date_to", dateTo)
  if (customerId && customerId !== "ALL") search.set("customer_id", customerId)
  const qs = search.toString()
  return apiGet<CustomerPartnerReportResponse>(`/backoffice/reports/customer-partner${qs ? `?${qs}` : ""}`)
}

export type TopSellingItem = {
  rank: number
  category: "JETSKI" | "PARASAILING"
  rate_id: number
  package_name: string
  unit_price: number
  total_qty_sold: number
  total_bookings: number
  total_revenue: number
  revenue_share_pct: number
  qty_share_pct: number
}

export type TopSellingSummary = {
  top_jetski_package: string
  top_jetski_qty: number
  top_jetski_revenue: number
  top_parasailing_package: string
  top_parasailing_qty: number
  top_parasailing_revenue: number
  total_packages_sold: number
  total_revenue: number
  total_jetski_packages_sold: number
  total_parasailing_sold: number
}

export type TopSellingReportResponse = {
  summary: TopSellingSummary
  items: TopSellingItem[]
  jetski_items: TopSellingItem[]
  parasailing_items: TopSellingItem[]
}

export function getTopSellingReport(params?: {
  date_from?: string
  date_to?: string
  category?: "ALL" | "JETSKI" | "PARASAILING"
  sort_by?: "qty" | "revenue"
}) {
  const search = new URLSearchParams()
  if (params?.date_from) search.set("date_from", params.date_from)
  if (params?.date_to) search.set("date_to", params.date_to)
  if (params?.category && params.category !== "ALL") search.set("category", params.category)
  if (params?.sort_by) search.set("sort_by", params.sort_by)
  const qs = search.toString()
  return apiGet<TopSellingReportResponse>(`/backoffice/reports/top-selling${qs ? `?${qs}` : ""}`)
}

export type CaptainSummaryDTO = {
  captain_id: number
  captain_name: string
  total_clients_handled: number
  unique_clients_count: number
  total_sessions_count: number
}

export type CaptainDutyDetailDTO = {
  duty_id: string
  operation_number: string
  booking_id?: number | null
  booking_number: string
  customer_id: number
  customer_name: string
  phone_number: string
  captain_id: number
  captain_name: string
  package_name: string
  fleet_unit: string
  duty_date: string
  duration_minutes: number
  status: string
  unit_count?: number
  crew_count?: number
  co_captains?: string
}

export type CaptainReportResponse = {
  total_clients_handled: number
  total_sessions_count: number
  active_captains_count: number
  most_active_captain: string
  most_active_captain_count: number
  captain_summaries: CaptainSummaryDTO[]
  duty_details: CaptainDutyDetailDTO[]
}

export function getCaptainReport(params?: {
  date_from?: string
  date_to?: string
  captain_id?: string
}) {
  const search = new URLSearchParams()
  if (params?.date_from) search.set("date_from", params.date_from)
  if (params?.date_to) search.set("date_to", params.date_to)
  if (params?.captain_id && params.captain_id !== "ALL") search.set("captain_id", params.captain_id)
  const qs = search.toString()
  return apiGet<CaptainReportResponse>(`/backoffice/reports/captain${qs ? `?${qs}` : ""}`)
}

export type WahanaPartnerPackageSummary = {
  partner_rate_id: number
  rate_name: string
  unit_price: number
  total_tickets: number
  total_revenue: number
  total_commission: number
  net_income: number
}

export type WahanaPartnerTransactionDetail = {
  booking_detail_id: number
  booking_id: number
  booking_number: string
  booking_date?: string | null
  customer_name: string
  partner_rate_id: number
  rate_name: string
  quantity: number
  unit_price: number
  total_amount: number
  commission_per_unit: number
  total_commission: number
  net_income: number
  operational_status: string
  booking_status: string
}

export type WahanaPartnerReportResponse = {
  total_tickets: number
  total_revenue: number
  total_commission: number
  total_net_income: number
  package_summaries: WahanaPartnerPackageSummary[]
  transactions: WahanaPartnerTransactionDetail[]
}

export function getWahanaPartnerReport(dateFrom?: string, dateTo?: string, partnerRateId?: number | string) {
  const search = new URLSearchParams()
  if (dateFrom) search.set("date_from", dateFrom)
  if (dateTo) search.set("date_to", dateTo)
  if (partnerRateId && partnerRateId !== "ALL") search.set("partner_rate_id", String(partnerRateId))
  const qs = search.toString()
  return apiGet<WahanaPartnerReportResponse>(`/backoffice/reports/wahana-partner${qs ? `?${qs}` : ""}`)
}

export function getAuditLogs(
  dateFrom?: string,
  dateTo?: string,
  limit?: number,
  activityCode?: string,
  entityType?: string,
  entityCode?: string
) {
  const search = new URLSearchParams()
  if (dateFrom) search.set("date_from", dateFrom)
  if (dateTo) search.set("date_to", dateTo)
  if (limit) search.set("limit", String(limit))
  if (activityCode && activityCode !== "ALL") search.set("activity_code", activityCode)
  if (entityType && entityType !== "ALL") search.set("entity_type", entityType)
  if (entityCode && entityCode.trim() !== "") search.set("entity_code", entityCode.trim())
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

// ============================================================
// Daily Closing & Settlement API (Kasir & Finance)
// ============================================================
export type Journal = {
  journal_id: number
  journal_number: string
  outlet_id?: number | null
  outlet?: Outlet | null
  journal_date: string
  total_amount: number
  total_transactions: number
  status: "SUBMITTED" | "APPROVED" | "REJECTED"
  closed_by: number
  closer?: {
    user_id: number
    user_name: string
    username: string
  } | null
  closed_at: string
  approved_by?: number | null
  approver?: {
    user_id: number
    user_name: string
    username: string
  } | null
  approved_at?: string | null
  notes?: string | null
  created_at?: string
  updated_at?: string
}

export type ClosingCashierData = {
  date: string
  is_submitted: boolean
  journal: Journal | null
  bookings: Booking[]
  total_amount: number
  total_transactions: number
  uncompleted_count?: number
}

export type ClosingFinanceData = {
  date: string
  is_submitted: boolean
  message?: string
  journal: Journal | null
  bookings: Booking[]
  total_amount: number
  total_transactions: number
}

export function getTodayClosingCashier(date?: string) {
  const qs = date ? `?date=${encodeURIComponent(date)}` : ""
  return apiGet<ClosingCashierData>(`/backoffice/closing/today/cashier${qs}`)
}

export function submitClosingCashier(data?: {
  date?: string
  notes?: string
  outlet_id?: number | null
}) {
  return apiPost<Journal>("/backoffice/closing/submit", data ?? {})
}

export function getTodayClosingFinance(date?: string) {
  const qs = date ? `?date=${encodeURIComponent(date)}` : ""
  return apiGet<ClosingFinanceData>(`/backoffice/closing/today/finance${qs}`)
}

export function approveClosingFinance(journalId: number) {
  return apiPost<Journal>(`/backoffice/closing/${journalId}/approve`, {})
}

/* ========================================================================
 * PILOT DRONE PORTAL API
 * ======================================================================== */
export type DocumentationDelivery = {
  delivery_id: number
  booking_id?: number | null
  operation_id?: number | null
  service_type: "JETSKI" | "PARASAILING"
  pilot_drone_jetski_id?: number | null
  pilot_drone_parasailing_id?: number | null
  proof_file_path: string
  original_file_name?: string
  file_size?: number
  cloud_link?: string | null
  delivered_at: string
  notes?: string | null
  status: string
  created_at?: string
  updated_at?: string
}

export type PilotDutyItem = {
  id: string
  booking_id?: number | null
  booking_number: string
  operation_id?: number | null
  operation_number: string
  service_type: "JETSKI" | "PARASAILING"
  customer_id?: number | null
  customer_name: string
  customer_phone: string
  session_date: string
  package_name: string
  quantity: number
  delivery_status: "PENDING" | "DELIVERED"
  delivery?: DocumentationDelivery | null
}

export type PilotDashboardStats = {
  total_handled: number
  pending_uploads: number
  completed_uploads: number
  completion_rate: number
  pilot_name: string
  recent_pending: PilotDutyItem[]
}

export function getPilotDashboard() {
  return apiGet<PilotDashboardStats>("/backoffice/pilot/dashboard")
}

export function getPilotDeliveries(params?: {
  status?: string
  service_type?: string
  search?: string
  date_from?: string
  date_to?: string
}) {
  const query = new URLSearchParams()
  if (params?.status) query.set("status", params.status)
  if (params?.service_type) query.set("service_type", params.service_type)
  if (params?.search) query.set("search", params.search)
  if (params?.date_from) query.set("date_from", params.date_from)
  if (params?.date_to) query.set("date_to", params.date_to)

  const qs = query.toString()
  return apiGet<PilotDutyItem[]>(`/backoffice/pilot/deliveries${qs ? `?${qs}` : ""}`)
}

export function uploadPilotDeliveryProof(formData: FormData) {
  return apiUpload<DocumentationDelivery>("/backoffice/pilot/deliveries/upload", formData)
}

export function deletePilotDeliveryProof(deliveryId: number) {
  return apiDelete(`/backoffice/pilot/deliveries/${deliveryId}/proof`)
}


