# Keto scoped adapter local integration

This experiment checks the shared MaPi permission adapter against a local
workerd SQLite Durable Object using synthetic caller and target identities. The
source baseline is MaPi `34105058fff3733f96d9e7170e5412df357c0d3c` plus this
fixture. Keto Community v26.2.0 is pinned at
`e4393662cd2e744deeb79de77669e07b6ccf51f3`; its source archive SHA-256 is
`f2ad126548ac90a73956613479a3dfa7c6cecd05d7e2fa36c59bfc417de7989c`.
The policy is `contrib/rewrites-example/namespaces.keto.ts`, SHA-256
`005bd49c74b5f01c7602ea555406507295176a13950c7a15e16efdd3b51eff26`.

The test uses the separate `src/experiments/keto-sqlite-do/scoped-test.wrangler.jsonc`
configuration, no named environment, local workerd and a new temporary SQLite
storage directory. No hosted service is involved. The graph name is a JSON
array of the verified tenant and project identifiers, and `file`/`read` maps to
Keto `File`/`view` with a `User` subject. The adapter's scope guard runs before
the backend; backend errors become unavailable. Fixture identity selectors and
mutation endpoints are only test interfaces, not authentication.

On darwin/arm64 with Node 26.14.0 and the pinned local reactor, the harness
passed overlapping-principal and object checks across tenant and project,
cross-scope rejection, unsupported action, failed read, delimiter-containing
scope names, and an immediate denial after an acknowledged revoke. Reproduce
with `just -f src/experiments/keto-sqlite-do/.justfile verify-scoped`; this
builds the checksum-verified native source and the reactor first.

This does not validate real sessions, trusted production routing, the product's
policy mapping or delegation semantics, hosted operation, commit-time
reauthorization, or application integration. The 100-tuple proof limit and
snapshot evaluation described in the [PoC report](keto-sqlite-do-poc.md) apply.

## Policy bundle replacement on a retained graph

At MaPi base `994f7d63ad350d12f6bd963d6328e170715a7cd3` plus the policy-activation fixture, `just -f src/experiments/keto-sqlite-do/.justfile verify-policy-activation` passed on Darwin arm64 with Node 26.14.0. The build pins Keto Community v26.2.0 at `e4393662cd2e744deeb79de77669e07b6ccf51f3`; reactor SHA-256 was `e17aea54f1e46286e14caec1e73aaea6ff775796e456c6ded1e4573a3e155e20`. Local workerd used a generated Wrangler configuration with compatibility date `2026-11-18`, SQLite migration `v1`, no named environment and temporary persistence; native Keto used a separately migrated temporary SQLite database. Both were seeded once with the same three synthetic tuples.

The pinned intersection policy SHA-256 `7517ce5f1ff66d546640a219b4247bd33e3c7c7a39d502ddaeb562801115df15` allowed Alice and denied Bob in native Keto and the scoped candidate. After both processes restarted using the same databases and candidate graph name, the union policy SHA-256 `86d5a0592a1ba93f24cba2bbea67e4a0639f08958fd599f3c90555c8d4c8ed44` allowed both. A parsed one-namespace policy missing the mapped `File` namespace and a malformed policy separately produced candidate unavailable on the retained graph.

Policy selection here is a local bundle replacement followed by process restart, not a dynamic activation API. The fixture identity selectors are synthetic; this does not qualify deployed policy rollout, concurrent activation, PostgreSQL, real caller authority, or version fencing.

## Private handler cancellation boundary

At candidate `881dc69` (based on MaPi `e113518d2fcfe57167862a334a1eef7920cd4669`), the local workerd regression used `src/experiments/keto-sqlite-do/cancellation-test.wrangler.jsonc`, compatibility date `2026-11-18`, no named environment, and a temporary SQLite Durable Object. On Darwin arm64, Node 26.14.0, the pinned Keto v26.2.0 reactor SHA-256 was `d8b02c33bdfe6d947a8d7984dac5dfa219cabd669bff316aee702391be89a048`, and the example policy SHA-256 was `005bd49c74b5f01c7602ea555406507295176a13950c7a15e16efdd3b51eff26`. The test passed with `node src/experiments/keto-sqlite-do/test-cancellation-local.mjs` after building the reactor.

The normal private staging handler returned 503 for an already-aborted request before dispatch. A check denied the absent grant, and a different mutation with the same operation ID succeeded, showing neither effect nor marker was created. A separate proxy let a real SQLite transaction complete, then aborted before the handler returned: the response was 503, the grant was present, replay returned 204, and a different body with that ID returned 409. A held test double returned an allow after its signal was aborted; the handler returned 503. Signals were constructed in workerd; this does not test network disconnect propagation. The test does not cancel a dispatched synchronous transaction, establish PostgreSQL behavior, or prove that an ambiguous request rolled back. Resolve lost replies with the existing marker rather than assuming cancellation prevented commit.

A subsequent local workerd test at MaPi base `54286e2080e2eaaf51b78a186aa877d71f39431f` plus the timeout fixture used `cancellation-test.wrangler.jsonc`, compatibility date `2026-11-18`, migration `v1`, and isolated temporary SQLite state on Darwin arm64 with Node 26.14.0. The rebuilt reactor SHA-256 was `236e1f8bd6451d4e0bfe242e31a7b64be6f7ae97bbdd495bf53ec28565f578e4`, and the raw policy SHA-256 was `005bd49c74b5f01c7602ea555406507295176a13950c7a15e16efdd3b51eff26`. A private request with `AbortSignal.timeout(250)` entered a held decision, waited for its deadline event, then suppressed the returned allow with 503. The original manual-abort case remains covered. A loopback caller then aborted after a distinct grant's real SQLite transaction committed and before the fixture released its response. Reconnection returned 204 for the same key and body, 409 for a changed body, and an allow for the previously denied grant. In this run workerd did not report the incoming request signal as aborted; client transport loss therefore demonstrates receipt resolution, not signal propagation or interruption of a dispatched transaction. Run `node src/experiments/keto-sqlite-do/test-cancellation-local.mjs` after building the reactor.
