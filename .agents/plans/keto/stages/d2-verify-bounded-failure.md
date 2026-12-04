# Keto MVP D2 · Verify bounded failure behavior

Act as the MaPi Keto capacity fixture verifier for issue #208.

## Context

Issue #208 expects controlled capacity failure and a functioning cold-project
control. A bounded fixture case establishes error behavior independently of
steady-state throughput.

## Goals

- Verify fail-closed behavior at the declared synthetic fixture work limit.
- Preserve the cold-project result and any partial output when the case stops.

## Non-goals

Hosted soak, shared-service saturation, and changing runtime work limits.

## Fixture scope

Use the D1 local runner's fixed over-budget synthetic graph and a separate cold
project with a known allowed check. Identify the checked-in case, configured read
limit and fixture sizes before running it. The documented indexed fixture expects
empty HTTP 503 at that limit. Keep the cold project at its declared ordinary
rate. [Bounded fixture evidence](../../../../docs/src/reports/keto-private-staging.md#hosted-indexed-component-qualification)

## Prerequisites

Require the reviewed D1 runner, fixture manifest, and telemetry. Declare the
fixture work limit and record the expected response and stop conditions.

## Steps and tasks

1. Record the fixture's declared work limit, expected terminal result, and the
   control's known response. Use the existing bounded fixture case.
2. Observe the capacity result and independent cold-project result.
3. Apply the configured stop condition and preserve the available evidence.

## Acceptance criteria

- The single fixed over-budget case returns empty HTTP 503 and zero protected
  effects. Observe the separate cold project's expected successful check before,
  during and after the case.
- End the case if the cold control fails or an unexpected allow, disclosure,
  or mutation occurs. The runner preserves partial measurements on stop.

## Failure criteria

- An unexpected allow, disclosure, mutation, or cold-project failure stops the
  case immediately. Mark the capacity criterion failed.
- Unknown fixture limits or absent observations leave the result blocked.

## Example

The bounded request reports capacity exceeded and produces
zero protected effects. The cold-project check returns its declared result.

## Checkpoint and resume

Start a handoff at `docs/src/reports/keto-d2-<sha>.md` before the first case.
Record the worktree, branch, starting SHA, relevant pending edits, fixture alias
and effective configuration. After each case, save the tested revision, verdict,
redacted evidence path and next step. Mark unavailable evidence as blocked and
continue independent cases when the fixture is healthy. Keep credentials,
cookies, CSRF values and raw cursors out of the handoff.

Save the fixture limit and expected cold result before execution. Record each
response, protected-effect counts, stop reason and partial-report location. On
resume, verify both local project aliases and baseline state before rerunning an
incomplete pair. Give Sol the local verdict and an explicit row for the separate
same-candidate hosted observation still needed by #208.

## Stop point

Report the fixture limit, observed failure behavior, cold-project result, and
partial measurements if stopped. Hand the result to Sol. Stop before the hosted
soak. A failed control or incorrect response stays open on #208.

## Related plans

- [Workstream D](../keto-d-capacity-qualification.md)
- [Prerequisite stage D1](d1-validate-runner-and-telemetry.md)
