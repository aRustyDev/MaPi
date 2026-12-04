# Hydra credentials and operation scope

This is a profile inventory. Use the current staging runbook and protected secret workflow to obtain specific identities and references. Access to a profile does not authorize its use outside the named operation. [Repository planning instructions](../mapi/AGENTS.md) · [Staging review](../../../docs/src/reports/hydra-staging-review-local.md)

| Operation | Profile and least privilege | Where used |
| --- | --- | --- |
| Local build, dry run, workerd | Pinned local toolchain with temporary synthetic secrets; no Cloudflare account token required for local runtime | H01–H09, H16 |
| Read deployment, version, route, namespace | Isolated account read profile with required Workers and Durable Object visibility; `CLOUDFLARE_API_TOKEN` through protected workflow | H11, H12, H13, H17 verification |
| Read bounded account audit history | Profile with Audit Logs Read for the intended account. The staging record identifies a protected account-owned token workflow. | H11 |
| Isolated staging deployment | Separately scoped deployer/profile with Workers write rights, recorded account and explicit `--config` and `--env staging` | H12 and approved H17 replacement |
| Staging app secrets | `MAPI_MASTER_KEY`, `MAPI_OPERATOR_TOKEN` from the protected staging item and file workflow | H12 app config, H13/H17 scoped synthetic provisioning |
| Staging issuer secrets | Distinct `HYDRA_SYSTEM_SECRET`, `HYDRA_COOKIE_SECRET` from the protected staging workflow | H12 issuer config |
| Relying party | Protected synthetic user JSON and confined confidential client credentials for the registered callback | H13, H17 |
| Incidents and recovery | Named environment-specific operators and independently administered custody and observations | H19–H21 |

Confirm account/Worker/env, scope and retention before running the operation. Use redacted provider IDs in public evidence and keep exact IDs in the protected receipt. Keep tokens, passwords, key material, cookies, OAuth challenges and raw provider payloads out of command arguments, transcripts, downloads and reports. Verify secret names and custody through the workflow and secret values only inside the protected operation.

Authorization to expose a public synthetic app applies to the selected cohort and does not establish namespace freshness, acceptance of the issuer or permission to move a live writer. Synthetic project/client writes, load, provider fault injection, instance replacement, credential retirement, and independent restore follow their respective runbooks and authorized targets. Production singleton movement, rollback and reopening have separate application-owner gates. [Staging RP prerequisites](../../../docs/src/reports/hydra-hosted-rp-readiness.md) · [Recovery contract](../mapi/hydra/docs/recovery.md)
