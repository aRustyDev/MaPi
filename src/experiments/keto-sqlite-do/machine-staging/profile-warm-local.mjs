// Local synthetic microbenchmark; no service binding or hosted traffic.
import {readFile} from 'node:fs/promises';
import {performance} from 'node:perf_hooks';
import assert from 'node:assert/strict';
import {instantiateReactor} from '../wasi.js';
import policy from './policy.js';
const module=new WebAssembly.Module(await readFile('.mapi/keto-sqlite-do/reactor.wasm'));
const enc=new TextEncoder(),dec=new TextDecoder(), tuple={namespace:'Project',object:'proj_a',relation:'read',subject_set:{namespace:'User',object:'alice'}};
const fact={namespace:'Project',object:'proj_a',relation:'readers',subject_set:{namespace:'User',object:'alice'}};
function create(){return instantiateReactor(module,memory=>({read_tuples(ptr,len,out,cap){const q=JSON.parse(dec.decode(new Uint8Array(memory(),ptr,len)));const rows=q.namespace==='Project'&&q.object==='proj_a'&&q.relation==='readers'?[fact]:[];const bytes=enc.encode(JSON.stringify(rows));if(bytes.length>cap)return -1;new Uint8Array(memory(),out,bytes.length).set(bytes);return bytes.length;}}));}
function put(r,bytes){const p=r.keto_alloc(bytes.length);new Uint8Array(r.memory.buffer,p,bytes.length).set(bytes);}
const old=enc.encode(JSON.stringify({policy,check:tuple})), prepared=enc.encode(JSON.stringify({check:tuple,invocation:'00000000-0000-4000-8000-000000000000'}));
const warm=create();put(warm,enc.encode(policy));assert.equal(warm.keto_prepare_policy(),0);
const memoryBefore=warm.memory.buffer.byteLength;
const fresh=[], retained=[];
for(let i=0;i<25;i++){
 let start=performance.now(),r=create();put(r,old);assert.equal(r.keto_check(),1);fresh.push(performance.now()-start);
 start=performance.now();put(warm,prepared);assert.equal(warm.keto_check_prepared(),1);retained.push(performance.now()-start);
}
for(let i=0;i<231;i++){put(warm,prepared);assert.equal(warm.keto_check_prepared(),1);}
const memoryAfter=warm.memory.buffer.byteLength;
const p=(v,q)=>[...v].sort((a,b)=>a-b)[Math.ceil(v.length*q)-1];
console.log(JSON.stringify({samples:25,warmChecks:256,memoryBefore,memoryAfter,freshMs:{p50:p(fresh,.5),p95:p(fresh,.95)},retainedMs:{p50:p(retained,.5),p95:p(retained,.95)},note:'Node in-process synthetic evaluator only; not hosted CPU or capacity'}));
