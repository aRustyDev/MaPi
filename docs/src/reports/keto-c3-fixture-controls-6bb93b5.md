# Keto C3 · Synthetic private fixture controls

Pre-case checkpoint: worktree `/private/tmp/mapi-keto-release-098eece.rAxvnV/c3-fixture-controls`, branch `codex/keto-c3-fixture-controls-6bb93b5`, product base `6bb93b547bcef1bc8e2d2ef72c63a3b896a49b21`, initially clean. Existing [C3 hosted results](keto-c3-497b933.md) retain authorized-empty and graph/revert passes; [integrated gate](keto-integrated-admin-497b933.md) remains blocked on overlapping IDs, scoped evaluator unavailability and policy revision. No hosted action is authorized in this worktree.

Fixture goal: private service bindings and explicitly configured synthetic project scope, no public route; ordinary product list client and owner reads. Checkpoint each local result separately. A scoped owner fixture is needed because normal user provisioning generates unique IDs. A scoped evaluator wrapper must fail only the selected project and list action. Policy change uses the existing revision installer with a fixed test digest and no arbitrary SQL or policy text. Next: implement and test the isolated controls.

## Local case checkpoints

All following cases ran against product source `6bb93b547bcef1bc8e2d2ef72c63a3b896a49b21` with the pending fixture-only diff, using `node scripts/test-admin-cursor.mjs` and redacted output `/private/tmp/mapi-c3-fixture-6bb93b5-signed.jsonl`. Local workerd used `scripts/admin-cursor-test.wrangler.jsonc`, no named environment, loopback and a fresh temporary persistence directory. Fixture aliases use Alpha `[A,B,C]`, Beta `[B,C]`, Empty `[]`, page size 2. B and C are the fixed identical user IDs and therefore identical sort keys across both project owners; A is Alpha's real password-backed writer. This changes Beta's aliases from C1's `[A,C]` while retaining the intended exact ordered overlap; the new manifest must be declared before the hosted traversal.

- **Overlap:** Alpha reader received 200 `[A,B]` with a signed-shape continuation, then 200 `[C]` without; Beta reader received 200 `[B,C]` without continuation. Fixture users were seeded in each isolated owner; Alpha B's admin grant was made through ordinary Admin `createGrant` and observed an allow. Beta's grants and A's bootstrap grant were seeded by the existing local fixture; hosted setup must use ordinary grant routes. Pass locally; hosted observation remains open.
- **Authorized empty and denial:** Empty reader independently allowed and received 200, zero rows, no continuation; ungranted Alpha reader independently denied and received 404, zero rows. Pass locally; preserve the existing hosted empty result.
- **Isolated evaluator unavailability:** Alpha list returned 503, zero rows and no continuation; with the same proxy in failure mode Beta returned 200 `[B,C]`, zero continuation and scoped Keto allow. Pass locally; hosted observation remains open.
- **Scoped policy revision:** existing Alpha continuation after the exact fixture policy-pin transition returned 409, wire `mapi.admin_list_restart`, client `list_restart_required`, zero rows and no continuation. The fixture changes only Alpha's pin via `installListRevision`; current evaluator policy is reactivated by normal preflight. Pass locally; hosted observation remains open.
- **Graph and revert:** both old-token requests returned 409 with the same typed restart and zero rows after real authorized grant and delete, respectively. Pass locally; existing hosted results remain preserved.

The separate failure regression `MAPI_TEST_EVALUATOR_FAILURE=1 node scripts/test-admin-cursor.mjs` also passed. Negative fixture RPCs log `C3 fixture denied` in local Wrangler diagnostics as expected; the restart case deliberately logs `MaPi local eviction test`. `node --test src/workers/keto-admin/c3-fixture.test.mjs` passed scope, fixed-action and isolated evaluator controls. Tests reject wrong origin/project, disabled fixture, malformed control action and wrong control token; the actual owner subclass also rejected an unauthorized RPC in workerd. Local fixture code injects synthetic scoped values into the test-only owner env; the private config obtains them explicitly from deployment configuration.

## Private fixture handoff and limits

