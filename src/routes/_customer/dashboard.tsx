import { useCallback, useEffect, useMemo, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import axios from 'axios'
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CalendarCheck2,
  CalendarClock,
  CalendarPlus,
  CalendarX2,
  CheckCircle2,
  Clock,
  Compass,
  Eye,
  History,
  Layers,
  RefreshCw,
  Settings,
  Wrench,
} from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'

import { CreateBookingModal } from '@/components/bookings/create-booking-modal'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import {
  AlertDialog,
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
  Field,
  FieldError,
  FieldLabel,
} from '@/components/ui/field'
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
import { Textarea } from '@/components/ui/textarea'
import { getApiErrorMessage } from '@/lib/api'
import {
  cancelBooking,
  fetchAvailableServices,
  fetchCustomerBookings,
} from '@/lib/bookings'
import {
  type Booking,
  type BookingStatus,
  type CancelBookingFormValues,
  type Service,
  cancelBookingSchema,
} from '@/lib/schemas'

export const Route = createFileRoute('/_customer/dashboard')({
  component: CustomerDashboardPage,
})

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})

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
          'border-amber-300/70 bg-amber-500/10 text-amber-700 dark:border-amber-700/50 dark:text-amber-400',
      }
    case 'CONFIRMED':
      return {
        label: 'Confirmed',
        variant: 'outline',
        className:
          'border-emerald-300/70 bg-emerald-500/10 text-emerald-700 dark:border-emerald-700/50 dark:text-emerald-400',
      }
    case 'IN_PROGRESS':
      return {
        label: 'In Progress',
        variant: 'outline',
        className:
          'border-sky-300/70 bg-sky-500/10 text-sky-700 dark:border-sky-700/50 dark:text-sky-400',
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

function canCancelBooking(status: BookingStatus): boolean {
  return status === 'PENDING' || status === 'CONFIRMED'
}

function CustomerDashboardPage() {
  const { user } = Route.useRouteContext()
  const navigate = useNavigate()

  const [bookings, setBookings] = useState<Booking[]>([])
  const [totalBookingsCount, setTotalBookingsCount] = useState(0)
  const [services, setServices] = useState<Service[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [bannerMessage, setBannerMessage] = useState<string | null>(null)

  const [bookingToCancel, setBookingToCancel] = useState<Booking | null>(null)
  const [cancelError, setCancelError] = useState<string | null>(null)
  const [selectedService, setSelectedService] = useState<Service | null>(null)

  const cancelForm = useForm<CancelBookingFormValues>({
    resolver: zodResolver(cancelBookingSchema),
    defaultValues: { reason: '' },
    mode: 'onTouched',
  })

  const loadDashboardData = useCallback(async () => {
    setIsLoading(true)
    setErrorMessage(null)

    try {
      const [bookingsResult, availableServices] = await Promise.all([
        fetchCustomerBookings(),
        fetchAvailableServices(),
      ])
      setBookings(bookingsResult.bookings)
      setTotalBookingsCount(bookingsResult.totalCount)
      setServices(availableServices)
    } catch (error) {
      if (
        axios.isAxiosError(error) &&
        (error.response?.status === 401 || error.response?.status === 403)
      ) {
        void navigate({ to: '/login' })
        return
      }
      setErrorMessage(
        getApiErrorMessage(
          error,
          'Failed to load your dashboard data. Please try again.'
        )
      )
    } finally {
      setIsLoading(false)
    }
  }, [navigate])

  useEffect(() => {
    void loadDashboardData()
  }, [loadDashboardData])

  const metrics = useMemo(() => {
    let upcoming = 0
    let inProgress = 0
    let completed = 0
    let nonCancelledSpent = 0

    for (const booking of bookings) {
      if (booking.status === 'PENDING' || booking.status === 'CONFIRMED') {
        upcoming += 1
      } else if (booking.status === 'IN_PROGRESS') {
        inProgress += 1
      } else if (booking.status === 'COMPLETED') {
        completed += 1
      }

      if (booking.status !== 'CANCELLED') {
        nonCancelledSpent += booking.price
      }
    }

    return {
      upcoming,
      inProgress,
      completed,
      total: Math.max(totalBookingsCount, bookings.length),
      nonCancelledSpent,
    }
  }, [bookings, totalBookingsCount])

  const recentBookings = useMemo(() => bookings.slice(0, 5), [bookings])
  const featuredServices = useMemo(() => services.slice(0, 4), [services])

  function openCancelDialog(booking: Booking) {
    setCancelError(null)
    cancelForm.reset({ reason: '' })
    setBookingToCancel(booking)
  }

  function closeCancelDialog(open: boolean) {
    if (!open && !cancelForm.formState.isSubmitting) {
      setBookingToCancel(null)
      setCancelError(null)
      cancelForm.reset({ reason: '' })
    }
  }

  async function handleConfirmCancel(values: CancelBookingFormValues) {
    if (!bookingToCancel) return
    setCancelError(null)

    try {
      await cancelBooking(bookingToCancel.id, values)
      const cancelledTitle = bookingToCancel.serviceTitle
      setBookingToCancel(null)
      cancelForm.reset({ reason: '' })
      setBannerMessage(`Booking for "${cancelledTitle}" has been cancelled.`)
      await loadDashboardData()
    } catch (error) {
      setCancelError(
        getApiErrorMessage(
          error,
          'Could not cancel this booking. Please try again.'
        )
      )
    }
  }

  return (
    <div className="space-y-6">
      {/* Top Header Banner */}
      <Card className="border-emerald-200/70 bg-gradient-to-r from-emerald-500/10 via-emerald-500/5 to-card shadow-sm dark:border-emerald-800/50">
        <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Welcome back, {user.fullName}
            </h1>
            <p className="text-sm text-muted-foreground">
              Manage your upcoming bookings, track active services, and explore
              new offerings.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="outline"
              className="border-emerald-200/70 hover:bg-emerald-500/10 hover:text-emerald-700 dark:border-emerald-800/50 dark:hover:text-emerald-400"
              nativeButton={false}
              render={<Link to="/services" />}
            >
              <Compass className="size-4" aria-hidden="true" />
              Browse Services
            </Button>
            <Button
              className="bg-emerald-600 text-white hover:bg-emerald-700"
              nativeButton={false}
              render={<Link to="/services" />}
            >
              <CalendarPlus className="size-4" aria-hidden="true" />
              New Booking
            </Button>
          </div>
        </CardContent>
      </Card>

      {bannerMessage && (
        <Alert className="border-emerald-200/70 bg-emerald-500/10 text-foreground dark:border-emerald-800/50">
          <CheckCircle2 className="text-emerald-600" aria-hidden="true" />
          <AlertTitle>Booking updated</AlertTitle>
          <AlertDescription>{bannerMessage}</AlertDescription>
        </Alert>
      )}

      {errorMessage && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Unable to load dashboard</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{errorMessage}</span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void loadDashboardData()}
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Summary Metrics Row */}
      <section
        aria-label="Booking summary metrics"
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
                <Skeleton className="h-8 w-16" />
                <Skeleton className="h-3.5 w-36" />
              </CardContent>
            </Card>
          ))
        ) : (
          <>
            <Card className="border-emerald-200/70 dark:border-emerald-800/50">
              <CardHeader className="flex flex-row items-center justify-between pb-1">
                <CardDescription className="font-medium text-foreground">
                  Upcoming Bookings
                </CardDescription>
                <span className="flex size-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
                  <CalendarClock className="size-4" aria-hidden="true" />
                </span>
              </CardHeader>
              <CardContent className="space-y-1">
                <p className="text-3xl font-bold tracking-tight tabular-nums">
                  {metrics.upcoming}
                </p>
                <p className="text-xs text-muted-foreground">
                  Pending and confirmed orders
                </p>
              </CardContent>
            </Card>

            <Card className="border-emerald-200/70 dark:border-emerald-800/50">
              <CardHeader className="flex flex-row items-center justify-between pb-1">
                <CardDescription className="font-medium text-foreground">
                  In-Progress Services
                </CardDescription>
                <span className="flex size-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
                  <Activity className="size-4" aria-hidden="true" />
                </span>
              </CardHeader>
              <CardContent className="space-y-1">
                <p className="text-3xl font-bold tracking-tight tabular-nums">
                  {metrics.inProgress}
                </p>
                <p className="text-xs text-muted-foreground">
                  Currently being fulfilled
                </p>
              </CardContent>
            </Card>

            <Card className="border-emerald-200/70 dark:border-emerald-800/50">
              <CardHeader className="flex flex-row items-center justify-between pb-1">
                <CardDescription className="font-medium text-foreground">
                  Completed Orders
                </CardDescription>
                <span className="flex size-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
                  <CalendarCheck2 className="size-4" aria-hidden="true" />
                </span>
              </CardHeader>
              <CardContent className="space-y-1">
                <p className="text-3xl font-bold tracking-tight tabular-nums">
                  {metrics.completed}
                </p>
                <p className="text-xs text-muted-foreground">
                  Successfully delivered services
                </p>
              </CardContent>
            </Card>

            <Card className="border-emerald-200/70 dark:border-emerald-800/50">
              <CardHeader className="flex flex-row items-center justify-between pb-1">
                <CardDescription className="font-medium text-foreground">
                  Total Bookings
                </CardDescription>
                <span className="flex size-9 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
                  <Layers className="size-4" aria-hidden="true" />
                </span>
              </CardHeader>
              <CardContent className="space-y-1">
                <p className="text-3xl font-bold tracking-tight tabular-nums">
                  {metrics.total}
                </p>
                <p className="text-xs text-muted-foreground">
                  {currencyFormatter.format(metrics.nonCancelledSpent)} active
                  order value
                </p>
              </CardContent>
            </Card>
          </>
        )}
      </section>

      {/* Main Content Grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column (2/3): Recent Bookings */}
        <Card className="border-emerald-200/70 lg:col-span-2 dark:border-emerald-800/50">
          <CardHeader className="border-b border-emerald-200/60 dark:border-emerald-800/40">
            <CardTitle>Recent Bookings</CardTitle>
            <CardDescription>
              Your 5 most recent service bookings and their live status
            </CardDescription>
            <CardAction>
              <Button
                variant="outline"
                size="sm"
                className="border-emerald-200/70 hover:bg-emerald-500/10 hover:text-emerald-700 dark:border-emerald-800/50 dark:hover:text-emerald-400"
                nativeButton={false}
                render={<Link to="/bookings" />}
              >
                View All Bookings
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Button>
            </CardAction>
          </CardHeader>

          <CardContent>
            {isLoading ? (
              <div className="space-y-3 py-2">
                {Array.from({ length: 5 }).map((_, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between gap-4 border-b border-border/60 pb-3 last:border-b-0 last:pb-0"
                  >
                    <div className="space-y-1.5">
                      <Skeleton className="h-4 w-40" />
                      <Skeleton className="h-3.5 w-28" />
                    </div>
                    <Skeleton className="h-5 w-20 rounded-full" />
                    <Skeleton className="h-8 w-24" />
                  </div>
                ))}
              </div>
            ) : recentBookings.length === 0 ? (
              <Card className="border-dashed border-emerald-200/80 bg-emerald-500/5 shadow-none dark:border-emerald-800/50">
                <CardContent className="flex flex-col items-center justify-center py-10 text-center">
                  <span className="mb-3 flex size-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
                    <CalendarX2 className="size-6" aria-hidden="true" />
                  </span>
                  <h2 className="text-base font-semibold text-foreground">
                    No bookings yet
                  </h2>
                  <p className="mt-1 max-w-sm text-sm text-muted-foreground">
                    You haven&apos;t placed any service orders yet. Browse our
                    available services to schedule your first booking.
                  </p>
                  <Button
                    className="mt-4 bg-emerald-600 text-white hover:bg-emerald-700"
                    nativeButton={false}
                    render={<Link to="/services" />}
                  >
                    <Compass className="size-4" aria-hidden="true" />
                    Explore Services
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Service</TableHead>
                    <TableHead>Date &amp; Time</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentBookings.map((booking) => {
                    const badge = getStatusBadgeProps(booking.status)
                    const isCancellable = canCancelBooking(booking.status)

                    return (
                      <TableRow key={booking.id}>
                        <TableCell className="font-medium text-foreground">
                          {booking.serviceTitle}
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
                        <TableCell className="font-medium tabular-nums">
                          {currencyFormatter.format(booking.price)}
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
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <Button
                              variant="ghost"
                              size="sm"
                              className="hover:bg-emerald-500/10 hover:text-emerald-700 dark:hover:text-emerald-400"
                              nativeButton={false}
                              render={
                                <Link
                                  to="/bookings/$bookingId"
                                  params={{ bookingId: booking.id }}
                                />
                              }
                            >
                              <Eye className="size-3.5" aria-hidden="true" />
                              View Details
                            </Button>
                            {isCancellable && (
                              <Button
                                type="button"
                                variant="destructive"
                                size="sm"
                                onClick={() => openCancelDialog(booking)}
                              >
                                Cancel
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Right Column (1/3): Quick Actions & Available Services */}
        <div className="space-y-6">
          <Card className="border-emerald-200/70 dark:border-emerald-800/50">
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
              <CardDescription>
                Jump directly to key customer workflows
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-2">
              <Button
                variant="outline"
                className="h-10 w-full justify-between border-emerald-200/70 hover:bg-emerald-500/10 hover:text-emerald-700 dark:border-emerald-800/50 dark:hover:text-emerald-400"
                nativeButton={false}
                render={<Link to="/services" />}
              >
                <span className="inline-flex items-center gap-2">
                  <Wrench
                    className="size-4 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span>Browse All Services</span>
                </span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>

              <Button
                variant="outline"
                className="h-10 w-full justify-between border-emerald-200/70 hover:bg-emerald-500/10 hover:text-emerald-700 dark:border-emerald-800/50 dark:hover:text-emerald-400"
                nativeButton={false}
                render={<Link to="/bookings" />}
              >
                <span className="inline-flex items-center gap-2">
                  <History
                    className="size-4 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span>My Booking History</span>
                </span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>

              <Button
                variant="outline"
                className="h-10 w-full justify-between border-emerald-200/70 hover:bg-emerald-500/10 hover:text-emerald-700 dark:border-emerald-800/50 dark:hover:text-emerald-400"
                nativeButton={false}
                render={<Link to="/profile" />}
              >
                <span className="inline-flex items-center gap-2">
                  <Settings
                    className="size-4 text-emerald-600"
                    aria-hidden="true"
                  />
                  <span>Profile Settings</span>
                </span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </CardContent>
          </Card>

          <Card className="border-emerald-200/70 dark:border-emerald-800/50">
            <CardHeader>
              <CardTitle>Available Services</CardTitle>
              <CardDescription>
                Ready to book right away
              </CardDescription>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 3 }).map((_, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between gap-3"
                    >
                      <div className="space-y-1.5">
                        <Skeleton className="h-4 w-32" />
                        <Skeleton className="h-3.5 w-20" />
                      </div>
                      <Skeleton className="h-8 w-16" />
                    </div>
                  ))}
                </div>
              ) : featuredServices.length === 0 ? (
                <p className="text-sm text-muted-foreground">
                  No active services are available right now.
                </p>
              ) : (
                <div className="space-y-3">
                  {featuredServices.map((service, index) => (
                    <div key={service.id}>
                      {index > 0 && <Separator className="mb-3" />}
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <p className="truncate text-sm font-medium text-foreground">
                            {service.title}
                          </p>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                              {currencyFormatter.format(service.price)}
                            </span>
                            <Badge
                              variant="outline"
                              className="border-emerald-200/70 bg-emerald-500/10 text-emerald-700 dark:border-emerald-800/50 dark:text-emerald-400"
                            >
                              Available
                            </Badge>
                          </div>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          className="shrink-0 bg-emerald-600 text-white hover:bg-emerald-700"
                          onClick={() => setSelectedService(service)}
                        >
                          Book
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Cancel Booking Confirmation Dialog */}
      <AlertDialog
        open={Boolean(bookingToCancel)}
        onOpenChange={closeCancelDialog}
      >
        <AlertDialogContent className="sm:max-w-md">
          <form
            onSubmit={cancelForm.handleSubmit(handleConfirmCancel)}
            noValidate
            className="space-y-4"
          >
            <AlertDialogHeader>
              <AlertDialogTitle>Cancel this booking?</AlertDialogTitle>
              <AlertDialogDescription>
                {bookingToCancel
                  ? `You are about to cancel "${bookingToCancel.serviceTitle}" scheduled for ${formatBookingDateTime(bookingToCancel.scheduledAt, bookingToCancel.timeSlot)}.`
                  : 'Confirm booking cancellation.'}
              </AlertDialogDescription>
            </AlertDialogHeader>

            {cancelError && (
              <Alert variant="destructive">
                <AlertCircle aria-hidden="true" />
                <AlertTitle>Cancellation failed</AlertTitle>
                <AlertDescription>{cancelError}</AlertDescription>
              </Alert>
            )}

            <Controller
              name="reason"
              control={cancelForm.control}
              render={({ field, fieldState }) => (
                <Field data-invalid={fieldState.invalid}>
                  <FieldLabel htmlFor="cancel-reason">
                    Reason for cancellation (optional)
                  </FieldLabel>
                  <Textarea
                    {...field}
                    id="cancel-reason"
                    rows={3}
                    placeholder="Let us know why you need to cancel..."
                    aria-invalid={fieldState.invalid}
                    aria-describedby={
                      fieldState.invalid ? 'cancel-reason-error' : undefined
                    }
                  />
                  {fieldState.invalid && (
                    <FieldError
                      id="cancel-reason-error"
                      errors={[fieldState.error]}
                    />
                  )}
                </Field>
              )}
            />

            <AlertDialogFooter>
              <AlertDialogCancel disabled={cancelForm.formState.isSubmitting}>
                Keep Booking
              </AlertDialogCancel>
              <Button
                type="submit"
                variant="destructive"
                disabled={cancelForm.formState.isSubmitting}
              >
                {cancelForm.formState.isSubmitting
                  ? 'Cancelling...'
                  : 'Confirm Cancel'}
              </Button>
            </AlertDialogFooter>
          </form>
        </AlertDialogContent>
      </AlertDialog>

      <CreateBookingModal
        service={selectedService}
        open={Boolean(selectedService)}
        onOpenChange={(open) => {
          if (!open) setSelectedService(null)
        }}
        onSuccess={loadDashboardData}
      />
    </div>
  )
}

