import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import type { SecurityFinding, SecurityOutput } from './types';

const skipDirs = new Set([
  '.git',
  'node_modules',
  'reports',
  'playwright-report',
  'test-results',
  'blob-report',
  'coverage',
  'playwright',
]);

const textExtensions = new Set([
  '.ts',
  '.js',
  '.json',
  '.md',
  '.yml',
  '.yaml',
  '.txt',
  '.example',
  '.env',
]);

/** Public demo values printed by the practice sites. Not credentials. */
const publicDemoValues = new Set(['secret_sauce', 'password123', 'not-the-password']);

const assignedSecret =
  /(?:api[_-]?key|secret|token|password|credential)s?\s*[:=]\s*['"]([^'"]+)['"]/gi;

const providerPatterns: { rule: string; pattern: RegExp }[] = [
  { rule: 'private-key', pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  { rule: 'aws-access-key', pattern: /\bAKIA[0-9A-Z]{16}\b/ },
  { rule: 'github-token', pattern: /\bgh[pousr]_[A-Za-z0-9]{20,}\b/ },
  { rule: 'openai-style-key', pattern: /\bsk-[A-Za-z0-9]{20,}\b/ },
];

function isTextFile(filePath: string): boolean {
  const base = path.basename(filePath);
  if (base === '.env' || base === '.env.example' || base === '.gitignore') return true;
  return textExtensions.has(path.extname(filePath));
}

async function walk(rootDir: string, current: string, files: string[]): Promise<void> {
  const entries = await readdir(current, { withFileTypes: true });
  for (const entry of entries) {
    if (skipDirs.has(entry.name)) continue;
    const full = path.join(current, entry.name);
    if (entry.isDirectory()) {
      await walk(rootDir, full, files);
      continue;
    }
    if (entry.isFile() && isTextFile(full)) files.push(full);
  }
}

function relative(rootDir: string, filePath: string): string {
  return path.relative(rootDir, filePath).split(path.sep).join('/');
}

function redact(value: string): string {
  if (value.length <= 4) return '****';
  return `${value.slice(0, 2)}…${value.slice(-2)}`;
}

function scanLine(file: string, line: string, lineNumber: number): SecurityFinding[] {
  const findings: SecurityFinding[] = [];

  for (const { rule, pattern } of providerPatterns) {
    if (pattern.test(line)) {
      findings.push({
        severity: 'blocking',
        file,
        line: lineNumber,
        rule,
        detail: 'A credential-shaped value is present. Remove it and rotate the real secret.',
      });
    }
    pattern.lastIndex = 0;
  }

  assignedSecret.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = assignedSecret.exec(line)) !== null) {
    const value = match[1] ?? '';
    if (!value || publicDemoValues.has(value)) continue;
    if (value.includes('${{') || value.startsWith('${') || value.startsWith('process.env'))
      continue;
    findings.push({
      severity: 'blocking',
      file,
      line: lineNumber,
      rule: 'assigned-secret',
      detail: `A secret-like assignment uses the value ${redact(value)}. Keep real values out of the repo.`,
    });
  }

  return findings;
}

async function gitignoreCoversEnv(rootDir: string): Promise<boolean> {
  try {
    const contents = await readFile(path.join(rootDir, '.gitignore'), 'utf8');
    return contents.split('\n').some((line) => line.trim() === '.env');
  } catch {
    return false;
  }
}

async function localEnvFinding(rootDir: string, covered: boolean): Promise<SecurityFinding | null> {
  try {
    await stat(path.join(rootDir, '.env'));
  } catch {
    return null;
  }
  if (covered) {
    return {
      severity: 'advisory',
      file: '.env',
      line: null,
      rule: 'local-env',
      detail: 'A local .env file is present and gitignored. Do not commit it.',
    };
  }
  return {
    severity: 'blocking',
    file: '.env',
    line: null,
    rule: 'committed-env',
    detail: '.env exists and .gitignore does not list it.',
  };
}

export async function reviewSecrets(rootDir = process.cwd()): Promise<SecurityOutput> {
  const files: string[] = [];
  await walk(rootDir, rootDir, files);

  const findings: SecurityFinding[] = [];
  for (const filePath of files) {
    const rel = relative(rootDir, filePath);
    if (rel === '.env') continue;
    const contents = await readFile(filePath, 'utf8');
    contents.split('\n').forEach((line, index) => {
      findings.push(...scanLine(rel, line, index + 1));
    });
  }

  const covered = await gitignoreCoversEnv(rootDir);
  if (!covered) {
    findings.push({
      severity: 'blocking',
      file: '.gitignore',
      line: null,
      rule: 'gitignore-env',
      detail: '.gitignore must list .env so a local key file cannot be committed by accident.',
    });
  }

  const envFinding = await localEnvFinding(rootDir, covered);
  if (envFinding) findings.push(envFinding);

  return {
    scannedFiles: files.length,
    findings,
    gitignoreCoversEnv: covered,
  };
}

export function blockingFindings(output: SecurityOutput): SecurityFinding[] {
  return output.findings.filter((finding) => finding.severity === 'blocking');
}
