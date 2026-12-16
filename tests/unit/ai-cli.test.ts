import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const repoRoot = fileURLToPath(new URL('../..', import.meta.url));

function envWithoutKey(): NodeJS.ProcessEnv {
  const dir = mkdtempSync(path.join(tmpdir(), 'qa-ai-'));
  const envFile = path.join(dir, '.env');
  writeFileSync(envFile, '');
  const env: NodeJS.ProcessEnv = { ...process.env, DOTENV_CONFIG_PATH: envFile };
  delete env.OPENAI_API_KEY;
  delete env.OPENAI_BASE_URL;
  delete env.OPENAI_MODEL;
  return env;
}

function runScript(
  script: string,
  args: string[],
): { status: number | null; stdout: string; stderr: string } {
  const result = spawnSync(process.execPath, ['--import', 'tsx', script, ...args], {
    cwd: repoRoot,
    env: envWithoutKey(),
    encoding: 'utf8',
  });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

test('generate-tests prints help without calling a model', () => {
  const result = runScript('src/ai/generate-tests.ts', ['--help']);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Usage:/);
  assert.doesNotMatch(result.stdout, /Skipping AI step/);
});

test('generate-tests exits 0 when no API key is set', () => {
  const result = runScript('src/ai/generate-tests.ts', [
    '--story',
    'As a shopper I want to log in',
  ]);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Skipping AI step: OPENAI_API_KEY is not set/);
  assert.match(result.stdout, /docs\/sample-generated-test-cases\.md/);
  assert.equal(result.stderr, '');
});

test('triage exits 0 when no API key is set', () => {
  const result = runScript('src/ai/triage.ts', []);
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /Skipping AI step: OPENAI_API_KEY is not set/);
  assert.match(result.stdout, /docs\/sample-triage-report\.md/);
  assert.equal(result.stderr, '');
});
