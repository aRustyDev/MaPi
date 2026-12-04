// Scope comes only from operator-provisioned service configuration, never HTTP.
export function parseTenantMap(raw) {
  if (typeof raw !== 'string' || raw.length > 2048) return null;
  try {
    const rows = JSON.parse(raw);
    if (!Array.isArray(rows) || rows.length !== 2) return null;
    if (!rows.every(row => row && typeof row === 'object' && !Array.isArray(row) &&
      Object.keys(row).length === 2 && typeof row.projectId === 'string' && /^proj_[A-Za-z0-9_-]{1,120}$/.test(row.projectId) &&
      typeof row.tenantId === 'string' && /^[A-Za-z0-9_-]{1,128}$/.test(row.tenantId))) return null;
    if (rows[0].projectId === rows[1].projectId) return null;
    return rows;
  } catch { return null; }
}
export function resolveTenant(raw, projectId) {
  const rows = parseTenantMap(raw);
  return rows?.find(row => row.projectId === projectId) ?? null;
}
