import { z } from 'zod'

export const userRoleSchema = z.enum(['CUSTOMER', 'ADMIN'])
export type UserRole = z.infer<typeof userRoleSchema>

export const rawUserSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  fullName: z.string().optional(),
  name: z.string().optional(),
  email: z.string(),
  role: userRoleSchema,
})

export const currentUserSchema = rawUserSchema.transform((u) => ({
  id: u.id,
  fullName: (u.fullName || u.name || u.email).trim(),
  email: u.email,
  role: u.role,
}))

export type CurrentUser = z.infer<typeof currentUserSchema>

export const usersListSchema = z.array(currentUserSchema)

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
  serviceId: z.union([z.string(), z.number()]).transform(String).optional(),
  serviceTitle: z.string().optional(),
  serviceName: z.string().optional(),
  serviceCategory: z.string().nullable().optional(),
  serviceDescription: z.string().nullable().optional(),
  customerId: z.union([z.string(), z.number()]).transform(String).optional(),
  customerName: z.string().optional(),
  customerEmail: z.string().optional(),
  customer: z
    .object({
      id: z.union([z.string(), z.number()]).transform(String).optional(),
      fullName: z.string().optional(),
      name: z.string().optional(),
      email: z.string().optional(),
    })
    .optional(),
  user: z
    .object({
      id: z.union([z.string(), z.number()]).transform(String).optional(),
      fullName: z.string().optional(),
      name: z.string().optional(),
      email: z.string().optional(),
    })
    .optional(),
  service: z
    .object({
      id: z.union([z.string(), z.number()]).transform(String).optional(),
      title: z.string().optional(),
      name: z.string().optional(),
      category: z.string().nullable().optional(),
      description: z.string().nullable().optional(),
      price: z.coerce.number().optional(),
    })
    .optional(),
  scheduledAt: z.string().optional(),
  bookingDate: z.string().optional(),
  date: z.string().optional(),
  timeSlot: z.string().optional(),
  price: z.coerce.number().optional(),
  totalPrice: z.coerce.number().optional(),
  amount: z.coerce.number().optional(),
  status: bookingStatusSchema,
  notes: z.string().nullable().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
})

export const bookingSchema = rawBookingSchema.transform((b) => ({
  id: b.id,
  serviceId: b.serviceId ?? b.service?.id,
  serviceTitle:
    b.serviceTitle ||
    b.serviceName ||
    b.service?.title ||
    b.service?.name ||
    'Booked Service',
  serviceCategory: b.serviceCategory ?? b.service?.category ?? null,
  serviceDescription: b.serviceDescription ?? b.service?.description ?? null,
  customerId: b.customerId ?? b.customer?.id ?? b.user?.id,
  customerName:
    b.customerName ||
    b.customer?.fullName ||
    b.customer?.name ||
    b.user?.fullName ||
    b.user?.name ||
    'Customer',
  customerEmail:
    b.customerEmail || b.customer?.email || b.user?.email || '',
  scheduledAt: b.scheduledAt || b.bookingDate || b.date || b.createdAt || '',
  timeSlot: b.timeSlot,
  price: b.totalPrice ?? b.price ?? b.amount ?? b.service?.price ?? 0,
  status: b.status,
  notes: b.notes ?? null,
  createdAt: b.createdAt || b.scheduledAt || b.bookingDate || b.date || '',
  updatedAt:
    b.updatedAt || b.createdAt || b.scheduledAt || b.bookingDate || b.date || '',
}))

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
  sortBy: z.enum(['createdAt', 'scheduledAt']).optional().catch(undefined),
  sortOrder: z.enum(['asc', 'desc']).optional().catch(undefined),
  page: z.coerce.number().int().min(1).optional().catch(undefined),
  limit: z.coerce.number().int().min(1).max(50).optional().catch(undefined),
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
  title: z.string().optional(),
  name: z.string().optional(),
  description: z.string().nullable().optional(),
  category: z.string().nullable().optional(),
  price: z.coerce.number(),
  durationMinutes: z.coerce.number().optional(),
  isActive: z.boolean().optional(),
  available: z.boolean().optional(),
  isAvailable: z.boolean().optional(),
  status: z.string().optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
})

export const serviceSchema = rawServiceSchema.transform((s) => {
  const normalizedStatus = s.status?.toUpperCase()
  const isAvailable =
    s.isActive !== false &&
    s.available !== false &&
    s.isAvailable !== false &&
    normalizedStatus !== 'INACTIVE' &&
    normalizedStatus !== 'UNAVAILABLE'

  return {
    id: s.id,
    title: s.title || s.name || 'Service',
    description: s.description ?? null,
    category: s.category ?? null,
    price: s.price,
    durationMinutes: s.durationMinutes,
    isAvailable,
    createdAt: s.createdAt ?? '',
    updatedAt: s.updatedAt || s.createdAt || '',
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
  limit: z.coerce.number().int().min(1).max(50).optional().catch(undefined),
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
    search: z.string().trim().max(100, 'Search query must be 100 characters or fewer.'),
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

export const paginatedServicesMetaSchema = z.object({
  total: z.coerce.number().int().nonnegative(),
  page: z.coerce.number().int().min(1),
  limit: z.coerce.number().int().min(1),
  totalPages: z.coerce.number().int().min(1),
})

export const paginatedServicesResponseSchema = z.object({
  services: servicesListSchema,
  meta: paginatedServicesMetaSchema,
  categories: z.array(z.string()).optional(),
})

export type PaginatedServicesResponse = z.infer<
  typeof paginatedServicesResponseSchema
>

export const paginatedBookingsResponseSchema = z.object({
  bookings: bookingsListSchema,
  meta: paginatedServicesMetaSchema,
})

export type PaginatedBookingsResponse = z.infer<
  typeof paginatedBookingsResponseSchema
>

export const cancelBookingSchema = z.object({
  reason: z
    .string()
    .trim()
    .max(300, 'Cancellation reason must be 300 characters or fewer.'),
})

export type CancelBookingFormValues = z.infer<typeof cancelBookingSchema>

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
      .max(500, 'Booking notes must be 500 characters or fewer.'),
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
  timeSlot: z.string().min(1),
  notes: z.string().max(500).optional(),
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
  limit: z.coerce.number().int().min(1).max(50).optional().catch(undefined),
})

export type AdminServicesSearchParams = z.infer<
  typeof adminServicesSearchSchema
>

export const adminServicesFilterFormSchema = z.object({
  search: z
    .string()
    .trim()
    .max(100, 'Search query must be 100 characters or fewer.'),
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
    .min(3, 'Service title must be at least 3 characters.')
    .max(100, 'Service title must be 100 characters or fewer.'),
  category: z
    .string()
    .trim()
    .min(2, 'Category must be at least 2 characters.')
    .max(60, 'Category must be 60 characters or fewer.'),
  price: z.coerce
    .number({
      error: () => 'Please enter a valid price.',
    })
    .positive('Price must be greater than $0.00.')
    .max(100000, 'Price must be $100,000 or less.')
    .transform((n) => Math.round(n * 100) / 100),
  description: z
    .string()
    .trim()
    .min(10, 'Description must be at least 10 characters.')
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
  limit: z.coerce.number().int().min(1).max(50).optional().catch(undefined),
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

export const adminBookingStatusNoteSchema = z.object({
  reason: z
    .string()
    .trim()
    .max(300, 'Admin note must be 300 characters or fewer.'),
})

export type AdminBookingStatusNoteValues = z.infer<
  typeof adminBookingStatusNoteSchema
>

