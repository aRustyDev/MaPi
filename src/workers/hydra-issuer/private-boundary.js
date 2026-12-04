const projectPattern = /^[A-Za-z0-9_-]{1,128}$/;
const challengePattern = /^(?=.{1,8192}$)[A-Za-z0-9_-]+={0,2}$/;

export function validIssuer(value) {
  if (typeof value !== "string") return false;
  let parsed;
  try { parsed = new URL(value); } catch { return false; }
  const project = parsed.pathname.startsWith("/oauth/") ? parsed.pathname.slice(7) : "";
  return parsed.protocol === "https:" && !parsed.username && !parsed.password && !parsed.search && !parsed.hash &&
    projectPattern.test(project) && parsed.href === value;
}

// Only the login and consent challenge operations used by the authenticated
// application are allowed across the private binding.
export function validChallengeOperation(method, path, body) {
  if (typeof path !== "string" || path.length > 8500 || typeof body !== "string" ||
      new TextEncoder().encode(body).length > 16384 || !path.startsWith("/admin/")) return false;
  let url;
  try { url = new URL(path, "https://issuer.invalid"); } catch { return false; }
  if (url.origin !== "https://issuer.invalid" || url.hash) return false;
  const routes = new Map([
    ["GET /admin/oauth2/auth/requests/login", "login_challenge"],
    ["PUT /admin/oauth2/auth/requests/login/accept", "login_challenge"],
    ["GET /admin/oauth2/auth/requests/consent", "consent_challenge"],
    ["PUT /admin/oauth2/auth/requests/consent/accept", "consent_challenge"],
  ]);
  const parameter = routes.get(`${method} ${url.pathname}`);
  if (!parameter || [...url.searchParams.keys()].length !== 1 ||
      !challengePattern.test(url.searchParams.get(parameter) ?? "")) return false;
  if (method === "GET") return body === "";
  try {
    const value = JSON.parse(body);
    return value !== null && typeof value === "object" && !Array.isArray(value);
  } catch { return false; }
}
