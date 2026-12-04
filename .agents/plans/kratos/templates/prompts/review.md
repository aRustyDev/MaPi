# Reviewer prompt

Copy this into an independent review session.

```text
Review Kratos stage <ID> at exact candidate <revision or deployment pin>.

Scope
Audit the stated acceptance criteria, boundary changes, provenance, and rollback or cleanup evidence.

Prerequisites
Read the canonical issue and stage spec, exact diff or artifact pin, relevant run output and authorized scope. Use the documented evidence level and inspect test setup before relying on conclusions.

Tasks
- Check positive and negative behavior, scoped authority, partial failure and data cleanup.
- Verify exact version, configuration, schema, fixture and coverage. Identify observations that cannot prove the host or scope claimed.
- Report concrete findings and which stage criteria remain open. Give an approve, request changes or incomplete-evidence verdict for the exact reviewed head.

Acceptance criteria
Every verdict cites independently verifiable evidence. Severity follows impact to the stage scope. The review distinguishes partial evidence, missing evidence and observed failure.

Stop point
Return the exact-head verdict and evidence gaps. Leave implementation, approval, deployment and issue closure to the authorized owner.
```
