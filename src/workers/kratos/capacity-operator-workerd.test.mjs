import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
const code=await readFile(new URL('./capacity-operator-local-proxy.mjs',import.meta.url),'utf8');
const backend=`import {WorkerEntrypoint} from 'cloudflare:workers';export class Operator extends WorkerEntrypoint {read(v){if(v.projectId!=='proj_synthetic_a'||v.operator!=='a'.repeat(43)||v.action!=='list'||v.limit!==1||v.cursor!=='')return {status:'denied'};return {status:'ok',identities:[{id:'private'}]};}} export default {fetch(){return new Response(null,{status:404});}};`;
const mf=new Miniflare(convertV4MiniflareOptions({host:'127.0.0.1',port:0,telemetry:{enabled:false},workers:[
  {name:'bridge',compatibilityDate:'2026-11-25',modules:[{type:'ESModule',path:'bridge.mjs',contents:code}],bindings:{LOCAL_PORT:'18880',PROJECT_ID:'proj_synthetic_a'},serviceBindings:{OPERATOR:{name:'operator',entrypoint:'Operator'}}},
  {name:'operator',compatibilityDate:'2026-11-25',modules:[{type:'ESModule',path:'operator.mjs',contents:backend}]}
]}));
try {
  const call=token=>mf.dispatchFetch('http://127.0.0.1:18880/read',{method:'POST',headers:{authorization:token}});
  const ok=await call('a'.repeat(43));assert.equal(ok.status,200);assert.deepEqual(await ok.json(),{status:'ok',projectId:'proj_synthetic_a'});
  const denied=await call('b'.repeat(43));assert.equal(denied.status,200);assert.deepEqual(await denied.json(),{status:'denied'});
  assert.equal((await mf.dispatchFetch('http://127.0.0.1:18881/read',{method:'POST',headers:{authorization:'a'.repeat(43)}})).status,404);
  console.log('PASS local workerd operator bridge private RPC and status projection');
} finally {await mf.dispose();}
