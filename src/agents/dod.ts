import type { AgentRun, DodCheck } from './types';
import { isRequirementId } from './schema';
import { routeWork } from './routing';

export function evaluateDefinitionOfDone(
  run: Omit<AgentRun, 'definitionOfDone' | 'passed'>,
): DodCheck[] {
  const owners = new Set(run.subtasks.map((task) => task.owner));
  const analystOwned = run.subtasks.find((task) => task.kind === 'derive-acceptance');
  const automationOwned = run.subtasks.find((task) => task.kind === 'author-playwright');
  const validationOwned = run.subtasks.find((task) => task.kind === 'data-validation');
  const securityOwned = run.subtasks.find((task) => task.kind === 'security-review');

  return [
    {
      name: 'requirement id matches REQ-0000',
      passed: isRequirementId(run.requirement.id),
      detail: run.requirement.id,
    },
    {
      name: 'each sub-task has one owner from the routing table',
      passed: run.subtasks.every((task) => task.owner === routeWork(task.kind).owner),
      detail: run.subtasks.map((task) => `${task.id}:${task.owner}`).join(', '),
    },
    {
      name: 'business analyst drafted Gherkin and cases',
      passed:
        analystOwned?.owner === 'business-analyst' &&
        run.analyst.cases.length > 0 &&
        run.analyst.gherkin.includes('Feature:'),
      detail: `${run.analyst.cases.length} draft cases`,
    },
    {
      name: 'test automation mapped coverage and ran record checks',
      passed:
        automationOwned?.owner === 'test-automation' &&
        validationOwned?.owner === 'test-automation' &&
        run.automation.coverage.length === run.analyst.cases.length &&
        run.automation.validation.every((check) => check.passed),
      detail: `${run.automation.coverage.length} coverage rows, ${run.automation.validation.length} record checks`,
    },
    {
      name: 'security review ran and found no high-severity issues',
      passed: securityOwned?.owner === 'security-review' && run.security.passed,
      detail: run.security.passed
        ? `scanned ${run.security.scanned.length} paths`
        : run.security.findings.map((finding) => finding.rule).join(', '),
    },
    {
      name: 'traceability rows name requirement, owner, area, status, and verification',
      passed:
        run.traceability.length === run.subtasks.length &&
        run.traceability.every(
          (row) =>
            row.id === run.requirement.id &&
            row.owner &&
            row.area &&
            row.status &&
            row.verification.length > 0,
        ),
      detail: `${run.traceability.length} rows`,
    },
    {
      name: 'specialist agents stayed inside their areas',
      passed:
        owners.has('business-analyst') &&
        owners.has('test-automation') &&
        owners.has('security-review') &&
        !run.analyst.gherkin.includes('@playwright/test'),
      detail: [...owners].join(', '),
    },
  ];
}

export function definitionOfDonePassed(checks: DodCheck[]): boolean {
  return checks.every((check) => check.passed);
}
