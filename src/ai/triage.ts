import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { playwrightJsonReport, triageReportPath } from '../reporting/paths';
import { argString, isDirectRun, parseArgs, runCli } from './cli';
import { missingKeyMessage, readAiConfig } from './env';
import { completeJson } from './llm';
import { collectFailures } from './parse-report';
import { triageSystemPrompt, triageUserPrompt } from './prompts';
import { renderTriage } from './render';
import { formatZodError, triageResponseSchema } from './schemas';

const help = `Usage: npm run ai:triage -- [options]

Options:
  --results <path>   Playwright JSON report (default: test-results.json)
  --out <path>       Markdown summary (default: reports/triage.md)
  --help             Show this help

Reads OPENAI_API_KEY, optional OPENAI_BASE_URL, and optional OPENAI_MODEL.
Without a key the command exits 0 and does not read failures into a model.
`;

async function main(): Promise<number> {
  const args = parseArgs(process.argv.slice(2));
  if (args.has('help')) {
    console.log(help);
    return 0;
  }

  const config = readAiConfig();
  if (!config) {
    console.log(missingKeyMessage('docs/sample-triage-report.md'));
    return 0;
  }

  const resultsPath = argString(args, 'results') ?? playwrightJsonReport;
  let rawReport: string;
  try {
    rawReport = await readFile(resultsPath, 'utf8');
  } catch {
    console.log(`No Playwright JSON report at ${resultsPath}. Run npm test first.`);
    return 0;
  }

  let report: unknown;
  try {
    report = JSON.parse(rawReport) as unknown;
  } catch {
    throw new Error(`Playwright report at ${resultsPath} is not valid JSON.`);
  }

  const failures = collectFailures(report);
  if (failures.length === 0) {
    console.log('No failed, flaky, or timed-out tests to triage.');
    return 0;
  }

  const selected = failures.slice(0, 20);
  const raw = await completeJson(config, triageSystemPrompt, triageUserPrompt(selected));
  const parsed = triageResponseSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(
      `Model JSON did not match the triage schema:\n${formatZodError(parsed.error)}\nThe raw message is in reports/llm-last.txt.`,
    );
  }

  let summary = parsed.data.summary;
  if (failures.length > selected.length) {
    summary = `${summary}\n\nOnly the first ${selected.length} of ${failures.length} failures were sent to the model.`;
  }

  const markdown = renderTriage({
    response: { ...parsed.data, summary },
    failures: selected,
  });
  const outPath = argString(args, 'out') ?? triageReportPath;
  await mkdir(path.dirname(outPath), { recursive: true });
  await writeFile(outPath, markdown, 'utf8');
  console.log(markdown);
  console.error(`Wrote ${outPath}`);
  return 0;
}

if (isDirectRun(import.meta.url)) {
  void runCli(main);
}
