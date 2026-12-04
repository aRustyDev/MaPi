import { connect } from "cloudflare:sockets";
import { WorkerEntrypoint } from "cloudflare:workers";
import "./generated/hydra-wasm-exec.js";
import module from "./generated/hydra.wasm";
import build from "./generated/hydra-build-manifest.json";
import { readBoundedBody } from "./request-body.js";
import { runHydra } from "../experiments/hydra-phase0/runtime.mjs";
import { SessionFence } from "../experiments/hydra-phase0/session-fence.mjs";
import { reconcileStagingHydraClient } from './hydra-client-recovery.js';
import { assertFreshWriterAuthorization, writeStagingHydraClient } from './hydra-client-writer.js';
import { hydraFenceName } from "./hydra-fence-key.js";

const idPattern = /^[A-Za-z0-9_-]{1,128}$/;
const noStore = { "cache-control": "no-store" };

function validIdentity(identity, issuer) {
  return identity && typeof issuer === "string" && identity.issuer === issuer &&
    typeof identity.projectId === "string" && typeof identity.userId === "string" && typeof identity.sessionId === "string" &&
    idPattern.test(identity.projectId) && idPattern.test(identity.userId) && idPattern.test(identity.sessionId);
}

function fenceFor(env, identity) {
  if (!validIdentity(identity, env.HYDRA_ISSUER)) throw new Error("invalid grant identity");
  return env.HYDRA_FENCES.getByName(hydraFenceName(identity));
}

async function invoke(env, input, fence, recoveryStaging = false) {
  if (!env.HYDRA_DATABASE || !env.HYDRA_ISSUER || !env.HYDRA_SYSTEM_SECRET) throw new Error("Hydra bindings unavailable");
  return runHydra({
    module, input, fence, verifiedBindings: true, recoveryStaging, build,
    dsn: env.HYDRA_DATABASE.connectionString,
    issuer: env.HYDRA_ISSUER,
    systemSecret: env.HYDRA_SYSTEM_SECRET,
    dial: (hostname, port) => connect({ hostname, port }),
  });
}

async function command(env, body) {
  const result = await invoke(env, { method: "POST", path: "/phase0/fence", body: JSON.stringify(body) });
  if (result.status !== 200) throw new Error("Hydra cleanup unavailable");
  return result.body;
}

export class HydraSessionFence extends SessionFence {
  hydra(body) {
    return command(this.env, body);
  }
}

