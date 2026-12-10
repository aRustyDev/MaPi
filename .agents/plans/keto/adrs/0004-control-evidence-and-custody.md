# ADR 0004 · Control evidence and custody

**Status** · Open question. **Decision lead** · Proposed Control and Security owners with the recovery custodian and Product acknowledgment owner. Named operators and alternates are open. **Needed before** · Advertising durable lifecycle acceptance or completion, or relying on Control for recovery and writer exclusion.

## Recommendation for approval

**Recommended decision.** Keep one Control coordinator with a separately administered custodian for durable job evidence, writer exclusion and recovery approval. Give the serving principal only the operations it needs. Separate the deployment and its deployer if effective grants let serving code or its administrator seal, replay, erase evidence or authorize reopen. This makes the five-role design conditional on an enforceable custody boundary.

**First gate.** Production · durable lifecycle acceptance and reopen. K11 and K17 can exercise manual holds. Production K24 and K37 need independent intent, step and hold evidence before Control can promise durable acceptance or completion. K29 recovery and K30 handoff rely on that evidence and 0001. Archive redrive (K27) depends on the scoped operator authority.

**Evidence for approval.** Control, Security, Product and the recovery custodian should name principals and alternates, read back actual grants and agree on retention, maximum restore age and RPO/RTO by acknowledgment class. Lose Control after job acceptance and again after an applied step. Recover the same job and one effect or keep the affected graph held. Test a retired writer and a lost rotation reply, with the identity owner's replacement-credential receipt bound to the original job. Verify a separate principal authorizes reopen.

[K24](../delivery-roadmap/issue-tasks.md#task-k24) · [K27](../delivery-roadmap/issue-tasks.md#task-k27) · [K37](../delivery-roadmap/issue-tasks.md#task-k37) · [K29](../delivery-roadmap/issue-tasks.md#task-k29) · [K30](../delivery-roadmap/issue-tasks.md#task-k30)

## Context

The proposed Control script binds the routing registry, jobs store, workflow and recovery capabilities. An accepted job, applied step and active hold must be provable after loss of the disposable Control store. A separate named entrypoint narrows invocation but the proposed deployment still carries several bindings and operator roles. The release contract calls for independent evidence and signer/custodian separation. ADR 0001 specifies the project redo and independent seal recommendation. This decision concerns the Control records, serving fence and privileged capability placement that must survive the declared Control loss. [Control SPEC](../../../../docs/src/keto/workers/control.md#service-binding-api-and-callers) · [Acknowledgment classes](../../../../docs/src/keto/stateful-release.md#acknowledgment-barriers) · [ADR 0001](0001-acknowledged-writes-and-primary-loss.md)

## Options

| Option | Trade-off |
| --- | --- |
| Keep one Control deployment and require an independent custodian endpoint to accept lifecycle evidence and enforce writer exclusion. Give the script only narrowly scoped service credentials. | Fewer deployments. The candidate must prove its effective permissions cannot change or delete the independent holds and evidence outside the approved operations. Loss guarantees depend on the endpoints and custodians surviving. |
| Split serving routing and append access from privileged lifecycle, seal, replay and key custody where the trust domains diverge. Preserve the existing logical job and graph identities. | Distinct deployers and grants are easier to attest. More compatibility, rollout, job resumption and recovery coordination. The split itself still requires an independent, durable store and evidence after loss. |
| Until either design qualifies, use a narrower explicit status for an unproven acceptance, or keep lifecycle automation disabled and retain the separately approved manual hold. | Reduces the promise during transition. It can delay lifecycle automation and product release. It cannot substitute for independent exclusion or allow reopening a graph with missing evidence. |

## Evidence to decide

Specify for each accepted intent, applied step, hold/retired generation and reopen decision the atomic witness, writer, reader, independent administrator, decryption/trust-key custodian, retention, restore-age constraint and approved objective. Define the exact ordering between owner receipt, Control status, seal and a separate reopen approval, including an uncooperative old owner. Read back actual grants and prove the retired deployment cannot act even if it retains a namespace binding and knows the route. Destroy the disposable Control store after an accepted job and committed step, then resume using the original IDs and one effect. Remove a witness or trust key in a separate test and verify only the affected graph stays closed. Test the credential fence with the identity owner and require approved, bound evidence before resume.

[K21](../delivery-roadmap/issue-tasks.md#task-k21) · [K24](../delivery-roadmap/issue-tasks.md#task-k24) · [K29–K30](../delivery-roadmap/issue-tasks.md#task-k29) · [K36](../delivery-roadmap/issue-tasks.md#task-k36) · [K37](../delivery-roadmap/issue-tasks.md#task-k37) · [Recovery #209](https://github.com/aRustyDev/MaPi/issues/209) · [Handoff #210](https://github.com/aRustyDev/MaPi/issues/210) · [Application recovery #188](https://github.com/aRustyDev/MaPi/issues/188)
