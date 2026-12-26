import type { AnalystOutput, DraftCase, Requirement } from './types';

function toCase(item: Requirement['acceptance'][number], index: number): DraftCase {
  const id = `TC-${String(index + 1).padStart(2, '0')}`;
  return {
    id,
    title: item.title,
    priority: item.priority,
    type: item.type,
    preconditions: [item.given],
    steps: [item.when],
    expected: [item.then],
  };
}

function toGherkin(requirement: Requirement): string {
  const scenarios = requirement.acceptance.flatMap((item) => [
    `  Scenario: ${item.title}`,
    `    Given ${item.given}`,
    `    When ${item.when}`,
    `    Then ${item.then}`,
    '',
  ]);
  return [`Feature: ${requirement.title}`, '', ...scenarios].join('\n').trimEnd();
}

/**
 * Turns a fetched requirement into Gherkin and draft cases.
 * This agent does not write or run Playwright specs.
 */
export function draftAcceptance(requirement: Requirement): AnalystOutput {
  return {
    requirementId: requirement.id,
    feature: requirement.title,
    summary: requirement.story,
    assumptions: requirement.assumptions,
    gherkin: toGherkin(requirement),
    cases: requirement.acceptance.map(toCase),
  };
}

export function assertAnalystScope(output: AnalystOutput): void {
  const serialized = JSON.stringify(output);
  if (/playwrightSpec|@playwright\/test|getByTestId/.test(serialized)) {
    throw new Error(
      'The business analyst produced automation code. That work belongs to test automation.',
    );
  }
}
