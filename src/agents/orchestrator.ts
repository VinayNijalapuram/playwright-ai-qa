import { analyseRequirement } from './business-analyst';
import { assertRequirementId } from './ids';
import { loadRequirement } from './requirements';
import { ownerFor, routeTask } from './routing';
import { blockingFindings, reviewSecrets } from './security-review';
import { planAutomation } from './test-automation';
import type { DefinitionOfDone, Session, SpecialistId, SubTask, TraceRow, WorkArea } from './types';

const defaultTask =
  'Derive acceptance criteria for requirement SHOP-1042, map Playwright coverage, and review the change for committed secrets.';

export function defaultDemoTask(): string {
  return defaultTask;
}

function titleFor(area: WorkArea, requirementId: string | null): string {
  switch (area) {
    case 'requirements-analysis':
      return requirementId
        ? `Derive Gherkin acceptance criteria for ${requirementId}`
        : 'Derive Gherkin acceptance criteria';
    case 'playwright-suite':
      return 'Map acceptance criteria onto the Playwright suite';
    case 'reporting':
      return 'Confirm reporting ownership stays with the suite';
    case 'data-validation':
      return 'Validate sample order-ledger totals';
    case 'ci-onboarding':
      return 'Keep CI and container files with the orchestrator';
    case 'security-review':
      return 'Review the working tree for committed secrets';
  }
}

function specialistOwner(area: WorkArea): SpecialistId | null {
  const owner = ownerFor(area);
  return owner === 'lead-orchestrator' ? null : owner;
}

function buildSubtasks(task: string, requirementId: string | null): SubTask[] {
  return routeTask(task).flatMap((area, index) => {
    const owner = specialistOwner(area);
    if (!owner) return [];
    return [
      {
        id: `ST-${String(index + 1).padStart(2, '0')}`,
        title: titleFor(area, requirementId),
        owner,
        area,
        status: 'Open' as const,
        verification: 'Pending',
      },
    ];
  });
}

function mark(
  subtasks: SubTask[],
  area: WorkArea,
  status: SubTask['status'],
  verification: string,
): void {
  for (const subtask of subtasks) {
    if (subtask.area === area) {
      subtask.status = status;
      subtask.verification = verification;
    }
  }
}

function matrixFrom(session: { subtasks: SubTask[]; routedAreas: WorkArea[] }): TraceRow[] {
  const rows: TraceRow[] = [
    {
      id: 'RTM-00',
      title: 'Decompose the task, route single-owner work, and check the Definition of Done',
      owner: 'lead-orchestrator',
      area: 'orchestration',
      status: 'Done',
      verification: 'Session report records routing, specialist output, and the DoD result.',
    },
  ];

  for (const area of session.routedAreas) {
    if (area === 'ci-onboarding') {
      rows.push({
        id: `RTM-${String(rows.length).padStart(2, '0')}`,
        title: titleFor(area, null),
        owner: 'lead-orchestrator',
        area,
        status: 'Done',
        verification:
          'The test-automation agent did not edit CI or container files. Pipeline work stays with the orchestrator.',
      });
    }
  }

  for (const subtask of session.subtasks) {
    rows.push({
      id: subtask.id,
      title: subtask.title,
      owner: subtask.owner,
      area: subtask.area,
      status: subtask.status,
      verification: subtask.verification,
    });
  }

  return rows;
}

