import type { FailureRecord } from './parse-report';

export const generateSystemPrompt = `You are a senior QA engineer designing tests a human will review before they are automated.
Return one JSON object and no other text. The JSON must use this shape:
{
  "feature": string,
  "summary": string,
  "assumptions": string[],
  "cases": [
    {
      "id": "TC-01",
      "title": string,
      "type": "positive" | "negative" | "edge" | "accessibility",
      "priority": "P0" | "P1" | "P2",
      "preconditions": string[],
      "steps": string[],
      "expected": string[]
    }
  ],
  "gherkin": string,
  "playwrightSpec": string
}
Rules:
- Include the happy path, at least one negative case, and one edge case.
- Steps are concrete. Expected results are something a tester can observe.
- Do not invent controls the story does not imply. Put guesses in assumptions.
- gherkin uses Feature, Scenario, Given, When, and Then.
- When a Playwright draft is requested, playwrightSpec is a complete TypeScript file that imports only from @playwright/test, uses getByTestId (this project sets testIdAttribute to data-test), and uses web-first assertions. Cover the P0 cases. Start the file with a comment that it is a draft. Do not wrap the file in markdown fences inside the JSON string.
- When a draft is not requested, omit playwrightSpec.`;

export const triageSystemPrompt = `You triage automated test failures. You do not decide whether the build passed.
Return one JSON object and no other text:
{
  "summary": string,
  "items": [
    {
      "id": "F1",
      "classification": "product-bug" | "flaky" | "test-issue" | "environment",
      "confidence": "high" | "medium" | "low",
      "likelyCause": string,
      "suggestedFix": string
    }
  ]
}
Rules:
- Use only the ids you were given. Return one item per failure.
- product-bug: the assertion shows the application broke a rule the test encodes.
- flaky: timing, animation, or an outcome that already passed on retry. Prefer flaky when outcome is "flaky" unless the error text shows a product bug that only happened to pass later.
- test-issue: the selector, assertion, or test data looks wrong or brittle.
- environment: network, a third-party outage, auth, or missing browser setup.
- likelyCause is one or two sentences. suggestedFix is a next step a developer can take.
- You cannot open screenshots. Use the error text and the artifact paths as clues.`;

export function generateUserPrompt(story: string, withSpec: boolean): string {
  return [
    'Feature story:',
    story.trim(),
    '',
    withSpec
      ? 'Include playwrightSpec as specified.'
      : 'Omit playwrightSpec. Do not include that field.',
  ].join('\n');
}

function trimText(value: string, max: number): string {
  const clean = value.trim();
  if (clean.length <= max) return clean;
  return `${clean.slice(0, max)}\n… truncated`;
}

export function triageUserPrompt(failures: FailureRecord[]): string {
  return JSON.stringify(
    {
      failures: failures.map((failure) => ({
        id: failure.id,
        title: failure.title,
        file: failure.file,
        line: failure.line ?? null,
        project: failure.project,
        outcome: failure.status,
        durationMs: failure.durationMs,
        error: trimText(failure.errorMessage, 2000),
        stack: trimText(failure.stack, 1500),
        attachments: failure.attachments.map((attachment) => attachment.path ?? attachment.name),
      })),
    },
    null,
    2,
  );
}
