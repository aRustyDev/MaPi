// Identical to ../machine-fixture/policy.keto.ts; verified in the local test.
export default "import { Namespace, Context } from \"@ory/keto-namespace-types\"\nclass User implements Namespace {}\nclass Project implements Namespace {\n  related: { readers: User[] }\n  permits = { read: (ctx: Context): boolean => this.related.readers.includes(ctx.subject) }\n}\n";
