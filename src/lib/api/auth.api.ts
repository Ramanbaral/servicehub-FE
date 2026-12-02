import { api } from '@/lib/api/client'
import type {
  MessageResponse,
  UserLoginRequest,
  UserProfileResponse,
  UserRegisterRequest,
} from '@/lib/api/types'

export const authApi = {
  async register(payload: UserRegisterRequest): Promise<UserProfileResponse> {
    const response = await api.post<UserProfileResponse>(
      '/auth/register',
      payload,
      { skipAuthHandling: true }
    )
    return response.data
  },

  async login(payload: UserLoginRequest): Promise<UserProfileResponse> {
    const response = await api.post<UserProfileResponse>(
      '/auth/login',
      payload,
      { skipAuthHandling: true }
    )
    return response.data
  },

  async signout(): Promise<MessageResponse> {
    const response = await api.post<MessageResponse>('/auth/signout', undefined, {
      skipAuthHandling: true,
    })
    return response.data
  },

  async getCurrentUser(options?: {
    skipAuthHandling?: boolean
  }): Promise<UserProfileResponse> {
    const response = await api.get<UserProfileResponse>('/auth/me', {
      skipAuthHandling: options?.skipAuthHandling ?? true,
    })
    return response.data
  },

  async checkAdminAccess(): Promise<MessageResponse> {
    const response = await api.get<MessageResponse>('/auth/admin-check', {
      skipGlobalErrorHandler: true,
    })
    return response.data
  },
}
