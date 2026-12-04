// The two reads run synchronously in one owner turn. This only identifies an
// administrator accepted by the existing list-admins policy; it is not an
// authorization decision for Talos lifecycle operations.
export function adminSessionIdentity(route, cookie, read) {
  if (typeof cookie !== 'string' || !cookie || cookie.length > 8192 || /[\r\n]/.test(cookie)) return null;
  const project = encodeURIComponent(route.projectId);
  const request = path => ({ method: 'GET', url: new URL(path, route.origin).toString(),
    headers: { cookie: [cookie] }, body: '', peer: '127.0.0.1' });
  const session = read(request(`/api/v1/sessions/me?project_id=${project}`));
  if (session?.status !== 200 || typeof session.body !== 'string') return null;
  let principal;
  try { principal = JSON.parse(new TextDecoder().decode(Uint8Array.fromBase64(session.body))).user_id; }
  catch { return null; }
  if (typeof principal !== 'string' || !/^user_[A-Za-z0-9_-]{1,128}$/.test(principal)) return null;
  const admins = read(request(`/api/v1/projects/${project}/admins`));
  return admins?.status === 200 ? { projectId: route.projectId, principalId: principal } : null;
}
