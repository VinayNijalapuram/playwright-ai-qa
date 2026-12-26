import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { draftAcceptance, assertAnalystScope } from '../../src/agents/analyst';
import { assertAutomationPath, planAutomation } from '../../src/agents/automation';
import { coverRequirement } from '../../src/agents/orchestrator';
import { buildSampleAgentRun, sampleAgentRunPath } from '../../src/agents/write-sample';
import { loadRequirement, parseRequirement } from '../../src/agents/schema';
import { classifyPath, ownerForPath, routeWork } from '../../src/agents/routing';
import { scanContent } from '../../src/agents/security';
import { validateBookingRecord, validateCatalogRecords } from '../../src/validation/records';

const repoRoot = fileURLToPath(new URL('../..', import.meta.url));

test('requirement ids must use the public REQ-0000 form', () => {
  assert.throws(
    () =>
      parseRequirement({
        id: 'TICKET-12',
        title: 'Bad id',
        source: 'sample-tracker',
        story: 'A story.',
        assumptions: ['None.'],
        acceptance: [
          {
            id: 'AC-01',
            title: 'One',
            given: 'a',
            when: 'b',
            then: 'c',
            priority: 'P0',
            type: 'positive',
          },
        ],
        coverageHints: ['checkout'],
      }),
    /REQ-0000/,
  );
});

test('routing sends each kind of work to a single owner', () => {
  assert.equal(routeWork('derive-acceptance').owner, 'business-analyst');
  assert.equal(routeWork('author-playwright').owner, 'test-automation');
  assert.equal(routeWork('data-validation').owner, 'test-automation');
  assert.equal(routeWork('reporting-pipeline').owner, 'test-automation');
  assert.equal(routeWork('security-review').owner, 'security-review');
  assert.equal(routeWork('pipeline-change').owner, 'lead-orchestrator');
  assert.equal(ownerForPath('.github/workflows/ci.yml'), 'lead-orchestrator');
  assert.equal(classifyPath('tests/e2e/checkout.spec.ts'), 'author-playwright');
});

test('the business analyst drafts Gherkin and does not emit a Playwright spec', async () => {
  const requirement = await loadRequirement(
    path.join(repoRoot, 'examples/requirements/REQ-2041.json'),
  );
  const output = draftAcceptance(requirement);
  assert.equal(output.cases.length, 5);
  assert.match(output.gherkin, /Feature: Promo code at checkout/);
  assert.match(output.gherkin, /Scenario: SAVE10 discounts the subtotal before tax/);
  assert.doesNotMatch(JSON.stringify(output), /playwrightSpec|@playwright\/test/);
  assertAnalystScope(output);
});

test('test automation maps promo cases as draft-only and refuses pipeline files', async () => {
  const requirement = await loadRequirement(
    path.join(repoRoot, 'examples/requirements/REQ-2041.json'),
  );
  const analyst = draftAcceptance(requirement);
  const plan = planAutomation(requirement, analyst);
  assert.equal(
    plan.coverage.every((row) => row.status === 'draft-only'),
    true,
  );
  assert.match(plan.draftSpec, /REQ-2041/);
  assert.equal(
    plan.validation.every((check) => check.passed),
    true,
  );
  assert.throws(() => assertAutomationPath('.github/workflows/ci.yml'), /pipeline/);
});

test('API requirements map onto the existing booking specs', async () => {
  const requirement = await loadRequirement(
    path.join(repoRoot, 'examples/requirements/REQ-2042.json'),
  );
  const plan = planAutomation(requirement, draftAcceptance(requirement));
  assert.equal(
    plan.coverage.every((row) => row.status === 'covered'),
    true,
  );
  assert.equal(plan.coverage[0]?.location, 'tests/api/bookings.api.spec.ts');
});

test('security review flags a credential assignment and ignores public demo passwords', () => {
  const leaked = scanContent({
    path: 'examples/agents/leaked-assignment.txt',
    content: 'OPENAI_API_KEY=demo_not_a_real_key_123456\n',
  });
  assert.equal(
    leaked.some((finding) => finding.rule === 'credential-assignment'),
    true,
  );

  const demo = scanContent({
    path: 'src/data/users.ts',
    content: "password: 'secret_sauce'\n",
  });
  assert.equal(demo.length, 0);
});

test('the orchestrator demo passes the Definition of Done without a model', async () => {
  const requirementPath = path.join(repoRoot, 'examples/requirements/REQ-2041.json');
  const requirement = await loadRequirement(requirementPath);
  const run = await coverRequirement({
    repoRoot,
    requirement,
    requirementPath: 'examples/requirements/REQ-2041.json',
  });
  assert.equal(run.passed, true);
  assert.deepEqual(
    run.subtasks.map((task) => task.owner),
    ['business-analyst', 'test-automation', 'test-automation', 'security-review'],
  );
  assert.equal(run.traceability.length, 4);
  assert.equal(
    run.definitionOfDone.every((check) => check.passed),
    true,
  );
});

test('agents:demo prints help and runs with no API key', () => {
  const help = spawnSync(process.execPath, ['--import', 'tsx', 'src/agents/demo.ts', '--help'], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /Usage:/);

  const demo = spawnSync(process.execPath, ['--import', 'tsx', 'src/agents/demo.ts'], {
    cwd: repoRoot,
    encoding: 'utf8',
    env: { ...process.env, OPENAI_API_KEY: '' },
  });
  assert.equal(demo.status, 0, demo.stderr);
  assert.match(demo.stdout, /REQ-2041/);
  assert.match(demo.stdout, /Result: Done/);
});

test('catalog and booking record checks pass on the sample fixtures', () => {
  assert.equal(
    validateCatalogRecords().every((check) => check.passed),
    true,
  );
  assert.equal(
    validateBookingRecord({
      firstname: 'Ada',
      lastname: 'Lovelace',
      totalprice: 150,
      depositpaid: true,
      bookingdates: { checkin: '2026-07-01', checkout: '2026-07-04' },
    }).passed,
    true,
  );
});

test('committed agent sample matches the renderer', async () => {
  const expected = await buildSampleAgentRun();
  const actual = await readFile(sampleAgentRunPath, 'utf8');
  assert.equal(actual, expected);
});
