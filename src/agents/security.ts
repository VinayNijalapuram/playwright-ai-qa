import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { SecurityFinding, SecurityOutput } from './types';

const publicDemoValues = new Set([
  'secret_sauce',
  'password123',
  'admin',
  'standard_user',
  '',
  'changeme',
  'your-key-here',
  '<redacted>',
]);

const assignmentPattern =
  /(?:api[_-]?key|secret|token|password|passwd|credential|authorization)\s*[:=]\s*['"]?([^\s'"]+)/gi;

const privateKeyPattern = /-----BEGIN [A-Z ]*PRIVATE KEY-----/;
const bearerPattern = /\bBearer\s+[A-Za-z0-9._-]{16,}\b/;
const liveKeyPattern = /\b(?:sk|rk)-[A-Za-z0-9]{20,}\b/;

export type ScanTarget = {
  path: string;
  content: string;
};

function isPlaceholder(value: string): boolean {
  const trimmed = value.replace(/[,;]+$/, '');
  if (publicDemoValues.has(trimmed)) return true;
  if (/^\$\{?[A-Z0-9_]+\}?$/.test(trimmed)) return true;
  if (/^(process\.env|secrets\.)/i.test(trimmed)) return true;
  return false;
}

export function scanContent(target: ScanTarget): SecurityFinding[] {
  const findings: SecurityFinding[] = [];
  const fileName = path.basename(target.path);

  if (fileName === '.env' || fileName === '.env.local') {
    findings.push({
      severity: 'high',
      path: target.path,
      rule: 'env-file',
      detail: 'Environment files stay untracked. Do not commit .env or .env.local.',
    });
  }

  if (privateKeyPattern.test(target.content)) {
    findings.push({
      severity: 'high',
      path: target.path,
      rule: 'private-key',
      detail: 'A private key block is present.',
    });
  }

  if (bearerPattern.test(target.content) || liveKeyPattern.test(target.content)) {
    findings.push({
      severity: 'high',
      path: target.path,
      rule: 'token-literal',
      detail: 'A bearer token or live-looking API key is present.',
    });
  }

  for (const match of target.content.matchAll(assignmentPattern)) {
    const value = match[1] ?? '';
    if (isPlaceholder(value)) continue;
    if (value.length < 12) continue;
    findings.push({
      severity: 'high',
      path: target.path,
      rule: 'credential-assignment',
      detail: `A credential-like assignment is present (${match[0].split(/[:=]/)[0]?.trim()}).`,
    });
  }

  return findings;
}

export async function scanFiles(filePaths: string[]): Promise<SecurityOutput> {
  const findings: SecurityFinding[] = [];
  for (const filePath of filePaths) {
    const content = await readFile(filePath, 'utf8');
    findings.push(...scanContent({ path: filePath, content }));
  }
  return {
    scanned: filePaths,
    findings,
    passed: findings.every((finding) => finding.severity !== 'high'),
  };
}

export function scanTargets(targets: ScanTarget[]): SecurityOutput {
  const findings = targets.flatMap((target) => scanContent(target));
  return {
    scanned: targets.map((target) => target.path),
    findings,
    passed: findings.every((finding) => finding.severity !== 'high'),
  };
}

export async function reviewRepositoryHygiene(repoRoot: string): Promise<SecurityFinding[]> {
  const findings: SecurityFinding[] = [];
  const gitignore = await readFile(path.join(repoRoot, '.gitignore'), 'utf8');
  if (!gitignore.split('\n').some((line) => line.trim() === '.env')) {
    findings.push({
      severity: 'high',
      path: '.gitignore',
      rule: 'env-ignore',
      detail: '.gitignore must list .env so local secrets stay untracked.',
    });
  }

  const tracked = spawnSync('git', ['ls-files', '.env', '.env.local'], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  if (tracked.status === 0 && tracked.stdout.trim()) {
    findings.push({
      severity: 'high',
      path: tracked.stdout.trim(),
      rule: 'tracked-env',
      detail: 'An environment file is tracked by git.',
    });
  }

  return findings;
}

export async function reviewChangeSet(
  repoRoot: string,
  targets: ScanTarget[],
): Promise<SecurityOutput> {
  const hygiene = await reviewRepositoryHygiene(repoRoot);
  const scanned = scanTargets(targets);
  const findings = [...hygiene, ...scanned.findings];
  return {
    scanned: ['.gitignore', ...scanned.scanned],
    findings,
    passed: findings.every((finding) => finding.severity !== 'high'),
  };
}
