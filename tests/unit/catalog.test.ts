import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkoutTotals, inventoryActionTestId, sortedCatalog } from '../../src/data/products';

test('checkout totals follow the practice site formula', () => {
  assert.deepEqual(checkoutTotals([29.99, 9.99]), {
    itemTotal: 'Item total: $39.98',
    tax: 'Tax: $3.20',
    total: 'Total: $43.18',
  });
  assert.deepEqual(checkoutTotals([29.99]), {
    itemTotal: 'Item total: $29.99',
    tax: 'Tax: $2.40',
    total: 'Total: $32.39',
  });
});

test('inventory button ids use the same template as the UI', () => {
  assert.equal(
    inventoryActionTestId('Add to cart', 'Sauce Labs Backpack'),
    'add-to-cart-sauce-labs-backpack',
  );
  assert.equal(
    inventoryActionTestId('Add to cart', 'Test.allTheThings() T-Shirt (Red)'),
    'add-to-cart-test.allthethings()-t-shirt-(red)',
  );
  assert.equal(
    inventoryActionTestId('Remove', 'Sauce Labs Backpack'),
    'remove-sauce-labs-backpack',
  );
});

test('catalog sort order keeps price ties in name order', () => {
  assert.deepEqual(
    sortedCatalog('az').map((product) => product.name),
    [
      'Sauce Labs Backpack',
      'Sauce Labs Bike Light',
      'Sauce Labs Bolt T-Shirt',
      'Sauce Labs Fleece Jacket',
      'Sauce Labs Onesie',
      'Test.allTheThings() T-Shirt (Red)',
    ],
  );
  assert.deepEqual(
    sortedCatalog('lohi').map((product) => product.name),
    [
      'Sauce Labs Onesie',
      'Sauce Labs Bike Light',
      'Sauce Labs Bolt T-Shirt',
      'Test.allTheThings() T-Shirt (Red)',
      'Sauce Labs Backpack',
      'Sauce Labs Fleece Jacket',
    ],
  );
  assert.deepEqual(
    sortedCatalog('hilo').map((product) => product.name),
    [
      'Sauce Labs Fleece Jacket',
      'Sauce Labs Backpack',
      'Sauce Labs Bolt T-Shirt',
      'Test.allTheThings() T-Shirt (Red)',
      'Sauce Labs Bike Light',
      'Sauce Labs Onesie',
    ],
  );
});
