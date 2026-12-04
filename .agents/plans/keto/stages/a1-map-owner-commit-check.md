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

## Scope

Read the Admin grant path and its existing local verification. Trace current
authority from the evaluator decision through the project owner's SQLite commit
to the grant and success audit. This stage is read-only.

## Prerequisites

Use a checkout containing merged PR #377. Start at
upstream/overlay/apps/api/internal/api/mapi_admin_owner_wasip1.go. Compare
the split-owner regression with the acceptance evidence from PR #379.

## Steps and tasks

1. Record the checkout SHA and read the grant owner handler and fixture results.
2. Trace decision provenance, revision comparison, and the point that records
   the grant and audit. Record symbols and file locations for each transition.
3. Match the existing assertions to the four cases in the acceptance criteria.
   Classify each as covered, missing, or blocked, with supporting references.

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

## Stop point

Return the inspected SHA, code references, and coverage gaps. Hand the report
to A2. If a prerequisite is missing, report the missing revision or evidence
and stop at the read-only boundary.

## Related plans

- [Workstream A](../keto-a-commit-authority.md)
