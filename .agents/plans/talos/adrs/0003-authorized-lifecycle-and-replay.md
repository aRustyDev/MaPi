# Talos ADR 0003 · Scoped Admin grants and replay-safe key lifecycle

**Decision scope** · Selected for the private issued-key profile.

Bind issue, rotate, revoke and rotation-receipt lookup to the authenticated Nextgen Admin session subject and a dedicated same-project Keto grant. Check CSRF on writes. Ordinary Admin-list permission grants no lifecycle authority. MaPi Owner prepares the operation with its principal, action, digest and nonce. After an ambiguous reply, settle the original intent against Authority’s receipt. [Owner decision on lifecycle grants](https://github.com/aRustyDev/MaPi/issues/145#issuecomment-7402681393) · [Admin contract](../../../../docs/src/talos/workers/admin.md#service-binding-api-and-expected-callers)

The project DO commits the lifecycle effect and receipt together. Issue or rotate can return plaintext once in the original successful response. Authorized issue replay returns the original ID and Location as metadata. Competing rotations yield one successor with zero overlap. An uncertain rotation can recover a redacted disposition scoped to the initiating principal. Losing the fresh response requires re-keying if the caller needs a usable secret. [W-002 specification](../phase/0002-lifecycle-replay/SPEC.md) · [Hosted response-loss evidence](../refs/mvp-evidence.md)
