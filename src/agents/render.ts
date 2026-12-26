import type { Session } from './types';

function escapeCell(value: string): string {
  return value.replace(/\|/g, '\\|');
}

export function renderSession(session: Session): string {
  const lines: string[] = [
    '# AI agentic automation session',
    '',
    'Portfolio recreation of a multi-agent test-automation design. The demo is deterministic and does not call a model or a paid service.',
    '',
    `**Task:** ${session.task}`,
    '',
    `**Definition of Done:** ${session.definitionOfDone.passed ? 'passed' : 'failed'}`,
    '',
  ];

  if (session.requirement) {
    lines.push(
      `**Requirement:** \`${session.requirement.id}\` ${session.requirement.title}`,
      '',
      session.requirement.story,
      '',
    );
  }

  lines.push('## Definition of Done', '');
  for (const check of session.definitionOfDone.checks) {
    lines.push(`- ${check.passed ? 'Pass' : 'Fail'}: ${check.name}. ${check.detail}`);
  }
  lines.push('');

  lines.push('## Traceability matrix', '');
  lines.push('| ID | Title | Owner | Area | Status | Verification |');
  lines.push('| --- | --- | --- | --- | --- | --- |');
  for (const row of session.matrix) {
    lines.push(
      `| ${escapeCell(row.id)} | ${escapeCell(row.title)} | ${row.owner} | ${row.area} | ${row.status} | ${escapeCell(row.verification)} |`,
    );
  }
  lines.push('');

  if (session.analyst) {
    lines.push('## Business analyst', '');
    lines.push(session.analyst.summary, '');
    lines.push(
      'The business analyst stops at acceptance criteria and draft cases. It does not author a Playwright spec.',
      '',
    );
    lines.push('| ID | Priority | Type | Title |');
    lines.push('| --- | --- | --- | --- |');
    for (const testCase of session.analyst.cases) {
      lines.push(
        `| ${testCase.id} | ${testCase.priority} | ${testCase.type} | ${escapeCell(testCase.title)} |`,
      );
    }
    lines.push('', '### Gherkin', '', '```gherkin', session.analyst.gherkin.trim(), '```', '');
  }

  if (session.automation) {
    lines.push('## Test automation', '');
    lines.push(
      'This agent owns the Playwright suite, reporting artifacts, and data-validation helpers. It stays out of CI and container files.',
      '',
    );
    lines.push('| Case | Suite target | Notes |');
    lines.push('| --- | --- | --- |');
    for (const mapping of session.automation.mappings) {
      lines.push(
        `| ${mapping.caseId} | \`${mapping.suiteTarget}\` | ${escapeCell(mapping.notes)} |`,
      );
    }
    lines.push('');
    if (session.automation.draftSpecPath) {
      lines.push(`Draft spec already in the repo: \`${session.automation.draftSpecPath}\`.`, '');
    }
    lines.push('### Data validation', '');
    for (const check of session.automation.dataChecks) {
      lines.push(`- ${check.passed ? 'Pass' : 'Fail'}: ${check.detail}`);
    }
    lines.push('');
    lines.push('Left untouched:', '');
    for (const file of session.automation.stayedOutOf) lines.push(`- \`${file}\``);
    lines.push('');
  }

  if (session.security) {
    lines.push('## Security review', '');
    lines.push(
      `Scanned the working tree. \`.gitignore\` covers \`.env\`: ${session.security.gitignoreCoversEnv ? 'yes' : 'no'}.`,
      '',
    );
    if (session.security.findings.length === 0) {
      lines.push('No secret findings.', '');
    } else {
      for (const finding of session.security.findings) {
        const location = finding.line ? `${finding.file}:${finding.line}` : finding.file;
        lines.push(`- ${finding.severity}: ${finding.rule} at \`${location}\`. ${finding.detail}`);
      }
      lines.push('');
    }
  }

  return lines.join('\n');
}
