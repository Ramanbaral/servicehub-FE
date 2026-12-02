import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  AlertCircle,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  RefreshCw,
  RotateCcw,
  Search,
  SearchX,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'

import { CreateBookingModal } from '@/components/bookings/create-booking-modal'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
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
import { Switch } from '@/components/ui/switch'
import { getApiErrorMessage, isUnauthorizedError } from '@/lib/api'
import { fetchServices } from '@/lib/bookings'
import {
  type PaginatedServicesResponse,
  type Service,
  type ServiceSortOption,
  type ServicesFilterFormValues,
  type ServicesSearchParams,
  servicesFilterFormSchema,
  servicesSearchSchema,
} from '@/lib/schemas'

export const Route = createFileRoute('/_customer/services/')({
  validateSearch: servicesSearchSchema,
  component: ServicesListingPage,
})

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})

const SORT_LABELS: Record<ServiceSortOption, string> = {
  newest: 'Newest',
  price_asc: 'Price: Low to High',
  price_desc: 'Price: High to Low',
  name_asc: 'Name: A–Z',
}

function getSortOptionFromSearch(
  search: ServicesSearchParams
): ServiceSortOption {
  if (search.sortBy === 'price' && search.sortOrder === 'asc') {
    return 'price_asc'
  }
  if (search.sortBy === 'price' && search.sortOrder === 'desc') {
    return 'price_desc'
  }
  if (search.sortBy === 'title') {
    return 'name_asc'
  }
  return 'newest'
}

function getSortParamsFromOption(option: ServiceSortOption): {
  sortBy?: 'createdAt' | 'price' | 'title'
  sortOrder?: 'asc' | 'desc'
} {
  switch (option) {
    case 'price_asc':
      return { sortBy: 'price', sortOrder: 'asc' }
    case 'price_desc':
      return { sortBy: 'price', sortOrder: 'desc' }
    case 'name_asc':
      return { sortBy: 'title', sortOrder: 'asc' }
    case 'newest':
    default:
      return { sortBy: undefined, sortOrder: undefined }
  }
}

function toFormValues(search: ServicesSearchParams): ServicesFilterFormValues {
  return {
    search: search.search ?? '',
    category: search.category ?? 'all',
    minPrice:
      typeof search.minPrice === 'number' ? String(search.minPrice) : '',
    maxPrice:
      typeof search.maxPrice === 'number' ? String(search.maxPrice) : '',
    availableOnly: Boolean(search.availableOnly),
    sort: getSortOptionFromSearch(search),
  }
}

