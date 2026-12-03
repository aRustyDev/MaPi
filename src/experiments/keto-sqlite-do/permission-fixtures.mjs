// Backend-neutral scenarios. The caller supplies a trusted tenant/project scope.
export const scope = { tenant: 'tenant-a', project: 'project-a' };
export const principal = 'alice';
export const resource = 'document-1';
export const action = 'read';
export const permissionCases = [
  { name: 'same scope grant', scope, principal, resource, action, grants: [scope], outcome: 'allow' },
  { name: 'no grant', scope, principal, resource, action, grants: [], outcome: 'deny' },
  { name: 'other tenant', scope: { ...scope, tenant: 'tenant-b' }, principal, resource, action, grants: [scope], outcome: 'deny' },
  { name: 'other project', scope: { ...scope, project: 'project-b' }, principal, resource, action, grants: [scope], outcome: 'deny' },
  { name: 'other action', scope, principal, resource, action: 'write', grants: [scope], outcome: 'deny' },
  { name: 'other resource', scope, principal, resource: 'document-2', action, grants: [scope], outcome: 'deny' },
  { name: 'backend unavailable', scope, principal, resource, action, grants: [scope], unavailable: true, outcome: 'unavailable' },
  { name: 'unsupported operation', scope, principal, resource, action: 'unknown', grants: [scope], outcome: 'unsupported' },
];
