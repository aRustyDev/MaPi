# Kratos capacity seed: local preparation

This is a local preparation for [#227](https://github.com/aRustyDev/MaPi/issues/227), not hosted capacity evidence. At the revision containing
`capacity-seed.mjs`, the native test used macOS arm64, Node 26.14.0,
disposable PostgreSQL 17 and stock Kratos v26.2.0 at
`9d7085948039ffb8960160d4979f71527b5cf4d5`. The binary SHA-256 was
`d925cc8ecc2237d79c11c37d755ef7861748c6aceff697f6b16e0a00c3b369d4`.

Stock Admin creates all identities, rather than inserting stock identity or
credential tables directly. Each project defaults to 10,000 active owned
synthetic identities: 40 password-eligible identities have actual stock
Argon2id password credentials, while 9,960 background identities have no
usable password. A qualification fixture must map password and browser
operations to the password cohort; it must not treat every background row as a
login account. The seed checks the presence of Argon2id, not equality to the
reviewed stock cost parameters; the qualification fixture must independently
compare all required parameters against the stock control.

The local test seeded six identities, verified a password-cohort stock login
and denial for a background account, interrupted a committed Admin create and
a committed delete, resumed after explicit quiescence, and completed cleanup
twice. Wrong sentinel and stale scope were denied. Cleanup also refused to report success when an identity's external ID was changed while its run marker remained. In one small local run, a
stock batch of two plaintext-password identities took 79 ms and background
batches of three and one took 100 ms and 21 ms. These samples do not predict
hosted throughput or qualify 20,000 identities. The default per-project seed
uses at most two password identities per request and 50 background identities
per request; cleanup performs one Admin delete per identity. Plan time and
capacity for 20,000 deletes as well as provisioning, and observe failures.

## Guarded use

This tool operates on **one dedicated synthetic project database at a time**.
Repeat with separate, independently reviewed inputs and a separate manifest
for each project. It never creates the Kratos migration tables, MaPi binding
tables, registry routes, database roles, Hyperdrive configurations or hosted
Workers. Before use, verify the exact dedicated database, 338-entry stock
migration ledger, intended project binding, cache-disabled Hyperdrive, and
separate migration/runtime roles. Its database role needs only the stock and
MaPi table access required to inspect and write the synthetic owner mapping;
choose and audit its grants independently. The seed role must be able to inspect
the credential configuration inside PostgreSQL to verify Argon2id; the tool
returns only a boolean and never prints hashes. Do not grant this access to the
private owner-reader or reuse the existing runtime or readback role. The database must contain no other
active owned identities in the same network and schema. This precondition is
checked before seeding and the active owned count is checked again at the end.

Before invoking the tool, the operator must independently establish one random,
synthetic, unowned sentinel identity in the dedicated database through the
selected stock Admin endpoint. Its `metadata_admin.mapi_capacity_sentinel`
must be a fresh 32-character lowercase hex marker. Record its UUID and marker
privately. The tool reads the same UUID, network and marker from PostgreSQL and
from the loopback stock Admin endpoint before making any mutation, and repeats
that check before each Admin dispatch. This is a binding check, not proof of
TLS, account, route or Hyperdrive configuration. Keep the sentinel for the
entire seed and cleanup; remove it separately after both are complete.

Set these independently reviewed environment values for the selected lane:

- `CAPACITY_SYNTHETIC_CONFIRM=dedicated-kratos-capacity-227`;
  `CAPACITY_LANE=primary` or `secondary`.
- `CAPACITY_DB_NAME` and `CAPACITY_SYNTHETIC_DB_NAME`, which must match;
  `CAPACITY_DB_ORIGIN`, `CAPACITY_DB_ROLE`, and a distinct
  `CAPACITY_RUNTIME_ROLE`. Supply `CAPACITY_DB_DSN` privately. It must match
  the independent host, database and role and use `sslmode=verify-full` with
  an absolute `sslrootcert` path.
- `CAPACITY_PROJECT`, `CAPACITY_ORGANIZATION`, `CAPACITY_GENERATION`,
  `CAPACITY_SCHEMA_VERSION`, `CAPACITY_NETWORK_ID`,
  `CAPACITY_SENTINEL_ID`, `CAPACITY_SENTINEL_MARKER`, and the selected
  `CAPACITY_ADMIN_URL`. For two simultaneous lanes, use the private stock
  Admin loopback endpoints `http://127.0.0.1:18791` for primary and
  `http://127.0.0.1:18796` for secondary. The common 8790 and existing
  sequential 18791 setups are also accepted. The sentinel must match the
  selected database through the chosen stock server. Bind the listener to
  loopback. The schema ID is fixed to `default`.
- Optionally set `CAPACITY_COUNT` (1–10,000) and
  `CAPACITY_PASSWORD_COUNT` (1–200 and no greater than count). Use defaults
  for the proposed pilot; smaller values are for qualification of the tool.

With the reviewed scope and loopback Admin server in place, and only after
separate authorization for the synthetic database writes:

```sh
node src/workers/kratos/capacity-seed.mjs new /absolute/private/project-a.json
node src/workers/kratos/capacity-seed.mjs seed /absolute/private/project-a.json
# Run the separately qualified workload and its readback checks.
node src/workers/kratos/capacity-seed.mjs cleanup /absolute/private/project-a.json
```

`new` exclusively creates a mode-0600 manifest containing generated plaintext
passwords for the password cohort. Keep it outside the repository in a private
operator-controlled directory; it is needed for resume, login workload and
cleanup. The manifest intentionally contains no DSN. Do not print, attach or
commit it. The client rejects changed target details, insecure file permissions,
non-loopback Admin URLs and wrong sentinels. It uses one database advisory lock
per project and transactionally checks and locks the binding before owner writes.
The fixture assumes exclusive use of the dedicated database and stock Admin
server; it does not fence unrelated privileged writers.

Before each Admin create or delete the manifest durably records a pending
operation. An uncertain response or interrupted process leaves that flag set;
resume and cleanup refuse to proceed. The operator must stop and restart the
exact stock Admin server, independently verify no earlier requests or database
work remain in flight, then explicitly set
`CAPACITY_QUIESCENCE_CONFIRMED=stock-admin-stopped-and-restarted` for the next
invocation. This is an operator attestation, not an automatic quiescence proof.
The stock external ID and private metadata allow the next run to reconcile
partial creations and exact scoped deletes. Keep the manifest until cleanup and
independent zero-count readback succeed. Failed or ambiguous cleanup remains an
operator reconciliation task.

## Local reproduction

From the repository root, install the locked dependencies and provide Docker
and the independently checksum-verified native Kratos binary. The default
expected checksum is the macOS arm64 value above; on another platform set
`MAPI_KRATOS_BINARY_SHA256` to that binary's independently verified digest:

```sh
node src/workers/kratos/capacity-seed.test.mjs
MAPI_KRATOS_BINARY=/path/to/kratos node src/workers/kratos/capacity-seed-native.test.mjs
```

The tests create and delete only disposable local resources. They do not test
the hosted direct TLS connection, prove an Admin process restart or the
operator's quiescence attestation, or integrate this seed with the full
`qualification-load.mjs` fixture. The two-project sustained workload, stock
cost comparison, isolation, metrics, outage and cleanup evidence remain open.
