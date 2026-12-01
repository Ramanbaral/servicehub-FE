import {
  type Booking,
  type CancelBookingFormValues,
  type CreateBookingPayload,
  type CurrentUser,
  type Service,
  type ServiceFormOutput,
} from '@/lib/schemas'

const SESSION_STORAGE_KEY = 'servicehub_dummy_session'
const BOOKINGS_STORAGE_KEY = 'servicehub_dummy_bookings'
const SERVICES_STORAGE_KEY = 'servicehub_dummy_services'

export const DEFAULT_CUSTOMER: CurrentUser = {
  id: 'cust-101',
  fullName: 'Alex Morgan',
  email: 'alex.morgan@servicehub.dev',
  role: 'CUSTOMER',
}

export const DEFAULT_ADMIN: CurrentUser = {
  id: 'admin-1',
  fullName: 'Admin User',
  email: 'admin@servicehub.dev',
  role: 'ADMIN',
}

const INITIAL_USERS: CurrentUser[] = [
  DEFAULT_CUSTOMER,
  {
    id: 'cust-102',
    fullName: 'Priya Sharma',
    email: 'priya.sharma@example.com',
    role: 'CUSTOMER',
  },
  {
    id: 'cust-103',
    fullName: 'Liam Carter',
    email: 'liam.carter@example.com',
    role: 'CUSTOMER',
  },
  {
    id: 'cust-104',
    fullName: 'Sofia Chen',
    email: 'sofia.chen@example.com',
    role: 'CUSTOMER',
  },
  {
    id: 'cust-105',
    fullName: 'Noah Patel',
    email: 'noah.patel@example.com',
    role: 'CUSTOMER',
  },
  {
    id: 'cust-106',
    fullName: 'Maya Brooks',
    email: 'maya.brooks@example.com',
    role: 'CUSTOMER',
  },
  DEFAULT_ADMIN,
]