// Only a service binding can invoke these methods.
export class HydraIssuer extends WorkerEntrypoint {
  async fetch(request) {
    const url = new URL(request.url);
    const allowed = new Map([
      ["/.well-known/openid-configuration", "GET"],
      ["/.well-known/jwks.json", "GET"],
      ["/oauth2/auth", "GET"],
      ["/oauth2/token", "POST"],
    ]);
    if (allowed.get(url.pathname) !== request.method || url.search.length > 8192) return new Response(null, { status: 404, headers: noStore });
    try {
      const bytes = await readBoundedBody(request, 16384);
      if (bytes === null) return new Response(null, { status: 413, headers: noStore });
      const body = new TextDecoder().decode(bytes);
      if (url.pathname === "/oauth2/token") {
        const types = new URLSearchParams(body).getAll("grant_type");
        // This integration has a live session binding only for these grants.
        if (types.length !== 1 || !["authorization_code", "refresh_token"].includes(types[0])) {
          return Response.json({ error: "unsupported_grant_type" }, { status: 400, headers: noStore });
        }
      }
      const headers = {};
      for (const name of ["accept", "authorization", "content-type", "cookie", "user-agent"]) {
        if (request.headers.has(name)) headers[name] = [request.headers.get(name)];
      }
      const attempts = new Map();
      const env = this.env;
      const result = await invoke(env, {
        method: request.method, path: url.pathname + url.search, headers, body,
      }, {
        async admit(identity, grant) {
          if (!validIdentity(identity, env.HYDRA_ISSUER) || typeof grant !== "string" || !idPattern.test(grant) ||
              await env.HYDRA_SESSION_AUTHORITY.verify(identity) !== true) return null;
          const id = crypto.randomUUID();
          const admitted = await fenceFor(env, identity).admit(grant, id);
          if (!admitted) return null;
          attempts.set(id, admitted.epoch);
          return id;
        },
        async release(identity, id) {
          if (!attempts.has(id)) return false;
          const fence = fenceFor(env, identity);
          if (!await fence.settle(id, "committed")) return false;
          if (await env.HYDRA_SESSION_AUTHORITY.verify(identity) !== true) {
            await fence.close(identity.sessionId);
            return false;
          }
          return fence.release(id, attempts.get(id));
        },
        async checkpoint(identity, phase) {
          if (env.MAPI_HYDRA_TESTING !== "1") return;
          const fence = fenceFor(env, identity);
          let state = await fence.barrier(phase, "arrive");
          const deadline = Date.now() + 30_000;
          while (state === "arrived" && Date.now() < deadline) {
            await new Promise(resolve => setTimeout(resolve, 60));
            state = await fence.barrier(phase, "read");
          }
          if (state !== "pass") throw new Error("staging barrier interrupted processing");
        },
      });
      const outgoing = new Headers(noStore);
      for (const [name, values] of Object.entries(result.headers || {})) {
        if (["content-type", "location", "set-cookie", "www-authenticate"].includes(name.toLowerCase())) {
          for (const value of values) outgoing.append(name, value);
        }
      }
      outgoing.set("cache-control", "no-store");
      return new Response(result.body, { status: result.status, headers: outgoing });
    } catch {
      return new Response(null, { status: 503, headers: noStore });
    }
  }

  async admin(method, path, body = "") {
    const url = new URL(path, "https://private.invalid");
    const allowed = new Map([
      ["/admin/oauth2/auth/requests/login", "GET"],
      ["/admin/oauth2/auth/requests/login/accept", "PUT"],
      ["/admin/oauth2/auth/requests/consent", "GET"],
      ["/admin/oauth2/auth/requests/consent/accept", "PUT"],
    ]);
    if (allowed.get(url.pathname) !== method || typeof body !== "string" || body.length > 16384 || url.search.length > 8192) {
      throw new Error("invalid Hydra challenge request");
    }
    return invoke(this.env, { method, path: url.pathname + url.search, body, headers: { "Content-Type": ["application/json"] } });
  }

  async bindCode(identity, code) {
    if (!validIdentity(identity, this.env.HYDRA_ISSUER) || typeof code !== "string" || code.length > 4096 ||
        await this.env.HYDRA_SESSION_AUTHORITY.verify(identity) !== true) throw new Error("session unavailable");
    const result = await invoke(this.env, {
      method: "POST", path: "/mapi/bind-code", body: JSON.stringify({ ...identity, code }),
    });
    if (result.status !== 200 || typeof result.body !== "string" || !idPattern.test(result.body) ||
        !await fenceFor(this.env, identity).linkGrant(result.body)) throw new Error("grant binding unavailable");
    return true;
  }

  async closeSession(identity) {
    if (!validIdentity(identity, this.env.HYDRA_ISSUER) ||
        await this.env.HYDRA_SESSION_AUTHORITY.verify(identity) !== true) throw new Error("session unavailable");
    return fenceFor(this.env, identity).close(identity.sessionId);
  }

  async sessionClosed(identity) {
    if (!validIdentity(identity, this.env.HYDRA_ISSUER)) return false;
    try { return (await fenceFor(this.env, identity).state()).closed === 1; }
    catch { return false; }
  }

