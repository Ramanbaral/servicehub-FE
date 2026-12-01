import { useCallback, useEffect, useRef, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import { format } from 'date-fns'
import {
  AlertCircle,
  CalendarCheck2,
  CalendarClock,
  CalendarIcon,
  CalendarX2,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  FileText,
  Loader2,
  Lock,
  Mail,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  Search,
  User,
  X,
  XCircle,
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
import { Calendar } from '@/components/ui/calendar'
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from '@/components/ui/field'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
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
import {
  ALLOWED_STATUS_TRANSITIONS,
  fetchAdminBookingById,
  fetchAdminBookingsPage,
  updateAdminBookingStatus,
} from '@/lib/admin'
import { getApiErrorMessage } from '@/lib/api'
import { formatCurrency } from '@/lib/format'
import {
  type AdminBookingStatusNoteValues,
  type AdminBookingsFilterFormValues,
  type AdminBookingsSearchParams,
  type AdminBookingsSortOption,
  type Booking,
  type BookingStatus,
  type BookingStatusFilter,
  type PaginatedBookingsResponse,
  adminBookingStatusNoteSchema,
  adminBookingsFilterFormSchema,
  adminBookingsSearchSchema,
} from '@/lib/schemas'
import { cn } from '@/lib/utils'

export const Route = createFileRoute('/admin/bookings')({
  validateSearch: adminBookingsSearchSchema,
  component: AdminBookingsPage,
})

const STATUS_TABS: Array<{ value: BookingStatusFilter; label: string }> = [
  { value: 'ALL', label: 'All' },
  { value: 'PENDING', label: 'Pending' },
  { value: 'CONFIRMED', label: 'Confirmed' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'CANCELLED', label: 'Cancelled' },
]

const SORT_LABELS: Record<AdminBookingsSortOption, string> = {
  newest: 'Newest First',
  scheduled_asc: 'Scheduled Date (Soonest)',
  scheduled_desc: 'Scheduled Date (Latest)',
  oldest: 'Oldest First',
}

function parseLocalDate(dateStr?: string): Date | undefined {
  if (!dateStr) return undefined
  const [y, m, d] = dateStr.split('-').map(Number)
  if (!y || !m || !d) return undefined
  const parsed = new Date(y, m - 1, d)
  return Number.isNaN(parsed.getTime()) ? undefined : parsed
}

function getSortOptionFromSearch(
  search: AdminBookingsSearchParams
): AdminBookingsSortOption {
  if (search.sortBy === 'scheduledAt' && search.sortOrder === 'asc') {
    return 'scheduled_asc'
  }
  if (search.sortBy === 'scheduledAt' && search.sortOrder === 'desc') {
    return 'scheduled_desc'
  }
  if (search.sortBy === 'createdAt' && search.sortOrder === 'asc') {
    return 'oldest'
  }
  return 'newest'
}

function getSortParamsFromOption(option: AdminBookingsSortOption): {
  sortBy?: 'createdAt' | 'scheduledAt'
  sortOrder?: 'asc' | 'desc'
} {
  switch (option) {
    case 'scheduled_asc':
      return { sortBy: 'scheduledAt', sortOrder: 'asc' }
    case 'scheduled_desc':
      return { sortBy: 'scheduledAt', sortOrder: 'desc' }
    case 'oldest':
      return { sortBy: 'createdAt', sortOrder: 'asc' }
    case 'newest':
    default:
      return { sortBy: undefined, sortOrder: undefined }
  }
}

function toFilterFormValues(
  search: AdminBookingsSearchParams
): AdminBookingsFilterFormValues {
  return {
    search: search.search ?? '',
    date: parseLocalDate(search.date),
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

function getTransitionMeta(nextStatus: BookingStatus): {
  label: string
  shortLabel: string
  destructive: boolean
  isPermanent: boolean
} {
  switch (nextStatus) {
    case 'CONFIRMED':
      return {
        label: 'Confirm Booking',
        shortLabel: 'Confirm',
        destructive: false,
        isPermanent: false,
      }
    case 'IN_PROGRESS':
      return {
        label: 'Start Service',
        shortLabel: 'Start Service',
        destructive: false,
        isPermanent: false,
      }
    case 'COMPLETED':
      return {
        label: 'Mark Completed',
        shortLabel: 'Mark Completed',
        destructive: false,
        isPermanent: true,
      }
    case 'CANCELLED':
      return {
        label: 'Cancel Booking',
        shortLabel: 'Cancel',
        destructive: true,
        isPermanent: true,
      }
    case 'PENDING':
      return {
        label: 'Pending',
        shortLabel: 'Pending',
        destructive: false,
        isPermanent: false,
      }
  }
}

interface PendingTransition {
  booking: Booking
  nextStatus: BookingStatus
}

function AdminBookingsPage() {
  const searchParams = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })

  const [data, setData] = useState<PaginatedBookingsResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [datePopoverOpen, setDatePopoverOpen] = useState(false)

  const [detailBooking, setDetailBooking] = useState<Booking | null>(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [detailError, setDetailError] = useState<string | null>(null)

  const [pendingTransition, setPendingTransition] =
    useState<PendingTransition | null>(null)
  const [transitionError, setTransitionError] = useState<string | null>(null)

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const filterForm = useForm<AdminBookingsFilterFormValues>({
    resolver: zodResolver(adminBookingsFilterFormSchema),
    defaultValues: toFilterFormValues(searchParams),
    mode: 'onChange',
  })

  const transitionForm = useForm<AdminBookingStatusNoteValues>({
    resolver: zodResolver(adminBookingStatusNoteSchema),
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
      const response = await fetchAdminBookingsPage(searchParams)
      setData(response)
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          'Unable to load customer bookings. Please try again.'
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
    (values: AdminBookingsFilterFormValues) => {
      const { sortBy, sortOrder } = getSortParamsFromOption(values.sort)
      const trimmedSearch = values.search.trim()
      const dateParam = values.date
        ? format(values.date, 'yyyy-MM-dd')
        : undefined

      void navigate({
        search: (prev) => ({
          status: prev.status,
          date: dateParam,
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

  function handleResetFilters() {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }
    filterForm.reset({
      search: '',
      date: undefined,
      sort: 'newest',
    })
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
        limit: parsedLimit === 8 ? undefined : parsedLimit,
      }),
    })
  }

  async function openDetailsModal(booking: Booking) {
    setDetailBooking(booking)
    setDetailError(null)
    setDetailLoading(true)
    try {
      const fresh = await fetchAdminBookingById(booking.id)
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

  function openTransitionDialog(booking: Booking, nextStatus: BookingStatus) {
    setDetailBooking(null)
    setTransitionError(null)
    transitionForm.reset({ reason: '' })
    setPendingTransition({ booking, nextStatus })
  }

  function closeTransitionDialog(open: boolean) {
    if (!open && !transitionForm.formState.isSubmitting) {
      setPendingTransition(null)
      setTransitionError(null)
      transitionForm.reset({ reason: '' })
    }
  }

  async function handleConfirmTransition(values: AdminBookingStatusNoteValues) {
    if (!pendingTransition) return
    setTransitionError(null)

    try {
      await updateAdminBookingStatus(
        pendingTransition.booking.id,
        pendingTransition.nextStatus,
        values.reason
      )
      const badge = getStatusBadgeProps(pendingTransition.nextStatus)
      toast.success(
        `Booking #${pendingTransition.booking.id} updated to ${badge.label}.`
      )
      setPendingTransition(null)
      transitionForm.reset({ reason: '' })
      await loadBookings()
    } catch (error) {
      setTransitionError(
        getApiErrorMessage(
          error,
          'Failed to update booking status. Please try again.'
        )
      )
    }
  }

  const activeStatusTab: BookingStatusFilter = searchParams.status ?? 'ALL'
  const bookings = data?.bookings ?? []
  const meta = data?.meta ?? {
    total: 0,
    page: searchParams.page ?? 1,
    limit: searchParams.limit ?? 8,
    totalPages: 1,
  }

  const hasActiveFilters = Boolean(
    (searchParams.status && searchParams.status !== 'ALL') ||
      searchParams.date ||
      searchParams.search ||
      searchParams.sortBy ||
      searchParams.sortOrder
  )

  const startItem = meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1
  const endItem = Math.min(meta.page * meta.limit, meta.total)

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Booking Management
            </h1>
            <Badge
              variant="outline"
              className="border-emerald-200/70 bg-emerald-500/10 text-emerald-700 dark:border-emerald-800/50 dark:text-emerald-300"
            >
              {isLoading
                ? 'Loading...'
                : `${meta.total} ${meta.total === 1 ? 'booking' : 'bookings'}`}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Monitor all customer bookings, filter by status or schedule date,
            and manage order progress.
          </p>
        </div>
      </div>

      {/* Status Tabs & Date/Search Filter Bar */}
      <Card className="border-emerald-200/70 shadow-sm dark:border-emerald-800/50">
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">Filter Orders</CardTitle>
              <CardDescription>
                Filter by lifecycle status, scheduled date, customer, or
                service
              </CardDescription>
            </div>
            {hasActiveFilters && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="text-muted-foreground hover:bg-emerald-500/10 hover:text-emerald-700 dark:hover:text-emerald-300"
                onClick={handleResetFilters}
              >
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Reset
              </Button>
            )}
          </div>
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
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12"
          >
            {/* Search Input */}
            <div className="space-y-1.5 lg:col-span-5">
              <Label htmlFor="admin-bookings-search">Search bookings</Label>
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
                      id="admin-bookings-search"
                      type="search"
                      placeholder="Customer name, email, service, or booking ID..."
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

            {/* Date Filter (Popover + Calendar) */}
            <div className="space-y-1.5 lg:col-span-4">
              <Label htmlFor="admin-bookings-date-trigger">
                Scheduled date
              </Label>
              <Controller
                name="date"
                control={filterForm.control}
                render={({ field }) => (
                  <div className="flex items-center gap-1.5">
                    <Popover
                      open={datePopoverOpen}
                      onOpenChange={setDatePopoverOpen}
                    >
                      <PopoverTrigger
                        render={
                          <Button
                            id="admin-bookings-date-trigger"
                            type="button"
                            variant="outline"
                            className={cn(
                              'h-9 flex-1 justify-start gap-2 font-normal focus-visible:border-emerald-600 focus-visible:ring-emerald-600/30',
                              field.value
                                ? 'border-emerald-200/70 bg-emerald-500/10 text-emerald-700 hover:bg-emerald-500/15 dark:border-emerald-800/50 dark:text-emerald-300'
                                : 'text-muted-foreground'
                            )}
                          />
                        }
                      >
                        <CalendarIcon
                          className="size-4 shrink-0"
                          aria-hidden="true"
                        />
                        <span className="truncate">
                          {field.value
                            ? format(field.value, 'MMM d, yyyy')
                            : 'Filter by scheduled date'}
                        </span>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={field.value}
                          onSelect={(date) => {
                            field.onChange(date)
                            setDatePopoverOpen(false)
                            void filterForm.handleSubmit(commitFiltersToUrl)()
                          }}
                        />
                      </PopoverContent>
                    </Popover>

                    {field.value && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Clear scheduled date filter"
                        className="shrink-0 text-muted-foreground hover:bg-emerald-500/10 hover:text-emerald-700 dark:hover:text-emerald-300"
                        onClick={() => {
                          field.onChange(undefined)
                          void filterForm.handleSubmit(commitFiltersToUrl)()
                        }}
                      >
                        <X className="size-4" aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                )}
              />
            </div>

            {/* Sort Select */}
            <div className="space-y-1.5 lg:col-span-3">
              <Label htmlFor="admin-bookings-sort">Sort by</Label>
              <Controller
                name="sort"
                control={filterForm.control}
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(value) => {
                      if (!value) return
                      field.onChange(value as AdminBookingsSortOption)
                      void filterForm.handleSubmit(commitFiltersToUrl)()
                    }}
                  >
                    <SelectTrigger
                      id="admin-bookings-sort"
                      className="h-9 w-full focus-visible:border-emerald-600 focus-visible:ring-emerald-600/30"
                    >
                      <SelectValue>
                        {(value: string | null) =>
                          SORT_LABELS[
                            (value as AdminBookingsSortOption) || 'newest'
                          ] ?? 'Newest First'
                        }
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="newest">Newest First</SelectItem>
                      <SelectItem value="scheduled_asc">
                        Scheduled Date (Soonest)
                      </SelectItem>
                      <SelectItem value="scheduled_desc">
                        Scheduled Date (Latest)
                      </SelectItem>
                      <SelectItem value="oldest">Oldest First</SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Error State */}
      {errorMessage && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Unable to load customer bookings</AlertTitle>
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

      {/* All Customer Bookings Table */}
      <Card className="border-emerald-200/70 dark:border-emerald-800/50">
        <CardHeader className="border-b border-emerald-200/60 dark:border-emerald-800/40">
          <CardTitle>All Customer Bookings</CardTitle>
          <CardDescription>
            {isLoading
              ? 'Loading bookings...'
              : `Showing ${startItem}–${endItem} of ${meta.total} bookings`}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4 pt-2">
          {isLoading ? (
            <div className="space-y-3 py-2">
              {Array.from({ length: 6 }).map((_, index) => (
                <div
                  key={index}
                  className="grid grid-cols-1 gap-3 border-b border-border/60 pb-3 last:border-b-0 last:pb-0 sm:grid-cols-6 sm:items-center"
                >
                  <Skeleton className="h-4 w-16" />
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-28" />
                    <Skeleton className="h-3 w-36" />
                  </div>
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-16" />
                  </div>
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-5 w-20 rounded-full" />
                  <div className="flex gap-2 sm:justify-end">
                    <Skeleton className="h-8 w-24" />
                    <Skeleton className="h-8 w-28" />
                  </div>
                </div>
              ))}
            </div>
          ) : bookings.length === 0 && !errorMessage ? (
            <Card className="border-dashed border-emerald-200/80 bg-emerald-500/5 shadow-none dark:border-emerald-800/50">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <span className="mb-3 flex size-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                  <CalendarX2 className="size-6" aria-hidden="true" />
                </span>
                <h2 className="text-base font-semibold text-foreground">
                  No bookings match the selected filters
                </h2>
                <p className="mt-1 max-w-md text-sm text-muted-foreground">
                  Try selecting a different status tab, clearing the scheduled
                  date filter, or resetting your search keywords.
                </p>
                <Button
                  type="button"
                  className="mt-4 bg-emerald-600 text-white hover:bg-emerald-700"
                  onClick={handleResetFilters}
                >
                  <RotateCcw className="size-4" aria-hidden="true" />
                  Clear Filters
                </Button>
              </CardContent>
            </Card>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Booking ID</TableHead>
                    <TableHead>Customer</TableHead>
                    <TableHead>Service</TableHead>
                    <TableHead>Scheduled Date &amp; Time</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bookings.map((booking) => {
                    const badge = getStatusBadgeProps(booking.status)
                    const allowedNext = ALLOWED_STATUS_TRANSITIONS[booking.status]

                    return (
                      <TableRow key={booking.id}>
                        <TableCell className="font-mono text-xs font-medium text-muted-foreground">
                          #{booking.id}
                        </TableCell>
                        <TableCell>
                          <div className="space-y-0.5">
                            <p className="font-medium text-foreground">
                              {booking.customerName}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {booking.customerEmail || '—'}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="space-y-0.5">
                            <p className="font-medium text-foreground">
                              {booking.serviceTitle}
                            </p>
                            <p className="text-xs font-semibold text-emerald-700 tabular-nums dark:text-emerald-400">
                              {formatCurrency(booking.price)}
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
                              View Details
                            </Button>

                            {allowedNext.length === 0 ? (
                              <Button
                                type="button"
                                variant="secondary"
                                size="sm"
                                disabled
                                className="gap-1"
                              >
                                <Lock className="size-3" aria-hidden="true" />
                                Finalized
                              </Button>
                            ) : (
                              <DropdownMenu>
                                <DropdownMenuTrigger
                                  render={
                                    <Button
                                      type="button"
                                      size="sm"
                                      className="bg-emerald-600 text-white hover:bg-emerald-700"
                                    />
                                  }
                                >
                                  Update Status
                                  <ChevronDown
                                    className="size-3.5"
                                    aria-hidden="true"
                                  />
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end" className="w-52">
                                  <DropdownMenuGroup>
                                    <DropdownMenuLabel>
                                      Allowed transitions
                                    </DropdownMenuLabel>
                                    <DropdownMenuSeparator />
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
                                            openTransitionDialog(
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
                                  </DropdownMenuGroup>
                                </DropdownMenuContent>
                              </DropdownMenu>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    )
                  })}
                </TableBody>
              </Table>

              <Separator className="bg-emerald-200/60 dark:bg-emerald-800/40" />

              {/* Pagination Controls */}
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
                      htmlFor="admin-bookings-page-size"
                      className="text-xs text-muted-foreground"
                    >
                      Per page
                    </Label>
                    <Select
                      value={String(meta.limit)}
                      onValueChange={handlePageSizeChange}
                    >
                      <SelectTrigger
                        id="admin-bookings-page-size"
                        size="sm"
                        className="w-24 focus-visible:border-emerald-600 focus-visible:ring-emerald-600/30"
                      >
                        <SelectValue>
                          {(value: string | null) => `${value ?? '8'} / page`}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="5">5 / page</SelectItem>
                        <SelectItem value="8">8 / page</SelectItem>
                        <SelectItem value="12">12 / page</SelectItem>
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

      {/* Individual Booking Details Modal */}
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
                    className="border-emerald-200/70 bg-emerald-500/10 font-mono text-emerald-700 dark:border-emerald-800/50 dark:text-emerald-300"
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
                  {detailBooking.serviceCategory || 'Service Order'} ·{' '}
                  {formatCurrency(detailBooking.price)}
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

                {/* Customer Details */}
                <div className="rounded-lg border border-emerald-200/70 bg-emerald-500/5 p-3.5 dark:border-emerald-800/50">
                  <p className="mb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    Customer Details
                  </p>
                  <div className="grid gap-2 text-sm sm:grid-cols-2">
                    <div className="flex items-center gap-2">
                      <User
                        className="size-4 shrink-0 text-emerald-600"
                        aria-hidden="true"
                      />
                      <span className="font-medium text-foreground">
                        {detailBooking.customerName}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Mail
                        className="size-4 shrink-0 text-emerald-600"
                        aria-hidden="true"
                      />
                      <span className="truncate text-muted-foreground">
                        {detailBooking.customerEmail || 'No email'}
                      </span>
                    </div>
                  </div>
                  {detailBooking.customerId && (
                    <p className="mt-1.5 text-xs text-muted-foreground">
                      Customer ID: {detailBooking.customerId}
                    </p>
                  )}
                </div>

                {/* Schedule & Price */}
                <div className="grid gap-3 rounded-lg border p-3.5 sm:grid-cols-2">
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
                    <p className="text-xs text-muted-foreground">Order Amount</p>
                    <p className="text-lg font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
                      {formatCurrency(detailBooking.price)}
                    </p>
                  </div>
                </div>

                {/* Notes */}
                <div className="space-y-1">
                  <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    <FileText className="size-3.5" aria-hidden="true" />
                    <span>Booking Notes &amp; Instructions</span>
                  </p>
                  <p className="rounded-md border bg-muted/40 p-2.5 text-sm text-foreground">
                    {detailBooking.notes ||
                      'No customer instructions or notes recorded.'}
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

              <DialogFooter className="flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDetailBooking(null)}
                >
                  Close
                </Button>
                {ALLOWED_STATUS_TRANSITIONS[detailBooking.status].map(
                  (nextStatus) => {
                    const meta = getTransitionMeta(nextStatus)
                    return (
                      <Button
                        key={nextStatus}
                        type="button"
                        variant={meta.destructive ? 'destructive' : 'default'}
                        className={
                          meta.destructive
                            ? undefined
                            : 'bg-emerald-600 text-white hover:bg-emerald-700'
                        }
                        onClick={() =>
                          openTransitionDialog(detailBooking, nextStatus)
                        }
                      >
                        {meta.label}
                      </Button>
                    )
                  }
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Status Transition Confirmation Dialog */}
      <AlertDialog
        open={Boolean(pendingTransition)}
        onOpenChange={closeTransitionDialog}
      >
        <AlertDialogContent className="sm:max-w-md">
          {pendingTransition && (
            <form
              onSubmit={transitionForm.handleSubmit(handleConfirmTransition)}
              noValidate
              className="space-y-4"
            >
              <AlertDialogHeader>
                <AlertDialogTitle>
                  Confirm status change?
                </AlertDialogTitle>
                <AlertDialogDescription>
                  Update booking{' '}
                  <span className="font-mono font-medium text-foreground">
                    #{pendingTransition.booking.id}
                  </span>{' '}
                  ({pendingTransition.booking.serviceTitle}) for{' '}
                  <span className="font-medium text-foreground">
                    {pendingTransition.booking.customerName}
                  </span>{' '}
                  from{' '}
                  <span className="font-semibold text-foreground">
                    {pendingTransition.booking.status}
                  </span>{' '}
                  to{' '}
                  <span className="font-semibold text-foreground">
                    {pendingTransition.nextStatus}
                  </span>
                  .
                  {getTransitionMeta(pendingTransition.nextStatus)
                    .isPermanent &&
                    ' This status is final and the booking cannot be reopened afterward.'}
                </AlertDialogDescription>
              </AlertDialogHeader>

              {transitionError && (
                <Alert variant="destructive">
                  <AlertCircle aria-hidden="true" />
                  <AlertTitle>Status update failed</AlertTitle>
                  <AlertDescription>{transitionError}</AlertDescription>
                </Alert>
              )}

              <Controller
                name="reason"
                control={transitionForm.control}
                render={({ field, fieldState }) => (
                  <Field data-invalid={fieldState.invalid}>
                    <FieldLabel htmlFor="admin-status-note">
                      Admin note / reason (optional)
                    </FieldLabel>
                    <Textarea
                      {...field}
                      id="admin-status-note"
                      rows={3}
                      disabled={transitionForm.formState.isSubmitting}
                      placeholder="Add an optional internal or customer-facing note for this status update..."
                      aria-invalid={fieldState.invalid}
                      aria-describedby={
                        fieldState.invalid
                          ? 'admin-status-note-hint admin-status-note-error'
                          : 'admin-status-note-hint'
                      }
                      className="focus-visible:border-emerald-600 focus-visible:ring-emerald-600/30"
                    />
                    <FieldDescription id="admin-status-note-hint">
                      Optional ({(field.value ?? '').length}/300 characters)
                    </FieldDescription>
                    {fieldState.invalid && (
                      <FieldError
                        id="admin-status-note-error"
                        errors={[fieldState.error]}
                      />
                    )}
                  </Field>
                )}
              />

              <AlertDialogFooter>
                <AlertDialogCancel
                  disabled={transitionForm.formState.isSubmitting}
                >
                  Go Back
                </AlertDialogCancel>
                <Button
                  type="submit"
                  variant={
                    getTransitionMeta(pendingTransition.nextStatus).destructive
                      ? 'destructive'
                      : 'default'
                  }
                  className={
                    getTransitionMeta(pendingTransition.nextStatus).destructive
                      ? undefined
                      : 'bg-emerald-600 text-white hover:bg-emerald-700'
                  }
                  disabled={transitionForm.formState.isSubmitting}
                >
                  {transitionForm.formState.isSubmitting ? (
                    <>
                      <Loader2
                        className="size-4 animate-spin"
                        aria-hidden="true"
                      />
                      Updating...
                    </>
                  ) : (
                    `Confirm ${getTransitionMeta(pendingTransition.nextStatus).shortLabel}`
                  )}
                </Button>
              </AlertDialogFooter>
            </form>
          )}
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
