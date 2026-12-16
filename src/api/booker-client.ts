import type { APIRequestContext, APIResponse } from '@playwright/test';
import type { Booking } from './schemas';

const REQUEST_TIMEOUT = 30_000;

const accept = { Accept: 'application/json' };
const jsonHeaders = { ...accept, 'Content-Type': 'application/json' };

/**
 * Thin client for https://restful-booker.herokuapp.com.
 * Accept is set on every call so the suite does not depend on the server's
 * default content type. Updates authenticate with the cookie the API documents
 * (`Cookie: token=...`), not an Authorization header.
 */
export class BookerClient {
  constructor(private readonly request: APIRequestContext) {}

  authenticate(data: unknown): Promise<APIResponse> {
    return this.request.post('/auth', {
      data,
      headers: jsonHeaders,
      timeout: REQUEST_TIMEOUT,
    });
  }

  createBooking(booking: Booking): Promise<APIResponse> {
    return this.request.post('/booking', {
      data: booking,
      headers: jsonHeaders,
      timeout: REQUEST_TIMEOUT,
    });
  }

  createRaw(data: unknown): Promise<APIResponse> {
    return this.request.post('/booking', {
      data,
      headers: jsonHeaders,
      timeout: REQUEST_TIMEOUT,
    });
  }

  getBooking(id: number): Promise<APIResponse> {
    return this.request.get(`/booking/${id}`, {
      headers: accept,
      timeout: REQUEST_TIMEOUT,
    });
  }

  findBookings(filters: { firstname?: string; lastname?: string }): Promise<APIResponse> {
    const params = new URLSearchParams();
    if (filters.firstname) params.set('firstname', filters.firstname);
    if (filters.lastname) params.set('lastname', filters.lastname);
    return this.request.get(`/booking?${params.toString()}`, {
      headers: accept,
      timeout: REQUEST_TIMEOUT,
    });
  }

  replaceBooking(id: number, booking: Booking, token?: string): Promise<APIResponse> {
    return this.request.put(`/booking/${id}`, {
      data: booking,
      headers: token ? this.authHeaders(token) : jsonHeaders,
      timeout: REQUEST_TIMEOUT,
    });
  }

  patchBooking(id: number, patch: Partial<Booking>, token: string): Promise<APIResponse> {
    return this.request.patch(`/booking/${id}`, {
      data: patch,
      headers: this.authHeaders(token),
      timeout: REQUEST_TIMEOUT,
    });
  }

  deleteBooking(id: number, token?: string): Promise<APIResponse> {
    return this.request.delete(`/booking/${id}`, {
      headers: token ? this.authHeaders(token) : accept,
      timeout: REQUEST_TIMEOUT,
    });
  }

  private authHeaders(token: string): Record<string, string> {
    if (!/^[A-Za-z0-9]+$/.test(token)) {
      throw new Error('Auth token had unexpected characters; not putting it in a Cookie header.');
    }
    return { ...jsonHeaders, Cookie: `token=${token}` };
  }
}
