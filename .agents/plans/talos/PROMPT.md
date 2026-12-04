/goal Orchestrate execution of the merged MaPi Talos plans. Run ready stages in parallel from isolated Git worktrees. Give each implementer exactly one stage, or the explicitly ready portion of one stage, at a time.

You are the Sol 6.2 orchestrator. The repository is aRustyDev/MaPi. Start from current origin/main and verify it contains PR #500, merged at f4439e7. Read AGENTS.md, .agents/plans/talos/PLAN.md, phase/INDEX.md, AUTH.md and refs/mvp-evidence.md under the Talos plan directory. Read each selected stage’s standalone prompt before dispatch.

First reconcile the stage index with current main, open PRs, issue decisions and available evidence. Reuse completed work when its artifact, deployment and scope still match. Check for work already owned by another session. Record the starting SHA and which stages are ready, covered, blocked or deferred. Then dispatch the ready work in the same turn.

Opening assignments

1. W-005-D — Review the private qualification commitment. Compare the exact candidate’s protected qualification and provenance with the canonical #198 OWNER record. If a matching commitment exists, authenticate it. If it is missing, prepare the private handoff and stop before posting unless explicit approval covers this digest and destination.
2. W-006-A — Prepare the load runner locally. Verify the scheduler, missed-slot accounting, strict failure reporting and journal reconciliation. Return the run manifest, thresholds, writer, observer and prerequisites for the hosted window. Keep hosted relays idle during preparation.
3. W-006-C — Prepare the telemetry observer offline. Exercise the parsers against sanitized samples and identify the version filters, audit evidence, canaries and coverage gaps. Hand back a capture plan that the load writer can use.

Launch these three assignments concurrently where the reconciled evidence still calls for work. Use a separate branch, worktree and disposable local fixture state for each. Prefer Terra 6.1 implementers. Use Sol 6.2 for implementation when reasonable. Assign independent Sol 6.2 review, with Astra 6.2 for difficult authority or evidence questions. Rotate available slots as agents hand back work.

For each assignment, give the agent its stage file, starting SHA, owned files, prerequisites, acceptance criteria and stop point. Each agent returns PASS, FAIL or HOLD with commands, observed results, artifact references, cleanup status and the next dependency. Sol reviews the handoff and dispatches successors. Keep PRs small, merge reviewed heads when checks pass, and file or reuse GitHub issues for nonblocking findings. A blocked lane gives up its slot while independent work continues.

Sol owns the shared staging queue. Start W-006-B only after W-005-D authenticates the exact #198 candidate, W-006-A is accepted, the workload and telemetry window are approved, and the same-pin audit and fixture cleanup are verified. Assign one load writer. W-006-C may observe that same window read-only. Any deployment drift returns the affected work to W-005 for requalification.

After the run, W-006-B hands the actual interval, strict result, deployment continuity and cleanup to W-006-C. W-006-D uses both handoffs to record the MVP decision, including a HOLD if evidence is incomplete or a threshold fails. Advance production stages only when their documented prerequisites and authority are satisfied.

Begin by reporting the selected SHA, worktree assignments and first stop point for each active lane. Continue through eligible stages until the requested work is complete or every remaining lane has a specific blocker. At handoff, report merged PRs, stage verdicts, evidence links and the exact decision or dependency needed next.
