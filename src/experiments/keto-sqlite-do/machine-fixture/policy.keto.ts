import { Namespace, Context } from "@ory/keto-namespace-types"
class User implements Namespace {}
class Project implements Namespace {
  related: { readers: User[] }
  permits = { read: (ctx: Context): boolean => this.related.readers.includes(ctx.subject) }
}
