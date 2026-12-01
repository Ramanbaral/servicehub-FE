import axios from 'axios'

import { api } from '@/lib/api'
import { USE_DUMMY_BACKEND } from '@/lib/auth'
import {
  cancelMockBooking,
  createMockBooking,
  getAllMockServices,
  getMockBookingById,
  getMockBookings,
  getMockServiceById,
  getMockServices,
  mockDelay,
} from '@/lib/mock-db'
import {
  type Booking,
  type BookingsSearchParams,
  type CancelBookingFormValues,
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

function extractArrayPayload(
  data: unknown,
  keys: string[]
): { items: unknown[]; totalCount?: number } {
  if (Array.isArray(data)) {
    return { items: data, totalCount: data.length }
  }
  if (data && typeof data === 'object') {
    const record = data as Record<string, unknown>
    const meta =
      record.meta && typeof record.meta === 'object'
        ? (record.meta as Record<string, unknown>)
        : undefined
    const total =
      typeof record.total === 'number'
        ? record.total
        : typeof record.totalCount === 'number'
          ? record.totalCount
          : typeof meta?.total === 'number'
            ? meta.total
            : undefined

    for (const key of keys) {
      const candidate = record[key]
      if (Array.isArray(candidate)) {
        return { items: candidate, totalCount: total ?? candidate.length }
      }
      if (candidate && typeof candidate === 'object') {
        const nested = candidate as Record<string, unknown>
        for (const nestedKey of keys) {
          if (Array.isArray(nested[nestedKey])) {
            const arr = nested[nestedKey] as unknown[]
            return { items: arr, totalCount: total ?? arr.length }
          }
        }
      }
    }
  }
  return { items: [], totalCount: 0 }
}

function sortBookingsDesc(list: Booking[]): Booking[] {
  return [...list].sort((a, b) => {
    const aTime = Date.parse(a.createdAt || a.scheduledAt || '') || 0
    const bTime = Date.parse(b.createdAt || b.scheduledAt || '') || 0
    return bTime - aTime
  })
}

/**
 * Fetches customer bookings ordered from most recent to oldest.
 */
export async function fetchCustomerBookings(): Promise<BookingsResult> {
  if (USE_DUMMY_BACKEND) {
    await mockDelay(280)
    const sorted = sortBookingsDesc(getMockBookings())
    return {
      bookings: sorted,
      totalCount: sorted.length,
    }
  }

  const response = await api.get<unknown>('/bookings', {
    params: {
      page: 1,
      limit: 50,
      sortBy: 'createdAt',
      order: 'desc',
    },
  })

  const { items, totalCount } = extractArrayPayload(response.data, [
    'bookings',
    'items',
    'data',
    'results',
  ])
  const parsed = bookingsListSchema.parse(items)
  const sorted = sortBookingsDesc(parsed)

  return {
    bookings: sorted,
    totalCount: totalCount ?? sorted.length,
  }
}

/**
 * Fetches active/available services for quick booking on the dashboard.
 */
export async function fetchAvailableServices(): Promise<Service[]> {
  if (USE_DUMMY_BACKEND) {
    await mockDelay(240)
    return getMockServices()
  }

  const response = await api.get<unknown>('/services', {
    params: {
      active: true,
      limit: 12,
    },
  })

  const { items } = extractArrayPayload(response.data, [
    'services',
    'items',
    'data',
    'results',
  ])
  const parsed = servicesListSchema.parse(items)
  return parsed.filter((service) => service.isAvailable)
}

/**
 * Cancels an eligible booking via PATCH /bookings/:id/cancel (or dummy store).
 */
export async function cancelBooking(
  bookingId: string,
  payload: CancelBookingFormValues
): Promise<void> {
  if (USE_DUMMY_BACKEND) {
    await mockDelay(250)
    cancelMockBooking(bookingId, payload)
    return
  }

  const body = payload.reason ? { reason: payload.reason } : {}
  await api.patch(`/bookings/${encodeURIComponent(bookingId)}/cancel`, body)
}

/**
 * Creates a new booking via POST /bookings (or dummy store).
 */
export async function createBooking(
  service: Service,
  payload: CreateBookingPayload
): Promise<Booking> {
  if (USE_DUMMY_BACKEND) {
    await mockDelay(450)
    return createMockBooking(service, payload)
  }

  const response = await api.post<unknown>('/bookings', {
    serviceId: payload.serviceId,
    scheduledAt: payload.scheduledAt,
    timeSlot: payload.timeSlot,
    ...(payload.notes ? { notes: payload.notes } : {}),
  })

  const raw =
    response.data && typeof response.data === 'object'
      ? ((response.data as Record<string, unknown>).booking ??
          (response.data as Record<string, unknown>).data ??
          response.data)
      : response.data

  return bookingSchema.parse(raw)
}

/**
 * Fetches paginated, filtered, and sorted services from GET /services (or dummy store).
 */
export async function fetchServices(
  params: ServicesSearchParams
): Promise<PaginatedServicesResponse> {
  const page = params.page ?? 1
  const limit = params.limit ?? 6
  const sortBy = params.sortBy ?? 'createdAt'
  const sortOrder = params.sortOrder ?? 'desc'

  if (USE_DUMMY_BACKEND) {
    await mockDelay(240)
    const all = getAllMockServices()
    const categories = Array.from(
      new Set(
        all
          .map((s) => s.category)
          .filter((c): c is string => Boolean(c && c.trim()))
      )
    ).sort((a, b) => a.localeCompare(b))

    const keyword = params.search?.trim().toLowerCase() ?? ''
    const filtered = all.filter((service) => {
      if (params.availableOnly && !service.isAvailable) {
        return false
      }
      if (
        params.category &&
        params.category !== 'all' &&
        service.category?.toLowerCase() !== params.category.toLowerCase()
      ) {
        return false
      }
      if (
        typeof params.minPrice === 'number' &&
        service.price < params.minPrice
      ) {
        return false
      }
      if (
        typeof params.maxPrice === 'number' &&
        service.price > params.maxPrice
      ) {
        return false
      }
      if (keyword) {
        const haystack = [
          service.title,
          service.description ?? '',
          service.category ?? '',
        ]
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(keyword)) {
          return false
        }
      }
      return true
    })

    const sorted = [...filtered].sort((a, b) => {
      let cmp = 0
      if (sortBy === 'price') {
        cmp = a.price - b.price
      } else if (sortBy === 'title') {
        cmp = a.title.localeCompare(b.title)
      } else {
        const aTime = Date.parse(a.createdAt || '') || 0
        const bTime = Date.parse(b.createdAt || '') || 0
        cmp = aTime - bTime
      }
      return sortOrder === 'asc' ? cmp : -cmp
    })

    const total = sorted.length
    const totalPages = Math.max(1, Math.ceil(total / limit))
    const safePage = Math.min(page, totalPages)
    const start = (safePage - 1) * limit
    const paginated = sorted.slice(start, start + limit)

    return paginatedServicesResponseSchema.parse({
      services: paginated,
      meta: {
        total,
        page: safePage,
        limit,
        totalPages,
      },
      categories,
    })
  }

  const queryParams: Record<string, unknown> = {
    page,
    limit,
    sortBy,
    sortOrder,
  }
  if (params.search?.trim()) queryParams.search = params.search.trim()
  if (params.category && params.category !== 'all') {
    queryParams.category = params.category
  }
  if (typeof params.minPrice === 'number') {
    queryParams.minPrice = params.minPrice
  }
  if (typeof params.maxPrice === 'number') {
    queryParams.maxPrice = params.maxPrice
  }
  if (params.availableOnly) {
    queryParams.availableOnly = true
  }

  const response = await api.get<unknown>('/services', { params: queryParams })
  const raw = response.data
  const { items, totalCount } = extractArrayPayload(raw, [
    'services',
    'items',
    'data',
    'results',
  ])

  const record =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const metaRecord =
    record.meta && typeof record.meta === 'object'
      ? (record.meta as Record<string, unknown>)
      : record.pagination && typeof record.pagination === 'object'
        ? (record.pagination as Record<string, unknown>)
        : {}

  const total =
    typeof metaRecord.total === 'number'
      ? metaRecord.total
      : typeof totalCount === 'number'
        ? totalCount
        : items.length
  const totalPages =
    typeof metaRecord.totalPages === 'number'
      ? Math.max(1, metaRecord.totalPages)
      : Math.max(1, Math.ceil(total / limit))

  const categories = Array.isArray(record.categories)
    ? record.categories.filter((c): c is string => typeof c === 'string')
    : undefined

  return paginatedServicesResponseSchema.parse({
    services: items,
    meta: {
      total,
      page: typeof metaRecord.page === 'number' ? metaRecord.page : page,
      limit: typeof metaRecord.limit === 'number' ? metaRecord.limit : limit,
      totalPages,
    },
    categories,
  })
}

