import { z } from 'zod'

export const userRoleSchema = z.enum(['CUSTOMER', 'ADMIN'])
export type UserRole = z.infer<typeof userRoleSchema>

export const rawUserSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  full_name: z.string().optional(),
  fullName: z.string().optional(),
  name: z.string().optional(),
  email: z.string(),
  role: userRoleSchema,
  created_at: z.string().optional(),
  createdAt: z.string().optional(),
})

export const currentUserSchema = rawUserSchema.transform((u) => ({
  id: u.id,
  fullName: (u.full_name || u.fullName || u.name || u.email).trim(),
  email: u.email,
  role: u.role,
  createdAt: u.created_at || u.createdAt || '',
}))

export type CurrentUser = z.infer<typeof currentUserSchema>

export const bookingStatusSchema = z.enum([
  'PENDING',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
])
export type BookingStatus = z.infer<typeof bookingStatusSchema>

export const rawBookingSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  scheduled_at: z.string().optional(),
  scheduledAt: z.string().optional(),
  status: bookingStatusSchema,
  total_price: z.union([z.string(), z.number()]).optional(),
  totalPrice: z.coerce.number().optional(),
  price: z.coerce.number().optional(),
  notes: z.string().nullable().optional(),
  created_at: z.string().optional(),
  createdAt: z.string().optional(),
  updated_at: z.string().optional(),
  updatedAt: z.string().optional(),
  service: z
    .object({
      id: z.union([z.string(), z.number()]).transform(String).optional(),
      name: z.string().optional(),
      title: z.string().optional(),
      category: z.string().nullable().optional(),
      price: z.union([z.string(), z.number()]).optional(),
    })
    .optional(),
  customer: z
    .object({
      id: z.union([z.string(), z.number()]).transform(String).optional(),
      email: z.string().optional(),
      full_name: z.string().optional(),
      fullName: z.string().optional(),
      name: z.string().optional(),
    })
    .optional(),
})

export const bookingSchema = rawBookingSchema.transform((b) => {
  const parsedPrice = Number(
    b.total_price ?? b.totalPrice ?? b.price ?? b.service?.price ?? 0
  )
  const scheduledAt = b.scheduled_at || b.scheduledAt || b.created_at || ''
  const createdAt = b.created_at || b.createdAt || scheduledAt
  const updatedAt = b.updated_at || b.updatedAt || createdAt

  return {
    id: b.id,
    serviceId: b.service?.id,
    serviceTitle: b.service?.name || b.service?.title || 'Booked Service',
    serviceCategory: b.service?.category ?? null,
    serviceDescription: null as string | null,
    customerId: b.customer?.id,
    customerName:
      b.customer?.full_name ||
      b.customer?.fullName ||
      b.customer?.name ||
      'Customer',
    customerEmail: b.customer?.email || '',
    scheduledAt,
    timeSlot: undefined as string | undefined,
    price: Number.isFinite(parsedPrice) ? parsedPrice : 0,
    status: b.status,
    notes: b.notes ?? null,
    createdAt,
    updatedAt,
  }
})

export type Booking = z.infer<typeof bookingSchema>

export const bookingsListSchema = z.array(bookingSchema)

export const bookingStatusFilterSchema = z.enum([
  'ALL',
  'PENDING',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
])

export type BookingStatusFilter = z.infer<typeof bookingStatusFilterSchema>

export const bookingsSearchSchema = z.object({
  status: bookingStatusFilterSchema.optional().catch(undefined),
  search: z.string().optional().catch(undefined),
  sortBy: z
    .enum(['createdAt', 'scheduledAt', 'totalPrice'])
    .optional()
    .catch(undefined),
  sortOrder: z.enum(['asc', 'desc']).optional().catch(undefined),
  page: z.coerce.number().int().min(1).optional().catch(undefined),
  limit: z.coerce.number().int().min(1).max(100).optional().catch(undefined),
})

export type BookingsSearchParams = z.infer<typeof bookingsSearchSchema>

export const bookingSortOptionSchema = z.enum([
  'newest',
  'upcoming',
  'oldest',
])

export type BookingSortOption = z.infer<typeof bookingSortOptionSchema>

export const bookingsFilterFormSchema = z.object({
  search: z
    .string()
    .trim()
    .max(100, 'Search query must be 100 characters or fewer.'),
  sort: bookingSortOptionSchema,
})

export type BookingsFilterFormValues = z.infer<typeof bookingsFilterFormSchema>

export const rawServiceSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  created_by: z.union([z.string(), z.number()]).transform(String).optional(),
  name: z.string().optional(),
  title: z.string().optional(),
  description: z.string().nullable().optional(),
  category: z.string().nullable().optional(),
  price: z.union([z.string(), z.number()]),
  duration_minutes: z.coerce.number().int().optional(),
  durationMinutes: z.coerce.number().int().optional(),
  is_available: z.boolean().optional(),
  isAvailable: z.boolean().optional(),
  is_active: z.boolean().optional(),
  isActive: z.boolean().optional(),
  created_at: z.string().optional(),
  createdAt: z.string().optional(),
  updated_at: z.string().optional(),
  updatedAt: z.string().optional(),
})

