import {
  type ListServicesQuery,
  bookingsApi,
  isNotFoundError,
  servicesApi,
} from '@/lib/api'
import {
  type Booking,
  type BookingsSearchParams,
  type CreateBookingPayload,
  type PaginatedBookingsResponse,
  type PaginatedServicesResponse,
  type Service,
  type ServicesSearchParams,
  bookingSchema,
  bookingsListSchema,
  paginatedBookingsResponseSchema,
  paginatedServicesResponseSchema,
  serviceSchema,
  servicesListSchema,
} from '@/lib/schemas'

export interface BookingsResult {
  bookings: Booking[]
  totalCount: number
}

function mapServiceSortField(
  sortBy?: ServicesSearchParams['sortBy']
): ListServicesQuery['sort_by'] {
  if (sortBy === 'price') return 'price'
  if (sortBy === 'title') return 'name'
  return 'created_at'
}

function mapBookingSortField(
  sortBy?: BookingsSearchParams['sortBy']
): 'created_at' | 'scheduled_at' | 'total_price' {
  if (sortBy === 'scheduledAt') return 'scheduled_at'
  if (sortBy === 'totalPrice') return 'total_price'
  return 'created_at'
}

/**
 * Fetches customer bookings ordered from most recent to oldest.
 */
export async function fetchCustomerBookings(): Promise<BookingsResult> {
  const response = await bookingsApi.listMyBookings({
    page: 1,
    size: 100,
    sort_by: 'created_at',
    sort_order: 'desc',
  })

  return {
    bookings: bookingsListSchema.parse(response.items),
    totalCount: response.total,
  }
}

/**
 * Fetches active and available services for quick booking on the dashboard.
 */
export async function fetchAvailableServices(): Promise<Service[]> {
  const response = await servicesApi.listServices({
    is_available: true,
    is_active: true,
    sort_by: 'created_at',
    sort_order: 'desc',
    page: 1,
    size: 12,
  })

  return servicesListSchema.parse(response.items)
}

/**
 * Cancels an eligible booking via PATCH /api/v1/bookings/{booking_id}/cancel.
 */
export async function cancelBooking(bookingId: string): Promise<Booking> {
  const updated = await bookingsApi.cancelBooking(bookingId)
  return bookingSchema.parse(updated)
}

/**
 * Creates a new booking via POST /api/v1/bookings.
 */
export async function createBooking(
  payload: CreateBookingPayload
): Promise<Booking> {
  const created = await bookingsApi.createBooking({
    service_id: payload.serviceId,
    scheduled_at: payload.scheduledAt,
    ...(payload.notes ? { notes: payload.notes } : {}),
  })
  return bookingSchema.parse(created)
}

/**
 * Fetches paginated, filtered, and sorted services from GET /api/v1/services.
 */
export async function fetchServices(
  params: ServicesSearchParams
): Promise<PaginatedServicesResponse> {
  const page = params.page ?? 1
  const size = params.limit ?? 6

  const response = await servicesApi.listServices({
    page,
    size,
    sort_by: mapServiceSortField(params.sortBy),
    sort_order: params.sortOrder ?? 'desc',
    search: params.search?.trim() || undefined,
    category:
      params.category && params.category !== 'all'
        ? params.category
        : undefined,
    min_price:
      typeof params.minPrice === 'number' ? params.minPrice : undefined,
    max_price:
      typeof params.maxPrice === 'number' ? params.maxPrice : undefined,
    is_available: params.availableOnly ? true : undefined,
    is_active: true,
  })

  return paginatedServicesResponseSchema.parse({
    services: response.items,
    meta: {
      total: response.total,
      page: response.page,
      limit: response.size,
      totalPages: Math.max(1, response.pages),
    },
  })
}

/**
 * Fetches a single service record from GET /api/v1/services/{service_id}.
 */
export async function fetchServiceById(
  serviceId: string
): Promise<Service | null> {
  try {
    const service = await servicesApi.getServiceById(serviceId)
    return serviceSchema.parse(service)
  } catch (error) {
    if (isNotFoundError(error)) {
      return null
    }
    throw error
  }
}

/**
 * Fetches paginated, filtered, and sorted customer bookings from GET /api/v1/bookings.
 */
export async function fetchBookingsPage(
  params: BookingsSearchParams
): Promise<PaginatedBookingsResponse> {
  const page = params.page ?? 1
  const limit = params.limit ?? 5
  const keyword = params.search?.trim().toLowerCase() ?? ''
  const sort_by = mapBookingSortField(params.sortBy)
  const sort_order = params.sortOrder ?? 'desc'
  const status =
    params.status && params.status !== 'ALL' ? params.status : undefined

  if (keyword) {
    // OpenAPI GET /api/v1/bookings has no server-side text search parameter,
    // so fetch up to max page size (100) and apply search filtering client-side.
    const response = await bookingsApi.listMyBookings({
      page: 1,
      size: 100,
      status,
      sort_by,
      sort_order,
    })

    const parsed = bookingsListSchema.parse(response.items)
    const filtered = parsed.filter((booking) => {
      const haystack = [
        booking.id,
        booking.serviceTitle,
        booking.serviceCategory ?? '',
        booking.notes ?? '',
      ]
        .join(' ')
        .toLowerCase()
      return haystack.includes(keyword)
    })

    const total = filtered.length
    const totalPages = Math.max(1, Math.ceil(total / limit))
    const safePage = Math.min(page, totalPages)
    const start = (safePage - 1) * limit

    return paginatedBookingsResponseSchema.parse({
      bookings: filtered.slice(start, start + limit),
      meta: {
        total,
        page: safePage,
        limit,
        totalPages,
      },
    })
  }

  const response = await bookingsApi.listMyBookings({
    page,
    size: limit,
    status,
    sort_by,
    sort_order,
  })

  return paginatedBookingsResponseSchema.parse({
    bookings: response.items,
    meta: {
      total: response.total,
      page: response.page,
      limit: response.size,
      totalPages: Math.max(1, response.pages),
    },
  })
}

/**
 * Fetches a single booking record from GET /api/v1/bookings/{booking_id}.
 */
export async function fetchBookingById(
  bookingId: string
): Promise<Booking | null> {
  try {
    const booking = await bookingsApi.getBookingById(bookingId)
    return bookingSchema.parse(booking)
  } catch (error) {
    if (isNotFoundError(error)) {
      return null
    }
    throw error
  }
}
