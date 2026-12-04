// Explicit composition only: callers provide guarded, private lane operations
// and independent readbacks. Importing this module performs no I/O.
import { createCapacityTraffic } from './capacity-traffic.mjs';
import { observeQualificationCloudflare } from './qualification-cloudflare.mjs';
import { runCapacity } from './capacity-seed-core.mjs';
import { isDeepStrictEqual } from 'node:util';
import { createHash } from 'node:crypto';

const actions=['warm','session','password','browser','management'];
const generic=()=>new Error('Private qualification fixture failed');
const method=(object,name)=>typeof object?.[name]==='function';

// The caller supplies the already guarded database, Admin binding, validated
// private manifest and durable dispatch journal; no DSN is read here.
export function createCapacitySeedLane({db,admin,manifest,journal,batchSize}={}) {
  if(!db || !admin || !manifest || ['afterLock','beforeDispatch','afterDispatch'].some(name=>!method(journal,name)))throw generic();
  const run=async(action,signal)=>runCapacity(db,admin,manifest,action,{
    ...(batchSize===undefined?{}:{batchSize}),
    async afterLock(){signal?.throwIfAborted();await journal.afterLock();signal?.throwIfAborted();},
    async beforeDispatch(){signal?.throwIfAborted();await journal.beforeDispatch();signal?.throwIfAborted();},
    async afterDispatch(){await journal.afterDispatch();signal?.throwIfAborted();},
  });
  return {seed:(input,signal)=>{if(input?.identitiesPerProject!==manifest.count)throw generic();return run('seed',signal);},cleanup:(_input,signal)=>run('cleanup',signal)};
}

// `inspectDeployment` independently reads the private registry, database,
// schema ledger and artifacts. Cloudflare readback verifies the exact routing
// and origins, rather than replacing those observations with reviewed pins.
export function createQualificationObserver({cloudflarePin,runtimeHyperdriveIds,credentials,inspectDeployment,fetcher}={}) {
  if(typeof inspectDeployment!=='function' || !Array.isArray(runtimeHyperdriveIds) || runtimeHyperdriveIds.length!==2 ||
     runtimeHyperdriveIds.some(id=>typeof id!=='string' || !/^[a-f0-9]{32}$/.test(id)) || new Set(runtimeHyperdriveIds).size!==2 ||
     !Array.isArray(cloudflarePin?.hyperdrive) || runtimeHyperdriveIds.some(id=>!cloudflarePin.hyperdrive.some(pin=>pin?.id===id)))throw generic();
  const laneDigests=runtimeHyperdriveIds.map(id=>createHash('sha256').update(id).digest('hex'));
  return async (_input,signal)=>{
    try {
      const [deployment,cloudflare]=await Promise.all([
        inspectDeployment(undefined,signal),
        observeQualificationCloudflare(cloudflarePin,{...credentials,fetcher,signal}),
      ]);
      const fields=({role,name,version,deployment,traffic,uploadBytes,startupMs})=>({role,name,version,deployment,traffic,uploadBytes,startupMs});
      const sort=values=>values.map(fields).sort((a,b)=>a.name.localeCompare(b.name));
      const lanes=laneDigests.map(digest=>cloudflare.hyperdrive.filter(row=>row.configuration===digest));
      if(deployment.account!==cloudflarePin.account || !Array.isArray(deployment.projects) || deployment.projects.length!==2 || lanes.some(matches=>matches.length!==1) ||
         deployment.projects.some((project,i)=>project.hyperdrive!==lanes[i][0].configuration || project.database!==lanes[i][0].database) ||
         !Array.isArray(deployment.workers) || !isDeepStrictEqual(sort(deployment.workers),sort(cloudflare.workers))) throw generic();
      return deployment;
    } catch {throw generic();}
  };
}

export function createQualificationFixture({lanes,trafficOptions,inspect,observe,metrics,originUnavailable,characterize,trafficFactory=createCapacityTraffic}={}) {
  if(!Array.isArray(lanes) || lanes.length!==2 || lanes.some(lane=>!method(lane,'seed') || !method(lane,'cleanup')) ||
     [inspect,observe,metrics,originUnavailable,characterize,trafficFactory].some(fn=>typeof fn!=='function')) throw generic();
  let phase='new',traffic,cleanupPromise,preparing;
  async function invoke(fn,...args) {try {return await fn(...args);} catch {throw generic();}}
  const fixture={
    observe(input,signal) {return invoke(observe,input,signal);},
    prepare(input,signal) {
      if(phase!=='new' || !Number.isSafeInteger(input?.identitiesPerProject) || input.identitiesPerProject<1) throw generic();
      phase='preparing';
      preparing=(async()=>{
      for(const lane of lanes) {
        if(phase!=='preparing')throw generic();
        signal?.throwIfAborted();
        const result=await invoke(lane.seed.bind(lane),input,signal);
        if(result?.count!==input.identitiesPerProject) throw generic();
      }
      if(phase!=='preparing')throw generic();
      signal?.throwIfAborted();
      const proof=await invoke(inspect,{phase:'prepared',identitiesPerProject:input.identitiesPerProject},signal);
      if(!Array.isArray(proof?.counts) || proof.counts.length!==2 || proof.counts.some(n=>n!==input.identitiesPerProject) || proof.isolationVerified!==true || !proof.stockArgon2 || !proof.observedArgon2) throw generic();
      signal?.throwIfAborted();
      if(phase!=='preparing')throw generic();
      traffic=await invoke(trafficFactory,trafficOptions);
      if(!method(traffic,'close') || actions.some(action=>!method(traffic,action))) throw generic();
      if(phase!=='preparing' || signal?.aborted)throw generic();
      phase='ready';return {counts:proof.counts,isolationVerified:true,stockArgon2:proof.stockArgon2,observedArgon2:proof.observedArgon2};
      })();return preparing;
    },
    metrics(input,signal) {return invoke(metrics,input,signal);},
    originUnavailable(input,signal) {return invoke(originUnavailable,input,signal);},
    characterize(input,signal) {return invoke(characterize,input,signal);},
    cleanup(_input,signal) {
      if(cleanupPromise)return cleanupPromise;
      phase='closing';
      cleanupPromise=(async()=>{
        let verified=true;
        if(preparing)await preparing.catch(()=>{});
        if(traffic) {
          let closed;try {closed=await traffic.close();}catch{return {verified:false};}
          if(closed?.contextsClosed!==true)return {verified:false};
          if(closed.cleanupComplete!==true)verified=false;
        }
        for(const lane of lanes) {
          if(signal?.aborted)return {verified:false};
          try {const result=await lane.cleanup(undefined,signal);if(result?.count!==0)verified=false;}catch{verified=false;}
        }
        if(signal?.aborted)return {verified:false};
        try {const proof=await inspect({phase:'cleaned'},signal);if(proof?.verified!==true)verified=false;}catch{verified=false;}
        phase='closed';return {verified};
      })().finally(()=>{cleanupPromise=undefined;});return cleanupPromise;
    },
  };
  for(const action of actions)fixture[action]=(input,signal)=>{
    if(phase!=='ready')return Promise.reject(generic());
    return invoke(traffic[action].bind(traffic),input,signal);
  };
  return fixture;
}
