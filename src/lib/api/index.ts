export {
  api,
  configureApiInterceptors,
  resolveApiBaseUrl,
  type ApiInterceptorHandlers,
} from '@/lib/api/client'
export {
  ApiError,
  applyApiFormErrors,
  getApiErrorMessage,
  getApiFieldErrors,
  isApiError,
  isForbiddenError,
  isNotFoundError,
  isUnauthorizedError,
  normalizeApiError,
  type ApiErrorCode,
  type ApiErrorInit,
  type FieldErrorsMap,
} from '@/lib/api/errors'
export { adminBookingsApi } from '@/lib/api/admin-bookings.api'
export { authApi } from '@/lib/api/auth.api'
export { bookingsApi } from '@/lib/api/bookings.api'
export { healthApi } from '@/lib/api/health.api'
export { servicesApi } from '@/lib/api/services.api'
export type * from '@/lib/api/types'
