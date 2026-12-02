import { useCallback, useEffect, useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import {
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  Compass,
  FileText,
  Loader2,
  RefreshCw,
} from 'lucide-react'
import toast from 'react-hot-toast'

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
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { getApiErrorMessage, isUnauthorizedError } from '@/lib/api'
import { cancelBooking, fetchBookingById } from '@/lib/bookings'
import { formatCurrency } from '@/lib/format'
import { type Booking, type BookingStatus } from '@/lib/schemas'

export const Route = createFileRoute('/_customer/bookings/$bookingId')({
  component: BookingDetailPage,
})

function formatDateTime(isoDate: string): string {
  if (!isoDate) return 'Schedule TBD'
  const parsed = new Date(isoDate)
  if (Number.isNaN(parsed.getTime())) return isoDate
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(parsed)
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
          'border-amber-300/70 bg-amber-500/10 text-amber-700 dark:border-amber-700/50 dark:text-amber-300',
      }
    case 'CONFIRMED':
      return {
        label: 'Confirmed',
        variant: 'outline',
        className:
          'border-emerald-300/60 bg-emerald-500/15 text-emerald-700 dark:border-emerald-700/50 dark:text-emerald-300',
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

function canCancelBooking(status: BookingStatus): boolean {
  return status === 'PENDING' || status === 'CONFIRMED'
}

function BookingDetailPage() {
  const { bookingId } = Route.useParams()

  const [booking, setBooking] = useState<Booking | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [cancelOpen, setCancelOpen] = useState(false)
  const [isCancelling, setIsCancelling] = useState(false)
  const [cancelError, setCancelError] = useState<string | null>(null)

  const loadBooking = useCallback(async () => {
    setIsLoading(true)
    setErrorMessage(null)
    setNotFound(false)

    try {
      const result = await fetchBookingById(bookingId)
      if (!result) {
        setBooking(null)
        setNotFound(true)
        return
      }
      setBooking(result)
    } catch (error) {
      if (isUnauthorizedError(error)) {
        return
      }
      setBooking(null)
      setErrorMessage(
        getApiErrorMessage(
          error,
          'Unable to load booking details. Please try again.'
        )
      )
    } finally {
      setIsLoading(false)
    }
  }, [bookingId])

  useEffect(() => {
    void loadBooking()
  }, [loadBooking])

  async function handleConfirmCancel() {
    if (!booking) return
    setCancelError(null)
    setIsCancelling(true)

    try {
      const updated = await cancelBooking(booking.id)
      setBooking(updated)
      setCancelOpen(false)
      toast.success(`Booking for "${booking.serviceTitle}" has been cancelled.`)
    } catch (error) {
      if (isUnauthorizedError(error)) {
        setCancelOpen(false)
        return
      }
      setCancelError(
        getApiErrorMessage(
          error,
          'Could not cancel this booking. Please try again.'
        )
      )
    } finally {
      setIsCancelling(false)
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-36" />
        <Card className="border-emerald-200/70 dark:border-emerald-800/50">
          <CardHeader className="space-y-3">
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-24 rounded-full" />
              <Skeleton className="h-5 w-20 rounded-full" />
            </div>
            <Skeleton className="h-7 w-64" />
            <Skeleton className="h-4 w-40" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-20 w-full rounded-lg" />
            <Skeleton className="h-16 w-full rounded-lg" />
          </CardContent>
        </Card>
      </div>
    )
  }

  if (notFound || errorMessage || !booking) {
    return (
      <div className="space-y-6">
        <div>
          <Button
            variant="ghost"
            className="gap-1.5 text-muted-foreground hover:bg-emerald-500/10 hover:text-emerald-700 dark:hover:text-emerald-300"
            nativeButton={false}
            render={<Link to="/bookings" />}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to My Bookings
          </Button>
        </div>

        <Card className="border-emerald-200/70 dark:border-emerald-800/50">
          <CardContent className="space-y-4 py-6">
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertTitle>
                {notFound ? 'Booking not found' : 'Unable to load booking'}
              </AlertTitle>
              <AlertDescription>
                {notFound
                  ? `We couldn't find booking #${bookingId}. It may not exist or you may not have permission to view it.`
                  : errorMessage || 'An unexpected error occurred.'}
              </AlertDescription>
            </Alert>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                className="bg-emerald-600 text-white hover:bg-emerald-700"
                nativeButton={false}
                render={<Link to="/bookings" />}
              >
                <Compass className="size-4" aria-hidden="true" />
                View All Bookings
              </Button>
              {!notFound && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void loadBooking()}
                >
                  <RefreshCw className="size-4" aria-hidden="true" />
                  Retry
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  const badge = getStatusBadgeProps(booking.status)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button
          variant="ghost"
          className="gap-1.5 text-muted-foreground hover:bg-emerald-500/10 hover:text-emerald-700 dark:hover:text-emerald-300"
          nativeButton={false}
          render={<Link to="/bookings" />}
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to My Bookings
        </Button>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void loadBooking()}
        >
          <RefreshCw className="size-3.5" aria-hidden="true" />
          Refresh
        </Button>
      </div>

      <Card className="border-emerald-200/70 dark:border-emerald-800/50">
        <CardHeader className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <Badge
              variant="outline"
              className="border-emerald-200/70 bg-emerald-500/10 font-mono text-emerald-700 dark:border-emerald-800/50 dark:text-emerald-300"
            >
              #{booking.id}
            </Badge>
            <Badge variant={badge.variant} className={badge.className}>
              {badge.label}
            </Badge>
            {booking.serviceCategory && (
              <Badge variant="secondary">{booking.serviceCategory}</Badge>
            )}
          </div>
          <CardTitle className="text-2xl">{booking.serviceTitle}</CardTitle>
          <CardDescription>
            Order reference #{booking.id}
          </CardDescription>
        </CardHeader>

        <Separator className="bg-emerald-200/60 dark:bg-emerald-800/40" />

        <CardContent className="space-y-5 pt-4">
          <div className="grid gap-4 rounded-lg border border-emerald-200/70 bg-emerald-500/5 p-4 sm:grid-cols-2 dark:border-emerald-800/50">
            <div className="space-y-1">
              <p className="text-xs text-muted-foreground">
                Scheduled Date &amp; Time
              </p>
              <p className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
                <CalendarClock
                  className="size-4 text-emerald-600"
                  aria-hidden="true"
                />
                <span>{formatDateTime(booking.scheduledAt)}</span>
              </p>
            </div>
            <div className="space-y-1 sm:text-right">
              <p className="text-xs text-muted-foreground">Total Price</p>
              <p className="text-2xl font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
                {formatCurrency(booking.price)}
              </p>
            </div>
          </div>

          <div className="space-y-1.5">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              <FileText className="size-3.5" aria-hidden="true" />
              <span>Customer Notes / Instructions</span>
            </p>
            <p className="rounded-md border bg-muted/40 p-3 text-sm text-foreground">
              {booking.notes ||
                'No special instructions provided for this booking.'}
            </p>
          </div>

          <Separator className="bg-emerald-200/60 dark:bg-emerald-800/40" />

          <div className="grid gap-2 text-xs text-muted-foreground sm:grid-cols-2">
            <div>
              <span className="font-medium text-foreground">Created:</span>{' '}
              {formatDateTime(booking.createdAt)}
            </div>
            <div className="sm:text-right">
              <span className="font-medium text-foreground">Last Updated:</span>{' '}
              {formatDateTime(booking.updatedAt)}
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex flex-wrap justify-between gap-2">
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link to="/dashboard" />}
            >
              <ArrowLeft className="size-4" aria-hidden="true" />
              Dashboard
            </Button>
            {booking.serviceId && (
              <Button
                variant="outline"
                className="border-emerald-200/70 hover:bg-emerald-500/10 hover:text-emerald-700 dark:border-emerald-800/50 dark:hover:text-emerald-300"
                nativeButton={false}
                render={
                  <Link
                    to="/services/$serviceId"
                    params={{ serviceId: booking.serviceId }}
                  />
                }
              >
                View Service
              </Button>
            )}
          </div>

          {canCancelBooking(booking.status) && (
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                setCancelError(null)
                setCancelOpen(true)
              }}
            >
              Cancel Booking
            </Button>
          )}
        </CardFooter>
      </Card>

      <AlertDialog
        open={cancelOpen}
        onOpenChange={(open) => {
          if (!open && !isCancelling) {
            setCancelOpen(false)
            setCancelError(null)
          }
        }}
      >
        <AlertDialogContent className="sm:max-w-md">
          <div className="space-y-4">
            <AlertDialogHeader>
              <AlertDialogTitle>Cancel this booking?</AlertDialogTitle>
              <AlertDialogDescription>
                You are about to cancel &ldquo;{booking.serviceTitle}&rdquo; (#
                {booking.id}) scheduled for{' '}
                {formatDateTime(booking.scheduledAt)}. Cancelled bookings cannot
                be reopened.
              </AlertDialogDescription>
            </AlertDialogHeader>

            {cancelError && (
              <Alert variant="destructive">
                <AlertCircle aria-hidden="true" />
                <AlertTitle>Cancellation failed</AlertTitle>
                <AlertDescription>{cancelError}</AlertDescription>
              </Alert>
            )}

            <AlertDialogFooter>
              <AlertDialogCancel disabled={isCancelling}>
                Keep Booking
              </AlertDialogCancel>
              <Button
                type="button"
                variant="destructive"
                disabled={isCancelling}
                onClick={() => void handleConfirmCancel()}
              >
                {isCancelling ? (
                  <>
                    <Loader2
                      className="size-4 animate-spin"
                      aria-hidden="true"
                    />
                    Cancelling...
                  </>
                ) : (
                  'Confirm Cancel'
                )}
              </Button>
            </AlertDialogFooter>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
