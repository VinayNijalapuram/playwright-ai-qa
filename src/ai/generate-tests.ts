import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { argString, isDirectRun, parseArgs, runCli } from './cli';
import { missingKeyMessage, readAiConfig } from './env';
import { completeJson } from './llm';
import { generateSystemPrompt, generateUserPrompt } from './prompts';
import { renderTestCases } from './render';
import { formatZodError, generatedSuiteSchema } from './schemas';
import { generatedOutputDir } from '../reporting/paths';

const help = `Usage: npm run ai:generate -- [options]

Options:
  --story <text>   User story or feature description
  --file <path>    Read the story from a file
  --spec [path]    Also write a draft Playwright spec
  --out <path>     Write the Markdown cases to this file
  --help           Show this help

Reads OPENAI_API_KEY, optional OPENAI_BASE_URL, and optional OPENAI_MODEL.
Without a key the command exits 0 and does not call a model.
Live files are written under reports/generated/, which is gitignored.
`;

function slugify(value: string): string {
  const slug = value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return slug || 'test-cases';
}

async function readStory(args: ReturnType<typeof parseArgs>): Promise<string | undefined> {
  const story = argString(args, 'story');
  const file = argString(args, 'file');
  if (story && file) {
    throw new Error('Pass either --story or --file, not both.');
  }
  if (!file) return story;
  try {
    return await readFile(file, 'utf8');
  } catch (error) {
    const message = error instanceof Error ? error.message : 'read failed';
    throw new Error(`Could not read ${file}: ${message}`, { cause: error });
  }
}

async function main(): Promise<number> {
  const args = parseArgs(process.argv.slice(2));
  if (args.has('help')) {
    console.log(help);
    return 0;
  }

  const config = readAiConfig();
  if (!config) {
    console.log(missingKeyMessage('docs/sample-generated-test-cases.md'));
    return 0;
  }

  const story = await readStory(args);
  if (!story?.trim()) {
    console.error(help);
    return 1;
  }
  if (story.length > 20_000) {
    console.error('Story is longer than 20,000 characters. Trim it and try again.');
    return 1;
  }

  const withSpec = args.has('spec');
  const raw = await completeJson(config, generateSystemPrompt, generateUserPrompt(story, withSpec));
  const parsed = generatedSuiteSchema.safeParse(raw);
  if (!parsed.success) {
    throw new Error(
      `Model JSON did not match the test-case schema:\n${formatZodError(parsed.error)}\nThe raw message is in reports/llm-last.txt.`,
    );
  }

  const suite = parsed.data;
  if (withSpec && !suite.playwrightSpec) {
    throw new Error(
      'The model omitted playwrightSpec. Re-run with --spec, or check reports/llm-last.txt.',
    );
  }

  const markdown = renderTestCases(suite);
  const slug = slugify(suite.feature);
  const markdownPath = argString(args, 'out') ?? path.join(generatedOutputDir, `${slug}.md`);
  await mkdir(path.dirname(markdownPath), { recursive: true });
  await writeFile(markdownPath, markdown, 'utf8');

  const specFlag = args.get('spec');
  if (withSpec && suite.playwrightSpec) {
    const specPath =
      typeof specFlag === 'string'
        ? specFlag
        : path.join(generatedOutputDir, `${slug}.draft.spec.ts`);
    await mkdir(path.dirname(specPath), { recursive: true });
    await writeFile(specPath, suite.playwrightSpec, 'utf8');
    console.error(`Wrote ${specPath}`);
  }

  console.log(markdown);
  console.error(`Wrote ${markdownPath}`);
  return 0;
}

if (isDirectRun(import.meta.url)) {
  void runCli(main);
}
