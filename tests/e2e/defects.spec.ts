import { inventoryActionTestId, priceText, products } from '../../src/data/products';
import { users } from '../../src/data/users';
import { expect, test } from '../../src/fixtures/ui';

// These pin behavior the practice site ships on purpose. A failure here means
// the demo changed, not that this suite regressed. Update the assertion and
// say what the new behavior is.
test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Known defects', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.open();
  });

  test('problem_user opens the next product instead of the one that was clicked', async ({
    loginPage,
    detailsPage,
    page,
  }) => {
    await loginPage.login(users.problem.username, users.problem.password);
    await page.getByTestId(`item-${products.backpack.id}-title-link`).click();
    await expect(page).toHaveURL(/[?&]id=5$/);
    await expect(detailsPage.name).toHaveText(products.fleeceJacket.name);
  });

  test('problem_user drops odd item ids and keeps even ones', async ({ loginPage, page }) => {
    await loginPage.login(users.problem.username, users.problem.password);
    await expect(page.getByTestId('title')).toHaveText('Products');

    await page.getByTestId(inventoryActionTestId('Add to cart', products.boltShirt.name)).click();
    await expect(page.getByTestId('shopping-cart-badge')).toHaveCount(0);
    await expect(
      page.getByTestId(inventoryActionTestId('Add to cart', products.boltShirt.name)),
    ).toBeVisible();

    await page.getByTestId(inventoryActionTestId('Add to cart', products.backpack.name)).click();
    await expect(page.getByTestId('shopping-cart-badge')).toHaveText('1');
    await page.getByTestId('shopping-cart-link').click();
    await expect(page.getByTestId('inventory-item-name')).toHaveText([products.backpack.name]);
  });

  test('error_user shows the name and price with no description', async ({
    loginPage,
    detailsPage,
    page,
  }) => {
    await loginPage.login(users.error.username, users.error.password);
    await page.getByTestId(`item-${products.backpack.id}-title-link`).click();
    await expect(page).toHaveURL(/[?&]id=4$/);
    await expect(detailsPage.name).toHaveText(products.backpack.name);
    await expect(detailsPage.price).toHaveText(priceText(products.backpack.price));
    // The details component throws "This component failed to render!". The
    // bundle still contains fallback copy for that boundary. The page the
    // shopper sees leaves the description out. Chromium logs the throw;
    // Firefox and WebKit do not, so the assertion stays on the visible result.
    await expect(detailsPage.description).toHaveCount(0);
  });
});
