import { api } from '@/lib/api/client'

export const healthApi = {
  async getRoot(): Promise<unknown> {
    const response = await api.get<unknown>('/')
    return response.data
  },

  async checkHealth(): Promise<unknown> {
    const response = await api.get<unknown>('/health')
    return response.data
  },
}
