// Close the grant fence before deleting the authoritative session. The cookie
// and CSRF value remain transient and are never sent to the Hydra service.
function sameSecret(left, right) {
  if (typeof left !== "string" || typeof right !== "string" || !left || left.length !== right.length) return false;
  let difference = 0;
  for (let i = 0; i < left.length; i++) difference |= left.charCodeAt(i) ^ right.charCodeAt(i);
  return difference === 0;
}

export async function revokeHydraSession(env, owner, route, cookie, csrfToken) {
  const issuer = `${route.origin}/oauth/${route.projectId}`;
  if (env.HYDRA_ISSUER !== issuer || !env.HYDRA_ISSUER_WORKER) return { status: 503, headers: {} };
  try {
    const session = await owner.session(cookie, "read", "", route);
    const csrf = await owner.session(cookie, "csrf", "", route);
    if (session.status !== 200 || session.data?.project_id !== route.projectId ||
        typeof session.data?.user_id !== "string" || typeof session.data?.session_id !== "string" ||
        csrf.status !== 200 || !sameSecret(csrfToken, csrf.data?.csrf_token)) return { status: 403, headers: {} };
    const epoch = await env.HYDRA_ISSUER_WORKER.closeSession({
      issuer, projectId: route.projectId, userId: session.data.user_id, sessionId: session.data.session_id,
    });
    if (!Number.isSafeInteger(epoch) || epoch < 1) return { status: 503, headers: {} };
    return await owner.session(cookie, "logout", csrfToken, route);
  } catch {
    return { status: 503, headers: {} };
  }
}
