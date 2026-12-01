import axios from 'axios'
import { format } from 'date-fns'

import { api } from '@/lib/api'
import { USE_DUMMY_BACKEND } from '@/lib/auth'
import {
  createMockService,
  deleteMockService,
  getAllMockServices,
  getMockBookingById,
  getMockBookings,
  getMockUsers,
  mockDelay,
  updateMockBookingStatus,
  updateMockService,
} from '@/lib/mock-db'
import {
  type AdminBookingsSearchParams,
  type AdminServicesSearchParams,
  type Booking,
  type BookingStatus,
  type CurrentUser,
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
  usersListSchema,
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

function unwrapListPayload(data: unknown, keys: string[]): unknown[] {
  if (Array.isArray(data)) {
    return data
  }
  if (data && typeof data === 'object') {
    const record = data as Record<string, unknown>
    for (const key of keys) {
      if (Array.isArray(record[key])) {
        return record[key] as unknown[]
      }
      if (record[key] && typeof record[key] === 'object') {
        const nested = record[key] as Record<string, unknown>
        for (const nestedKey of keys) {
          if (Array.isArray(nested[nestedKey])) {
            return nested[nestedKey] as unknown[]
          }
        }
      }
    }
  }
  return []
}

function unwrapSinglePayload(data: unknown, keys: string[]): unknown {
  if (data && typeof data === 'object') {
    const record = data as Record<string, unknown>
    for (const key of keys) {
      if (record[key] && typeof record[key] === 'object') {
        return record[key]
      }
    }
  }
  return data
}

export async function fetchAdminBookings(): Promise<Booking[]> {
  if (USE_DUMMY_BACKEND) {
    await mockDelay(240)
    return [...getMockBookings()].sort((a, b) => {
      const aTime = Date.parse(a.createdAt || a.scheduledAt || '') || 0
      const bTime = Date.parse(b.createdAt || b.scheduledAt || '') || 0
      return bTime - aTime
    })
  }

  const response = await api.get<unknown>('/admin/bookings', {
    params: { page: 1, limit: 100, sortBy: 'createdAt', order: 'desc' },
  })
  const items = unwrapListPayload(response.data, [
    'bookings',
    'items',
    'data',
    'results',
  ])
  const parsed = bookingsListSchema.parse(items)
  return [...parsed].sort((a, b) => {
    const aTime = Date.parse(a.createdAt || a.scheduledAt || '') || 0
    const bTime = Date.parse(b.createdAt || b.scheduledAt || '') || 0
    return bTime - aTime
  })
}

export async function fetchAdminServices(): Promise<Service[]> {
  if (USE_DUMMY_BACKEND) {
    await mockDelay(200)
    return getAllMockServices()
  }

  const response = await api.get<unknown>('/services', {
    params: { limit: 100, includeInactive: true },
  })
  const items = unwrapListPayload(response.data, [
    'services',
    'items',
    'data',
    'results',
  ])
  return servicesListSchema.parse(items)
}

export async function fetchAdminServicesPage(
  params: AdminServicesSearchParams
): Promise<PaginatedServicesResponse> {
  const page = params.page ?? 1
  const limit = params.limit ?? 8
  const sortBy = params.sortBy ?? 'createdAt'
  const sortOrder = params.sortOrder ?? 'desc'
  const status = params.status ?? 'all'

  if (USE_DUMMY_BACKEND) {
    await mockDelay(220)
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
      if (status === 'active' && !service.isAvailable) return false
      if (status === 'inactive' && service.isAvailable) return false
      if (
        params.category &&
        params.category !== 'all' &&
        service.category?.toLowerCase() !== params.category.toLowerCase()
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
        if (!haystack.includes(keyword)) return false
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
        const aTime = Date.parse(a.createdAt || a.updatedAt || '') || 0
        const bTime = Date.parse(b.createdAt || b.updatedAt || '') || 0
        cmp = aTime - bTime
      }
      return sortOrder === 'asc' ? cmp : -cmp
    })

    const total = sorted.length
    const totalPages = Math.max(1, Math.ceil(total / limit))
    const safePage = Math.min(page, totalPages)
    const start = (safePage - 1) * limit

    return paginatedServicesResponseSchema.parse({
      services: sorted.slice(start, start + limit),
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
    includeInactive: true,
  }
  if (params.search?.trim()) queryParams.search = params.search.trim()
  if (params.category && params.category !== 'all') {
    queryParams.category = params.category
  }
  if (status === 'active') {
    queryParams.isActive = true
    queryParams.availableOnly = true
  } else if (status === 'inactive') {
    queryParams.isActive = false
  }

  const response = await api.get<unknown>('/services', { params: queryParams })
  const raw = response.data
  const items = unwrapListPayload(raw, ['services', 'items', 'data', 'results'])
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
      : typeof record.total === 'number'
        ? record.total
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

export async function createAdminService(
  payload: ServiceFormOutput
): Promise<Service> {
  if (USE_DUMMY_BACKEND) {
    await mockDelay(280)
    return createMockService(payload)
  }

  const response = await api.post<unknown>('/services', {
    title: payload.title,
    name: payload.title,
    category: payload.category,
    price: payload.price,
    description: payload.description,
    isActive: payload.isAvailable,
    isAvailable: payload.isAvailable,
  })
  return serviceSchema.parse(
    unwrapSinglePayload(response.data, ['service', 'data'])
  )
}

export async function updateAdminService(
  serviceId: string,
  payload: ServiceFormOutput
): Promise<Service> {
  if (USE_DUMMY_BACKEND) {
    await mockDelay(280)
    return updateMockService(serviceId, payload)
  }

  const response = await api.patch<unknown>(
    `/services/${encodeURIComponent(serviceId)}`,
    {
      title: payload.title,
      name: payload.title,
      category: payload.category,
      price: payload.price,
      description: payload.description,
      isActive: payload.isAvailable,
      isAvailable: payload.isAvailable,
    }
  )
  return serviceSchema.parse(
    unwrapSinglePayload(response.data, ['service', 'data'])
  )
}

export async function toggleAdminServiceAvailability(
  serviceId: string,
  isAvailable: boolean
): Promise<Service> {
  if (USE_DUMMY_BACKEND) {
    await mockDelay(200)
    return updateMockService(serviceId, { isAvailable })
  }

  const response = await api.patch<unknown>(
    `/services/${encodeURIComponent(serviceId)}`,
    {
      isActive: isAvailable,
      isAvailable,
    }
  )
  return serviceSchema.parse(
    unwrapSinglePayload(response.data, ['service', 'data'])
  )
}

export async function deleteAdminService(serviceId: string): Promise<void> {
  if (USE_DUMMY_BACKEND) {
    await mockDelay(260)
    deleteMockService(serviceId)
    return
  }

  await api.delete(`/services/${encodeURIComponent(serviceId)}`)
}

export async function fetchAdminUsers(): Promise<CurrentUser[]> {
  if (USE_DUMMY_BACKEND) {
    await mockDelay(200)
    return getMockUsers()
  }

  const response = await api.get<unknown>('/admin/users')
  const items = unwrapListPayload(response.data, [
    'users',
    'items',
    'data',
    'results',
  ])
  return usersListSchema.parse(items)
}

export async function updateAdminBookingStatus(
  bookingId: string,
  nextStatus: BookingStatus,
  reason?: string
): Promise<Booking> {
  if (USE_DUMMY_BACKEND) {
    await mockDelay(260)
    return updateMockBookingStatus(bookingId, nextStatus, reason)
  }

  const trimmedReason = reason?.trim()
  const response = await api.patch<unknown>(
    `/admin/bookings/${encodeURIComponent(bookingId)}/status`,
    {
      status: nextStatus,
      ...(trimmedReason ? { reason: trimmedReason, note: trimmedReason } : {}),
    }
  )
  return bookingSchema.parse(
    unwrapSinglePayload(response.data, ['booking', 'data'])
  )
}

export async function fetchAdminBookingsPage(
  params: AdminBookingsSearchParams
): Promise<PaginatedBookingsResponse> {
  const page = params.page ?? 1
  const limit = params.limit ?? 8
  const sortBy = params.sortBy ?? 'createdAt'
  const sortOrder = params.sortOrder ?? 'desc'

  if (USE_DUMMY_BACKEND) {
    await mockDelay(240)
    const all = getMockBookings()
    const keyword = params.search?.trim().toLowerCase() ?? ''

    const filtered = all.filter((booking) => {
      if (
        params.status &&
        params.status !== 'ALL' &&
        booking.status !== params.status
      ) {
        return false
      }

      if (params.date) {
        const parsed = new Date(booking.scheduledAt)
        if (Number.isNaN(parsed.getTime())) return false
        if (format(parsed, 'yyyy-MM-dd') !== params.date) {
          return false
        }
      }

      if (keyword) {
        const haystack = [
          booking.id,
          booking.customerName,
          booking.customerEmail,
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

    return paginatedBookingsResponseSchema.parse({
      bookings: sorted.slice(start, start + limit),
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
  if (params.date) {
    queryParams.date = params.date
  }
  if (params.search?.trim()) {
    queryParams.search = params.search.trim()
  }

  const response = await api.get<unknown>('/admin/bookings', {
    params: queryParams,
  })
  const raw = response.data
  const items = unwrapListPayload(raw, [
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
      : typeof record.total === 'number'
        ? record.total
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

export async function fetchAdminBookingById(
  bookingId: string
): Promise<Booking | null> {
  if (USE_DUMMY_BACKEND) {
    await mockDelay(180)
    return getMockBookingById(bookingId)
  }

  try {
    const response = await api.get<unknown>(
      `/admin/bookings/${encodeURIComponent(bookingId)}`
    )
    return bookingSchema.parse(
      unwrapSinglePayload(response.data, ['booking', 'data'])
    )
  } catch (error) {
    if (axios.isAxiosError(error) && error.response?.status === 404) {
      return null
    }
    throw error
  }
}
