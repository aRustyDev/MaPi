# Cloudflare references

The selected package uses the repository-pinned Wrangler and workerd, explicit `--env staging`, and the reviewed no-bundle config. The 55 MiB threshold is a MaPi release budget. Keep it separate from the provider's current plan limits. [Worker limits](https://developers.cloudflare.com/workers/platform/limits/) · [Package receipt](../../../../docs/src/reports/hydra-staging-prebuilt-review.json)

| Topic | Application |
| --- | --- |
| [Service bindings](https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/) | App bootstrap establishes the Nextgen service target before a reciprocal issuer binding. Verify named entrypoints and rebind the final app only in the authorized sequence. |
| [Durable Object class migrations](https://developers.cloudflare.com/durable-objects/reference/durable-object-class-migrations-legacy/) | The reviewed candidate uses `new_sqlite_classes`. Keep class creation distinct from explicit rename, transfer and deletion. Review actual namespace lifecycle and migration evidence. |
| [Durable Object code updates](https://developers.cloudflare.com/durable-objects/deployments/durable-objects-code-updates/) | Active objects can continue on earlier code under deferred updates. Review prior versions' ability to write, verified drain or safe creation before admitting. |
| [Namespace inventory API](https://developers.cloudflare.com/api/resources/durable_objects/subresources/namespaces/methods/list/) | Use complete paginated read-only inventory and compare namespace, class, owner and backend. Treat history separately. |
| [Account audit logs](https://developers.cloudflare.com/fundamentals/account/account-security/audit-logs/) | Capture bounded provider searches with exact filters and the retention/coverage scope. Names alone cannot prove namespace lineage. |
| [Deployment management](https://developers.cloudflare.com/workers/versions-and-deployments/deployment-management/) | Separate version upload, active deployment percentage and served propagation. Check exact bytes, effective bindings and served asset independently. |
| [Workers secrets](https://developers.cloudflare.com/workers/configuration/secrets/) | Use protected environment secrets. Provider version metadata can support secret-name presence. |
| [OpenID Foundation OP conformance](https://openid.net/certification/connect_op_testing/) | Freeze the approved suite and profile before recording hosted conformance acceptance. |