const INITIAL_SERVICES: Service[] = [
  {
    id: 'srv-1',
    title: 'Home Deep Cleaning',
    description:
      'Comprehensive room-by-room sanitization, kitchen degreasing, bathroom descaling, and deep floor care using eco-friendly solutions.\n\nOur trained specialists bring all equipment and follow a detailed 40-point checklist covering living areas, bedrooms, high-touch surfaces, and baseboards.',
    category: 'Cleaning',
    price: 149,
    durationMinutes: 180,
    isAvailable: true,
    createdAt: '2026-11-28T10:00:00.000Z',
    updatedAt: '2026-11-30T14:20:00.000Z',
  },
  {
    id: 'srv-2',
    title: 'AC Maintenance & Tune-Up',
    description:
      'Complete indoor and outdoor coil wash, filter cleaning, refrigerant pressure check, and airflow optimization for split and central units.\n\nIncludes thermostat calibration, drain-line flushing to prevent leaks, and a post-service efficiency report.',
    category: 'HVAC',
    price: 89,
    durationMinutes: 90,
    isAvailable: true,
    createdAt: '2026-11-26T09:00:00.000Z',
    updatedAt: '2026-11-29T11:10:00.000Z',
  },
  {
    id: 'srv-3',
    title: 'Plumbing Leak Inspection',
    description:
      'Digital pressure testing, under-sink pipe joint inspection, valve check, and minor gasket or seal repair across kitchens and baths.\n\nTechnicians pinpoint hidden moisture or slow drips early and provide transparent recommendations before any major work.',
    category: 'Plumbing',
    price: 75,
    durationMinutes: 60,
    isAvailable: true,
    createdAt: '2026-11-24T12:00:00.000Z',
    updatedAt: '2026-11-28T16:00:00.000Z',
  },
  {
    id: 'srv-4',
    title: 'Electrical Safety Audit',
    description:
      'Main breaker panel thermal scan, outlet grounding verification, GFCI testing, and home load review performed by a licensed electrician.\n\nYou receive a prioritized safety summary highlighting any overloaded circuits, loose terminals, or code improvements.',
    category: 'Electrical',
    price: 110,
    durationMinutes: 90,
    isAvailable: true,
    createdAt: '2026-11-22T15:00:00.000Z',
    updatedAt: '2026-11-27T09:45:00.000Z',
  },
  {
    id: 'srv-5',
    title: 'Garden & Lawn Care',
    description:
      'Precision lawn mowing, edge trimming, seasonal shrub pruning, and organic flowerbed mulching tailored to your yard layout.\n\nGreen waste is neatly bagged or composted, leaving walkways and patios spotless upon completion.',
    category: 'Outdoor',
    price: 95,
    durationMinutes: 120,
    isAvailable: true,
    createdAt: '2026-11-20T08:30:00.000Z',
    updatedAt: '2026-11-26T17:15:00.000Z',
  },
  {
    id: 'srv-6',
    title: 'Washer & Dryer Diagnostics',
    description:
      'Full mechanical diagnostic, drum alignment check, lint vent clearing, and sensor calibration for front-load and top-load appliances.\n\nCovers error code troubleshooting, vibration reduction, and preventative belt and hose inspection.',
    category: 'Appliance Repair',
    price: 65,
    durationMinutes: 60,
    isAvailable: true,
    createdAt: '2026-11-18T11:15:00.000Z',
    updatedAt: '2026-11-25T13:30:00.000Z',
  },
  {
    id: 'srv-7',
    title: 'Move-In / Move-Out Cleaning',
    description:
      'Empty-home top-to-bottom cleaning including inside cabinets, closets, baseboards, interior windows, and kitchen appliances.\n\nIdeal for handover inspections, security deposit protection, or preparing a fresh space before moving in.',
    category: 'Cleaning',
    price: 215,
    durationMinutes: 240,
    isAvailable: true,
    createdAt: '2026-11-15T14:00:00.000Z',
    updatedAt: '2026-11-24T10:00:00.000Z',
  },
  {
    id: 'srv-8',
    title: 'Smart Thermostat Installation',
    description:
      'Clean wall mounting, C-wire compatibility check, HVAC wiring setup, and mobile app pairing for popular smart thermostats.\n\nNote: Temporarily paused while replacement adapter kits are restocked.',
    category: 'HVAC',
    price: 129,
    durationMinutes: 75,
    isAvailable: false,
    createdAt: '2026-11-12T10:45:00.000Z',
    updatedAt: '2026-11-29T08:20:00.000Z',
  },
  {
    id: 'srv-9',
    title: 'Drain Unclogging & Hydro-Flush',
    description:
      'High-pressure drain line clearing and camera inspection for kitchen, bath, and main utility lines.\n\nSafely removes buildup and grease blockages without harsh chemical drain cleaners.',
    category: 'Plumbing',
    price: 135,
    durationMinutes: 90,
    isAvailable: true,
    createdAt: '2026-11-10T16:20:00.000Z',
    updatedAt: '2026-11-21T15:05:00.000Z',
  },
  {
    id: 'srv-10',
    title: 'EV Charger Wallbox Setup',
    description:
      'Dedicated 240V circuit evaluation, Level 2 charger installation, and load-balancing verification.\n\nCurrently unavailable pending updated municipal permit scheduling.',
    category: 'Electrical',
    price: 299,
    durationMinutes: 180,
    isAvailable: false,
    createdAt: '2026-11-06T09:30:00.000Z',
    updatedAt: '2026-11-30T09:00:00.000Z',
  },
]

function daysOffsetIso(daysFromNow: number, hour = 10): string {
  const date = new Date()
  date.setDate(date.getDate() + daysFromNow)
  date.setHours(hour, 0, 0, 0)
  return date.toISOString()
}

