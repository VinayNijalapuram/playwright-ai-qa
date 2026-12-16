export type FailureStatus = 'failed' | 'flaky' | 'timedOut';

export type FailureAttachment = {
  name: string;
  path?: string;
};

export type FailureRecord = {
  id: string;
  title: string;
  file: string;
  line?: number;
  project: string;
  status: FailureStatus;
  durationMs: number;
  errorMessage: string;
  stack: string;
  attachments: FailureAttachment[];
};

type JsonError = {
  message?: string;
  stack?: string;
};

type JsonResult = {
  status?: string;
  duration?: number;
  error?: JsonError;
  errors?: JsonError[];
  attachments?: { name?: string; path?: string }[];
};

type JsonTest = {
  projectName?: string;
  status?: string;
  results?: JsonResult[];
};

type JsonSpec = {
  title?: string;
  file?: string;
  line?: number;
  tests?: JsonTest[];
};

type JsonSuite = {
  title?: string;
  file?: string;
  specs?: JsonSpec[];
  suites?: JsonSuite[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function stripAnsi(value: string): string {
  const escape = String.fromCharCode(0x1b);
  return value.replace(new RegExp(`${escape}\\[[0-9;]*m`, 'g'), '');
}

function keepSuiteTitle(title: string | undefined): string | undefined {
  if (!title) return undefined;
  if (/\.(spec|test|setup)\.[cm]?[jt]sx?$/.test(title)) return undefined;
  return title;
}

function outcome(test: JsonTest, result: JsonResult): FailureStatus {
  if (test.status === 'flaky') return 'flaky';
  if (test.status === 'timedOut' || result.status === 'timedOut') return 'timedOut';
  return 'failed';
}

function attachmentsFrom(results: JsonResult[]): FailureAttachment[] {
  const seen = new Set<string>();
  const attachments: FailureAttachment[] = [];
  for (const result of results) {
    for (const attachment of result.attachments ?? []) {
      const name = attachment.name || 'attachment';
      const key = `${name}:${attachment.path ?? ''}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const item: FailureAttachment = { name };
      if (attachment.path) item.path = attachment.path;
      attachments.push(item);
    }
  }
  return attachments;
}

function walk(suite: JsonSuite, titles: string[], records: Omit<FailureRecord, 'id'>[]): void {
  const nextTitles = [...titles];
  const suiteTitle = keepSuiteTitle(suite.title);
  if (suiteTitle) nextTitles.push(suiteTitle);

  for (const spec of suite.specs ?? []) {
    const title = [...nextTitles, spec.title].filter(Boolean).join(' › ');
    for (const testCase of spec.tests ?? []) {
      if (!['unexpected', 'flaky', 'timedOut'].includes(testCase.status ?? '')) continue;
      const results = testCase.results ?? [];
      const failed = [...results]
        .reverse()
        .find((result) => result.status === 'failed' || result.status === 'timedOut');
      const result = failed ?? results[results.length - 1];
      if (!result) continue;
      const error = result.error ?? result.errors?.[0];
      const record: Omit<FailureRecord, 'id'> = {
        title: title || '(untitled)',
        file: spec.file || suite.file || 'unknown',
        project: testCase.projectName || 'unknown',
        status: outcome(testCase, result),
        durationMs: typeof result.duration === 'number' ? result.duration : 0,
        errorMessage: stripAnsi(error?.message ?? '(no error message)'),
        stack: stripAnsi(error?.stack ?? ''),
        attachments: attachmentsFrom(results),
      };
      if (typeof spec.line === 'number') record.line = spec.line;
      records.push(record);
    }
  }

  for (const child of suite.suites ?? []) walk(child, nextTitles, records);
}

/** Pull failed, flaky, and timed-out tests out of a Playwright JSON report. */
export function collectFailures(report: unknown): FailureRecord[] {
  if (!isRecord(report) || !Array.isArray(report.suites)) return [];
  const records: Omit<FailureRecord, 'id'>[] = [];
  for (const suite of report.suites) {
    if (isRecord(suite)) walk(suite as JsonSuite, [], records);
  }
  return records.map((record, index) => ({ ...record, id: `F${index + 1}` }));
}