export const serviceSchema = rawServiceSchema.transform((s) => {
  const parsedPrice = Number(s.price)
  const isAvailable = s.is_available ?? s.isAvailable ?? true
  const isActive = s.is_active ?? s.isActive ?? true
  const createdAt = s.created_at ?? s.createdAt ?? ''
  const updatedAt = s.updated_at ?? s.updatedAt ?? createdAt

  return {
    id: s.id,
    createdBy: s.created_by ?? '',
    title: s.name || s.title || 'Service',
    description: s.description ?? '',
    category: s.category ?? null,
    price: Number.isFinite(parsedPrice) ? parsedPrice : 0,
    durationMinutes: s.duration_minutes ?? s.durationMinutes ?? 60,
    isAvailable,
    isActive,
    createdAt,
    updatedAt,
  }
})

export type Service = z.infer<typeof serviceSchema>

export const servicesListSchema = z.array(serviceSchema)

export const servicesSearchSchema = z.object({
  search: z.string().optional().catch(undefined),
  category: z.string().optional().catch(undefined),
  minPrice: z.coerce.number().finite().nonnegative().optional().catch(undefined),
  maxPrice: z.coerce.number().finite().nonnegative().optional().catch(undefined),
  availableOnly: z
    .preprocess(
      (v) => (v === 'true' ? true : v === 'false' ? false : v),
      z.boolean()
    )
    .optional()
    .catch(undefined),
  sortBy: z.enum(['createdAt', 'price', 'title']).optional().catch(undefined),
  sortOrder: z.enum(['asc', 'desc']).optional().catch(undefined),
  page: z.coerce.number().int().min(1).optional().catch(undefined),
  limit: z.coerce.number().int().min(1).max(100).optional().catch(undefined),
})

export type ServicesSearchParams = z.infer<typeof servicesSearchSchema>

export const serviceSortOptionSchema = z.enum([
  'newest',
  'price_asc',
  'price_desc',
  'name_asc',
])

export type ServiceSortOption = z.infer<typeof serviceSortOptionSchema>

export const servicesFilterFormSchema = z
  .object({
    search: z
      .string()
      .trim()
      .max(120, 'Search query must be 120 characters or fewer.'),
    category: z.string(),
    minPrice: z
      .string()
      .trim()
      .refine(
        (v) => v === '' || (!Number.isNaN(Number(v)) && Number(v) >= 0),
        'Min price must be 0 or greater.'
      ),
    maxPrice: z
      .string()
      .trim()
      .refine(
        (v) => v === '' || (!Number.isNaN(Number(v)) && Number(v) >= 0),
        'Max price must be 0 or greater.'
      ),
    availableOnly: z.boolean(),
    sort: serviceSortOptionSchema,
  })
  .refine(
    (data) => {
      if (data.minPrice === '' || data.maxPrice === '') return true
      return Number(data.minPrice) <= Number(data.maxPrice)
    },
    {
      message: 'Max price must be greater than or equal to Min price.',
      path: ['maxPrice'],
    }
  )

export type ServicesFilterFormValues = z.infer<typeof servicesFilterFormSchema>

export const paginatedMetaSchema = z.object({
  total: z.coerce.number().int().nonnegative(),
  page: z.coerce.number().int().min(1),
  limit: z.coerce.number().int().min(1),
  totalPages: z.coerce.number().int().min(1),
})

export const paginatedServicesResponseSchema = z.object({
  services: servicesListSchema,
  meta: paginatedMetaSchema,
  categories: z.array(z.string()).optional(),
})

export type PaginatedServicesResponse = z.infer<
  typeof paginatedServicesResponseSchema
>

export const paginatedBookingsResponseSchema = z.object({
  bookings: bookingsListSchema,
  meta: paginatedMetaSchema,
})

export type PaginatedBookingsResponse = z.infer<
  typeof paginatedBookingsResponseSchema
>

export function combineBookingDateAndTime(date: Date, time24: string): Date {
  const [hoursStr, minutesStr] = time24.split(':')
  const hours = Number(hoursStr)
  const minutes = Number(minutesStr)
  const combined = new Date(date)
  combined.setHours(
    Number.isFinite(hours) ? hours : 0,
    Number.isFinite(minutes) ? minutes : 0,
    0,
    0
  )
  return combined
}