const INITIAL_BOOKINGS: Booking[] = [
  {
    id: 'bk-1007',
    serviceId: 'srv-1',
    serviceTitle: 'Home Deep Cleaning',
    serviceCategory: 'Cleaning',
    serviceDescription: INITIAL_SERVICES[0].description,
    customerId: 'cust-102',
    customerName: 'Priya Sharma',
    customerEmail: 'priya.sharma@example.com',
    scheduledAt: daysOffsetIso(3, 10),
    timeSlot: '10:00 AM',
    price: 149,
    status: 'PENDING',
    notes: 'Please focus on the kitchen hood and master bathroom tile.',
    createdAt: daysOffsetIso(0, 14),
    updatedAt: daysOffsetIso(0, 14),
  },
  {
    id: 'bk-1006',
    serviceId: 'srv-2',
    serviceTitle: 'AC Maintenance & Tune-Up',
    serviceCategory: 'HVAC',
    serviceDescription: INITIAL_SERVICES[1].description,
    customerId: 'cust-103',
    customerName: 'Liam Carter',
    customerEmail: 'liam.carter@example.com',
    scheduledAt: daysOffsetIso(1, 14),
    timeSlot: '02:00 PM',
    price: 89,
    status: 'CONFIRMED',
    notes: 'Gate code #4421. Outdoor condenser is on the side patio.',
    createdAt: daysOffsetIso(-1, 11),
    updatedAt: daysOffsetIso(-1, 12),
  },
  {
    id: 'bk-1005',
    serviceId: 'srv-3',
    serviceTitle: 'Plumbing Leak Inspection',
    serviceCategory: 'Plumbing',
    serviceDescription: INITIAL_SERVICES[2].description,
    customerId: 'cust-104',
    customerName: 'Sofia Chen',
    customerEmail: 'sofia.chen@example.com',
    scheduledAt: daysOffsetIso(0, 11),
    timeSlot: '11:00 AM',
    price: 75,
    status: 'IN_PROGRESS',
    notes: 'Slow drip noticed beneath the guest bathroom sink.',
    createdAt: daysOffsetIso(-2, 9),
    updatedAt: daysOffsetIso(0, 11),
  },
  {
    id: 'bk-1004',
    serviceId: 'srv-4',
    serviceTitle: 'Electrical Safety Audit',
    serviceCategory: 'Electrical',
    serviceDescription: INITIAL_SERVICES[3].description,
    customerId: 'cust-101',
    customerName: DEFAULT_CUSTOMER.fullName,
    customerEmail: DEFAULT_CUSTOMER.email,
    scheduledAt: daysOffsetIso(5, 9),
    timeSlot: '09:00 AM',
    price: 110,
    status: 'CONFIRMED',
    notes: null,
    createdAt: daysOffsetIso(-3, 16),
    updatedAt: daysOffsetIso(-2, 10),
  },
  {
    id: 'bk-1003',
    serviceId: 'srv-1',
    serviceTitle: 'Home Deep Cleaning',
    serviceCategory: 'Cleaning',
    serviceDescription: INITIAL_SERVICES[0].description,
    customerId: 'cust-105',
    customerName: 'Noah Patel',
    customerEmail: 'noah.patel@example.com',
    scheduledAt: daysOffsetIso(-7, 10),
    timeSlot: '10:00 AM',
    price: 149,
    status: 'COMPLETED',
    notes: null,
    createdAt: daysOffsetIso(-10, 12),
    updatedAt: daysOffsetIso(-7, 13),
  },
  {
    id: 'bk-1002',
    serviceId: 'srv-5',
    serviceTitle: 'Garden & Lawn Care',
    serviceCategory: 'Outdoor',
    serviceDescription: INITIAL_SERVICES[4].description,
    customerId: 'cust-106',
    customerName: 'Maya Brooks',
    customerEmail: 'maya.brooks@example.com',
    scheduledAt: daysOffsetIso(-14, 15),
    timeSlot: '03:00 PM',
    price: 95,
    status: 'COMPLETED',
    notes: 'Trim back hedges near the driveway entrance.',
    createdAt: daysOffsetIso(-16, 10),
    updatedAt: daysOffsetIso(-14, 17),
  },
  {
    id: 'bk-1001',
    serviceId: 'srv-2',
    serviceTitle: 'AC Maintenance & Tune-Up',
    serviceCategory: 'HVAC',
    serviceDescription: INITIAL_SERVICES[1].description,
    customerId: 'cust-101',
    customerName: DEFAULT_CUSTOMER.fullName,
    customerEmail: DEFAULT_CUSTOMER.email,
    scheduledAt: daysOffsetIso(-20, 13),
    timeSlot: '01:00 PM',
    price: 89,
    status: 'CANCELLED',
    notes: 'Rescheduled to next month.',
    createdAt: daysOffsetIso(-22, 15),
    updatedAt: daysOffsetIso(-21, 9),
  },
]

let memoryUser: CurrentUser | null | undefined
let memoryBookings: Booking[] | null = null
let memoryServices: Service[] | null = null

