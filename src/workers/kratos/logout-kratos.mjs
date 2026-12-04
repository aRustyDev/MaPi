// The service and base URL must be selected by trusted project routing.
// Never forward a returned logout URL to another origin.
export function kratosBrowserCleanup(service, baseURL) {
  const base = new URL(baseURL);
  return async (_scope, cookie, sessionId) => {
    const request = path => service.fetch(new Request(new URL(path, base), { headers: { cookie, accept: 'application/json', 'cache-control': 'no-store' }, redirect: 'manual' }));
    const whoami = await request('/sessions/whoami');
    if (whoami.status === 401) return true;
    if (!whoami.ok) return false;
    const session = await whoami.json();
    if (session.active !== true || session.id !== sessionId) return false;
    const flow = await request('/self-service/logout/browser');
    if (!flow.ok) return false;
    const { logout_token: token } = await flow.json();
    if (typeof token !== 'string' || !token) return false;
    const endpoint = new URL('/self-service/logout', base);
    endpoint.searchParams.set('token', token);
    const result = await request(endpoint);
    if (!result.ok && result.status !== 303) return false;
    const after = await request('/sessions/whoami');
    return after.status === 401;
  };
}
