import { useSyncExternalStore } from 'react'

import {
  authApi,
  isForbiddenError,
  isUnauthorizedError,
} from '@/lib/api'
import { type CurrentUser, currentUserSchema } from '@/lib/schemas'

export interface AuthState {
  user: CurrentUser | null
  initialized: boolean
  isLoading: boolean
}

let authState: AuthState = {
  user: null,
  initialized: false,
  isLoading: false,
}

let inFlightUserRequest: Promise<CurrentUser | null> | null = null
let verifiedAdminUserId: string | null = null
const listeners = new Set<() => void>()

function emitChange(): void {
  for (const listener of listeners) {
    listener()
  }
}

function setAuthState(next: Partial<AuthState>): void {
  authState = { ...authState, ...next }
  emitChange()
}

export function getAuthState(): AuthState {
  return authState
}

export function subscribeAuthState(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/**
 * Clears cached in-memory authentication state (e.g., on signout or 401 expiry).
 */
export function clearAuthSession(): void {
  verifiedAdminUserId = null
  inFlightUserRequest = null
  setAuthState({
    user: null,
    initialized: true,
    isLoading: false,
  })
}

/**
 * Ensures the active user session is loaded from GET /api/v1/auth/me.
 * Deduplicates simultaneous requests and caches the authenticated user between route transitions.
 */
export async function ensureCurrentUser(options?: {
  force?: boolean
}): Promise<CurrentUser | null> {
  if (!options?.force && authState.initialized) {
    return authState.user
  }

  if (inFlightUserRequest) {
    return inFlightUserRequest
  }

  setAuthState({ isLoading: true })

  inFlightUserRequest = (async () => {
    try {
      const profile = await authApi.getCurrentUser({ skipAuthHandling: true })
      const user = currentUserSchema.parse(profile)
      setAuthState({
        user,
        initialized: true,
        isLoading: false,
      })
      return user
    } catch (error) {
      if (isUnauthorizedError(error) || isForbiddenError(error)) {
        verifiedAdminUserId = null
        setAuthState({
          user: null,
          initialized: true,
          isLoading: false,
        })
        return null
      }
      setAuthState({ isLoading: false })
      throw error
    } finally {
      inFlightUserRequest = null
    }
  })()

  return inFlightUserRequest
}

/**
 * Always queries GET /api/v1/auth/me to refresh the current authenticated user's profile.
 */
export async function fetchCurrentUser(): Promise<CurrentUser | null> {
  return ensureCurrentUser({ force: true })
}

/**
 * Verifies admin RBAC role against GET /api/v1/auth/admin-check once per session.
 */
export async function verifyAdminAccess(userId: string): Promise<boolean> {
  if (verifiedAdminUserId === userId) {
    return true
  }

  try {
    await authApi.checkAdminAccess()
    verifiedAdminUserId = userId
    return true
  } catch (error) {
    if (isForbiddenError(error) || isUnauthorizedError(error)) {
      verifiedAdminUserId = null
      return false
    }
    throw error
  }
}

/**
 * Authenticates via POST /api/v1/auth/login (which issues an HttpOnly JWT cookie).
 */
export async function loginUser(credentials: {
  email: string
  password: string
}): Promise<CurrentUser> {
  const profile = await authApi.login({
    email: credentials.email.trim(),
    password: credentials.password,
  })
  const user = currentUserSchema.parse(profile)
  verifiedAdminUserId = null
  setAuthState({
    user,
    initialized: true,
    isLoading: false,
  })
  return user
}

/**
 * Registers a new customer account via POST /api/v1/auth/register.
 * If registration does not issue an HttpOnly cookie directly, signs in automatically.
 */
export async function registerUser(payload: {
  fullName: string
  email: string
  password: string
}): Promise<CurrentUser> {
  const email = payload.email.trim()
  const profile = await authApi.register({
    full_name: payload.fullName.trim(),
    email,
    password: payload.password,
  })
  const registeredUser = currentUserSchema.parse(profile)

  // Verify whether the registration response established an HttpOnly session cookie.
  const activeUser = await ensureCurrentUser({ force: true })
  if (activeUser) {
    return activeUser
  }

  // Fallback to login so the session cookie is issued before entering protected routes.
  try {
    return await loginUser({ email, password: payload.password })
  } catch {
    setAuthState({
      user: registeredUser,
      initialized: false,
      isLoading: false,
    })
    return registeredUser
  }
}

/**
 * Clears the HttpOnly authentication cookie via POST /api/v1/auth/signout.
 */
export async function logoutUser(): Promise<void> {
  try {
    await authApi.signout()
  } finally {
    clearAuthSession()
  }
}

/**
 * React hook subscribing to the centralized authentication state and actions.
 */
export function useAuth() {
  const state = useSyncExternalStore(
    subscribeAuthState,
    getAuthState,
    getAuthState
  )

  return {
    user: state.user,
    initialized: state.initialized,
    isLoading: state.isLoading,
    isAuthenticated: Boolean(state.user),
    isAdmin: state.user?.role === 'ADMIN',
    isCustomer: state.user?.role === 'CUSTOMER',
    login: loginUser,
    register: registerUser,
    logout: logoutUser,
    refreshUser: fetchCurrentUser,
  }
}
