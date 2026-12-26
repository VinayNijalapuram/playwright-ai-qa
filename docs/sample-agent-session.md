> Sample output from `npm run agents:samples`. The body is produced by `src/agents/render.ts` from the offline demo.
> `npm run agents:demo` prints the same body. No API key is required.

# AI agentic automation session

Portfolio recreation of a multi-agent test-automation design. The demo is deterministic and does not call a model or a paid service.

**Task:** Derive acceptance criteria for requirement SHOP-1042, map Playwright coverage, and review the change for committed secrets.

**Definition of Done:** passed

**Requirement:** `SHOP-1042` Promo code at checkout

As a shopper I want to apply a promo code at checkout so that my order total reflects the discount before I pay. Code SAVE10 takes 10% off the item subtotal. Tax stays 8% and is calculated on the discounted subtotal. An unknown code is rejected. Only one code can be applied. Clearing the code restores the original total. An empty code is rejected.

## Definition of Done

- Pass: single-owner-subtasks. Each sub-task has one owner (ST-01:business-analyst, ST-02:test-automation, ST-03:test-automation, ST-04:security-review).
- Pass: requirement-id. SHOP-1042 matches the portfolio requirement-id format.
- Pass: acceptance-criteria. Business analyst produced Gherkin and 5 draft cases, and no Playwright spec.
- Pass: suite-and-data. Test automation mapped each case and the sample ledger checks passed. CI files were left untouched.
- Pass: security-review. Security review scanned the working tree and found no blocking secrets.
- Pass: subtasks-done. Every routed sub-task is Done.

## Traceability matrix

| ID     | Title                                                                         | Owner             | Area                  | Status | Verification                                                             |
| ------ | ----------------------------------------------------------------------------- | ----------------- | --------------------- | ------ | ------------------------------------------------------------------------ |
| RTM-00 | Decompose the task, route single-owner work, and check the Definition of Done | lead-orchestrator | orchestration         | Done   | Session report records routing, specialist output, and the DoD result.   |
| ST-01  | Derive Gherkin acceptance criteria for SHOP-1042                              | business-analyst  | requirements-analysis | Done   | Gherkin and 5 draft cases recorded for SHOP-1042.                        |
| ST-02  | Map acceptance criteria onto the Playwright suite                             | test-automation   | playwright-suite      | Done   | 5 cases mapped. Draft spec: examples/generated/promo-code.draft.spec.ts. |
| ST-03  | Validate sample order-ledger totals                                           | test-automation   | data-validation       | Done   | 2 ledger rows checked against the 8% tax rule.                           |
| ST-04  | Review the working tree for committed secrets                                 | security-review   | security-review       | Done   | Scanned the working tree. No blocking secrets.                           |

## Business analyst

A shopper can apply one promo code on the checkout information step. SAVE10 takes 10% off the item subtotal before 8% tax. Invalid, empty, and extra codes do not change that total.

The business analyst stops at acceptance criteria and draft cases. It does not author a Playwright spec.

| ID    | Priority | Type     | Title                                       |
| ----- | -------- | -------- | ------------------------------------------- |
| TC-01 | P0       | positive | SAVE10 discounts the subtotal before tax    |
| TC-02 | P0       | negative | Unknown code is rejected                    |
| TC-03 | P1       | edge     | Removing a code restores the original total |
| TC-04 | P1       | edge     | A second code does not stack                |
| TC-05 | P2       | edge     | A blank code does not change the total      |

### Gherkin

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

## Test automation

This agent owns the Playwright suite, reporting artifacts, and data-validation helpers. It stays out of CI and container files.

| Case  | Suite target                                  | Notes                                                                                       |
| ----- | --------------------------------------------- | ------------------------------------------------------------------------------------------- |
| TC-01 | `examples/generated/promo-code.draft.spec.ts` | SauceDemo has no promo field. The draft stays outside tests/, and npm test does not run it. |
| TC-02 | `examples/generated/promo-code.draft.spec.ts` | SauceDemo has no promo field. The draft stays outside tests/, and npm test does not run it. |
| TC-03 | `examples/generated/promo-code.draft.spec.ts` | SauceDemo has no promo field. The draft stays outside tests/, and npm test does not run it. |
| TC-04 | `examples/generated/promo-code.draft.spec.ts` | SauceDemo has no promo field. The draft stays outside tests/, and npm test does not run it. |
| TC-05 | `examples/generated/promo-code.draft.spec.ts` | SauceDemo has no promo field. The draft stays outside tests/, and npm test does not run it. |

Draft spec already in the repo: `examples/generated/promo-code.draft.spec.ts`.

### Data validation

- Pass: ORD-1001 matches item total 26.99, tax 2.16, total 29.15.
- Pass: ORD-1002 matches item total 29.99, tax 2.40, total 32.39.

Left untouched:

- `.github/workflows/ci.yml`
- `Dockerfile`
- `docker-compose.yml`

## Security review

Scanned the working tree. `.gitignore` covers `.env`: yes.

No secret findings.
