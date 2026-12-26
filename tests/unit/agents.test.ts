import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { analyseRequirement } from '../../src/agents/business-analyst';
import { isRequirementId } from '../../src/agents/ids';
import { defaultDemoTask, runSession } from '../../src/agents/orchestrator';
import { loadRequirement } from '../../src/agents/requirements';
import { routeTask } from '../../src/agents/routing';
import { buildSampleSession, sampleSessionPath } from '../../src/agents/samples';
import { reviewSecrets } from '../../src/agents/security-review';
import { pipelineBoundary } from '../../src/agents/test-automation';

const repoRoot = fileURLToPath(new URL('../..', import.meta.url));

test('requirement ids use the portfolio project key or NO-TICKET', () => {
  assert.equal(isRequirementId('SHOP-1042'), true);
  assert.equal(isRequirementId('NO-TICKET-1'), true);
  assert.equal(isRequirementId('promo-code'), false);
  assert.equal(isRequirementId('SHOP'), false);
});

test('the default task routes analysis, suite work, data checks, and security', () => {
  assert.deepEqual(routeTask(defaultDemoTask()), [
    'requirements-analysis',
    'playwright-suite',
    'data-validation',
    'security-review',
  ]);
});

test('a secrets-only task stays with the security reviewer', () => {
  assert.deepEqual(routeTask('Review this diff for committed secrets'), ['security-review']);
});

test('a pipeline task stays with the orchestrator and still gets a security review', () => {
  assert.deepEqual(routeTask('Update the GitHub Actions workflow'), [
    'ci-onboarding',
    'security-review',
  ]);
});

test('the business analyst returns Gherkin and cases without a Playwright spec', async () => {
  const requirement = await loadRequirement('SHOP-1042', repoRoot);
  const analysis = analyseRequirement(requirement);
  assert.equal(analysis.requirementId, 'SHOP-1042');
  assert.match(analysis.gherkin, /Feature: Promo code at checkout/);
  assert.equal(analysis.cases.length, 5);
  assert.equal('playwrightSpec' in analysis, false);
});

test('the default demo session meets the Definition of Done', async () => {
  const session = await runSession({
    task: defaultDemoTask(),
    requirementId: 'SHOP-1042',
    rootDir: repoRoot,
  });
  assert.equal(
    session.definitionOfDone.passed,
    true,
    JSON.stringify(session.definitionOfDone.checks),
  );
  assert.equal(session.analyst?.cases.length, 5);
  assert.equal(session.automation?.mappings.length, 5);
  assert.equal(
    session.automation?.dataChecks.every((check) => check.passed),
    true,
  );
  assert.deepEqual(session.automation?.stayedOutOf, [...pipelineBoundary()]);
  assert.equal(
    session.security?.findings.some((finding) => finding.severity === 'blocking'),
    false,
  );
  assert.equal((session.security?.scannedFiles ?? 0) > 0, true);
  assert.equal(
    session.subtasks.every((subtask) => subtask.status === 'Done'),
    true,
  );
});

test('security review flags a quoted secret assignment and ignores public demo passwords', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'qa-agents-'));
  mkdirSync(path.join(dir, 'src'));
  writeFileSync(path.join(dir, '.gitignore'), '.env\n');
  writeFileSync(path.join(dir, 'src', 'users.ts'), "const password = 'secret_sauce';\n");
  const leaked = ['portfolio', 'demo', 'not', 'a', 'real', 'key', '0001'].join('_');
  const keyName = ['api', 'key'].join('_');
  writeFileSync(
    path.join(dir, 'src', 'leak.ts'),
    `const ${keyName} = ${JSON.stringify(leaked)};\n`,
  );

  const clean = await reviewSecrets(dir);
  assert.equal(
    clean.findings.some((finding) => finding.file === 'src/users.ts'),
    false,
  );
  assert.equal(
    clean.findings.some(
      (finding) => finding.rule === 'assigned-secret' && finding.file === 'src/leak.ts',
    ),
    true,
  );
});

test('agents:demo prints help and runs without an API key', () => {
  const help = spawnSync(process.execPath, ['--import', 'tsx', 'src/agents/demo.ts', '--help'], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  assert.equal(help.status, 0, help.stderr);
  assert.match(help.stdout, /Usage:/);

  const outDir = mkdtempSync(path.join(tmpdir(), 'qa-agents-demo-'));
  const outFile = path.join(outDir, 'session.md');
  const env = { ...process.env };
  delete env.OPENAI_API_KEY;
  const result = spawnSync(
    process.execPath,
    ['--import', 'tsx', 'src/agents/demo.ts', '--out', outFile],
    { cwd: repoRoot, env, encoding: 'utf8' },
  );
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /AI agentic automation session/);
  assert.match(result.stdout, /Definition of Done:\*\* passed/);
  assert.match(readFileSync(outFile, 'utf8'), /SHOP-1042/);
});

test('the committed agent session sample matches the renderer', async () => {
  const expected = await buildSampleSession();
  const actual = readFileSync(path.join(repoRoot, sampleSessionPath), 'utf8');
  assert.equal(actual, expected);
});
