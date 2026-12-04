import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
const dir=resolve(process.argv[2] || ''); if(!process.argv[2])throw Error('expected build');
const cookie=execFileSync(join(dir,'cookie-fixture'),{encoding:'utf8'});
const secret='synthetic-cookie-secret-12345678901234567890', newer='synthetic-rotated-secret-12345678901234567890', foreign='synthetic-foreign-secret-12345678901234567890';
const modules=await Promise.all(['worker.mjs','wasm_exec.js'].map(async path=>({type:'ESModule',path,contents:await readFile(join(dir,path),'utf8')})));
modules.push({type:'CompiledWasm',path:'cookie.wasm',contents:await readFile(join(dir,'cookie.wasm'))});
const scope={projectId:'project-a',orgId:'org-a',database:'db-a',origin:'https://a.example.invalid',objectName:'owner',generation:1,schemaId:'default',schemaVersion:1};
const base={KRATOS_COOKIE_NAME:'ory_kratos_session',COOKIE_SCOPE:scope};
const engine=(name,keys,profile)=>({name,compatibilityDate:'2026-11-25',modules,bindings:{...base,KRATOS_COOKIE_PROFILE:profile,KRATOS_COOKIE_KEYS:JSON.stringify(keys)}});
const mf=new Miniflare(convertV4MiniflareOptions({host:'127.0.0.1',port:0,telemetry:{enabled:false},workers:[
 {name:'caller',compatibilityDate:'2026-11-25',modules:[{type:'ESModule',path:'caller.mjs',contents:`export default {async fetch(r,e){let b=await r.json();return Response.json(await e[b.target].verify(b.scope,b.cookie));}};`}],serviceBindings:{ROTATED:{name:'rotated',entrypoint:'KratosCookieDigest'},FOREIGN:{name:'foreign',entrypoint:'KratosCookieDigest'},UNSUPPORTED:{name:'unsupported',entrypoint:'KratosCookieDigest'}}},
 engine('rotated',[newer,secret],'stage-nonpersistent-v1'),engine('foreign',[foreign],'stage-nonpersistent-v1'),engine('unsupported',[secret],'other')]}));
try {
 const call=async(target,value=cookie,s=scope)=>(await mf.dispatchFetch('http://fixture/',{method:'POST',body:JSON.stringify({target,scope:s,cookie:value})})).json();
 const result=await call('ROTATED'); assert.deepEqual(result,{status:'verified',digest:createHash('sha256').update('synthetic-token').digest('hex')});
 assert.deepEqual(await call('FOREIGN'),{status:'invalid'}); assert.deepEqual(await call('UNSUPPORTED'),{status:'unavailable'});
 assert.deepEqual(await call('ROTATED',cookie.slice(0,-2)+'xx'),{status:'invalid'});
 assert.deepEqual(await call('ROTATED',cookie,{...scope,projectId:'foreign'}),{status:'unavailable'});
 assert.deepEqual(await call('ROTATED',cookie+'; '+cookie),{status:'invalid'});
 console.log('PASS private workerd cookie digest, rotation and unsupported profile');
} finally {await mf.dispose();}
