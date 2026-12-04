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

## Scope

Use the controlled local synthetic fixture to verify the Worker's behavior when a
declared work budget is exhausted. Keep a cold-project control at its ordinary
rate. Treat this check as its own result.

## Prerequisites

Require the reviewed D1 runner, fixture manifest, and telemetry. Declare the
fixture work limit and record the expected response and stop conditions.

## Steps and tasks

1. Record the fixture's declared work limit, expected terminal result, and the
   control's known response. Use the existing bounded fixture case.
2. Observe the capacity result and independent cold-project result.
3. Apply the configured stop condition and preserve the available evidence.

## Acceptance criteria

- A synthetic request over the fixture's work limit fails closed. The cold
  project continues to serve the expected result.
- End the case if the cold control fails or an unexpected allow, disclosure,
  or mutation occurs. The runner preserves partial measurements on stop.

## Failure criteria

- An unexpected allow, disclosure, mutation, or cold-project failure stops the
  case immediately. Mark the capacity criterion failed.
- Unknown fixture limits or absent observations leave the result blocked.

## Example

The bounded request reports capacity exceeded and produces
zero protected effects. The cold-project check returns its declared result.

## Stop point

Report the fixture limit, observed failure behavior, cold-project result, and
partial measurements if stopped. Hand the result to Sol. Stop before the hosted
soak. A failed control or incorrect response stays open on #208.

## Related plans

- [Workstream D](../keto-d-capacity-qualification.md)
- [Prerequisite stage D1](d1-validate-runner-and-telemetry.md)
