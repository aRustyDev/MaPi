# Talos credentials and authority

Resolve credentials just in time from the repository's documented workflow and an account/profile explicitly approved for the stage. The actual vault references, secret values and selected Cloudflare account identifiers belong in protected operator state. This planning export contains role names and access boundaries.

| Operation | Profile or credential | Scope and verification |
| --- | --- | --- |
| Local build and synthetic harness | No hosted credential. Use disposable local fixture data and the pinned toolchain. | Local native/workerd storage and loopback only. Inspect test target and environment before start. |
| Repository and private issue review | Existing GitHub login for authorized repository reads. Public OWNER comment verification is the verifier’s unauthenticated canonical GitHub request. | Authenticate the canonical issue, closed-completed state and matching comment. |
| Cloudflare inventory and analytics | Approved account-scoped read-only inventory credential, provided to the documented process as `CLOUDFLARE_API_TOKEN`. | Confirm target account, exact versions and namespaces. Authorize analytics separately if the profile does not include it. |
| Deploy private staging | Approved scoped Wrangler profile or deploy credential with the minimum necessary rights. | Review source, exactly named target, migrations, binding graph and private routes. Confirm the allowed mutation window. |
| Exercise two-project private staging | Protected scoped relay gates, synthetic credentials and separately scoped lifecycle/permission fixture grants. | Local-only endpoints in the runbook. Use dedicated Admin lifecycle authorization and an independent synthetic Ping signing secret for project A. |
| Post a public qualification commitment | Explicit authorization for this destination and artifact. Canonical GitHub OWNER identity for the required comment. | Publish the approved digest and agreed summary only. Authenticate the exact raw-file digest and selected OWNER comment. A private run approval supplies no publication permission. |
| Reconcile, revoke and clear fixtures | Same authenticated exact deployment, protected journal and approved lifecycle/control scope. | Reuse the pinned control inputs. Halt on uncertainty about authority or target. Verify retirement and access cleanup. |
| Replacement-primary drill or cutover | Named recovery and release operators with separate writer and control authority. | Use the approved isolated fault model and off-primary backup/log/key credentials. Public traffic or production data changes need their own authority. |

## Protected material and action gates

- Credential source instructions should use a protected channel. Keep actual values out of console arguments, prompts, stdout, logs, shared files and GitHub. Use the repository's approved runtime injection mechanism. Use mode-0700 directories and mode-0600 regular files where the fixture specifies them.
- Treat each local run, hosted fixture change, inventory read, deploy, public post and release decision according to its authorized scope. Investigate missing scope read-only. Return HOLD when an approval, pin or access prerequisite is missing.
- A pending timing-build OWNER publication holds hosted load. The reviewer may compare existing records and prepare the private handoff while local load and offline observer preparation proceed. A staging permission rejection holds the affected action. Keep legitimate existing evidence and ask the owner for the required access or permission. Follow the same approved verification path once it is available.

[Held app runbook](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/src/workers/machine-held-app/INTEGRATED.md) · [Private held load runbook](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/src/workers/machine-held-app/LOAD.md) · [Talos recovery protocol](https://github.com/aRustyDev/MaPi/blob/a96b87ca140c94911a764d72041d80c1b0745ff6/.agents/plans/mapi/talos/docs/recovery.md)