export const createBookingFormSchema = z
  .object({
    bookingDate: z
      .date({
        error: (issue) =>
          issue.input === undefined
            ? 'Please select a booking date.'
            : 'Please select a valid date.',
      })
      .refine((date) => {
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        const chosen = new Date(date)
        chosen.setHours(0, 0, 0, 0)
        return chosen >= today
      }, 'Booking date cannot be in the past.'),
    bookingTime: z
      .string()
      .min(1, 'Please select a preferred time slot.')
      .regex(/^\d{2}:\d{2}$/, 'Please select a valid time slot.'),
    notes: z
      .string()
      .trim()
      .max(1000, 'Booking notes must be 1000 characters or fewer.'),
  })
  .refine(
    (data) => {
      const scheduled = combineBookingDateAndTime(
        data.bookingDate,
        data.bookingTime
      )
      return scheduled.getTime() > Date.now()
    },
    {
      message: 'Please select a date and time strictly in the future.',
      path: ['bookingTime'],
    }
  )

export type CreateBookingFormValues = z.input<typeof createBookingFormSchema>
export type CreateBookingParsedValues = z.infer<typeof createBookingFormSchema>

export const createBookingPayloadSchema = z.object({
  serviceId: z.string().min(1),
  scheduledAt: z.string().min(1),
  notes: z.string().max(1000).optional(),
})

export type CreateBookingPayload = z.infer<typeof createBookingPayloadSchema>

export const adminServicesStatusFilterSchema = z.enum([
  'all',
  'active',
  'inactive',
])

export type AdminServicesStatusFilter = z.infer<
  typeof adminServicesStatusFilterSchema
>

export const adminServicesSearchSchema = z.object({
  search: z.string().optional().catch(undefined),
  category: z.string().optional().catch(undefined),
  status: adminServicesStatusFilterSchema.optional().catch(undefined),
  sortBy: z.enum(['createdAt', 'price', 'title']).optional().catch(undefined),
  sortOrder: z.enum(['asc', 'desc']).optional().catch(undefined),
  page: z.coerce.number().int().min(1).optional().catch(undefined),
  limit: z.coerce.number().int().min(1).max(100).optional().catch(undefined),
})

export type AdminServicesSearchParams = z.infer<
  typeof adminServicesSearchSchema
>

export const adminServicesFilterFormSchema = z.object({
  search: z
    .string()
    .trim()
    .max(120, 'Search query must be 120 characters or fewer.'),
  category: z.string(),
  status: adminServicesStatusFilterSchema,
  sort: serviceSortOptionSchema,
})

export type AdminServicesFilterFormValues = z.infer<
  typeof adminServicesFilterFormSchema
>

export const serviceFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Service title must be at least 2 characters.')
    .max(120, 'Service title must be 120 characters or fewer.'),
  category: z
    .string()
    .trim()
    .max(100, 'Category must be 100 characters or fewer.'),
  price: z.coerce
    .number({
      error: () => 'Please enter a valid price.',
    })
    .min(0, 'Price must be $0.00 or greater.')
    .max(100000, 'Price must be $100,000 or less.')
    .transform((n) => Math.round(n * 100) / 100),
  durationMinutes: z.coerce
    .number({
      error: () => 'Please enter a valid duration in minutes.',
    })
    .int('Duration must be a whole number of minutes.')
    .min(1, 'Duration must be at least 1 minute.')
    .max(1440, 'Duration must be 1440 minutes or fewer.'),
  description: z
    .string()
    .trim()
    .min(1, 'Please enter a service description.')
    .max(2000, 'Description must be 2000 characters or fewer.'),
  isAvailable: z.boolean(),
})

export type ServiceFormInput = z.input<typeof serviceFormSchema>
export type ServiceFormOutput = z.infer<typeof serviceFormSchema>

export const adminBookingsSortOptionSchema = z.enum([
  'newest',
  'scheduled_asc',
  'scheduled_desc',
  'oldest',
])

export type AdminBookingsSortOption = z.infer<
  typeof adminBookingsSortOptionSchema
>

export const adminBookingsSearchSchema = z.object({
  status: bookingStatusFilterSchema.optional().catch(undefined),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional()
    .catch(undefined),
  search: z.string().optional().catch(undefined),
  sortBy: z.enum(['createdAt', 'scheduledAt']).optional().catch(undefined),
  sortOrder: z.enum(['asc', 'desc']).optional().catch(undefined),
  page: z.coerce.number().int().min(1).optional().catch(undefined),
  limit: z.coerce.number().int().min(1).max(100).optional().catch(undefined),
})

export type AdminBookingsSearchParams = z.infer<
  typeof adminBookingsSearchSchema
>

export const adminBookingsFilterFormSchema = z.object({
  search: z
    .string()
    .trim()
    .max(100, 'Search query must be 100 characters or fewer.'),
  date: z.date().optional(),
  sort: adminBookingsSortOptionSchema,
})

export type AdminBookingsFilterFormValues = z.infer<
  typeof adminBookingsFilterFormSchema
>