function canUseStorage(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
}

export async function mockDelay(ms = 250): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, ms))
}

export function getMockUser(): CurrentUser | null {
  if (memoryUser !== undefined) {
    return memoryUser
  }

  if (canUseStorage()) {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY)
    if (raw === 'signed_out') {
      memoryUser = null
      return null
    }
    if (raw) {
      try {
        memoryUser = JSON.parse(raw) as CurrentUser
        return memoryUser
      } catch {
        // Ignore malformed localStorage state and fall back to default customer
      }
    }
  }

  memoryUser = DEFAULT_CUSTOMER
  return memoryUser
}

export function setMockUser(user: CurrentUser | null): void {
  memoryUser = user
  if (!canUseStorage()) return
  if (user === null) {
    window.localStorage.setItem(SESSION_STORAGE_KEY, 'signed_out')
  } else {
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user))
  }
}

function hydrateMockBooking(booking: Booking): Booking {
  const matchedService = booking.serviceId
    ? getMockServiceById(booking.serviceId)
    : null
  return {
    ...booking,
    serviceCategory:
      booking.serviceCategory ?? matchedService?.category ?? null,
    serviceDescription:
      booking.serviceDescription ?? matchedService?.description ?? null,
    customerId: booking.customerId ?? DEFAULT_CUSTOMER.id,
    customerName: booking.customerName || DEFAULT_CUSTOMER.fullName,
    customerEmail: booking.customerEmail || DEFAULT_CUSTOMER.email,
    updatedAt: booking.updatedAt || booking.createdAt || booking.scheduledAt,
  }
}

export function getMockBookings(): Booking[] {
  if (memoryBookings) {
    return memoryBookings.map(hydrateMockBooking)
  }

  if (canUseStorage()) {
    const raw = window.localStorage.getItem(BOOKINGS_STORAGE_KEY)
    if (raw) {
      try {
        memoryBookings = (JSON.parse(raw) as Booking[]).map(hydrateMockBooking)
        return memoryBookings
      } catch {
        // Fall back to seed data
      }
    }
  }

  memoryBookings = INITIAL_BOOKINGS.map((b) => hydrateMockBooking({ ...b }))
  return memoryBookings
}

export function getMockBookingById(bookingId: string): Booking | null {
  return getMockBookings().find((b) => b.id === bookingId) ?? null
}

function saveMockBookings(bookings: Booking[]): void {
  memoryBookings = bookings
  if (canUseStorage()) {
    window.localStorage.setItem(BOOKINGS_STORAGE_KEY, JSON.stringify(bookings))
  }
}

function saveMockServices(services: Service[]): void {
  memoryServices = services
  if (canUseStorage()) {
    window.localStorage.setItem(SERVICES_STORAGE_KEY, JSON.stringify(services))
  }
}

export function getAllMockServices(): Service[] {
  if (memoryServices) {
    return memoryServices.map((s) => ({ ...s }))
  }

  if (canUseStorage()) {
    const raw = window.localStorage.getItem(SERVICES_STORAGE_KEY)
    if (raw) {
      try {
        memoryServices = JSON.parse(raw) as Service[]
        return memoryServices.map((s) => ({ ...s }))
      } catch {
        // Fall back to seed data
      }
    }
  }

  memoryServices = INITIAL_SERVICES.map((s) => ({ ...s }))
  return memoryServices.map((s) => ({ ...s }))
}

export function getMockServices(): Service[] {
  return getAllMockServices().filter((s) => s.isAvailable)
}

export function getMockServiceById(serviceId: string): Service | null {
  return getAllMockServices().find((s) => s.id === serviceId) ?? null
}

export function createMockService(payload: ServiceFormOutput): Service {
  const existing = getAllMockServices()
  const maxIdNum = existing.reduce((max, s) => {
    const match = /^srv-(\d+)$/.exec(s.id)
    return match ? Math.max(max, Number(match[1])) : max
  }, 10)
  const now = new Date().toISOString()
  const created: Service = {
    id: `srv-${maxIdNum + 1}`,
    title: payload.title,
    category: payload.category,
    price: payload.price,
    description: payload.description,
    durationMinutes: undefined,
    isAvailable: payload.isAvailable,
    createdAt: now,
    updatedAt: now,
  }
  saveMockServices([created, ...existing])
  return created
}

