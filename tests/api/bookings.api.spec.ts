import type { BookerClient } from '../../src/api/booker-client';
import {
  authSuccessSchema,
  bookerAdmin,
  bookingIdListSchema,
  bookingSchema,
  buildBooking,
  createBookingResponseSchema,
  parseWith,
  type Booking,
} from '../../src/api/schemas';
import { expect, test } from '../../src/fixtures/api';

async function adminToken(booker: BookerClient): Promise<string> {
  const response = await booker.authenticate(bookerAdmin);
  if (response.status() !== 200) {
    throw new Error(`Auth failed (${response.status()}): ${await response.text()}`);
  }
  return parseWith(authSuccessSchema, await response.json(), 'auth token').token;
}

async function createBooking(
  booker: BookerClient,
  overrides: Partial<Booking> = {},
): Promise<{ id: number; booking: Booking }> {
  const booking = buildBooking(overrides);
  const response = await booker.createBooking(booking);
  if (response.status() !== 200) {
    throw new Error(`Create failed (${response.status()}): ${await response.text()}`);
  }
  const created = parseWith(createBookingResponseSchema, await response.json(), 'create booking');
  return { id: created.bookingid, booking: created.booking };
}

async function searchIds(
  booker: BookerClient,
  firstname: string,
  lastname: string,
): Promise<number[] | string> {
  const response = await booker.findBookings({ firstname, lastname });
  if (response.status() !== 200) return `status ${response.status()}`;
  const parsed = bookingIdListSchema.safeParse(await response.json());
  if (!parsed.success) return 'invalid body';
  return parsed.data.map((entry) => entry.bookingid);
}

test.describe('Bookings', () => {
  test('creates a booking that matches the request', { tag: '@smoke' }, async ({ booker }) => {
    const token = await adminToken(booker);
    const requested = buildBooking({ totalprice: 222, additionalneeds: 'Late checkout' });
    const response = await booker.createBooking(requested);
    expect(response.status()).toBe(200);
    const created = parseWith(createBookingResponseSchema, await response.json(), 'create booking');
    try {
      expect(created.booking).toMatchObject(requested);
    } finally {
      await booker.deleteBooking(created.bookingid, token);
    }
  });

  test('reads a booking back by id', async ({ booker }) => {
    const token = await adminToken(booker);
    const created = await createBooking(booker);
    try {
      const response = await booker.getBooking(created.id);
      expect(response.status()).toBe(200);
      const body = parseWith(bookingSchema, await response.json(), 'get booking');
      expect(body).toEqual(created.booking);
    } finally {
      await booker.deleteBooking(created.id, token);
    }
  });

  test('finds a booking by guest name', async ({ booker }) => {
    const token = await adminToken(booker);
    const created = await createBooking(booker);
    try {
      await expect
        .poll(() => searchIds(booker, created.booking.firstname, created.booking.lastname))
        .toContain(created.id);
    } finally {
      await booker.deleteBooking(created.id, token);
    }
  });

  test('replaces a booking with PUT', async ({ booker }) => {
    const token = await adminToken(booker);
    const created = await createBooking(booker);
    const replacement = buildBooking({ totalprice: 333, depositpaid: false });
    try {
      const response = await booker.replaceBooking(created.id, replacement, token);
      expect(response.status()).toBe(200);
      const body = parseWith(bookingSchema, await response.json(), 'replaced booking');
      expect(body).toMatchObject(replacement);

      const read = await booker.getBooking(created.id);
      expect(read.status()).toBe(200);
      expect(parseWith(bookingSchema, await read.json(), 'booking after replace')).toMatchObject(
        replacement,
      );
    } finally {
      await booker.deleteBooking(created.id, token);
    }
  });

  test('patches a single field and leaves the rest', async ({ booker }) => {
    const token = await adminToken(booker);
    const created = await createBooking(booker, { additionalneeds: 'Breakfast' });
    try {
      const response = await booker.patchBooking(
        created.id,
        { additionalneeds: 'Late checkout' },
        token,
      );
      expect(response.status()).toBe(200);
      const body = parseWith(bookingSchema, await response.json(), 'patched booking');
      expect(body.additionalneeds).toBe('Late checkout');
      expect(body.firstname).toBe(created.booking.firstname);
      expect(body.totalprice).toBe(created.booking.totalprice);
      expect(body.depositpaid).toBe(created.booking.depositpaid);
    } finally {
      await booker.deleteBooking(created.id, token);
    }
  });

  test('deletes a booking and then returns 404', async ({ booker }) => {
    const token = await adminToken(booker);
    const created = await createBooking(booker);
    const deleted = await booker.deleteBooking(created.id, token);
    expect(deleted.status()).toBe(201);

    const read = await booker.getBooking(created.id);
    expect(read.status()).toBe(404);
  });

  test('refuses a replacement without a token', async ({ booker }) => {
    const token = await adminToken(booker);
    const created = await createBooking(booker);
    try {
      const response = await booker.replaceBooking(created.id, buildBooking());
      expect(response.status()).toBe(403);
      expect(await response.text()).toContain('Forbidden');

      const read = await booker.getBooking(created.id);
      expect(read.status()).toBe(200);
      const body = parseWith(bookingSchema, await read.json(), 'booking after forbidden update');
      expect(body.firstname).toBe(created.booking.firstname);
    } finally {
      await booker.deleteBooking(created.id, token);
    }
  });

  test('refuses a delete without a token', async ({ booker }) => {
    const token = await adminToken(booker);
    const created = await createBooking(booker);
    try {
      const response = await booker.deleteBooking(created.id);
      expect(response.status()).toBe(403);
      expect(await response.text()).toContain('Forbidden');

      const read = await booker.getBooking(created.id);
      expect(read.status()).toBe(200);
    } finally {
      await booker.deleteBooking(created.id, token);
    }
  });

  test('rejects a booking that is missing required fields', async ({ booker }) => {
    // The API answers 500 today. A corrected API would answer 400. The message
    // keeps that expectation next to the assertion we can actually make.
    const response = await booker.createRaw({ firstname: 'Only' });
    expect(response.status(), 'current contract is 500; a fixed API would return 400').toBe(500);
    expect(await response.text()).toContain('Internal Server Error');
  });
});
