import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { z } from 'zod';
import { assertRequirementId } from './ids';
import type { Requirement } from './types';

export const requirementSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  story: z.string().min(1),
  source: z.string().min(1),
});

export const requirementsDir = 'examples/requirements';

export function requirementPath(id: string, rootDir = process.cwd()): string {
  return path.join(rootDir, requirementsDir, `${assertRequirementId(id)}.json`);
}

export async function loadRequirement(id: string, rootDir = process.cwd()): Promise<Requirement> {
  const file = requirementPath(id, rootDir);
  let raw: string;
  try {
    raw = await readFile(file, 'utf8');
  } catch (error) {
    const message = error instanceof Error ? error.message : 'read failed';
    throw new Error(`Could not read requirement ${id} at ${file}: ${message}`, { cause: error });
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    throw new Error(`Requirement file ${file} is not valid JSON.`);
  }

  const requirement = requirementSchema.parse(parsed);
  if (requirement.id !== id) {
    throw new Error(`Requirement file ${file} has id ${requirement.id}, expected ${id}.`);
  }
  assertRequirementId(requirement.id);
  return requirement;
}
