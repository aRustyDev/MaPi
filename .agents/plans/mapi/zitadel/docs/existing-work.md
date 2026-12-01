# Existing MaPi work

Implementers use the current implementation and read-only historical evidence. The original Nextgen-only plans are superseded for this frontend workstream. Closed proofs retain their original status and scope. Active integration and product issues remain with their existing owners. This book assigns new work only to the scoped frontend contract and composed acceptance.

## Disposition of prior plans

| Earlier plan | Disposition for this workstream |
| --- | --- |
| [Phase 0 baseline](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/.agents/plans/00-poc/roadmap.md) | Closed native, workerd and isolated hosted comparison evidence. Use the original pin and test scope. |
| [Phase 1 runtime/storage](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/.agents/plans/01-prototype/roadmap.md) | Use static asset, origin and SQLite-owner evidence. Ongoing storage, relocation and independent archive work remains with its existing owners. |
| [Phase 2 MVP](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/.agents/plans/02-mvp/roadmap.md) | Reuse isolated browser and RP evidence and the active acceptance work. Its standalone issuer delivery belongs to the historical transition path for this frontend. |
| [Phase 3 full Nextgen parity](https://github.com/aRustyDev/MaPi/blob/a02dceee98eae1d1d5a1036d2885776f91423f03/.agents/plans/03-parity/roadmap.md) | Reuse selected Console, API and account fixtures. Full standalone feature parity is a different scope. |
| Combined MaPi roadmap | Receives the frontend contract and exact release evidence. Backend adoption, coordinated recovery and application release remain separately tracked. |

## External ownership

| Work | Existing dependency or consumer | Handoff condition |
| --- | --- | --- |
| [W-004](github-issues.md#w-004) | [#128](https://github.com/aRustyDev/MaPi/issues/128) · [#129](https://github.com/aRustyDev/MaPi/issues/129) · [#142](https://github.com/aRustyDev/MaPi/issues/142) · [#143](https://github.com/aRustyDev/MaPi/issues/143) | For hosted acceptance, the exact Hydra/Kratos composition and client adapter must be ready. Contract fixtures can run against isolated substitutes. |
| [W-005](github-issues.md#w-005) | [#133](https://github.com/aRustyDev/MaPi/issues/133) · [#142](https://github.com/aRustyDev/MaPi/issues/142) · [#143](https://github.com/aRustyDev/MaPi/issues/143) | Verify authority-side revoke/grant behavior through the existing integration, then qualify browser effects here. |
| [W-006](github-issues.md#w-006) | [#129](https://github.com/aRustyDev/MaPi/issues/129) · [#143](https://github.com/aRustyDev/MaPi/issues/143) | Limit hosted assertions to capabilities approved for the same Kratos-backed candidate. |
| [W-007](github-issues.md#w-007) | [#143](https://github.com/aRustyDev/MaPi/issues/143) · [#146](https://github.com/aRustyDev/MaPi/issues/146) | Use the accepted session adapter and permission contract. Confirm origin and route ownership on the candidate. |
| [W-008](github-issues.md#w-008) | [#146](https://github.com/aRustyDev/MaPi/issues/146) · [#150](https://github.com/aRustyDev/MaPi/issues/150) | Use selected scoped user read endpoints and approved Keto decisions. Existing Nextgen read mocks alone cannot satisfy this gate. |
| [W-009](github-issues.md#w-009) | [#146](https://github.com/aRustyDev/MaPi/issues/146) · [#148](https://github.com/aRustyDev/MaPi/issues/148) · [#150](https://github.com/aRustyDev/MaPi/issues/150) | Wait for the first scoped Keto Admin operations and its authorization gate. |
| [W-010](github-issues.md#w-010) | [#139](https://github.com/aRustyDev/MaPi/issues/139) · [#141](https://github.com/aRustyDev/MaPi/issues/141) · [#145](https://github.com/aRustyDev/MaPi/issues/145) · [#152](https://github.com/aRustyDev/MaPi/issues/152) | Use current Talos decisions to bound the UI study. The study is independent of frontend release acceptance. |
| [W-011](github-issues.md#w-011) | [#143](https://github.com/aRustyDev/MaPi/issues/143) · [#148](https://github.com/aRustyDev/MaPi/issues/148) | Collect composed acceptance on the selected deployed dependency builds. Reuse existing suites where their artifact and observations match. |
| [W-012](github-issues.md#w-012) | [#185](https://github.com/aRustyDev/MaPi/issues/185) · [#188](https://github.com/aRustyDev/MaPi/issues/188) · [#189](https://github.com/aRustyDev/MaPi/issues/189) | These application issues consume frontend evidence. They own cross-store recovery and release coordination. They are not prerequisites to running this isolated frontend drill. |

## Verified references

Issue and state snapshot captured on 2026-12-01. Keep repository references live when planning implementation.

| GitHub issue | Observed state | Title |
| --- | --- | --- |
| [#7](https://github.com/aRustyDev/MaPi/issues/7) | open | Enforce authentication expiry at the authoritative commit boundary |
| [#30](https://github.com/aRustyDev/MaPi/issues/30) | closed | Serve official login assets outside the project object queue |
| [#35](https://github.com/aRustyDev/MaPi/issues/35) | closed | Mount the MVP password flow and exercise the official login component |
| [#36](https://github.com/aRustyDev/MaPi/issues/36) | closed | Prove MVP session exchange, probe, CSRF, logout, and lifetime in isolation |
| [#44](https://github.com/aRustyDev/MaPi/issues/44) | open | Validate two hosted independent RP journeys and immediate session revocation |
| [#46](https://github.com/aRustyDev/MaPi/issues/46) | open | Qualify MVP readiness, abuse controls and redacted traces |
| [#47](https://github.com/aRustyDev/MaPi/issues/47) | open | Verify keyboard and mobile usability on the hosted official login journey |
| [#48](https://github.com/aRustyDev/MaPi/issues/48) | open | Publish and rehearse the MVP operator recovery runbook |
| [#51](https://github.com/aRustyDev/MaPi/issues/51) | closed | Record the isolated account, user mutation, and self-service comparisons |
| [#52](https://github.com/aRustyDev/MaPi/issues/52) | closed | Record the isolated passkey and full-session adapter comparisons |
| [#53](https://github.com/aRustyDev/MaPi/issues/53) | closed | Prove pinned Console assets, runtime, password flow, and management reads locally |
| [#54](https://github.com/aRustyDev/MaPi/issues/54) | closed | Record the pinned TypeScript API and session SDK slices |
| [#60](https://github.com/aRustyDev/MaPi/issues/60) | open | Build the shared native-versus-Worker comparison harness |
| [#61](https://github.com/aRustyDev/MaPi/issues/61) | open | Compose pinned public API ingress with real owner routing and route aliases |
| [#67](https://github.com/aRustyDev/MaPi/issues/67) | open | Enforce authoritative cross-owner authorization at commit |
| [#72](https://github.com/aRustyDev/MaPi/issues/72) | open | Ship delegated grants, administrator lists, and revocation |
| [#73](https://github.com/aRustyDev/MaPi/issues/73) | open | Implement cross-project discovery, team lists, and search visibility |
| [#88](https://github.com/aRustyDev/MaPi/issues/88) | closed | Classify native account lifecycle behavior and draft extensions |
| [#89](https://github.com/aRustyDev/MaPi/issues/89) | open | Ship configured registration and full flow and authentication-attempt parity |
| [#90](https://github.com/aRustyDev/MaPi/issues/90) | open | Ship self-service accounts and administrative user lifecycle |
| [#92](https://github.com/aRustyDev/MaPi/issues/92) | open | Ship full session API parity and proof-bound session upgrade |
| [#93](https://github.com/aRustyDev/MaPi/issues/93) | open | Ship passkey administration, enrollment and sign-in parity |
| [#104](https://github.com/aRustyDev/MaPi/issues/104) | open | Serve the pinned Console SPA and CSP through hosted Static Assets |
| [#105](https://github.com/aRustyDev/MaPi/issues/105) | open | Implement native Console runtime bootstrap and real sign-in |
| [#106](https://github.com/aRustyDev/MaPi/issues/106) | open | Exercise real signed-in Console management screens and mutations |
| [#108](https://github.com/aRustyDev/MaPi/issues/108) | open | Run pinned browser journey and Console suites on one hosted candidate |
| [#109](https://github.com/aRustyDev/MaPi/issues/109) | open | Run pinned SDK and framework conformance on the same hosted candidate |
| [#110](https://github.com/aRustyDev/MaPi/issues/110) | open | Qualify the complete Phase 3 owner and auxiliary Worker composition |
| [#111](https://github.com/aRustyDev/MaPi/issues/111) | open | Sign off implementation of the shipped Nextgen v0.7.0 surface |
| [#128](https://github.com/aRustyDev/MaPi/issues/128) | open | Port Hydra to Cloudflare Workers and Wasm for the bearer issuer |
| [#129](https://github.com/aRustyDev/MaPi/issues/129) | open | Port Kratos to Cloudflare Workers and Wasm with Zitadel login |
| [#131](https://github.com/aRustyDev/MaPi/issues/131) | open | Port Talos API-key management to Cloudflare Workers and Wasm |
| [#133](https://github.com/aRustyDev/MaPi/issues/133) | open | Qualify Hydra refresh rotation and session revocation |
| [#139](https://github.com/aRustyDev/MaPi/issues/139) | open | Qualify the Talos edition and storage on Workers |
| [#141](https://github.com/aRustyDev/MaPi/issues/141) | open | Decide whether to adopt Talos on Workers |
| [#142](https://github.com/aRustyDev/MaPi/issues/142) | open | Integrate Kratos session authority and grant revocation |
| [#143](https://github.com/aRustyDev/MaPi/issues/143) | open | Connect the official Zitadel login component to Kratos |
| [#145](https://github.com/aRustyDev/MaPi/issues/145) | open | Port Talos to Workers and implement the API-key lifecycle |
| [#146](https://github.com/aRustyDev/MaPi/issues/146) | open | Define and test the MaPi permission adapter and Keto authorization model |
| [#148](https://github.com/aRustyDev/MaPi/issues/148) | open | Integrate Keto with scoped MaPi Admin operations |
| [#150](https://github.com/aRustyDev/MaPi/issues/150) | open | Decide whether to adopt Keto for MaPi authorization |
| [#152](https://github.com/aRustyDev/MaPi/issues/152) | open | Integrate Talos with MaPi ingress and delegated authorization |
| [#154](https://github.com/aRustyDev/MaPi/issues/154) | open | Qualify shared staging deployment boundary and legacy-writer drain |
| [#185](https://github.com/aRustyDev/MaPi/issues/185) | open | Freeze the Ory-backed MaPi release matrix and ZITADEL compatibility contract |
| [#186](https://github.com/aRustyDev/MaPi/issues/186) | open | Review distribution and upstream maintenance for the MaPi release |
| [#187](https://github.com/aRustyDev/MaPi/issues/187) | open | Qualify sustained multi-project operations for the assembled MaPi release |
| [#188](https://github.com/aRustyDev/MaPi/issues/188) | open | Rehearse cross-store rollback and recovery for the assembled MaPi release |
| [#189](https://github.com/aRustyDev/MaPi/issues/189) | open | Gate the staged rollout and operator handoff for the Ory-backed MaPi release |

## Component roadmap handoff links

These companion roadmap issues were visible at publication. They refine the implementation handoffs in the existing dependency register. Their own milestone gates determine when evidence can be adopted.

| Interface | Companion roadmap issues | ZITADEL evidence consumer |
| --- | --- | --- |
| Issuer wire compatibility and release identity | [#190](https://github.com/aRustyDev/MaPi/issues/190) · [#191](https://github.com/aRustyDev/MaPi/issues/191) | Browser-to-RP and release packet |
| Kratos browser contract, fresh sessions and selected account capabilities | [#216](https://github.com/aRustyDev/MaPi/issues/216) · [#219](https://github.com/aRustyDev/MaPi/issues/219) · [#225](https://github.com/aRustyDev/MaPi/issues/225) | Official component, stale session cases and account eligibility |
| Identity list and detail authority | [#223](https://github.com/aRustyDev/MaPi/issues/223) | Scoped Console user screens |
| Keto list semantics and ambiguous grant receipts | [#206](https://github.com/aRustyDev/MaPi/issues/206) · [#207](https://github.com/aRustyDev/MaPi/issues/207) | Delegated admin and scoped readback |
| Talos list, detail and machine/admin split | [#196](https://github.com/aRustyDev/MaPi/issues/196) · [#198](https://github.com/aRustyDev/MaPi/issues/198) | Optional Console UI study |
