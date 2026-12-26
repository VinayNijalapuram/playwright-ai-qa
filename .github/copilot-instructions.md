# Copilot instructions

This repository is a public Playwright portfolio plus a multi-agent demo.

Read `agents/shared-requirement-schema-and-governance.md` before splitting work. Route requirement drafting to `business-analyst`, Playwright and record checks to `test-automation`, and secret review to `security-review`. The lead orchestrator keeps CI workflow files and the Definition of Done.

`npm test` does not call a model. `npm run agents:demo` runs the multi-agent sample with no API key.

Do not commit `.env`. Do not copy employer ticket keys, environment values, or credentials into this repository.
