import { api } from '@/lib/api/client'
import type {
  ListServicesQuery,
  PaginatedServiceResponse,
  ServiceCreateRequest,
  ServiceResponse,
  ServiceUpdateRequest,
} from '@/lib/api/types'

export const servicesApi = {
  async listServices(
    params?: ListServicesQuery
  ): Promise<PaginatedServiceResponse> {
    const response = await api.get<PaginatedServiceResponse>('/services', {
      params,
    })
    return response.data
  },

  async getServiceById(serviceId: string): Promise<ServiceResponse> {
    const response = await api.get<ServiceResponse>(
      `/services/${encodeURIComponent(serviceId)}`
    )
    return response.data
  },

  async createService(payload: ServiceCreateRequest): Promise<ServiceResponse> {
    const response = await api.post<ServiceResponse>('/services', payload)
    return response.data
  },

  async updateService(
    serviceId: string,
    payload: ServiceUpdateRequest
  ): Promise<ServiceResponse> {
    const response = await api.patch<ServiceResponse>(
      `/services/${encodeURIComponent(serviceId)}`,
      payload
    )
    return response.data
  },

  async deleteService(serviceId: string): Promise<void> {
    await api.delete(`/services/${encodeURIComponent(serviceId)}`)
  },

  async toggleServiceActive(serviceId: string): Promise<ServiceResponse> {
    const response = await api.patch<ServiceResponse>(
      `/services/${encodeURIComponent(serviceId)}/toggle-active`
    )
    return response.data
  },
}
