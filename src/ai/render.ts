import type { FailureRecord } from './parse-report';
import type { GeneratedSuite, TriageItem, TriageResponse } from './schemas';

const classificationLabel: Record<TriageItem['classification'], string> = {
  'product-bug': 'Product bug',
  flaky: 'Flaky test',
  'test-issue': 'Test or selector issue',
  environment: 'Environment',
};

const outcomeLabel: Record<FailureRecord['status'], string> = {
  failed: 'failed',
  flaky: 'flaky (passed on retry)',
  timedOut: 'timed out',
};

function escapeCell(value: string): string {
  return value.replace(/\|/g, '\\|');
}

function trimLines(text: string, maxLines: number): string {
  const lines = text.trim().split('\n');
  if (lines.length <= maxLines) return lines.join('\n');
  return `${lines.slice(0, maxLines).join('\n')}\n… truncated`;
}

function fence(text: string): string {
  const body = trimLines(text, 40).replace(/```/g, "'''");
  return ['```text', body, '```'].join('\n');
}

export function renderTestCases(suite: GeneratedSuite): string {
  const lines: string[] = [
    `# Test cases: ${suite.feature}`,
    '',
    suite.summary.trim(),
    '',
    '## Assumptions',
    '',
    ...suite.assumptions.map((assumption) => `- ${assumption}`),
    '',
    '## Cases',
    '',
    '| ID | Priority | Type | Title |',
    '| --- | --- | --- | --- |',
    ...suite.cases.map(
      (testCase) =>
        `| ${escapeCell(testCase.id)} | ${testCase.priority} | ${testCase.type} | ${escapeCell(testCase.title)} |`,
    ),
    '',
  ];

  for (const testCase of suite.cases) {
    lines.push(`### ${testCase.id} ${testCase.title}`, '');
    lines.push(`- Priority: ${testCase.priority}`);
    lines.push(`- Type: ${testCase.type}`);
    lines.push('- Preconditions:');
    for (const step of testCase.preconditions) lines.push(`  - ${step}`);
    lines.push('- Steps:');
    testCase.steps.forEach((step, index) => lines.push(`  ${index + 1}. ${step}`));
    lines.push('- Expected:');
    for (const item of testCase.expected) lines.push(`  - ${item}`);
    lines.push('');
  }

  lines.push('## Gherkin', '', '```gherkin', suite.gherkin.trim(), '```', '');
  return lines.join('\n');
}

export function renderTriage(input: {
  response: TriageResponse;
  failures: FailureRecord[];
}): string {
  const byId = new Map(input.response.items.map((item) => [item.id, item]));
  const matched = input.failures
    .map((failure) => byId.get(failure.id))
    .filter((item): item is TriageItem => item !== undefined);
  const counts = new Map<string, number>();
  for (const item of matched) {
    const label = classificationLabel[item.classification];
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  const countText = [...counts.entries()].map(([label, count]) => `${count} ${label}`).join(', ');
  const failed = input.failures.filter((failure) => failure.status === 'failed').length;
  const flaky = input.failures.filter((failure) => failure.status === 'flaky').length;
  const timedOut = input.failures.filter((failure) => failure.status === 'timedOut').length;

  const lines: string[] = [
    '# Failure triage',
    '',
    'Advisory only. A model suggested these classifications after its JSON was checked against `src/ai/schemas.ts`. This report does not change the test result.',
    '',
    `${input.failures.length} failure(s) reviewed (${failed} failed, ${flaky} flaky, ${timedOut} timed out).`,
  ];
  if (countText) lines.push(`Classifications: ${countText}.`);
  lines.push('', '## Summary', '', input.response.summary.trim(), '');

  for (const failure of input.failures) {
    const item = byId.get(failure.id);
    lines.push(`## ${failure.id}. ${failure.title}`, '');
    if (!item) {
      lines.push('The model response did not classify this failure.', '');
    }
    const location = failure.line ? `${failure.file}:${failure.line}` : failure.file;
    lines.push(`- Project: ${failure.project}`);
    lines.push(`- Location: \`${location}\``);
    lines.push(`- Outcome: ${outcomeLabel[failure.status]}`);
    lines.push(`- Duration: ${(failure.durationMs / 1000).toFixed(1)}s`);
    if (item) {
      lines.push(`- Classification: ${classificationLabel[item.classification]}`);
      lines.push(`- Confidence: ${item.confidence}`);
      lines.push(`- Likely cause: ${item.likelyCause}`);
      lines.push(`- Suggested fix: ${item.suggestedFix}`);
    }
    lines.push('', '### Error', '', fence(failure.errorMessage), '');
    if (failure.stack.trim() && failure.stack.trim() !== failure.errorMessage.trim()) {
      lines.push('### Stack', '', fence(failure.stack), '');
    }
    if (failure.attachments.length > 0) {
      lines.push('### Artifacts', '');
      for (const attachment of failure.attachments) {
        lines.push(`- ${attachment.name}: \`${attachment.path ?? '(no path)'}\``);
      }
      lines.push('');
    }
  }

  const known = new Set(input.failures.map((failure) => failure.id));
  const extra = input.response.items.filter((item) => !known.has(item.id));
  if (extra.length > 0) {
    lines.push('## Ignored model ids', '');
    lines.push('These ids were not in the Playwright report and were not applied:', '');
    for (const item of extra) lines.push(`- ${item.id}`);
    lines.push('');
  }

  return lines.join('\n');
}
