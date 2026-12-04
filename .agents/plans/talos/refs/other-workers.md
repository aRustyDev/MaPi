# Related Workers and workstreams

| System | Authority | Talos interface |
| --- | --- | --- |
| MaPi public ingress and registry | Trusted origin-to-project route, independently resolved tenant and selected owner | Use the exact private machine route and the current narrow verification binding. |
| MaPi application owner | Current route/recovery fence, final generation check and actual handler/side-effect evidence | Verify at the final gate, then dispatch within the owner's fence. |
| Talos project authority | Current key, scope, expiry, lifecycle generation, redacted receipts and durable audit | Own one physical scoped SQLite authority per project. |
| Keto permission adapter | Resource policy from the verified project, tenant, principal, action and resource | Keep raw Talos key out of the permission path. #205 provides scoped OPL oracle evidence. |
| Admin and browser session | Existing session/operator identity and grant selection | Require a dedicated project-scoped Keto lifecycle grant. |
| OAuth/OIDC and Hydra | Issuer and OAuth credential behavior under its own workstream | Exercise the actual pinned credential lane through the integrated app. Keep grants and credentials distinct. |
| Webhook receipt owner | Signed GitHub Ping in synthetic A with one durable deduplicated receipt | Keep signature verification and deduplication out of the Talos key path. |
| Held gate, outage and control Workers | Bounded, reviewed synthetic instrumentation only | Keep private. Account for probes and their deliberate fixture state separately from business-store effects. |
| Oathkeeper | Independently tracked gateway option | The first qualified Talos route set runs with Oathkeeper off. |
| Kratos and ZITADEL UI | Browser identity or UI journeys owned by their workstreams | Respect existing browser/Admin boundaries and keep adoption decisions independent. |

[permission-adapter.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/docs/src/reference/permission-adapter.md) · [keto-machine-warm-local.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/docs/src/reports/keto-machine-warm-local.md) · [README.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/src/workers/talos-admin/README.md) · [INTEGRATED.md](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/src/workers/machine-held-app/INTEGRATED.md) · [#152](https://github.com/aRustyDev/MaPi/issues/152) · [#153](https://github.com/aRustyDev/MaPi/issues/153) · [#205](https://github.com/aRustyDev/MaPi/issues/205)

## Codex project context consulted

| Chat title | Planning input |
| --- | --- |
| Talos: Assess + PoC Proof | Lifecycle, private synthetic approvals, exact #195/#198/#199 ordering and recent capacity/evidence limitations |
| Create Keto MVP orchestration plan | Parallel evidence lanes, short PRs and separate capacity handoff |
| Review Workers and Wasm porting issues | Edition/storage selection and the case for smaller implementation stages |
| Issue Refactor (Post ORY Decision) | Talos tracker ownership and dependencies among workstreams |
| Map identity conversion progress | Milestone vocabulary and distinction between local evidence and hosted maturity |
| Map MaPi microservice seams | Credential and final-dispatch authority model |
| Assess ORY and ZITADEL architecture | Browser, issuer and Cloudflare runtime boundary |
| Oathkeeper: Assess + PoC Proof | Separate gateway proof and its limited scope |

These chats provide planning context. Exact source and executable acceptance remain linked in the stage plans. [Published Keto planning layout](https://github.com/aRustyDev/MaPi/tree/a96b87ca140c94911a764d72041d80c1b0745ff6/.agents/plans/keto)
