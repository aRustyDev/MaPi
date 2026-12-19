import { DurableObject } from "cloudflare:workers";
import module from "./issuer.wasm";
import {
  initSync, access_input, id_input, access_claims_match, digest, secret_matches, pkce_matches, final_decision,
} from "./issuer-bindgen.mjs";

initSync({ module });

const NO_STORE = { "cache-control": "no-store" };
const TOKEN_HEADERS = { ...NO_STORE, pragma: "no-cache" };
const unavailableToken = () => tokenJSON({ error: "temporarily_unavailable" }, 503);
const denyToken = () => tokenJSON({ error: "invalid_grant" }, 400);
const invalidToken = () => userinfoError(401, 'Bearer error="invalid_token"');
const encoder = new TextEncoder();
const CLIENTS = new Map([["client-a", "secret-for-synthetic-client-a"], ["client-b", "secret-for-synthetic-client-b"]]);
const ISSUERS = new Map([["issuer-a.example", "/oauth/project-a"], ["issuer-b.example", "/oauth/project-b"]]);
const CODE = "authorization_code";
const REFRESH = "refresh_token";
const RSA = { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" };

function tokenJSON(body, status = 200, headers = {}) {
  return Response.json(body, { status, headers: { ...TOKEN_HEADERS, ...headers } });
}

function userinfoError(status, challenge) {
  return new Response(null, { status, headers: challenge ? { ...NO_STORE, "www-authenticate": challenge } : NO_STORE });
}

function unixTime() {
  return Math.floor(Date.now() / 1000);
}

function b64url(bytes) {
  return btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function fromB64url(input) {
  return Uint8Array.from(atob(input.replaceAll("-", "+").replaceAll("_", "/")), c => c.charCodeAt(0));
}

function sessionScope(grant) {
  return [grant.issuer, grant.client, grant.subject, grant.session, grant.epoch].join("|");
}

function requestIssuer(url) {
  const base = ISSUERS.get(url.hostname);
  return base && url.protocol === "https:" && url.origin === "https://" + url.hostname ? url.origin + base : null;
}

export default {
  fetch(request, env) {
    const url = new URL(request.url);
    const issuer = requestIssuer(url);
    if (!issuer || !url.href.startsWith(issuer + "/")) return new Response(null, { status: 404, headers: NO_STORE });
    return env.ISSUER.getByName(issuer).fetch(request);
  },
};

export class SessionFixture extends DurableObject {
  async read(scope) {
    const status = await this.ctx.storage.get(scope);
    return status ?? "inactive";
  }

  async setStatus(scope, status) {
    await this.ctx.storage.put(scope, status);
  }
}

export class IssuerFixture extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    this.sql = ctx.storage.sql;
    this.events = [];
    // This experiment owns a fresh store per issuer. Its schema is disposable.
    this.sql.exec("CREATE TABLE IF NOT EXISTS enrollment (client TEXT PRIMARY KEY, generation INTEGER NOT NULL, eligible INTEGER NOT NULL)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS grant_row (id TEXT PRIMARY KEY, issuer TEXT NOT NULL, client TEXT NOT NULL, subject TEXT NOT NULL, session TEXT NOT NULL, epoch INTEGER NOT NULL, generation INTEGER NOT NULL, scopes TEXT NOT NULL, auth_time INTEGER NOT NULL, expires INTEGER NOT NULL, redirect TEXT NOT NULL, challenge TEXT NOT NULL, nonce TEXT, closed INTEGER NOT NULL DEFAULT 0)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS credential (hash TEXT PRIMARY KEY, grant_id TEXT NOT NULL REFERENCES grant_row(id), kind TEXT NOT NULL, expires INTEGER NOT NULL, spent INTEGER NOT NULL DEFAULT 0)");
    this.sql.exec("CREATE TABLE IF NOT EXISTS attempt (id TEXT PRIMARY KEY, grant_id TEXT NOT NULL REFERENCES grant_row(id), kind TEXT NOT NULL, body_hash TEXT NOT NULL, access_hash TEXT NOT NULL UNIQUE, state TEXT NOT NULL CHECK (state IN ('committed', 'released', 'denied')))");
  }

  row(query, ...args) {
    return this.sql.exec(query, ...args).toArray()[0];
  }

  async key(issuer, purpose, usage) {
    // Signing custody stays with workerd Web Crypto. This local runner supplies
    // disposable JWKs, independently per issuer and purpose.
    const key = JSON.parse(this.env.FIXTURE_KEYS)[issuer][purpose][usage];
    return crypto.subtle.importKey("jwk", key, RSA, false, [usage]);
  }

  async sign(issuer, purpose, input) {
    const key = await this.key(issuer, purpose, "sign");
    return input + "." + b64url(await crypto.subtle.sign(RSA, key, encoder.encode(input)));
  }

  async verify(issuer, compact) {
    const [header, body, signature, ...extra] = compact.split(".");
    if (!header || !body || !signature || extra.length || !/^[A-Za-z0-9_-]+$/.test(signature)) return false;
    const key = await this.key(issuer, "access", "verify");
    return crypto.subtle.verify(RSA, key, fromB64url(signature), encoder.encode(header + "." + body));
  }

  async b05(grant, phase) {
    let state = "unavailable";
    try {
      state = await this.env.SESSION.getByName(grant.issuer).read(sessionScope(grant));
    } catch { /* Failure leaves Session authority unresolved. */ }
    this.events.push(phase + "=" + state);
    return state;
  }

  verdict(grant, issuer, client, session, expiry, receiptMatches) {
    try {
      if (this.ownerUnavailable) throw new Error("fixture owner outage");
      const current = this.row("SELECT epoch, closed FROM grant_row WHERE id = ?", grant.id);
      const eligible = this.row("SELECT generation FROM enrollment WHERE client = ? AND eligible = 1", grant.client);
      return final_decision(JSON.stringify({
        owner_available: Boolean(current), session, grant_issuer: grant.issuer, expected_issuer: issuer,
        grant_client: grant.client, expected_client: client, bound_epoch: grant.epoch,
        current_epoch: current?.epoch ?? 0, bound_generation: grant.generation,
        active_generation: eligible?.generation ?? null, grant_closed: Boolean(current?.closed),
        expires: Math.min(grant.expires, expiry), now: unixTime(), receipt_matches: receiptMatches,
      }));
    } catch {
      return "unavailable";
    }
  }

  async witness(event) {
    this.events.push(event);
    if (this.pauseAt !== event) return;
    await new Promise(resolve => { this.resume = resolve; });
  }

  async fetch(request) {
    const url = new URL(request.url);
    const issuer = requestIssuer(url);
    const path = url.pathname.slice(new URL(issuer).pathname.length);
    if (path === "/fixtures" && request.method === "POST") return this.fixture(issuer, await request.json());
    if (path === "/oauth2/token" || path === "/token") {
      if (request.method !== "POST") return new Response(null, { status: 405, headers: { ...NO_STORE, allow: "POST" } });
      try { return await this.token(issuer, request); } catch { return unavailableToken(); }
    }
    if (path === "/userinfo") {
      if (request.method !== "GET") return new Response(null, { status: 405, headers: { ...NO_STORE, allow: "GET" } });
      try { return await this.userinfo(issuer, request); } catch { return userinfoError(503); }
    }
    return new Response(null, { status: 404, headers: NO_STORE });
  }

  async token(issuer, request) {
    const invalid = () => tokenJSON({ error: "invalid_request" }, 400);
    if (request.headers.get("content-type")?.split(";")[0] !== "application/x-www-form-urlencoded") return invalid();
    const body = await request.text();
    if (body.length > 8192) return invalid();
    const form = new URLSearchParams(body);
    if (form.has("audience") || form.has("resource") || new Set(form.keys()).size !== [...form.keys()].length) return invalid();
    const kind = form.get("grant_type");
    if (!kind || (kind === CODE && (!form.get("code") || !form.get("redirect_uri") || !form.get("code_verifier")))
      || (kind === REFRESH && !form.get("refresh_token"))) return invalid();

    let client, secret;
    try {
      const authorization = /^Basic ([A-Za-z0-9+/]+=*)$/i.exec(request.headers.get("authorization") ?? "");
      const fields = authorization ? atob(authorization[1]).split(":") : [];
      if (fields.length === 2) [client, secret] = fields;
    } catch { /* Unreadable Basic fails authentication below. */ }
    const expected = CLIENTS.get(client);
    if (!expected || !secret || !secret_matches(secret, digest(expected))) {
      return tokenJSON({ error: "invalid_client" }, 401, { "www-authenticate": 'Basic realm="hydra"' });
    }
    if (kind !== CODE && kind !== REFRESH) return tokenJSON({ error: "unsupported_grant_type" }, 400);

    const credentialHash = digest(form.get(kind === CODE ? "code" : "refresh_token"));
    const credential = this.row("SELECT * FROM credential WHERE hash = ? AND kind = ?", credentialHash, kind);
    const grant = credential && this.row("SELECT * FROM grant_row WHERE id = ? AND issuer = ? AND client = ?", credential.grant_id, issuer, client);
    if (!grant || grant.closed || unixTime() >= Math.min(credential.expires, grant.expires)) return denyToken();
    if (kind === CODE && (grant.redirect !== form.get("redirect_uri") || !pkce_matches(form.get("code_verifier"), grant.challenge))) return denyToken();
    if (kind === REFRESH && form.has("scope") && form.get("scope") !== grant.scopes) return tokenJSON({ error: "invalid_scope" }, 400);
    if (credential.spent) {
      if (kind === REFRESH) this.sql.exec("UPDATE grant_row SET closed = 1 WHERE id = ? AND issuer = ? AND client = ?", grant.id, issuer, client);
      return denyToken();
    }
    const first = await this.b05(grant, "T04");
    if (first === "unavailable") return unavailableToken();
    if (first !== "active") return denyToken();

    const issued = await this.mint(grant, kind);
    const responseHash = digest(JSON.stringify(issued.body));
    const attempt = crypto.randomUUID();
    const committed = this.ctx.storage.transactionSync(() => {
      if (this.verdict(grant, issuer, client, first, credential.expires, true) !== "allowed") return false;
      const consumed = this.sql.exec("UPDATE credential SET spent = 1 WHERE hash = ? AND spent = 0 RETURNING hash", credentialHash).toArray();
      if (consumed.length !== 1) {
        if (kind === REFRESH) this.sql.exec("UPDATE grant_row SET closed = 1 WHERE id = ?", grant.id);
        return false;
      }
      if (issued.body.refresh_token) {
        this.sql.exec("INSERT INTO credential (hash, grant_id, kind, expires) VALUES (?, ?, ?, ?)",
          digest(issued.body.refresh_token), grant.id, REFRESH, Math.min(unixTime() + 24 * 60 * 60, grant.expires));
      }
      if (this.failCommit) throw new Error("fixture commit fault");
      this.sql.exec("INSERT INTO attempt VALUES (?, ?, ?, ?, ?, 'committed')",
        attempt, grant.id, kind, responseHash, digest(issued.body.access_token));
      return true;
    });
    if (!committed) return this.ownerUnavailable ? unavailableToken() : denyToken();
    await this.witness("T05=committed");
    const final = await this.b05(grant, "T07");
    await this.witness("before-token-decision");
    const verdict = this.ctx.storage.transactionSync(() => {
      const receipt = this.row("SELECT * FROM attempt WHERE id = ? AND grant_id = ?", attempt, grant.id);
      const exact = receipt?.state === "committed" && receipt.body_hash === digest(JSON.stringify(issued.body));
      const result = this.verdict(grant, issuer, client, final, issued.expires, exact);
      if (result === "allowed") {
        const update = this.sql.exec("UPDATE attempt SET state = 'released' WHERE id = ? AND state = 'committed' RETURNING id", attempt).toArray();
        if (update.length !== 1) throw new Error("unsettled release");
      } else {
        this.sql.exec("UPDATE attempt SET state = 'denied' WHERE id = ? AND state = 'committed'", attempt);
        this.sql.exec("UPDATE grant_row SET closed = 1 WHERE id = ?", grant.id);
      }
      return result;
    });
    await this.witness("T08=" + verdict);
    if (verdict === "allowed") return tokenJSON(issued.body);
    return verdict === "denied" ? denyToken() : unavailableToken();
  }

  async mint(grant, kind) {
    const binding = JSON.parse(this.env.FIXTURE_KEYS)[grant.issuer];
    const now = unixTime();
    const profile = { issuer: grant.issuer, client: grant.client, subject: grant.subject, scopes: grant.scopes,
      auth_time: grant.auth_time, nonce: kind === CODE ? grant.nonce : null, now };
    const access = await this.sign(grant.issuer, "access",
      access_input(JSON.stringify({ ...profile, kid: binding.access.kid, jti: crypto.randomUUID() })));
    const id = await this.sign(grant.issuer, "id",
      id_input(JSON.stringify({ ...profile, kid: binding.id.kid, jti: crypto.randomUUID() }), access));
    const body = { token_type: "Bearer", access_token: access, id_token: id, expires_in: 300, scope: grant.scopes };
    if (grant.scopes.split(" ").includes("offline_access")) body.refresh_token = crypto.randomUUID();
    return { body, expires: now + 300 };
  }

  async userinfo(issuer, request) {
    const auth = request.headers.get("authorization");
    if (new URL(request.url).searchParams.has("access_token") || (auth && (auth.includes(",") || auth.length > 8192 || /^Bearer\s*$/i.test(auth)))) {
      return userinfoError(400, 'Bearer error="invalid_request"');
    }
    const compact = /^Bearer (\S+)$/i.exec(auth ?? "")?.[1];
    if (!compact) return userinfoError(401, "Bearer");
    if (!await this.verify(issuer, compact)) return invalidToken();
    const receipt = this.row("SELECT * FROM attempt WHERE state = 'released' AND access_hash = ?", digest(compact));
    const grant = receipt && this.row("SELECT * FROM grant_row WHERE id = ? AND issuer = ?", receipt.grant_id, issuer);
    if (!grant || !this.claimsMatch(grant, compact)) return invalidToken();
    const active = await this.b05(grant, "U04");
    await this.witness("before-userinfo-decision");
    const verdict = this.ctx.storage.transactionSync(() => {
      const exact = this.row("SELECT 1 AS present FROM attempt WHERE id = ? AND state = 'released' AND access_hash = ?", receipt.id, digest(compact));
      return this.verdict(grant, issuer, grant.client, active, grant.expires, Boolean(exact) && this.claimsMatch(grant, compact));
    });
    await this.witness("U05=" + verdict);
    if (verdict === "unavailable") return userinfoError(503);
    if (verdict === "denied") return invalidToken();
    if (!grant.scopes.split(" ").includes("openid")) return userinfoError(403, 'Bearer error="insufficient_scope", scope="openid"');
    return Response.json({ sub: grant.subject }, { headers: NO_STORE });
  }

  claimsMatch(grant, compact) {
    const trustedKey = JSON.parse(this.env.FIXTURE_KEYS)[grant.issuer].access.kid;
    const claims = { issuer: grant.issuer, client: grant.client, subject: grant.subject, scopes: grant.scopes,
      now: unixTime(), kid: trustedKey };
    return access_claims_match(compact, JSON.stringify(claims));
  }

  async fixture(issuer, command) {
    const { op, client = "client-a" } = command;
    if (op === "seed") {
      const id = crypto.randomUUID();
      const code = crypto.randomUUID();
      const now = unixTime();
      this.sql.exec("INSERT OR IGNORE INTO enrollment VALUES (?, 1, 1)", client);
      const policy = this.row("SELECT * FROM enrollment WHERE client = ? AND eligible = 1", client);
      if (!policy) return new Response(null, { status: 409 });
      const grant = { issuer, client, subject: "synthetic-subject", session: crypto.randomUUID(), epoch: 1 };
      this.ctx.storage.transactionSync(() => {
        this.sql.exec("INSERT INTO grant_row VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, ?, ?, ?, ?, 0)",
          id, issuer, client, grant.subject, grant.session, policy.generation, command.scopes ?? "offline_access openid",
          now - 30, now + 600, command.redirect, command.challenge, command.nonce ?? null);
        this.sql.exec("INSERT INTO credential (hash, grant_id, kind, expires) VALUES (?, ?, ?, ?)",
          digest(code), id, CODE, now + (command.expired ? -1 : 300));
      });
      await this.env.SESSION.getByName(issuer).setStatus(sessionScope(grant), "active");
      return Response.json({ id, code, authTime: now - 30 });
    }
    if (op === "clear") this.sql.exec("UPDATE enrollment SET eligible = 0 WHERE client = ?", client);
    if (op === "enroll") this.sql.exec("UPDATE enrollment SET generation = generation + 1, eligible = 1 WHERE client = ? AND eligible = 0", client);
    if (op === "pause") { this.pauseAt = command.event; this.events = []; }
    if (op === "resume") { this.pauseAt = null; this.resume?.(); this.resume = null; }
    if (op === "outage") this.ownerUnavailable = command.enabled;
    if (op === "commit-fault") this.failCommit = command.enabled;
    if (op === "session") {
      const grant = this.row("SELECT * FROM grant_row WHERE id = ?", command.id);
      await this.env.SESSION.getByName(issuer).setStatus(sessionScope(grant), command.status);
    }
    if (op === "state") {
      const attempts = this.sql.exec("SELECT state, kind FROM attempt WHERE grant_id = ?", command.id).toArray();
      const spent = this.row("SELECT COUNT(*) AS count FROM credential WHERE grant_id = ? AND spent = 1", command.id).count;
      const credentials = this.row("SELECT COUNT(*) AS count FROM credential WHERE grant_id = ?", command.id).count;
      return Response.json({ events: this.events, waiting: Boolean(this.resume), spent, attempts, credentials });
    }
    return Response.json({ okay: true });
  }
}
