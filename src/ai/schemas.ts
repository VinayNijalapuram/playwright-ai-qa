import { z } from 'zod';

export const testCaseSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  type: z.enum(['positive', 'negative', 'edge', 'accessibility']),
  priority: z.enum(['P0', 'P1', 'P2']),
  preconditions: z.array(z.string().min(1)).min(1),
  steps: z.array(z.string().min(1)).min(1),
  expected: z.array(z.string().min(1)).min(1),
});

export const generatedSuiteSchema = z.object({
  feature: z.string().min(1),
  summary: z.string().min(1),
  assumptions: z.array(z.string().min(1)).min(1),
  cases: z.array(testCaseSchema).min(1),
  gherkin: z.string().min(1),
  playwrightSpec: z.string().min(1).optional(),
});

export type GeneratedSuite = z.infer<typeof generatedSuiteSchema>;
export type GeneratedCase = z.infer<typeof testCaseSchema>;

export const triageItemSchema = z.object({
  id: z.string().min(1),
  classification: z.enum(['product-bug', 'flaky', 'test-issue', 'environment']),
  confidence: z.enum(['high', 'medium', 'low']),
  likelyCause: z.string().min(1),
  suggestedFix: z.string().min(1),
});

export const triageResponseSchema = z.object({
  summary: z.string().min(1),
  items: z.array(triageItemSchema).min(1),
});

export type TriageResponse = z.infer<typeof triageResponseSchema>;
export type TriageItem = z.infer<typeof triageItemSchema>;

export function formatZodError(error: z.ZodError): string {
  return error.issues
    .map((issue) => `- ${issue.path.join('.') || '(root)'}: ${issue.message}`)
    .join('\n');
}
