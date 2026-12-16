import { invalidLogins, users } from '../../src/data/users';
import { expect, test } from '../../src/fixtures/ui';

test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Authentication', () => {
  test.beforeEach(async ({ loginPage }) => {
    await loginPage.open();
  });

  test('logs in with the standard user', { tag: '@smoke' }, async ({ loginPage, page }) => {
    await loginPage.login(users.standard.username, users.standard.password);
    await expect(page).toHaveURL(/\/inventory\.html$/);
    await expect(page.getByTestId('title')).toHaveText('Products');
  });

  test('rejects a locked out user', async ({ loginPage, page }) => {
    await loginPage.login(users.lockedOut.username, users.lockedOut.password);
    await expect(loginPage.error).toContainText('Sorry, this user has been locked out.');
    await expect(page).not.toHaveURL(/inventory\.html/);
  });

  for (const row of invalidLogins) {
    test(`rejects login with ${row.name}`, async ({ loginPage, page }) => {
      await loginPage.login(row.username, row.password);
      await expect(loginPage.error).toContainText(row.error);
      await expect(page).not.toHaveURL(/inventory\.html/);
    });
  }

  test('dismisses a login error', async ({ loginPage }) => {
    await loginPage.login('', '');
    await expect(loginPage.error).toContainText('Username is required');
    await loginPage.dismissError.click();
    await expect(loginPage.error).toHaveCount(0);
  });

  test('sends an anonymous visitor back to login', async ({ page, loginPage }) => {
    await page.goto('/inventory.html');
    await expect(loginPage.loginButton).toBeVisible();
    await expect(loginPage.error).toContainText(
      "You can only access '/inventory.html' when you are logged in.",
    );
    await expect(page).not.toHaveURL(/inventory\.html/);
  });

  test('logs out from the inventory menu', async ({ loginPage, inventoryPage, page }) => {
    await loginPage.login(users.standard.username, users.standard.password);
    await expect(page.getByTestId('title')).toHaveText('Products');
    await inventoryPage.logout();
    await expect(loginPage.loginButton).toBeVisible();
    await expect(page).not.toHaveURL(/inventory\.html/);
  });
});
