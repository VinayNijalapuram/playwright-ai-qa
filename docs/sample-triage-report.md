> Sample output from `npm run ai:samples`. The body is produced by `src/ai/render.ts` from `examples/fixtures/sample-report.ts`.
> The AI commands print the same body after a model response passes schema validation.

# Failure triage

Advisory only. A model suggested these classifications after its JSON was checked against `src/ai/schemas.ts`. This report does not change the test result.

2 failure(s) reviewed (1 failed, 1 flaky, 0 timed out).
Classifications: 1 Product bug, 1 Flaky test.

## Summary

One failure looks like the checkout total changed under a test that encodes the 8% tax rule. The other failed once on WebKit while the menu was opening, then passed on retry, so it should be treated as a test timing issue rather than a product bug.

## F1. Checkout › completes a purchase and charges 8% tax

- Project: chromium
- Location: `tests/e2e/checkout.spec.ts:12`
- Outcome: failed
- Duration: 4.2s
- Classification: Product bug
- Confidence: medium
- Likely cause: The tax label does not match checkoutTotals() for a $39.98 subtotal. The app showed $3.40 instead of $3.20, which is more than a one-cent rounding gap.
- Suggested fix: Open the trace and compare the overview line items with the cart. If the rate or the doubled-price path changed, update SALES_TAX_RATE in src/data/products.ts and its unit test. If the items are wrong, file the product bug with the screenshot.

### Error

```text
Error: expect(locator).toHaveText(expected) failed

Locator: getByTestId('tax-label')
Expected: "Tax: $3.20"
Received: "Tax: $3.40"
```

### Stack

```text
Error: expect(locator).toHaveText(expected) failed
    at tests/e2e/checkout.spec.ts:28:40
```

### Artifacts

- screenshot: `test-results/checkout-charges-8-chromium/test-failed-1.png`
- trace: `test-results/checkout-charges-8-chromium/trace.zip`

## F2. Authentication › logs out from the inventory menu

- Project: webkit
- Location: `tests/e2e/auth.spec.ts:36`
- Outcome: flaky (passed on retry)
- Duration: 10.2s
- Classification: Flaky test
- Confidence: high
- Likely cause: The logout control sits in an animated menu. The first WebKit attempt clicked logout-sidebar-link before it was visible, and the retry passed.
- Suggested fix: In InventoryPage.logout, open the menu and wait until the Logout button is visible before clicking it. Do not file a product bug unless it fails again with retries off.

### Error

```text
TimeoutError: locator.click: Timeout 10000ms exceeded.
Call log:
  - waiting for getByRole('button', { name: 'Logout' })
  - locator resolved to <a role="button">Logout</a>
  - element is not visible
```

### Stack

```text
TimeoutError: locator.click: Timeout 10000ms exceeded.
    at InventoryPage.logout (src/pages/inventory.page.ts:48:21)
    at tests/e2e/auth.spec.ts:40:5
```

### Artifacts

- screenshot: `test-results/auth-logs-out-webkit/test-failed-1.png`
- trace: `test-results/auth-logs-out-webkit/trace.zip`