function ServicesListingPage() {
  const searchParams = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })

  const [data, setData] = useState<PaginatedServicesResponse | null>(null)
  const [knownCategories, setKnownCategories] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [selectedService, setSelectedService] = useState<Service | null>(null)

  const debounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const form = useForm<ServicesFilterFormValues>({
    resolver: zodResolver(servicesFilterFormSchema),
    defaultValues: toFormValues(searchParams),
    mode: 'onChange',
  })

  useEffect(() => {
    form.reset(toFormValues(searchParams))
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(
        'servicehub_last_services_search',
        JSON.stringify(searchParams)
      )
    }
  }, [searchParams, form])

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
    }
  }, [])

  const loadServices = useCallback(async () => {
    setIsLoading(true)
    setErrorMessage(null)
    try {
      const response = await fetchServices(searchParams)
      setData(response)
      if (response.categories && response.categories.length > 0) {
        setKnownCategories(response.categories)
      } else if (response.services.length > 0) {
        setKnownCategories((prev) => {
          const merged = new Set(prev)
          for (const item of response.services) {
            if (item.category) merged.add(item.category)
          }
          return Array.from(merged).sort((a, b) => a.localeCompare(b))
        })
      }
    } catch (error) {
      if (isUnauthorizedError(error)) {
        return
      }
      setErrorMessage(
        getApiErrorMessage(
          error,
          'Unable to load services right now. Please try again.'
        )
      )
    } finally {
      setIsLoading(false)
    }
  }, [searchParams])

  useEffect(() => {
    void loadServices()
  }, [loadServices])

  const commitFiltersToUrl = useCallback(
    (values: ServicesFilterFormValues) => {
      const { sortBy, sortOrder } = getSortParamsFromOption(values.sort)
      const trimmedSearch = values.search.trim()
      const minNum =
        values.minPrice.trim() !== '' ? Number(values.minPrice.trim()) : undefined
      const maxNum =
        values.maxPrice.trim() !== '' ? Number(values.maxPrice.trim()) : undefined

      void navigate({
        search: (prev) => ({
          search: trimmedSearch || undefined,
          category:
            values.category && values.category !== 'all'
              ? values.category
              : undefined,
          minPrice:
            typeof minNum === 'number' && !Number.isNaN(minNum)
              ? minNum
              : undefined,
          maxPrice:
            typeof maxNum === 'number' && !Number.isNaN(maxNum)
              ? maxNum
              : undefined,
          availableOnly: values.availableOnly ? true : undefined,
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

  const scheduleFilterCommit = useCallback(
    (delayMs = 300) => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current)
      }
      debounceTimerRef.current = setTimeout(() => {
        void form.handleSubmit(commitFiltersToUrl)()
      }, delayMs)
    },
    [form, commitFiltersToUrl]
  )

  function handleResetFilters() {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current)
    }
    const defaults: ServicesFilterFormValues = {
      search: '',
      category: 'all',
      minPrice: '',
      maxPrice: '',
      availableOnly: false,
      sort: 'newest',
    }
    form.reset(defaults)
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
        limit: parsedLimit === 6 ? undefined : parsedLimit,
      }),
    })
  }

  const hasActiveFilters = useMemo(() => {
    return Boolean(
      searchParams.search ||
        (searchParams.category && searchParams.category !== 'all') ||
        typeof searchParams.minPrice === 'number' ||
        typeof searchParams.maxPrice === 'number' ||
        searchParams.availableOnly ||
        searchParams.sortBy ||
        searchParams.sortOrder
    )
  }, [searchParams])

  const services = data?.services ?? []
  const meta = data?.meta ?? {
    total: 0,
    page: searchParams.page ?? 1,
    limit: searchParams.limit ?? 6,
    totalPages: 1,
  }

  const pageNumbers = useMemo(() => {
    return Array.from({ length: meta.totalPages }, (_, idx) => idx + 1)
  }, [meta.totalPages])

  const startItem =
    meta.total === 0 ? 0 : (meta.page - 1) * meta.limit + 1
  const endItem = Math.min(meta.page * meta.limit, meta.total)

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-foreground sm:text-3xl">
              Explore Services
            </h1>
            <Badge
              variant="outline"
              className="border-emerald-200/70 bg-emerald-500/10 text-emerald-700 dark:border-emerald-800/50 dark:text-emerald-300"
            >
              <Sparkles className="size-3" aria-hidden="true" />
              {isLoading
                ? 'Loading...'
                : `${meta.total} ${meta.total === 1 ? 'service' : 'services'}`}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Browse available home &amp; maintenance services, filter by budget
            or category, and book in seconds.
          </p>
        </div>
      </div>

      {/* Search, Filter & Sort Bar */}
      <Card className="border-emerald-200/70 shadow-sm dark:border-emerald-800/50">
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
                <SlidersHorizontal className="size-4" aria-hidden="true" />
              </span>
              <div>
                <CardTitle className="text-base">Filter &amp; Sort</CardTitle>
                <CardDescription>
                  Refine services by keyword, category, price range, or
                  availability
                </CardDescription>
              </div>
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
                Reset Filters
              </Button>
            )}
          </div>
        </CardHeader>

        <CardContent>
          <form
            onSubmit={form.handleSubmit(commitFiltersToUrl)}
            noValidate
            className="space-y-4"
          >
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12">
              {/* Search */}
              <div className="space-y-1.5 lg:col-span-4">
                <Label htmlFor="services-search">Search services</Label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Controller
                    name="search"
                    control={form.control}
                    render={({ field }) => (
                      <Input
                        {...field}
                        id="services-search"
                        type="search"
                        placeholder="Search by service name or keyword..."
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

              {/* Category */}
              <div className="space-y-1.5 lg:col-span-3">
                <Label htmlFor="services-category">Category</Label>
                <Controller
                  name="category"
                  control={form.control}
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(value) => {
                        const nextValue = value ?? 'all'
                        field.onChange(nextValue)
                        void form.handleSubmit(commitFiltersToUrl)()
                      }}
                    >
                      <SelectTrigger
                        id="services-category"
                        className="h-9 w-full focus-visible:border-emerald-600 focus-visible:ring-emerald-600/30"
                      >
                        <SelectValue placeholder="All Categories">
                          {(value: string | null) =>
                            !value || value === 'all'
                              ? 'All Categories'
                              : value
                          }
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="all">All Categories</SelectItem>
                        {knownCategories.map((category) => (
                          <SelectItem key={category} value={category}>
                            {category}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              {/* Min Price */}
              <div className="space-y-1.5 lg:col-span-2">
                <Label htmlFor="services-min-price">Min Price ($)</Label>
                <Controller
                  name="minPrice"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <>
                      <Input
                        {...field}
                        id="services-min-price"
                        type="number"
                        min={0}
                        step="1"
                        inputMode="numeric"
                        placeholder="0"
                        aria-invalid={fieldState.invalid}
                        className="h-9 focus-visible:border-emerald-600 focus-visible:ring-emerald-600/30"
                        onChange={(e) => {
                          field.onChange(e)
                          scheduleFilterCommit(400)
                        }}
                      />
                      {fieldState.error?.message && (
                        <p className="text-xs text-destructive" role="alert">
                          {fieldState.error.message}
                        </p>
                      )}
                    </>
                  )}
                />
              </div>

              {/* Max Price */}
              <div className="space-y-1.5 lg:col-span-2">
                <Label htmlFor="services-max-price">Max Price ($)</Label>
                <Controller
                  name="maxPrice"
                  control={form.control}
                  render={({ field, fieldState }) => (
                    <>
                      <Input
                        {...field}
                        id="services-max-price"
                        type="number"
                        min={0}
                        step="1"
                        inputMode="numeric"
                        placeholder="Any"
                        aria-invalid={fieldState.invalid}
                        className="h-9 focus-visible:border-emerald-600 focus-visible:ring-emerald-600/30"
                        onChange={(e) => {
                          field.onChange(e)
                          scheduleFilterCommit(400)
                        }}
                      />
                      {fieldState.error?.message && (
                        <p className="text-xs text-destructive" role="alert">
                          {fieldState.error.message}
                        </p>
                      )}
                    </>
                  )}
                />
              </div>

              {/* Submit button for keyboard users / explicit apply */}
              <div className="flex items-end lg:col-span-1">
                <Button
                  type="submit"
                  className="h-9 w-full bg-emerald-600 text-white hover:bg-emerald-700"
                >
                  Apply
                </Button>
              </div>
            </div>

            <Separator className="bg-emerald-200/60 dark:bg-emerald-800/40" />

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5">
                <Controller
                  name="availableOnly"
                  control={form.control}
                  render={({ field }) => (
                    <Switch
                      id="services-available-only"
                      checked={field.value}
                      className="data-checked:bg-emerald-600"
                      onCheckedChange={(checked) => {
                        field.onChange(checked)
                        void form.handleSubmit(commitFiltersToUrl)()
                      }}
                    />
                  )}
                />
                <Label
                  htmlFor="services-available-only"
                  className="cursor-pointer font-normal"
                >
                  Available services only
                </Label>
              </div>

              <div className="flex items-center gap-2">
                <Label
                  htmlFor="services-sort"
                  className="shrink-0 text-muted-foreground"
                >
                  Sort by
                </Label>
                <Controller
                  name="sort"
                  control={form.control}
                  render={({ field }) => (
                    <Select
                      value={field.value}
                      onValueChange={(value) => {
                        if (!value) return
                        field.onChange(value as ServiceSortOption)
                        void form.handleSubmit(commitFiltersToUrl)()
                      }}
                    >
                      <SelectTrigger
                        id="services-sort"
                        className="h-9 w-48 focus-visible:border-emerald-600 focus-visible:ring-emerald-600/30"
                      >
                        <SelectValue>
                          {(value: string | null) =>
                            SORT_LABELS[
                              (value as ServiceSortOption) || 'newest'
                            ] ?? 'Newest'
                          }
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="newest">Newest</SelectItem>
                        <SelectItem value="price_asc">
                          Price: Low to High
                        </SelectItem>
                        <SelectItem value="price_desc">
                          Price: High to Low
                        </SelectItem>
                        <SelectItem value="name_asc">Name: A–Z</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Error State */}
      {errorMessage && (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Failed to load services</AlertTitle>
          <AlertDescription className="flex flex-wrap items-center justify-between gap-3">
            <span>{errorMessage}</span>
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => void loadServices()}
            >
              <RefreshCw className="size-3.5" aria-hidden="true" />
              Retry
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Loading State: 6-Card Skeleton Grid */}
      {isLoading ? (
        <section
          aria-label="Loading services"
          className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
        >
          {Array.from({ length: 6 }).map((_, index) => (
            <Card
              key={index}
              className="flex flex-col justify-between border-emerald-200/70 dark:border-emerald-800/50"
            >
              <CardHeader className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <Skeleton className="h-5 w-20 rounded-full" />
                  <Skeleton className="h-5 w-20 rounded-full" />
                </div>
                <Skeleton className="h-6 w-3/4" />
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="space-y-1.5">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-5/6" />
                </div>
                <Skeleton className="h-7 w-24" />
              </CardContent>
              <CardFooter className="grid grid-cols-2 gap-2.5">
                <Skeleton className="h-9 w-full" />
                <Skeleton className="h-9 w-full" />
              </CardFooter>
            </Card>
          ))}
        </section>
      ) : services.length === 0 && !errorMessage ? (
        /* Empty State */
        <Card className="border-dashed border-emerald-200/80 bg-emerald-500/5 dark:border-emerald-800/50">
          <CardContent className="flex flex-col items-center justify-center py-14 text-center">
            <span className="mb-3 flex size-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-600">
              <SearchX className="size-6" aria-hidden="true" />
            </span>
            <h2 className="text-lg font-semibold text-foreground">
              No services match your filters
            </h2>
            <p className="mt-1 max-w-md text-sm text-muted-foreground">
              Try broadening your search keywords, adjusting your price range, or
              clearing active category filters.
            </p>
            <Button
              type="button"
              className="mt-5 bg-emerald-600 text-white hover:bg-emerald-700"
              onClick={handleResetFilters}
            >
              <RotateCcw className="size-4" aria-hidden="true" />
              Reset Filters
            </Button>
          </CardContent>
        </Card>
      ) : (
        /* Responsive Service Grid */
        <>
          <section
            aria-label="Service results"
            className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3"
          >
            {services.map((service) => (
              <Card
                key={service.id}
                className="flex flex-col justify-between border-emerald-200/70 transition-colors hover:border-emerald-400/60 dark:border-emerald-800/50 dark:hover:border-emerald-500/50"
              >
                <CardHeader className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge
                      variant="outline"
                      className="border-emerald-200/70 bg-emerald-500/10 text-emerald-700 dark:border-emerald-800/50 dark:text-emerald-300"
                    >
                      {service.category || 'General'}
                    </Badge>
                    {service.isAvailable ? (
                      <Badge
                        variant="outline"
                        className="border-emerald-200/70 bg-emerald-500/10 text-emerald-700 dark:border-emerald-800/50 dark:text-emerald-300"
                      >
                        Available
                      </Badge>
                    ) : (
                      <Badge variant="secondary">Unavailable</Badge>
                    )}
                  </div>
                  <CardTitle className="text-lg leading-snug">
                    {service.title}
                  </CardTitle>
                </CardHeader>

                <CardContent className="flex-1 space-y-4">
                  <CardDescription className="line-clamp-3 min-h-[3.75rem] text-sm leading-relaxed">
                    {service.description ||
                      'Professional on-demand service delivered by vetted specialists.'}
                  </CardDescription>

                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-2xl font-bold tracking-tight text-emerald-700 tabular-nums dark:text-emerald-400">
                      {currencyFormatter.format(service.price)}
                    </span>
                    {typeof service.durationMinutes === 'number' && (
                      <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="size-3.5" aria-hidden="true" />
                        <span>~{service.durationMinutes} min</span>
                      </span>
                    )}
                  </div>
                </CardContent>

                <CardFooter className="grid grid-cols-2 gap-2.5">
                  <Button
                    variant="outline"
                    className="w-full border-emerald-200/70 hover:bg-emerald-500/10 hover:text-emerald-700 dark:border-emerald-800/50 dark:hover:text-emerald-300"
                    nativeButton={false}
                    render={
                      <Link
                        to="/services/$serviceId"
                        params={{ serviceId: service.id }}
                      />
                    }
                  >
                    View Details
                  </Button>
                  {service.isAvailable ? (
                    <Button
                      type="button"
                      className="w-full bg-emerald-600 text-white hover:bg-emerald-700"
                      onClick={() => setSelectedService(service)}
                    >
                      Book Now
                      <ArrowRight className="size-4" aria-hidden="true" />
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      disabled
                      className="w-full bg-emerald-600 text-white"
                    >
                      Book Now
                    </Button>
                  )}
                </CardFooter>
              </Card>
            ))}
          </section>

          {/* Pagination Bar */}
          <Card className="border-emerald-200/70 dark:border-emerald-800/50">
            <CardContent className="flex flex-col items-center justify-between gap-4 py-1 sm:flex-row">
              <p className="text-sm text-muted-foreground">
                Showing <span className="font-medium text-foreground">{startItem}</span>
                –<span className="font-medium text-foreground">{endItem}</span> of{' '}
                <span className="font-medium text-foreground">{meta.total}</span>{' '}
                services
              </p>

              <div className="flex flex-wrap items-center justify-center gap-3">
                <div className="flex items-center gap-2">
                  <Label
                    htmlFor="services-page-size"
                    className="text-xs text-muted-foreground"
                  >
                    Per page
                  </Label>
                  <Select
                    value={String(meta.limit)}
                    onValueChange={handlePageSizeChange}
                  >
                    <SelectTrigger
                      id="services-page-size"
                      size="sm"
                      className="w-24 focus-visible:border-emerald-600 focus-visible:ring-emerald-600/30"
                    >
                      <SelectValue>
                        {(value: string | null) => `${value ?? '6'} / page`}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="6">6 / page</SelectItem>
                      <SelectItem value="9">9 / page</SelectItem>
                      <SelectItem value="12">12 / page</SelectItem>
                      <SelectItem value="24">24 / page</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <Separator orientation="vertical" className="hidden h-5 sm:block" />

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

                  {pageNumbers.map((pageNumber) => {
                    const isCurrent = pageNumber === meta.page
                    return (
                      <Button
                        key={pageNumber}
                        type="button"
                        size="sm"
                        variant={isCurrent ? 'default' : 'outline'}
                        aria-current={isCurrent ? 'page' : undefined}
                        className={
                          isCurrent
                            ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                            : 'border-emerald-200/70 hover:bg-emerald-500/10 hover:text-emerald-700 dark:border-emerald-800/50 dark:hover:text-emerald-300'
                        }
                        onClick={() => handlePageChange(pageNumber)}
                      >
                        {pageNumber}
                      </Button>
                    )
                  })}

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
            </CardContent>
          </Card>
        </>
      )}

      <CreateBookingModal
        service={selectedService}
        open={Boolean(selectedService)}
        onOpenChange={(open) => {
          if (!open) setSelectedService(null)
        }}
      />
    </div>
  )
}

