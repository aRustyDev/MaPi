# Talos program specification

**Source contract** Talos OSS v26.2.0 at `7fd7c2131500c3ce09006672e2aef66f9a96d9c3`, with the generated Ory client at the compatible revision. The comparison pairs a pinned native server and the candidate Go/Wasm Worker using SQLite. The deployed project authority is a separate named Durable Object for each project.

| Surface | Contract |
| --- | --- |
| Issue | Canonical private route. A new issued key may expose its plaintext once. An identical authorized replay recovers the same scoped metadata and Location only. Changed input and wrong owner conflict. |
| Rotate | One durable successor and atomic terminal predecessor. Zero rotation overlap. A retry after an ambiguous reply returns a redacted disposition under the same ownership fence. |
| Revoke | Acknowledged only for an authoritative terminal transition. Future requests and requests held before the final generation check deny immediately after acknowledgment. Work that crossed the gate before acknowledgment has its earlier authorization boundary. |
| Inventory | Project-scoped sanitized list and detail with pinned actor/status validation and descending key-ID ordering. Signed cursors bind project and filter. |
| Verify | Synchronous current state, scope, deadline and generation. MaPi derives project and tenant from trusted context. Keto receives scoped principal/action/resource metadata. Final owner gate checks current eligibility. |
| Platform failure | Malformed and mixed lanes use the documented client errors. Missing permission denies. Dependency unavailable fails closed before handler dispatch or protected-store mutation. |
| Observability | Redacted and bounded diagnostics. Durable lifecycle audit remains observable with sampled tracing disabled. |
| Recovery | One writer and committed generation. At production, replacement-primary recovery proves zero lost acknowledged access-affecting mutations under the supported fault model and a verified reopen within 60 minutes. |

## Supported ingress boundary

The first held machine case is the exact project-status route in the MaPi Worker. Existing Admin session/operator, OAuth and GitHub Ping handlers are separate authorities. The private qualification Ping accepts the configured synthetic hook only in project A with one deduplicated durable receipt. A result from one lane supplies zero authority to the others.

## Evidence classification

Label local experiment, hosted functional case, hosted capacity run, and approved release disposition explicitly. Keep the Worker/namespace identity and protected scopes in private manifests. For a successor, authenticate deployment continuity, before/after active version inventory, admission scope, source artifacts and the selected canonical OWNER line before exercising the full capacity fixture.

[Pinned Talos source specification](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/.agents/plans/mapi/talos/docs/source-spec.md) · [Existing Talos engineering plan](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/.agents/plans/mapi/talos/PLAN.md) · [INTEGRATED.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/src/workers/machine-held-app/INTEGRATED.md) · [Private held load runbook](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/src/workers/machine-held-app/LOAD.md) · [Talos recovery protocol](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/.agents/plans/mapi/talos/docs/recovery.md)
