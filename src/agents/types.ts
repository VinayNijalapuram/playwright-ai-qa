export const agentIds = [
  'lead-orchestrator',
  'business-analyst',
  'test-automation',
  'security-review',
] as const;

export type AgentId = (typeof agentIds)[number];

export const specialistIds = ['business-analyst', 'test-automation', 'security-review'] as const;

export type SpecialistId = (typeof specialistIds)[number];

export const workAreas = [
  'requirements-analysis',
  'playwright-suite',
  'reporting',
  'data-validation',
  'ci-onboarding',
  'security-review',
] as const;

export type WorkArea = (typeof workAreas)[number];

export const taskStatuses = ['Open', 'In Progress', 'Blocked', 'Done'] as const;

export type TaskStatus = (typeof taskStatuses)[number];

export type Requirement = {
  id: string;
  title: string;
  story: string;
  source: string;
};

export type DraftCase = {
  id: string;
  title: string;
  type: 'positive' | 'negative' | 'edge' | 'accessibility';
  priority: 'P0' | 'P1' | 'P2';
  preconditions: string[];
  steps: string[];
  expected: string[];
};

export type AnalystOutput = {
  requirementId: string;
  feature: string;
  summary: string;
  assumptions: string[];
  cases: DraftCase[];
  gherkin: string;
};

export type CaseMapping = {
  caseId: string;
  title: string;
  owner: 'test-automation';
  suiteTarget: string;
  notes: string;
};

export type DataCheckResult = {
  orderId: string;
  passed: boolean;
  detail: string;
};

export type AutomationOutput = {
  requirementId: string;
  mappings: CaseMapping[];
  dataChecks: DataCheckResult[];
  draftSpecPath: string | null;
  stayedOutOf: string[];
};

export type SecurityFinding = {
  severity: 'blocking' | 'advisory';
  file: string;
  line: number | null;
  rule: string;
  detail: string;
};

export type SecurityOutput = {
  scannedFiles: number;
  findings: SecurityFinding[];
  gitignoreCoversEnv: boolean;
};

export type SubTask = {
  id: string;
  title: string;
  owner: SpecialistId;
  area: WorkArea;
  status: TaskStatus;
  verification: string;
};

export type TraceRow = {
  id: string;
  title: string;
  owner: AgentId;
  area: WorkArea | 'orchestration';
  status: TaskStatus;
  verification: string;
};

export type DefinitionOfDone = {
  passed: boolean;
  checks: { name: string; passed: boolean; detail: string }[];
};

export type Session = {
  task: string;
  requirement: Requirement | null;
  subtasks: SubTask[];
  analyst: AnalystOutput | null;
  automation: AutomationOutput | null;
  security: SecurityOutput | null;
  matrix: TraceRow[];
  definitionOfDone: DefinitionOfDone;
};
