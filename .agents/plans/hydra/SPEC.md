# Hydra execution specification

## Runtime and data

The project registry resolves the canonical HTTPS origin plus `/oauth/{projectId}` and current owner generation. The public app owns routing, browser login, consent and operator scope. A private `HydraIssuer` service passes allowlisted operations to one SQLite Durable Object per full issuer URL. Its `HydraSessionAuthority` service reads current Nextgen session and ownership data through the app. Hydra owns OAuth clients, keys, flows, grant/token state and release receipts. [Implementation plan](../mapi/hydra/phase/02-mvp/sqlite-issuer.md) · [Boundaries](refs/boundaries.md)

## Invariants

- Register exact redirect and require S256. Commit code, PKCE state and grant/session binding before releasing the authorization redirect.
- Commit mint mutation and exact receipt in the same synchronous issuer transaction. At release verify the live Nextgen authority, matching response and active issuer grant epoch. Unknown authority or receipt fails closed. A confirmed closed fence yields token-free `invalid_grant` where specified.
- Strict refresh has zero grace and at most one release for a raced refresh input. Replay can close the grant before that attempt releases. Keep neighboring grants usable after exact-grant revocation; managed logout acts on its bound session. Reconcile uncertain attempts by original receipt.
- Startup validates schema and issuer identity before recovery effects. An unproven existing namespace remains pending. Provider provenance and a reviewed creation or drain path govern the fresh assertion.
- An online bearer decision requires validated signing key, claims, stored requester/grant, matching live receipt and session fence. Offline JWT verification has a bounded expiration horizon. Advertise only approved, qualified behavior.

## Evidence levels

| Level | Establishes |
| --- | --- |
| Pinned source and reproducible build | Inputs, build tools, modules and uncompressed package size |
| Local exact workerd | Behavior for that topology, config and fixture. Describe injected schedules explicitly. |
| Provider API and served asset | Active deployment, bytes, binding and resource identities, and sampled asset/route behavior |
| Hosted synthetic journey | Observable behavior for the selected exact candidate, cohort and approved test |
| Independent recovery rehearsal | Behavior under the declared loss, verified independent evidence, and measured continuity |

Transport sealed candidate and artifact digests across stages. Preserve stable issuer segmentation, private boundaries, and schema history. Record any change in an output fingerprint and re-evaluate affected results. [Public compatibility matrix](../mapi/hydra/docs/source-spec.md) · [Recovery](../mapi/hydra/docs/recovery.md)
