// The primary scope and its listen ports are already persisted in Stage A.
const primary = Object.freeze({
  scope: Object.freeze({
    origin: 'https://localhost:18476', projectId: 'proj_mapi_synthetic_143',
    objectName: 'mapi-synthetic-143', orgId: 'org-mapi-synthetic-143',
    database: 'kratos-staging-synthetic-143', schemaId: 'default', schemaVersion: 1, generation: 1,
  }),
  guard: 'dedicated-kratos-stage-a-143',
  ownerRole: 'mapi_kratos_owner_143',
  ports: Object.freeze({ browser: 18788, bootstrap: 18789, revoke: 18790, stockAdmin: 18791, stockPublic: 18792 }),
});

const secondary = Object.freeze({
  scope: Object.freeze({
    origin: 'https://kratos-secondary.localhost:18477', projectId: 'proj_mapi_synthetic_143_secondary',
    objectName: 'mapi-synthetic-143-secondary', orgId: 'org-mapi-synthetic-143-secondary',
    database: 'kratos-staging-synthetic-143-secondary', schemaId: 'default', schemaVersion: 1, generation: 1,
  }),
  guard: 'dedicated-kratos-stage-a-143-secondary',
  ownerRole: 'mapi_kratos_owner_143_secondary',
  dedicatedDatabase: 'mapi_kratos_staging_secondary',
  ports: Object.freeze({ browser: 18793, bootstrap: 18794, revoke: 18795, stockAdmin: 18796, stockPublic: 18797 }),
});

export function stageALane(name = 'primary') {
  if (name === 'primary') return primary;
  if (name === 'secondary') return secondary;
  throw new Error('Unsupported synthetic Stage A lane');
}

export function loopbackOrigin(port) {
  return 'http://127.0.0.1:' + port;
}
