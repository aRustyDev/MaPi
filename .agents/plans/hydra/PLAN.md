# Hydra execution plan

Run the pinned PostgreSQL-free Hydra issuer using a private Cloudflare Worker and one SQLite Durable Object per canonical issuer. Keep the Nextgen app as the real session authority for this qualification. Work is complete only at the chosen stage's evidence and stop point. See [requirements](PRD.md), [contracts](SPEC.md) and the [canonical engineering plan](../mapi/hydra/PLAN.md).

## Ordering and parallel lanes

Start from the [stage dispatch index](phase/INDEX.md) and reconcile the current handoffs in the [Sol dispatch ledger](DISPATCH.md). The retained Prototype has a recorded adoption decision, same-host rebuilds and case-level local receipts through H09. Check each receipt’s manifest, harness and environment before treating it as an accepted input.

1. **Run H10, H11 and H15 independently.** The migration owner inventories historical releases, the staging reviewer resolves namespace history and event exclusivity read-only, and the profile owner reconciles winning-rotation semantics and conformance. Each returns its own decision or a specific blocker.
2. **Prepare in parallel.** H14 can check the W-001 CI match and single-field failure cases. H17 can pin the independent JS/Go RPs offline. H18 can prepare its workload and diagnostic collection. None of these tasks needs hosted traffic.
3. **Use one staging writer.** H12 needs H09 local lifecycle evidence, H10 migration disposition and the independent H11 namespace decision before issuer creation. Resolve ambiguous writes from provider records before retry. H13 needs the enabled and verified pair. H14 needs both H10 and H13 and an independently reviewed evidence matrix.
4. **Build the signed candidate separately.** H16 consumes H15 and the H08 local composition. It can overlap H12/H13 using separate artifacts and state. Before hosted scoring, qualify its changed bytes and configuration under the same provider checks. Join H17 conformance and H18 scored runtime data on the same version pair. Use isolated fixtures and reserve a separate load window. H18’s final review waits for H17.
5. **After MVP review**, H19 and H20 can run in parallel on disjoint synthetic signer and recovery state. H21 consumes both. Only the application owner handles a live production decision.

For a replacement candidate, H01–H02 (build), H03–H04 (authority) and H05–H07 (transaction/fence) can proceed independently after H00. H06 and H07 share H05 and need isolated stores. H08 joins the resulting receipts on matching modules. A missed receipt is verified on the matching candidate before its dependent claim advances.

## Stage execution and handoff

- Revalidate prerequisite outputs against the candidate and environment before starting. Read the actual config, recipe and harness; pin the selected account/profile, Worker, env and approved scope before external actions.
- Track `ready`, `passed`, `failed`, or `blocked` with a dated artifact. For incomplete work, specify the blocking check and the owner or evidence needed. Resolve unknown outcomes before retrying a write.
- Store persistent evidence under `docs/src/reports/`. Each handoff records stage ID, revision, manifest/config/module/harness digests, environment, test case and outcome, assumptions, unresolved cases, and applicable reviewer. Keep raw credentials and raw Cloudflare or OAuth payloads out of the handoff.
- Update the phase memory or its report link when executing a stage. Update canonical milestone status only at the applicable review gate with verified results. The prompt stops after its own handoff and never automatically advances to a dependency or successor.
- A replacement candidate starts a new evidence set for all affected checks. Report matching evidence by unchanged input and recheck applicable operation and deployment identity.

## Review

Use the [review template](templates/prompts/review.md) against the named stage. The reviewer checks what the harness actually observes, negative controls, artifact authenticity, and unresolved outcomes. A gate can pass via an explicit permitted disposition only when the canonical milestone allows it and the responsible owner records the evidence and limits.
