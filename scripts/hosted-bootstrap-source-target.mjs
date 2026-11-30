import { RecoveryBootstrapSourceAuthority } from '../worker/recovery-bootstrap-source-authority.js';
import { handleBootstrapAdmin } from '../worker/recovery-bootstrap-admin-http.js';
import { handleBootstrapSourceVerification } from '../worker/recovery-bootstrap-http.js';
import { RecoveryBootstrapRPAuthority } from '../worker/recovery-bootstrap-rp-authority.js';
import { RecoveryRPSessionGate } from '../worker/recovery-rp-session-gate.js';
import { handleRecoveryControl } from '../worker/recovery-control-http.js';
import { classifyRegistrationFailure, classifySourceRPCFailure, compareSyntheticSourceRow } from './hosted-bootstrap-diagnostics.mjs';

export class HostedBootstrapSource extends RecoveryBootstrapSourceAuthority {
  constructor(ctx, env) {
    console.log(JSON.stringify({event:'fixture_source_constructor',phase:'enter'}));
    try { super(ctx, { ...env, RECOVERY_BOOTSTRAP_SOURCE_DRAIN: { async verifyHold(request) {
      const held = !(await ctx.storage.get('deny-hold'));
      return { ...request, writersIntegrated: held, writersDrained: held, sourceComplete: held, heldUntilRelease: held, expiresAt: Date.now() + 10000 };
    } } }); } catch(error) { console.log(JSON.stringify({event:'fixture_source_constructor',phase:'failure',category:String(error).includes('internal error')?'internal':'other'})); throw error; }
    console.log(JSON.stringify({event:'fixture_source_constructor',phase:'complete'}));
  }
  async register(secret, evidence, signature, attemptId) {
    const trace=/^[a-f0-9]{32}$/.test(attemptId),log=phase=>{if(trace)console.log(JSON.stringify({event:'fixture_source_method',phase,attemptId}));};
    log('enter');
    try { const result=await super.register(secret, evidence, signature);log('complete');return result; }
    catch (error) {
      log('failure');
      const now = Date.now(), message = String(error?.message ?? '');
      const category=classifyRegistrationFailure(message,evidence,now);
      if (/^[a-f0-9]{32}$/.test(attemptId)) await this.ctx.storage.put(`proof-registration-failure:${attemptId}`, { category, issuedOffsetMs: Number.isSafeInteger(evidence?.issuedAt) ? evidence.issuedAt - now : null }).catch(() => {});
      throw error;
    }
  }
  async registrationDiagnostic(attemptId) { if (!/^[a-f0-9]{32}$/.test(attemptId)) return null; return await this.ctx.storage.get(`proof-registration-failure:${attemptId}`) ?? null; }
  registrationStatus(evidence,signature) { const row=this.ctx.storage.sql.exec('SELECT payload,signature FROM source_evidence WHERE singleton=1').toArray()[0];return compareSyntheticSourceRow(row,evidence,signature); }
  async verificationDiagnostic() { return await this.ctx.storage.get('proof-last-verification-failure') ?? null; }
  async verifySource(kind, request) {
    await this.ctx.storage.delete('proof-last-verification-failure');
    try { return await super.verifySource(kind, request); }
    catch (error) {
      const category = error?.message === 'Bootstrap source evidence changed' ? 'evidence-changed' : 'other';
      await this.ctx.storage.put('proof-last-verification-failure', category).catch(() => {});
      throw error;
    }
  }
  pauseNextHold() { this.pauseHold = true; }
  holdPaused() { return this.holdWaiting === true; }
  resumeHold() { if (!this.holdContinue) throw Error('no source hold paused'); this.holdContinue(); this.holdContinue = null; }
  async checkHold(evidence) { const result = await super.checkHold(evidence); if (this.pauseHold) { this.pauseHold = false; this.holdWaiting = true; await new Promise(resolve => { this.holdContinue = resolve; }); this.holdWaiting = false; } return result; }
  async denyHold(value) { await this.ctx.storage.put('deny-hold', value === true); }
  async cleanup() { await this.ctx.storage.deleteAll(); }
}

