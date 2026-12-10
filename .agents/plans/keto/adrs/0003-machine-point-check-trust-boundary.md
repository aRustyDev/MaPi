# ADR 0003 · Machine point-check trust boundary

**Status** · Open question. **Decision lead** · Proposed MaPi protected-resource owner with Talos verification, Keto authorization and Security reviewers. Named joint approval is open. **Needed before** · Binding PointCheck to a real machine caller.

## Recommendation for approval

**Recommended decision.** Give the MaPi resource owner a dedicated PointCheck binding. Talos verifies the raw key. Keto receives the verified principal, tenant/project, action and resource and returns a decision bound to the scoped policy revision. For the first project-status route, install the resource owner's durable dispatch fence before acknowledging a covered Keto revoke. After the final Talos key check, compare the fence and deadline and start the handler synchronously.

**First gate.** Production split · optional machine-route enrollment. The private Talos W-005 integration needs its own joint decision if it enrolls earlier. Keto's password-session MVP can proceed independently. The new machine binding depends on 0002 writer coverage and joint MaPi/Keto dispatch ordering. K31 and K36 need the machine tests only for compositions that enroll this route.

**Evidence for approval.** MaPi and Keto should approve one ordering contract with Talos and Security. The local Talos experiment supplies synthetic evidence. On the actual composition, witness dispatch on both sides of an acknowledged Keto revoke and separately race a Talos key revoke or expiry. Verify zero rejected handler starts or effects, fail closed on lost fence confirmation, reject foreign scope, and inspect payloads and diagnostics for raw key material. Measure dispatch and revoke latency before enrollment. [Talos ADR 0010 and local evidence](https://github.com/aRustyDev/MaPi/blob/codex/talos-microservice-design/.agents/plans/talos/adrs/0010-policy-revision-at-machine-dispatch.md)

[K31](../delivery-roadmap/issue-tasks.md#task-k31) · [K36](../delivery-roadmap/issue-tasks.md#task-k36)

## Context

The earlier PointCheck projection reused Product's credential-bearing check signature. The proposed dedicated binding scopes the first Talos machine route to a verified MaPi resource owner. Talos verifies the same-project key and MaPi sends Keto only verified machine identity and scoped permission inputs. The resource owner owns the final Talos key-generation and expiry check and its local policy fence before dispatch. The browser Admin contract has a separate native session path. [Keto PointCheck and dispatch contract](../../../../docs/src/keto/service-contracts.md#machine-pointcheck-and-dispatch-fence) · [Talos ADR 0006](https://github.com/aRustyDev/MaPi/blob/codex/talos-microservice-design/.agents/plans/talos/adrs/0006-machine-admission-and-final-fence.md) · [Talos W-005](../../talos/phase/0005-hosted-admission/spec.md)

## Options

| Option | Trade-off |
| --- | --- |
| Define a distinct, dedicated PointCheck request accepted only from the scoped MaPi resource owner. Carry verified tenant/project, stable principal, allowed action/resource and invocation context. | Keeps the machine secret in the Talos verification path. The effective caller binding and owner must enforce the whole trust boundary. This is suitable only for the approved direct composition. |
| Add a short-lived, audience-bound proof of the verified machine identity and operation alongside the dedicated binding. | Can bind the call across additional allowed hops and support independent validation. Adds a signer, rotation, expiry/replay rules and availability dependencies. A valid identity proof still requires current graph and final resource-owner checks. |
| Keep PointCheck unavailable and keep the selected route on its separately qualified existing adapter, if approved by its owner. | Avoids exposing an unresolved contract. Defers the machine capability on the proposed split, and requires the existing route to retain its independent qualification. |

## Evidence to decide

Use [Talos ADR 0010](https://github.com/aRustyDev/MaPi/blob/codex/talos-microservice-design/.agents/plans/talos/adrs/0010-policy-revision-at-machine-dispatch.md) for the joint MaPi/Keto decision on when an acknowledged Keto policy change wins over held machine dispatch. The scoped caller evidence and final Talos key check have their own acceptance tests. Machine route approval remains open.

Pin the chosen caller, environment, issuer/audience when applicable, tenant/project, actor, action/resource, deadline, graph-generation/revision policy and final resource-dispatch gate. Decide how a Keto permission change between return and dispatch is covered along with the Talos generation/expiry check. On the selected pair test raw credential absence in payload and diagnostics, wrong binding/audience/project, substituted actor/resource, a held request crossing Talos revoke and a separate held request crossing Keto revoke, intervening awaits, and dependency failure. Rejected paths start zero handlers and produce zero protected effects. Keep the binding absent pending joint acceptance and exercise rollback privilege in the release pair.

[K23](../delivery-roadmap/issue-tasks.md#task-k23) · [K31](../delivery-roadmap/issue-tasks.md#task-k31) · [K36](../delivery-roadmap/issue-tasks.md#task-k36) · [Application machine route #198](https://github.com/aRustyDev/MaPi/issues/198) · [Machine diagnostics #490](https://github.com/aRustyDev/MaPi/issues/490)
