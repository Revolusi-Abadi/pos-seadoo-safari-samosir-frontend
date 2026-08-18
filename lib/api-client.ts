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
  | "RESERVED"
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
