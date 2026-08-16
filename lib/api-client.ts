const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080/api"

const TOKEN_STORAGE_KEY = "seadoo_jwt_token"
const USER_STORAGE_KEY = "seadoo_user"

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
}

export function getSessionUser(): AuthUser | null {
  if (typeof window === "undefined") return null
  const raw = window.localStorage.getItem(USER_STORAGE_KEY)
  if (!raw) return null
  try {
    return JSON.parse(raw) as AuthUser
  } catch {
    return null
  }
}

export function clearSession() {
  if (typeof window === "undefined") return
  window.localStorage.removeItem(TOKEN_STORAGE_KEY)
  window.localStorage.removeItem(USER_STORAGE_KEY)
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
