import ReactDOM from 'react-dom/client'
import { RouterProvider } from '@tanstack/react-router'
import toast from 'react-hot-toast'

import { configureApiInterceptors } from '@/lib/api'
import { clearAuthSession, getAuthState } from '@/lib/auth'
import { getRouter } from './router'

const router = getRouter()

configureApiInterceptors({
  onUnauthorized: async () => {
    const hadSession = Boolean(getAuthState().user)
    clearAuthSession()

    const pathname = router.state.location.pathname
    if (pathname === '/login' || pathname === '/register') {
      return
    }

    if (hadSession) {
      toast.error('Your session has expired. Please sign in again.', {
        id: 'auth-session-expired',
      })
    }

    await router.navigate({ to: '/login', replace: true })
  },
  onForbidden: () => {
    const user = getAuthState().user
    const pathname = router.state.location.pathname
    if (user && user.role !== 'ADMIN' && pathname.startsWith('/admin')) {
      toast.error('Administrator access is required for this section.', {
        id: 'auth-forbidden-redirect',
      })
      void router.navigate({ to: '/dashboard', replace: true })
    }
  },
})

const rootElement = document.getElementById('app')!

if (!rootElement.innerHTML) {
  const root = ReactDOM.createRoot(rootElement)
  root.render(<RouterProvider router={router} />)
}
