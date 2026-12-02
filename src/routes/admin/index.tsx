import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import {
  AlertCircle,
  ArrowRight,
  CalendarCheck2,
  CalendarDays,
  CalendarX2,
  CheckCircle2,
  ChevronDown,
  Clock,
  Layers,
  Loader2,
  PlayCircle,
  RefreshCw,
  Settings2,
  Users,
  Wrench,
  XCircle,
} from 'lucide-react'
import toast from 'react-hot-toast'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Progress } from '@/components/ui/progress'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  ALLOWED_STATUS_TRANSITIONS,
  fetchAdminBookings,
  fetchAdminServices,
  updateAdminBookingStatus,
} from '@/lib/admin'
import { getApiErrorMessage, isUnauthorizedError } from '@/lib/api'
import { formatCurrency } from '@/lib/format'
import {
  type Booking,
  type BookingStatus,
  type Service,
} from '@/lib/schemas'

export const Route = createFileRoute('/admin/')({
  component: AdminDashboardPage,
})

const STATUS_ORDER: BookingStatus[] = [
  'PENDING',
  'CONFIRMED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
]

function getStatusBadgeProps(status: BookingStatus): {
  label: string
  variant: 'default' | 'secondary' | 'destructive' | 'outline'
  className: string
} {
  switch (status) {
    case 'PENDING':
      return {
        label: 'Pending',
        variant: 'outline',
        className:
          'border-amber-300/70 bg-amber-500/10 text-amber-700 dark:border-amber-700/50 dark:text-amber-300',
      }
    case 'CONFIRMED':
      return {
        label: 'Confirmed',
        variant: 'outline',
        className:
          'border-emerald-200/70 bg-emerald-500/10 text-emerald-700 dark:border-emerald-800/50 dark:text-emerald-300',
      }
    case 'IN_PROGRESS':
      return {
        label: 'In Progress',
        variant: 'outline',
        className:
          'border-sky-300/70 bg-sky-500/10 text-sky-700 dark:border-sky-700/50 dark:text-sky-300',
      }
    case 'COMPLETED':
      return {
        label: 'Completed',
        variant: 'default',
        className: 'bg-emerald-600 text-white hover:bg-emerald-600',
      }
    case 'CANCELLED':
      return {
        label: 'Cancelled',
        variant: 'destructive',
        className: '',
      }
  }
}

function getTransitionMeta(targetStatus: BookingStatus): {
  label: string
  destructive: boolean
} {
  switch (targetStatus) {
    case 'CONFIRMED':
      return { label: 'Confirm Booking', destructive: false }
    case 'IN_PROGRESS':
      return { label: 'Mark In Progress', destructive: false }
    case 'COMPLETED':
      return { label: 'Mark Completed', destructive: false }
    case 'CANCELLED':
      return { label: 'Cancel Booking', destructive: true }
    case 'PENDING':
      return { label: 'Set Pending', destructive: false }
  }
}

function formatBookingDateTime(isoDate: string, timeSlot?: string): string {
  if (!isoDate) return timeSlot || 'Schedule TBD'
  const parsed = new Date(isoDate)
  if (Number.isNaN(parsed.getTime())) {
    return timeSlot ? `${isoDate} · ${timeSlot}` : isoDate
  }
  const formattedDate = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed)

  if (timeSlot) {
    return `${formattedDate} · ${timeSlot}`
  }

  const formattedTime = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  }).format(parsed)
  return `${formattedDate} · ${formattedTime}`
}

interface PendingConfirmation {
  booking: Booking
  nextStatus: 'COMPLETED' | 'CANCELLED'
}

