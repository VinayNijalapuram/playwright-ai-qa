import { bookingSchema, type Booking } from '../api/schemas';
import { catalog, products } from '../data/products';

export type RecordCheck = {
  name: string;
  passed: boolean;
  detail: string;
};

/**
 * Local record checks for the public practice data.
 * This repository has no database. These helpers fill the same role a
 * data-validation step would: confirm the fixture a test depends on is intact.
 */
export function validateCatalogRecords(): RecordCheck[] {
  const ids = catalog.map((product) => product.id);
  const uniqueIds = new Set(ids);
  const backpack = products.backpack;

  return [
    {
      name: 'catalog ids are unique',
      passed: uniqueIds.size === ids.length,
      detail: `${uniqueIds.size} unique ids across ${ids.length} products`,
    },
    {
      name: 'catalog prices are positive',
      passed: catalog.every((product) => product.price > 0),
      detail: catalog.map((product) => `${product.name}=${product.price}`).join(', '),
    },
    {
      name: 'backpack fixture price',
      passed: backpack.price === 29.99,
      detail: `Sauce Labs Backpack is ${backpack.price}`,
    },
  ];
}

export function validateBookingRecord(record: unknown): RecordCheck {
  const parsed = bookingSchema.safeParse(record);
  if (!parsed.success) {
    return {
      name: 'booking record matches the API schema',
      passed: false,
      detail: parsed.error.issues.map((issue) => issue.message).join('; '),
    };
  }
  const booking: Booking = parsed.data;
  const datesOrdered = booking.bookingdates.checkin <= booking.bookingdates.checkout;
  return {
    name: 'booking record matches the API schema',
    passed: datesOrdered,
    detail: datesOrdered
      ? `${booking.firstname} ${booking.lastname}, ${booking.bookingdates.checkin} to ${booking.bookingdates.checkout}`
      : 'checkin is after checkout',
  };
}

export function sampleBookingRecord(): Booking {
  return {
    firstname: 'Ada',
    lastname: 'Lovelace',
    totalprice: 150,
    depositpaid: true,
    additionalneeds: 'Breakfast',
    bookingdates: {
      checkin: '2026-07-01',
      checkout: '2026-07-04',
    },
  };
}
