import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { draftAcceptance, assertAnalystScope } from './analyst';
import { planAutomation } from './automation';
import { definitionOfDonePassed, evaluateDefinitionOfDone } from './dod';
import { renderAnalyst } from './render';
import { routeWork } from './routing';
import { reviewChangeSet } from './security';
import type { AgentRun, Requirement, SubTask, TraceRow } from './types';

export type CoverRequirementInput = {
  repoRoot: string;
  requirement: Requirement;
  requirementPath: string;
};

function subtask(
  id: string,
  title: string,
  kind: SubTask['kind'],
  status: SubTask['status'] = 'Open',
): SubTask {
  const route = routeWork(kind);
  return {
    id,
    title,
    kind,
    owner: route.owner,
    area: route.area,
    status,
  };
}

function mark(tasks: SubTask[], id: string, status: SubTask['status']): void {
  const task = tasks.find((item) => item.id === id);
  if (!task) throw new Error(`Unknown sub-task ${id}.`);
  task.status = status;
}

/**
 * Receives a task, splits it into single-owner work, routes each piece,
 * tracks status, and checks the Definition of Done before reporting.
 */
export async function coverRequirement(input: CoverRequirementInput): Promise<AgentRun> {
  const task = `Cover ${input.requirement.id} (${input.requirement.title}) with acceptance criteria, a coverage plan, and a security review.`;
  const subtasks: SubTask[] = [
    subtask('ST-1', 'Draft Gherkin acceptance criteria and test cases', 'derive-acceptance'),
    subtask('ST-2', 'Map cases to the Playwright suite', 'author-playwright'),
    subtask('ST-3', 'Run local catalog and booking record checks', 'data-validation'),
    subtask('ST-4', 'Review produced artifacts for committed secrets', 'security-review'),
  ];

  mark(subtasks, 'ST-1', 'In Progress');
  const analyst = draftAcceptance(input.requirement);
  assertAnalystScope(analyst);
  mark(subtasks, 'ST-1', 'Done');

  mark(subtasks, 'ST-2', 'In Progress');
  const automation = planAutomation(input.requirement, analyst);
  mark(subtasks, 'ST-2', 'Done');

  mark(subtasks, 'ST-3', 'In Progress');
  mark(subtasks, 'ST-3', automation.validation.every((check) => check.passed) ? 'Done' : 'Blocked');

  const artifactDir = path.join(input.repoRoot, 'reports/agents');
  const acceptancePath = path.join(artifactDir, `${input.requirement.id}-acceptance.md`);
  const draftSpecPath = path.join(artifactDir, `${input.requirement.id}.draft.spec.ts`);
  await mkdir(artifactDir, { recursive: true });
  await writeFile(acceptancePath, renderAnalyst(analyst), 'utf8');
  await writeFile(draftSpecPath, automation.draftSpec, 'utf8');

  mark(subtasks, 'ST-4', 'In Progress');
  const security = await reviewChangeSet(input.repoRoot, [
    { path: input.requirementPath, content: JSON.stringify(input.requirement, null, 2) },
    { path: path.relative(input.repoRoot, acceptancePath), content: renderAnalyst(analyst) },
    { path: path.relative(input.repoRoot, draftSpecPath), content: automation.draftSpec },
  ]);
  mark(subtasks, 'ST-4', security.passed ? 'Done' : 'Blocked');

  const verification: Record<string, string> = {
    'ST-1': 'analyst draft contains Feature/Scenario Gherkin and one case per acceptance item',
    'ST-2': 'coverage rows match the draft cases',
    'ST-3': 'catalog and booking record checks pass',
    'ST-4': 'security review reports no high-severity findings and .env stays untracked',
  };

  const traceability: TraceRow[] = subtasks.map((item) => ({
    id: input.requirement.id,
    title: item.title,
    owner: item.owner,
    area: item.area,
    status: item.status,
    verification: verification[item.id] ?? 'orchestrator review',
  }));

  const partial = {
    task,
    requirement: input.requirement,
    subtasks,
    analyst,
    automation,
    security,
    traceability,
  };
  const definitionOfDone = evaluateDefinitionOfDone(partial);
  return {
    ...partial,
    definitionOfDone,
    passed: definitionOfDonePassed(definitionOfDone),
  };
}

export function defaultRequirementPath(repoRoot: string): string {
  return path.join(repoRoot, 'examples/requirements/REQ-2041.json');
}
