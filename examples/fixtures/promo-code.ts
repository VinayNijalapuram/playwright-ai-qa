import type { GeneratedSuite } from '../../src/ai/schemas';

const spec = `// Draft generated for the promo-code story.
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
`;

/** Recorded model-shaped payload for examples/stories/promo-code.md. */
export const promoCodeResponse = {
  feature: 'Promo code at checkout',
  summary:
    'A shopper can apply one promo code on the checkout information step. SAVE10 takes 10% off the item subtotal before 8% tax. Invalid, empty, and extra codes do not change that total.',
  assumptions: [
    'The shopper is already logged in and has the Sauce Labs Backpack ($29.99) in the cart.',
    'The promo field and Apply control are on the customer information step, not on the cart.',
    'SAVE10 is case-sensitive. The discount rounds half up to cents, then tax is 8% of the discounted subtotal rounded half up.',
    'Only one code can be active. Applying another code is rejected and the first discount stays.',
  ],
  cases: [
    {
      id: 'TC-01',
      title: 'SAVE10 discounts the subtotal before tax',
      type: 'positive',
      priority: 'P0',
      preconditions: ['Logged in as the standard shopper.', 'The backpack is the only cart item.'],
      steps: [
        'Start checkout and enter a valid name and postal code.',
        'Apply the code SAVE10.',
        'Continue to the overview.',
      ],
      expected: ['The item total is $26.99.', 'Tax is $2.16.', 'The order total is $29.15.'],
    },
    {
      id: 'TC-02',
      title: 'Unknown code is rejected',
      type: 'negative',
      priority: 'P0',
      preconditions: ['Logged in as the standard shopper.', 'The backpack is the only cart item.'],
      steps: [
        'Start checkout and enter a valid name and postal code.',
        'Apply the code NOPE.',
        'Continue to the overview.',
      ],
      expected: [
        'The page shows "Promo code is not valid".',
        'The overview total is still $32.39.',
      ],
    },
    {
      id: 'TC-03',
      title: 'Removing a code restores the original total',
      type: 'edge',
      priority: 'P1',
      preconditions: ['SAVE10 is already applied to the backpack.'],
      steps: ['Clear the promo code.', 'Continue to the overview.'],
      expected: ['The item total is $29.99.', 'Tax is $2.40.', 'The order total is $32.39.'],
    },
    {
      id: 'TC-04',
      title: 'A second code does not stack',
      type: 'edge',
      priority: 'P1',
      preconditions: ['SAVE10 is already applied.'],
      steps: ['Apply SAVE10 again.'],
      expected: [
        'The page shows "Only one promo code can be applied".',
        'The discounted subtotal stays $26.99.',
      ],
    },
    {
      id: 'TC-05',
      title: 'A blank code does not change the total',
      type: 'edge',
      priority: 'P2',
      preconditions: ['Logged in as the standard shopper.', 'The backpack is the only cart item.'],
      steps: ['Apply an empty promo code.', 'Continue to the overview.'],
      expected: ['The page shows "Enter a promo code".', 'The overview total is $32.39.'],
    },
  ],
  gherkin: `Feature: Promo code at checkout
  As a shopper I want to apply a promo code
  So that my order total reflects the discount before I pay

  Background:
    Given I am logged in as the standard shopper
    And the backpack at $29.99 is the only item in my cart
    And I am on the checkout information step

  Scenario: SAVE10 discounts the subtotal before tax
    When I apply the promo code "SAVE10"
    And I continue to the overview
    Then the item total is $26.99
    And the tax is $2.16
    And the total is $29.15

  Scenario: An unknown code is rejected
    When I apply the promo code "NOPE"
    Then I see "Promo code is not valid"
    When I continue to the overview
    Then the total is $32.39

  Scenario: Removing a code restores the original total
    Given I have applied "SAVE10"
    When I clear the promo code
    And I continue to the overview
    Then the total is $32.39

  Scenario: A second code does not stack
    Given I have applied "SAVE10"
    When I apply the promo code "SAVE10" again
    Then I see "Only one promo code can be applied"
    And the item total is still $26.99

  Scenario: A blank code does not change the total
    When I apply an empty promo code
    Then I see "Enter a promo code"
    And the total is $32.39`,
  playwrightSpec: spec,
} satisfies GeneratedSuite;
