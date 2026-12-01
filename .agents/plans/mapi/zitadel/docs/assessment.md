# ZITADEL frontend assessment

## Target baseline

The official login component and Console are pinned to **ZITADEL Nextgen v0.7.0**. MaPi's published implementation baseline is **a02dceee98eae1d1d5a1036d2885776f91423f03**. The local checkout was behind that revision and contained ongoing edits. The plan uses the published Git object and preserves local implementation work. The workstream treats the adopted MaPi architecture supplied by the user as the target, while individual Ory deployment and qualification gates still need evidence.

- **Nextgen implementation.** The web component uses a generated TypeScript API for create/step/submit/exchange and session reads. It unwraps a structured 400 step error for rendering. The React Console loads same-origin runtime metadata before sign-in, uses session and CSRF handling, then reads or mutates the selected management project through separate API calls. The Go source provides registered routing, handlers, generated OpenAPI and the SQLite read/write baseline. [Component](#e-01) · [Server and wire](#e-02) · [Console session](#e-04)
- **Observed Worker path.** The pinned login build already stages the component for Workers Static Assets. The frontend proxy admits a narrow flow route set, checks canonical origin/project selectors, bounds the request and sends it to the project object. Historic Nextgen Go/Wasm owns session and mutation state in SQLite-backed project Durable Objects. Use these artifacts as a comparison and transition lane for the browser contract. [MaPi ingress](#e-08)
- **Existing evidence.** Closed work covers an isolated hosted password flow and session behavior. Separate local proofs exercise Console static routes, runtime, real component sign-in and a management read using a seeded authorization grant. They precede the Ory-backed Console and use deliberately narrow adapters. The known-versus-unknown identifier UI divergence in the Console proof needs an explicit target policy. The proof's logout is an API call, so the actual Console sign-out control needs its own candidate run. [Proofs and limits](#e-09)
- **Feasibility.** Reusing static browser assets and a bounded adapter is feasible from the existing Worker proofs. Hosted capability, freshness and compatibility depend on the composed Ory authorities and route generation. Focus verification on the exact browser client's behavior under lost replies, disabled features, and a grant or session revoked while a protected view is in flight. A frontend with separate assets and no issuer Wasm is the target, subject to the exact composed build and authority gates.

The browser layer owns no new identity datastore, issuer keys or credential store. It may cache public immutable assets and keep presentation state scoped to a trusted route and browser session generation. Existing registry and owner coordination remain authoritative. Durable work, batch reconciliation and webhooks are backend interfaces or application dependencies. [Conversion map](conversion-map.md) · [Workers Static Assets](https://developers.cloudflare.com/workers/static-assets/) · [Worker-first routes](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/)

## Verified evidence

- [ZITADEL Nextgen v0.7.0](https://github.com/zitadel/nextgen/releases/tag/v0.7.0) peels to `b0b74cd4a198428ea9b82910c217259ffc62b65c`.
- [MaPi implementation](https://github.com/aRustyDev/MaPi/tree/a02dceee98eae1d1d5a1036d2885776f91423f03) at `a02dceee98eae1d1d5a1036d2885776f91423f03`.

<a id="e-01"></a>

### E-01 Actual component and SDK calls

- [packages/components/src/orchestrator/api-client.ts lines 36–106](https://github.com/zitadel/nextgen/blob/b0b74cd4a198428ea9b82910c217259ffc62b65c/packages/components/src/orchestrator/api-client.ts#L36-L106)
- [packages/components/src/orchestrator/zitadel-login.ts lines 1170–1192](https://github.com/zitadel/nextgen/blob/b0b74cd4a198428ea9b82910c217259ffc62b65c/packages/components/src/orchestrator/zitadel-login.ts#L1170-L1192)

<a id="e-02"></a>

### E-02 Native routes, handlers and schema

- [apps/api/internal/api/mount.go lines 53–92](https://github.com/zitadel/nextgen/blob/b0b74cd4a198428ea9b82910c217259ffc62b65c/apps/api/internal/api/mount.go#L53-L92)
- [apps/api/internal/api/flow.go lines 29–65](https://github.com/zitadel/nextgen/blob/b0b74cd4a198428ea9b82910c217259ffc62b65c/apps/api/internal/api/flow.go#L29-L65)
- [apps/api/internal/api/flow.go lines 110–146](https://github.com/zitadel/nextgen/blob/b0b74cd4a198428ea9b82910c217259ffc62b65c/apps/api/internal/api/flow.go#L110-L146)
- [apps/api/internal/api/flow.go lines 269–300](https://github.com/zitadel/nextgen/blob/b0b74cd4a198428ea9b82910c217259ffc62b65c/apps/api/internal/api/flow.go#L269-L300)
- [apps/api/internal/api/session.go lines 73–125](https://github.com/zitadel/nextgen/blob/b0b74cd4a198428ea9b82910c217259ffc62b65c/apps/api/internal/api/session.go#L73-L125)
- [apps/api/api/openapi/endpoints/flows/submit/methods.yaml lines 1–15](https://github.com/zitadel/nextgen/blob/b0b74cd4a198428ea9b82910c217259ffc62b65c/apps/api/api/openapi/endpoints/flows/submit/methods.yaml#L1-L15)
- [apps/api/api/openapi/endpoints/sessions/exchange/methods.yaml lines 1–15](https://github.com/zitadel/nextgen/blob/b0b74cd4a198428ea9b82910c217259ffc62b65c/apps/api/api/openapi/endpoints/sessions/exchange/methods.yaml#L1-L15)

<a id="e-03"></a>

### E-03 Console shell, runtime and assets

- [apps/console/src/runtime/runtime.ts lines 157–192](https://github.com/zitadel/nextgen/blob/b0b74cd4a198428ea9b82910c217259ffc62b65c/apps/console/src/runtime/runtime.ts#L157-L192)
- [apps/api/cmd/server/console_runtime.go lines 115–147](https://github.com/zitadel/nextgen/blob/b0b74cd4a198428ea9b82910c217259ffc62b65c/apps/api/cmd/server/console_runtime.go#L115-L147)
- [apps/api/internal/staticui/handler.go lines 15–82](https://github.com/zitadel/nextgen/blob/b0b74cd4a198428ea9b82910c217259ffc62b65c/apps/api/internal/staticui/handler.go#L15-L82)

<a id="e-04"></a>

### E-04 Browser and native session behavior

- [apps/console/src/auth/session.ts lines 109–166](https://github.com/zitadel/nextgen/blob/b0b74cd4a198428ea9b82910c217259ffc62b65c/apps/console/src/auth/session.ts#L109-L166)
- [apps/console/src/auth/session.ts lines 187–244](https://github.com/zitadel/nextgen/blob/b0b74cd4a198428ea9b82910c217259ffc62b65c/apps/console/src/auth/session.ts#L187-L244)
- [apps/console/src/auth/session.ts lines 251–273](https://github.com/zitadel/nextgen/blob/b0b74cd4a198428ea9b82910c217259ffc62b65c/apps/console/src/auth/session.ts#L251-L273)
- [apps/api/internal/api/session.go lines 202–242](https://github.com/zitadel/nextgen/blob/b0b74cd4a198428ea9b82910c217259ffc62b65c/apps/api/internal/api/session.go#L202-L242)
- [apps/api/internal/api/session.go lines 292–324](https://github.com/zitadel/nextgen/blob/b0b74cd4a198428ea9b82910c217259ffc62b65c/apps/api/internal/api/session.go#L292-L324)

<a id="e-05"></a>

### E-05 Users list, cursor and detail

- [apps/console/src/features/users/api.ts lines 32–55](https://github.com/zitadel/nextgen/blob/b0b74cd4a198428ea9b82910c217259ffc62b65c/apps/console/src/features/users/api.ts#L32-L55)
- [apps/console/src/features/users/api.ts lines 122–155](https://github.com/zitadel/nextgen/blob/b0b74cd4a198428ea9b82910c217259ffc62b65c/apps/console/src/features/users/api.ts#L122-L155)
- [apps/api/internal/api/user.go lines 66–111](https://github.com/zitadel/nextgen/blob/b0b74cd4a198428ea9b82910c217259ffc62b65c/apps/api/internal/api/user.go#L66-L111)
- [apps/api/internal/api/user.go lines 333–368](https://github.com/zitadel/nextgen/blob/b0b74cd4a198428ea9b82910c217259ffc62b65c/apps/api/internal/api/user.go#L333-L368)
- [apps/api/api/openapi/endpoints/users/query/methods.yaml lines 1–15](https://github.com/zitadel/nextgen/blob/b0b74cd4a198428ea9b82910c217259ffc62b65c/apps/api/api/openapi/endpoints/users/query/methods.yaml#L1-L15)

<a id="e-06"></a>

### E-06 Administrator list and mutations

- [apps/console/src/features/project-settings/components/project-admins.tsx lines 26–61](https://github.com/zitadel/nextgen/blob/b0b74cd4a198428ea9b82910c217259ffc62b65c/apps/console/src/features/project-settings/components/project-admins.tsx#L26-L61)
- [apps/console/src/features/project-settings/components/add-admin-dialog.tsx lines 86–128](https://github.com/zitadel/nextgen/blob/b0b74cd4a198428ea9b82910c217259ffc62b65c/apps/console/src/features/project-settings/components/add-admin-dialog.tsx#L86-L128)
- [apps/console/src/features/project-settings/components/remove-admin-dialog.tsx lines 41–67](https://github.com/zitadel/nextgen/blob/b0b74cd4a198428ea9b82910c217259ffc62b65c/apps/console/src/features/project-settings/components/remove-admin-dialog.tsx#L41-L67)
- [apps/api/internal/api/project_admin.go lines 10–45](https://github.com/zitadel/nextgen/blob/b0b74cd4a198428ea9b82910c217259ffc62b65c/apps/api/internal/api/project_admin.go#L10-L45)
- [apps/api/internal/api/grant.go lines 121–153](https://github.com/zitadel/nextgen/blob/b0b74cd4a198428ea9b82910c217259ffc62b65c/apps/api/internal/api/grant.go#L121-L153)

<a id="e-08"></a>

### E-08 Current MaPi Worker code and Ory handoff

- [scripts/build-login-assets.mjs lines 5–23](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/scripts/build-login-assets.mjs#L5-L23)
- [worker/login-ui.js lines 3–25](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/worker/login-ui.js#L3-L25)
- [worker/flow-proxy.js lines 8–46](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/worker/flow-proxy.js#L8-L46)
- [worker/management-ingress.js lines 5–27](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/worker/management-ingress.js#L5-L27)
- [docs/plans/2026-11-25-gitnexus-plan-hydra-workers-wasm-rollout.md lines 67–83](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/docs/plans/2026-11-25-gitnexus-plan-hydra-workers-wasm-rollout.md#L67-L83)

<a id="e-09"></a>

### E-09 Existing test observations and their boundaries

- [docs/hosted-staging.md lines 42–80](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/docs/hosted-staging.md#L42-L80)
- [docs/console-flow-proof.md lines 11–17](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/docs/console-flow-proof.md#L11-L17)
- [docs/console-management-proof.md lines 14–20](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/docs/console-management-proof.md#L14-L20)
- [docs/console-static-investigation.md lines 3–15](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/docs/console-static-investigation.md#L3-L15)
- [docs/account-adapter-proof.md lines 1–16](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/docs/account-adapter-proof.md#L1-L16)
- [LICENSE lines 1–10](https://github.com/zitadel/nextgen/blob/b0b74cd4a198428ea9b82910c217259ffc62b65c/LICENSE#L1-L10)
