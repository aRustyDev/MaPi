const encoder = new TextEncoder();
function valid(value) {
  return typeof value === 'string' && value.length > 0 && value.isWellFormed() && encoder.encode(value).length <= 128;
}
// The allowlist is deployment-owned, not supplied by the requesting client.
export function fixtures(raw) {
  let rows;
  try { rows = JSON.parse(raw); } catch { return null; }
  if (!Array.isArray(rows) || rows.length > 16) return null;
  const seen = new Set();
  for (const row of rows) {
    if (!row || typeof row !== 'object' || Array.isArray(row) ||
        Object.keys(row).sort().join(',') !== 'principalId,projectId,tenantId' ||
        !valid(row.tenantId) || !valid(row.projectId) || !/^proj_[A-Za-z0-9_-]+$/.test(row.projectId) || !valid(row.principalId)) return null;
    const key = JSON.stringify([row.tenantId, row.projectId, row.principalId]);
    if (seen.has(key)) return null;
    seen.add(key);
  }
  return rows;
}
export function validDecisionInput(input, rows) {
  return !!rows && !!input && valid(input.tenantId) && valid(input.projectId) && valid(input.principalId) &&
    input.action === 'project.read' && input.resourceType === 'project' && input.resourceId === input.projectId &&
    rows.some(row => row.tenantId === input.tenantId && row.projectId === input.projectId);
}