  async administrativeSessionNext(identity, jobId, cursor) {
    if (!validIdentity(identity, this.env.HYDRA_ISSUER) || (cursor !== "" && !idPattern.test(cursor)) ||
        await this.env.HYDRA_SESSION_AUTHORITY.administrativeJob(identity, jobId, true) !== true) throw new Error("administrative job unavailable");
    const result = await invoke(this.env, { method: "POST", path: "/mapi/admin-session-next", body: JSON.stringify({ projectId: identity.projectId, userId: identity.userId, cursor }) });
    if (result.status !== 200 || typeof result.body !== "string" || (result.body !== "" && !idPattern.test(result.body))) throw new Error("administrative session listing unavailable");
    return result.body;
  }

  async administrativeSessionPage(identity, jobId, cursor) {
    if (!validIdentity(identity, this.env.HYDRA_ISSUER) || (cursor !== "" && !idPattern.test(cursor)) ||
        await this.env.HYDRA_SESSION_AUTHORITY.administrativeJob(identity, jobId, true) !== true) throw new Error("administrative job unavailable");
    const result = await invoke(this.env, { method: "POST", path: "/mapi/admin-session-page", body: JSON.stringify({ projectId: identity.projectId, userId: identity.userId, cursor }) });
    if (result.status !== 200 || typeof result.body !== "string" || result.body.length > 1024) throw new Error("administrative session listing unavailable");
    const sessions = JSON.parse(result.body);
    if (!Array.isArray(sessions) || sessions.length > 4 || sessions.some((id, index) => typeof id !== "string" || !idPattern.test(id) || id <= (index ? sessions[index - 1] : cursor))) throw new Error("invalid administrative session page");
    return sessions;
  }

  async closeAdministrativeSession(identity, jobId) {
    if (!validIdentity(identity, this.env.HYDRA_ISSUER) ||
        await this.env.HYDRA_SESSION_AUTHORITY.administrativeJob(identity, jobId, false) !== true) throw new Error("administrative job unavailable");
    return fenceFor(this.env, identity).close(identity.sessionId);
  }

  async recoverySessionPage(projectId, recoveryId, userCursor, sessionCursor) {
    if(this.env.MAPI_LOCAL_TEST!=='1'||this.env.MAPI_HYDRA_RECOVERY_STAGING_ENABLED!=='1'||typeof projectId!=='string'||!idPattern.test(projectId)||typeof recoveryId!=='string'||!idPattern.test(recoveryId)||typeof userCursor!=='string'||typeof sessionCursor!=='string'||
       (userCursor!==''&&!idPattern.test(userCursor))||(sessionCursor!==''&&!idPattern.test(sessionCursor))||((userCursor==='')!==(sessionCursor===''))||
       !this.env.HYDRA_SESSION_AUTHORITY||await this.env.HYDRA_SESSION_AUTHORITY.recoveryJob(projectId,recoveryId,this.env.HYDRA_ISSUER)!==true)throw Error('Hydra recovery unavailable');
    const result=await invoke(this.env,{method:'POST',path:'/mapi/recovery-session-page',body:JSON.stringify({projectId,userCursor,sessionCursor})});
    if(result.status!==200||typeof result.body!=='string'||result.body.length>2048)throw Error('Hydra recovery listing unavailable');
    const rows=JSON.parse(result.body);let user=userCursor,session=sessionCursor;
    if(!Array.isArray(rows)||rows.length>4)throw Error('Invalid Hydra recovery page');
    for(const row of rows){if(!row||typeof row.userId!=='string'||!idPattern.test(row.userId)||typeof row.sessionId!=='string'||!idPattern.test(row.sessionId)||row.userId<user||(row.userId===user&&row.sessionId<=session))throw Error('Invalid Hydra recovery identity');user=row.userId;session=row.sessionId;}
    return rows;
  }

