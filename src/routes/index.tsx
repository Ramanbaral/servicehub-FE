import { Link, createFileRoute } from '@tanstack/react-router'

import { Button } from '#/components/ui/button'
import { ensureCurrentUser, useAuth } from '@/lib/auth'

export const Route = createFileRoute('/')({
  beforeLoad: async () => {
    await ensureCurrentUser().catch(() => null)
  },
  component: Home,
})

function Home() {
  const { user, isAuthenticated, isAdmin } = useAuth()

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-6 p-8 text-center">
      <div className="space-y-2">
        <h1 className="text-4xl font-bold tracking-tight">
          Welcome To Service Hub
        </h1>
        <p className="text-muted-foreground">
          Discover, schedule, and manage professional services in one place.
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        {isAuthenticated && user ? (
          <Button
            className="bg-emerald-600 text-white hover:bg-emerald-700"
            nativeButton={false}
            render={<Link to={isAdmin ? '/admin' : '/dashboard'} />}
          >
            {isAdmin ? 'Go to Admin Portal' : 'Go to Dashboard'}
          </Button>
        ) : (
          <>
            <Button
              className="bg-emerald-600 text-white hover:bg-emerald-700"
              nativeButton={false}
              render={<Link to="/login" />}
            >
              Sign in
            </Button>
            <Button
              variant="outline"
              nativeButton={false}
              render={<Link to="/register" />}
            >
              Create Account
            </Button>
          </>
        )}
      </div>
    </div>
  )
}
