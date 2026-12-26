import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { argString, isDirectRun, parseArgs, runCli } from '../ai/cli';
import { defaultDemoTask, runSession } from './orchestrator';
import { renderSession } from './render';

const help = `Usage: npm run agents:demo -- [options]

Options:
  --task <text>           Task for the lead orchestrator
  --requirement <id>      Requirement id, e.g. SHOP-1042
  --out <path>            Markdown report (default: reports/agents/session.md)
  --help                  Show this help

Runs the AI agentic automation demo with sample data. No API key is required.
`;

export const defaultSessionReport = 'reports/agents/session.md';

async function main(): Promise<number> {
  const args = parseArgs(process.argv.slice(2));
  if (args.has('help')) {
    console.log(help);
    return 0;
  }

  const session = await runSession({
    task: argString(args, 'task') ?? defaultDemoTask(),
    requirementId: argString(args, 'requirement'),
  });
  const markdown = renderSession(session);
  const outPath = argString(args, 'out') ?? defaultSessionReport;
  await mkdir(path.dirname(outPath), { recursive: true });
  await writeFile(outPath, markdown, 'utf8');
  console.log(markdown);
  console.error(`Wrote ${outPath}`);
  return session.definitionOfDone.passed ? 0 : 1;
}

if (isDirectRun(import.meta.url)) {
  void runCli(main);
}
