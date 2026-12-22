// Private issuer orchestration. Dependencies must address the same issuer DO;
// callers must never expose this function or its trusted context directly.
const invalid = () => ({ status: 400, headers: { "Content-Type": ["application/json"], "Cache-Control": ["no-store"] }, body: JSON.stringify({ error: "invalid_grant" }) });
const unavailable = () => ({ status: 503, headers: { "Content-Type": ["application/json"], "Cache-Control": ["no-store"] }, body: JSON.stringify({ error: "temporarily_unavailable" }) });
const validId = (v) => typeof v === "string" && v.length > 0 && v.length <= 2048 && !v.includes("\0");
function validPreflight(p) {
  return p?.ok === true && [p.grantId, p.clientId, p.subject].every(validId) &&
    ["authorization_code", "refresh_token"].includes(p.grantType) && (p.inactive === undefined || typeof p.inactive === "boolean");
}
function matches(issuer, p, g) {
  return g && g.issuer === issuer && g.clientId === p.clientId && g.subject === p.subject && g.userId === p.subject &&
    [g.projectId, g.sessionId].every(validId) && Number.isSafeInteger(g.routeGeneration) && g.routeGeneration > 0 &&
    Number.isSafeInteger(g.epoch) && g.epoch > 0;
}
function verifyIdentity(g) {
  return { issuer: g.issuer, projectId: g.projectId, userId: g.userId, sessionId: g.sessionId, routeGeneration: g.routeGeneration };
}
// A request-scoped observer may correlate the check with its own trace. Never
// forward grant/session identifiers, authority payloads or exception strings.
async function verified(deps, identity, phase) {
  let outcome;
  try {
    const status = await deps.verify(identity);
    outcome = ["active", "inactive", "unavailable"].includes(status) ? status : "invalid_reply";
  } catch { outcome = "exception"; }
  try {
    if (deps.observeAuthority) {
      Promise.resolve(deps.observeAuthority({ phase, outcome })).catch(() => {});
    }
  } catch { /* diagnostics must not change the release decision */ }
  return outcome === "active" || outcome === "inactive" ? outcome : "unavailable";
}
async function quarantine(deps, p) {
  try { return await deps.quarantineGrant({ grantId: p.grantId, clientId: p.clientId, subject: p.subject }) === true; }
  catch { return false; }
}
// `invoke` must settle only once the issuer's synchronous outer SQL transaction
// has committed or rolled back. It must buffer its response; this function is
// the only place allowed to return a successful token response to the caller.
export async function orchestrateToken({ issuer, request }, deps) {
  if (!validId(issuer) || !request || typeof request !== "object" || request.method !== "POST" ||
      request.path !== "/oauth2/token" || typeof request.body !== "string" || request.private === true ||
      !request.headers || typeof request.headers !== "object" || Array.isArray(request.headers)) return invalid();
  // Use the exact same private snapshot for preflight and mutation, even if a
  // caller changes its original request while authority verification awaits.
  // Whitelist fields so public input cannot set issuer, secrets, private mode,
  // or trusted fence context in the host's eventual reactor request.
  try { request = { method: "POST", path: "/oauth2/token", body: request.body,
    headers: structuredClone(request.headers), private: false }; } catch { return invalid(); }
  let p;
  try { p = await deps.preflight(structuredClone(request)); } catch { return unavailable(); }
  if (!validPreflight(p)) return invalid();
  let grant;
  const claimReuse = p.inactive && p.grantType === "refresh_token" && deps.claimRefreshReuse;
  try {
    if (claimReuse) {
      const key = Object.freeze({issuer, grantId: p.grantId, clientId: p.clientId, subject: p.subject});
      let result;
      try { result = await deps.claimRefreshReuse(key); }
      catch {
        return await deps.confirmRefreshClosure?.(key) === true ? invalid() : unavailable();
      }
      if (result?.state === "closed") return invalid();
      if (result?.state !== "claimed" || !matches(issuer, p, result.grant)) return unavailable();
      grant = result.grant;
    } else grant = await deps.lookupGrant(p.grantId);
  } catch { return unavailable(); }
  if (!matches(issuer, p, grant)) {
    if (p.inactive && !(await quarantine(deps, p))) return unavailable();
    return invalid();
  }
  const identity = verifyIdentity(grant);
  const initial = await verified(deps, identity, p.inactive ? "reuse" : "initial");
  if (p.inactive) {
    // An inactive credential represents reuse. Quarantine its exact grant even
    // if the live authority is unavailable; this also covers host uncertainty.
    if (!claimReuse && !(await quarantine(deps, p))) return unavailable();
    if (initial === "unavailable") return unavailable();
    if (initial !== "active") return invalid();
    const reusePermit = { grantId: p.grantId, clientId: p.clientId, subject: p.subject, epoch: grant.epoch };
    try { await deps.invoke(structuredClone(request), null, reusePermit); } catch { return unavailable(); }
    return invalid(); // never release any response on the reuse path
  }
  if (initial === "unavailable") return unavailable();
  if (initial !== "active") {
    if (!(await quarantine(deps, p))) return unavailable();
    return invalid();
  }
  let attempt;
  try {
    attempt = deps.attemptId();
    if (!validId(attempt)) return unavailable();
    if (!(await deps.reserve(p.grantId, attempt, p.grantType === "authorization_code" ? "code" : "refresh", grant.epoch))) return invalid();
  } catch { return unavailable(); }
  const fence = { ...identity, clientId: p.clientId, grantId: p.grantId, attemptId: attempt, epoch: grant.epoch,
    kind: p.grantType === "authorization_code" ? "code" : "refresh" };
  let response;
  try { response = structuredClone(await deps.invoke(structuredClone(request), fence)); }
  catch {
    // The host may have committed before losing the result. Do not cancel a
    // reserved attempt or retry; reconciliation must establish the outcome.
    await quarantine(deps, p);
    return unavailable();
  }
  let receipt;
  try { receipt = await deps.attemptStatus(attempt); }
  catch { await quarantine(deps, p); return unavailable(); }
  // Admission and the handler now share one transaction: no receipt means
  // admission was denied or the entire mutation rolled back. A token-free
  // error that committed has an exact cancelled receipt from that transaction.
  if ((!receipt || (receipt.grant_id === p.grantId && receipt.epoch === grant.epoch && receipt.state === "cancelled")) && response?.status !== 200) {
    return response?.status === 400 ? invalid() : unavailable();
  }
  if (!receipt || receipt.grant_id !== p.grantId || receipt.epoch !== grant.epoch || receipt.state !== "committed") {
    // New token processing cannot leave a committed reservation: a reserved
    // row here may belong to an older handler. Never cancel it speculatively.
    await quarantine(deps, p);
    return unavailable();
  }
  if (response?.status !== 200 || typeof response.body !== "string") {
    try { await deps.deny(attempt, p.grantId, grant.epoch); } catch { /* quarantine below */ }
    await quarantine(deps, p);
    return unavailable();
  }
  let digest;
  try { digest = await deps.responseDigest(response.body); } catch { /* deny below */ }
  if (typeof digest !== "string" || !/^[a-f0-9]{96}$/.test(digest)) {
    try { await deps.deny(attempt, p.grantId, grant.epoch); } catch { /* quarantine below */ }
    await quarantine(deps, p);
    return unavailable();
  }
  const final = await verified(deps, identity, "post_commit");
  if (final !== "active") {
    try { await deps.deny(attempt, p.grantId, grant.epoch); } catch { /* quarantine below */ }
    await quarantine(deps, p);
    return final === "inactive" ? invalid() : unavailable();
  }
  let release;
  try {
    release = deps.release(attempt, p.grantId, grant.epoch, digest);
    if (release && typeof release.then === "function") {
      Promise.resolve(release).catch(() => {});
      throw new TypeError("release must be synchronous");
    }
    if (release === "released") return response;
  } catch { /* uncertain release must not release the response */ }
  try { await deps.deny(attempt, p.grantId, grant.epoch); } catch { /* quarantine below */ }
  await quarantine(deps, p);
  return release === "closed" ? invalid() : unavailable();
}
