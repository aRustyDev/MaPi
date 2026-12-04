# Keto MVP A1 · Map the owner commit check

Act as the workstream A reviewer for MaPi Keto issues #67 and #148.

## Context

MaPi admits a grant request before the SQLite project owner commits it. The
review must locate the current-authority check at the committing transaction.
PR #377 supplies local regression evidence. PR #379 adds receipt coverage.

## Goals

- Produce a code-path map from the evaluator decision through the owner commit.
- Give A2 an evidence matrix that distinguishes passing assertions, uncovered
  assertions, and assertions the fixture cannot observe.

## Non-goals

Source edits, new fixture code, and hosted qualification.

## Fixture scope

Trace the normal Admin grant handler, pinned evaluator decision and project owner's
SQLite transaction at the inspected revision. Use the checked-in split-owner
fixture source and dated results for synthetic projects. The only output to write
is the A1 handoff.

## Prerequisites

Use a checkout containing merged PR #377. Start at
upstream/overlay/apps/api/internal/api/mapi_admin_owner_wasip1.go. Compare
the split-owner regression with the acceptance evidence from PR #379.

## Steps and tasks

1. Record the SHA of the owner under review and the SHA of each fixture result.
2. Trace decision provenance, revision comparison, and the grant and audit writes.
3. For each of the four acceptance cases, record owner file and symbol, transaction
   boundary, fixture assertion, observed result and any missing observation.
   Distinguish product-owner observations from component-only fixture coverage.

## Acceptance criteria

- Identify the file and symbol that validate authority at the committing
  transaction and the point where the mutation and success audit are recorded.
- Map existing coverage and gaps for acknowledged revoke, stale revision while
  the actor remains authorized, session validity, and missing CSRF.

## Failure criteria

- The trace ends at admission and leaves commit authority unverified.
- A verdict lacks a code reference or a corresponding test or evidence gap. Record an unavailable revision or fixture as blocked.

## Example

Acknowledged revoke | owner transaction reference |
fixture and SHA | target grant and success audit counts covered | session
observation still required.

## Checkpoint and resume

Start a handoff at `docs/src/reports/keto-a1-<sha>.md` before the first case.
Record the worktree, branch, starting SHA, relevant pending edits, fixture alias
and effective configuration. After each case, save the tested revision, verdict,
redacted evidence path and next step. Mark unavailable evidence as blocked and
continue independent cases when the fixture is healthy. Keep credentials,
cookies, CSRF values and raw cursors out of the handoff.

Save the map one case at a time. On resume, compare the owner and fixture revisions
with the handoff and retrace changed symbols. Give A2 the path to the map, including
any outstanding rows.

## Stop point

Return the inspected SHA, code references, and coverage gaps. Hand the report
to A2. If a prerequisite is missing, report the missing revision or evidence
and preserve the partial map.

## Related plans

- [Workstream A](../keto-a-commit-authority.md)
