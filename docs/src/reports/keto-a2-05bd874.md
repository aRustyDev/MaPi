# Keto A2 · Local owner commit verification

Stage A2 records local owner authority, grant audit, session and CSRF observations for the candidate that includes the A1 map. [A1 map](keto-a1-035a710.md) · [Stage plan](https://github.com/aRustyDev/MaPi/blob/e4661b7604a277b8fbdf302f48493eba7a6edf1a/.agents/plans/keto/stages/a2-verify-local-commit-behavior.md) · [Admin acceptance #148](https://github.com/aRustyDev/MaPi/issues/148) · [Owner gate #67](https://github.com/aRustyDev/MaPi/issues/67)

## Checkpoint

| Item | Value |
| --- | --- |
| Worktree | `mapi-keto-a2.uxCIdaeI/worktree` under the temporary workspace |
| Branch | `codex/keto-a2-local-commit-check` |
| Starting revision | `05bd87436043eaa13a4a4ecd4a910fb93bfe3bb1` |
| Initial worktree status | Clean. The stage added this report, its book entry, and a local-only transaction state test in the Keto Admin workflow. |
| Scope | Disposable SQLite state and synthetic identities. Ordinary authenticated Admin requests and isolated state checks. |
| Effective configuration | Wrangler 4.165.0 with `dev --local` bound to `127.0.0.1`. Local-only `ADMIN`, `CONTROL`, and direct `MAPI_KETO_EVALUATOR` bindings. No routes or remote bindings. |
| Persistence | Two fresh project owners in `.mapi/a2-local/ordinary-state` with the same registry and store across the native bootstrap and ordinary split-owner run. In-memory SQLite for the two state tests. |
| Last completed case | Read-only verification of the ordinary smoke's persisted owner counts after stopping the local Workers. |
| Next action | Give the release owner the product observations below. Keep the unverified #148 and #67 acceptance rows open. |

## Candidate and checks

- Built the native bootstrap and split owner under MaPi `05bd87436043eaa13a4a4ecd4a910fb93bfe3bb1` with Node 26.14.0 and Go 1.26.9. The owner builds used Nextgen `b0b74cd4a198428ea9b82910c217259ffc62b65c` and an empty migrated SQLite baseline. The Admin owner used schema target 2. Native Wasm SHA-256 was `6795bde34c60d796c0d72c51c7674b4fa7c228538179b041935c616a9bbe138d` and split Wasm SHA-256 was `e5270fb37ff865b44e65395682535789e63ab95d96d6f43c727afb790bf5de3d`. The report checkpoint was untracked at build time. Runtime inputs matched the recorded revision.
- The ordinary split smoke used the Keto reactor built from `e4393662cd2e744deeb79de77669e07b6ccf51f3`. Reactor SHA-256 was `dcd6b424ed739b256dbf63c588d11f2ba132ab5b8613bb780d657246e0526daf`. The evaluated policy text SHA-256 was `3637bdb60879e1a284087a7708399f580b6ca4b84dc9b445ef3158e35d69ca0d`. The `reactor` recipe passed its built-in checks. [Owner evaluator and policy](https://github.com/aRustyDev/MaPi/tree/05bd87436043eaa13a4a4ecd4a910fb93bfe3bb1/src/experiments/keto-sqlite-do/owner-snapshot)
- Ran the checked-in `smoke.mjs` in its ordinary mode through a local copy of the Admin caller, control, and owner configs. The native build provisioned two synthetic projects and issued three password-backed sessions. After the owner rebuilt in split mode and restarted on the same storage, the smoke completed all 40 statuses using those sessions. Listing used this build's native resolver. [Ordinary product smoke](https://github.com/aRustyDev/MaPi/blob/05bd87436043eaa13a4a4ecd4a910fb93bfe3bb1/src/workers/keto-admin/smoke.mjs)
- Ran `node --test scripts/test-admin-intake.mjs src/workers/keto-admin/test-smoke-proxy.mjs` and both entry files passed. Ran `node --test src/experiments/keto-sqlite-do/owner-snapshot/transaction-state.test.mjs` with the pinned Nextgen checkout under `.mapi/nextgen`. Both state cases passed, exercising the real snapshot comparison inside `withOwnerFence` against migrated, in-memory SQLite. These are transaction state checks. They do not invoke the evaluator or send grant requests.

## Acceptance observations

| Case | Current local evidence | Remaining observation |
| --- | --- | --- |
| Acknowledged revoke | **Ordinary product and transaction-state checks passed.** The real revoke returned `204`. The first subsequent delegated list returned `404`. Owner readback for that delegated grant was one assignment marked revoked, one create audit, and one revoke audit. In the isolated transaction check, a previously recorded projection no longer matched after revocation, and the protected continuation never ran. | **Pending-create product result unverified on this candidate.** #379 at `af265fdcf873b5597943cf395eecb557c7a50416` provides historical local product denial and zero target grant, audit, and receipt increments. #377 supplies product observer assertions for the target grant and audit counts. Receipt counts require a receipt-enabled candidate. [A1 fixture and evidence map](keto-a1-035a710.md#existing-fixture-evidence-and-a2-gaps) |
| Project authority state changes while the actor retains its grant | **Transaction-state check passed.** The actor's own Admin grant remained active. The owner transaction rejected a projection that differed in another assignment, without entering the protected continuation. A fresh projection passed the guard. | **Product status and target counts unverified on this candidate.** The local product result in #352 reports `404` and zero target grants and create-success audits, with a later ordinary authorized operation. [Local product history](keto-owner-snapshot-local.md) |
| Same session after revoke | **Ordinary product check passed.** The delegate's existing session received `/app` `200` after ordinary revocation, while the separate authorization check denied delegated listing. | The paired session observation for the pending-create case stays open. |
| Missing CSRF before mutation | **Ordinary product check passed.** Missing and invalid CSRF each returned `403` on create and delete. The known grant's audit counts were one create and zero revokes after denied deletes, then one create and one revoke following authorized deletion. The final owner readback contained exactly one delegated user assignment and its one create audit, consistent with the single authorized create. | The ordinary observer counts audits by grant ID. An isolated readback immediately after rejected create would give direct per-case target counts before any authorized create. |

The read-only owner check counted user grant rows and events after the ordinary smoke. Project A had two user assignments, including the revoked delegate, two user create audits, and one user revoke audit. Project B had one user assignment, one user create audit, and zero revokes. Each database also had its expected project-credential bootstrap assignment. Neither schema had `mapi_grant_receipts` on this candidate.

The ordinary product observer can establish the known grant's audit counts, a fresh post-revoke denial, and continuing session validity. The separately scoped #377 observer can read a target's assignment and audit totals. The pending-write product result and the independently authorized stale-projection control still need candidate-specific evidence. This stage changed no product code or staging configuration.
