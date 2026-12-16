import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import prettier from 'prettier';
import { promoCodeResponse } from '../../examples/fixtures/promo-code';
import { sampleReport } from '../../examples/fixtures/sample-report';
import { triageResponse } from '../../examples/fixtures/triage';
import { isDirectRun, runCli } from './cli';
import { collectFailures } from './parse-report';
import { renderTestCases, renderTriage } from './render';
import { generatedSuiteSchema, triageResponseSchema } from './schemas';

export const sampleCasesPath = 'docs/sample-generated-test-cases.md';
export const sampleTriagePath = 'docs/sample-triage-report.md';
export const sampleSpecPath = 'examples/generated/promo-code.draft.spec.ts';

function note(source: string): string {
  return [
    `> Sample output from \`npm run ai:samples\`. The body is produced by \`src/ai/render.ts\` from \`${source}\`.`,
    '> The AI commands print the same body after a model response passes schema validation.',
    '',
    '',
  ].join('\n');
}

async function format(source: string, filepath: string): Promise<string> {
  const config = await prettier.resolveConfig(filepath);
  return prettier.format(source, { ...config, filepath });
}

export async function buildSampleDocuments(): Promise<{
  cases: string;
  triage: string;
  spec: string;
}> {
  const suite = generatedSuiteSchema.parse(promoCodeResponse);
  const triage = triageResponseSchema.parse(triageResponse);
  const failures = collectFailures(sampleReport);
  const spec = suite.playwrightSpec;
  if (!spec) throw new Error('Promo-code fixture is missing playwrightSpec.');

  return {
    cases: await format(
      note('examples/fixtures/promo-code.ts') + renderTestCases(suite),
      sampleCasesPath,
    ),
    triage: await format(
      note('examples/fixtures/sample-report.ts') + renderTriage({ response: triage, failures }),
      sampleTriagePath,
    ),
    spec: await format(spec, sampleSpecPath),
  };
}

async function main(): Promise<number> {
  const documents = await buildSampleDocuments();
  await mkdir(path.dirname(sampleCasesPath), { recursive: true });
  await mkdir(path.dirname(sampleSpecPath), { recursive: true });
  await writeFile(sampleCasesPath, documents.cases);
  await writeFile(sampleTriagePath, documents.triage);
  await writeFile(sampleSpecPath, documents.spec);
  console.log(`Wrote ${sampleCasesPath}`);
  console.log(`Wrote ${sampleTriagePath}`);
  console.log(`Wrote ${sampleSpecPath}`);
  return 0;
}

if (isDirectRun(import.meta.url)) {
  void runCli(main);
}
