# 0007.02 · Implement or verify the stage

[Stage plan](../PLAN.md) · [Stage prompt](../PROMPT.md) · [Stage memory](../MEMORY.md)

```text
/goal Kratos 0007 · Implement or verify the stage.
Use .agents/plans/kratos/phase/0007-hosted-browser/PLAN.md and the current authoritative evidence.

Scope
Official ZITADEL standalone password UI, secure project flow routing, login, invalid credentials, scoped listing, logout, expiry, direct revoke, unavailable authority and denied routes.
Current run boundary · Ready to prepare · Prepare missing browser cases in an isolated browser fixture alongside 0009 and 0010. Hosted evidence needs one reserved two-origin window on the selected build.
Limit execution to the eligible slice. If a prerequisite is missing, stop there and return its owner and required evidence.

Prerequisites
Stage inputs · 0004,0005,0006. 0004/0005 contracts, 0006 pins, #147 project-specific matrix and a measured asset hash. Record whether 0009 and 0014 evidence applies to final #143 closure. Use the hosted journey table as the checklist. Pin both origins, component bytes, browser/scope/ingress and engine versions, and independent session readback. Identify how the unavailable check is isolated from healthy staging.

Tasks
- Mark each journey supported, retained or deferred using the approved matrix. Pin the official asset and both private service-binding paths.
- Replay sign-in, fresh session, expiry, revoke, same-origin sign-out and wrong-Origin denial. Add invalid password, unavailable read, empty and foreign listing, and disabled-route cases.
- Publish an outcome-by-journey ledger with candidate versions, schema, remaining composed tests and physical cleanup.

Acceptance criteria
- The exact UI pin reaches the valid scoped application and applies the expected typed denial or outcome for each adopted browser row. Unrelated sessions survive.
- Expired/revoked handles receive immediate denial. Foreign scopes and deferred routes issue no new session. The report identifies the same-build Hydra and mail evidence still required for umbrella closure.
- Give invalid password, foreign scope, missing/expired session, available-empty list, unavailable read/list, and disabled direct links their own expected outcome and observation. Verify absence of unauthorized sessions or account creation. Preserve positive login, first-read 401 and neighbor 200 on the selected build.

Stop point
Hand off the browser-only rows. Missing route implementation or a missing hosted case stays open. Final #143 needs MaPi-owned Hydra login/consent and the applicable activation/reset rows.
```