export function updateMockService(
  serviceId: string,
  payload: Partial<ServiceFormOutput>
): Service {
  const existing = getAllMockServices()
  const target = existing.find((s) => s.id === serviceId)
  if (!target) {
    throw new Error(`Service #${serviceId} was not found.`)
  }
  const updated: Service = {
    ...target,
    ...(payload.title !== undefined ? { title: payload.title } : {}),
    ...(payload.category !== undefined ? { category: payload.category } : {}),
    ...(payload.price !== undefined ? { price: payload.price } : {}),
    ...(payload.description !== undefined
      ? { description: payload.description }
      : {}),
    ...(payload.isAvailable !== undefined
      ? { isAvailable: payload.isAvailable }
      : {}),
    updatedAt: new Date().toISOString(),
  }
  saveMockServices(
    existing.map((s) => (s.id === serviceId ? updated : s))
  )
  return updated
}

export function deleteMockService(serviceId: string): void {
  const existing = getAllMockServices()
  const target = existing.find((s) => s.id === serviceId)
  if (!target) {
    throw new Error(`Service #${serviceId} was not found.`)
  }

  const activeReferencingBookings = getMockBookings().filter(
    (b) => b.serviceId === serviceId && b.status !== 'CANCELLED'
  )
  if (activeReferencingBookings.length > 0) {
    throw new Error(
      `Cannot delete "${target.title}" because ${activeReferencingBookings.length} customer booking(s) reference it. Deactivate the service instead.`
    )
  }

  saveMockServices(existing.filter((s) => s.id !== serviceId))
}

export function cancelMockBooking(
  bookingId: string,
  payload: CancelBookingFormValues
): void {
  const current = getMockBookings()
  const now = new Date().toISOString()
  const updated = current.map((booking) =>
    booking.id === bookingId
      ? {
          ...booking,
          status: 'CANCELLED' as const,
          notes: payload.reason || booking.notes,
          updatedAt: now,
        }
      : booking
  )
  saveMockBookings(updated)
}

export function createMockBooking(
  service: Service,
  payload: CreateBookingPayload
): Booking {
  if (!service.isAvailable) {
    throw new Error('This service is currently unavailable for booking.')
  }

  const activeUser = getMockUser() ?? DEFAULT_CUSTOMER
  const existing = getMockBookings()
  const nextNumber = 1001 + existing.length
  const now = new Date().toISOString()
  const newBooking: Booking = {
    id: `bk-${nextNumber}`,
    serviceId: service.id,
    serviceTitle: service.title,
    serviceCategory: service.category,
    serviceDescription: service.description,
    customerId: activeUser.id,
    customerName: activeUser.fullName,
    customerEmail: activeUser.email,
    scheduledAt: payload.scheduledAt,
    timeSlot: payload.timeSlot,
    price: service.price,
    status: 'PENDING',
    notes: payload.notes || null,
    createdAt: now,
    updatedAt: now,
  }

  saveMockBookings([newBooking, ...existing])
  return newBooking
}

export function getMockUsers(): CurrentUser[] {
  return INITIAL_USERS.map((u) => ({ ...u }))
}

const ALLOWED_TRANSITIONS: Record<
  Booking['status'],
  ReadonlyArray<Booking['status']>
> = {
  PENDING: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
}

export function updateMockBookingStatus(
  bookingId: string,
  nextStatus: Booking['status'],
  reason?: string
): Booking {
  const current = getMockBookings()
  const target = current.find((b) => b.id === bookingId)
  if (!target) {
    throw new Error(`Booking #${bookingId} was not found.`)
  }
  const allowed = ALLOWED_TRANSITIONS[target.status]
  if (!allowed.includes(nextStatus)) {
    throw new Error(
      `Cannot transition booking #${bookingId} from ${target.status} to ${nextStatus}.`
    )
  }

  const trimmedReason = reason?.trim()
  const updatedBooking: Booking = {
    ...target,
    status: nextStatus,
    notes: trimmedReason || target.notes,
    updatedAt: new Date().toISOString(),
  }

  saveMockBookings(
    current.map((b) => (b.id === bookingId ? updatedBooking : b))
  )
  return updatedBooking
}

