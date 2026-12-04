# W-008 orchestration prompt

Use this in a new authorized work session. Select exactly one ready stage per implementer and copy the full prompt from its Markdown file. [Stage files](PLAN.md) · [W-008-A](prompts/goal-a-rehearse-cutover-and-rollback.md) · [W-008-B](prompts/goal-b-record-release-go-or-hold.md)

```text
/goal Complete the accepted evidence for W-008 — Authority handoff and release decision.
Stop after this workstream’s reviewed evidence and handoff. Do not launch downstream work.

Use Sol 6.2 to orchestrate. Prefer Terra 6.1 for implementation, with Sol 6.2
as a reasonable alternative. Use Sol 6.2 for review or Astra 6.2 for a difficult
cross-boundary decision. Recheck model availability and the current workspace.

Scope: One-writer cutover and rollback evidence plus a specific Talos go or hold for the combined release.
Stages: W-008-A, W-008-B.
Prerequisites: accepted external handoffs (W-007-B),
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
