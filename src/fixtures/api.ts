import { test as base } from '@playwright/test';
import { BookerClient } from '../api/booker-client';

type ApiFixtures = {
  booker: BookerClient;
};

export const test = base.extend<ApiFixtures>({
  booker: async ({ request }, use) => {
    await use(new BookerClient(request));
  },
});

export { expect } from '@playwright/test';
