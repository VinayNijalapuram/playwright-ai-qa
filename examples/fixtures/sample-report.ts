/** A small Playwright JSON report used to render the committed triage sample. */
export const sampleReport = {
  suites: [
    {
      title: 'checkout.spec.ts',
      file: 'tests/e2e/checkout.spec.ts',
      specs: [],
      suites: [
        {
          title: 'Checkout',
          file: 'tests/e2e/checkout.spec.ts',
          specs: [
            {
              title: 'completes a purchase and charges 8% tax',
              file: 'tests/e2e/checkout.spec.ts',
              line: 12,
              ok: false,
              tests: [
                {
                  projectName: 'chromium',
                  status: 'unexpected',
                  results: [
                    {
                      status: 'failed',
                      duration: 4210,
                      error: {
                        message:
                          'Error: expect(locator).toHaveText(expected) failed\n\nLocator: getByTestId(\'tax-label\')\nExpected: "Tax: $3.20"\nReceived: "Tax: $3.40"',
                        stack:
                          'Error: expect(locator).toHaveText(expected) failed\n    at tests/e2e/checkout.spec.ts:28:40',
                      },
                      attachments: [
                        {
                          name: 'screenshot',
                          path: 'test-results/checkout-charges-8-chromium/test-failed-1.png',
                          contentType: 'image/png',
                        },
                        {
                          name: 'trace',
                          path: 'test-results/checkout-charges-8-chromium/trace.zip',
                          contentType: 'application/zip',
                        },
                      ],
                    },
                  ],
                },
              ],
            },
            {
              title: 'keeps the cart when checkout is cancelled from the overview',
              file: 'tests/e2e/checkout.spec.ts',
              line: 48,
              ok: true,
              tests: [
                {
                  projectName: 'firefox',
                  status: 'expected',
                  results: [{ status: 'passed', duration: 1800, attachments: [] }],
                },
              ],
            },
          ],
        },
      ],
    },
    {
      title: 'auth.spec.ts',
      file: 'tests/e2e/auth.spec.ts',
      specs: [],
      suites: [
        {
          title: 'Authentication',
          file: 'tests/e2e/auth.spec.ts',
          specs: [
            {
              title: 'logs out from the inventory menu',
              file: 'tests/e2e/auth.spec.ts',
              line: 36,
              ok: true,
              tests: [
                {
                  projectName: 'webkit',
                  status: 'flaky',
                  results: [
                    {
                      status: 'failed',
                      duration: 10240,
                      retry: 0,
                      error: {
                        message:
                          "TimeoutError: locator.click: Timeout 10000ms exceeded.\nCall log:\n  - waiting for getByRole('button', { name: 'Logout' })\n  - locator resolved to <a role=\"button\">Logout</a>\n  - element is not visible",
                        stack:
                          'TimeoutError: locator.click: Timeout 10000ms exceeded.\n    at InventoryPage.logout (src/pages/inventory.page.ts:48:21)\n    at tests/e2e/auth.spec.ts:40:5',
                      },
                      attachments: [
                        {
                          name: 'screenshot',
                          path: 'test-results/auth-logs-out-webkit/test-failed-1.png',
                          contentType: 'image/png',
                        },
                      ],
                    },
                    {
                      status: 'passed',
                      duration: 2300,
                      retry: 1,
                      attachments: [
                        {
                          name: 'trace',
                          path: 'test-results/auth-logs-out-webkit/trace.zip',
                          contentType: 'application/zip',
                        },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};
