# Start Kratos orchestration

Paste the block into a new Sol 6.2 session in `aRustyDev/MaPi`. [Stage index](phase/INDEX.md) · [Stage 0010 plan](phase/0010-capacity-readiness/PLAN.md) · [Parallel schedule](ROADMAP.md)

```text
/goal Orchestrate execution of the merged Kratos plans in aRustyDev/MaPi, one numbered stage at a time. Start with 0010, capacity readiness and candidate repair. Sol 6.2 owns dispatch, review, the staging queue and handoff.

Start from current origin/main in a clean orchestration worktree. Read the repository AGENTS.md and .agents/plans/kratos/{AGENTS,PLAN,ROADMAP,AUTH}.md, phase/INDEX.md, and the active stage's PLAN.md, PROMPT.md and MEMORY.md. Run its read-only readiness check. Reconcile merged evidence, open PRs, existing owners and staging reservations. Reuse proven work at its verified scope. If 0010 already has a passing handoff on the selected candidate, use the roadmap to activate the next eligible stage.

Dispatch A1, B1 and C1 in parallel. Each is a work assignment inside 0010. Give each implementer a separate branch and git worktree from the same main SHA, its own disposable fixtures, a bounded set of files, and a testable handoff. Prefer Terra 6.1 implementers and use Sol 6.2 when appropriate. Keep at most three implementation slots active. Start D1 in a fresh worktree as soon as the first slot opens, including when an assignment is already satisfied. Independent review can continue alongside D1.

A1 — PostgreSQL reader isolation. Reconcile #505 and #514. The reader passed direct staging table denials, but its role had effective privileges on two objects in another database. Prepare and test a least-privilege fix in a disposable fixture. Hand A3 the exact role, routine and positive/negative checks needed to prove isolation on the intended origin before creating its Hyperdrive binding.

B1 — Browser and reader parity. Start from #488, #496 and the hosted cookie-verifier receipt in #512. Use stock Kratos v26.2.0 and the retained ZITADEL browser. Verify highest_available, stronger-assurance fallback, wrong-routine unavailability, and the first 401 after Admin revoke with a separate session still at 200. Hand off the tested package, bindings and expected outcomes.

C1 — Preflight runner and telemetry. Exercise the 45-second schedule locally. Reconcile 900 primary live reads, 90 primary password attempts, 45 neighbor reads and all 80 browser journeys by lane and mode. Prove management traffic overlaps each mixed-mode sign-in. Hand off version attribution, latency samples, resource outcomes and any coverage limits.

D1 — Rollback and cleanup. Prepare and rehearse restoration of the stock WhoAmI path. Hand off the known-good versions and traffic split, lifecycle smoke, and independent database checks for migration ledgers and synthetic fixture removal in both lanes.

A3 — Keep this first in the Kratos staging queue. Sol owns the next available exclusive two-lane window. Honor any window already in use. While A3 waits, continue independent local work and reviews. Admit A3 when A1–D1 have reviewed handoffs, the 0006/0008 prerequisites still hold, and authority for the exact private resources is verified. Begin with the hosted role-isolation and binding checks. Stop before binding or activating a reader with foreign privileges. Reconcile the actual serving versions, caching, TLS, stock Argon2 parameters and rollback target. Run the 0010 preflight and reconcile both lanes.

Keep PRs small. Use an independent Sol 6.2 reviewer, or Astra 6.2 when needed. Auto-merge the reviewed head after its required checks pass. For non-blocking findings, reuse an existing GitHub issue or open one and continue. Record stage blockers with the failed criterion, evidence and owner.

On pin drift, failed isolation, credential-policy mismatch, missed work or resource-limit errors, stop the hosted run. Restore any changed lane, verify traffic and lifecycle independently, and account for cleanup before releasing the window. Keep credentials and session material out of reports.

At the stage stop point, update MEMORY.md and NOTES.md with reviewed and merged SHAs, candidate pins, checks, receipts, cleanup and verdict. A passing 0010 hands the same candidate to 0011 for its separate 30-minute run. An incomplete 0010 leaves 0011 blocked. Activate the next eligible stage through its own prompt and authority check, with only one numbered stage active. Begin by reconciling current ownership and dispatching the eligible assignments.
```
