const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080/api"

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
}

export function getToken(): string | null {
  if (typeof window === "undefined") return null
  return window.localStorage.getItem(TOKEN_STORAGE_KEY)
}

export function setSession(token: string, user: AuthUser) {
  if (typeof window === "undefined") return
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

export type Jetski = {
  jetski_id: number
  jetski_code: string
  jetski_name: string
  registration_number: string
  status: "AVAILABLE" | "IN_USE" | "MAINTENANCE"
  hour_meter: number
  outlet_id: number
  created_at: string
  updated_at: string
}

export function getJetskis() {
  return apiGet<Jetski[]>("/backoffice/jetskis")
}

export type Customer = {
  customer_id: number
  customer_code: string
  customer_name: string
  phone_number: string
  identity_number: string
  email: string
  address: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export function getCustomers() {
  return apiGet<Customer[]>("/backoffice/customers")
}

export type CreateCustomerInput = Pick<
  Customer,
  "customer_name" | "phone_number" | "identity_number" | "email" | "address"
>

export function createCustomer(input: CreateCustomerInput) {
  return apiPost<Customer>("/backoffice/customers", input)
}

export type BackofficeUser = {
  user_id: number
  user_code: string
  username: string
  user_name: string
  email: string
  phone_number: string
  role_id: number
  outlet_id: number | null
  is_active: boolean
}

export type CreateUserInput = Pick<
  BackofficeUser,
  "username" | "user_name" | "email" | "phone_number" | "role_id"
> & {
  outlet_id: number
  password: string
}

export function getUsers() {
  return apiGet<BackofficeUser[]>("/backoffice/users")
}

export function createUser(input: CreateUserInput) {
  return apiPost<BackofficeUser>("/backoffice/users", input)
}