export class HostedRPGate extends RecoveryRPSessionGate {
  constructor(ctx, env) { super(ctx, { ...env,
    RP_TOKEN_AUTHORITY: { async verifyBarrier(request) { return { ...request, oldCredentialsDenied: true, currentEpochEnforced: true, expiresAt: Date.now() + 10000 }; } },
    RP_BOOTSTRAP_COVERAGE_AUTHORITY: { async verify(request) { return { ...request, inventoryMember: true, allPathsIntegrated: true, heldUntilRelease: true, expiresAt: Date.now() + 10000 }; } },
  }); }
  async cleanup() { await this.ctx.storage.deleteAll(); }
}

export class HostedRPAuthority extends RecoveryBootstrapRPAuthority {
  constructor(ctx, env) { super(ctx, { ...env, RECOVERY_BOOTSTRAP_RP_GATES: env.PROOF_RP_GATE,
    RECOVERY_BOOTSTRAP_RP_INVENTORY_AUTHORITY: { async verifyInventory(request) { return { ...request, inventoryComplete: true, writersDrained: true, heldUntilRelease: true, expiresAt: Date.now() + 10000 }; } },
    RECOVERY_BOOTSTRAP_RP_HOLD_AUTHORITY: { async verifyHeld(request) { const held = !(await ctx.storage.get('deny-hold')); return { ...request, allBarriersVerified: held, noRollback: held, heldUntilRelease: held, expiresAt: Date.now() + 10000 }; } },
  }); }
  async denyHold(value) { await this.ctx.storage.put('deny-hold', value === true); }
  pauseNextEvidence() { this.pauseEvidence = true; }
  evidencePaused() { return this.evidenceWaiting === true; }
  resumeEvidence() { if (!this.evidenceContinue) throw Error('no RP evidence paused'); this.evidenceContinue(); this.evidenceContinue = null; }
  async evidence(request) { const result = await super.evidence(request); if (this.pauseEvidence) { this.pauseEvidence = false; this.evidenceWaiting = true; await new Promise(resolve => { this.evidenceContinue = resolve; }); this.evidenceWaiting = false; } return result; }
  async cleanup() { await this.ctx.storage.deleteAll(); }
}

