# Keto integrated private Admin functional gate

## Candidate checkpoint

Sol coordinates the gate after A3, B3 and C3. The exact product source is the independently reviewed #493 merge `497b933f4698d5d3861af881ba645e2a8594ddb6` in candidate branch `codex/keto-a3-497b933`. The product Woven fixture uses private service bindings and scoped synthetic password sessions. The integrated run declares Alpha and Beta project owners before exercising normal routes. Neither production traffic nor load qualification is in scope.

| Identity | Value |
| --- | --- |
| Ordinary Admin owner | `062407ad-6349-4f7c-972b-cad1b0311bfa`, split staging config |
| Ordinary evaluator | `168fc83d-7646-48b3-a73a-5a784151593d`, pinned evaluator staging config |
| Ordinary control | `b4ed5144-2f22-4e61-a422-c33b1850f147`, internal Admin control config |
| Split owner and evaluator Wasm SHA-256 | `14ab6b0b220cdf27cab8e29a8d126f65eb248515e74d56a02b9de426e0db2cbd` and `dcd6b424ed739b256dbf63c588d11f2ba132ab5b8613bb780d657246e0526daf` |
| Built-in mutation and list policy SHA-256 | `3637bdb60879e1a284087a7708399f580b6ca4b84dc9b445ef3158e35d69ca0d` and `5438a62bc285a1d02f2a1fcebe4bdb4dbb1bd20bffe37e5aead7e1b882b932f2` |
| SQLite bindings and schema | Application and registry in the private owner. Checked-in migration tags v1 and v2. Owner schema target 2. Direct deployed receipt/cursor schema readback remains unavailable. |

**Integrated gate blocked.** Remaining B3 lifecycle and receipt observations and C3 fixture controls prevent the assembled functional run from starting. Entries below record stage evidence and the remaining same-deployment checks. D3 remains gated.

| Route or control | Stage observation | Same-deployment disposition |
| --- | --- | --- |
| Grant create by password session and acknowledged revoke | A3's held write returned 404 after revoke. The target retained zero assignments and success audits, with one delegate revoke audit. The first fresh delegated list returned 404 and the session still opened the app. | Carry into the two-tenant matrix and check restart freshness. |
| Cookie CSRF for create and delete | Missing and invalid CSRF returned 403. The delete audit was unchanged until the authorized delete. | Direct denied-create effects remain open. |
| Keyed create and delete | The refreshed B3 relay issued a signed preflight continuation. Immediate retries returned the original results, one success audit per known grant and the expected active roster membership. Identifier responses remained empty HTTP 202. | Verify lost reply, acknowledged owner restart, exact effect and terminal receipt counts, and rollback. |
| Admin list by password session | C3 recorded ordered pages and scoped HTTP 404 with zero rows. A separate Beta viewer-only session received HTTP 200, zero rows and no continuation after both synthetic Admin grants were removed. | Verify the declared overlapping membership and independent point control in the assembled run. |
| List continuation | C3 observed 409, zero rows and the typed restart after grant and revert when using a new relay after split activation. Earlier windows returned native-format continuations. | Verify the scoped policy-revision restart on the assembled deployment. |
| Storage and evaluator unavailability | Local fixtures cover separate checks. | Obtain isolated, same-candidate hosted controls before asserting zero writes and rows. |


[A3 scoped owner](keto-a3-497b933.md#hosted-result) · [B3 receipts](keto-b3-497b933.md) · [C3 lists](keto-c3-497b933.md)
