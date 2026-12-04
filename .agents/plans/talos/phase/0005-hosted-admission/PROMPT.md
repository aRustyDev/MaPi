# W-005 orchestration prompt

Use this in a new authorized work session. Select exactly one ready stage per implementer and copy the full prompt from its Markdown file. [Stage files](PLAN.md) · [W-005-A](prompts/goal-a-verify-machine-admission-boundary.md) · [W-005-B](prompts/goal-b-freeze-private-deployment.md) · [W-005-C](prompts/goal-c-run-integrated-hosted-matrix.md) · [W-005-D](prompts/goal-d-authorize-owner-commitment.md)

```text
/goal Complete the accepted evidence for W-005 — Integrated admission and exact deployment proof.
Stop after this workstream’s reviewed evidence and handoff. Do not launch downstream work.

Use Sol 6.2 to orchestrate. Prefer Terra 6.1 for implementation, with Sol 6.2
as a reasonable alternative. Use Sol 6.2 for review or Astra 6.2 for a difficult
cross-boundary decision. Recheck model availability and the current workspace.

Scope: Exact two-project hosted admission evidence and an authenticated handoff for the #199 driver.
One reviewer may verify the exact raw file and prepare the OWNER handoff while W-006-A and offline W-006-C proceed. Stop at a private draft if publication authority is missing.
Stages: W-005-A, W-005-B, W-005-C, W-005-D.
Prerequisites: accepted external handoffs (W-002-C, W-003-B, W-004-B),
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
