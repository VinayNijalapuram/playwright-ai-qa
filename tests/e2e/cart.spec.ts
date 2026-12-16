import { products } from '../../src/data/products';
import { expect, test } from '../../src/fixtures/ui';

test.describe('Cart', () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.open();
  });

  test('lists the items added from inventory', async ({ inventoryPage, cartPage }) => {
    await inventoryPage.add(products.backpack);
    await inventoryPage.add(products.bikeLight);
    await cartPage.open();
    await expect(cartPage.title).toHaveText('Your Cart');
    await expect(cartPage.names).toHaveText([products.backpack.name, products.bikeLight.name]);
    await expect(cartPage.quantities).toHaveText(['1', '1']);
  });

  test('removes an item', async ({ inventoryPage, cartPage }) => {
    await inventoryPage.add(products.backpack);
    await inventoryPage.add(products.onesie);
    await cartPage.open();
    await cartPage.remove(products.backpack);
    await expect(cartPage.names).toHaveText([products.onesie.name]);
    await expect(inventoryPage.cartBadge).toHaveText('1');
  });

  test('returns to inventory without dropping the cart', async ({ inventoryPage, cartPage }) => {
    await inventoryPage.add(products.fleeceJacket);
    await cartPage.open();
    await cartPage.continueShopping();
    await expect(inventoryPage.title).toHaveText('Products');
    await expect(inventoryPage.cartBadge).toHaveText('1');
  });
});
