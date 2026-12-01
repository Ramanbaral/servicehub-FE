import axios from 'axios'

import { api } from '@/lib/api'
import { getMockUser, mockDelay, setMockUser } from '@/lib/mock-db'
import { type CurrentUser, currentUserSchema } from '@/lib/schemas'

export const USE_DUMMY_BACKEND =
  import.meta.env.VITE_USE_DUMMY_BACKEND !== 'false'

function extractUserPayload(data: unknown): unknown {
  if (data && typeof data === 'object') {
    const record = data as Record<string, unknown>
    if (record.user && typeof record.user === 'object') {
      return record.user
    }
    if (record.data && typeof record.data === 'object') {
      return record.data
    }
  }
  return data
}

/**
 * Fetches the currently authenticated user from GET /auth/me (or dummy store).
 * Returns null when unauthenticated (401/403).
 */
export async function fetchCurrentUser(): Promise<CurrentUser | null> {
  if (USE_DUMMY_BACKEND) {
    await mockDelay(120)
    return getMockUser()
  }

  try {
    const response = await api.get<unknown>('/auth/me')
    return currentUserSchema.parse(extractUserPayload(response.data))
  } catch (error) {
    if (
      axios.isAxiosError(error) &&
      (error.response?.status === 401 || error.response?.status === 403)
    ) {
      return null
    }
    throw error
  }
}

export async function loginUser(credentials: {
  email: string
  password: string
}): Promise<CurrentUser> {
  if (USE_DUMMY_BACKEND) {
    await mockDelay(300)
    const isAdmin = credentials.email.toLowerCase().startsWith('admin')
    const user: CurrentUser = {
      id: isAdmin ? 'admin-1' : 'cust-101',
      fullName: isAdmin ? 'Admin User' : 'Alex Morgan',
      email: credentials.email,
      role: isAdmin ? 'ADMIN' : 'CUSTOMER',
    }
    setMockUser(user)
    return user
  }

  const response = await api.post<unknown>('/auth/login', credentials)
  return currentUserSchema.parse(extractUserPayload(response.data))
}

export async function registerUser(payload: {
  fullName: string
  email: string
  password: string
}): Promise<CurrentUser> {
  if (USE_DUMMY_BACKEND) {
    await mockDelay(300)
    const user: CurrentUser = {
      id: `cust-${Date.now()}`,
      fullName: payload.fullName,
      email: payload.email,
      role: 'CUSTOMER',
    }
    setMockUser(user)
    return user
  }

  const response = await api.post<unknown>('/auth/register', payload)
  return currentUserSchema.parse(extractUserPayload(response.data))
}

export async function logoutUser(): Promise<void> {
  if (USE_DUMMY_BACKEND) {
    await mockDelay(150)
    setMockUser(null)
    return
  }

  await api.post('/auth/logout')
}
