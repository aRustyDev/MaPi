# ZITADEL frontend baseline dossier

This dossier records the frontend subset for [#215](https://github.com/aRustyDev/MaPi/issues/215), based on repository revision `f3f1287e56b4d34a8a0e833c8ec42134a2ee4fd8` and the [approved journey matrix in #147](https://github.com/aRustyDev/MaPi/issues/147). The findings come from source inspection and published test evidence. The [assessment](https://github.com/aRustyDev/MaPi/blob/f3f1287e56b4d34a8a0e833c8ec42134a2ee4fd8/.agents/plans/mapi/zitadel/docs/assessment.md) and [source specification](https://github.com/aRustyDev/MaPi/blob/f3f1287e56b4d34a8a0e833c8ec42134a2ee4fd8/.agents/plans/mapi/zitadel/docs/source-spec.md) contain the detailed contracts and planned differential cases.

## Source and artifact identity

| Input | Identity and boundary |
| --- | --- |
| Nextgen source | v0.7.0, commit `b0b74cd4a198428ea9b82910c217259ffc62b65c`; historic MaPi comparison revision `a02dceee98eae1d1d5a1036d2885776f91423f03`. |
| npm package lock | `package-lock.json` SHA-256 `6cd7084494f28eb05321fdc498787da3b56bcbb0391fbe3523c390bb23995652`. The three v0.7.0 tarball integrity values below identify the package downloads. |
| `@zitadel/components` | `sha512-A0Wit1Sbpx0VrX+vU8rbw0N4/LHyrzW4lwkpf/Icqvy7JWykYpGBCbzXpSJfmWv4sm7W0FgJ52Qn0ONzcvzVjw==` |
| `@zitadel/api` | `sha512-8C0UmvDihf8fUcCrmuh7039pK3Uku/x138P7mUXnxzdQs1hs8IKkTIax8poWk68vQUFB0kdCT0yrDH2lJFo3tQ==` |
| `@zitadel/cli` | `sha512-1lyQqD3nJuOrddYG6G39Te7SWnRN1qHF9A63Qig/PLv+E63TXl3BOUib20A97z9ndZ/2WQZwvhsYNYOqryB2Kw==` |
| Login asset recipe | `scripts/build-login-assets.mjs` SHA-256 `06964cdecbd0f59d6f721862678dca2d1249b10285628c75ae0ed4cc915332be`. The script can copy or minify the standalone component module. The output digest depends on the selected mode and dependencies. |
| Console build | [Local source build](https://github.com/aRustyDev/MaPi/blob/f3f1287e56b4d34a8a0e833c8ec42134a2ee4fd8/docs/console-static-investigation.md) used pinned source and frozen upstream lockfile, Node 24.22.3 and pnpm 12.14.0. No exact Console bundle digest is recorded there. |

Record the assembled Ory-backed frontend release ID, dependency digests, and matching Login and Console bundle digests when qualifying the release. [Release matrix #185](https://github.com/aRustyDev/MaPi/issues/185)

## Selected journeys and route contract

| Journey | Launch selection and boundary |
| --- | --- |
| Provisioning and activation | Authorized administrators provision accounts within their scope. A single-use Kratos email invitation activates the account they provisioned. |
| Password and sessions | Password sign-in, sign-out, expiry, live validation, scoped session listing and revocation are selected. Step-up and the legacy session-upgrade API are deferred. |
| Recovery | Projects with qualified recovery may offer a one-time emailed password-reset code. A successful reset revokes prior sessions and requires fresh sign-in. Admin-set passwords, history APIs and reuse guarantees are deferred. |
| Passkeys | Deferred, including enrollment, use and removal. |

The frontend advertises a journey only when enabled and verified for that project's Kratos backend. Disabled journeys are unavailable by direct link. The first Hydra-only pilot uses Nextgen session authority. Kratos adoption awaits the decision in #147. For the target composition Kratos owns identities, credentials, flows and sessions, Hydra owns OAuth/OIDC grants, Keto owns permission decisions and Talos owns machine keys. The frontend supplies presentation and adapters to those authorities.

The historic component uses create, read, submit and exchange calls. The existing [flow proxy](https://github.com/aRustyDev/MaPi/blob/f3f1287e56b4d34a8a0e833c8ec42134a2ee4fd8/worker/flow-proxy.js) admits `POST /api/v1/flows`, `GET /api/v1/flows/flow_<id>`, `POST /api/v1/flows/flow_<id>/submit` and `POST /api/v1/sessions/exchange` under `/__nextgen`, including shortened proxy forms. It checks origin and project selection and bounds request bodies. These routes describe the existing Nextgen-backed contract. Console's `/ui/console/` shell, runtime, session and selected user/admin operations have their own qualification requirements.

## Evidence and gap register

| Prior work | Reuse and remaining boundary |
| --- | --- |
| [#30](https://github.com/aRustyDev/MaPi/issues/30), [#35](https://github.com/aRustyDev/MaPi/issues/35), [#36](https://github.com/aRustyDev/MaPi/issues/36) | Historical isolated Nextgen hosted component and session evidence. The [staging report](https://github.com/aRustyDev/MaPi/blob/f3f1287e56b4d34a8a0e833c8ec42134a2ee4fd8/docs/hosted-staging.md) records the tested Nextgen version and scope. |
| [#51](https://github.com/aRustyDev/MaPi/issues/51), [#52](https://github.com/aRustyDev/MaPi/issues/52), [#88](https://github.com/aRustyDev/MaPi/issues/88) | Local account, session and lifecycle comparisons document the historical contracts. The [account proof](https://github.com/aRustyDev/MaPi/blob/f3f1287e56b4d34a8a0e833c8ec42134a2ee4fd8/docs/account-adapter-proof.md) documents its test-only adapter and gaps. |
| [#53](https://github.com/aRustyDev/MaPi/issues/53), [#54](https://github.com/aRustyDev/MaPi/issues/54) | Local real-component and SDK references support differential tests. The [Console flow](https://github.com/aRustyDev/MaPi/blob/f3f1287e56b4d34a8a0e833c8ec42134a2ee4fd8/docs/console-flow-proof.md) records known and unknown identifier differences and covers the logout API. The [management proof](https://github.com/aRustyDev/MaPi/blob/f3f1287e56b4d34a8a0e833c8ec42134a2ee4fd8/docs/console-management-proof.md) exercises browser fetch with synthetic grants. |
| [#111](https://github.com/aRustyDev/MaPi/issues/111) | Track full Nextgen surface parity through this separate sign-off. |
| [#217](https://github.com/aRustyDev/MaPi/issues/217), [#143](https://github.com/aRustyDev/MaPi/issues/143), [#216](https://github.com/aRustyDev/MaPi/issues/216) | Differential route/error tests and the Kratos browser adapter and authority contract remain to be qualified. Target identifier-disclosure policy and actual Console sign-out need explicit acceptance. |
| [#142](https://github.com/aRustyDev/MaPi/issues/142), [#225](https://github.com/aRustyDev/MaPi/issues/225), [#146](https://github.com/aRustyDev/MaPi/issues/146), [#148](https://github.com/aRustyDev/MaPi/issues/148) | The composed release requires authority evidence for session and grant revocation, recovery, and scoped authorization. |
| [#185](https://github.com/aRustyDev/MaPi/issues/185) | Application release selection must associate one frontend artifact and its qualified authorities with the release matrix. Hosted two-origin, failure, recovery and rollback evidence must use that same candidate. |

The [existing-work register](https://github.com/aRustyDev/MaPi/blob/f3f1287e56b4d34a8a0e833c8ec42134a2ee4fd8/.agents/plans/mapi/zitadel/docs/existing-work.md) preserves issue ownership and its dated status snapshot.
