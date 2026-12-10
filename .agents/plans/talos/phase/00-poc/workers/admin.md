# Talos Admin · PoC SPEC

**PoC placement.** A synthetic operator exercises the local Authority fixture. Admin first needs its own authorization and settlement contract at Prototype and its own private serving Worker at MVP.

**PoC** → [Prototype](../../01-prototype/workers/admin.md) → [MVP](../../02-mvp/workers/admin.md) → [Production](../../../../../../docs/src/talos/workers/admin.md)

## Stage contract

The PoC operator supplies one of two synthetic project tokens and a canonical action. The harness compares issue, direct verify, rotate and revoke results to the native oracle. For issue, capture status, ID, Location and whether a secret was present. A fresh 201 can carry the credential once. An identical issue retry returns the same ID without disclosing it again. Direct verify belongs to the local compatibility fixture.

## Callers, bindings and state

The SDK and HTTP harness call the local Worker, which routes to the project DO. There is no separately callable `TalosAdmin`, MaPi session, Keto check or durable Admin intent in this variant. Authority owns all persisted state. Keep fixture tokens and fresh secrets out of the comparison report. [Observed PoC scope](../../../../../../docs/reports/talos/local-poc.md)

## Qualification for Prototype

Record the wire comparison, same-project retry and cross-project rejection against the pinned build. A repeated secret disclosure or a request reaching the wrong project blocks the PoC sign-off. The Prototype needs a real distinction between the authenticated requester, the client issue request ID and the owner’s prepared intent nonce before it can claim authorized replay.

[Delivery plan](../../../delivery/index.md#worker-specifications-by-stage) · [Feature matrix](../../../delivery/feature-tracks.md#lifecycle-intent-and-inventory) · [Owning task](../../../delivery/implementation-tasks.md#task-runtime) · [Stage gate](../../../delivery/implementation-tasks.md#gate-poc)
