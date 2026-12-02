import {
  type ListServicesQuery,
  adminBookingsApi,
  bookingsApi,
  isNotFoundError,
  servicesApi,
} from '@/lib/api'
import {
  type AdminBookingsSearchParams,
  type AdminServicesSearchParams,
  type Booking,
  type BookingStatus,
  type PaginatedBookingsResponse,
  type PaginatedServicesResponse,
  type Service,
  type ServiceFormOutput,
  bookingSchema,
  bookingsListSchema,
  paginatedBookingsResponseSchema,
  paginatedServicesResponseSchema,
  serviceSchema,
  servicesListSchema,
} from '@/lib/schemas'

export const ALLOWED_STATUS_TRANSITIONS: Record<
  BookingStatus,
  ReadonlyArray<BookingStatus>
> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
}

function mapServiceSortField(
  sortBy?: AdminServicesSearchParams['sortBy']
): ListServicesQuery['sort_by'] {
  if (sortBy === 'price') return 'price'
  if (sortBy === 'title') return 'name'
  return 'created_at'
}

function getLocalDayBoundsIso(dateStr: string): {
  date_from: string
  date_to: string
} | null {
  const [year, month, day] = dateStr.split('-').map(Number)
  if (!year || !month || !day) return null
  const start = new Date(year, month - 1, day, 0, 0, 0, 0)
  const end = new Date(year, month - 1, day, 23, 59, 59, 999)
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return null
  }
  return {
    date_from: start.toISOString(),
    date_to: end.toISOString(),
  }
}

export interface AdminBookingsOverviewResult {
  bookings: Booking[]
  totalCount: number
}

export async function fetchAdminBookings(): Promise<AdminBookingsOverviewResult> {
  const response = await adminBookingsApi.listAllBookings({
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

export interface AdminServicesOverviewResult {
  services: Service[]
  totalCount: number
}

export async function fetchAdminServices(): Promise<AdminServicesOverviewResult> {
  const response = await servicesApi.listServices({
    page: 1,
    size: 100,
    sort_by: 'created_at',
    sort_order: 'desc',
  })

  return {
    services: servicesListSchema.parse(response.items),
    totalCount: response.total,
  }
}

export async function fetchAdminServicesPage(
  params: AdminServicesSearchParams
): Promise<PaginatedServicesResponse> {
  const page = params.page ?? 1
  const size = params.limit ?? 8
  const status = params.status ?? 'all'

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
    is_active:
      status === 'active' ? true : status === 'inactive' ? false : undefined,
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

export async function createAdminService(
  payload: ServiceFormOutput
): Promise<Service> {
  const created = await servicesApi.createService({
    name: payload.title,
    description: payload.description,
    category: payload.category.trim() || null,
    price: payload.price,
    duration_minutes: payload.durationMinutes,
    is_available: payload.isAvailable,
  })
  return serviceSchema.parse(created)
}

export async function updateAdminService(
  serviceId: string,
  payload: ServiceFormOutput
): Promise<Service> {
  const updated = await servicesApi.updateService(serviceId, {
    name: payload.title,
    description: payload.description,
    category: payload.category.trim() || null,
    price: payload.price,
    duration_minutes: payload.durationMinutes,
    is_available: payload.isAvailable,
  })
  return serviceSchema.parse(updated)
}

export async function toggleAdminServiceActive(
  serviceId: string
): Promise<Service> {
  const updated = await servicesApi.toggleServiceActive(serviceId)
  return serviceSchema.parse(updated)
}

export async function deleteAdminService(serviceId: string): Promise<void> {
  await servicesApi.deleteService(serviceId)
}

export async function updateAdminBookingStatus(
  bookingId: string,
  nextStatus: BookingStatus
): Promise<Booking> {
  const updated = await adminBookingsApi.updateBookingStatus(bookingId, {
    status: nextStatus,
  })
  return bookingSchema.parse(updated)
}

export async function fetchAdminBookingsPage(
  params: AdminBookingsSearchParams
): Promise<PaginatedBookingsResponse> {
  const page = params.page ?? 1
  const limit = params.limit ?? 8
  const sort_by =
    params.sortBy === 'scheduledAt' ? 'scheduled_at' : 'created_at'
  const sort_order = params.sortOrder ?? 'desc'
  const status =
    params.status && params.status !== 'ALL' ? params.status : undefined
  const dayBounds = params.date ? getLocalDayBoundsIso(params.date) : null
  const keyword = params.search?.trim().toLowerCase() ?? ''

  if (keyword) {
    // OpenAPI GET /api/v1/admin/bookings has no server-side text search parameter,
    // so fetch up to max page size (100) and apply search filtering client-side.
    const response = await adminBookingsApi.listAllBookings({
      page: 1,
      size: 100,
      status,
      date_from: dayBounds?.date_from,
      date_to: dayBounds?.date_to,
      sort_by,
      sort_order,
    })

    const parsed = bookingsListSchema.parse(response.items)
    const filtered = parsed.filter((booking) => {
      const haystack = [
        booking.id,
        booking.customerName,
        booking.customerEmail,
        booking.serviceTitle,
        booking.serviceCategory ?? '',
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

  const response = await adminBookingsApi.listAllBookings({
    page,
    size: limit,
    status,
    date_from: dayBounds?.date_from,
    date_to: dayBounds?.date_to,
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

export async function fetchAdminBookingById(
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
