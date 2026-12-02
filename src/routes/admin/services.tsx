import { useCallback, useEffect, useRef, useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { createFileRoute, useNavigate } from '@tanstack/react-router'
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  MoreHorizontal,
  Pencil,
  Plus,
  Power,
  PowerOff,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  Wrench,
} from 'lucide-react'
import { Controller, useForm } from 'react-hook-form'
import toast from 'react-hot-toast'

import { ServiceFormDialog } from '@/components/admin/service-form-dialog'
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
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  deleteAdminService,
  fetchAdminServicesPage,
  toggleAdminServiceActive,
} from '@/lib/admin'
import { getApiErrorMessage, isUnauthorizedError } from '@/lib/api'
import { formatCurrency } from '@/lib/format'
import {
  type AdminServicesFilterFormValues,
  type AdminServicesSearchParams,
  type AdminServicesStatusFilter,
  type PaginatedServicesResponse,
  type Service,
  type ServiceSortOption,
  adminServicesFilterFormSchema,
  adminServicesSearchSchema,
} from '@/lib/schemas'

export const Route = createFileRoute('/admin/services')({
  validateSearch: adminServicesSearchSchema,
  component: AdminServicesPage,
})

const STATUS_LABELS: Record<AdminServicesStatusFilter, string> = {
  all: 'All Services',
  active: 'Active Only',
  inactive: 'Deactivated Only',
}

const SORT_LABELS: Record<ServiceSortOption, string> = {
  newest: 'Newest',
  price_asc: 'Price: Low to High',
  price_desc: 'Price: High to Low',
  name_asc: 'Name: A–Z',
}

function getSortOptionFromSearch(
  search: AdminServicesSearchParams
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

function toFilterFormValues(
  search: AdminServicesSearchParams
): AdminServicesFilterFormValues {
  return {
    search: search.search ?? '',
    category: search.category ?? 'all',
    status: search.status ?? 'all',
    sort: getSortOptionFromSearch(search),
  }
}

function formatUpdatedDate(isoDate: string): string {
  if (!isoDate) return '—'
  const parsed = new Date(isoDate)
  if (Number.isNaN(parsed.getTime())) return '—'
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed)
}

