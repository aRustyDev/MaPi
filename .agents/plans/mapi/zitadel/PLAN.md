# Engineering plan

## Request and authority flow

1. Serve the pinned login and Console assets through Workers Static Assets. The frontend Worker selects a canonical registered origin and the versioned runtime document. Hashed assets can be immutable. HTML, runtime and session responses are no-store. Restrict SPA fallback to Console document paths.
2. The official component calls a same-origin adapter. Bind trusted origin, project, browser flow identity and authority generation before dispatch. Preserve the approved shape of ZITADEL step, challenge error and handoff responses. Workers service bindings and existing project routing keep Ory service credentials within trusted ingress.
3. Kratos owns identity, factors and the selected browser session. Hydra owns OAuth/OIDC challenge resolution and grants. MaPi handles their server-side orchestration. The UI displays an error, a continuation or confirmed completion based on the authority response and does not infer grant state from page navigation.
4. Console signs in against the runtime's login project. Its selected management project travels as a separately authorized scope for each operation. Validate permission through the existing admin adapter and Keto decision boundary at the operation owner. Talos authority owns all machine keys even if an optional UI is selected.
5. Read back any ambiguous mutation through a still-authorized scope using the original correlation or receipt. On timeout, logout, authority denial or recovery fence, discard protected pending renders that belong to the stale context and offer a safe restart.

[Source specification](docs/source-spec.md) · [Authority map](docs/conversion-map.md) · [Recovery and rollback](docs/recovery.md)

## Candidate progression

Start from the pinned official component, local Console and migration evidence. Run browser fixtures first with deterministic authority responses, then reuse the separate Hydra/Kratos integration and Keto Admin slice. Record component, adapter and dependency digests and source type at every stage. Exposure of a first-party browser journey needs composed hosted evidence from an isolated synthetic environment. An earlier Nextgen-only runtime measured under a different artifact cannot satisfy this gate.

Measure login from user submit to browser-ready, Console startup, API/error counts, client retry, and server latency in separately attributable stages. Use two distinct registered HTTPS projects, real browsers, 20 warm journeys per project and a cold run. Compare candidate p95 frontend-only overhead against the accepted baseline with authority timing recorded, with a proposed 15% regression limit pending baseline approval. Use current application budgets for end-to-end and Worker resource gates where applicable. The historic 3.5-second sign-in target and exception apply as documented to their own tracked work. Preserve the existing issue's ownership.

Run the selected login, Console, API-client, accessibility and failure cases on one build. An advertised feature needs a normal entry point, distinct negative cases including crossed tenant, and authoritative readback. Publish a list of disabled routes and major unsupported source features. Produce a frontend release packet for the application workstream, with the exact rollback artifact, eligibility evidence, open Ory gates and owners.

[Telemetry](docs/telemetry.md) · [External dependencies and disposition](docs/existing-work.md) · [Frontend release milestone](milestone/03-release.md)
