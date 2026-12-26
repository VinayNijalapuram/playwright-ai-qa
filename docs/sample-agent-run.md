> Sample output from `npm run agents:sample`. The body is produced by `src/agents/render.ts` from a deterministic run of `examples/requirements/REQ-2041.json`.
> `npm run agents:demo` prints the same body. No model call and no API key.

# Agent run: REQ-2041 Promo code at checkout

Portfolio recreation of a multi-agent test-automation design. Sample requirement, deterministic agents, no model call and no secrets.

## Task

Cover REQ-2041 (Promo code at checkout) with acceptance criteria, a coverage plan, and a security review.

## Decomposition

| Sub-task                                              | Owner            | Area                  | Status |
| ----------------------------------------------------- | ---------------- | --------------------- | ------ |
| ST-1 Draft Gherkin acceptance criteria and test cases | business-analyst | requirements-analysis | Done   |
| ST-2 Map cases to the Playwright suite                | test-automation  | playwright-suite      | Done   |
| ST-3 Run local catalog and booking record checks      | test-automation  | data-validation       | Done   |
| ST-4 Review produced artifacts for committed secrets  | security-review  | security              | Done   |

## Business analyst

As a shopper I want to apply a promo code at checkout so that my order total reflects the discount before I pay.

## Assumptions

- The shopper is already logged in and has the Sauce Labs Backpack ($29.99) in the cart.
- The promo field is on the customer information step. The public SauceDemo site does not ship that control, so automation can draft a spec and cannot claim the live suite covers it.
- SAVE10 is case-sensitive. The discount rounds half up to cents, then tax is 8% of the discounted subtotal rounded half up.

## Draft cases

| ID    | Priority | Type     | Title                                       |
| ----- | -------- | -------- | ------------------------------------------- |
| TC-01 | P0       | positive | SAVE10 discounts the subtotal before tax    |
| TC-02 | P0       | negative | Unknown code is rejected                    |
| TC-03 | P1       | edge     | Removing a code restores the original total |
| TC-04 | P1       | edge     | A second code does not stack                |
| TC-05 | P2       | edge     | A blank code does not change the total      |

## Gherkin

```gherkin
Feature: Promo code at checkout

  Scenario: SAVE10 discounts the subtotal before tax
    Given the shopper is logged in with only the backpack in the cart
    When they apply SAVE10 on the checkout information step and continue
    Then the item total is $26.99, tax is $2.16, and the order total is $29.15

  Scenario: Unknown code is rejected
    Given the shopper is on the checkout information step with the backpack in the cart
    When they apply the code NOPE
    Then the page shows that the promo code is not valid and the total stays $32.39

  Scenario: Removing a code restores the original total
    Given SAVE10 is already applied
    When the shopper clears the promo code
    Then the item total, tax, and order total return to the values with no code

  Scenario: A second code does not stack
    Given SAVE10 is already applied
    When the shopper applies a second code
    Then the second code is rejected and the SAVE10 discount stays

  Scenario: A blank code does not change the total
    Given the shopper is on the checkout information step
    When they apply an empty promo code
    Then the page asks for a promo code and the total does not change
```

## Test automation

| Case  | Status     | Location                                      | Note                                                                                       |
| ----- | ---------- | --------------------------------------------- | ------------------------------------------------------------------------------------------ |
| TC-01 | draft-only | `examples/generated/promo-code.draft.spec.ts` | SauceDemo has no promo field. The draft stays outside tests/, so npm test does not run it. |
| TC-02 | draft-only | `examples/generated/promo-code.draft.spec.ts` | SauceDemo has no promo field. The draft stays outside tests/, so npm test does not run it. |
| TC-03 | draft-only | `examples/generated/promo-code.draft.spec.ts` | SauceDemo has no promo field. The draft stays outside tests/, so npm test does not run it. |
| TC-04 | draft-only | `examples/generated/promo-code.draft.spec.ts` | SauceDemo has no promo field. The draft stays outside tests/, so npm test does not run it. |
| TC-05 | draft-only | `examples/generated/promo-code.draft.spec.ts` | SauceDemo has no promo field. The draft stays outside tests/, so npm test does not run it. |

### Record checks

- pass: catalog ids are unique — 6 unique ids across 6 products
- pass: catalog prices are positive — Sauce Labs Bike Light=9.99, Sauce Labs Bolt T-Shirt=15.99, Sauce Labs Onesie=7.99, Test.allTheThings() T-Shirt (Red)=15.99, Sauce Labs Backpack=29.99, Sauce Labs Fleece Jacket=49.99
- pass: backpack fixture price — Sauce Labs Backpack is 29.99
- pass: booking record matches the API schema — Ada Lovelace, 2026-07-01 to 2026-07-04

## Security review

No high-severity findings. Scanned: `.gitignore`, `examples/requirements/REQ-2041.json`, `reports/agents/REQ-2041-acceptance.md`, `reports/agents/REQ-2041.draft.spec.ts`.

## Traceability

| ID       | Title                                            | Owner            | Area                  | Status | Verification                                                                     |
| -------- | ------------------------------------------------ | ---------------- | --------------------- | ------ | -------------------------------------------------------------------------------- |
| REQ-2041 | Draft Gherkin acceptance criteria and test cases | business-analyst | requirements-analysis | Done   | analyst draft contains Feature/Scenario Gherkin and one case per acceptance item |
| REQ-2041 | Map cases to the Playwright suite                | test-automation  | playwright-suite      | Done   | coverage rows match the draft cases                                              |
| REQ-2041 | Run local catalog and booking record checks      | test-automation  | data-validation       | Done   | catalog and booking record checks pass                                           |
| REQ-2041 | Review produced artifacts for committed secrets  | security-review  | security              | Done   | security review reports no high-severity findings and .env stays untracked       |

## Definition of Done

- pass: requirement id matches REQ-0000 — REQ-2041
- pass: each sub-task has one owner from the routing table — ST-1:business-analyst, ST-2:test-automation, ST-3:test-automation, ST-4:security-review
- pass: business analyst drafted Gherkin and cases — 5 draft cases
- pass: test automation mapped coverage and ran record checks — 5 coverage rows, 4 record checks
- pass: security review ran and found no high-severity issues — scanned 4 paths
- pass: traceability rows name requirement, owner, area, status, and verification — 4 rows
- pass: specialist agents stayed inside their areas — business-analyst, test-automation, security-review

Result: Done.
