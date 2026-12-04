import fixture from './recovery-credential-inventory-test-worker.mjs';
import { handleRecoveryControl } from '../worker/recovery-control-http.js';
import { custodyHTTPNamespace, handleCustodyRequest } from '../worker/recovery-custody-http.js';
import { bootstrapCustodyDigest } from '../worker/recovery-secret-authority.js';
export * from './recovery-credential-inventory-test-worker.mjs';

const routes = {
  'recovery-preparation': ['MAPI_PREPARATION_ACCESS_AUD','RECOVERY_PRECONDITION_AUTHORITY','verifyPreparation'],
  'restore-schedule': ['MAPI_RESTORE_SCHEDULE_ACCESS_AUD','RECOVERY_RESTORE_AUTHORITY','verifyRestore'],
  'restore-applied': ['MAPI_RESTORE_APPLIED_ACCESS_AUD','RECOVERY_RESTORE_AUTHORITY','verifyApplied'],
  'prior-recovery-snapshot': ['MAPI_PRIOR_SNAPSHOT_ACCESS_AUD','RECOVERY_PRIOR_SNAPSHOT_AUTHORITY','verifyPriorSnapshot'],
  'credential-reconciliation': ['MAPI_CREDENTIAL_RECONCILIATION_ACCESS_AUD','RECOVERY_CREDENTIAL_AUTHORITY','verifyReconciliation'],
  'recovery-reopen': ['MAPI_RECOVERY_REOPEN_ACCESS_AUD','RECOVERY_RELEASE_AUTHORITY','verifyReopen'],
  'secret-ownership': ['MAPI_SECRET_OWNERSHIP_ACCESS_AUD','RECOVERY_OWNER_AUTHORITY','verifyOwnership'],
  'recovery-drain': ['MAPI_RECOVERY_DRAIN_ACCESS_AUD','RECOVERY_DRAIN_AUTHORITY','verifyDrain'],
  'recovery-drain-release': ['MAPI_RECOVERY_DRAIN_RELEASE_ACCESS_AUD','RECOVERY_DRAIN_AUTHORITY','verifyRelease'],
  'client-metadata-create': ['MAPI_CLIENT_METADATA_CREATE_ACCESS_AUD','RECOVERY_CLIENT_METADATA_AUTHORITY','getCreate'],
  'client-metadata-recovery': ['MAPI_CLIENT_METADATA_RECOVERY_ACCESS_AUD','RECOVERY_CLIENT_METADATA_AUTHORITY','getRecovery'],
  'client-revocation': ['MAPI_CLIENT_REVOCATION_ACCESS_AUD','RECOVERY_CLIENT_REVOCATION_AUTHORITY','verifyRevocation'],
  'client-recovery-revocation': ['MAPI_CLIENT_RECOVERY_REVOCATION_ACCESS_AUD','RECOVERY_CLIENT_REVOCATION_AUTHORITY','verifyRecoveryRevocation'],
  'bootstrap-drain': ['MAPI_BOOTSTRAP_DRAIN_ACCESS_AUD','RECOVERY_BOOTSTRAP_DRAIN_AUTHORITY','verifyHold'],
  'source-drain': ['MAPI_SOURCE_DRAIN_ACCESS_AUD','RECOVERY_BOOTSTRAP_SOURCE_DRAIN','verifyHold'],
  'fapi-resolution': ['MAPI_FAPI_RESOLUTION_ACCESS_AUD','FAPI_OUTBOX_RESOLUTION_AUTHORITY','verify'],
};

