import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { authSuccessSchema } from '../../src/api/schemas';
import { extractJson } from '../../src/ai/llm';
import { collectFailures } from '../../src/ai/parse-report';
import { renderTriage } from '../../src/ai/render';
import {
  buildSampleDocuments,
  sampleCasesPath,
  sampleSpecPath,
  sampleTriagePath,
} from '../../src/ai/render-samples';
import { triageResponseSchema } from '../../src/ai/schemas';
import { sampleReport } from '../../examples/fixtures/sample-report';
import { triageResponse } from '../../examples/fixtures/triage';

test('collectFailures keeps failed and flaky tests and skips passes', () => {
  const failures = collectFailures(sampleReport);
  assert.deepEqual(
    failures.map((failure) => failure.id),
    ['F1', 'F2'],
  );
  assert.equal(failures[0]?.status, 'failed');
  assert.equal(failures[0]?.project, 'chromium');
  assert.equal(failures[0]?.title, 'Checkout › completes a purchase and charges 8% tax');
  assert.equal(failures[1]?.status, 'flaky');
  assert.equal(failures[1]?.project, 'webkit');
  assert.deepEqual(
    failures[1]?.attachments.map((attachment) => attachment.name),
    ['screenshot', 'trace'],
  );
  assert.equal(
    failures.some((failure) => failure.title.includes('cancelled')),
    false,
  );
});

test('collectFailures strips ANSI codes from the error', () => {
  const [failure] = collectFailures({
    suites: [
      {
        title: 'demo.spec.ts',
        specs: [
          {
            title: 'fails',
            file: 'tests/e2e/demo.spec.ts',
            line: 3,
            tests: [
              {
                projectName: 'chromium',
                status: 'unexpected',
                results: [
                  {
                    status: 'failed',
                    duration: 10,
                    error: { message: '\u001b[31mError: boom\u001b[0m' },
                  },
                ],
              },
            ],
          },
        ],
      },
    ],
  });
  assert.equal(failure?.errorMessage, 'Error: boom');
  assert.equal(failure?.id, 'F1');
  assert.equal(failure?.line, 3);
});

test('an empty report has nothing to triage', () => {
  assert.deepEqual(collectFailures({}), []);
  assert.deepEqual(collectFailures({ suites: [] }), []);
});

test('triage markdown says when the model skipped a failure', () => {
  const failures = collectFailures(sampleReport);
  const markdown = renderTriage({
    response: { ...triageResponse, items: triageResponse.items.slice(0, 1) },
    failures,
  });
  assert.match(markdown, /did not classify this failure/);
  assert.match(markdown, /Product bug/);
});

test('the triage schema rejects an unknown classification', () => {
  const parsed = triageResponseSchema.safeParse({
    summary: 'Something failed.',
    items: [
      {
        id: 'F1',
        classification: 'bug',
        confidence: 'high',
        likelyCause: 'Unknown.',
        suggestedFix: 'Look again.',
      },
    ],
  });
  assert.equal(parsed.success, false);
});

test('a token schema rejects the bad-credentials payload', () => {
  assert.equal(authSuccessSchema.safeParse({ reason: 'Bad credentials' }).success, false);
});

test('extractJson reads fenced JSON and JSON surrounded by prose', () => {
  const fenced = extractJson('```json\n{"feature":"Login"}\n```') as { feature: string };
  assert.equal(fenced.feature, 'Login');

  const prose = extractJson('Here you go:\n{"ok":true}\nThanks.') as { ok: boolean };
  assert.equal(prose.ok, true);

  const nested = extractJson(
    '{"playwrightSpec":"test(\\"x\\", () => { expect(1).toBe(1); });"}',
  ) as { playwrightSpec: string };
  assert.match(nested.playwrightSpec, /expect\(1\)/);
});

test('extractJson rejects text that has no object', () => {
  assert.throws(() => extractJson('no json here'), /JSON/);
});

test('committed samples match the renderer', async () => {
  const documents = await buildSampleDocuments();
  const [cases, triage, spec] = await Promise.all([
    readFile(sampleCasesPath, 'utf8'),
    readFile(sampleTriagePath, 'utf8'),
    readFile(sampleSpecPath, 'utf8'),
  ]);
  assert.equal(cases, documents.cases);
  assert.equal(triage, documents.triage);
  assert.equal(spec, documents.spec);
});
