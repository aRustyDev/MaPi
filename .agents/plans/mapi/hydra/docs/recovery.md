# Hydra acknowledgment, recovery and rollback

## Acknowledgment classes

| Response | Authoritative state | Proposed loss and recovery contract |
| --- | --- | --- |
| Released code or refresh token response | Hydra PostgreSQL commit and receipt plus live session-admission and release epoch in the Durable Object | Reset with intact stores reconciles the committed outcome and avoids a second mint. After a primary loss, a credential whose outcome is unknown remains fenced pending reconciliation. A client may need to authenticate again. |
| Successful logout or revocation | Session deletion/transition at the selected authority, the closed fence, and tracked scoped cleanup with retained attempt receipts | Target zero resurrection of acknowledged revocations for admitted MaPi paths in the defined restore domain. An independent record of closed authority and complete settlement or explicit denial must back a claim. Offline self-contained tokens expire under their separately approved horizon. |
| Operator acknowledgment or staged client write | Independent inventory or journal may record intent, while PostgreSQL stores the applied result and any proof of settlement | An accepted intent alone keeps its case pending. No repeated blind mutation after an unknown write. Hash-only secrets need controlled reissue. Keep working controls scoped to authorized projects and source versions. |

Zero resurrection is a proposed safety objective. The release packet records the exact failure boundary, the approved RPO for each class, and the measured RTO from entering unavailable/recovering state to completed verification and controlled availability. Existing issue #170 owns the isolated production recovery evidence and operator sign-off. Sign-in availability, offline verifier exposure, and coordinated loss of independent recovery state each get a distinct disposition.

## Restore a post-backup revocation

1. Hold an isolated project with a confirmed pre-revoke backup and a neighboring project used as an unaffected control. Issue a synthetic grant, acknowledge a later sign-out or grant revocation, and capture the live response and non-secret project/grant/epoch receipt in an independent test driver. Capture the independently held state needed to reconcile the revoke.
2. Fence the affected project and route, isolate or replace the relevant primary under the declared failure model, then restore the older backup. Reconcile grant and client inventory, custody, replay records, writer admission, and downstream RP state against the verified independent authorities and their checkpoints. Keep an unresolved commit or missing authority fenced.
3. Verify the receipt and scope, ensure the old session cannot mint or pass online validation, verify the neighboring grant and project, and test a failure or restart during reconstruction. Record versions and approved RPO/RTO, plus the exact measured time. Repeat the branch where a receipt or authority is absent and prove reopening stays denied.
4. Record which offline clients can still validate JWTs before their approved expiry. Exclude unavailable downstream RP evidence from any broader claim. A staging simulation and a real production-independent rehearsal use different evidence labels.

## Single authority during transition

Preserve the issuer URL and stable discovery intent. Freeze new issuance in the affected cohort at transition. Drain or reconcile admitted grants and buffered responses, verify old and new client/key/refresh behavior, then change issuer authority once. Maintain an explicit key overlap window for ordinary rotation. Reversal first re-fences, accounts for every write and old credential, and proves the selected rollback candidate can safely interpret or invalidate them. Switching traffic back to stale grant or revocation state fails the gate. A release packet and completed staging rehearsal are review inputs for the separate live decision.

[Staging rollback](existing-work.md#issue-135) · [Independent recovery rehearsal](existing-work.md#issue-170) · [Independent custody inputs](assessment.md#e-11) · [Issuer handoff](github-issues.md#w-004)
