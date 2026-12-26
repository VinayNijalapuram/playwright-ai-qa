# Shared requirement schema and governance

Reference for the lead orchestrator, business analyst, test automation, and security review agents.

This is the schema and governance contract for the multi-agent demo in this repository. It is a portfolio recreation: public requirement ids, sample stories, and local record checks. It is not a copy of an employer tracker or an employer repository.

## 1. Requirement id format

Use `REQ-` plus four digits, for example `REQ-2041`.

Sample files live under `examples/requirements/`. If an id is missing, the business analyst asks the orchestrator to fetch or supply the JSON. Agents do not invent ids and do not call a private ticket system.

The existing story file `examples/stories/promo-code.md` is the human-readable source for `REQ-2041`. The JSON file is the fetched-requirement shape the agents read.

## 2. Traceability matrix

| Field        | Meaning                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------- |
| ID           | Requirement id, `REQ-0000`                                                                   |
| Title        | Short description of the sub-task                                                            |
| Owner        | The single agent responsible                                                                 |
| Area         | requirements-analysis / playwright-suite / reporting / data-validation / pipeline / security |
| Status       | Open / In Progress / Blocked / Done                                                          |
| Verification | The check that confirmed Done                                                                |

Keep the matrix as small as the task. A one-line fix can be a single row. A cover-requirement demo uses one row per sub-task.

## 3. Single-owner rule

Each sub-task has one owner. The orchestrator may sequence work. It does not share authorship of a sub-task across two specialists.

## 4. Routing

| Work                                       | Owner             |
| ------------------------------------------ | ----------------- |
| Gherkin and draft cases                    | business-analyst  |
| Playwright suite, reporting, record checks | test-automation   |
| Secret and credential review               | security-review   |
| CI workflow files                          | lead-orchestrator |

## 5. Security review

Security review is mandatory when a change touches env files, config, tokens, credentials, or data files. A clean demo still runs the review so the gate stays visible.

## 6. Definition of Done

See the lead orchestrator file. `npm run agents:demo` evaluates the same checks in code (`src/agents/dod.ts`) and exits non-zero when a check fails.

## 7. What this recreation leaves out

- Employer ticket keys, project codes, and tracker URLs
- Internal environment property files and credential values
- Database connection details
- Container and vendor pipeline definitions from any workplace repository
- Live model calls in the default demo path
