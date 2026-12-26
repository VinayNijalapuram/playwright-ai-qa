import type { AgentId, SpecialistId, WorkArea } from './types';

export type RoutingRow = {
  area: WorkArea;
  owner: SpecialistId | 'lead-orchestrator';
  contract: string;
};

/**
 * Single-owner routing. The lead orchestrator decomposes work and never
 * assigns two specialists to the same sub-task.
 */
export const routingMatrix: RoutingRow[] = [
  {
    area: 'requirements-analysis',
    owner: 'business-analyst',
    contract:
      'Turn a fetched requirement into Gherkin acceptance criteria and draft test cases. Do not author or run Playwright specs.',
  },
  {
    area: 'playwright-suite',
    owner: 'test-automation',
    contract:
      'Own page objects, specs, and suite maintenance. Read acceptance criteria from the business analyst.',
  },
  {
    area: 'reporting',
    owner: 'test-automation',
    contract: 'Own the Playwright reporting pipeline and failure artifacts.',
  },
  {
    area: 'data-validation',
    owner: 'test-automation',
    contract: 'Own data-validation helpers that compare expected records with stored results.',
  },
  {
    area: 'ci-onboarding',
    owner: 'lead-orchestrator',
    contract:
      'CI and container files stay with the orchestrator. The test-automation agent does not edit them.',
  },
  {
    area: 'security-review',
    owner: 'security-review',
    contract:
      'Review changes for committed secrets, tokens, and credentials. Do not author tests or pipeline changes.',
  },
];

export function ownerFor(area: WorkArea): AgentId {
  const row = routingMatrix.find((entry) => entry.area === area);
  if (!row) throw new Error(`No owner is registered for area ${area}.`);
  return row.owner;
}

export function routeTask(task: string): WorkArea[] {
  const text = task.toLowerCase();
  const areas = new Set<WorkArea>();

  const wantsSecurity =
    /\b(secret|secrets|token|tokens|credential|credentials|password|security)\b/.test(text);
  const wantsPipeline = /\b(docker|pipeline|workflow|ci|container|github actions)\b/.test(text);
  const wantsAutomation =
    /\b(playwright|spec|specs|suite|flaky|report|reporting|page object|data validation)\b/.test(
      text,
    );
  const wantsAnalysis =
    /\b(story|requirement|gherkin|acceptance|criteria|test case|draft cases)\b/.test(text);

  if (wantsAnalysis) areas.add('requirements-analysis');
  if (wantsAutomation) {
    areas.add('playwright-suite');
    areas.add('data-validation');
    if (/\b(report|reporting)\b/.test(text)) areas.add('reporting');
  }
  if (wantsPipeline) areas.add('ci-onboarding');
  if (wantsSecurity) areas.add('security-review');

  // A requirement hand-off is the default full path: analyse, map coverage, then review.
  if (areas.size === 0 || (wantsAnalysis && !wantsSecurity && !wantsPipeline)) {
    areas.add('requirements-analysis');
    areas.add('playwright-suite');
    areas.add('data-validation');
    areas.add('security-review');
  }

  if (
    (areas.has('playwright-suite') || areas.has('ci-onboarding')) &&
    !areas.has('security-review')
  ) {
    areas.add('security-review');
  }

  return routingMatrix.map((row) => row.area).filter((area) => areas.has(area));
}
