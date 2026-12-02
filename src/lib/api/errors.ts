import axios from 'axios'
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'

import type { FastApiValidationErrorItem } from '@/lib/api/types'

export type ApiErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'VALIDATION_ERROR'
  | 'BAD_REQUEST'
  | 'SERVER_ERROR'
  | 'TIMEOUT'
  | 'NETWORK_ERROR'
  | 'UNKNOWN_ERROR'

export type FieldErrorsMap = Record<string, string>

export interface ApiErrorInit {
  message: string
  status: number | null
  code: ApiErrorCode
  fieldErrors?: FieldErrorsMap
  detail?: unknown
  raw?: unknown
}

/**
 * Normalized API error returned by the centralized Axios response interceptor.
 */
export class ApiError extends Error {
  readonly status: number | null
  readonly code: ApiErrorCode
  readonly fieldErrors: FieldErrorsMap
  readonly detail: unknown
  readonly raw: unknown

  constructor(init: ApiErrorInit) {
    super(init.message)
    this.name = 'ApiError'
    this.status = init.status
    this.code = init.code
    this.fieldErrors = init.fieldErrors ?? {}
    this.detail = init.detail
    this.raw = init.raw
  }

  get isUnauthorized(): boolean {
    return this.status === 401 || this.code === 'UNAUTHORIZED'
  }

  get isForbidden(): boolean {
    return this.status === 403 || this.code === 'FORBIDDEN'
  }

  get isNotFound(): boolean {
    return this.status === 404 || this.code === 'NOT_FOUND'
  }

  get isValidationError(): boolean {
    return this.status === 422 || this.code === 'VALIDATION_ERROR'
  }

  get isServerError(): boolean {
    return (
      (this.status !== null && this.status >= 500) ||
      this.code === 'SERVER_ERROR'
    )
  }

  get isNetworkError(): boolean {
    return this.code === 'NETWORK_ERROR' || this.code === 'TIMEOUT'
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError
}

export function isUnauthorizedError(error: unknown): boolean {
  if (isApiError(error)) return error.isUnauthorized
  if (axios.isAxiosError(error)) return error.response?.status === 401
  return false
}

export function isForbiddenError(error: unknown): boolean {
  if (isApiError(error)) return error.isForbidden
  if (axios.isAxiosError(error)) return error.response?.status === 403
  return false
}

export function isNotFoundError(error: unknown): boolean {
  if (isApiError(error)) return error.isNotFound
  if (axios.isAxiosError(error)) return error.response?.status === 404
  return false
}

function isValidationItem(item: unknown): item is FastApiValidationErrorItem {
  return (
    Boolean(item) &&
    typeof item === 'object' &&
    Array.isArray((item as FastApiValidationErrorItem).loc) &&
    typeof (item as FastApiValidationErrorItem).msg === 'string'
  )
}

function formatFieldLabel(field: string): string {
  return field
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase())
}

function parseFastApiValidationItems(items: FastApiValidationErrorItem[]): {
  message: string
  fieldErrors: FieldErrorsMap
} {
  const fieldErrors: FieldErrorsMap = {}
  const summaries: string[] = []

  for (const item of items) {
    const cleanMsg = item.msg.replace(/^Value error,\s*/i, '').trim()
    const locParts = item.loc.filter(
      (part): part is string =>
        typeof part === 'string' &&
        part !== 'body' &&
        part !== 'query' &&
        part !== 'path'
    )
    const fieldName = locParts[locParts.length - 1]

    if (fieldName) {
      if (!fieldErrors[fieldName]) {
        fieldErrors[fieldName] = cleanMsg
      }
      summaries.push(`${formatFieldLabel(fieldName)}: ${cleanMsg}`)
    } else {
      summaries.push(cleanMsg)
    }
  }

  return {
    message:
      summaries.length > 0
        ? summaries.join(' ')
        : 'Please check the highlighted fields and try again.',
    fieldErrors,
  }
}

function resolveStatusCode(status: number | null): ApiErrorCode {
  if (status === 401) return 'UNAUTHORIZED'
  if (status === 403) return 'FORBIDDEN'
  if (status === 404) return 'NOT_FOUND'
  if (status === 409) return 'CONFLICT'
  if (status === 422) return 'VALIDATION_ERROR'
  if (status !== null && status >= 500) return 'SERVER_ERROR'
  if (status !== null && status >= 400) return 'BAD_REQUEST'
  return 'UNKNOWN_ERROR'
}

