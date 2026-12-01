import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  AlertCircle,
  CalendarClock,
  CalendarPlus,
  CalendarX2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Compass,
  Eye,
  FileText,
  Loader2,
  RefreshCw,
  RotateCcw,
  Search,
} from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'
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
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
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
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Textarea } from '@/components/ui/textarea'
import { getApiErrorMessage } from '@/lib/api'
import {
  cancelBooking,
  fetchBookingById,
  fetchBookingsPage,
} from '@/lib/bookings'
import { formatCurrency } from '@/lib/format'
import {
  type Booking,
  type BookingSortOption,
  type BookingStatus,
  type BookingStatusFilter,
  type BookingsFilterFormValues,
  type BookingsSearchParams,
  type CancelBookingFormValues,
  type PaginatedBookingsResponse,
  bookingsFilterFormSchema,
  bookingsSearchSchema,
  cancelBookingSchema,
} from '@/lib/schemas'

export const Route = createFileRoute('/_customer/bookings/')({
  validateSearch: bookingsSearchSchema,
  component: MyBookingsPage,
})

const STATUS_TABS: Array<{ value: BookingStatusFilter; label: string }> = [
  { value: 'ALL', label: 'All' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

const SORT_LABELS: Record<BookingSortOption, string> = {
  newest: 'Newest First',
  upcoming: 'Upcoming Date',
  oldest: 'Oldest First',
}

function getSortOptionFromSearch(
  search: BookingsSearchParams
): BookingSortOption {
  if (search.sortBy === 'scheduledAt') {
    return 'upcoming'
  }
  if (search.sortBy === 'createdAt' && search.sortOrder === 'asc') {
    return 'oldest'
  }
  return 'newest'
}

function getSortParamsFromOption(option: BookingSortOption): {
  sortBy?: 'createdAt' | 'scheduledAt'
  sortOrder?: 'asc' | 'desc'
} {
  switch (option) {
    case 'upcoming':
      return { sortBy: 'scheduledAt', sortOrder: 'asc' }
    case 'oldest':
      return { sortBy: 'createdAt', sortOrder: 'asc' }
    case 'newest':
    default:
      return { sortBy: undefined, sortOrder: undefined }
  }
}

function toFilterFormValues(
  search: BookingsSearchParams
): BookingsFilterFormValues {
  return {
    search: search.search ?? '',
    sort: getSortOptionFromSearch(search),
  }
}

function formatDateTime(isoDate: string, timeSlot?: string): string {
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

function formatTimestamp(isoDate: string): string {
  if (!isoDate) return '—'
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

function MyBookingsPage() {
  const searchParams = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })

  const [data, setData] = useState<PaginatedBookingsResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [detailBooking, setDetailBooking] = useState<Booking | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)

  const [bookingToCancel, setBookingToCancel] = useState<Booking | null>(null)
  const [cancelError, setCancelError] = useState<string | null>(null)

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const filterForm = useForm<BookingsFilterFormValues>({
    resolver: zodResolver(bookingsFilterFormSchema),
    defaultValues: toFilterFormValues(searchParams),
    mode: 'onChange',
  })

  const cancelForm = useForm<CancelBookingFormValues>({
    resolver: zodResolver(cancelBookingSchema),
    defaultValues: { reason: '' },
    mode: 'onTouched',
  })

  useEffect(() => {
    filterForm.reset(toFilterFormValues(searchParams))
  }, [searchParams, filterForm])

  useEffect(() => {
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current)
      }
    }
  }, [])

  const loadBookings = useCallback(async () => {
    setIsLoading(true)
    setErrorMessage(null)
    try {
      const response = await fetchBookingsPage(searchParams)
      setData(response)
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          'Unable to load your bookings right now. Please try again.'
        )
      )
    } finally {
      setIsLoading(false)
    }
  }, [searchParams])

  useEffect(() => {
    void loadBookings()
  }, [loadBookings])

  const commitFiltersToUrl = useCallback(
    (values: BookingsFilterFormValues) => {
      const { sortBy, sortOrder } = getSortParamsFromOption(values.sort)
      const trimmedSearch = values.search.trim()
      void navigate({
        search: (prev) => ({
          status: prev.status,
          search: trimmedSearch || undefined,
          sortBy,
          sortOrder,
          page: undefined,
          limit: prev.limit,
        }),
        replace: true,
      })
    },
    [navigate]
  )

  function scheduleFilterCommit(delayMs = 300) {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }
    debounceRef.current = setTimeout(() => {
      void filterForm.handleSubmit(commitFiltersToUrl)()
    }, delayMs)
  }

  function handleStatusTabChange(nextStatus: string) {
    const statusValue = nextStatus as BookingStatusFilter
    void navigate({
      search: (prev) => ({
        ...prev,
        status: statusValue === 'ALL' ? undefined : statusValue,
        page: undefined,
      }),
    })
  }

  function handleClearFilters() {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }
    filterForm.reset({ search: '', sort: 'newest' })
    void navigate({
      search: (prev) => ({
        limit: prev.limit,
      }),
      replace: true,
    })
  }

  function handlePageChange(nextPage: number) {
    void navigate({
      search: (prev) => ({
        ...prev,
        page: nextPage <= 1 ? undefined : nextPage,
      }),
    })
  }

  function handlePageSizeChange(nextLimit: string | null) {
    if (!nextLimit) return
    const parsedLimit = Number(nextLimit)
    if (Number.isNaN(parsedLimit)) return
    void navigate({
      search: (prev) => ({
        ...prev,
        page: undefined,
        limit: parsedLimit === 5 ? undefined : parsedLimit,
      }),
    })
  }

  async function openDetailsModal(booking: Booking) {
    setDetailBooking(booking)
    setDetailError(null)
    setDetailLoading(true)
    try {
      const fresh = await fetchBookingById(booking.id)
      if (fresh) {
        setDetailBooking(fresh)
      }
    } catch (error) {
      setDetailError(
        getApiErrorMessage(
          error,
          'Could not refresh the latest booking details.'
        )
      )
    } finally {
      setDetailLoading(false)
    }
  }

  function openCancelDialog(booking: Booking) {
    setDetailBooking(null)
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
      toast.success(`Booking for "${cancelledTitle}" has been cancelled.`)
      await loadBookings()
    } catch (error) {
      setCancelError(
        getApiErrorMessage(
          error,
          'Could not cancel this booking. Please try again.'
        )
      )
    }
  }

  const activeStatusTab: BookingStatusFilter = searchParams.status ?? 'ALL'
  const bookings = data?.bookings ?? []
  const meta = data?.meta ?? {
    total: 0,
    page: searchParams.page ?? 1,
    limit: searchParams.limit ?? 5,
    totalPages: 1,
  }

  const hasActiveFilters = Boolean(
    (searchParams.status && searchParams.status !== 'ALL') ||
      searchParams.search ||
      searchParams.sortBy ||
      searchParams.sortOrder
  )

  const startItem = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1
  const endItem = Math.min(meta.page * meta.limit, meta.total)

  const emptyHeading = useMemo(() => {
    if (activeStatusTab !== 'ALL') {
      const tabLabel =
        STATUS_TABS.find((t) => t.value === activeStatusTab)?.label ??
        activeStatusTab
      return `No ${tabLabel.toLowerCase()} bookings`
    }
    return 'No bookings found'
  }, [activeStatusTab])

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              My Bookings
            </h1>
            <Badge
              variant="outline"
              className="border-emerald-200/70 bg-emerald-500/10 text-emerald-700 dark:border-emerald-800/50 dark:text-emerald-300"
            >
              {isLoading
                ? 'Loading...'
                : `${meta.total} ${meta.total === 1 ? 'order' : 'orders'}`}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Track your service appointments, inspect order details, and manage
            upcoming bookings.
          </p>
        </div>

        <Button
          className="bg-emerald-600 text-white hover:bg-emerald-700"
          nativeButton={false}
          render={<Link to="/services" />}
        >
          <CalendarPlus className="size-4" aria-hidden="true" />
          Book New Service
        </Button>
      </div>

      {/* Status Tabs & Filter Bar */}
      <Card className="border-emerald-200/70 shadow-sm dark:border-emerald-800/50">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Filter Bookings</CardTitle>
          <CardDescription>
            Switch status tabs or search by service name and booking reference
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <Tabs value={activeStatusTab} onValueChange={handleStatusTabChange}>
            <div className="overflow-x-auto pb-1">
              <TabsList className="h-auto w-full flex-nowrap justify-start gap-1 p-1 sm:w-fit">
                {STATUS_TABS.map((tab) => (
                  <TabsTrigger
                    key={tab.value}
                    value={tab.value}
                    className="px-3 py-1.5 data-active:bg-emerald-600 data-active:text-white dark:data-active:bg-emerald-600 dark:data-active:text-white"
                  >
                    {tab.label}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>
          </Tabs>

          <Separator className="bg-emerald-200/60 dark:bg-emerald-800/40" />

          <form
            onSubmit={filterForm.handleSubmit(commitFiltersToUrl)}
            noValidate
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
          >
            <div className="flex-1 space-y-1.5">
              <Label htmlFor="bookings-search">Search bookings</Label>
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <Controller
                  name="search"
                  control={filterForm.control}
                  render={({ field }) => (
                    <Input
                      {...field}
                      id="bookings-search"
                      type="search"
                      placeholder="Search by service name or booking ID (e.g. bk-1007)..."
                      className="h-9 pl-8 focus-visible:border-emerald-600 focus-visible:ring-emerald-600/30"
                      onChange={(e) => {
                        field.onChange(e)
                        scheduleFilterCommit(300)
                      }}
                    />
                  )}
                />
              </div>
            </div>

            <div className="w-full space-y-1.5 sm:w-52">
              <Label htmlFor="bookings-sort">Sort by</Label>
              <Controller
                name="sort"
                control={filterForm.control}
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(value) => {
                      if (!value) return
                      field.onChange(value as BookingSortOption)
                      void filterForm.handleSubmit(commitFiltersToUrl)()
                    }}
                  >
                    <SelectTrigger
                      id="bookings-sort"
                      className="h-9 w-full focus-visible:border-emerald-600 focus-visible:ring-emerald-600/30"
                    >
                      <SelectValue>
                        {(value: string | null) =>
                          SORT_LABELS[(value as BookingSortOption) || 'newest'] ??
                          'Newest First'
                        }
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="newest">Newest First</SelectItem>
                      <SelectItem value="upcoming">Upcoming Date</SelectItem>
                      <SelectItem value="oldest">Oldest First</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                className="h-9 shrink-0 text-muted-foreground hover:bg-emerald-500/10 hover:text-emerald-700 dark:hover:text-emerald-300"
                onClick={handleClearFilters}
              >
                <RotateCcw className="size-4" aria-hidden="true" />
                Clear Filters
              </Button>
            )}
          </form>
        </CardContent>
      </Card>

      {/* Error State */}
      {errorMessage && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Unable to load bookings</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{errorMessage}</span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void loadBookings()}
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Bookings History Table Card */}
      <Card className="border-emerald-200/70 dark:border-emerald-800/50">
        <CardHeader className="border-b border-emerald-200/60 dark:border-emerald-800/40">
          <CardTitle>Bookings History</CardTitle>
          <CardDescription>
            {isLoading
              ? 'Fetching your booking records...'
              : `Showing ${startItem}–${endItem} of ${meta.total} bookings`}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 pt-2">
          {isLoading ? (
            <div className="space-y-3 py-2">
              {Array.from({ length: 5 }).map((_, index) => (
                <div
                  key={index}
                  className="grid grid-cols-1 gap-3 border-b border-border/60 pb-3 last:border-b-0 last:pb-0 sm:grid-cols-5 sm:items-center"
                >
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="h-3 w-20" />
                  </div>
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-5 w-20 rounded-full" />
                  <div className="flex gap-2 sm:justify-end">
                    <Skeleton className="h-8 w-20" />
                    <Skeleton className="h-8 w-16" />
                  </div>
                </div>
              ))}
            </div>
          ) : bookings.length === 0 && !errorMessage ? (
            <Card className="border-dashed border-emerald-200/80 bg-emerald-500/5 shadow-none dark:border-emerald-800/50">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <span className="mb-3 flex size-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
                  <CalendarX2 className="size-6" aria-hidden="true" />
                </span>
                <h2 className="text-base font-semibold text-foreground">
                  {emptyHeading}
                </h2>
                <p className="mt-1 max-w-md text-sm text-muted-foreground">
                  {hasActiveFilters
                    ? 'No bookings matched your current tab or search filters. Clear filters to view all your orders.'
                    : "You haven't booked any services yet. Explore our available services to get started."}
                </p>
                {hasActiveFilters ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="mt-4 border-emerald-200/70 hover:bg-emerald-500/10 hover:text-emerald-700 dark:border-emerald-800/50 dark:hover:text-emerald-300"
                    onClick={handleClearFilters}
                  >
                    <RotateCcw className="size-4" aria-hidden="true" />
                    Clear Filters
                  </Button>
                ) : (
                  <Button
                    className="mt-4 bg-emerald-600 text-white hover:bg-emerald-700"
                    nativeButton={false}
                    render={<Link to="/services" />}
                  >
                    <Compass className="size-4" aria-hidden="true" />
                    Explore Services
                  </Button>
                )}
              </CardContent>
            </Card>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Service</TableHead>
                    <TableHead>Scheduled Date &amp; Time</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bookings.map((booking) => {
                    const badge = getStatusBadgeProps(booking.status)
                    const isCancellable = canCancelBooking(booking.status)

                    return (
                      <TableRow key={booking.id}>
                        <TableCell>
                          <div className="space-y-0.5">
                            {booking.serviceId ? (
                              <Link
                                to="/services/$serviceId"
                                params={{ serviceId: booking.serviceId }}
                                className="font-medium text-foreground hover:text-emerald-700 hover:underline dark:hover:text-emerald-300"
                              >
                                {booking.serviceTitle}
                              </Link>
                            ) : (
                              <span className="font-medium text-foreground">
                                {booking.serviceTitle}
                              </span>
                            )}
                            <p className="text-xs text-muted-foreground">
                              {booking.serviceCategory || 'Service'} · #
                              {booking.id}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="size-3.5" aria-hidden="true" />
                            <span>
                              {formatDateTime(
                                booking.scheduledAt,
                                booking.timeSlot
                              )}
                            </span>
                          </span>
                        </TableCell>
                        <TableCell className="font-medium tabular-nums">
                          {formatCurrency(booking.price)}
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
                              type="button"
                              variant="outline"
                              size="sm"
                              className="border-emerald-200/70 hover:bg-emerald-500/10 hover:text-emerald-700 dark:border-emerald-800/50 dark:hover:text-emerald-300"
                              onClick={() => void openDetailsModal(booking)}
                            >
                              <Eye className="size-3.5" aria-hidden="true" />
                              Details
                            </Button>
                            {isCancellable && (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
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

              <Separator className="bg-emerald-200/60 dark:bg-emerald-800/40" />

              {/* Pagination Bar */}
              <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
                <p className="text-sm text-muted-foreground">
                  Page{' '}
                  <span className="font-medium text-foreground">
                    {meta.page}
                  </span>{' '}
                  of{' '}
                  <span className="font-medium text-foreground">
                    {meta.totalPages}
                  </span>
                </p>

                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2">
                    <Label
                      htmlFor="bookings-page-size"
                      className="text-xs text-muted-foreground"
                    >
                      Per page
                    </Label>
                    <Select
                      value={String(meta.limit)}
                      onValueChange={handlePageSizeChange}
                    >
                      <SelectTrigger
                        id="bookings-page-size"
                        size="sm"
                        className="w-24 focus-visible:border-emerald-600 focus-visible:ring-emerald-600/30"
                      >
                        <SelectValue>
                          {(value: string | null) => `${value ?? '5'} / page`}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="5">5 / page</SelectItem>
                        <SelectItem value="10">10 / page</SelectItem>
                        <SelectItem value="20">20 / page</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={meta.page <= 1}
                      className="border-emerald-200/70 hover:bg-emerald-500/10 hover:text-emerald-700 dark:border-emerald-800/50 dark:hover:text-emerald-300"
                      onClick={() => handlePageChange(meta.page - 1)}
                    >
                      <ChevronLeft className="size-4" aria-hidden="true" />
                      Previous
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={meta.page >= meta.totalPages}
                      className="border-emerald-200/70 hover:bg-emerald-500/10 hover:text-emerald-700 dark:border-emerald-800/50 dark:hover:text-emerald-300"
                      onClick={() => handlePageChange(meta.page + 1)}
                    >
                      Next
                      <ChevronRight className="size-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Booking Details Dialog */}
      <Dialog
        open={Boolean(detailBooking)}
        onOpenChange={(open) => {
          if (!open) {
            setDetailBooking(null)
            setDetailError(null)
          }
        }}
      >
        <DialogContent className="sm:max-w-lg">
          {detailBooking && (
            <>
              <DialogHeader>
                <div className="flex flex-wrap items-center gap-2 pr-6">
                  <Badge
                    variant="outline"
                    className="border-emerald-200/70 bg-emerald-500/10 text-emerald-700 dark:border-emerald-800/50 dark:text-emerald-300"
                  >
                    #{detailBooking.id}
                  </Badge>
                  {(() => {
                    const badge = getStatusBadgeProps(detailBooking.status)
                    return (
                      <Badge
                        variant={badge.variant}
                        className={badge.className}
                      >
                        {badge.label}
                      </Badge>
                    )
                  })()}
                </div>
                <DialogTitle className="pt-1 text-xl">
                  {detailBooking.serviceTitle}
                </DialogTitle>
                <DialogDescription>
                  {detailBooking.serviceCategory || 'Service Booking'}
                </DialogDescription>
              </DialogHeader>

              {detailError && (
                <Alert variant="destructive">
                  <AlertCircle aria-hidden="true" />
                  <AlertTitle>Refresh warning</AlertTitle>
                  <AlertDescription>{detailError}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-4">
                {detailLoading && (
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Loader2
                      className="size-3.5 animate-spin text-emerald-600"
                      aria-hidden="true"
                    />
                    <span>Refreshing booking details...</span>
                  </div>
                )}

                <div className="grid gap-3 rounded-lg border border-emerald-200/70 bg-emerald-500/5 p-3.5 sm:grid-cols-2 dark:border-emerald-800/50">
                  <div className="space-y-0.5">
                    <p className="text-xs text-muted-foreground">
                      Scheduled Date &amp; Time
                    </p>
                    <p className="inline-flex items-center gap-1.5 text-sm font-medium text-foreground">
                      <CalendarClock
                        className="size-4 text-emerald-600"
                        aria-hidden="true"
                      />
                      <span>
                        {formatDateTime(
                          detailBooking.scheduledAt,
                          detailBooking.timeSlot
                        )}
                      </span>
                    </p>
                  </div>
                  <div className="space-y-0.5 sm:text-right">
                    <p className="text-xs text-muted-foreground">Total Price</p>
                    <p className="text-lg font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
                      {formatCurrency(detailBooking.price)}
                    </p>
                  </div>
                </div>

                {detailBooking.serviceDescription && (
                  <div className="space-y-1">
                    <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      Service Description
                    </p>
                    <p className="text-sm leading-relaxed text-muted-foreground">
                      {detailBooking.serviceDescription.split(/\n{2,}/)[0]}
                    </p>
                  </div>
                )}

                <div className="space-y-1">
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    <FileText className="size-3.5" aria-hidden="true" />
                    <span>Customer Notes / Instructions</span>
                  </p>
                  <p className="rounded-md border bg-muted/40 p-2.5 text-sm text-foreground">
                    {detailBooking.notes ||
                      'No special instructions provided for this booking.'}
                  </p>
                </div>

                <Separator className="bg-emerald-200/60 dark:bg-emerald-800/40" />

                <div className="grid gap-2 text-xs text-muted-foreground sm:grid-cols-2">
                  <div>
                    <span className="font-medium text-foreground">Created:</span>{' '}
                    {formatTimestamp(detailBooking.createdAt)}
                  </div>
                  <div className="sm:text-right">
                    <span className="font-medium text-foreground">Updated:</span>{' '}
                    {formatTimestamp(detailBooking.updatedAt)}
                  </div>
                </div>
              </div>

              <DialogFooter className="gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDetailBooking(null)}
                >
                  Close
                </Button>
                {canCancelBooking(detailBooking.status) && (
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => openCancelDialog(detailBooking)}
                  >
                    Cancel Booking
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Cancel Booking Confirmation AlertDialog */}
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
                  ? `You are about to cancel "${bookingToCancel.serviceTitle}" (#${bookingToCancel.id}) scheduled for ${formatDateTime(bookingToCancel.scheduledAt, bookingToCancel.timeSlot)}. Cancelled bookings cannot be reopened.`
                  : 'Cancelled bookings cannot be reopened.'}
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
                  <FieldLabel htmlFor="bookings-cancel-reason">
                    Reason for cancellation (optional)
                  </FieldLabel>
                  <Textarea
                    {...field}
                    id="bookings-cancel-reason"
                    rows={3}
                    disabled={cancelForm.formState.isSubmitting}
                    placeholder="Let us know why you need to cancel..."
                    aria-invalid={fieldState.invalid}
                    aria-describedby={
                      fieldState.invalid
                        ? 'bookings-cancel-hint bookings-cancel-error'
                        : 'bookings-cancel-hint'
                    }
                    className="focus-visible:border-emerald-600 focus-visible:ring-emerald-600/30"
                  />
                  <FieldDescription id="bookings-cancel-hint">
                    Optional ({(field.value ?? '').length}/300 characters)
                  </FieldDescription>
                  {fieldState.invalid && (
                    <FieldError
                      id="bookings-cancel-error"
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
                {cancelForm.formState.isSubmitting ? (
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
          </form>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
