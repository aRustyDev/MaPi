# Source and current MaPi evidence

MaPi has active Kratos delivery issues and a pinned deployment design. The checked-in evidence records a local stock Kratos v1.3.1 identity/session in the Hydra Phase 0 race. The test driver explicitly closed the MaPi fence. It demonstrates a stock session can participate in the test. Deployed Kratos-originated revocation remains the evidence gate in #142. The inspected MaPi tree and open pull requests supplied no Kratos Worker deployment receipt. Record any in-progress candidate artifact against its actual commit before changing that status. [Existing issue index](existing-work.md) · [Stock fixture evidence](#e-01)

Use **Kratos OSS v26.2.0** as the proposed source comparison pin and **v1.3.1** to reproduce the prior stock experiment. The existing adoption issue approves the actual production source and strategy profile. MaPi’s pinned Nextgen v0.7.0 is a legacy behavior and frontend comparison baseline. Capture the final official frontend identity with #143. [Pins and source excerpts](#pinned-evidence) · [Existing MaPi evidence](#e-09)

| Source boundary | Observed implementation and port implication |
| --- | --- |
| Go runtime, daemon and registry | Public and admin HTTP are registered separately. The daemon runs them and a courier watcher. Mount only selected handlers in the private Worker. Keep CLI schema migration and cleanup distinct from requests. |
| Schemas and credentials | Versioned JSON identity schemas validate traits. Enabled strategies select login/settings logic and supported credential shapes. The password strategy compares and can migrate hashes. Preserve Argon2 parameters and measure concurrency. |
| Browser flows | Registered init, flow retrieval and submission paths use appropriate browser context, CSRF fields and response/redirect semantics. Native init is a separate upstream route. Preserve supported UI behavior through MaPi/ZITADEL. |
| Persistent state | SQL stores identity, credentials, sessions, flow rows, verification/recovery addresses and codes, and courier state. The persister supports a network-scoped connection context and migration commands. PostgreSQL provides the selected transaction model. |
| Session flow | Fetch presented session from request, resolve authoritative session and associated identity, check expiry/state and assurance, strip credentials, return session projection. Config may add cache hints. MaPi uses uncached authorization. |
| Courier and GC | The source persists pending messages, selects a bounded batch transactionally, then dispatches via a channel. SQL cleanup helpers and CLI remove expired state. A Workers consumer needs safe reclaim, retention and retry behavior with persisted ownership. |
| Diagnostics | OpenTelemetry wraps public/admin HTTP and spans session/courier logic. The daemon also records logs and has analytics instrumentation. Restrict what telemetry the port enables and how it exposes it. |

