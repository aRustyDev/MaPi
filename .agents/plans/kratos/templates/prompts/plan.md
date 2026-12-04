# Stage planning prompt

Copy this into a planning session when adding or revising one stage.

```text
Plan Kratos stage <ID> for <specific outcome>.

Scope
Read the relevant canonical Kratos milestone, work item, existing reports and adjacent owner contracts. The deliverable is the standalone Markdown stage package. Preserve approved environments, issue mappings and existing evidence.

Prerequisites
Identify the prerequisite stage outputs, exact source and candidate pins, authorization, current issue state and test resources. Mark evidence as local, hosted synthetic or a production-like rehearsal.

Tasks
- Write goals, scope and non-goals.
- Define the context, a representative example, ordered tasks, explicit acceptance and failure criteria, expected outputs and a stop point.
- Write a standalone goal prompt and narrow verify-inputs, execute and review prompts.
- Record current evidence in MEMORY.md and stage-specific considerations in NOTES.md. Verify links and dependency direction.

Acceptance criteria
The plan names the outcome, exact source of acceptance, approved scope and each handoff. A different agent can start from the plan and stop correctly.

Stop point
Return the reviewed stage package. Do not execute the stage.
```
