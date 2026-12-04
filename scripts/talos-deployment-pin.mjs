// Compare a reviewed qualification pin with fresh authoritative metadata. This
// comparison cannot authenticate the supplied records or establish #198 passed.
const roles = ['app', 'hold', 'talos', 'talosControl', 'keto', 'tenant', 'outage'];
const names = ['mapi-machine-held-private-staging','mapi-machine-hold-private-staging','mapi-talos-staging','mapi-talos-machine-held-control-private-staging','mapi-keto-machine-held-private-staging','mapi-machine-tenant-held-private-staging','mapi-machine-outage-private-staging'];
export const namespaceOwnerRoles = Object.freeze({
  appOwner: 'app', appRegistry: 'app', githubPing: 'app',
  hold: 'hold', keto: 'keto', talos: 'talos', outage: 'outage',
});
const namespaceRoles = Object.keys(namespaceOwnerRoles);
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const hash = /^[0-9a-f]{64}$/i;
const etag = /^[\x21-\x7e]{1,256}$/;
const dense = a => Array.isArray(a) && Array.from({length:a.length}, (_, i) => Object.hasOwn(a, i)).every(Boolean);
const account = /^[0-9a-f]{32}$/i;
const projects = /^proj_[A-Za-z0-9_-]{1,120}$/;
const equal = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const matches = (pattern, value) => typeof value === 'string' && pattern.test(value);
export function normalizeDeployment(record) {
  if (!record || !matches(account, record.accountId) || !dense(record.projects) || record.projects.length !== 2 || record.projects.some(x => !matches(projects, x)) || record.projects[0] === record.projects[1] || !dense(record.workers) || record.workers.length !== roles.length) throw Error('Invalid deployment pin');
  const workers = record.workers.map((w,i) => {
    if (!w || w.role !== roles[i] || w.name !== names[i] || !matches(uuid, w.deploymentId) || !matches(uuid, w.versionId) || !matches(etag, w.etag) || w.traffic !== 100) throw Error('Invalid deployment pin');
    return {role:w.role,name:w.name,deploymentId:w.deploymentId,versionId:w.versionId,etag:w.etag,traffic:w.traffic};
  });
  const ns = record.namespaces;
  if (!ns || typeof ns !== 'object' || Array.isArray(ns) || Object.keys(ns).length !== namespaceRoles.length || namespaceRoles.some(role => !Object.hasOwn(ns, role) || !matches(account, ns[role])) || new Set(namespaceRoles.map(role => ns[role].toLowerCase())).size !== namespaceRoles.length) throw Error('Invalid namespace pin');
  const namespaces = Object.fromEntries(namespaceRoles.map(role => [role, ns[role]]));
  if (!matches(hash, record.bindingsSha256) || !matches(hash, record.scopeSha256)) throw Error('Invalid configuration pin');
  return {accountId:record.accountId,projects:record.projects,workers,namespaces,bindingsSha256:record.bindingsSha256,scopeSha256:record.scopeSha256};
}
export function verifyDeploymentPin(qualified, live) {
  if (qualified?.issue !== 198 || qualified?.passed !== true || !matches(hash, qualified.evidenceSha256)) throw Error('Qualified evidence required');
  if (!equal(normalizeDeployment(qualified.deployment), normalizeDeployment(live))) throw Error('Qualified deployment mismatch');
  return true;
}