  async closeRecoverySession(identity,recoveryId) {
    if(this.env.MAPI_LOCAL_TEST!=='1'||this.env.MAPI_HYDRA_RECOVERY_STAGING_ENABLED!=='1'||!validIdentity(identity,this.env.HYDRA_ISSUER)||typeof recoveryId!=='string'||!idPattern.test(recoveryId)||
       !this.env.HYDRA_SESSION_AUTHORITY||await this.env.HYDRA_SESSION_AUTHORITY.recoveryJob(identity.projectId,recoveryId,identity.issuer)!==true)throw Error('Hydra recovery unavailable');
    const fence=fenceFor(this.env,identity);await fence.close(identity.sessionId);const state=await fence.state();
    if(await this.env.HYDRA_SESSION_AUTHORITY.recoveryJob(identity.projectId,recoveryId,identity.issuer)!==true)throw Error('Hydra recovery changed');
    return state.closed===1&&state.cleanup_done===1;
  }

  async reconcileRecoveryClient(projectId,recoveryId,epoch,clientId) {
    return reconcileStagingHydraClient(this.env,projectId,recoveryId,epoch,clientId,input=>invoke(this.env,input,undefined,true));
  }

  // A producer must record the pending event in the independent inventory
  // before invoking this private staging RPC. Ambiguous updates stay pending.
  async applyRecordedClient(projectId,eventId) {
    if(this.env.MAPI_LOCAL_TEST!=='1'||this.env.MAPI_HYDRA_WRITER_STAGING_ENABLED!=='1'||typeof projectId!=='string'||!idPattern.test(projectId)||typeof eventId!=='string'||!idPattern.test(eventId)||
       !this.env.HYDRA_SESSION_AUTHORITY||!this.env.RECOVERY_CREDENTIAL_INVENTORY||!this.env.MAPI_INVENTORY_CONTROL_TOKEN||!this.env.RECOVERY_CLIENT_SECRET_AUTHORITY||typeof this.env.RECOVERY_CLIENT_SECRET_AUTHORITY.getByName!=='function')throw Error('Hydra client writer unavailable');
    const source=this.env.RECOVERY_CREDENTIAL_INVENTORY.getByName(projectId),token=this.env.MAPI_INVENTORY_CONTROL_TOKEN,authorized=()=>this.env.HYDRA_SESSION_AUTHORITY.clientWriterJob(projectId,this.env.HYDRA_ISSUER);
    if(await authorized()!==true)throw Error('Hydra client writer denied');
    const row=await source.pendingClient(token,projectId,eventId);if(!row)throw Error('Hydra client event missing');
    if(row.applied===1)return {applied:true,alreadyApplied:true};
    if(row.applied!==0||row.state!=='active'||row.prior_version===null)throw Error('Hydra client event unsupported');
    if(row.claimed===1)throw Error('Hydra client write outcome is ambiguous');
    const request={version:1,nonce:crypto.randomUUID(),projectId,issuer:this.env.HYDRA_ISSUER,eventId,clientId:row.client_id,credentialVersion:row.version,sequence:row.sequence};
    const proof=await this.env.RECOVERY_CLIENT_SECRET_AUTHORITY.getByName(projectId).getWriterSecret(request),now=Date.now();
    if(!proof||Object.keys(request).some(k=>proof[k]!==request[k])||proof.exclusiveOwnership!==true||proof.writerLockHeld!==true||proof.currentVersionVerified!==true||typeof proof.secret!=='string'||!/^[A-Za-z0-9_-]{43,256}$/.test(proof.secret)||!Number.isSafeInteger(proof.expiresAt)||proof.expiresAt<=now||proof.expiresAt-now>30000)throw Error('Hydra client writer authority failed');
    const fresh=await source.pendingClient(token,projectId,eventId);
    if(!fresh||fresh.applied!==0||fresh.client_id!==row.client_id||fresh.version!==row.version||fresh.sequence!==row.sequence||Date.now()>=proof.expiresAt||await authorized()!==true)throw Error('Hydra client writer changed');
    if(await source.claimClient(token,projectId,eventId)!==true)throw Error('Hydra client write outcome is ambiguous');
    await assertFreshWriterAuthorization(proof.expiresAt,authorized);
    const result=await invoke(this.env,{method:'POST',path:'/mapi/recovery-client-secret',body:JSON.stringify({clientId:row.client_id,secret:proof.secret})},undefined,true);
    if(result.status!==200||!['updated','matched'].includes(result.body)||await authorized()!==true)throw Error('Hydra client write not confirmed');
    await source.confirmClient(token,projectId,eventId,row.version,row.state);return {applied:true,alreadyApplied:false};
  }

