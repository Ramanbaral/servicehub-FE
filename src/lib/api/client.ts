import axios, { type AxiosInstance, type InternalAxiosRequestConfig } from 'axios'

import { ApiError, normalizeApiError } from '@/lib/api/errors'

declare module 'axios' {
  export interface AxiosRequestConfig {
    /** Skip global 401 session-expiration handler (used for login/register/session bootstrap). */
    skipAuthHandling?: boolean
    /** Skip global 403/5xx notification hooks when handled directly by the caller. */
    skipGlobalErrorHandler?: boolean
  }
}

export interface ApiInterceptorHandlers {
  onUnauthorized?: (error: ApiError) => void | Promise<void>
  onForbidden?: (error: ApiError) => void
  onServerError?: (error: ApiError) => void
}

const DEFAULT_TIMEOUT_MS = 15_000

/**
 * Resolves the FastAPI /api/v1 base URL from Vite environment variables.
 * Falls back to `/api/v1` so the Vite dev proxy works out-of-the-box with HttpOnly cookies.
 */
export function resolveApiBaseUrl(): string {
  const raw = (
    import.meta.env.VITE_API_BASE_URL ||
    import.meta.env.VITE_API_URL ||
    ''
  ).trim()

  if (!raw) {
    return '/api/v1'
  }

  const normalized = raw.replace(/\/+$/, '')
  if (normalized.endsWith('/api/v1')) {
    return normalized
  }
  if (normalized.endsWith('/api')) {
    return `${normalized}/v1`
  }
  return `${normalized}/api/v1`
}

function resolveApiTimeout(): number {
  const parsed = Number(import.meta.env.VITE_API_TIMEOUT_MS)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_TIMEOUT_MS
}

let handlers: ApiInterceptorHandlers = {}
let unauthorizedInFlight: Promise<void> | null = null

/**
 * Registers global lifecycle callbacks for 401, 403, and 5xx responses.
 */
export function configureApiInterceptors(
  nextHandlers: ApiInterceptorHandlers
): void {
  handlers = nextHandlers
}

function triggerUnauthorizedOnce(error: ApiError): void {
  if (!handlers.onUnauthorized) return
  if (unauthorizedInFlight) return

  unauthorizedInFlight = Promise.resolve(handlers.onUnauthorized(error)).finally(
    () => {
      unauthorizedInFlight = null
    }
  )
}

/**
 * Centralized Axios instance configured for FastAPI HttpOnly cookie authentication.
 */
export const api: AxiosInstance = axios.create({
  baseURL: resolveApiBaseUrl(),
  timeout: resolveApiTimeout(),
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
})

api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    config.withCredentials = true

    // Let browser set multipart boundaries automatically when sending FormData
    if (
      typeof FormData !== 'undefined' &&
      config.data instanceof FormData &&
      config.headers
    ) {
      delete config.headers['Content-Type']
    }

    return config
  },
  (error: unknown) => Promise.reject(normalizeApiError(error))
)

api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    const config = axios.isAxiosError(error) ? error.config : undefined
    const normalized = normalizeApiError(error)

    if (normalized.isUnauthorized && !config?.skipAuthHandling) {
      triggerUnauthorizedOnce(normalized)
    } else if (normalized.isForbidden && !config?.skipGlobalErrorHandler) {
      handlers.onForbidden?.(normalized)
    } else if (normalized.isServerError && !config?.skipGlobalErrorHandler) {
      handlers.onServerError?.(normalized)
    }

    return Promise.reject(normalized)
  }
)
