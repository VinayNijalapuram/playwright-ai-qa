import {
  sampleBookingRecord,
  validateBookingRecord,
  validateCatalogRecords,
} from '../validation/records';
import type { AnalystOutput, AutomationOutput, CoverageRow, Requirement } from './types';

const pipelinePath = /(^|\/)(\.github\/workflows\/|Dockerfile$|docker-compose)/i;

const coverageIndex: { hint: string; location: string; note: string }[] = [
  {
    hint: 'login',
    location: 'tests/e2e/auth.spec.ts',
    note: 'Existing login coverage on the public SauceDemo site.',
  },
  {
    hint: 'cart',
    location: 'tests/e2e/cart.spec.ts',
    note: 'Existing cart coverage.',
  },
  {
    hint: 'checkout',
    location: 'tests/e2e/checkout.spec.ts',
    note: 'Existing checkout totals coverage. Promo controls are not on the live site.',
  },
  {
    hint: 'inventory',
    location: 'tests/e2e/inventory.spec.ts',
    note: 'Existing catalog coverage.',
  },
  {
    hint: 'api',
    location: 'tests/api/bookings.api.spec.ts',
    note: 'Existing Restful-Booker CRUD coverage.',
  },
  {
    hint: 'booking',
    location: 'tests/api/bookings.api.spec.ts',
    note: 'Existing booking create and read coverage.',
  },
];

export function assertAutomationPath(filePath: string): void {
  const normalized = filePath.replaceAll('\\', '/');
  if (pipelinePath.test(normalized)) {
    throw new Error(
      `Test automation does not edit pipeline files (${filePath}). The orchestrator keeps that work.`,
    );
  }
}

function mapCase(requirement: Requirement, draftCase: AnalystOutput['cases'][number]): CoverageRow {
  const hints = requirement.coverageHints.map((hint) => hint.toLowerCase());
  const promoOnly = hints.includes('promo');
  const match = coverageIndex.find((entry) => hints.includes(entry.hint));

  if (promoOnly) {
    return {
      caseId: draftCase.id,
      title: draftCase.title,
      status: 'draft-only',
      location: 'examples/generated/promo-code.draft.spec.ts',
      note: 'SauceDemo has no promo field. The draft stays outside tests/, so npm test does not run it.',
    };
  }

  if (match) {
    return {
      caseId: draftCase.id,
      title: draftCase.title,
      status: 'covered',
      location: match.location,
      note: match.note,
    };
  }

  return {
    caseId: draftCase.id,
    title: draftCase.title,
    status: 'unmapped',
    location: '(none)',
    note: 'No existing spec matched the requirement hints.',
  };
}

function draftSpec(requirement: Requirement, analyst: AnalystOutput): string {
  const lines = [
    `// Draft automation plan for ${requirement.id}: ${requirement.title}.`,
    '// Test automation owns this file. The business analyst does not.',
    '// npm test ignores examples/. Review selectors before moving a case into tests/.',
    "import { test } from '@playwright/test';",
    '',
    `test.describe('${requirement.title}', () => {`,
  ];
  for (const draftCase of analyst.cases) {
    lines.push(`  test('${draftCase.id} ${draftCase.title}', async () => {`);
    lines.push(`    // Given ${draftCase.preconditions[0] ?? ''}`);
    lines.push(`    // When ${draftCase.steps[0] ?? ''}`);
    lines.push(`    // Then ${draftCase.expected[0] ?? ''}`);
    lines.push('  });');
    lines.push('');
  }
  lines.push('});', '');
  return lines.join('\n');
}

/**
 * Owns Playwright coverage mapping, reporting notes, and local record checks.
 * Does not edit CI workflow files.
 */
export function planAutomation(requirement: Requirement, analyst: AnalystOutput): AutomationOutput {
  if (analyst.requirementId !== requirement.id) {
    throw new Error('Automation received analyst output for a different requirement.');
  }

  const coverage = analyst.cases.map((draftCase) => mapCase(requirement, draftCase));
  const validation = [...validateCatalogRecords(), validateBookingRecord(sampleBookingRecord())];

  return {
    requirementId: requirement.id,
    coverage,
    draftSpec: draftSpec(requirement, analyst),
    validation,
  };
}
