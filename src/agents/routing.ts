import type { AgentId, WorkArea, WorkKind } from './types';

export type Route = {
  kind: WorkKind;
  owner: AgentId;
  area: WorkArea;
  reason: string;
};

const routes: Record<WorkKind, Route> = {
  'derive-acceptance': {
    kind: 'derive-acceptance',
    owner: 'business-analyst',
    area: 'requirements-analysis',
    reason: 'A fetched requirement becomes Gherkin and draft cases. Specs stay with automation.',
  },
  'author-playwright': {
    kind: 'author-playwright',
    owner: 'test-automation',
    area: 'playwright-suite',
    reason: 'Playwright page objects, specs, and draft automation belong to test automation.',
  },
  'reporting-pipeline': {
    kind: 'reporting-pipeline',
    owner: 'test-automation',
    area: 'reporting',
    reason: 'HTML, JSON, and triage report paths belong to test automation.',
  },
  'data-validation': {
    kind: 'data-validation',
    owner: 'test-automation',
    area: 'data-validation',
    reason: 'Catalog and booking record checks belong to test automation.',
  },
  'pipeline-change': {
    kind: 'pipeline-change',
    owner: 'lead-orchestrator',
    area: 'pipeline',
    reason:
      'CI and container files have no specialist agent. The orchestrator keeps that work and does not hand it to automation.',
  },
  'security-review': {
    kind: 'security-review',
    owner: 'security-review',
    area: 'security',
    reason: 'Secret, token, and credential review is mandatory and owned by security review.',
  },
  orchestrate: {
    kind: 'orchestrate',
    owner: 'lead-orchestrator',
    area: 'requirements-analysis',
    reason: 'Decomposition, tracking, and the Definition of Done stay with the orchestrator.',
  },
};

export function routeWork(kind: WorkKind): Route {
  return routes[kind];
}

export function routingTable(): Route[] {
  return Object.values(routes);
}

const pipelinePath = /(^|\/)(\.github\/workflows\/|Dockerfile$|docker-compose)/i;
const suitePath = /(^|\/)(tests\/|src\/pages\/|src\/fixtures\/|src\/api\/|src\/validation\/)/;
const reportingPath = /(^|\/)(src\/reporting\/|src\/ai\/parse-report\.ts|playwright\.config\.ts)/;

export function classifyPath(filePath: string): WorkKind {
  const normalized = filePath.replaceAll('\\', '/');
  if (pipelinePath.test(normalized)) return 'pipeline-change';
  if (/(^|\/)(\.env|credentials|secrets)/i.test(normalized)) return 'security-review';
  if (reportingPath.test(normalized)) return 'reporting-pipeline';
  if (suitePath.test(normalized) || normalized.startsWith('examples/generated/')) {
    return 'author-playwright';
  }
  if (normalized.startsWith('examples/requirements/') || normalized.startsWith('agents/')) {
    return 'derive-acceptance';
  }
  return 'orchestrate';
}

export function ownerForPath(filePath: string): AgentId {
  return routeWork(classifyPath(filePath)).owner;
}
