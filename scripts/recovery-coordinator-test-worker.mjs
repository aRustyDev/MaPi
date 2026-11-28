import { NextgenApplication } from '../worker/app.js';
import { ProjectRegistry as BaseRegistry } from '../worker/registry.js';
import { RecoveryCoordinator } from '../worker/recovery-coordinator.js';
export { NextgenApplication };
export class ProjectRegistry extends BaseRegistry {
  setGenerationForTest(projectId,generation){this.ctx.storage.sql.exec('UPDATE project_routes SET generation=? WHERE project_id=?',generation,projectId);}
}
export class CoordinatorFixture extends RecoveryCoordinator {
  constructor(ctx,env) {
    const state={mode:'deny'};
    super(ctx,{...env,RECOVERY_PRECONDITION_AUTHORITY:{async verifyPreparation(request){
      if(state.mode==='unavailable') throw Error('independent authority unavailable');
      if(state.mode==='route_change') await env.PROJECT_REGISTRY.getByName('projects').setGenerationForTest(request.projectId,2);
      const acceptable=['good','mismatch','expired','route_change'].includes(state.mode);
      return {...request,nonce:state.mode==='mismatch'?'wrong':request.nonce,writersDrained:acceptable,inventoryLocked:acceptable,backupVerified:acceptable,expiresAt:state.mode==='expired'?Date.now()-1:Date.now()+30000};
    }}});this.fixture=state;
  }
  mode(value){this.fixture.mode=value;}
  evict(){this.ctx.abort('synthetic coordinator restart');}
}
const reject=async(fn)=>{try{await fn()}catch{return}throw Error('expected rejection')};
export default {async fetch(_request,env){
  try {
    const origin='https://prepare.example',otherOrigin='https://other-prepare.example',backupDigest='b'.repeat(64);
    const registry=env.PROJECT_REGISTRY.getByName('projects'),owner=env.NEXTGEN_APPLICATION.getByName('primary'),other=env.NEXTGEN_APPLICATION.getByName('other');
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
    if((await other.login('other@example.test','Other-password-123!','192.0.2.2',otherRoute)).status!==200)throw Error('other project affected');
    return Response.json({ok:true});
  }catch(error){return Response.json({error:String(error),stack:error?.stack},{status:500});}
}};
