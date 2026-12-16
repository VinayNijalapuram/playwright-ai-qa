/**
 * SauceDemo's catalog and the price rules the overview page actually implements.
 * Ids match the app's product array. Button test ids are built with the same
 * template the UI uses: `${label}-${name}` with spaces turned into dashes.
 */

export type Product = {
  id: number;
  name: string;
  price: number;
};

export const products = {
  bikeLight: { id: 0, name: 'Sauce Labs Bike Light', price: 9.99 },
  boltShirt: { id: 1, name: 'Sauce Labs Bolt T-Shirt', price: 15.99 },
  onesie: { id: 2, name: 'Sauce Labs Onesie', price: 7.99 },
  redShirt: { id: 3, name: 'Test.allTheThings() T-Shirt (Red)', price: 15.99 },
  backpack: { id: 4, name: 'Sauce Labs Backpack', price: 29.99 },
  fleeceJacket: { id: 5, name: 'Sauce Labs Fleece Jacket', price: 49.99 },
} as const satisfies Record<string, Product>;

export const catalog: readonly Product[] = Object.values(products);

export type SortKey = 'az' | 'za' | 'lohi' | 'hilo';

/** Mirrors `data-test` on inventory and cart action buttons. */
export function inventoryActionTestId(action: 'Add to cart' | 'Remove', name: string): string {
  return `${action}-${name}`.replace(/\s+/g, '-').toLowerCase();
}

export function priceText(price: number): string {
  return `$${price}`;
}

/**
 * SauceDemo's overview math: tax is `(subtotal * 0.08).toFixed(2)`, and the
 * grand total adds that rounded tax back onto the raw subtotal. The item total
 * is rendered from the raw number, not from `toFixed`.
 */
export const SALES_TAX_RATE = 0.08;

export function checkoutTotals(prices: readonly number[]): {
  itemTotal: string;
  tax: string;
  total: string;
} {
  const subtotal = prices.reduce((sum, price) => sum + price, 0);
  const tax = (subtotal * SALES_TAX_RATE).toFixed(2);
  const total = (subtotal + Number(tax)).toFixed(2);
  return {
    itemTotal: `Item total: $${subtotal}`,
    tax: `Tax: $${tax}`,
    total: `Total: $${total}`,
  };
}

/**
 * Sort keys match the inventory `<select>`. Price sorts start from A-Z order
 * because that is the list state when a shopper changes the control, and ties
 * keep that order (JS sort is stable).
 */
export function sortedCatalog(key: SortKey): Product[] {
  const byName = [...catalog].sort((left, right) => left.name.localeCompare(right.name, 'en'));
  if (key === 'az') return byName;
  if (key === 'za') {
    return [...catalog].sort((left, right) => right.name.localeCompare(left.name, 'en'));
  }
  return [...byName].sort((left, right) =>
    key === 'lohi' ? left.price - right.price : right.price - left.price,
  );
}
