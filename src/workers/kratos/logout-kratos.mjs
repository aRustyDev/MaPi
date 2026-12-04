// Services and origins come from trusted project routing and the same database.
export function kratosBrowserCleanup(service, baseURL, adminService, adminURL) {
  const base = new URL(baseURL), admin = new URL(adminURL);
  return async (_scope, cookie, sessionId) => {
    const request = path => service.fetch(new Request(new URL(path, base), { headers: { cookie, accept: 'application/json', 'cache-control': 'no-store' }, redirect: 'manual' }));
    const inactive = async () => {
      const url = new URL('/sessions/' + encodeURIComponent(sessionId), admin);
      const response = await adminService.fetch(new Request(url, {headers:{accept:'application/json', 'cache-control':'no-store'}, redirect:'manual'}));
      if (response.status === 404) return true;
      if (!response.ok) return false;
      const session = await response.json();
      return session.id === sessionId && session.active === false;
    };
    if (await inactive()) return true;
    const whoami = await request('/sessions/whoami');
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
    if (result.status !== 204) return false;
    return inactive();
  };
}

// A stock 204 confirms this exact browser logout. Without private Admin reads,
// an ambiguous submission stays pending for reconciliation.
export function kratosBrowserReceiptCleanup(service, baseURL) {
  const base = new URL(baseURL);
  return async (_scope, cookie, sessionId) => {
    const request = path => service.fetch(new Request(new URL(path, base), {headers:{cookie, accept:'application/json', 'cache-control':'no-store'}, redirect:'manual'}));
    const whoami = await request('/sessions/whoami');
    if (!whoami.ok) return false;
    const session = await whoami.json();
    if (session.active !== true || session.id !== sessionId) return false;
    const flow = await request('/self-service/logout/browser');
    if (!flow.ok) return false;
    const {logout_token: token} = await flow.json();
    if (typeof token !== 'string' || !token) return false;
    const endpoint = new URL('/self-service/logout', base);
    endpoint.searchParams.set('token', token);
    return (await request(endpoint)).status === 204;
  };
}