[Routes and runner](#e-01) · [Client flow](#e-02) · [Credential code](#e-03) · [Identity API](#e-04) · [Session/API implementation](#e-05) · [Code persistence](#e-06) · [Courier](#e-07) · [SQL and migration](#e-08) · [Telemetry source](#e-10)

Workers + Wasm with Hyperdrive and PostgreSQL is plausible for the bounded password and session profile. The decisive unknowns are package and heap size, exact driver/transaction compatibility, real hosted revocation observation, and recovery continuity. The existing Hydra Go/Wasm and Hyperdrive spike is an adjacent feasibility reference with its own build and memory constraints. It establishes neither Kratos capacity nor Kratos database correctness. [MaPi Hyperdrive precedent](#e-08) · [Conversion map](conversion-map.md)

## Pinned evidence

- [ory/kratos v26.2.0](https://github.com/ory/kratos/tree/9d7085948039ffb8960160d4979f71527b5cf4d5) · `9d7085948039ffb8960160d4979f71527b5cf4d5`
- [ory/kratos v1.3.1](https://github.com/ory/kratos/tree/36e624c716e45ab405599c71b42c384dd45bdfbb) · `36e624c716e45ab405599c71b42c384dd45bdfbb`
- [aRustyDev/MaPi](https://github.com/aRustyDev/MaPi/tree/a02dceee98eae1d1d5a1036d2885776f91423f03) · `a02dceee98eae1d1d5a1036d2885776f91423f03`

<a id="e-01"></a>

### E-01 Entrypoints and local release lineage

- [go.mod lines 1–22](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/go.mod#L1-L22)
- [cmd/daemon/serve.go lines 320–353](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/cmd/daemon/serve.go#L320-L353)
- [driver/registry_default.go lines 171–229](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/driver/registry_default.go#L171-L229)
- [LICENSE lines 1–12](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/LICENSE#L1-L12)
- [session/handler.go lines 62–104](https://github.com/ory/kratos/blob/36e624c716e45ab405599c71b42c384dd45bdfbb/session/handler.go#L62-L104)
- [docs/hydra-phase-0-evidence.md lines 15–30](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/docs/hydra-phase-0-evidence.md#L15-L30)

<a id="e-02"></a>

### E-02 Browser and native login contract

- [selfservice/flow/login/handler.go lines 43–99](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/selfservice/flow/login/handler.go#L43-L99)
- [selfservice/flow/login/handler_test.go lines 72–112](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/selfservice/flow/login/handler_test.go#L72-L112)
- [selfservice/flow/login/handler_test.go lines 396–420](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/selfservice/flow/login/handler_test.go#L396-L420)
- [spec/swagger.json lines 1857–1905](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/spec/swagger.json#L1857-L1905)

<a id="e-03"></a>

### E-03 Password strategy and durable cookie issuance

- [selfservice/strategy/password/login.go lines 75–123](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/selfservice/strategy/password/login.go#L75-L123)
- [session/manager_http.go lines 98–110](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/session/manager_http.go#L98-L110)
- [session/manager_http.go lines 138–179](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/session/manager_http.go#L138-L179)

<a id="e-04"></a>

### E-04 Scoped identity and actual admin client

- [identity/handler.go lines 103–114](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/identity/handler.go#L103-L114)
- [identity/handler.go lines 266–307](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/identity/handler.go#L266-L307)
- [identity/handler.go lines 381–405](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/identity/handler.go#L381-L405)
- [identity/handler.go lines 670–700](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/identity/handler.go#L670-L700)
- [identity/handler_test.go lines 47–116](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/identity/handler_test.go#L47-L116)
- [identity/handler_test.go lines 140–180](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/identity/handler_test.go#L140-L180)
- [spec/swagger.json lines 170–210](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/spec/swagger.json#L170-L210)

<a id="e-05"></a>

### E-05 Session versions, views and revocation

- [session/handler.go lines 58–98](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/session/handler.go#L58-L98)
- [session/handler.go lines 211–273](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/session/handler.go#L211-L273)
- [session/handler.go lines 550–563](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/session/handler.go#L550-L563)
- [session/handler.go lines 619–647](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/session/handler.go#L619-L647)
- [session/handler.go lines 845–875](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/session/handler.go#L845-L875)
- [persistence/sql/persister_session.go lines 125–168](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/persistence/sql/persister_session.go#L125-L168)
- [session/handler_test.go lines 104–145](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/session/handler_test.go#L104-L145)
- [session/manager_http.go lines 245–273](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/session/manager_http.go#L245-L273)
- [session/session.go lines 282–285](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/session/session.go#L282-L285)
- [selfservice/flow/logout/handler.go lines 56–67](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/selfservice/flow/logout/handler.go#L56-L67)
- [selfservice/flow/logout/handler_test.go lines 77–119](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/selfservice/flow/logout/handler_test.go#L77-L119)
- [spec/swagger.json lines 3382–3431](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/spec/swagger.json#L3382-L3431)

<a id="e-06"></a>

### E-06 Recovery and verification handlers, client and code persistence

- [selfservice/flow/recovery/handler.go lines 63–83](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/selfservice/flow/recovery/handler.go#L63-L83)
- [selfservice/flow/recovery/handler_test.go lines 93–116](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/selfservice/flow/recovery/handler_test.go#L93-L116)
- [selfservice/flow/verification/handler.go lines 70–81](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/selfservice/flow/verification/handler.go#L70-L81)
- [selfservice/flow/verification/handler_test.go lines 69–97](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/selfservice/flow/verification/handler_test.go#L69-L97)
- [persistence/sql/persister_recovery_code.go lines 57–79](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/persistence/sql/persister_recovery_code.go#L57-L79)
- [selfservice/strategy/code/strategy_recovery.go lines 269–319](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/selfservice/strategy/code/strategy_recovery.go#L269-L319)
- [persistence/sql/persister_verification_code.go lines 54–72](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/persistence/sql/persister_verification_code.go#L54-L72)

<a id="e-07"></a>

### E-07 Courier queue, SQL ownership and dispatch

- [persistence/sql/persister_courier.go lines 26–34](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/persistence/sql/persister_courier.go#L26-L34)
- [persistence/sql/persister_courier.go lines 67–108](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/persistence/sql/persister_courier.go#L67-L108)
- [courier/courier_dispatcher.go lines 45–95](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/courier/courier_dispatcher.go#L45-L95)

<a id="e-08"></a>

### E-08 PostgreSQL and schema migration boundaries

- [persistence/sql/persister.go lines 113–180](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/persistence/sql/persister.go#L113-L180)
- [persistence/sql/persister_session.go lines 412–455](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/persistence/sql/persister_session.go#L412-L455)
- [cmd/migrate/sql.go lines 14–43](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/cmd/migrate/sql.go#L14-L43)
- [docs/hydra-phase-0-evidence.md lines 5–9](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/docs/hydra-phase-0-evidence.md#L5-L9)

<a id="e-09"></a>

### E-09 Existing MaPi delivery and session ownership

- [README.md lines 1–7](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/README.md#L1-L7)
- [docs/plans/2026-11-25-gitnexus-plan-hydra-workers-wasm-rollout.md lines 67–71](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/docs/plans/2026-11-25-gitnexus-plan-hydra-workers-wasm-rollout.md#L67-L71)
- [docs/src/diagrams/oidc-and-sessions/kratos-session-revocation.html lines 205–224](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/docs/src/diagrams/oidc-and-sessions/kratos-session-revocation.html#L205-L224)

<a id="e-10"></a>

### E-10 Logging, tracing and analytics in source

- [cmd/daemon/serve.go lines 94–125](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/cmd/daemon/serve.go#L94-L125)
- [cmd/daemon/serve.go lines 174–201](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/cmd/daemon/serve.go#L174-L201)
- [cmd/daemon/serve.go lines 229–257](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/cmd/daemon/serve.go#L229-L257)
- [oryx/otelx/otlp.go lines 21–49](https://github.com/ory/kratos/blob/9d7085948039ffb8960160d4979f71527b5cf4d5/oryx/otelx/otlp.go#L21-L49)
