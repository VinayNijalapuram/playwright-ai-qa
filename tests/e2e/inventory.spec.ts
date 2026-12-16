import { priceText, products, sortedCatalog, type SortKey } from '../../src/data/products';
import { expect, test } from '../../src/fixtures/ui';

const sorts: { label: string; key: SortKey }[] = [
  { label: 'name A to Z', key: 'az' },
  { label: 'name Z to A', key: 'za' },
  { label: 'price low to high', key: 'lohi' },
  { label: 'price high to low', key: 'hilo' },
];

test.describe('Inventory', () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.open();
  });

  test('lists the catalog in name order', async ({ inventoryPage }) => {
    const expected = sortedCatalog('az');
    await expect(inventoryPage.title).toHaveText('Products');
    await expect(inventoryPage.names).toHaveText(expected.map((product) => product.name));
    await expect(inventoryPage.prices).toHaveText(
      expected.map((product) => priceText(product.price)),
    );
    await expect(inventoryPage.cartLink).toHaveAccessibleName('Cart, empty');
    await expect(inventoryPage.cartBadge).toHaveCount(0);
  });

  for (const sort of sorts) {
    test(`sorts products by ${sort.label}`, async ({ inventoryPage }) => {
      await inventoryPage.sortBy(sort.key);
      const expected = sortedCatalog(sort.key);
      await expect(inventoryPage.sort).toHaveValue(sort.key);
      await expect(inventoryPage.names).toHaveText(expected.map((product) => product.name));
      await expect(inventoryPage.prices).toHaveText(
        expected.map((product) => priceText(product.price)),
      );
    });
  }

  test('updates the cart badge and accessible name', async ({ inventoryPage }) => {
    await inventoryPage.add(products.backpack);
    await expect(inventoryPage.cartBadge).toHaveText('1');
    // The app says "1 items", including when the count is singular.
    await expect(inventoryPage.cartLink).toHaveAccessibleName('Cart, 1 items');

    await inventoryPage.add(products.bikeLight);
    await expect(inventoryPage.cartBadge).toHaveText('2');
    await expect(inventoryPage.cartLink).toHaveAccessibleName('Cart, 2 items');
  });

  test('opens a product and adds it from the details page', async ({
    inventoryPage,
    detailsPage,
    page,
  }) => {
    await inventoryPage.openDetails(products.backpack);
    await expect(detailsPage.name).toHaveText(products.backpack.name);
    await expect(detailsPage.description).toContainText('carry.allTheThings()');
    await expect(detailsPage.price).toHaveText(priceText(products.backpack.price));

    await detailsPage.addToCart.click();
    await expect(inventoryPage.cartBadge).toHaveText('1');

    await detailsPage.backToProducts.click();
    await expect(page).toHaveURL(/\/inventory\.html$/);
    await expect(inventoryPage.title).toHaveText('Products');
  });
});
