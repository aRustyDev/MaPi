import assert from 'node:assert/strict'; import {build} from 'esbuild'; import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
const pin={caseDigest:'a'.repeat(64),bindingDigest:'b'.repeat(64),hydraVersion:'11111111-1111-1111-1111-111111111111',kratosVersion:'22222222-2222-2222-2222-222222222222'};
const bundle=async file=>(await build({entryPoints:[new URL(file,import.meta.url).pathname],bundle:true,write:false,format:'esm',platform:'browser',external:['cloudflare:workers']})).outputFiles[0].text;
const [adapter,fixture]=await Promise.all([bundle('./worker.mjs'),bundle('./fixture.mjs')]);
const modules=(path,contents)=>[{type:'ESModule',path,contents}];
const mf=new Miniflare(convertV4MiniflareOptions({host:'127.0.0.1',port:0,telemetry:{enabled:false},workers:[
 {name:'caller',compatibilityDate:'2026-11-25',modules:modules('caller.mjs',`export default {async fetch(r,e){const x=await r.json();return Response.json(await e[x.target].refresh(x.proof));}};`),serviceBindings:{ON:{name:'adapter',entrypoint:'FixedRefreshDenial'},OFF:{name:'off',entrypoint:'FixedRefreshDenial'},LEAK:{name:'leak',entrypoint:'FixedRefreshDenial'}}},
 ...['adapter','off','leak'].map(name=>({name,compatibilityDate:'2026-11-25',modules:modules('adapter.mjs',adapter),bindings:{RACE_MODE:name==='off'?'off':'synthetic',RACE_PIN:pin,HYDRA_ORIGIN:'https://issuer.example.invalid'},serviceBindings:{AUTH:{name:'fixture',entrypoint:'Auth'},CASE:{name:'fixture',entrypoint:'Case'},INPUT:{name:'fixture',entrypoint:'Input'},HYDRA:name==='leak'?'bad-hydra':'fixture'}})),
 {name:'fixture',compatibilityDate:'2026-11-25',modules:modules('fixture.mjs',fixture),bindings:{RACE_PIN:pin}},
 {name:'bad-hydra',compatibilityDate:'2026-11-25',modules:modules('bad.mjs',`export default {fetch(){return Response.json({error:'invalid_grant',access_token:'synthetic-secret'},{status:400});}};`)},
]}));
try {
 const call=async(target,proof='a'.repeat(64))=>(await mf.dispatchFetch('http://fixture/',{method:'POST',body:JSON.stringify({target,proof})})).json();
 assert.deepEqual(await call('ON'),{status:400,error:'invalid_grant',tokenFree:true});
 assert.deepEqual(await call('ON','b'.repeat(64)),{status:'unavailable'});
 assert.deepEqual(await call('OFF'),{status:'unavailable'});
 assert.deepEqual(await call('LEAK'),{status:'unavailable'});
 console.log('PASS route-free fixed refresh adapter and token-free response checks');
} finally {await mf.dispose();}