`c3-fixture-owner.mjs` composes by extending the product owner and keeps product ingress; B3 can extend this class for its own bounded RPCs or compose the same helpers into a joint subclass. It exposes only seed-two-fixed-users and fixed-earlier-policy operations; each requires a 32-character-or-longer separate secret, enabled fixture, exact configured synthetic origin/project, and the owner fence. It cannot accept SQL, policy text, arbitrary IDs or grant roles. A seed collision fails atomically. Grant those users through normal authenticated Admin routes. The separate service-only `c3-fixture-control.mjs` checks its own secret and registry route before forwarding; `c3-evaluator.mjs` returns unavailable only for a matching synthetic origin, project and list action and forwards all other decisions to the ordinary evaluator. The three `wrangler.c3-*` configs have no route, workers.dev or preview URLs; the owner config retains the existing private owner name, migration tags and bindings. Operator-supplied scope and secrets are intentionally absent from the checked-in configs.

The initial handoff proposed separate scopes for a future authorized serialized slot. It called for fresh synthetic Alpha/Beta projects and sessions; bind each scoped owner/control to its exact configured origin and project in turn, using separate fixture secrets, seed fixed B/C and grant them through ordinary Admin routes, then switch to the intended scope and run the declared roster. Enable evaluator failure only for Alpha while checking Beta. For policy, obtain an Alpha continuation before calling the fixed policy transition and then use the ordinary client to check the old token. Reset/redeploy to the ordinary owner and evaluator/control versions, stop the private relay, and run ordinary smoke before releasing the slot. Owner/control scope is one project per deployment, so this requires a coordinated scoped switch; the caller must wait for actual owner code activation, refresh the relay and require a signed first-page continuation rather than relying only on deployment percentage. Active Durable Objects may defer updates. These temporary controls are not evidence of D3 same-deployment behavior.

**Remaining blockers:** no hosted traversal, evaluator-failure or policy-revision observation was attempted. The new service-bound control is unit-tested and its underlying owner RPCs and evaluator wrapper are exercised in local workerd, but no end-to-end remote relay/operator runner is checked in or tested. A hosted operator must wire the private control through an authenticated local relay and verify actual version activation before claiming these rows. Independent review, explicit slot scheduling and restoration are required by the existing release plan.

Local build used Node 26.14.0, Go 1.26.9, Wrangler 4.165.0 and pinned Nextgen `b0b74cd4a198428ea9b82910c217259ffc62b65c`. The owner Wasm SHA-256 is `14ab6b0b220cdf27cab8e29a8d126f65eb248515e74d56a02b9de426e0db2cbd`, evaluator `236e1f8bd6451d4e0bfe242e31a7b64be6f7ae97bbdd495bf53ec28565f578e4`, synthetic empty baseline `2b5a4305f9d2971c3b3541a4b9ba33a6441451cd4e2a8384ba53d8a1a8182e0b`. The owner was rebuilt at this product base; the evaluator and baseline were reused from the earlier verified fixture. Wrangler dry runs packaged all three private configs; the owner bundle was 55,935.13 KiB uncompressed. No hosted actions were performed.


## Hosted runner follow-up

The successor fixture on main base `8dd57e7317211c73dac2f3f23b251b805c1911a8` includes the C3 loopback relay, fixed Alpha and
Beta seed commands, the dedicated outage viewer, and runtime version and owner
revision readback. The runner keeps password sessions and continuations in
memory. It records the graph grant and revoke audits, policy transition, and
ordinary client results in a redacted journal. [Serialized staging procedure](https://github.com/aRustyDev/MaPi/blob/main/src/workers/keto-admin/README.md#c3-hosted-list-qualification)

The split owner rebuilt to Wasm SHA-256
`14ab6b0b220cdf27cab8e29a8d126f65eb248515e74d56a02b9de426e0db2cbd`.
Both local cursor profiles, the loopback and control unit checks, the B3
receipt lifecycle regression, all three private package dry runs and the book
link check passed. The normal workerd suite exercised the fixture relay,
registry, private owner RPC, healthy evaluator point decisions and the scoped
503 proxy alongside the ordinary list path.

This is preparation for the next hosted window. Treat the prior product
candidate and this fixture's local evidence as separate revisions until the
new hosted window establishes its own verdict.