export default { async fetch(request, env, ctx) {
  if (request.method === 'GET') return new Response(null,{headers:{'x-proof-ready':'1'}});
  if (!env.PROOF_TOKEN || request.headers.get('authorization') !== `Bearer ${env.PROOF_TOKEN}`) return new Response(null,{status:403});
  const url=new URL(request.url);
  if(url.pathname==='/tail-ready'){const label=request.headers.get('x-tail-id');if(!['journey','vault'].includes(label))return new Response(null,{status:400});console.log(`synthetic custody tail-ready ${label}`);return Response.json({ok:true});}
  if (url.pathname.startsWith('/v1/recovery/custody/')) {
    const method=url.pathname.split('/').at(-1);
    const allowed=['putSecret','getWriterSecret','advanceCustodyAudit','verifyCustody'];
    const serve=()=>handleCustodyRequest(request,{[`MAPI_CUSTODY_${method.toUpperCase()}_ACCESS_AUD`]:'probe',RECOVERY_CLIENT_SECRET_AUTHORITY:env.SECRET_AUTHORITY,MAPI_SECRET_CONTROL_TOKEN:'vault_secret'},{access:{aud:'probe'}});
    return allowed.includes(method)?ctx.tracing.enterSpan(`mapi-vault-${method}`,async span=>{const result=await serve();const run=request.headers.get('x-proof-run');if(/^[a-f0-9]{16}$/.test(run??'')&&result.ok)console.log(`synthetic custody ${run} ${method} completed`);const headers=new Headers(result.headers);headers.set('x-proof-trace-id',span.spanContext().traceId);headers.set('x-proof-span-id',span.spanContext().spanId);headers.set('x-proof-traced',String(span.isTraced));return new Response(result.body,{status:result.status,headers});}):serve();
  }
  if (url.pathname === '/trace-control') return ctx.tracing.enterSpan('mapi-trace-control', span=>Response.json({traced:span.isTraced,...span.spanContext()}));
  if (url.pathname === '/suite') {
    const result=await fixture.fetch(request,env,ctx);
    console.log('synthetic custody suite completed', result.status);
    return result;
  }
  if (url.pathname === '/custody-probe') {
    const run=request.headers.get('x-proof-run');if(!/^[a-f0-9]{16}$/.test(run??''))return new Response(null,{status:400});
    return ctx.tracing.enterSpan('mapi-custody-probe', async span => {
    let phase='setup',lastStatus=null;
    try {
      const project=`custody_${run}`,client=`probe_${run}`,version='probe_v1',event='probe_event',issuer='https://issuer.invalid',authority=env.INVENTORY_AUTHORITY.getByName(project),inventory=env.INVENTORY.getByName(project),policy=env.SECRET_POLICY.getByName('global');
      await authority.setEnabled(true);await inventory.initialize('secret',project);await inventory.bootstrap('secret',project,[],[],100);await policy.registerOwner('policy_secret',project,client);
      const vaultTraces={},stageTraces={};const stage=(name,fn)=>ctx.tracing.enterSpan(`mapi-custody-${name}`,s=>{stageTraces[name]={...s.spanContext(),traced:s.isTraced};return fn();});const vault=custodyHTTPNamespace({origin:env.PROOF_ORIGIN,clientId:'probe',clientSecret:env.MAPI_ACCESS_CANARY,controlToken:'vault_secret',fetcher:async(target,options)=>{const response=await env.CUSTODY_STAGING.fetch(target,{...options,headers:{...options.headers,authorization:`Bearer ${env.PROOF_TOKEN}`,'x-proof-run':run}});lastStatus=response.status;vaultTraces[new URL(target).pathname.split('/').at(-1)]={traceId:response.headers.get('x-proof-trace-id'),spanId:response.headers.get('x-proof-span-id'),traced:response.headers.get('x-proof-traced')==='true'};return response;}}).getByName(project);
      phase='store';await stage('store',()=>vault.putSecret('vault_secret',project,client,version,env.MAPI_CUSTODY_CANARY));
      await inventory.recordClient('secret',project,event,client,null,version,'active','d'.repeat(64));await policy.beginWriter('policy_secret',project,event,issuer);
      const row=await inventory.pendingClient('secret',project,event),request={version:1,nonce:'probe_nonce',projectId:project,issuer,eventId:event,clientId:client,credentialVersion:version,sequence:row.sequence};
      phase='read';const secret=await stage('read',()=>vault.getWriterSecret(request));if(secret.secret!==env.MAPI_CUSTODY_CANARY)throw Error('custody secret mismatch');
      await inventory.claimClient('secret',project,event);await inventory.confirmClient('secret',project,event,version,'active');await policy.finishWriter('policy_secret',project,event);
      const snapshot='a'.repeat(64),rows=[{clientId:client,version,state:'active'}],digest=await bootstrapCustodyDigest(project,snapshot,rows);
      await env.CUSTODY_SOURCE.getByName(project).configure(rows);
      const audit={version:1,nonce:'audit_nonce',projectId:project,snapshotDigest:snapshot,clients:1,replayThrough:100,holdId:'probe_hold',clientEvidence:'b'.repeat(64),custodyEvidence:digest,replayEvidence:'c'.repeat(64),rpEvidence:'d'.repeat(64)};
      phase='audit';await stage('audit',async()=>{if(!(await vault.advanceCustodyAudit('vault_secret',audit)).done||!(await vault.verifyCustody(audit)).custodyComplete)throw Error('custody audit failed');});
      console.log(`synthetic custody ${run} journey completed`);
      return Response.json({ok:true,traced:span.isTraced,...span.spanContext(),stageTraces,vaultTraces});
    } catch { return Response.json({error:'custody probe failed',phase,lastStatus},{status:500}); }
    });
  }
  const operation=url.pathname.split('/').at(-1), spec=Object.hasOwn(routes,operation)?routes[operation]:null;
  if (!spec) return new Response(null,{status:404});
  const [audience,binding,method]=spec;
  const namespace={getByName:projectId=>({[method]:async challenge=>{
    if(projectId!==challenge.projectId)throw Error('project mismatch');
    return {...challenge,verified:true,expiresAt:Date.now()+10000};
  }})};
  return handleRecoveryControl(request,{[audience]:'fixture-audience',[binding]:namespace},{access:{aud:request.headers.get('x-proof-audience')||''}});
}};
