# Stage planning template

Fill one file for one decision or mode of authority. Use immutable stage ID and link predecessor output. Choose metrics that a reviewer can reproduce. Specify a local, read-only, hosted, public or isolated recovery lane.

```markdown
# [Stage ID] · [Specific outcome]

## Context

[Parent workstream, ticket, pinned source and exact evidence.]

## Goals

[One reviewer-verifiable outcome.]

## Non-goals

[Adjacent ownership and operations out of scope.]

## Prerequisites

[Accepted predecessor artifacts, authorized scope, pinned inputs and toolchain.]

## Steps and tasks

1. [Verify authority, target and preflight.]
2. [Execute the narrow operation and witness the effect.]
3. [Collect redacted evidence and reconcile any state.]

## Acceptance criteria

[Observable results, negative cases, fences and evidence needed.]

## Failure criteria

[Specific failures or prerequisites causing FAIL/HOLD and the safe stop.]

## Example

[A synthetic scenario, expected decision and observable effects.]

## Outputs and stop point

[Exact handoff and terminal state. Name the successor gate.]

## Copyable agent prompt

[Include full scope, prerequisites, tasks, acceptance and stop point.]
```
