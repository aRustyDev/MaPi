import { NextgenApplication } from '../worker/app.js';
import { ProjectRegistry as BaseRegistry } from '../worker/registry.js';
import { RecoveryCoordinator } from '../worker/recovery-coordinator.js';
import { recoveryControlHTTPAuthority, handleRecoveryControl } from '../worker/recovery-control-http.js';
export { NextgenApplication };
export class ProjectRegistry extends BaseRegistry {
  constructor(ctx,env){
    const exists=ctx.storage.sql.exec("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='mapi_recovery_epoch_deployments'").toArray().length;
    const deployed=exists?ctx.storage.sql.exec('SELECT object_id,epoch FROM mapi_recovery_epoch_deployments').toArray():[];
    super(ctx,deployed.length?{...env,MAPI_RECOVERY_TARGET_OBJECT:deployed[0].object_id,MAPI_RECOVERY_OBJECT_EPOCHS:JSON.stringify(Object.fromEntries(deployed.map(item=>[item.object_id,item.epoch])))}:env);
  }
  setGenerationForTest(projectId,generation){this.ctx.storage.sql.exec('UPDATE project_routes SET generation=? WHERE project_id=?',generation,projectId);}
  setEpochDeploymentForTest(objectId,epoch){this.ctx.storage.sql.exec('INSERT INTO mapi_recovery_epoch_deployments VALUES (?,?)',objectId,epoch);}
  evict(){this.ctx.abort('synthetic registry restart');}
  productionJournalBlockedForTest(projectId,recoveryId){const previous=this.env.MAPI_LOCAL_TEST;try{this.env.MAPI_LOCAL_TEST='0';try{this.recoveryRestoreStatus('secret',projectId,recoveryId);}catch{return true;}return false;}finally{this.env.MAPI_LOCAL_TEST=previous;}}
}
export class CoordinatorFixture extends RecoveryCoordinator {
  constructor(ctx,env) {
    const state={mode:'deny'};
    const preparation={async verifyPreparation(request){
      if(state.mode==='unavailable') throw Error('independent authority unavailable');
      if(state.mode==='route_change') await env.PROJECT_REGISTRY.getByName('projects').setGenerationForTest(request.projectId,2);
      const acceptable=['good','mismatch','expired','route_change'].includes(state.mode);
      return {...request,nonce:state.mode==='mismatch'?'wrong':request.nonce,writersDrained:acceptable,inventoryLocked:acceptable,backupVerified:acceptable,expiresAt:state.mode==='expired'?Date.now()-1:Date.now()+30000};
    }};
    const transport=recoveryControlHTTPAuthority({origin:'https://authority.example',clientId:'prepare',clientSecret:'secret',operation:'recovery-preparation',fetcher:async(url,options)=>{
      const request=new Request(url,options);if(request.headers.get('cf-access-client-id')!=='prepare'||request.headers.get('cf-access-client-secret')!=='secret')return new Response(null,{status:403});
      return handleRecoveryControl(request,{MAPI_PREPARATION_ACCESS_AUD:'prepare',RECOVERY_PRECONDITION_AUTHORITY:{getByName:()=>preparation}},{access:{aud:'prepare'}});
    }});
    super(ctx,{...env,RECOVERY_PRECONDITION_AUTHORITY:transport});this.fixture=state;
  }
  mode(value){this.fixture.mode=value;}
  evict(){this.ctx.abort('synthetic coordinator restart');}
}
const reject=async(fn)=>{try{await fn()}catch{return}throw Error('expected rejection')};
export default {async fetch(_request,env){
  try {
    const origin='https://prepare.example',otherOrigin='https://other-prepare.example',backupDigest='b'.repeat(64);
    let registry=env.PROJECT_REGISTRY.getByName('projects');const owner=env.NEXTGEN_APPLICATION.getByName('primary'),other=env.NEXTGEN_APPLICATION.getByName('other');
    await registry.reserve(origin,'primary');await registry.reserve(otherOrigin,'other');
    const project=(await owner.provision('Recovery preparation',origin,{projectId:null,origin,objectName:'primary',generation:1})).projectId;
    const otherProject=(await other.provision('Other',otherOrigin,{projectId:null,origin:otherOrigin,objectName:'other',generation:1})).projectId;
    await registry.activate(origin,'primary',project);await registry.activate(otherOrigin,'other',otherProject);
    const otherRoute={projectId:otherProject,origin:otherOrigin,objectName:'other',generation:1};
    await other.addUser('other@example.test','Other-password-123!',otherRoute);
    let coordinator=env.RECOVERY_COORDINATOR.getByName('coordinator');
    for(const mode of ['deny','unavailable','mismatch','expired']) {
      await coordinator.mode(mode);await reject(()=>coordinator.prepare('secret',origin,project,'prepare_1','era_1',backupDigest));
      if((await registry.resolve(origin)).state!=='active')throw Error('failed precondition changed route');
    }
    await coordinator.mode('route_change'); await reject(()=>coordinator.prepare('secret',origin,project,'prepare_1','era_1',backupDigest));
    if((await registry.resolve(origin)).generation!==2 || await registry.recoveryStatus('secret',project)) throw Error('route change created a recovery intent');
    await registry.setGenerationForTest(project,1);
    await coordinator.mode('good');await reject(()=>coordinator.prepare('wrong',origin,project,'prepare_1','era_1',backupDigest));
    const first=await coordinator.prepare('secret',origin,project,'prepare_1','era_1',backupDigest);
    if(first.phase!=='anchored'||first.done||(await registry.resolve(origin)).state!=='recovering')throw Error('recovery was not anchored and fenced');
    await reject(()=>coordinator.prepare('secret',origin,project,'prepare_1','other_era',backupDigest));
    await reject(()=>coordinator.prepare('secret',origin,project,'prepare_1','era_1','c'.repeat(64)));
    await coordinator.mode('deny');await reject(()=>coordinator.prepare('secret',origin,project,'prepare_1','era_1',backupDigest));
    if((await registry.resolve(origin)).state!=='recovering')throw Error('denied retry reopened recovery');
    await reject(()=>coordinator.evict());coordinator=env.RECOVERY_COORDINATOR.getByName('coordinator');await coordinator.mode('good');
    let result;for(let i=0;i<10;i++){result=await coordinator.prepare('secret',origin,project,'prepare_1','era_1',backupDigest);if(result.done)break;}
    if(!result?.done||result.phase!=='prepared'||result.count<1||(await registry.resolve(origin)).state!=='recovering')throw Error('bounded preparation did not resume');
    const objectId=env.NEXTGEN_APPLICATION.idFromName('primary').toString();
    await registry.setEpochDeploymentForTest(objectId,'era_1');
    if(!await registry.productionJournalBlockedForTest(project,'prepare_1'))throw Error('production journal enabled');
    const bookmarkDigest='d'.repeat(64), undoDigest='e'.repeat(64);
    await reject(()=>registry.reserveRecoveryRestore('wrong',project,'prepare_1',bookmarkDigest));
    const reservations=await Promise.all([registry.reserveRecoveryRestore('secret',project,'prepare_1',bookmarkDigest),registry.reserveRecoveryRestore('secret',project,'prepare_1',bookmarkDigest)]);
    if(reservations.some(item=>item.phase!=='reserved'))throw Error('journal reservation retry failed');
    await reject(()=>registry.reserveRecoveryRestore('secret',project,'prepare_1','f'.repeat(64)));
    const claims=await Promise.all([registry.claimRecoveryRestore('secret',project,'prepare_1',bookmarkDigest),registry.claimRecoveryRestore('secret',project,'prepare_1',bookmarkDigest)]);
    if(claims.filter(Boolean).length!==1)throw Error('restore claimed more than once');
    await reject(()=>registry.evict());registry=env.PROJECT_REGISTRY.getByName('projects');
    if((await registry.recoveryRestoreStatus('secret',project,'prepare_1')).journal.phase!=='claimed' || await registry.claimRecoveryRestore('secret',project,'prepare_1',bookmarkDigest))throw Error('ambiguous restore was retried after restart');
    await registry.acknowledgeRecoveryRestore('secret',project,'prepare_1',bookmarkDigest,undoDigest);
    await registry.acknowledgeRecoveryRestore('secret',project,'prepare_1',bookmarkDigest,undoDigest);
    await reject(()=>registry.acknowledgeRecoveryRestore('secret',project,'prepare_1',bookmarkDigest,'f'.repeat(64)));
    if((await registry.recoveryRestoreStatus('secret',project,'prepare_1')).journal.phase!=='scheduled' || (await registry.resolve(origin)).state!=='recovering')throw Error('journal acknowledgment reopened route');
    if((await other.login('other@example.test','Other-password-123!','192.0.2.2',otherRoute)).status!==200)throw Error('other project affected');
    return Response.json({ok:true});
  }catch(error){return Response.json({error:String(error),stack:error?.stack},{status:500});}
}};
