import type { AgentRun, AnalystOutput, DraftCase } from './types';

function escapeCell(value: string): string {
  return value.replace(/\|/g, '\\|');
}

function caseTable(cases: DraftCase[]): string[] {
  return [
    '| ID | Priority | Type | Title |',
    '| --- | --- | --- | --- |',
    ...cases.map(
      (draftCase) =>
        `| ${escapeCell(draftCase.id)} | ${draftCase.priority} | ${draftCase.type} | ${escapeCell(draftCase.title)} |`,
    ),
  ];
}

export function renderAnalyst(output: AnalystOutput): string {
  return [
    `# Acceptance draft: ${output.feature}`,
    '',
    output.summary.trim(),
    '',
    '## Assumptions',
    '',
    ...output.assumptions.map((assumption) => `- ${assumption}`),
    '',
    '## Draft cases',
    '',
    ...caseTable(output.cases),
    '',
    '## Gherkin',
    '',
    '```gherkin',
    output.gherkin.trim(),
    '```',
    '',
  ].join('\n');
}

export function renderAgentRun(run: AgentRun): string {
  const lines: string[] = [
    `# Agent run: ${run.requirement.id} ${run.requirement.title}`,
    '',
    'Portfolio recreation of a multi-agent test-automation design. Sample requirement, deterministic agents, no model call and no secrets.',
    '',
    '## Task',
    '',
    run.task,
    '',
    '## Decomposition',
    '',
    '| Sub-task | Owner | Area | Status |',
    '| --- | --- | --- | --- |',
    ...run.subtasks.map(
      (task) =>
        `| ${task.id} ${escapeCell(task.title)} | ${task.owner} | ${task.area} | ${task.status} |`,
    ),
    '',
    '## Business analyst',
    '',
    renderAnalyst(run.analyst)
      .trim()
      .replace(/^# Acceptance draft: .+\n+/, ''),
    '',
    '## Test automation',
    '',
    '| Case | Status | Location | Note |',
    '| --- | --- | --- | --- |',
    ...run.automation.coverage.map(
      (row) => `| ${row.caseId} | ${row.status} | \`${row.location}\` | ${escapeCell(row.note)} |`,
    ),
    '',
    '### Record checks',
    '',
    ...run.automation.validation.map(
      (check) => `- ${check.passed ? 'pass' : 'fail'}: ${check.name} — ${check.detail}`,
    ),
    '',
    '## Security review',
    '',
    run.security.passed
      ? `No high-severity findings. Scanned: ${run.security.scanned.map((item) => `\`${item}\``).join(', ')}.`
      : 'High-severity findings blocked the run.',
    '',
  ];

  if (run.security.findings.length > 0) {
    for (const finding of run.security.findings) {
      lines.push(`- ${finding.severity}: ${finding.path} (${finding.rule}) — ${finding.detail}`);
    }
    lines.push('');
  }

  lines.push(
    '## Traceability',
    '',
    '| ID | Title | Owner | Area | Status | Verification |',
    '| --- | --- | --- | --- | --- | --- |',
    ...run.traceability.map(
      (row) =>
        `| ${row.id} | ${escapeCell(row.title)} | ${row.owner} | ${row.area} | ${row.status} | ${escapeCell(row.verification)} |`,
    ),
    '',
    '## Definition of Done',
    '',
    ...run.definitionOfDone.map(
      (check) => `- ${check.passed ? 'pass' : 'fail'}: ${check.name} — ${check.detail}`,
    ),
    '',
    run.passed ? 'Result: Done.' : 'Result: Blocked.',
    '',
  );

  return lines.join('\n');
}
