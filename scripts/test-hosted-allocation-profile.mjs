import assert from 'node:assert/strict';
import { captureHostedAllocationProfile, hostedProfileNamespace } from './hosted-allocation-profile.mjs';

const target={accountId:'a'.repeat(32),workerName:'mapi-recovery-proof-0123456789abcdef',className:'ProofOwner',token:'synthetic-token'};
const namespaceId='b'.repeat(32),actorId='c'.repeat(64);
const namespace=await hostedProfileNamespace({...target,fetcher:async(url,options)=>{assert(url.includes('/durable_objects/namespaces?'));assert.equal(options.headers.authorization,'Bearer synthetic-token');return Response.json({success:true,result:[{id:'d'.repeat(32),class:'ProofOwner',script:'other'},{id:namespaceId,class:'ProofOwner',script:target.workerName}],result_info:{total_pages:1}});}});
assert.equal(namespace,namespaceId);
await assert.rejects(()=>hostedProfileNamespace({...target,workerName:'production',fetcher:async()=>{throw Error('must not query');}}),/invalid disposable profiling target/);
await assert.rejects(()=>hostedProfileNamespace({...target,fetcher:async()=>Response.json({success:true,result:[],result_info:{total_pages:1}})}),/namespace not found/);
const result=await captureHostedAllocationProfile({...target,namespaceId,actorId,durationMs:1000,fetcher:async(url,options)=>{assert(url.includes(`/workers/${target.workerName}/versions/latest-deployed/profile`));assert.deepEqual(JSON.parse(options.body),{duration_ms:1000,profile_type:'heap',namespace_id:namespaceId,actor_id:actorId});return new Response(new Uint8Array([0x1f,0x8b,0x01]),{status:200});}});
assert(result.ok);assert.equal(result.bytes.length,3);
const denied=await captureHostedAllocationProfile({...target,namespaceId,actorId,durationMs:1000,fetcher:async()=>new Response('private body',{status:403})});assert.equal(denied.status,403);assert(!JSON.stringify(denied).includes('private body'));
const inactive=await captureHostedAllocationProfile({...target,namespaceId,actorId,durationMs:1000,fetcher:async()=>Response.json({errors:[{code:1001,message:'No recent executions were found for this Worker.'}]},{status:404})});assert.equal(inactive.category,'no-recent-executions');assert.deepEqual(inactive.codes,[1001]);
await assert.rejects(()=>captureHostedAllocationProfile({...target,workerName:'production',namespaceId,actorId,fetcher:async()=>{throw Error('must not query');}}),/invalid disposable profiling target/);
const invalid=await captureHostedAllocationProfile({...target,namespaceId,actorId,durationMs:1000,fetcher:async()=>new Response('not pprof')});assert.equal(invalid.category,'unexpected-format');assert(!JSON.stringify(invalid).includes('not pprof'));
const decoded=await captureHostedAllocationProfile({...target,namespaceId,actorId,durationMs:1000,fetcher:async()=>new Response(new Uint8Array([0x0a,0x01,0x00]),{headers:{'content-encoding':'gzip'}})});assert(decoded.ok);assert.equal(decoded.format,'protobuf-candidate');assert.deepEqual([...decoded.bytes.subarray(0,2)],[0x1f,0x8b]);
console.log('Allocation profiling is restricted to the named disposable fixture and bounds its output.');
