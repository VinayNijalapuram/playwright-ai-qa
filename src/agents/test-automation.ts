import { access } from 'node:fs/promises';
import path from 'node:path';
import { validateOrderLedger } from './data-validation';
import type { AnalystOutput, AutomationOutput, CaseMapping } from './types';

const pipelineFiles = ['.github/workflows/ci.yml', 'Dockerfile', 'docker-compose.yml'];

function mappingFor(requirementId: string, caseId: string, title: string): CaseMapping {
  if (requirementId === 'SHOP-1042') {
    return {
      caseId,
      title,
      owner: 'test-automation',
      suiteTarget: 'examples/generated/promo-code.draft.spec.ts',
      notes:
        'SauceDemo has no promo field. The draft stays outside tests/, and npm test does not run it.',
    };
  }

  return {
    caseId,
    title,
    owner: 'test-automation',
    suiteTarget: 'tests/e2e/',
    notes: 'Map the case onto an existing page object before adding a spec under tests/.',
  };
}

async function existingDraft(rootDir: string, requirementId: string): Promise<string | null> {
  if (requirementId !== 'SHOP-1042') return null;
  const draft = 'examples/generated/promo-code.draft.spec.ts';
  try {
    await access(path.join(rootDir, draft));
    return draft;
  } catch {
    return null;
  }
}

/**
 * Maps analyst cases onto suite ownership and runs the sample ledger checks.
 * This agent does not edit CI or container files.
 */
export async function planAutomation(
  analysis: AnalystOutput,
  rootDir = process.cwd(),
): Promise<AutomationOutput> {
  const dataChecks = await validateOrderLedger(rootDir);
  return {
    requirementId: analysis.requirementId,
    mappings: analysis.cases.map((testCase) =>
      mappingFor(analysis.requirementId, testCase.id, testCase.title),
    ),
    dataChecks,
    draftSpecPath: await existingDraft(rootDir, analysis.requirementId),
    stayedOutOf: pipelineFiles,
  };
}

export function pipelineBoundary(): readonly string[] {
  return pipelineFiles;
}
