// Draft generated for the promo-code story.
// npm test does not run this file. SauceDemo has no promo field.
// Review it and fold the selectors into the page objects before adding it to tests/.
import { expect, test } from '@playwright/test';

test.describe('promo code at checkout', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('username').fill('standard_user');
    await page.getByTestId('password').fill('secret_sauce');
    await page.getByTestId('login-button').click();
    await expect(page.getByTestId('title')).toHaveText('Products');
  });

  test('SAVE10 discounts the subtotal before tax', async ({ page }) => {
    await page.getByTestId('add-to-cart-sauce-labs-backpack').click();
    await page.getByTestId('shopping-cart-link').click();
    await page.getByTestId('checkout').click();
    await page.getByTestId('firstName').fill('Ada');
    await page.getByTestId('lastName').fill('Lovelace');
    await page.getByTestId('postalCode').fill('94105');
    await page.getByTestId('promo-code').fill('SAVE10');
    await page.getByTestId('apply-promo').click();
    await page.getByTestId('continue').click();
    // 10% of $29.99 rounds half up to $3.00 off. Tax is 8% of $26.99 = $2.16.
    await expect(page.getByTestId('subtotal-label')).toHaveText('Item total: $26.99');
    await expect(page.getByTestId('tax-label')).toHaveText('Tax: $2.16');
    await expect(page.getByTestId('total-label')).toHaveText('Total: $29.15');
  });

  test('rejects an unknown promo code', async ({ page }) => {
    await page.getByTestId('add-to-cart-sauce-labs-backpack').click();
    await page.getByTestId('shopping-cart-link').click();
    await page.getByTestId('checkout').click();
    await page.getByTestId('firstName').fill('Ada');
    await page.getByTestId('lastName').fill('Lovelace');
    await page.getByTestId('postalCode').fill('94105');
    await page.getByTestId('promo-code').fill('NOPE');
    await page.getByTestId('apply-promo').click();
    await expect(page.getByRole('alert')).toContainText('Promo code is not valid');
    await page.getByTestId('continue').click();
    await expect(page.getByTestId('total-label')).toHaveText('Total: $32.39');
  });
});
