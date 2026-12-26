import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import prettier from 'prettier';
import { isDirectRun, runCli } from '../ai/cli';
import { loadRequirement } from './schema';
import { coverRequirement, defaultRequirementPath } from './orchestrator';
import { renderAgentRun } from './render';

const repoRoot = fileURLToPath(new URL('../..', import.meta.url));

export const sampleAgentRunPath = 'docs/sample-agent-run.md';

function note(): string {
  return [
    '> Sample output from `npm run agents:sample`. The body is produced by `src/agents/render.ts` from a deterministic run of `examples/requirements/REQ-2041.json`.',
    '> `npm run agents:demo` prints the same body. No model call and no API key.',
    '',
    '',
  ].join('\n');
}

export async function buildSampleAgentRun(): Promise<string> {
  const requirementPath = defaultRequirementPath(repoRoot);
  const requirement = await loadRequirement(requirementPath);
  const run = await coverRequirement({
    repoRoot,
    requirement,
    requirementPath: path.relative(repoRoot, requirementPath),
  });
  if (!run.passed) {
    throw new Error('The sample agent run did not pass the Definition of Done.');
  }
  const config = await prettier.resolveConfig(sampleAgentRunPath);
  return prettier.format(note() + renderAgentRun(run), { ...config, filepath: sampleAgentRunPath });
}

async function main(): Promise<number> {
  const markdown = await buildSampleAgentRun();
  await mkdir(path.dirname(sampleAgentRunPath), { recursive: true });
  await writeFile(sampleAgentRunPath, markdown);
  console.log(`Wrote ${sampleAgentRunPath}`);
  return 0;
}

if (isDirectRun(import.meta.url)) {
  void runCli(main);
}