  async recordAndApplyClient(projectId,eventId,clientId,priorVersion,version) {
    if(this.env.MAPI_LOCAL_TEST!=='1'||this.env.MAPI_HYDRA_WRITER_STAGING_ENABLED!=='1'||typeof projectId!=='string'||!idPattern.test(projectId)||typeof eventId!=='string'||!idPattern.test(eventId)||typeof clientId!=='string'||!idPattern.test(clientId)||(typeof priorVersion!=='string'||!idPattern.test(priorVersion))||typeof version!=='string'||!idPattern.test(version)||
       !this.env.HYDRA_SESSION_AUTHORITY||!this.env.RECOVERY_CREDENTIAL_INVENTORY||!this.env.MAPI_INVENTORY_CONTROL_TOKEN||!this.env.RECOVERY_CLIENT_SECRET_AUTHORITY||typeof this.env.RECOVERY_CLIENT_SECRET_AUTHORITY.getByName!=='function'||!this.env.RECOVERY_SECRET_POLICY_OBJECT||typeof this.env.RECOVERY_SECRET_POLICY_OBJECT.getByName!=='function'||!this.env.MAPI_SECRET_POLICY_CONTROL_TOKEN)throw Error('Hydra client writer unavailable');
    if(await this.env.HYDRA_SESSION_AUTHORITY.clientWriterJob(projectId,this.env.HYDRA_ISSUER)!==true)throw Error('Hydra client writer denied');
    const source=this.env.RECOVERY_CREDENTIAL_INVENTORY.getByName(projectId);
    await source.recordClient(this.env.MAPI_INVENTORY_CONTROL_TOKEN,projectId,eventId,clientId,priorVersion,version,'active');
    const pending=await source.pendingClient(this.env.MAPI_INVENTORY_CONTROL_TOKEN,projectId,eventId),policy=this.env.RECOVERY_SECRET_POLICY_OBJECT.getByName('global');if(pending?.applied===1){await policy.finishWriter(this.env.MAPI_SECRET_POLICY_CONTROL_TOKEN,projectId,eventId);return {applied:true,alreadyApplied:true};}
    await policy.beginWriter(this.env.MAPI_SECRET_POLICY_CONTROL_TOKEN,projectId,eventId,this.env.HYDRA_ISSUER);
    const result=await this.applyRecordedClient(projectId,eventId);await policy.finishWriter(this.env.MAPI_SECRET_POLICY_CONTROL_TOKEN,projectId,eventId);return result;
  }

  async recordAndCreateClient(projectId,eventId,clientId,version,metadataDigest) {
    return writeStagingHydraClient(this.env,projectId,eventId,clientId,null,version,'create',metadataDigest,input=>invoke(this.env,input,undefined,true));
  }

  async recordAndRevokeClient(projectId,eventId,clientId,priorVersion,version) {
    return writeStagingHydraClient(this.env,projectId,eventId,clientId,priorVersion,version,'revoke','',input=>invoke(this.env,input,undefined,true));
  }

  // This RPC is available only through a private binding on an explicitly
  // enabled staging deployment. It never accepts or returns credentials.
  async testFence(identity, operation, phase, state) {
    if (this.env.MAPI_HYDRA_TESTING !== "1") throw new Error("test controls disabled");
    const fence = fenceFor(this.env, identity);
    if (operation === "barrier") return fence.barrier(phase, state);
    if (operation === "evidence") return fence.evidence();
    throw new Error("invalid test operation");
  }
}

export default {
  fetch() {
    return new Response(null, { status: 404, headers: noStore });
  },
};
