# Agents

These files describe the AI agentic automation design for this portfolio.

| File                                          | Role                                                                     |
| --------------------------------------------- | ------------------------------------------------------------------------ |
| `lead-orchestrator.agent.md`                  | Receives a task, splits it, routes it, and checks the Definition of Done |
| `business-analyst.agent.md`                   | Turns a requirement into Gherkin and draft test cases                    |
| `test-automation.agent.md`                    | Owns the Playwright suite, reporting, and data-validation helpers        |
| `security-review.agent.md`                    | Reviews changes for committed secrets and credentials                    |
| `shared-requirement-schema-and-governance.md` | Requirement ids, traceability matrix, and Definition of Done             |

Run the offline demo with `npm run agents:demo`. No API key is required.
