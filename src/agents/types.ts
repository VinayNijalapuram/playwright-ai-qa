export const agentIds = [
  'lead-orchestrator',
  'business-analyst',
  'test-automation',
  'security-review',
] as const;

export type AgentId = (typeof agentIds)[number];

export const workAreas = [
  'requirements-analysis',
  'playwright-suite',
  'reporting',
  'data-validation',
  'pipeline',
  'security',
] as const;

export type WorkArea = (typeof workAreas)[number];

export const workKinds = [
  'derive-acceptance',
  'author-playwright',
  'reporting-pipeline',
  'data-validation',
  'pipeline-change',
  'security-review',
  'orchestrate',
] as const;

export type WorkKind = (typeof workKinds)[number];

export const requirementStatuses = ['Open', 'In Progress', 'Blocked', 'Done'] as const;

export type RequirementStatus = (typeof requirementStatuses)[number];

export type AcceptanceItem = {
  id: string;
  title: string;
  given: string;
  when: string;
  then: string;
  priority: 'P0' | 'P1' | 'P2';
  type: 'positive' | 'negative' | 'edge' | 'accessibility';
};

export type Requirement = {
  id: string;
  title: string;
  source: string;
  story: string;
  assumptions: string[];
  acceptance: AcceptanceItem[];
  coverageHints: string[];
};

export type DraftCase = {
  id: string;
  title: string;
  priority: AcceptanceItem['priority'];
  type: AcceptanceItem['type'];
  preconditions: string[];
  steps: string[];
  expected: string[];
};

export type AnalystOutput = {
  requirementId: string;
  feature: string;
  summary: string;
  assumptions: string[];
  gherkin: string;
  cases: DraftCase[];
};

export type CoverageRow = {
  caseId: string;
  title: string;
  status: 'covered' | 'draft-only' | 'unmapped';
  location: string;
  note: string;
};

export type ValidationCheck = {
  name: string;
  passed: boolean;
  detail: string;
};

export type AutomationOutput = {
  requirementId: string;
  coverage: CoverageRow[];
  draftSpec: string;
  validation: ValidationCheck[];
};

export type SecurityFinding = {
  severity: 'high' | 'medium' | 'low';
  path: string;
  rule: string;
  detail: string;
};

export type SecurityOutput = {
  scanned: string[];
  findings: SecurityFinding[];
  passed: boolean;
};

export type TraceRow = {
  id: string;
  title: string;
  owner: AgentId;
  area: WorkArea;
  status: RequirementStatus;
  verification: string;
};

export type SubTask = {
  id: string;
  title: string;
  kind: WorkKind;
  owner: AgentId;
  area: WorkArea;
  status: RequirementStatus;
};

export type DodCheck = {
  name: string;
  passed: boolean;
  detail: string;
};

export type AgentRun = {
  task: string;
  requirement: Requirement;
  subtasks: SubTask[];
  analyst: AnalystOutput;
  automation: AutomationOutput;
  security: SecurityOutput;
  traceability: TraceRow[];
  definitionOfDone: DodCheck[];
  passed: boolean;
};
