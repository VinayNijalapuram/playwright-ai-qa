import { customer, missingCheckoutFields } from '../../src/data/customer';
import { checkoutTotals, products } from '../../src/data/products';
import { expect, test } from '../../src/fixtures/ui';

test.describe('Checkout', () => {
  test.beforeEach(async ({ inventoryPage }) => {
    await inventoryPage.open();
  });

  test(
    'completes a purchase and charges 8% tax',
    { tag: '@smoke' },
    async ({ inventoryPage, cartPage, checkoutPage, page }) => {
      await inventoryPage.add(products.backpack);
      await inventoryPage.add(products.bikeLight);
      await cartPage.open();
      await cartPage.startCheckout();
      await expect(checkoutPage.title).toHaveText('Checkout: Your Information');

      await checkoutPage.enterCustomer(customer);
      await checkoutPage.continue();
      await expect(page).toHaveURL(/checkout-step-two\.html/);
      await expect(checkoutPage.title).toHaveText('Checkout: Overview');
      await expect(checkoutPage.itemNames).toHaveText([
        products.backpack.name,
        products.bikeLight.name,
      ]);

      const totals = checkoutTotals([products.backpack.price, products.bikeLight.price]);
      await expect(checkoutPage.subtotal).toHaveText(totals.itemTotal);
      await expect(checkoutPage.tax).toHaveText(totals.tax);
      await expect(checkoutPage.total).toHaveText(totals.total);
      await expect(checkoutPage.paymentInfo).toHaveText('SauceCard #31337');
      await expect(checkoutPage.shippingInfo).toHaveText('Free Pony Express Delivery!');

      await checkoutPage.finish();
      await expect(page).toHaveURL(/checkout-complete\.html/);
      await expect(checkoutPage.title).toHaveText('Checkout: Complete!');
      await expect(checkoutPage.completeHeader).toHaveText('Thank you for your order!');
      await expect(checkoutPage.cartBadge).toHaveCount(0);
    },
  );

  for (const row of missingCheckoutFields) {
    test(`requires a ${row.name}`, async ({ inventoryPage, cartPage, checkoutPage, page }) => {
      await inventoryPage.add(products.backpack);
      await cartPage.open();
      await cartPage.startCheckout();
      await checkoutPage.enterCustomer(row.customer);
      await checkoutPage.continue();
      await expect(page).toHaveURL(/checkout-step-one\.html/);
      await expect(checkoutPage.error).toContainText(row.error);
    });
  }

  test('returns to the cart when customer info is cancelled', async ({
    inventoryPage,
    cartPage,
    checkoutPage,
    page,
  }) => {
    await inventoryPage.add(products.backpack);
    await cartPage.open();
    await cartPage.startCheckout();
    await checkoutPage.enterCustomer(customer);
    await checkoutPage.cancel();
    await expect(page).toHaveURL(/\/cart\.html$/);
    await expect(cartPage.names).toHaveText([products.backpack.name]);
  });

  test('keeps the cart when checkout is cancelled from the overview', async ({
    inventoryPage,
    cartPage,
    checkoutPage,
    page,
  }) => {
    await inventoryPage.add(products.onesie);
    await cartPage.open();
    await cartPage.startCheckout();
    await checkoutPage.enterCustomer(customer);
    await checkoutPage.continue();
    await expect(checkoutPage.title).toHaveText('Checkout: Overview');
    await checkoutPage.cancel();
    await expect(page).toHaveURL(/\/inventory\.html$/);
    await expect(inventoryPage.cartBadge).toHaveText('1');
  });
});
