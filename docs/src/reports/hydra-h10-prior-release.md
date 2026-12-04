# H10 prior-release migration disposition
+
+**Blocked as of December 4, 2026.** The release inventory did not identify an authenticated earlier PostgreSQL-free SQLite issuer release or a dated first-release disposition. The responsible Hydra release owner must supply the predecessor package and release evidence, or record a first-release decision after checking the deployment and artifact history in their custody.
+
+## Scope and verified inputs
+
+This review uses MaPi revision `c49ebe31891b5550dd2c16eaaea7436367e1c6b1`. It covers the retained Prototype [candidate manifest](hydra-staging-review-candidate.json), SHA-256 `cd1aa18929d84a8283600a7623497c52ef8ed1b49c3f9b7e2231c833d1b996b3`, for the private `mapi-hydra-issuer-isolated-staging` Worker in the synthetic staging environment. The [no-bundle receipt](hydra-staging-prebuilt-review.json), SHA-256 `a129edaf74994b7f21c2c504db1bb74a24eabd98ce1ac98b246422732942b396`, references that manifest and agrees with its three upload module maps. The selected hosted observation was the [Hydra-disabled app bootstrap](hydra-staging-review-local.md#hosted-app-bootstrap).
+
+| H09 receipt | What it establishes |
+| --- | --- |
+| [Exact modules, emulated v1/v2 and future v4](hydra-staging-review-local.md#migration-limits-and-next-decision) | Disposable local workerd runs observed token-free exchange failure on injected rollback, one exchange after restart and retry, and retention of grants, keys and Nextgen sessions. The v4 run rejected startup before recovery writes. The emulated fault-and-retry run that compared all 69 non-internal definitions used harness SHA-256 `5944979a557c004468efc13d5e02fd8b560c931388e7985a737ea521ebe4824d`. The future-marker run used `5d24867f0994903a2d177fe8260ff7bcc1a8a0ae62814ef399478bf42ed3e1fe`. |
+| [Earlier instrumented lifecycle fixture](hydra-retained-lifecycle-local.md) | Malformed and future histories and restarted state were checked with an instrumented issuer and fixture authority on an earlier manifest, `f4c91e03a98f4dbc4cf216bf547c750eec217fddc9109df483ce1b7fdd84238d`. That report shares the issuer Wasm with the staging candidate and records a separate issuer source fingerprint. |
+| [Earlier local same-schema module replacement](hydra-fence-fix-local.md#replacement-from-the-previous-local-candidate) | Both local packages already used schema v3. Persistent state survived changing modules and restarting workerd. |
+
+The recorded H09 receipts establish local behavior on their original fixtures. The tracked revocation harness at the review revision hashes to `1819ae8ffb3dd2eb71240285e9646164264d659a9f97acea146c1bce4fae8443`. H10 used the existing receipts and performed no local upgrade or hosted operation.
+
+## Inventory and changes since the earlier search
+
+The [December 4 authenticated inventory](hydra-staging-review-local.md#prior-release-inventory) checked visible GitHub releases, Actions artifacts, GitHub deployment records, repository searches and local refs. It found no earlier Worker package with verifiable identity and schema. The local SQLite PoC and the historical hosted PostgreSQL work belong to the [adoption evidence set](../../../.agents/plans/hydra/phase/0000-feasibility/MEMORY.md).
+
+| Check | Result on December 4 |
+| --- | --- |
+| `git log --all -- src/workers/hydra-issuer`, `git for-each-ref refs/tags` and `git ls-remote --tags origin` | Local source history now includes the publication commits and their branch precursors. Local and remote tag lists were empty. [#516](https://github.com/aRustyDev/MaPi/pull/516) and [#521](https://github.com/aRustyDev/MaPi/pull/521) published references, source and qualification tooling. Their merge records do not document an earlier SQLite issuer release or deployment. |
+| Authenticated `gh api --paginate` reads of `releases`, `actions/artifacts` and `deployments` on `repos/aRustyDev/mapi` | Zero visible releases, zero accessible current Actions artifacts and zero GitHub deployment records. The SSH and API inventory reads succeeded with network access enabled. |
+| Authenticated `gh api` reads of linked issues and their comments | [#163](https://github.com/aRustyDev/MaPi/issues/163), [#164](https://github.com/aRustyDev/MaPi/issues/164) and [#190](https://github.com/aRustyDev/MaPi/issues/190) were open, unassigned and had no comments. The [repository owner's comment on #132](https://github.com/aRustyDev/MaPi/issues/132#issuecomment-7235876846) addresses the historical PostgreSQL integration and adoption. It records no release-owner designation or first-release disposition for this candidate. |
+
+The inventory covers retained, visible repository records. Release custody can include deleted or expired artifacts, other registries, manual provider deployments and records under prior Worker identities. The staged bootstrap's existence, the earlier snapshots of the proposed issuer and the bounded Cloudflare audit have the limits described in the [staging provenance report](hydra-staging-review-local.md#namespace-and-deployment-provenance).
+
+## Proposed disposition for the release owner
+
+If the owner verifies the first-release case, record the owner's name and decision date, the private issuer and staging scope above, the candidate manifest digest, and the release stores and protected provider deployment and migration records reviewed with their limits. The proposed decision is to mark the prior-release upgrade case inapplicable for this candidate's first release only. Carry H09 as local lifecycle evidence. Require an authenticated deployed-predecessor upgrade on disposable state before any subsequent applicable release replacing a deployed SQLite issuer or migrating its persisted state. Reopen H10 if an earlier qualifying release surfaces or the candidate or issuer scope changes.
+
+If the owner identifies a predecessor, supply the immutable release record and recorded schema version, the complete old issuer and matching app package manifests and bytes, and the exact effective configuration. Tie the old artifacts to their release and deployment identities in protected custody. Use the old release to seed an unexchanged S256 code, live and revoked grants, signing keys and a Nextgen session. Run the candidate against a disposable copy and verify one successful exchange, replay denial, continued key and session validity, live refresh and persistence of revoked-grant denial through restart.
+
+**Acceptance status.** Neither branch of [H10 acceptance](../../../.agents/plans/hydra/phase/0400-pair-and-lifecycle/prompts/goal-10-prior-release-disposition.md#acceptance-criteria) is satisfied. The missing handoff is the authenticated predecessor packet or the named release owner's dated decision for the exact issuer and manifest. H12 issuer creation and H14 final review still need that handoff. H11 owns the separate namespace and event-exclusivity decision.
