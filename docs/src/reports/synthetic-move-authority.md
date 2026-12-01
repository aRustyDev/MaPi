# Synthetic move authority

This report covers a synthetic ownership-journal component built from the PR #123 head. The staging deployment used a newly named Worker and a new SQLite Durable Object namespace with synthetic credentials and values.

The authority stores an immutable move identity and appends compare-and-set transitions. The identity includes the project, origin, source and destination names, move ID, recovery epoch, deployment versions and source generation. A move has one terminal decision, either committed or aborted. Revisions reject stale compare-and-set requests.

`node scripts/test-synthetic-move-authority.mjs` passed locally in Workerd. It covered denied authentication, changed identity, invalid phase, competing terminal transitions, owner eviction and process restart. The separately created synthetic staging Worker passed fresh-state checks, eviction recovery and competing terminal transitions. The staging test used the same authority source as the local test.

This component accepts an evidence digest from an authenticated caller. It does not verify writer grants, archive restore, source attestations, destination quarantine or an independent signing key. Its Durable Object storage can be restored and therefore does not establish nonrollback authority. It is not connected to production relocation, and it cannot authorize cutover or thaw. The safe integration, legacy extraction, frozen-owner recovery, bounded whole-isolate memory verification and complete near-limit staging rehearsal remain open.
