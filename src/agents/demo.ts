import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { argString, isDirectRun, parseArgs, runCli } from '../ai/cli';
import { loadRequirement } from './schema';
import { coverRequirement, defaultRequirementPath } from './orchestrator';
import { renderAgentRun } from './render';
import { routingTable } from './routing';

const repoRoot = fileURLToPath(new URL('../..', import.meta.url));

const help = `Usage: npm run agents:demo -- [options]

Options:
  --requirement <path>  Requirement JSON (default examples/requirements/REQ-2041.json)
  --out <path>          Write the Markdown report to this file
  --routes              Print the routing table and exit
  --help                Show this help

Runs locally with sample data. Does not call a model and does not need an API key.
`;

async function main(): Promise<number> {
  const args = parseArgs(process.argv.slice(2));
  if (args.has('help')) {
    console.log(help);
    return 0;
  }

  if (args.has('routes')) {
    for (const route of routingTable()) {
      console.log(`${route.kind} -> ${route.owner} (${route.area}): ${route.reason}`);
    }
    return 0;
  }

  const requirementPath = path.resolve(
    repoRoot,
    argString(args, 'requirement') ?? defaultRequirementPath(repoRoot),
  );
  const requirement = await loadRequirement(requirementPath);
  const run = await coverRequirement({
    repoRoot,
    requirement,
    requirementPath: path.relative(repoRoot, requirementPath) || requirementPath,
  });
  const markdown = renderAgentRun(run);
  console.log(markdown);

  const out = argString(args, 'out');
  if (out) {
    const outPath = path.resolve(repoRoot, out);
    await mkdir(path.dirname(outPath), { recursive: true });
    await writeFile(outPath, markdown, 'utf8');
    console.error(`Wrote ${outPath}`);
  }

  return run.passed ? 0 : 1;
}

if (isDirectRun(import.meta.url)) {
  void runCli(main);
}
