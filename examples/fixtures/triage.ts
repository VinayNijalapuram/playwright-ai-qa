import type { TriageResponse } from '../../src/ai/schemas';

/** Recorded model-shaped triage for the sample Playwright report. */
export const triageResponse = {
  summary:
    'One failure looks like the checkout total changed under a test that encodes the 8% tax rule. The other failed once on WebKit while the menu was opening, then passed on retry, so it should be treated as a test timing issue rather than a product bug.',
  items: [
    {
      id: 'F1',
      classification: 'product-bug',
      confidence: 'medium',
      likelyCause:
        'The tax label does not match checkoutTotals() for a $39.98 subtotal. The app showed $3.40 instead of $3.20, which is more than a one-cent rounding gap.',
      suggestedFix:
        'Open the trace and compare the overview line items with the cart. If the rate or the doubled-price path changed, update SALES_TAX_RATE in src/data/products.ts and its unit test. If the items are wrong, file the product bug with the screenshot.',
    },
    {
      id: 'F2',
      classification: 'flaky',
      confidence: 'high',
      likelyCause:
        'The logout control sits in an animated menu. The first WebKit attempt clicked logout-sidebar-link before it was visible, and the retry passed.',
      suggestedFix:
        'In InventoryPage.logout, open the menu and wait until the Logout button is visible before clicking it. Do not file a product bug unless it fails again with retries off.',
    },
  ],
} satisfies TriageResponse;