export async function fetchServiceById(
  serviceId: string
): Promise<Service | null> {
  if (USE_DUMMY_BACKEND) {
    await mockDelay(180)
    return getMockServiceById(serviceId)
  }

  try {
    const response = await api.get<unknown>(
      `/services/${encodeURIComponent(serviceId)}`
    )
    const raw =
      response.data && typeof response.data === 'object'
        ? ((response.data as Record<string, unknown>).service ??
            (response.data as Record<string, unknown>).data ??
            response.data)
        : response.data
    return serviceSchema.parse(raw)
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) {
      return null
    }
    throw error
  }
}

/**
 * Fetches paginated, filtered, and sorted customer bookings from GET /bookings (or dummy store).
 */
export async function fetchBookingsPage(
  params: BookingsSearchParams
): Promise<PaginatedBookingsResponse> {
  const page = params.page ?? 1
  const limit = params.limit ?? 5
  const sortBy = params.sortBy ?? 'createdAt'
  const sortOrder = params.sortOrder ?? 'desc'

  if (USE_DUMMY_BACKEND) {
    await mockDelay(240)
    const all = getMockBookings()
    const keyword = params.search?.trim().toLowerCase() ?? ''

    const filtered = all.filter((booking) => {
      if (params.status && params.status !== 'ALL' && booking.status !== params.status) {
        return false
      }
      if (keyword) {
        const haystack = [
          booking.id,
          booking.serviceTitle,
          booking.serviceCategory ?? '',
        ]
          .join(' ')
          .toLowerCase()
        if (!haystack.includes(keyword)) {
          return false
        }
      }
      return true
    })

    const sorted = [...filtered].sort((a, b) => {
      const aDate =
        sortBy === 'scheduledAt'
          ? Date.parse(a.scheduledAt || a.createdAt || '') || 0
          : Date.parse(a.createdAt || a.scheduledAt || '') || 0
      const bDate =
        sortBy === 'scheduledAt'
          ? Date.parse(b.scheduledAt || b.createdAt || '') || 0
          : Date.parse(b.createdAt || b.scheduledAt || '') || 0
      const cmp = aDate - bDate
      return sortOrder === 'asc' ? cmp : -cmp
    })

    const total = sorted.length
    const totalPages = Math.max(1, Math.ceil(total / limit))
    const safePage = Math.min(page, totalPages)
    const start = (safePage - 1) * limit
    const paginated = sorted.slice(start, start + limit)

    return paginatedBookingsResponseSchema.parse({
      bookings: paginated,
      meta: {
        total,
        page: safePage,
        limit,
        totalPages,
      },
    })
  }

  const queryParams: Record<string, unknown> = {
    page,
    limit,
    sortBy,
    sortOrder,
  }
  if (params.status && params.status !== 'ALL') {
    queryParams.status = params.status
  }
  if (params.search?.trim()) {
    queryParams.search = params.search.trim()
  }

  const response = await api.get<unknown>('/bookings', { params: queryParams })
  const raw = response.data
  const { items, totalCount } = extractArrayPayload(raw, [
    'bookings',
    'items',
    'data',
    'results',
  ])

  const record =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {}
  const metaRecord =
    record.meta && typeof record.meta === 'object'
      ? (record.meta as Record<string, unknown>)
      : record.pagination && typeof record.pagination === 'object'
        ? (record.pagination as Record<string, unknown>)
        : {}

  const total =
    typeof metaRecord.total === 'number'
      ? metaRecord.total
      : typeof totalCount === 'number'
        ? totalCount
        : items.length
  const totalPages =
    typeof metaRecord.totalPages === 'number'
      ? Math.max(1, metaRecord.totalPages)
      : Math.max(1, Math.ceil(total / limit))

  return paginatedBookingsResponseSchema.parse({
    bookings: items,
    meta: {
      total,
      page: typeof metaRecord.page === 'number' ? metaRecord.page : page,
      limit: typeof metaRecord.limit === 'number' ? metaRecord.limit : limit,
      totalPages,
    },
  })
}

/**
 * Fetches a single booking record from GET /bookings/:id (or dummy store).
 */
export async function fetchBookingById(
  bookingId: string
): Promise<Booking | null> {
  if (USE_DUMMY_BACKEND) {
    await mockDelay(180)
    return getMockBookingById(bookingId)
  }

  try {
    const response = await api.get<unknown>(
      `/bookings/${encodeURIComponent(bookingId)}`
    )
    const raw =
      response.data && typeof response.data === 'object'
        ? ((response.data as Record<string, unknown>).booking ??
            (response.data as Record<string, unknown>).data ??
            response.data)
        : response.data
    return bookingSchema.parse(raw)
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) {
      return null
    }
    throw error
  }
}
