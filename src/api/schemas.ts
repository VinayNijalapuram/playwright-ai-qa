import { randomUUID } from 'node:crypto';
import { z } from 'zod';

/** Public demo account from the Restful-Booker docs. Not a secret. */
export const bookerAdmin = {
  username: 'admin',
  password: 'password123',
} as const;

export const bookingSchema = z.object({
  firstname: z.string(),
  lastname: z.string(),
  totalprice: z.number(),
  depositpaid: z.boolean(),
  bookingdates: z.object({
    checkin: z.string(),
    checkout: z.string(),
  }),
  additionalneeds: z.string().optional(),
});

export type Booking = z.infer<typeof bookingSchema>;

export const createBookingResponseSchema = z.object({
  bookingid: z.number().int().positive(),
  booking: bookingSchema,
});

export const bookingIdListSchema = z.array(
  z.object({
    bookingid: z.number().int(),
  }),
);

export const authSuccessSchema = z.object({
  token: z.string().min(1),
});

export const authFailureSchema = z.object({
  reason: z.string().min(1),
});

export function formatZodError(error: z.ZodError): string {
  return error.issues
    .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
    .join('\n');
}

export function parseWith<T>(schema: z.ZodType<T>, data: unknown, label: string): T {
  const parsed = schema.safeParse(data);
  if (!parsed.success) {
    throw new Error(
      `Schema validation failed for ${label}:\n${formatZodError(parsed.error)}\nReceived: ${JSON.stringify(data)}`,
    );
  }
  return parsed.data;
}

export function buildBooking(overrides: Partial<Booking> = {}): Booking {
  const suffix = randomUUID().slice(0, 8);
  return {
    firstname: `Qa${suffix}`,
    lastname: 'Portfolio',
    totalprice: 150,
    depositpaid: true,
    additionalneeds: 'Breakfast',
    ...overrides,
    bookingdates: {
      checkin: '2026-07-01',
      checkout: '2026-07-04',
      ...overrides.bookingdates,
    },
  };
}
