import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import {
  AlertCircle,
  ArrowLeft,
  Info,
  Mail,
  RefreshCw,
  Users,
} from 'lucide-react'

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
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { fetchAdminBookings } from '@/lib/admin'
import { getApiErrorMessage, isUnauthorizedError } from '@/lib/api'
import { type Booking } from '@/lib/schemas'

export const Route = createFileRoute('/admin/users')({
  component: AdminUsersPage,
})

interface DerivedCustomerSummary {
  id: string
  fullName: string
  email: string
  bookingsCount: number
  lastBookedAt: string
}

function formatDate(isoDate: string): string {
  if (!isoDate) return '—'
  const parsed = new Date(isoDate)
  if (Number.isNaN(parsed.getTime())) return isoDate
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed)
}

function AdminUsersPage() {
  const [bookings, setBookings] = useState<Booking[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const loadCustomerActivity = useCallback(async () => {
    setIsLoading(true)
    setErrorMessage(null)
    try {
      const result = await fetchAdminBookings()
      setBookings(result.bookings)
    } catch (error) {
      if (isUnauthorizedError(error)) {
        return
      }
      setErrorMessage(
        getApiErrorMessage(
          error,
          'Unable to load customer activity from bookings.'
        )
      )
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadCustomerActivity()
  }, [loadCustomerActivity])

  const customers = useMemo<DerivedCustomerSummary[]>(() => {
    const map = new Map<string, DerivedCustomerSummary>()
    for (const booking of bookings) {
      const key = booking.customerId || booking.customerEmail
      if (!key) continue
      const existing = map.get(key)
      if (!existing) {
        map.set(key, {
          id: booking.customerId || key,
          fullName: booking.customerName,
          email: booking.customerEmail,
          bookingsCount: 1,
          lastBookedAt: booking.createdAt,
        })
      } else {
        existing.bookingsCount += 1
        if (
          Date.parse(booking.createdAt) > Date.parse(existing.lastBookedAt)
        ) {
          existing.lastBookedAt = booking.createdAt
        }
      }
    }
    return Array.from(map.values()).sort(
      (a, b) => b.bookingsCount - a.bookingsCount
    )
  }, [bookings])

  return (
    <div className="space-y-6">
      <Alert className="border-emerald-200/70 bg-emerald-500/5 dark:border-emerald-800/50">
        <Info className="text-emerald-600" aria-hidden="true" />
        <AlertTitle>Derived from booking records</AlertTitle>
        <AlertDescription>
          The backend OpenAPI specification does not expose a dedicated users
          directory endpoint. This view lists unique customers derived from
          recent booking records.
        </AlertDescription>
      </Alert>

      <Card className="border-emerald-200/70 dark:border-emerald-800/50">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="mb-1 flex size-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
              <Users className="size-5" aria-hidden="true" />
            </div>
            <CardTitle>Active Booking Customers</CardTitle>
            <CardDescription>
              {isLoading
                ? 'Loading customer records...'
                : `${customers.length} unique ${customers.length === 1 ? 'customer' : 'customers'} across recent bookings`}
            </CardDescription>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => void loadCustomerActivity()}
          >
            <RefreshCw className="size-3.5" aria-hidden="true" />
            Refresh
          </Button>
        </CardHeader>

        <CardContent className="space-y-4">
          {errorMessage && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertTitle>Failed to load customers</AlertTitle>
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          )}

          {isLoading ? (
            <div className="space-y-3 py-2">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between gap-4 border-b border-border/60 pb-3 last:border-b-0 last:pb-0"
                >
                  <div className="space-y-1.5">
                    <Skeleton className="h-4 w-36" />
                    <Skeleton className="h-3.5 w-48" />
                  </div>
                  <Skeleton className="h-5 w-20 rounded-full" />
                </div>
              ))}
            </div>
          ) : customers.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No customer bookings have been recorded yet.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Bookings</TableHead>
                  <TableHead className="text-right">Last Booking</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {customers.map((customer) => (
                  <TableRow key={customer.id}>
                    <TableCell>
                      <div className="space-y-0.5">
                        <p className="font-medium text-foreground">
                          {customer.fullName}
                        </p>
                        <p className="font-mono text-xs text-muted-foreground">
                          #{customer.id}
                        </p>
                      </div>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      <span className="inline-flex items-center gap-1.5">
                        <Mail className="size-3.5" aria-hidden="true" />
                        <span>{customer.email || '—'}</span>
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className="border-emerald-200/70 bg-emerald-500/10 text-emerald-700 dark:border-emerald-800/50 dark:text-emerald-300"
                      >
                        {customer.bookingsCount}{' '}
                        {customer.bookingsCount === 1 ? 'booking' : 'bookings'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right text-muted-foreground">
                      {formatDate(customer.lastBookedAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>

        <CardFooter>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link to="/admin" />}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to Admin Overview
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}
