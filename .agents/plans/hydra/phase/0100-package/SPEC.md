# A · Build and candidate provenance · Specification

App bootstrap reuses app module bytes with its own config and no issuer binding. [Build checkpoint](../../../../../docs/src/reports/hydra-mvp-build.md)

| Stage | Observable acceptance |
| --- | --- |
| [H01](prompts/goal-01-issuer-build.md) | Both clean archives must produce the recorded pre-optimization hash and the packaged issuer Wasm hash. Link ABI/import checks and a workerd smoke to the matching bytes. Record shared host and caches as the reproducibility boundary. |
| [H02](prompts/goal-02-service-pair-package.md) | Match baseline, Wasm, login asset and every upload module for issuer, app and bootstrap across both builds. Each uncompressed upload must be below 56,320 KiB. Verify raw/gzip measurements, config hashes and retained packet accessibility. Record same-host caches, supplied issuer, copied configs and normalized timestamps. |

Use the failure criteria and stop point in each stage. Preserve the [shared invariants](../../SPEC.md) and [trust boundaries](../../refs/boundaries.md).
