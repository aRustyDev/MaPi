# Private Admin list cursor candidate

This draft tests a bounded native Admin list continuation for the private owner, based on MaPi `9d7ae4736f39d71e0d3e65af426e6aa4a8758ed0` and Nextgen `b0b74cd4a198428ea9b82910c217259ffc62b65c`. It does not establish Keto-backed list semantics or hosted qualification.

The candidate rechecks native access and materializes up to 100 visible administrators in one owner transaction. The cursor authenticates project, viewer, normalized page size, position and a digest of the returned projection. Reactor restart invalidates cursors. Lists larger than the bound fail closed. This is a private profile limit, not established upstream parity.

On macOS arm64, Node 26.14.0 and Go 1.26.9, the split-tag owner built to 56,758,324 bytes. A synthetic local workerd fixture using the migrated empty baseline, two owner projects, sessions and direct grants exercised two one-item pages, different viewer and foreign project replay, tampering, ungranted access and a visible grant revocation between pages. `node scripts/test-admin-cursor.mjs` passed. The fixture inserts grants directly and is not hosted evidence.

The projection digest is **not a graph or policy revision**: changes that leave the visible projection unchanged, or changes reverted between calls, are not detected. Stale and invalid cursors currently share the existing invalid-request error with restart detail, rather than a distinct typed restart signal. The test does not cover an authorized empty project, 100-person bound, eviction or restart. These remain required before claiming #207; a Keto-backed list decision remains separate from this native listing candidate. Do not deploy this draft.
