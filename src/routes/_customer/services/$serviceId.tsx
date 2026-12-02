import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarClock,
  CheckCircle2,
  Clock,
  Compass,
  RefreshCw,
  ShieldCheck,
  Tag,
} from 'lucide-react'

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
import { Separator } from '@/components/ui/separator'
import { Skeleton } from '@/components/ui/skeleton'
import { getApiErrorMessage, isUnauthorizedError } from '@/lib/api'
import { fetchServiceById } from '@/lib/bookings'
import {
  type Service,
  type ServicesSearchParams,
  servicesSearchSchema,
} from '@/lib/schemas'

export const Route = createFileRoute('/_customer/services/$serviceId')({
  component: ServiceDetailsPage,
})

const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
})

function formatLastUpdated(isoDate: string): string {
  if (!isoDate) return 'Recently updated'
  const parsed = new Date(isoDate)
  if (Number.isNaN(parsed.getTime())) return 'Recently updated'
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed)
}

function ServiceDetailsPage() {
  const { serviceId } = Route.useParams()
  const [service, setService] = useState<Service | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [bookingModalOpen, setBookingModalOpen] = useState(false)

  const savedServicesSearch = useMemo<ServicesSearchParams>(() => {
    if (typeof window === 'undefined') return {}
    try {
      const raw = window.sessionStorage.getItem(
        'servicehub_last_services_search'
      )
      if (!raw) return {}
      const parsed = servicesSearchSchema.safeParse(JSON.parse(raw))
      return parsed.success ? parsed.data : {}
    } catch {
      return {}
    }
  }, [])

  const loadService = useCallback(async () => {
    setIsLoading(true)
    setErrorMessage(null)
    setNotFound(false)

    try {
      const result = await fetchServiceById(serviceId)
      if (!result) {
        setService(null)
        setNotFound(true)
        return
      }
      setService(result)
    } catch (error) {
      if (isUnauthorizedError(error)) {
        return
      }
      setService(null)
      setErrorMessage(
        getApiErrorMessage(
          error,
          'Unable to load service details. Please try again.'
        )
      )
    } finally {
      setIsLoading(false)
    }
  }, [serviceId])

  useEffect(() => {
    void loadService()
  }, [loadService])

  const descriptionParagraphs = useMemo(() => {
    if (!service?.description) {
      return [
        'Professional on-demand service delivered by vetted specialists with transparent pricing and quality assurance.',
      ]
    }
    return service.description
      .split(/\n{2,}/)
      .map((p) => p.trim())
      .filter(Boolean)
  }, [service?.description])

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-9 w-40" />

        <div className="grid gap-6 lg:grid-cols-3 lg:items-start">
          <Card className="border-emerald-200/70 lg:col-span-2 dark:border-emerald-800/50">
            <CardHeader className="space-y-3">
              <div className="flex items-center gap-2">
                <Skeleton className="h-5 w-24 rounded-full" />
                <Skeleton className="h-5 w-24 rounded-full" />
              </div>
              <Skeleton className="h-8 w-2/3" />
              <Skeleton className="h-4 w-32" />
            </CardHeader>
            <Separator className="bg-emerald-200/60 dark:bg-emerald-800/40" />
            <CardContent className="space-y-6 pt-2">
              <div className="space-y-2.5">
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-4/5" />
              </div>
              <Separator className="bg-emerald-200/60 dark:bg-emerald-800/40" />
              <div className="grid gap-4 sm:grid-cols-3">
                <Skeleton className="h-14 w-full rounded-lg" />
                <Skeleton className="h-14 w-full rounded-lg" />
                <Skeleton className="h-14 w-full rounded-lg" />
              </div>
            </CardContent>
          </Card>

          <Card className="border-emerald-200/70 border-t-4 border-t-emerald-600 dark:border-emerald-800/50 dark:border-t-emerald-500">
            <CardHeader className="space-y-2">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-9 w-32" />
              <Skeleton className="h-4 w-40" />
            </CardHeader>
            <Separator className="bg-emerald-200/60 dark:bg-emerald-800/40" />
            <CardContent className="space-y-3 pt-2">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-5/6" />
              <Skeleton className="h-4 w-4/5" />
            </CardContent>
            <CardFooter>
              <Skeleton className="h-11 w-full" />
            </CardFooter>
          </Card>
        </div>
      </div>
    )
  }

  if (notFound || errorMessage || !service) {
    return (
      <div className="space-y-6">
        <div>
          <Button
            variant="ghost"
            className="gap-1.5 text-muted-foreground hover:bg-emerald-500/10 hover:text-emerald-700 dark:hover:text-emerald-300"
            nativeButton={false}
            render={<Link to="/services" search={savedServicesSearch} />}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to Services
          </Button>
        </div>

        <Card className="border-emerald-200/70 dark:border-emerald-800/50">
          <CardContent className="space-y-4 py-6">
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertTitle>
                {notFound ? 'Service not found' : 'Unable to load service'}
              </AlertTitle>
              <AlertDescription>
                {notFound
                  ? `We couldn't find a service with ID "${serviceId}". It may have been removed or is no longer listed.`
                  : errorMessage || 'An unexpected error occurred.'}
              </AlertDescription>
            </Alert>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                className="bg-emerald-600 text-white hover:bg-emerald-700"
                nativeButton={false}
                render={<Link to="/services" search={savedServicesSearch} />}
              >
                <Compass className="size-4" aria-hidden="true" />
                Browse Available Services
              </Button>
              {!notFound && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => void loadService()}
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

  return (
    <div className="space-y-6">
      {/* Top Navigation Bar */}
      <div>
        <Button
          variant="ghost"
          className="gap-1.5 text-muted-foreground hover:bg-emerald-500/10 hover:text-emerald-700 dark:hover:text-emerald-300"
          nativeButton={false}
          render={<Link to="/services" search={savedServicesSearch} />}
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Services
        </Button>
      </div>

      {/* Main 2-Column Layout */}
      <div className="grid gap-6 lg:grid-cols-3 lg:items-start">
        {/* Left Column (2/3): Service Overview Card */}
        <Card className="border-emerald-200/70 lg:col-span-2 dark:border-emerald-800/50">
          <CardHeader className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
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
                <Badge variant="destructive">Currently Unavailable</Badge>
              )}
            </div>

            <CardTitle className="text-2xl font-semibold tracking-tight sm:text-3xl">
              <h1>{service.title}</h1>
            </CardTitle>
            <CardDescription>Service Reference #{service.id}</CardDescription>
          </CardHeader>

          <Separator className="bg-emerald-200/60 dark:bg-emerald-800/40" />

          <CardContent className="space-y-6 pt-2">
            <div className="space-y-3">
              <h2 className="text-sm font-semibold tracking-wide text-foreground uppercase">
                Service Overview
              </h2>
              <div className="space-y-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                {descriptionParagraphs.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
            </div>

            <Separator className="bg-emerald-200/60 dark:bg-emerald-800/40" />

            <dl className="grid gap-4 sm:grid-cols-3">
              <div className="flex items-start gap-3 rounded-lg border border-emerald-200/60 bg-emerald-500/5 p-3 dark:border-emerald-800/40">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                  <Tag className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-muted-foreground">
                    Category
                  </dt>
                  <dd className="truncate text-sm font-semibold text-foreground">
                    {service.category || 'General'}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-lg border border-emerald-200/60 bg-emerald-500/5 p-3 dark:border-emerald-800/40">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                  <Clock className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-muted-foreground">
                    Estimated Duration
                  </dt>
                  <dd className="truncate text-sm font-semibold text-foreground">
                    {typeof service.durationMinutes === 'number'
                      ? `~${service.durationMinutes} mins`
                      : 'Varies by scope'}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-lg border border-emerald-200/60 bg-emerald-500/5 p-3 dark:border-emerald-800/40">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                  <Calendar className="size-4" aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <dt className="text-xs font-medium text-muted-foreground">
                    Last Updated
                  </dt>
                  <dd className="truncate text-sm font-semibold text-foreground">
                    {formatLastUpdated(service.updatedAt || service.createdAt)}
                  </dd>
                </div>
              </div>
            </dl>
          </CardContent>
        </Card>

        {/* Right Column (1/3): Booking Action Card */}
        <Card className="border-emerald-200/70 border-t-4 border-t-emerald-600 shadow-sm lg:sticky lg:top-20 dark:border-emerald-800/50 dark:border-t-emerald-500">
          <CardHeader className="space-y-2">
            <CardDescription className="font-medium text-foreground">
              Service Price
            </CardDescription>
            <div className="flex items-baseline gap-2">
              <span className="text-3xl font-bold tracking-tight text-emerald-700 tabular-nums dark:text-emerald-400">
                {currencyFormatter.format(service.price)}
              </span>
              <span className="text-xs text-muted-foreground">
                flat starting rate
              </span>
            </div>

            {service.isAvailable ? (
              <div className="flex items-center gap-2 text-sm font-medium text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                <span>Available for immediate booking</span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-sm font-medium text-destructive">
                <AlertTriangle className="size-4 shrink-0" aria-hidden="true" />
                <span>Currently unavailable for booking</span>
              </div>
            )}
          </CardHeader>

          <Separator className="bg-emerald-200/60 dark:bg-emerald-800/40" />

          <CardContent className="space-y-4 pt-2">
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li className="flex items-start gap-2.5">
                <CheckCircle2
                  className="mt-0.5 size-4 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
                <span>Instant booking request confirmation</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CalendarClock
                  className="mt-0.5 size-4 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
                <span>Flexible date and time slot scheduling</span>
              </li>
              <li className="flex items-start gap-2.5">
                <ShieldCheck
                  className="mt-0.5 size-4 shrink-0 text-emerald-600"
                  aria-hidden="true"
                />
                <span>Live trackable order status in your dashboard</span>
              </li>
            </ul>

            {!service.isAvailable && (
              <Alert variant="destructive">
                <AlertTriangle aria-hidden="true" />
                <AlertTitle>Booking paused</AlertTitle>
                <AlertDescription>
                  This service is currently unavailable and cannot be booked
                  right now. Please check back later or explore other services.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>

          <CardFooter>
            {service.isAvailable ? (
              <Button
                type="button"
                size="lg"
                className="h-11 w-full bg-emerald-600 font-medium text-white hover:bg-emerald-700"
                onClick={() => setBookingModalOpen(true)}
              >
                Book This Service
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            ) : (
              <Button
                type="button"
                size="lg"
                disabled
                className="h-11 w-full bg-emerald-600 font-medium text-white"
              >
                Book This Service
              </Button>
            )}
          </CardFooter>
        </Card>
      </div>

      <CreateBookingModal
        service={service}
        open={bookingModalOpen}
        onOpenChange={setBookingModalOpen}
      />
    </div>
  )
}
