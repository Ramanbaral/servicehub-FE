import { api } from '@/lib/api/client'
import type {
  BookingCreateRequest,
  BookingResponse,
  ListBookingsQuery,
  PaginatedBookingResponse,
} from '@/lib/api/types'

export const bookingsApi = {
  async createBooking(payload: BookingCreateRequest): Promise<BookingResponse> {
    const response = await api.post<BookingResponse>('/bookings', payload)
    return response.data
  },

  async listMyBookings(
    params?: ListBookingsQuery
  ): Promise<PaginatedBookingResponse> {
    const response = await api.get<PaginatedBookingResponse>('/bookings', {
      params,
    })
    return response.data
  },

  async getBookingById(bookingId: string): Promise<BookingResponse> {
    const response = await api.get<BookingResponse>(
      `/bookings/${encodeURIComponent(bookingId)}`
    )
    return response.data
  },

  async cancelBooking(bookingId: string): Promise<BookingResponse> {
    const response = await api.patch<BookingResponse>(
      `/bookings/${encodeURIComponent(bookingId)}/cancel`
    )
    return response.data
  },
}
