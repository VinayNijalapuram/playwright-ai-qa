# Shared requirement schema and governance

Reference document for the lead orchestrator, business analyst, test-automation agent, and security reviewer.

This is the schema and governance contract for AI agentic automation in this repository. It covers one path: a sample requirement becomes acceptance criteria, the criteria are mapped onto the Playwright suite, and the change is reviewed for secrets. It is a portfolio recreation with generic names and sample data.

## 1. Requirement ID format

Use the sample project key `SHOP` plus a ticket number, for example `SHOP-1042`. If no ticket exists for a change, use `NO-TICKET-<number>`.

Requirement files live under `examples/requirements/<id>.json`. The business analyst reads those files. Specialists do not call a live ticket tracker.

## 2. Traceability matrix fields

| Field        | Meaning                                                                                                               |
| ------------ | --------------------------------------------------------------------------------------------------------------------- |
| ID           | Requirement id, or a sub-task id for the current session                                                              |
| Title        | Short description of the work                                                                                         |
| Owner        | The single agent responsible for the row                                                                              |
| Area         | requirements-analysis, playwright-suite, reporting, data-validation, ci-onboarding, security-review, or orchestration |
| Status       | Open / In Progress / Blocked / Done                                                                                   |
| Verification | How Done was confirmed                                                                                                |

Keep the matrix as small as the task needs. A one-line fix can be a single row.

## 3. Ownership

Each sub-task has one owner. The lead orchestrator routes work and checks the result. Specialists stay inside the boundaries in their agent files.

## 4. Definition of Done

A session is Done only when all of the following are true:

- Every sub-task has one owner and a final status of Done.
- A requirement id, when present, matches the format above.
- Analysis work produced Gherkin and at least one draft case, and did not produce a Playwright spec.
- Suite work mapped each case, left CI and container files untouched, and finished the sample data checks when those checks were in scope.
- Security review ran for suite, pipeline, or secret-related work, `.gitignore` still lists `.env`, and no blocking secret finding remains.

## 5. Out of scope

This contract does not include employer ticket keys, internal hostnames, credential values, or copied internal agent files. Live model calls stay optional and still use the existing `ai:generate` and `ai:triage` commands.
