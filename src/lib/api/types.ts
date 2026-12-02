/**
 * TypeScript contracts derived directly from the FastAPI OpenAPI 3.1.0 specification.
 */

export type UserRole = 'CUSTOMER' | 'ADMIN'

export type BookingStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'IN_PROGRESS'
  | 'COMPLETED'
  | 'CANCELLED'

export type ServiceSortField = 'price' | 'name' | 'created_at'
export type BookingSortField = 'scheduled_at' | 'created_at' | 'total_price'
export type SortDirection = 'asc' | 'desc'

export interface UserRegisterRequest {
  email: string
  password: string
  full_name: string
}

export interface UserLoginRequest {
  email: string
  password: string
}

export interface UserProfileResponse {
  id: string
  email: string
  full_name: string
  role: UserRole
  created_at: string
}

export interface MessageResponse {
  message: string
}

export interface ServiceResponse {
  id: string
  created_by: string
  name: string
  description: string
  category: string | null
  price: string
  duration_minutes: number
  is_available: boolean
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface ServiceCreateRequest {
  name: string
  description: string
  category?: string | null
  price: number | string
  duration_minutes?: number
  is_available?: boolean
}

export interface ServiceUpdateRequest {
  name?: string | null
  description?: string | null
  category?: string | null
  price?: number | string | null
  duration_minutes?: number | null
  is_available?: boolean | null
  is_active?: boolean | null
}

export interface PaginatedResponse<T> {
  items: T[]
  total: number
  page: number
  size: number
  pages: number
}

export type PaginatedServiceResponse = PaginatedResponse<ServiceResponse>

export interface ListServicesQuery {
  search?: string | null
  category?: string | null
  min_price?: number | string | null
  max_price?: number | string | null
  is_available?: boolean | null
  is_active?: boolean | null
  sort_by?: ServiceSortField
  sort_order?: SortDirection
  page?: number
  size?: number
}

export interface BookingServiceSummary {
  id: string
  name: string
  category: string | null
  price: string
}

export interface BookingCustomerSummary {
  id: string
  email: string
  full_name: string
}

export interface BookingResponse {
  id: string
  scheduled_at: string
  status: BookingStatus
  total_price: string
  notes: string | null
  created_at: string
  updated_at: string
  service: BookingServiceSummary
}

export interface AdminBookingResponse extends BookingResponse {
  customer: BookingCustomerSummary
}

export interface BookingCreateRequest {
  service_id: string
  scheduled_at: string
  notes?: string | null
}

export interface BookingStatusUpdateRequest {
  status: BookingStatus
}

export interface ListBookingsQuery {
  status?: BookingStatus | null
  date_from?: string | null
  date_to?: string | null
  service_id?: string | null
  sort_by?: BookingSortField
  sort_order?: SortDirection
  page?: number
  size?: number
}

export interface ListAdminBookingsQuery extends ListBookingsQuery {
  customer_id?: string | null
}

export type PaginatedBookingResponse = PaginatedResponse<BookingResponse>
export type PaginatedAdminBookingResponse =
  PaginatedResponse<AdminBookingResponse>

export interface FastApiValidationErrorItem {
  loc: Array<string | number>
  msg: string
  type: string
  input?: unknown
  ctx?: Record<string, unknown>
}

export interface FastApiHTTPValidationError {
  detail?: FastApiValidationErrorItem[]
}
