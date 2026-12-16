import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { config as loadDotenv } from 'dotenv';
import { defineConfig, devices } from '@playwright/test';
import { standardUserAuthFile } from './src/data/auth-file';
import { playwrightJsonReport } from './src/reporting/paths';

loadDotenv({ quiet: true });
mkdirSync(path.dirname(standardUserAuthFile), { recursive: true });

const sauceBaseUrl = process.env.SAUCE_BASE_URL?.trim() || 'https://www.saucedemo.com';
const bookerBaseUrl = process.env.BOOKER_BASE_URL?.trim() || 'https://restful-booker.herokuapp.com';

const browserUse = {
  locale: 'en-US',
  timezoneId: 'America/Los_Angeles',
  storageState: standardUserAuthFile,
};

/**
 * UI projects depend on one Chromium login. Cookies and localStorage from
 * storageState are reused in Firefox and WebKit. Auth and defect specs clear
 * that state because they have to exercise the login form.
 * The API project does not launch a browser and is not repeated per engine.
 * Retries cover blips from the public practice sites. Traces are kept on the
 * first retry so a flake still has a file to look at.
 */
export default defineConfig({
  testDir: './tests',
  testIgnore: ['**/unit/**', 'examples/**'],
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 1,
  workers: process.env.CI ? 2 : 4,
  timeout: 45_000,
  expect: { timeout: 10_000 },
  reporter: [
    [process.env.CI ? 'github' : 'list'],
    ['html', { open: 'never' }],
    ['json', { outputFile: playwrightJsonReport }],
  ],
  use: {
    baseURL: sauceBaseUrl,
    testIdAttribute: 'data-test',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'off',
    actionTimeout: 15_000,
    navigationTimeout: 20_000,
    locale: 'en-US',
    timezoneId: 'America/Los_Angeles',
  },
  projects: [
    {
      name: 'setup',
      testMatch: '**/*.setup.ts',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'chromium',
      dependencies: ['setup'],
      testMatch: '**/e2e/**/*.spec.ts',
      use: { ...devices['Desktop Chrome'], ...browserUse },
    },
    {
      name: 'firefox',
      dependencies: ['setup'],
      testMatch: '**/e2e/**/*.spec.ts',
      use: { ...devices['Desktop Firefox'], ...browserUse },
    },
    {
      name: 'webkit',
      dependencies: ['setup'],
      testMatch: '**/e2e/**/*.spec.ts',
      use: { ...devices['Desktop Safari'], ...browserUse },
    },
    {
      name: 'api',
      testMatch: '**/api/**/*.spec.ts',
      use: { baseURL: bookerBaseUrl },
    },
    {
      name: 'a11y',
      dependencies: ['setup'],
      testMatch: '**/a11y/**/*.spec.ts',
      use: { ...devices['Desktop Chrome'], ...browserUse },
    },
  ],
});
