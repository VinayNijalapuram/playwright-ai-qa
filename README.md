# QA automation portfolio

Playwright UI and API tests, an accessibility check, and two optional LLM tools for generating test cases and triaging failures. Built as a project a QA automation engineer or SDET can run, walk through in an interview, and point at in a pull request.

The practice targets are public:

- UI: [SauceDemo](https://www.saucedemo.com)
- API: [Restful-Booker](https://restful-booker.herokuapp.com)

`npm test` does not call a model. The AI scripts exit cleanly when `OPENAI_API_KEY` is unset.

## What this shows

- Page objects, fixtures, and `data-test` selectors for a real checkout flow: login, catalog, cart, checkout, and negative cases.
- The same UI specs on Chromium, Firefox, and WebKit, with one login saved as `storageState`.
- API CRUD, auth, status codes, and Zod schemas against Restful-Booker, including the status codes that API actually returns.
- One `@axe-core/playwright` check that fails on serious or critical WCAG 2.0 A/AA issues.
- An OpenAI-compatible generator and a failure-triage step. Model JSON is validated before anything is written. The Markdown is rendered by this repo, so a bad model response cannot invent the report format.
- GitHub Actions that typechecks, lints, tests, and uploads the HTML report, traces, and JSON results. Triage runs only when the `OPENAI_API_KEY` secret is present.

## Architecture

```mermaid
flowchart TD
  subgraph suite [npm test]
    unit[Unit tests]
    setup[Auth setup]
    ui[UI specs]
    api[API specs]
    a11y[Axe on inventory]
  end

  subgraph browsers [Browsers]
    chromium[Chromium]
    firefox[Firefox]
    webkit[WebKit]
  end

  setup --> ui
  ui --> chromium
  ui --> firefox
  ui --> webkit
  a11y --> chromium
  ui --> sauce[SauceDemo]
  a11y --> sauce
  api --> booker[Restful-Booker]

  json[test-results.json]
  suite --> json

  subgraph optional [Optional, needs OPENAI_API_KEY]
    generate[ai:generate]
    triage[ai:triage]
  end

  story[User story] --> generate
  json --> triage
  generate --> model[OpenAI-compatible chat API]
  triage --> model
  generate --> cases[Markdown cases and a draft spec]
  triage --> report[reports/triage.md]
```

The generator and the triage step sit beside the suite. A red test stays red after triage. The report is advisory.

## Repository layout

```text
src/
  pages/            login, inventory, details, cart, checkout
  fixtures/         ui page objects and the Booker client
  api/              BookerClient and Zod schemas
  data/             catalog, users, checkout customer, tax math
  ai/               CLI, prompts, JSON extraction, renderer
  reporting/        output paths
tests/
  setup/            one Chromium login, saved for the UI projects
  e2e/              auth, inventory, cart, checkout, known defects
  api/              auth and booking CRUD
  a11y/             inventory, Chromium only
  unit/             tax math, report parsing, AI CLI with no key
examples/
  stories/          promo-code user story
  fixtures/         payloads the sample renderer reads
  generated/        draft Playwright spec from that payload
docs/
  sample-generated-test-cases.md
  sample-triage-report.md
.github/workflows/ci.yml
```

## Run it locally

Node 20 or newer. This repo is developed on Node 22 (`.nvmrc`).

```bash
npm ci
npx playwright install
npm test
```

`npm test` runs the unit tests, then Playwright. Open the HTML report with:

```bash
npm run report
```

Other scripts:

| Script                            | What it runs                              |
| --------------------------------- | ----------------------------------------- |
| `npm run test:e2e`                | UI specs on Chromium, Firefox, and WebKit |
| `npm run test:api`                | Restful-Booker                            |
| `npm run test:a11y`               | Axe on the inventory page                 |
| `npm run test:smoke`              | Tests tagged `@smoke`                     |
| `npm run test:chromium`           | UI specs on Chromium only                 |
| `npm run check`                   | Typecheck, ESLint, Prettier, unit tests   |
| `npm run lint` / `npm run format` | ESLint and Prettier                       |

Copy `.env.example` to `.env` only if you want the AI scripts or a different base URL. There are no secrets in the example file. The SauceDemo password `secret_sauce` is the public demo password printed on the login page.

Local runs retry once. CI retries twice. Traces are kept on the first retry, screenshots only on failure. That is there because SauceDemo and Restful-Booker are shared public sites. A retry hides a blip. It does not hide a broken assertion: run with `--retries=0` when you are changing a spec.

## AI tools

Both commands read `OPENAI_API_KEY`, and optionally `OPENAI_BASE_URL` (default `https://api.openai.com/v1`) and `OPENAI_MODEL` (default `gpt-4o-mini`). Any OpenAI-compatible chat endpoint works. If `gpt-4o-mini` is retired, set `OPENAI_MODEL`.

With no key, each command prints a skip message and exits 0. It does that before it reads a story or a results file, so a forgotten key never sends failures anywhere.

```text
Skipping AI step: OPENAI_API_KEY is not set.
The Playwright suite does not call a model and does not need this key.
```

Generate cases from a story. `--spec` also writes a draft spec. Drafts are not under `tests/`, and Playwright ignores `examples/`, so `npm test` never executes them.

```bash
npm run ai:generate -- --file examples/stories/promo-code.md --spec
npm run ai:generate -- --story "A shopper can filter the catalog by price."
```

Triage the last Playwright JSON report:

```bash
npm test
npm run ai:triage
```

The default report is `reports/triage.md`. Pass `--results` and `--out` to point elsewhere.

What the model returns is parsed as JSON (fenced or surrounded by prose), checked with Zod, and then rendered by `src/ai/render.ts`. The renderer counts failures itself. If the model skips an id, the report says so. Extra ids are listed and ignored. Classifications are `product-bug`, `flaky`, `test-issue`, and `environment`.

### Sample output

The files under `docs/` and `examples/generated/` are real output of this repo's renderer. They are produced by `npm run ai:samples` from `examples/fixtures/`. A unit test fails if those files drift from the renderer. They are not a transcript of a live model call. With a key, `ai:generate` and `ai:triage` print the same kind of Markdown after the response passes the schema.

- [Generated cases](docs/sample-generated-test-cases.md) for a SAVE10 promo story: a table, five cases, and Gherkin. Worked numbers: backpack `$29.99`, 10% off, item total `$26.99`, tax `$2.16`, total `$29.15`.
- [Draft spec](examples/generated/promo-code.draft.spec.ts) for that story. The promo test ids are part of the story. SauceDemo does not have them, so the draft is an example of generated code, not a spec this suite runs.
- [Triage report](docs/sample-triage-report.md) for two fixture failures: a tax mismatch classified as a product bug, and a WebKit logout that passed on retry classified as flaky.

Live model output goes to `reports/`, which is gitignored, along with `reports/llm-last.txt` (the raw message, kept when schema validation fails).

## Accessibility

`tests/a11y/inventory.a11y.spec.ts` runs axe with the `wcag2a` and `wcag2aa` tags on the logged-in inventory page. Serious and critical violations fail the test. The full summary is attached to the Playwright report as `axe-inventory.json`. The check is Chromium-only: axe is a page audit, and repeating it on three engines would not add a product signal. There is no screenshot baseline. SauceDemo's catalog images and the `visual_user` account are a poor target for pixel diffs.

## Practices worth opening in an interview

**Selectors follow the app.** SauceDemo uses `data-test`, so `playwright.config.ts` sets `testIdAttribute`. Add-to-cart ids are computed (`add-to-cart-sauce-labs-backpack`, including the awkward `test.allthethings()` shirt). `inventoryActionTestId` in `src/data/products.ts` uses the same template, and a unit test locks it.

**Page objects act. Specs assert.** Login, inventory, details, cart, and checkout expose locators and actions. Expectations stay in the specs, which is also what `eslint-plugin-playwright` wants to see inside each test.

**One login, three browsers.** `tests/setup/auth.setup.ts` signs in as `standard_user` and saves `playwright/.auth/`. Chromium, Firefox, and WebKit reuse it. Auth and defect specs clear that state because they have to see the login form. The session cookie lasts about ten minutes, so setup runs at the start of the suite.

**The cart's accessible name is part of the contract.** The badge is absent at zero. At one item the app's accessible name is `Cart, 1 items`. `tests/e2e/inventory.spec.ts` asserts that string and comments on it.

**Tax is the app's formula.** Item total is the raw sum. Tax is `(subtotal * 0.08).toFixed(2)`. The grand total adds those and formats again. Backpack plus bike light is `$39.98`, tax `$3.20`, total `$43.18`. `checkoutTotals` mirrors that, and `tests/unit/catalog.test.ts` locks the cents.

**Known demo defects are characterization tests.** `tests/e2e/defects.spec.ts` pins behavior SauceDemo ships on purpose. `problem_user` opens the next product id (backpack opens the fleece jacket) and drops odd item ids when adding to the cart. `error_user` throws inside the description (`This component failed to render!`). The bundle still contains fallback copy, and the page the shopper sees omits the description while the name and price stay. A failure in this file means the demo changed. `performance_glitch_user` waits five seconds on purpose and is not used.

**The API tests describe the service that is deployed.** Restful-Booker returns HTTP 200 and `{ "reason": "Bad credentials" }` for a bad login, not 401. A body missing required fields comes back as 500. Delete with a valid token returns 201. Update and delete without a token return 403, and the booking is unchanged. `src/api/schemas.ts` rejects the bad-credentials body as a token. The client refuses to put a token with unexpected characters into the `Cookie` header.

**Shared test ids need a tighter scope.** Every catalog card has `data-test="inventory-item"`, and the details card uses it too. The address updates before the catalog unmounts, so a bare `getByTestId('inventory-item-name')` hits strict mode on the six catalog names. `DetailsPage` scopes to `.inventory_details_desc_container`, which exists only on the details view. The menu icon is the same kind of issue: the accessible button is `Open Menu`, and the image underneath intercepts a click on the icon.

**AI output is untrusted input.** The prompt asks for JSON. `extractJson` accepts fences or surrounding prose. Zod rejects an unknown classification. The renderer, not the model, computes the counts. Triage sends at most 20 failures. Without a key, the process exits before reading the results file.

## CI

[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on push and pull request, on Node 22:

1. `npm ci`, typecheck, ESLint, Prettier
2. `npx playwright install --with-deps`
3. `npm test`
4. Upload `playwright-report/`, `test-results/`, and `test-results.json` (14 days)
5. If the `OPENAI_API_KEY` secret is set, run `npm run ai:triage` and upload `reports/triage.md`

GitHub does not allow secrets inside `if:`, so a shell step writes `enabled=true` or `enabled=false` to the step output. One job is enough: the Playwright projects already fan out across browsers, and a browser matrix would run the API tests three times.

This workflow runs on GitHub. Publishing the Origin draft, or pushing the branch to a GitHub repository you own, is what turns it on. Add `OPENAI_API_KEY` (and, if you need them, `OPENAI_BASE_URL` and `OPENAI_MODEL`) as repository secrets.

## Latest local run

`npm ci && npx playwright install && npm test` against the live practice sites:

- 15 unit tests passed.
- 98 Playwright tests passed: 1 auth setup, 28 UI specs on each of Chromium, Firefox, and WebKit (84), 12 API tests, 1 accessibility test.
- 113 tests in total, 0 failed.

Those counts are the last clean run recorded while this README was written. Re-run `npm test` before an interview so you can talk about the current result, including any retry the public sites needed.

## Your next steps

1. The Origin repository is still a private draft with a placeholder name. Say what you want it called (for example `qa-automation-portfolio`) and it can be published under that name. It stays private to you until you share it.
2. To show GitHub Actions to a recruiter, push this project to a GitHub repository of your own. The workflow file is already in `.github/workflows/ci.yml`.
3. AI is optional. Copy `.env.example` to `.env` and set `OPENAI_API_KEY` when you want to generate cases or triage a real failure. The committed samples are renderer output from fixtures, so the README still has something to open with no key.
4. `reports/`, `playwright-report/`, `test-results/`, and `playwright/.auth/` are gitignored. Do not commit a `.env`.