const rpIds = ['rp_1', 'rp_2', 'rp_3', 'rp_4', 'rp_5'];
const proofJSON = (value, options = {}) => { const headers = new Headers(options.headers); headers.set('x-proof-handler', '1'); return Response.json(value, { ...options, headers }); };

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === 'GET' && url.pathname === '/ready') return new Response(null, { headers: { 'x-proof-ready': '1' } });
    if (request.headers.get('authorization') !== `Bearer ${env.PROOF_TOKEN}` || request.headers.get('cf-access-client-secret') !== env.PROOF_ACCESS_SECRET) return new Response(null, { status: 403 });
    if (url.pathname === '/clock' && request.method === 'POST' && request.headers.get('cf-access-client-id') === 'setup') return proofJSON({ serverTime: Date.now() }, { headers: { 'cache-control': 'no-store', 'x-proof-clock': '1' } });
    if (['/source-diagnostic', '/source-verify-diagnostic', '/diagnostic-fault', '/source-status'].includes(url.pathname) && request.method === 'POST' && request.headers.get('cf-access-client-id') === 'setup') {
      if(['/diagnostic-fault','/source-status'].includes(url.pathname)&&env.MAPI_LOCAL_TEST!=='1')return new Response(null,{status:404});
      const body = await request.json(); if (!['proof_a', 'proof_b'].includes(body.projectId) || !['client', 'replay'].includes(body.kind)) return new Response(null, { status: 400 });
      const source = env.RECOVERY_BOOTSTRAP_SOURCE_AUTHORITY.getByName(JSON.stringify([body.projectId, body.kind]));
      if (url.pathname === '/source-diagnostic' && !/^[a-f0-9]{32}$/.test(body.attemptId)) return new Response(null, { status: 400 });
      if (url.pathname === '/source-status' && (!body.evidence||typeof body.evidence!=='object'||Array.isArray(body.evidence)||body.evidence.projectId!==body.projectId||body.evidence.kind!==body.kind||typeof body.signature!=='string')) return new Response(null,{status:400});
      try {
        if(url.pathname==='/diagnostic-fault')throw Error('synthetic internal error');
        const diagnostic = url.pathname === '/source-diagnostic' ? await source.registrationDiagnostic(body.attemptId) : url.pathname==='/source-status'?await source.registrationStatus(body.evidence,body.signature):await source.verificationDiagnostic();
        return proofJSON({ diagnostic }, { headers: { 'cache-control': 'no-store' } });
      } catch(error) {
        console.error(JSON.stringify({event:'fixture_diagnostic_failure',operation:url.pathname==='/diagnostic-fault'?'synthetic':url.pathname==='/source-diagnostic'?'registration':url.pathname==='/source-status'?'status':'verification',...(url.pathname==='/source-status'&&/^[a-f0-9]{32}$/.test(body.attemptId)?{attemptId:body.attemptId}:{}),...classifySourceRPCFailure(error)}));
        return new Response(null,{status:500,headers:{'cache-control':'no-store','x-proof-handler':'1'}});
      }
    }
    if (url.pathname === '/cleanup' && request.method === 'POST' && request.headers.get('cf-access-client-id') === 'cleanup') {
      for (const project of ['proof_a', 'proof_b']) {
        for (const kind of ['client', 'replay']) await env.RECOVERY_BOOTSTRAP_SOURCE_AUTHORITY.getByName(JSON.stringify([project, kind])).cleanup();
        await env.RECOVERY_BOOTSTRAP_RP_AUTHORITY.getByName(project).cleanup();
        for (const rpId of rpIds) await env.PROOF_RP_GATE.getByName(JSON.stringify([project, rpId])).cleanup();
      }
      return proofJSON({ cleaned: true });
    }
    if (url.pathname === '/setup-rp' && request.method === 'POST' && request.headers.get('cf-access-client-id') === 'setup') {
      const { projectId } = await request.json(); if (!['proof_a', 'proof_b'].includes(projectId)) return new Response(null, { status: 400 });
      for (const rpId of rpIds) { const gate = env.PROOF_RP_GATE.getByName(JSON.stringify([projectId, rpId])); await gate.initialize(env.MAPI_RP_SESSION_CONTROL_TOKEN, projectId, '0'); await gate.begin(env.MAPI_RP_SESSION_CONTROL_TOKEN, projectId, 'proof_hold', 'proof_epoch'); if (!(await gate.advance(env.MAPI_RP_SESSION_CONTROL_TOKEN, projectId, 'proof_hold', 'proof_epoch')).done) throw Error('synthetic RP gate not frozen'); }
      return proofJSON({ ready: true });
    }
    if (url.pathname === '/hold-rp' && request.method === 'POST' && request.headers.get('cf-access-client-id') === 'setup') {
      const body = await request.json(); if (!['proof_a', 'proof_b'].includes(body.projectId) || typeof body.deny !== 'boolean') return new Response(null, { status: 400 });
      await env.RECOVERY_BOOTSTRAP_RP_AUTHORITY.getByName(body.projectId).denyHold(body.deny); return proofJSON({ ok: true });
    }
    if (url.pathname === '/hold-source' && request.method === 'POST' && request.headers.get('cf-access-client-id') === 'setup') {
      const body = await request.json(); if (!['proof_a', 'proof_b'].includes(body.projectId) || !['client', 'replay'].includes(body.kind) || typeof body.deny !== 'boolean') return new Response(null, { status: 400 });
      await env.RECOVERY_BOOTSTRAP_SOURCE_AUTHORITY.getByName(JSON.stringify([body.projectId, body.kind])).denyHold(body.deny); return proofJSON({ ok: true });
    }
    if (['/pause-source', '/paused-source', '/resume-source'].includes(url.pathname) && request.method === 'POST' && request.headers.get('cf-access-client-id') === 'setup') {
      const body = await request.json(); if (!['proof_a', 'proof_b'].includes(body.projectId) || !['client', 'replay'].includes(body.kind)) return new Response(null, { status: 400 });
      const source = env.RECOVERY_BOOTSTRAP_SOURCE_AUTHORITY.getByName(JSON.stringify([body.projectId, body.kind]));
      if (url.pathname === '/pause-source') await source.pauseNextHold();
      if (url.pathname === '/resume-source') await source.resumeHold();
      return proofJSON({ paused: url.pathname === '/paused-source' ? await source.holdPaused() : false });
    }
    if (['/pause-rp', '/paused-rp', '/resume-rp'].includes(url.pathname) && request.method === 'POST' && request.headers.get('cf-access-client-id') === 'setup') {
      const body = await request.json(); if (!['proof_a', 'proof_b'].includes(body.projectId)) return new Response(null, { status: 400 });
      const authority = env.RECOVERY_BOOTSTRAP_RP_AUTHORITY.getByName(body.projectId);
      if (url.pathname === '/pause-rp') await authority.pauseNextEvidence();
      if (url.pathname === '/resume-rp') await authority.resumeEvidence();
      return proofJSON({ paused: url.pathname === '/paused-rp' ? await authority.evidencePaused() : false });
    }
    const id = request.headers.get('cf-access-client-id');
    const access = ['client-register', 'client-verify', 'replay-register', 'replay-verify', 'rp-register', 'rp-advance', 'rp-status', 'rp-controls'].includes(id) ? id : 'denied';
    const fixture = { ...env, MAPI_CLIENT_SOURCE_REGISTER_ACCESS_AUD: 'client-register', MAPI_REPLAY_SOURCE_REGISTER_ACCESS_AUD: 'replay-register', MAPI_CLIENT_SOURCE_ACCESS_AUD: 'client-verify', MAPI_REPLAY_SOURCE_ACCESS_AUD: 'replay-verify', MAPI_RP_REGISTER_ACCESS_AUD: 'rp-register', MAPI_RP_ADVANCE_ACCESS_AUD: 'rp-advance', MAPI_RP_STATUS_ACCESS_AUD: 'rp-status', MAPI_RP_CONTROLS_ACCESS_AUD: 'rp-controls' };
    let registrationTrace=null;
    if (/^\/v1\/inventory\/authority\/(client|replay)\/register$/.test(url.pathname)) {
      const attemptId = request.headers.get('x-proof-attempt'), sources = env.RECOVERY_BOOTSTRAP_SOURCE_AUTHORITY;
      const trace=/^[a-f0-9]{32}$/.test(attemptId),log=(event,phase,error)=>{if(trace)console.log(JSON.stringify({event,phase,attemptId,...(error?classifySourceRPCFailure(error):{})}));};registrationTrace=log;
      fixture.RECOVERY_BOOTSTRAP_SOURCE_AUTHORITY = { getByName(name) { log('fixture_source_lookup','enter');let source;try{source=sources.getByName(name);log('fixture_source_lookup','complete');}catch(error){log('fixture_source_lookup','failure',error);throw error;}return { async register(secret, evidence, signature) { log('fixture_source_rpc','enter');try{const result=await source.register(secret,evidence,signature,attemptId);log('fixture_source_rpc','complete');return result;}catch(error){log('fixture_source_rpc','failure',error);throw error;} } }; } };
    }
    let response;
    if (url.pathname.startsWith('/v1/inventory/authority/')) {registrationTrace?.('fixture_source_handler','enter');response = await handleBootstrapAdmin(request, fixture, { access: { aud: access } });registrationTrace?.('fixture_source_handler',response.status===503?'failure':'complete');}
    if (url.pathname.startsWith('/v1/inventory/source/')) response = await handleBootstrapSourceVerification(request, fixture, { access: { aud: access } });
    if (url.pathname.startsWith('/v1/recovery/control/')) response = await handleRecoveryControl(request, fixture, { access: { aud: access } });
    if (response) { const headers = new Headers(response.headers); headers.set('x-proof-handler', '1'); return new Response(response.body, { status: response.status, headers }); }
    return new Response(null, { status: 404 });
  },
};
