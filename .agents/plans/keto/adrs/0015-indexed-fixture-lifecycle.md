# ADR 0015 · Indexed staging fixture lifecycle

**Status** · Decided for the fixed indexed smoke graph and run-specific soak objects in private staging.

Keep the fixed smoke graph’s two structural tuples through both phases of the same-store redeploy check. Reconcile any interrupted revoke before removing the completed run’s edges. This preserves the evidence that the same graph survived redeployment. For a soak, record the four UUID-scoped object identities before seeding. Reconcile uncertain writes and retain those objects through persistence checks, evidence review and any active hold. Retire only the identified run and verify by readback that the fixed graph, other runs and application data survived. [Smoke fixture #244](https://github.com/aRustyDev/MaPi/issues/244) · [Soak fixtures #290](https://github.com/aRustyDev/MaPi/issues/290) · [Indexed fixture rules](../delivery/transitional-work.md#indexed-fixture-cleanup)

Integrated Admin fixtures, session and registry state have a separate disposition. The suggested seven-day inspection period and 24-hour residue review still need custodian approval. [Staging disposition packet](../delivery/cleanup-approval-packets.md#packet-staging-disposition)