function AdminDashboardPage() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [totalBookingsCount, setTotalBookingsCount] = useState(0)
  const [services, setServices] = useState<Service[]>([])
  const [totalServicesCount, setTotalServicesCount] = useState(0)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [updatingBookingId, setUpdatingBookingId] = useState<string | null>(
    null
  )
  const [pendingConfirmation, setPendingConfirmation] =
    useState<PendingConfirmation | null>(null)
  const [statusUpdateError, setStatusUpdateError] = useState<string | null>(
    null
  )

  const loadAdminOverview = useCallback(async () => {
    setIsLoading(true)
    setErrorMessage(null)
    try {
      const [bookingsResult, servicesResult] = await Promise.all([
        fetchAdminBookings(),
        fetchAdminServices(),
      ])
      setBookings(bookingsResult.bookings)
      setTotalBookingsCount(bookingsResult.totalCount)
      setServices(servicesResult.services)
      setTotalServicesCount(servicesResult.totalCount)
    } catch (error) {
      if (isUnauthorizedError(error)) {
        return
      }
      setErrorMessage(
        getApiErrorMessage(
          error,
          'Failed to load admin overview data. Please try again.'
        )
      )
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadAdminOverview()
  }, [loadAdminOverview])

  const kpis = useMemo(() => {
    const counts: Record<BookingStatus, number> = {
      PENDING: 0,
      CONFIRMED: 0,
      IN_PROGRESS: 0,
      COMPLETED: 0,
      CANCELLED: 0,
    }
    let activeRevenue = 0
    const uniqueCustomers = new Set<string>()

    for (const booking of bookings) {
      counts[booking.status] += 1
      if (booking.status !== 'CANCELLED') {
        activeRevenue += booking.price
      }
      const customerKey = booking.customerId || booking.customerEmail
      if (customerKey) {
        uniqueCustomers.add(customerKey)
      }
    }

    const activeServicesCount = services.filter(
      (s) => s.isActive && s.isAvailable
    ).length

    return {
      totalBookings: Math.max(totalBookingsCount, bookings.length),
      sampledBookings: bookings.length,
      counts,
      activeRevenue,
      activeServicesCount,
      totalServicesCount: Math.max(totalServicesCount, services.length),
      customerCount: uniqueCustomers.size,
    }
  }, [bookings, totalBookingsCount, services, totalServicesCount])

  const recentBookings = useMemo(() => bookings.slice(0, 6), [bookings])
  const catalogSnapshot = useMemo(() => services.slice(0, 5), [services])

  async function applyStatusChange(booking: Booking, nextStatus: BookingStatus) {
    setUpdatingBookingId(booking.id)
    setStatusUpdateError(null)
    try {
      await updateAdminBookingStatus(booking.id, nextStatus)
      const badge = getStatusBadgeProps(nextStatus)
      toast.success(
        `Booking #${booking.id} (${booking.serviceTitle}) marked as ${badge.label}.`
      )
      setPendingConfirmation(null)
      await loadAdminOverview()
    } catch (error) {
      if (isUnauthorizedError(error)) {
        setPendingConfirmation(null)
        return
      }
      const msg = getApiErrorMessage(
        error,
        'Could not update booking status. Please try again.'
      )
      setStatusUpdateError(msg)
      toast.error(msg)
    } finally {
      setUpdatingBookingId(null)
    }
  }

  function handleSelectTransition(booking: Booking, nextStatus: BookingStatus) {
    if (nextStatus === 'CANCELLED' || nextStatus === 'COMPLETED') {
      setStatusUpdateError(null)
      setPendingConfirmation({ booking, nextStatus })
      return
    }
    void applyStatusChange(booking, nextStatus)
  }

  return (
    <div className="space-y-6">
      {/* Admin Header Banner */}
      <Card className="border-emerald-200/70 bg-gradient-to-r from-emerald-500/10 via-emerald-500/5 to-card shadow-sm dark:border-emerald-800/50">
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Admin Overview
            </h1>
            <p className="text-sm text-muted-foreground">
              Monitor incoming booking requests, manage service progress, and
              oversee your catalog and customers.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outline"
              className="border-emerald-200/70 hover:bg-emerald-500/10 hover:text-emerald-700 dark:border-emerald-800/50 dark:hover:text-emerald-300"
              nativeButton={false}
              render={<Link to="/admin/services" />}
            >
              <Wrench className="size-4" aria-hidden="true" />
              Manage Services
            </Button>
            <Button
              className="bg-emerald-600 text-white hover:bg-emerald-700"
              nativeButton={false}
              render={<Link to="/admin/bookings" />}
            >
              <CalendarDays className="size-4" aria-hidden="true" />
              Manage Bookings
            </Button>
          </div>
        </CardContent>
      </Card>

      {errorMessage && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Unable to load admin overview</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{errorMessage}</span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void loadAdminOverview()}
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Top KPI Summary Row */}
      <section
        aria-label="Admin KPI metrics"
        className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        {isLoading ? (
          Array.from({ length: 4 }).map((_, index) => (
            <Card
              key={index}
              className="border-emerald-200/70 dark:border-emerald-800/50"
            >
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <Skeleton className="h-4 w-28" />
                <Skeleton className="size-9 rounded-lg" />
              </CardHeader>
              <CardContent className="space-y-2">
                <Skeleton className="h-8 w-20" />
                <Skeleton className="h-3.5 w-36" />
              </CardContent>
            </Card>
          ))
        ) : (
          <>
            <Card className="border-emerald-200/70 dark:border-emerald-800/50">
              <CardHeader className="flex flex-row items-center justify-between pb-1">
                <CardDescription className="font-medium text-foreground">
                  Total Bookings
                </CardDescription>
                <span className="flex size-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                  <Layers className="size-4" aria-hidden="true" />
                </span>
              </CardHeader>
              <CardContent className="space-y-1">
                <p className="text-3xl font-bold tracking-tight tabular-nums">
                  {kpis.totalBookings}
                </p>
                <p className="text-xs text-muted-foreground">
                  {kpis.counts.PENDING} pending awaiting confirmation
                </p>
              </CardContent>
            </Card>

            <Card className="border-emerald-200/70 dark:border-emerald-800/50">
              <CardHeader className="flex flex-row items-center justify-between pb-1">
                <CardDescription className="font-medium text-foreground">
                  Active Services
                </CardDescription>
                <span className="flex size-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                  <Wrench className="size-4" aria-hidden="true" />
                </span>
              </CardHeader>
              <CardContent className="space-y-1">
                <p className="text-3xl font-bold tracking-tight tabular-nums">
                  {kpis.activeServicesCount}{' '}
                  <span className="text-base font-medium text-muted-foreground">
                    / {kpis.totalServicesCount} Total
                  </span>
                </p>
                <p className="text-xs text-muted-foreground">
                  {kpis.activeServicesCount} active services bookable now
                </p>
              </CardContent>
            </Card>

            <Card className="border-emerald-200/70 dark:border-emerald-800/50">
              <CardHeader className="flex flex-row items-center justify-between pb-1">
                <CardDescription className="font-medium text-foreground">
                  Completed Orders
                </CardDescription>
                <span className="flex size-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                  <CalendarCheck2 className="size-4" aria-hidden="true" />
                </span>
              </CardHeader>
              <CardContent className="space-y-1">
                <p className="text-3xl font-bold tracking-tight tabular-nums">
                  {kpis.counts.COMPLETED}
                </p>
                <p className="text-xs text-muted-foreground">
                  {formatCurrency(kpis.activeRevenue)} non-cancelled revenue
                </p>
              </CardContent>
            </Card>

            <Card className="border-emerald-200/70 dark:border-emerald-800/50">
              <CardHeader className="flex flex-row items-center justify-between pb-1">
                <CardDescription className="font-medium text-foreground">
                  Booking Customers
                </CardDescription>
                <span className="flex size-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                  <Users className="size-4" aria-hidden="true" />
                </span>
              </CardHeader>
              <CardContent className="space-y-1">
                <p className="text-3xl font-bold tracking-tight tabular-nums">
                  {kpis.customerCount}
                </p>
                <p className="text-xs text-muted-foreground">
                  Unique customers across {kpis.sampledBookings} loaded bookings
                </p>
              </CardContent>
            </Card>
          </>
        )}
      </section>

      {/* Bookings by Status Breakdown */}
      <Card className="border-emerald-200/70 dark:border-emerald-800/50">
        <CardHeader>
          <CardTitle>Bookings by Status</CardTitle>
          <CardDescription>
            Distribution across the booking lifecycle — select any status to
            manage matching orders
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="space-y-3 rounded-lg border border-border/60 p-3.5"
                >
                  <div className="flex items-center justify-between">
                    <Skeleton className="h-5 w-20 rounded-full" />
                    <Skeleton className="h-5 w-8" />
                  </div>
                  <Skeleton className="h-2 w-full rounded-full" />
                  <Skeleton className="h-3 w-16" />
                </div>
              ))}
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              {STATUS_ORDER.map((status) => {
                const count = kpis.counts[status]
                const percent =
                  kpis.sampledBookings > 0
                    ? Math.round((count / kpis.sampledBookings) * 100)
                    : 0
                const badge = getStatusBadgeProps(status)

                return (
                  <Link
                    key={status}
                    to="/admin/bookings"
                    search={{ status }}
                    className="group flex flex-col justify-between gap-3 rounded-lg border border-emerald-200/70 bg-card p-3.5 transition-colors hover:border-emerald-400/60 hover:bg-emerald-500/5 dark:border-emerald-800/50 dark:hover:border-emerald-500/50"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge
                        variant={badge.variant}
                        className={badge.className}
                      >
                        {badge.label}
                      </Badge>
                      <span className="text-xl font-bold text-foreground tabular-nums">
                        {count}
                      </span>
                    </div>

                    <div className="space-y-1.5">
                      <Progress
                        value={percent}
                        aria-label={`${badge.label} bookings share`}
                        className="*:data-[slot=progress-track]:h-1.5 *:data-[slot=progress-track]:bg-emerald-500/10 [&_[data-slot=progress-indicator]]:bg-emerald-600"
                      />
                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>{percent}% of total</span>
                        <ArrowRight
                          className="size-3.5 opacity-0 transition-opacity group-hover:opacity-100"
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column (2/3): Recent Customer Activity */}
        <Card className="border-emerald-200/70 lg:col-span-2 dark:border-emerald-800/50">
          <CardHeader className="border-b border-emerald-200/60 dark:border-emerald-800/40">
            <CardTitle>Recent Customer Activity</CardTitle>
            <CardDescription>
              6 most recent customer bookings with allowed status transitions
            </CardDescription>
            <CardAction>
              <Button
                variant="outline"
                size="sm"
                className="border-emerald-200/70 hover:bg-emerald-500/10 hover:text-emerald-700 dark:border-emerald-800/50 dark:hover:text-emerald-300"
                nativeButton={false}
                render={<Link to="/admin/bookings" />}
              >
                View All Bookings
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Button>
            </CardAction>
          </CardHeader>

          <CardContent>
            {isLoading ? (
              <div className="space-y-3 py-2">
                {Array.from({ length: 6 }).map((_, index) => (
                  <div
                    key={index}
                    className="grid grid-cols-1 gap-3 border-b border-border/60 pb-3 last:border-b-0 last:pb-0 sm:grid-cols-5 sm:items-center"
                  >
                    <div className="space-y-1.5">
                      <Skeleton className="h-4 w-28" />
                      <Skeleton className="h-3 w-36" />
                    </div>
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-5 w-20 rounded-full" />
                    <div className="flex sm:justify-end">
                      <Skeleton className="h-8 w-24" />
                    </div>
                  </div>
                ))}
              </div>
            ) : recentBookings.length === 0 ? (
              <Card className="border-dashed border-emerald-200/80 bg-emerald-500/5 shadow-none dark:border-emerald-800/50">
                <CardContent className="flex flex-col items-center justify-center py-10 text-center">
                  <span className="mb-3 flex size-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                    <CalendarX2 className="size-6" aria-hidden="true" />
                  </span>
                  <h2 className="text-base font-semibold text-foreground">
                    No customer bookings yet
                  </h2>
                  <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                    Publish or manage your active services so customers can
                    start placing booking orders.
                  </p>
                  <Button
                    className="mt-4 bg-emerald-600 text-white hover:bg-emerald-700"
                    nativeButton={false}
                    render={<Link to="/admin/services" />}
                  >
                    <Wrench className="size-4" aria-hidden="true" />
                    Create First Service
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Customer</TableHead>
                    <TableHead>Service</TableHead>
                    <TableHead>Scheduled Date &amp; Time</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Quick Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentBookings.map((booking) => {
                    const badge = getStatusBadgeProps(booking.status)
                    const allowedNext = ALLOWED_STATUS_TRANSITIONS[booking.status]
                    const isUpdating = updatingBookingId === booking.id

                    return (
                      <TableRow key={booking.id}>
                        <TableCell>
                          <div className="space-y-0.5">
                            <p className="font-medium text-foreground">
                              {booking.customerName}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {booking.customerEmail || `Order #${booking.id}`}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-0.5">
                            <p className="font-medium text-foreground">
                              {booking.serviceTitle}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {formatCurrency(booking.price)} · #{booking.id}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="size-3.5" aria-hidden="true" />
                            <span>
                              {formatBookingDateTime(
                                booking.scheduledAt,
                                booking.timeSlot
                              )}
                            </span>
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={badge.variant}
                            className={badge.className}
                          >
                            {badge.label}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {allowedNext.length === 0 ? (
                            <span className="text-xs text-muted-foreground">
                              Read-only
                            </span>
                          ) : (
                            <DropdownMenu>
                              <DropdownMenuTrigger
                                render={
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    disabled={isUpdating}
                                    className="border-emerald-200/70 hover:bg-emerald-500/10 hover:text-emerald-700 dark:border-emerald-800/50 dark:hover:text-emerald-300"
                                  />
                                }
                              >
                                {isUpdating ? (
                                  <>
                                    <Loader2
                                      className="size-3.5 animate-spin"
                                      aria-hidden="true"
                                    />
                                    Updating...
                                  </>
                                ) : (
                                  <>
                                    Update Status
                                    <ChevronDown
                                      className="size-3.5"
                                      aria-hidden="true"
                                    />
                                  </>
                                )}
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-48">
                                {allowedNext.map((nextStatus) => {
                                  const meta = getTransitionMeta(nextStatus)
                                  return (
                                    <DropdownMenuItem
                                      key={nextStatus}
                                      variant={
                                        meta.destructive
                                          ? 'destructive'
                                          : 'default'
                                      }
                                      onClick={() =>
                                        handleSelectTransition(
                                          booking,
                                          nextStatus
                                        )
                                      }
                                    >
                                      {nextStatus === 'CONFIRMED' && (
                                        <CheckCircle2 aria-hidden="true" />
                                      )}
                                      {nextStatus === 'IN_PROGRESS' && (
                                        <PlayCircle aria-hidden="true" />
                                      )}
                                      {nextStatus === 'COMPLETED' && (
                                        <CalendarCheck2 aria-hidden="true" />
                                      )}
                                      {nextStatus === 'CANCELLED' && (
                                        <XCircle aria-hidden="true" />
                                      )}
                                      <span>{meta.label}</span>
                                    </DropdownMenuItem>
                                  )
                                })}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Right Column (1/3): Admin Shortcuts & Service Catalog Snapshot */}
        <div className="space-y-6">
          <Card className="border-emerald-200/70 dark:border-emerald-800/50">
            <CardHeader>
              <CardTitle>Admin Shortcuts</CardTitle>
              <CardDescription>
                Quick access to administrative modules
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <Button
                variant="outline"
                className="h-10 w-full justify-between border-emerald-200/70 hover:bg-emerald-500/10 hover:text-emerald-700 dark:border-emerald-800/50 dark:hover:text-emerald-300"
                nativeButton={false}
                render={<Link to="/admin/services" />}
              >
                <span className="inline-flex items-center gap-2">
                  <Wrench
                    className="size-4 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span>Manage Services</span>
                </span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>

              <Button
                variant="outline"
                className="h-10 w-full justify-between border-emerald-200/70 hover:bg-emerald-500/10 hover:text-emerald-700 dark:border-emerald-800/50 dark:hover:text-emerald-300"
                nativeButton={false}
                render={<Link to="/admin/bookings" />}
              >
                <span className="inline-flex items-center gap-2">
                  <CalendarDays
                    className="size-4 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span>All Customer Bookings</span>
                </span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>

              <Button
                variant="outline"
                className="h-10 w-full justify-between border-emerald-200/70 hover:bg-emerald-500/10 hover:text-emerald-700 dark:border-emerald-800/50 dark:hover:text-emerald-300"
                nativeButton={false}
                render={<Link to="/admin/users" />}
              >
                <span className="inline-flex items-center gap-2">
                  <Users
                    className="size-4 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span>Registered Users</span>
                </span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </CardContent>
          </Card>

          <Card className="border-emerald-200/70 dark:border-emerald-800/50">
            <CardHeader>
              <CardTitle>Service Catalog Snapshot</CardTitle>
              <CardDescription>
                Latest offerings and availability
              </CardDescription>
              <CardAction>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-emerald-700 hover:bg-emerald-500/10 hover:text-emerald-800 dark:text-emerald-300"
                  nativeButton={false}
                  render={<Link to="/admin/services" />}
                >
                  Manage Catalog
                </Button>
              </CardAction>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3.5 w-16" />
                      </div>
                      <Skeleton className="h-5 w-16 rounded-full" />
                    </div>
                  ))}
                </div>
              ) : catalogSnapshot.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-emerald-200/80 bg-emerald-500/5 px-4 py-6 text-center dark:border-emerald-800/50">
                  <Settings2
                    className="mb-2 size-6 text-emerald-600"
                    aria-hidden="true"
                  />
                  <p className="text-sm font-medium text-foreground">
                    No services in catalog
                  </p>
                  <p className="mt-0.5 text-xs text-muted-foreground">
                    Create your first service to start accepting bookings.
                  </p>
                  <Button
                    size="sm"
                    className="mt-3 bg-emerald-600 text-white hover:bg-emerald-700"
                    nativeButton={false}
                    render={<Link to="/admin/services" />}
                  >
                    Create First Service
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {catalogSnapshot.map((service, index) => (
                    <div key={service.id}>
                      {index > 0 && <Separator className="mb-3" />}
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0 space-y-0.5">
                          <p className="truncate text-sm font-medium text-foreground">
                            {service.title}
                          </p>
                          <p className="text-xs font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                            {formatCurrency(service.price)}
                          </p>
                        </div>
                        {service.isActive && service.isAvailable ? (
                          <Badge
                            variant="outline"
                            className="border-emerald-200/70 bg-emerald-500/10 text-emerald-700 dark:border-emerald-800/50 dark:text-emerald-300"
                          >
                            Active
                          </Badge>
                        ) : !service.isActive ? (
                          <Badge variant="secondary">Inactive</Badge>
                        ) : (
                          <Badge variant="secondary">Unavailable</Badge>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Confirmation AlertDialog for Final / Destructive Status Changes */}
      <AlertDialog
        open={Boolean(pendingConfirmation)}
        onOpenChange={(open) => {
          if (!open && !updatingBookingId) {
            setPendingConfirmation(null)
            setStatusUpdateError(null)
          }
        }}
      >
        <AlertDialogContent className="sm:max-w-md">
          {pendingConfirmation && (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {pendingConfirmation.nextStatus === 'CANCELLED'
                    ? 'Cancel customer booking?'
                    : 'Mark booking as completed?'}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  {pendingConfirmation.nextStatus === 'CANCELLED'
                    ? `You are about to cancel booking #${pendingConfirmation.booking.id} (${pendingConfirmation.booking.serviceTitle}) for ${pendingConfirmation.booking.customerName}. Cancelled bookings are read-only and cannot be reopened.`
                    : `Confirm that "${pendingConfirmation.booking.serviceTitle}" (#${pendingConfirmation.booking.id}) for ${pendingConfirmation.booking.customerName} has been fulfilled. Completed orders become read-only.`}
                </AlertDialogDescription>
              </AlertDialogHeader>

              {statusUpdateError && (
                <Alert variant="destructive">
                  <AlertCircle aria-hidden="true" />
                  <AlertTitle>Update failed</AlertTitle>
                  <AlertDescription>{statusUpdateError}</AlertDescription>
                </Alert>
              )}

              <AlertDialogFooter>
                <AlertDialogCancel disabled={Boolean(updatingBookingId)}>
                  Go Back
                </AlertDialogCancel>
                <AlertDialogAction
                  variant={
                    pendingConfirmation.nextStatus === 'CANCELLED'
                      ? 'destructive'
                      : 'default'
                  }
                  className={
                    pendingConfirmation.nextStatus === 'COMPLETED'
                      ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                      : undefined
                  }
                  disabled={Boolean(updatingBookingId)}
                  onClick={() =>
                    void applyStatusChange(
                      pendingConfirmation.booking,
                      pendingConfirmation.nextStatus
                    )
                  }
                >
                  {updatingBookingId ? (
                    <>
                      <Loader2
                        className="size-4 animate-spin"
                        aria-hidden="true"
                      />
                      Updating...
                    </>
                  ) : pendingConfirmation.nextStatus === 'CANCELLED' ? (
                    'Confirm Cancel'
                  ) : (
                    'Confirm Completion'
                  )}
                </AlertDialogAction>
              </AlertDialogFooter>
            </>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

