import { toHex } from './hex.mjs';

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

let listDigest;
export function listPolicyDigest() {
  listDigest ??= crypto.subtle.digest('SHA-256', new TextEncoder().encode(listPolicy))
    .then(digest => toHex(new Uint8Array(digest)));
  return listDigest;
}
export function decisionPolicy(action) {
  return action === 'list' ? listPolicy : adminPolicy;
}
