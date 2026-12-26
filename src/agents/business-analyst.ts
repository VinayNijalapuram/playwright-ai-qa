import { promoCodeResponse } from '../../examples/fixtures/promo-code';
import type { AnalystOutput, Requirement } from './types';

/**
 * Offline analysis for the sample requirement. Live LLM generation stays in
 * `src/ai/generate-tests.ts`. This agent never emits a Playwright spec.
 */
export function analyseRequirement(requirement: Requirement): AnalystOutput {
  if (requirement.id === 'SHOP-1042') {
    return {
      requirementId: requirement.id,
      feature: promoCodeResponse.feature,
      summary: promoCodeResponse.summary,
      assumptions: promoCodeResponse.assumptions,
      cases: promoCodeResponse.cases,
      gherkin: promoCodeResponse.gherkin,
    };
  }

  return {
    requirementId: requirement.id,
    feature: requirement.title,
    summary: requirement.story,
    assumptions: [
      'No recorded analysis fixture exists for this requirement id.',
      'The draft below restates the story and still needs a human review.',
    ],
    cases: [
      {
        id: 'TC-01',
        title: `Happy path for ${requirement.title}`,
        type: 'positive',
        priority: 'P0',
        preconditions: ['The sample shop is available.'],
        steps: ['Exercise the behaviour described in the story.'],
        expected: ['The story outcome is observable.'],
      },
    ],
    gherkin: [
      `Feature: ${requirement.title}`,
      `  ${requirement.story}`,
      '',
      '  Scenario: Happy path',
      '    Given the sample shop is available',
      '    When the shopper exercises the story',
      '    Then the story outcome is observable',
    ].join('\n'),
  };
}
