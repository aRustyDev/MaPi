# Scoped permission contract fixture

A consumer supplies a verified, trusted tenant and project, principal, action,
and resource to `check`. A backend returns `allow`, `deny`, `unavailable`, or
`unsupported`; only `allow` authorizes an operation. An unavailable backend or
unsupported operation must fail closed. The caller must not accept tenant or
project identity from an untrusted request without verification. An acknowledged
revocation must be visible to the next check. This fixture does not establish
commit-time authorization for a separate target owner.

`permission-fixtures.mjs` contains portable synthetic scenarios and
`test-permission-contract.mjs` exercises them with an in-memory test double. The
Keto workstream maintains the contract and fixtures; consumers can run the same
scenarios against their adapter. The PoC's Keto `File`/`User` policy is a local
mapping example, not a tenant or project isolation implementation. Hosted Admin
qualification and mapping a verified scope to Keto resources remain open.
