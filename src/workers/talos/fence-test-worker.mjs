// Local-only workerd harness; never deploy.
import { TalosProject as Runtime } from './runtime.mjs';
export class TalosProject extends Runtime {
  fail = false;
  failJournal = false;
  beforeFenceJournal() { if (this.failJournal) {this.failJournal=false; throw Error("injected journal failure");} }
  injectJournal() { this.failJournal=true; }
  disableFence() { this.env.TALOS_ADMIN_FENCE = '0'; }
  beforeAudit() { if (this.fail) {this.fail=false; throw Error('injected');} }
  inject() { this.fail=true; }
  snapshot() { this.initialize(); return {keys:this.ctx.storage.sql.exec('SELECT count(*) AS n FROM issued_api_keys').one().n,audits:this.ctx.storage.sql.exec('SELECT count(*) AS n FROM mapi_lifecycle_audit').one().n}; }
}
export default { async fetch(req,env) {
 const input=await req.json(); const obj=env.PROJECTS.getByName(input.project ?? 'proj_a');
 try {
  if(input.op==='commit') return Response.json(await obj.commitPreparedLifecycle(input.intent,input.request));
  if(input.op==='resolve') return Response.json(await obj.resolvePreparedLifecycle(input.intent));
  if(input.op==='verify') return Response.json(await obj.fixtureVerify(input.project,input.token,input.credential));
  if(input.op==='machineVerify') return Response.json(await obj.verifyMachine(input.input));
  if(input.op==='machineGeneration') return Response.json(await obj.checkMachineGeneration(input.input));
  if(input.op==='detail') return Response.json(await obj.fixtureDetail(input.project,input.token,input.id));
  if(input.op==='audit') return Response.json(await obj.fixtureAudit(input.project,input.token,input.id));
  if(input.op==='raw') return Response.json(await obj.call('talos_request',input.request));
  if(input.op==='legacy') return Response.json(await obj.handleAuthorizedIssue(input.request,'principal'));
  if(input.op==='handle') return Response.json(await obj.handle(input.request));
  if(input.op==='receipt') return Response.json(await obj.getAuthorizedRotationReceipt(input.project,'principal',input.id));
  if(input.op==='snapshot') return Response.json(await obj.snapshot());
  if(input.op==='disableFence') {await obj.disableFence();return Response.json(true);}
  if(input.op==='injectJournal') {await obj.injectJournal();return Response.json(true);}
  if(input.op==='inject') {await obj.inject();return Response.json(true);}
 } catch { return Response.json({error:'rejected'}, {status:400}); }
 return new Response(null,{status:404});
} };
