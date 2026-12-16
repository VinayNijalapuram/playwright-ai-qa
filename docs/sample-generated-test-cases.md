> Sample output from `npm run ai:samples`. The body is produced by `src/ai/render.ts` from `examples/fixtures/promo-code.ts`.
> The AI commands print the same body after a model response passes schema validation.

# Test cases: Promo code at checkout

A shopper can apply one promo code on the checkout information step. SAVE10 takes 10% off the item subtotal before 8% tax. Invalid, empty, and extra codes do not change that total.

## Assumptions

- The shopper is already logged in and has the Sauce Labs Backpack ($29.99) in the cart.
- The promo field and Apply control are on the customer information step, not on the cart.
- SAVE10 is case-sensitive. The discount rounds half up to cents, then tax is 8% of the discounted subtotal rounded half up.
- Only one code can be active. Applying another code is rejected and the first discount stays.

## Cases

| ID    | Priority | Type     | Title                                       |
| ----- | -------- | -------- | ------------------------------------------- |
| TC-01 | P0       | positive | SAVE10 discounts the subtotal before tax    |
| TC-02 | P0       | negative | Unknown code is rejected                    |
| TC-03 | P1       | edge     | Removing a code restores the original total |
| TC-04 | P1       | edge     | A second code does not stack                |
| TC-05 | P2       | edge     | A blank code does not change the total      |

### TC-01 SAVE10 discounts the subtotal before tax

- Priority: P0
- Type: positive
- Preconditions:
  - Logged in as the standard shopper.
  - The backpack is the only cart item.
- Steps:
  1. Start checkout and enter a valid name and postal code.
  2. Apply the code SAVE10.
  3. Continue to the overview.
- Expected:
  - The item total is $26.99.
  - Tax is $2.16.
  - The order total is $29.15.

### TC-02 Unknown code is rejected

- Priority: P0
- Type: negative
- Preconditions:
  - Logged in as the standard shopper.
  - The backpack is the only cart item.
- Steps:
  1. Start checkout and enter a valid name and postal code.
  2. Apply the code NOPE.
  3. Continue to the overview.
- Expected:
  - The page shows "Promo code is not valid".
  - The overview total is still $32.39.

### TC-03 Removing a code restores the original total

- Priority: P1
- Type: edge
- Preconditions:
  - SAVE10 is already applied to the backpack.
- Steps:
  1. Clear the promo code.
  2. Continue to the overview.
- Expected:
  - The item total is $29.99.
  - Tax is $2.40.
  - The order total is $32.39.

### TC-04 A second code does not stack

- Priority: P1
- Type: edge
- Preconditions:
  - SAVE10 is already applied.
- Steps:
  1. Apply SAVE10 again.
- Expected:
  - The page shows "Only one promo code can be applied".
  - The discounted subtotal stays $26.99.

### TC-05 A blank code does not change the total

- Priority: P2
- Type: edge
- Preconditions:
  - Logged in as the standard shopper.
  - The backpack is the only cart item.
- Steps:
  1. Apply an empty promo code.
  2. Continue to the overview.
- Expected:
  - The page shows "Enter a promo code".
  - The overview total is $32.39.

## Gherkin

```gherkin
Feature: Promo code at checkout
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
    And the total is $32.39
```
