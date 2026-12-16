import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';
import { standardUserAuthFile } from '../../src/data/auth-file';
import { users } from '../../src/data/users';
import { LoginPage } from '../../src/pages/login.page';

// The practice app's session cookie lasts about 10 minutes. This runs at the
// start of the suite, before the browser projects reuse the saved state.
test('authenticate as standard_user', async ({ page }) => {
  mkdirSync(path.dirname(standardUserAuthFile), { recursive: true });
  const loginPage = new LoginPage(page);
  await loginPage.open();
  await loginPage.login(users.standard.username, users.standard.password);
  await expect(page.getByTestId('title')).toHaveText('Products');
  await page.context().storageState({ path: standardUserAuthFile });
});
