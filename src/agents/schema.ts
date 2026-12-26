import { readFile } from 'node:fs/promises';
import { z } from 'zod';
import { formatZodError } from '../ai/schemas';
import type { Requirement } from './types';
import { requirementStatuses, workAreas } from './types';

/** Public tracker ids for this portfolio. Four digits, no project key. */
export const requirementIdPattern = /^REQ-\d{4}$/;

export const requirementIdSchema = z
  .string()
  .regex(requirementIdPattern, 'Requirement ids use the form REQ-0000.');

const acceptanceSchema = z.object({
  id: z.string().regex(/^AC-\d{2}$/, 'Acceptance ids use the form AC-00.'),
  title: z.string().min(1),
  given: z.string().min(1),
  when: z.string().min(1),
  then: z.string().min(1),
  priority: z.enum(['P0', 'P1', 'P2']),
  type: z.enum(['positive', 'negative', 'edge', 'accessibility']),
});

export const requirementSchema = z.object({
  id: requirementIdSchema,
  title: z.string().min(1),
  source: z.string().min(1),
  story: z.string().min(1),
  assumptions: z.array(z.string().min(1)).min(1),
  acceptance: z.array(acceptanceSchema).min(1),
  coverageHints: z.array(z.string().min(1)).min(1),
});

export const traceRowSchema = z.object({
  id: requirementIdSchema,
  title: z.string().min(1),
  owner: z.enum(['lead-orchestrator', 'business-analyst', 'test-automation', 'security-review']),
  area: z.enum(workAreas),
  status: z.enum(requirementStatuses),
  verification: z.string().min(1),
});

export function parseRequirement(data: unknown): Requirement {
  const parsed = requirementSchema.safeParse(data);
  if (!parsed.success) {
    throw new Error(`Requirement JSON did not match the schema:\n${formatZodError(parsed.error)}`);
  }
  return parsed.data;
}

export async function loadRequirement(filePath: string): Promise<Requirement> {
  let raw: string;
  try {
    raw = await readFile(filePath, 'utf8');
  } catch (error) {
    const message = error instanceof Error ? error.message : 'read failed';
    throw new Error(`Could not read ${filePath}: ${message}`, { cause: error });
  }

  let data: unknown;
  try {
    data = JSON.parse(raw) as unknown;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'parse error';
    throw new Error(`Requirement file is not valid JSON (${message}).`, { cause: error });
  }
  return parseRequirement(data);
}

export function isRequirementId(value: string): boolean {
  return requirementIdPattern.test(value);
}