function AdminServicesPage() {
  const searchParams = Route.useSearch()
  const navigate = useNavigate({ from: Route.fullPath })

  const [data, setData] = useState<PaginatedServicesResponse | null>(null)
  const [knownCategories, setKnownCategories] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const [togglingServiceId, setTogglingServiceId] = useState<string | null>(
    null
  )

  const [formDialogState, setFormDialogState] = useState<{
    open: boolean
    mode: 'create' | 'edit'
    service: Service | null
  }>({
    open: false,
    mode: 'create',
    service: null,
  })

  const [serviceToDelete, setServiceToDelete] = useState<Service | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const filterForm = useForm<AdminServicesFilterFormValues>({
    resolver: zodResolver(adminServicesFilterFormSchema),
    defaultValues: toFilterFormValues(searchParams),
    mode: 'onChange',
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

  const loadServices = useCallback(async () => {
    setIsLoading(true)
    setErrorMessage(null)
    try {
      const response = await fetchAdminServicesPage(searchParams)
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
          'Unable to load services catalog. Please try again.'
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
    (values: AdminServicesFilterFormValues) => {
      const { sortBy, sortOrder } = getSortParamsFromOption(values.sort)
      const trimmedSearch = values.search.trim()
      void navigate({
        search: (prev) => ({
          search: trimmedSearch || undefined,
          category:
            values.category && values.category !== 'all'
              ? values.category
              : undefined,
          status:
            values.status && values.status !== 'all'
              ? values.status
              : undefined,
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

  function handleResetFilters() {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current)
    }
    filterForm.reset({
      search: '',
      category: 'all',
      status: 'all',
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

  async function handleToggleActive(service: Service) {
    setTogglingServiceId(service.id)
    try {
      const updated = await toggleAdminServiceActive(service.id)
      toast.success(
        `"${updated.title}" is now ${updated.isActive ? 'active' : 'deactivated'}.`
      )
      await loadServices()
    } catch (error) {
      if (isUnauthorizedError(error)) {
        return
      }
      toast.error(
        getApiErrorMessage(
          error,
          'Could not update service status. Please try again.'
        )
      )
    } finally {
      setTogglingServiceId(null)
    }
  }

  async function handleConfirmDelete() {
    if (!serviceToDelete) return
    setIsDeleting(true)
    setDeleteError(null)
    try {
      await deleteAdminService(serviceToDelete.id)
      const deletedTitle = serviceToDelete.title
      setServiceToDelete(null)
      toast.success(`Service "${deletedTitle}" has been deleted.`)
      await loadServices()
    } catch (error) {
      if (isUnauthorizedError(error)) {
        setServiceToDelete(null)
        return
      }
      setDeleteError(
        getApiErrorMessage(
          error,
          'Failed to delete service. If customer bookings reference it, consider deactivating it instead.'
        )
      )
    } finally {
      setIsDeleting(false)
    }
  }

  const services = data?.services ?? []
  const meta = data?.meta ?? {
    total: 0,
    page: searchParams.page ?? 1,
    limit: searchParams.limit ?? 8,
    totalPages: 1,
  }

  const hasActiveFilters = Boolean(
    searchParams.search ||
      (searchParams.category && searchParams.category !== 'all') ||
      (searchParams.status && searchParams.status !== 'all') ||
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
              Service Management
            </h1>
            <Badge
              variant="outline"
              className="border-emerald-200/70 bg-emerald-500/10 text-emerald-700 dark:border-emerald-800/50 dark:text-emerald-300"
            >
              {isLoading
                ? 'Loading...'
                : `${meta.total} ${meta.total === 1 ? 'service' : 'services'}`}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Create, update pricing, toggle availability, and manage your service
            catalog.
          </p>
        </div>

        <Button
          type="button"
          className="bg-emerald-600 text-white hover:bg-emerald-700"
          onClick={() =>
            setFormDialogState({
              open: true,
              mode: 'create',
              service: null,
            })
          }
        >
          <Plus className="size-4" aria-hidden="true" />
          + Add New Service
        </Button>
      </div>

      {/* Search, Filter & Sort Toolbar */}
      <Card className="border-emerald-200/70 shadow-sm dark:border-emerald-800/50">
        <CardHeader className="pb-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">Search &amp; Filters</CardTitle>
              <CardDescription>
                View active and deactivated offerings across your catalog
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

        <CardContent>
          <form
            onSubmit={filterForm.handleSubmit(commitFiltersToUrl)}
            noValidate
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-12"
          >
            {/* Search */}
            <div className="space-y-1.5 lg:col-span-4">
              <Label htmlFor="admin-services-search">Search catalog</Label>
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
                      id="admin-services-search"
                      type="search"
                      placeholder="Search by title or description..."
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
              <Label htmlFor="admin-services-category">Category</Label>
              <Controller
                name="category"
                control={filterForm.control}
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(value) => {
                      const nextValue = value ?? 'all'
                      field.onChange(nextValue)
                      void filterForm.handleSubmit(commitFiltersToUrl)()
                    }}
                  >
                    <SelectTrigger
                      id="admin-services-category"
                      className="h-9 w-full focus-visible:border-emerald-600 focus-visible:ring-emerald-600/30"
                    >
                      <SelectValue placeholder="All Categories">
                        {(value: string | null) =>
                          !value || value === 'all' ? 'All Categories' : value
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

            {/* Availability Status */}
            <div className="space-y-1.5 lg:col-span-2">
              <Label htmlFor="admin-services-status">Availability</Label>
              <Controller
                name="status"
                control={filterForm.control}
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(value) => {
                      if (!value) return
                      field.onChange(value as AdminServicesStatusFilter)
                      void filterForm.handleSubmit(commitFiltersToUrl)()
                    }}
                  >
                    <SelectTrigger
                      id="admin-services-status"
                      className="h-9 w-full focus-visible:border-emerald-600 focus-visible:ring-emerald-600/30"
                    >
                      <SelectValue>
                        {(value: string | null) =>
                          STATUS_LABELS[
                            (value as AdminServicesStatusFilter) || 'all'
                          ] ?? 'All Services'
                        }
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Services</SelectItem>
                      <SelectItem value="active">Active Only</SelectItem>
                      <SelectItem value="inactive">
                        Deactivated Only
                      </SelectItem>
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            {/* Sort */}
            <div className="space-y-1.5 lg:col-span-3">
              <Label htmlFor="admin-services-sort">Sort by</Label>
              <Controller
                name="sort"
                control={filterForm.control}
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={(value) => {
                      if (!value) return
                      field.onChange(value as ServiceSortOption)
                      void filterForm.handleSubmit(commitFiltersToUrl)()
                    }}
                  >
                    <SelectTrigger
                      id="admin-services-sort"
                      className="h-9 w-full focus-visible:border-emerald-600 focus-visible:ring-emerald-600/30"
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

      {/* Services Catalog Table */}
      <Card className="border-emerald-200/70 dark:border-emerald-800/50">
        <CardHeader className="border-b border-emerald-200/60 dark:border-emerald-800/40">
          <CardTitle>Services Catalog</CardTitle>
          <CardDescription>
            {isLoading
              ? 'Loading catalog...'
              : `Showing ${startItem}–${endItem} of ${meta.total} services`}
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
                  <div className="space-y-1.5 sm:col-span-2">
                    <Skeleton className="h-4 w-44" />
                    <Skeleton className="h-3 w-64" />
                  </div>
                  <Skeleton className="h-5 w-20 rounded-full" />
                  <Skeleton className="h-4 w-16" />
                  <Skeleton className="h-5 w-24 rounded-full" />
                  <div className="flex sm:justify-end">
                    <Skeleton className="h-8 w-8 rounded-md" />
                  </div>
                </div>
              ))}
            </div>
          ) : services.length === 0 && !errorMessage ? (
            <Card className="border-dashed border-emerald-200/80 bg-emerald-500/5 shadow-none dark:border-emerald-800/50">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <span className="mb-3 flex size-12 items-center justify-center rounded-xl bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                  <Wrench className="size-6" aria-hidden="true" />
                </span>
                <h2 className="text-base font-semibold text-foreground">
                  No services found
                </h2>
                <p className="mt-1 max-w-md text-sm text-muted-foreground">
                  {hasActiveFilters
                    ? 'No services matched your active search or filter criteria.'
                    : 'Your service catalog is empty. Create your first service to start accepting bookings.'}
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                  {hasActiveFilters && (
                    <Button
                      type="button"
                      variant="outline"
                      className="border-emerald-200/70 hover:bg-emerald-500/10 hover:text-emerald-700 dark:border-emerald-800/50 dark:hover:text-emerald-300"
                      onClick={handleResetFilters}
                    >
                      <RotateCcw className="size-4" aria-hidden="true" />
                      Reset Filters
                    </Button>
                  )}
                  <Button
                    type="button"
                    className="bg-emerald-600 text-white hover:bg-emerald-700"
                    onClick={() =>
                      setFormDialogState({
                        open: true,
                        mode: 'create',
                        service: null,
                      })
                    }
                  >
                    <Plus className="size-4" aria-hidden="true" />
                    + Create First Service
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Service</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Availability</TableHead>
                    <TableHead>Updated</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {services.map((service) => {
                    const isToggling = togglingServiceId === service.id
                    return (
                      <TableRow key={service.id}>
                        <TableCell className="max-w-xs">
                          <div className="space-y-0.5">
                            <p className="truncate font-medium text-foreground">
                              {service.title}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {service.description || 'No description provided'}
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className="border-emerald-200/70 bg-emerald-500/10 text-emerald-700 dark:border-emerald-800/50 dark:text-emerald-300"
                          >
                            {service.category || 'General'}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-semibold tabular-nums">
                          {formatCurrency(service.price)}
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-wrap items-center gap-2">
                            <Switch
                              aria-label={`Toggle active status for ${service.title}`}
                              checked={service.isActive}
                              disabled={isToggling}
                              className="data-checked:bg-emerald-600"
                              onCheckedChange={() =>
                                void handleToggleActive(service)
                              }
                            />
                            {service.isActive ? (
                              <Badge
                                variant="outline"
                                className="border-emerald-300/60 bg-emerald-500/15 text-emerald-700 dark:border-emerald-700/50 dark:text-emerald-300"
                              >
                                Active
                              </Badge>
                            ) : (
                              <Badge variant="secondary">Inactive</Badge>
                            )}
                            {service.isActive && !service.isAvailable && (
                              <Badge variant="outline" className="text-xs">
                                Unavailable
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {formatUpdatedDate(
                            service.updatedAt || service.createdAt
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger
                              render={
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={`Actions for ${service.title}`}
                                  disabled={isToggling}
                                  className="hover:bg-emerald-500/10 hover:text-emerald-700 dark:hover:text-emerald-300"
                                />
                              }
                            >
                              {isToggling ? (
                                <Loader2
                                  className="size-4 animate-spin"
                                  aria-hidden="true"
                                />
                              ) : (
                                <MoreHorizontal
                                  className="size-4"
                                  aria-hidden="true"
                                />
                              )}
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-52">
                              <DropdownMenuItem
                                onClick={() =>
                                  setFormDialogState({
                                    open: true,
                                    mode: 'edit',
                                    service,
                                  })
                                }
                              >
                                <Pencil aria-hidden="true" />
                                <span>Edit Details &amp; Pricing</span>
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => void handleToggleActive(service)}
                              >
                                {service.isActive ? (
                                  <>
                                    <PowerOff aria-hidden="true" />
                                    <span>Deactivate</span>
                                  </>
                                ) : (
                                  <>
                                    <Power aria-hidden="true" />
                                    <span>Activate</span>
                                  </>
                                )}
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                variant="destructive"
                                onClick={() => {
                                  setDeleteError(null)
                                  setServiceToDelete(service)
                                }}
                              >
                                <Trash2 aria-hidden="true" />
                                <span>Delete Service</span>
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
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
                      htmlFor="admin-services-page-size"
                      className="text-xs text-muted-foreground"
                    >
                      Per page
                    </Label>
                    <Select
                      value={String(meta.limit)}
                      onValueChange={handlePageSizeChange}
                    >
                      <SelectTrigger
                        id="admin-services-page-size"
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

      {/* Unified Create & Edit Service Dialog */}
      <ServiceFormDialog
        mode={formDialogState.mode}
        service={formDialogState.service}
        existingCategories={knownCategories}
        open={formDialogState.open}
        onOpenChange={(open) =>
          setFormDialogState((prev) => ({
            ...prev,
            open,
            ...(open ? {} : { service: null }),
          }))
        }
        onSuccess={loadServices}
      />

      {/* Delete Service Confirmation AlertDialog */}
      <AlertDialog
        open={Boolean(serviceToDelete)}
        onOpenChange={(open) => {
          if (!open && !isDeleting) {
            setServiceToDelete(null)
            setDeleteError(null)
          }
        }}
      >
        <AlertDialogContent className="sm:max-w-md">
          {serviceToDelete && (
            <>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete service?</AlertDialogTitle>
                <AlertDialogDescription>
                  Deleting &ldquo;{serviceToDelete.title}&rdquo; is permanent
                  and cannot be undone. If existing customer bookings reference
                  this service, consider deactivating it instead so order
                  history remains intact.
                </AlertDialogDescription>
              </AlertDialogHeader>

              {deleteError && (
                <Alert variant="destructive">
                  <AlertCircle aria-hidden="true" />
                  <AlertTitle>Cannot delete service</AlertTitle>
                  <AlertDescription>{deleteError}</AlertDescription>
                </Alert>
              )}

              <AlertDialogFooter>
                <AlertDialogCancel disabled={isDeleting}>
                  Cancel
                </AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  disabled={isDeleting}
                  onClick={() => void handleConfirmDelete()}
                >
                  {isDeleting ? (
                    <>
                      <Loader2
                        className="size-4 animate-spin"
                        aria-hidden="true"
                      />
                      Deleting...
                    </>
                  ) : (
                    'Delete Service'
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
