import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import prettier from 'prettier';
import { isDirectRun, runCli } from '../ai/cli';
import { defaultDemoTask, runSession } from './orchestrator';
import { renderSession } from './render';

export const sampleSessionPath = 'docs/sample-agent-session.md';

function note(): string {
  return [
    '> Sample output from `npm run agents:samples`. The body is produced by `src/agents/render.ts` from the offline demo.',
    '> `npm run agents:demo` prints the same body. No API key is required.',
    '',
    '',
  ].join('\n');
}

export async function buildSampleSession(): Promise<string> {
  const session = await runSession({ task: defaultDemoTask(), requirementId: 'SHOP-1042' });
  if (!session.definitionOfDone.passed) {
    throw new Error('The sample agent session did not meet the Definition of Done.');
  }
  const source = note() + renderSession(session);
  const config = await prettier.resolveConfig(sampleSessionPath);
  return prettier.format(source, { ...config, filepath: sampleSessionPath });
}

async function main(): Promise<number> {
  const markdown = await buildSampleSession();
  await mkdir(path.dirname(sampleSessionPath), { recursive: true });
  await writeFile(sampleSessionPath, markdown);
  console.log(`Wrote ${sampleSessionPath}`);
  return 0;
}

if (isDirectRun(import.meta.url)) {
  void runCli(main);
}
