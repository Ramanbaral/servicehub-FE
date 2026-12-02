import { useState } from 'react'
import { Link, createFileRoute } from '@tanstack/react-router'
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Mail,
  RefreshCw,
  ShieldCheck,
  User,
  UserCog,
} from 'lucide-react'
import toast from 'react-hot-toast'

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
import { getApiErrorMessage, isUnauthorizedError } from '@/lib/api'
import { fetchCurrentUser, useAuth } from '@/lib/auth'

export const Route = createFileRoute('/_customer/profile')({
  component: ProfilePage,
})

function formatMemberSince(isoDate?: string): string {
  if (!isoDate) return '—'
  const parsed = new Date(isoDate)
  if (Number.isNaN(parsed.getTime())) return isoDate
  return new Intl.DateTimeFormat('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  }).format(parsed)
}

function ProfilePage() {
  const routeContext = Route.useRouteContext()
  const { user: liveUser } = useAuth()
  const user = liveUser ?? routeContext.user

  const [isRefreshing, setIsRefreshing] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  async function handleRefreshProfile() {
    setIsRefreshing(true)
    setErrorMessage(null)
    try {
      await fetchCurrentUser()
      toast.success('Profile synced with server.')
    } catch (error) {
      if (isUnauthorizedError(error)) {
        return
      }
      setErrorMessage(
        getApiErrorMessage(error, 'Failed to refresh profile details.')
      )
    } finally {
      setIsRefreshing(false)
    }
  }

  return (
    <div className="space-y-6">
      <Card className="border-emerald-200/70 dark:border-emerald-800/50">
        <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="mb-1 flex size-10 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600">
              <UserCog className="size-5" aria-hidden="true" />
            </div>
            <CardTitle>Profile Details</CardTitle>
            <CardDescription>
              Your authenticated ServiceHub account information.
            </CardDescription>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isRefreshing}
            onClick={() => void handleRefreshProfile()}
          >
            <RefreshCw
              className={`size-3.5 ${isRefreshing ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            {isRefreshing ? 'Refreshing...' : 'Refresh Profile'}
          </Button>
        </CardHeader>

        <Separator className="bg-emerald-200/60 dark:bg-emerald-800/40" />

        <CardContent className="space-y-4 pt-4">
          {errorMessage && (
            <Alert variant="destructive">
              <AlertCircle aria-hidden="true" />
              <AlertTitle>Refresh failed</AlertTitle>
              <AlertDescription>{errorMessage}</AlertDescription>
            </Alert>
          )}

          <dl className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-start gap-3 rounded-lg border border-emerald-200/60 bg-emerald-500/5 p-3.5 dark:border-emerald-800/40">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                <User className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <dt className="text-xs font-medium text-muted-foreground">
                  Full Name
                </dt>
                <dd className="truncate text-sm font-semibold text-foreground">
                  {user.fullName}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-lg border border-emerald-200/60 bg-emerald-500/5 p-3.5 dark:border-emerald-800/40">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                <Mail className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <dt className="text-xs font-medium text-muted-foreground">
                  Email Address
                </dt>
                <dd className="truncate text-sm font-semibold text-foreground">
                  {user.email}
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-lg border border-emerald-200/60 bg-emerald-500/5 p-3.5 dark:border-emerald-800/40">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                <ShieldCheck className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0 space-y-1">
                <dt className="text-xs font-medium text-muted-foreground">
                  Account Role
                </dt>
                <dd>
                  <Badge
                    variant="outline"
                    className="border-emerald-200/70 bg-emerald-500/10 text-emerald-700 dark:border-emerald-800/50 dark:text-emerald-300"
                  >
                    {user.role}
                  </Badge>
                </dd>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-lg border border-emerald-200/60 bg-emerald-500/5 p-3.5 dark:border-emerald-800/40">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">
                <Calendar className="size-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <dt className="text-xs font-medium text-muted-foreground">
                  Member Since
                </dt>
                <dd className="truncate text-sm font-semibold text-foreground">
                  {formatMemberSince(user.createdAt)}
                </dd>
              </div>
            </div>
          </dl>

          <p className="text-xs text-muted-foreground">
            Account ID: <span className="font-mono">{user.id}</span>
          </p>
        </CardContent>

        <CardFooter>
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link to="/dashboard" />}
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to Dashboard
          </Button>
        </CardFooter>
      </Card>
    </div>
  )
}
