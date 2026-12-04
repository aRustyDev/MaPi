// Local workerd only; no deployed service or credential is used.
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
const bundle=await build({entryPoints:['src/workers/kratos/session-test-worker.mjs'],bundle:true,write:false,format:'esm',platform:'browser',external:['cloudflare:workers']});
const runtime=new Miniflare(convertV4MiniflareOptions({host:'127.0.0.1',port:0,telemetry:{enabled:false},workers:[{name:'session-timing',compatibilityDate:'2026-11-25',modules:[{type:'ESModule',path:'fixture.mjs',contents:bundle.outputFiles[0].text}],durableObjects:{SESSIONS:{className:'SessionStore',useSQLite:true}}}]}));
try {
 await runtime.ready;
 const response=await runtime.dispatchFetch('http://fixture.invalid/',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action:'verifyBrowserTiming'})});
 assert.equal(response.status,200);assert.deepEqual(await response.json(),{status:'ok'});
 console.log('PASS numeric browser proof, fallback and denial timing');
} finally {await runtime.dispose();}
