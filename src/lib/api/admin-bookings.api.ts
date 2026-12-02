import { api } from '@/lib/api/client'
import type {
  AdminBookingResponse,
  BookingStatusUpdateRequest,
  ListAdminBookingsQuery,
  PaginatedAdminBookingResponse,
} from '@/lib/api/types'

export const adminBookingsApi = {
  async listAllBookings(
    params?: ListAdminBookingsQuery
  ): Promise<PaginatedAdminBookingResponse> {
    const response = await api.get<PaginatedAdminBookingResponse>(
      '/admin/bookings',
      { params }
    )
    return response.data
  },

  async updateBookingStatus(
    bookingId: string,
    payload: BookingStatusUpdateRequest
  ): Promise<AdminBookingResponse> {
    const response = await api.patch<AdminBookingResponse>(
      `/admin/bookings/${encodeURIComponent(bookingId)}/status`,
      payload
    )
    return response.data
  },
}