function defaultStatusMessage(status: number | null): string {
  switch (status) {
    case 400:
      return 'Invalid request. Please check your input and try again.'
    case 401:
      return 'Authentication required. Please sign in to continue.'
    case 403:
      return 'You do not have permission to perform this action.'
    case 404:
      return 'The requested resource was not found.'
    case 409:
      return 'This action conflicts with the current state of the resource.'
    case 422:
      return 'Validation failed. Please review your input.'
    default:
      if (status !== null && status >= 500) {
        return 'A server error occurred. Please try again in a moment.'
      }
      return 'An unexpected request error occurred.'
  }
}

/**
 * Converts Axios, FastAPI, or arbitrary thrown values into a consistent ApiError.
 */
export function normalizeApiError(error: unknown): ApiError {
  if (isApiError(error)) {
    return error
  }

  if (axios.isAxiosError(error)) {
    if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
      return new ApiError({
        message: 'The request timed out. Please check your connection and try again.',
        status: null,
        code: 'TIMEOUT',
        raw: error,
      })
    }

    if (!error.response) {
      return new ApiError({
        message:
          'Unable to reach the server. Please verify the backend is running and try again.',
        status: null,
        code: 'NETWORK_ERROR',
        raw: error,
      })
    }

    const status = error.response.status
    const data = error.response.data as Record<string, unknown> | string | undefined
    const code = resolveStatusCode(status)

    if (data && typeof data === 'object') {
      const detail = data.detail

      if (Array.isArray(detail)) {
        const validationItems = detail.filter(isValidationItem)
        if (validationItems.length > 0) {
          const parsed = parseFastApiValidationItems(validationItems)
          return new ApiError({
            message: parsed.message,
            status,
            code: status === 422 ? 'VALIDATION_ERROR' : code,
            fieldErrors: parsed.fieldErrors,
            detail,
            raw: error,
          })
        }
      }

      if (typeof detail === 'string' && detail.trim()) {
        return new ApiError({
          message: detail.trim(),
          status,
          code,
          detail,
          raw: error,
        })
      }

      const fallbackDetail =
        (typeof data.message === 'string' && data.message.trim()) ||
        (typeof data.error === 'string' && data.error.trim())

      if (fallbackDetail) {
        return new ApiError({
          message: fallbackDetail,
          status,
          code,
          detail: data,
          raw: error,
        })
      }
    } else if (typeof data === 'string' && data.trim()) {
      return new ApiError({
        message: data.trim(),
        status,
        code,
        detail: data,
        raw: error,
      })
    }

    return new ApiError({
      message: defaultStatusMessage(status),
      status,
      code,
      detail: data,
      raw: error,
    })
  }

  if (error instanceof Error) {
    return new ApiError({
      message: error.message || 'An unexpected error occurred.',
      status: null,
      code: 'UNKNOWN_ERROR',
      raw: error,
    })
  }

  return new ApiError({
    message: 'An unexpected error occurred.',
    status: null,
    code: 'UNKNOWN_ERROR',
    raw: error,
  })
}

/**
 * Extracts a user-friendly error message from an ApiError, AxiosError, or unknown error.
 */
export function getApiErrorMessage(error: unknown, fallback: string): string {
  const normalized = normalizeApiError(error)
  return normalized.message.trim() || fallback
}

export function getApiFieldErrors(error: unknown): FieldErrorsMap {
  return normalizeApiError(error).fieldErrors
}

/**
 * Maps FastAPI 422 field validation errors onto react-hook-form fields.
 * Returns true if at least one field error was applied.
 */
export function applyApiFormErrors<TFieldValues extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<TFieldValues>,
  fieldMap: Record<string, Path<TFieldValues>>
): boolean {
  const fieldErrors = getApiFieldErrors(error)
  let applied = false

  for (const [apiField, message] of Object.entries(fieldErrors)) {
    const formField = fieldMap[apiField]
    if (formField) {
      setError(formField, { type: 'server', message })
      applied = true
    }
  }

  return applied
}
