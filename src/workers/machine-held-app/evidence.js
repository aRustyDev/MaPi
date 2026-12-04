const origins = ['https://a.machine-stage.invalid', 'https://b.machine-stage.invalid'];

// Configuration is protected, independently reviewed operator input, never RPC input.
export function evidenceScope(raw) {
  if (typeof raw !== 'string' || raw.length > 2048) return null;
  try {
    const rows = JSON.parse(raw);
    if (!Array.isArray(rows) || rows.length !== 2) return null;
    if (!rows.every((row, i) => row && typeof row === 'object' && !Array.isArray(row) &&
      Object.keys(row).length === 3 && row.origin === origins[i] &&
      typeof row.projectId === 'string' && /^proj_[A-Za-z0-9_-]{1,120}$/.test(row.projectId) &&
      typeof row.objectName === 'string' && /^(application|project:[0-9a-f-]{36})$/.test(row.objectName))) return null;
    if (rows[0].projectId === rows[1].projectId || rows[0].objectName === rows[1].objectName) return null;
    return rows;
  } catch { return null; }
}

export async function readEvidence(env, projectId) {
  const scope = evidenceScope(env.MAPI_MACHINE_EVIDENCE_SCOPE);
  const row = scope?.find(item => item.projectId === projectId);
  if (!row) throw new Error('Machine evidence unavailable');
  const registryObject = env.PROJECT_REGISTRY.getByName('projects');
  const route = await registryObject.resolveMachine(row.origin);
  if (!route || route.state !== 'active' || route.origin !== row.origin ||
      route.project_id !== row.projectId || route.object_name !== row.objectName) {
    throw new Error('Machine evidence unavailable');
  }
  const registry = await registryObject.machineEvidence();
  const owner = await env.NEXTGEN_APPLICATION.getByName(row.objectName).machineEvidence(row.projectId, row.origin);
  return { registry, owner };
}
