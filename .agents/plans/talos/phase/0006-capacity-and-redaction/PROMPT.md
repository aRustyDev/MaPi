# W-006 orchestration prompt

Use this in a new authorized work session. Select exactly one ready stage per implementer and copy the full prompt from its Markdown file. [Stage files](PLAN.md) · [W-006-A](prompts/goal-a-prepare-capacity-evidence.md) · [W-006-B](prompts/goal-b-run-exact-full-profile.md) · [W-006-C](prompts/goal-c-collect-redaction-and-runtime.md) · [W-006-D](prompts/goal-d-decide-mvp-capacity-gate.md)

```text
/goal Complete the accepted evidence for W-006 — Hosted capacity, freshness, and redaction.
Stop after this workstream’s reviewed evidence and handoff. Do not launch downstream work.

Use Sol 6.2 to orchestrate. Prefer Terra 6.1 for implementation, with Sol 6.2
as a reasonable alternative. Use Sol 6.2 for review or Astra 6.2 for a difficult
cross-boundary decision. Recheck model availability and the current workspace.

Scope: An exact-pinned full capacity and failure run with reviewed telemetry, audit and cleanup, or an explicitly approved measured cohort disposition.
Preparation can overlap W-005-D and W-006-A. Before hosted load, verify audit/retirement and observer readiness. During load only read-only capture shares the window. W-006-D consumes the B and C outcomes even if one fails.
Stages: W-006-A, W-006-B, W-006-C, W-006-D.
Start W-006-A local preparation and W-006-C offline observer preparation concurrently.
W-005-D and the approved window gate live capture and load. Check or reuse exact
pre-load audit before B. Use one fixture writer. C receives B’s window and cleanup
before final review. D may record HOLD from partial or failed outcomes.
Acceptance: every required stage meets its own observable criteria, artifact pins
are current, reviewers confirm effects and cleanup, and handoff evidence is linked.
Stop: on workstream PASS, any unresolved FAIL, or a HOLD requiring independent
approval/evidence. Record the result and do not begin the successor workstream.

Use short PR cycles for authorized changes and merge only the reviewed exact head
after checks pass. Record nonblocking hardening on the owning issue when authorized.
Serialize fixture mutations. Pair one read-only observer with the designated load writer. Protect credentials
and private evidence, and keep any publication behind the destination-specific gate.
```