function checkDefinitionOfDone(
  session: Omit<Session, 'definitionOfDone' | 'matrix'>,
): DefinitionOfDone {
  const checks: DefinitionOfDone['checks'] = [];

  const owners = session.subtasks.map((subtask) => `${subtask.id}:${subtask.owner}`);
  checks.push({
    name: 'single-owner-subtasks',
    passed: session.subtasks.every((subtask) => Boolean(subtask.owner)),
    detail:
      session.subtasks.length === 0
        ? 'No specialist sub-tasks were created.'
        : `Each sub-task has one owner (${owners.join(', ')}).`,
  });

  if (session.requirement) {
    checks.push({
      name: 'requirement-id',
      passed: true,
      detail: `${session.requirement.id} matches the portfolio requirement-id format.`,
    });
  }

  if (session.subtasks.some((subtask) => subtask.area === 'requirements-analysis')) {
    const analysis = session.analyst;
    const passed = Boolean(analysis?.gherkin.trim() && analysis.cases.length > 0);
    checks.push({
      name: 'acceptance-criteria',
      passed,
      detail: passed
        ? `Business analyst produced Gherkin and ${analysis?.cases.length ?? 0} draft cases, and no Playwright spec.`
        : 'Business analyst output is missing Gherkin or draft cases.',
    });
  }

  if (session.subtasks.some((subtask) => subtask.owner === 'test-automation')) {
    const automation = session.automation;
    const checksPassed = Boolean(automation?.dataChecks.every((check) => check.passed));
    const mapped = Boolean(automation && automation.mappings.length > 0);
    checks.push({
      name: 'suite-and-data',
      passed: mapped && checksPassed,
      detail:
        mapped && checksPassed
          ? 'Test automation mapped each case and the sample ledger checks passed. CI files were left untouched.'
          : 'Test automation did not finish the suite mapping or the ledger checks.',
    });
  }

  if (session.security) {
    const blocking = blockingFindings(session.security);
    checks.push({
      name: 'security-review',
      passed: blocking.length === 0 && session.security.gitignoreCoversEnv,
      detail:
        blocking.length === 0
          ? 'Security review scanned the working tree and found no blocking secrets.'
          : `Security review found ${blocking.length} blocking secret finding(s).`,
    });
  }

  const unfinished = session.subtasks.filter((subtask) => subtask.status !== 'Done');
  checks.push({
    name: 'subtasks-done',
    passed: unfinished.length === 0,
    detail:
      unfinished.length === 0
        ? 'Every routed sub-task is Done.'
        : `Unfinished sub-tasks: ${unfinished.map((subtask) => subtask.id).join(', ')}.`,
  });

  return { passed: checks.every((check) => check.passed), checks };
}

export async function runSession(input: {
  task?: string;
  requirementId?: string;
  rootDir?: string;
}): Promise<Session> {
  const rootDir = input.rootDir ?? process.cwd();
  const task = input.task?.trim() || defaultTask;
  const routedAreas = routeTask(task);
  const needsRequirement =
    routedAreas.includes('requirements-analysis') ||
    routedAreas.includes('playwright-suite') ||
    routedAreas.includes('data-validation') ||
    routedAreas.includes('reporting');
  const requirementId = input.requirementId
    ? assertRequirementId(input.requirementId)
    : needsRequirement
      ? 'SHOP-1042'
      : undefined;

  const requirement = requirementId ? await loadRequirement(requirementId, rootDir) : null;
  const subtasks = buildSubtasks(task, requirement?.id ?? null);

  let analyst = null;
  let automation = null;
  let security = null;

  for (const subtask of subtasks) {
    subtask.status = 'In Progress';
    try {
      if (subtask.area === 'requirements-analysis') {
        if (!requirement) throw new Error('A requirement is required for analysis.');
        analyst = analyseRequirement(requirement);
        mark(
          subtasks,
          subtask.area,
          'Done',
          `Gherkin and ${analyst.cases.length} draft cases recorded for ${requirement.id}.`,
        );
      } else if (
        subtask.area === 'playwright-suite' ||
        subtask.area === 'reporting' ||
        subtask.area === 'data-validation'
      ) {
        if (!analyst && requirement) analyst = analyseRequirement(requirement);
        if (!analyst)
          throw new Error('Automation needs acceptance criteria before it can map cases.');
        automation = automation ?? (await planAutomation(analyst, rootDir));
        const failed = automation.dataChecks.filter((check) => !check.passed);
        if (subtask.area === 'data-validation' && failed.length > 0) {
          mark(subtasks, subtask.area, 'Blocked', failed.map((check) => check.detail).join(' '));
        } else if (subtask.area === 'playwright-suite') {
          mark(
            subtasks,
            subtask.area,
            'Done',
            `${automation.mappings.length} cases mapped. Draft spec: ${automation.draftSpecPath ?? 'none'}.`,
          );
        } else if (subtask.area === 'reporting') {
          mark(
            subtasks,
            subtask.area,
            'Done',
            'Reporting stays with the Playwright JSON, HTML, and triage artifacts already in this repo.',
          );
        } else {
          mark(
            subtasks,
            subtask.area,
            'Done',
            `${automation.dataChecks.length} ledger rows checked against the 8% tax rule.`,
          );
        }
      } else if (subtask.area === 'security-review') {
        security = await reviewSecrets(rootDir);
        const blocking = blockingFindings(security);
        mark(
          subtasks,
          subtask.area,
          blocking.length === 0 ? 'Done' : 'Blocked',
          blocking.length === 0
            ? 'Scanned the working tree. No blocking secrets.'
            : `${blocking.length} blocking finding(s).`,
        );
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'sub-task failed';
      mark(subtasks, subtask.area, 'Blocked', message);
    }
  }

  const partial = { task, requirement, subtasks, analyst, automation, security };
  const definitionOfDone = checkDefinitionOfDone(partial);
  return {
    ...partial,
    matrix: matrixFrom({ subtasks, routedAreas }),
    definitionOfDone,
  };
}
