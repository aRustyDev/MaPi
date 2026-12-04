function policy(permit, relation) {
  return `import { Namespace, SubjectSet, Context } from "@ory/keto-namespace-types"
class User implements Namespace {}
class Team implements Namespace { related: { members: User[] } }
class Project implements Namespace {
 related: { ${relation}: (User | SubjectSet<Team, "members">)[] }
 permits = { ${permit}: (ctx: Context): boolean => this.related.${relation}.includes(ctx.subject) }
}`;
}
const adminPolicy = policy('admin', 'admins');
const listPolicy = policy('viewer', 'viewers');

export function decisionPolicy(action) {
  return action === 'list' ? listPolicy : adminPolicy;
}
