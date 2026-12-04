# W-002 orchestration prompt

Use this in a new authorized work session. Select exactly one ready stage per implementer and copy the full prompt from its Markdown file. [Stage files](PLAN.md) · [W-002-A](prompts/goal-a-prove-lifecycle-atomicity.md) · [W-002-B](prompts/goal-b-review-admin-authorization.md) · [W-002-C](prompts/goal-c-hosted-admin-replay.md)

```text
/goal Complete the accepted evidence for W-002 — Lifecycle and trusted Admin replay.
Stop after this workstream’s reviewed evidence and handoff. Do not launch downstream work.

Use Sol 6.2 to orchestrate. Prefer Terra 6.1 for implementation, with Sol 6.2
as a reasonable alternative. Use Sol 6.2 for review or Astra 6.2 for a difficult
cross-boundary decision. Recheck model availability and the current workspace.

Scope: A single project-scoped lifecycle writer with durable sanitized receipts and proven ambiguous-response recovery.
Stages: W-002-A, W-002-B, W-002-C.
Prerequisites: accepted external handoffs (W-001-B),
current repo instructions and the authorization conditions for each selected stage.
Acceptance: every required stage meets its own observable criteria, artifact pins
are current, reviewers confirm effects and cleanup, and handoff evidence is linked.
Stop: on workstream PASS, any unresolved FAIL, or a HOLD requiring independent
approval/evidence. Record the result and do not begin the successor workstream.

Use short PR cycles for authorized changes and merge only the reviewed exact head
after checks pass. Record nonblocking hardening on the owning issue when authorized.
Serialize fixture mutations. Pair one read-only observer with the designated load writer. Protect credentials
and private evidence, and keep any publication behind the destination-specific gate.
```
