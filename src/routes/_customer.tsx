import { useState } from 'react'
import {
  Link,
  Outlet,
  createFileRoute,
  redirect,
  useNavigate,
  useRouter,
} from '@tanstack/react-router'
import {
  AlertCircle,
  CalendarDays,
  LayoutDashboard,
  Leaf,
  LogOut,
  RefreshCw,
  User,
  Wrench,
} from 'lucide-react'

import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card'
import { Separator } from '@/components/ui/separator'
import { getApiErrorMessage } from '@/lib/api'
import { USE_DUMMY_BACKEND, fetchCurrentUser, logoutUser } from '@/lib/auth'
import { DEFAULT_CUSTOMER, getMockUser } from '@/lib/mock-db'

export const Route = createFileRoute('/_customer')({
  beforeLoad: async () => {
    if (USE_DUMMY_BACKEND) {
      return { user: getMockUser() ?? DEFAULT_CUSTOMER }
    }

    const user = await fetchCurrentUser()
    if (!user) {
      throw redirect({ to: '/login' })
    }
    if (user.role === 'ADMIN') {
      throw redirect({ to: '/admin' })
    }
    if (user.role !== 'CUSTOMER') {
      throw redirect({ to: '/login' })
    }
    return { user }
  },
  errorComponent: CustomerLayoutError,
  component: CustomerLayout,
})

function CustomerLayoutError({ error }: { error: unknown }) {
  const router = useRouter()

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-10">
      <Card className="w-full max-w-md border-emerald-200/70 dark:border-emerald-800/50">
        <CardHeader>
          <CardTitle>Session check failed</CardTitle>
        </CardHeader>
        <CardContent>
          <Alert variant="destructive">
            <AlertCircle aria-hidden="true" />
            <AlertTitle>Unable to load your account</AlertTitle>
            <AlertDescription>
              {getApiErrorMessage(
                error,
                'Could not connect to the authentication server.'
              )}
            </AlertDescription>
          </Alert>
        </CardContent>
        <CardFooter className="flex flex-wrap justify-end gap-2">
          <Button
            variant="outline"
            nativeButton={false}
            render={<Link to="/login" />}
          >
            Go to Login
          </Button>
          <Button
            className="bg-emerald-600 text-white hover:bg-emerald-700"
            onClick={() => void router.invalidate()}
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            Retry
          </Button>
        </CardFooter>
      </Card>
    </main>
  )
}

const navItems = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/services', label: 'Services', icon: Wrench },
  { to: '/bookings', label: 'Bookings', icon: CalendarDays },
  { to: '/profile', label: 'Profile', icon: User },
] as const

function CustomerLayout() {
  const { user } = Route.useRouteContext()
  const navigate = useNavigate()
  const [isLoggingOut, setIsLoggingOut] = useState(false)

  async function handleLogout() {
    setIsLoggingOut(true)
    try {
      await logoutUser()
    } catch {
      // Proceed to login even if session already expired
    } finally {
      setIsLoggingOut(false)
      void navigate({ to: '/login' })
    }
  }

  return (
    <div className="min-h-dvh bg-background">
      <header className="sticky top-0 z-40 border-b border-emerald-200/70 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80 dark:border-emerald-800/50">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="flex items-center gap-6">
            <Button
              variant="ghost"
              className="h-auto gap-2.5 px-1.5 py-1 hover:bg-emerald-500/10"
              nativeButton={false}
              render={<Link to="/dashboard" />}
            >
              <span className="flex size-8 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 ring-1 ring-emerald-500/20">
                <Leaf className="size-4" aria-hidden="true" />
              </span>
              <span className="text-base font-semibold tracking-tight text-foreground">
                ServiceHub
              </span>
            </Button>

            <nav aria-label="Customer navigation" className="hidden items-center gap-1 md:flex">
              {navItems.map((item) => {
                const Icon = item.icon
                return (
                  <Button
                    key={item.to}
                    variant="ghost"
                    size="sm"
                    className="gap-1.5 text-muted-foreground hover:bg-emerald-500/10 hover:text-emerald-700 dark:hover:text-emerald-400"
                    nativeButton={false}
                    render={
                      <Link
                        to={item.to}
                        activeProps={{
                          className:
                            'bg-emerald-500/10 text-emerald-700 font-medium dark:text-emerald-400',
                        }}
                      />
                    }
                  >
                    <Icon className="size-4" aria-hidden="true" />
                    <span>{item.label}</span>
                  </Button>
                )
              })}
            </nav>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden items-center gap-2 sm:flex">
              <span className="text-sm font-medium text-foreground">
                {user.fullName}
              </span>
              <Badge
                variant="secondary"
                className="border-emerald-200/70 bg-emerald-500/10 text-emerald-700 dark:border-emerald-800/50 dark:text-emerald-400"
              >
                Customer
              </Badge>
            </div>
            <Separator orientation="vertical" className="hidden h-5 sm:block" />
            <Button
              variant="outline"
              size="sm"
              className="gap-1.5 border-emerald-200/70 hover:bg-emerald-500/10 hover:text-emerald-700 dark:border-emerald-800/50 dark:hover:text-emerald-400"
              disabled={isLoggingOut}
              onClick={handleLogout}
            >
              <LogOut className="size-4" aria-hidden="true" />
              <span>{isLoggingOut ? 'Signing out...' : 'Sign out'}</span>
            </Button>
          </div>
        </div>

        <nav
          aria-label="Mobile customer navigation"
          className="flex items-center gap-1 overflow-x-auto border-t border-emerald-200/50 px-4 py-2 md:hidden dark:border-emerald-800/40"
        >
          {navItems.map((item) => {
            const Icon = item.icon
            return (
              <Button
                key={item.to}
                variant="ghost"
                size="sm"
                className="shrink-0 gap-1.5 text-muted-foreground hover:bg-emerald-500/10 hover:text-emerald-700 dark:hover:text-emerald-400"
                nativeButton={false}
                render={
                  <Link
                    to={item.to}
                    activeProps={{
                      className:
                        'bg-emerald-500/10 text-emerald-700 font-medium dark:text-emerald-400',
                    }}
                  />
                }
              >
                <Icon className="size-4" aria-hidden="true" />
                <span>{item.label}</span>
              </Button>
            )
          })}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        <Outlet />
      </main>
    </div>
  )
}

