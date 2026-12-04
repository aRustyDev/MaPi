// Uses only a synthetic local cookie and a pinned local build directory.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {mkdtemp,mkdir,readFile,rm,readdir,writeFile} from 'node:fs/promises';
import {join,resolve} from 'node:path';
import {tmpdir} from 'node:os';
import {Miniflare,convertV4MiniflareOptions} from 'miniflare';
import {preparePrivateCookie} from './prepare-private.mjs';
const build=resolve(process.argv[2]||'');if(!process.argv[2])throw Error('Provide a local cookie build');
const temp=await mkdtemp(join(tmpdir(),'mapi-cookie-package-')),output=join(temp,'package');let mf;
const sha=b=>createHash('sha256').update(b).digest('hex'),files=['worker.mjs','wasm_exec.js','cookie.wasm'];
try {
 const hashes={};for(const file of files)hashes[file]=sha(await readFile(join(build,file)));
 const scope={projectId:'project-a',orgId:'org-a',database:'db-a',origin:'https://a.example.invalid',objectName:'owner',generation:1,schemaId:'default',schemaVersion:1};
 const pin={confirmation:'private-kratos-cookie-digest-227',account:'a'.repeat(32),kratos:'9d7085948039ffb8960160d4979f71527b5cf4d5',scope,sha256:hashes};
 for(const changed of [{account:[pin.account]},{kratos:'0'.repeat(40)},{scope:{...scope,extra:'bad'}},{sha256:{...hashes,'cookie.wasm':'0'.repeat(64)}}])await assert.rejects(preparePrivateCookie({build,output,pin:{...pin,...changed}}));
 const altered=join(temp,'altered');await mkdir(altered);for(const file of files)await writeFile(join(altered,file),await readFile(join(build,file)));const alteredWorker=Buffer.from('export default {};');await writeFile(join(altered,'worker.mjs'),alteredWorker);
 await assert.rejects(preparePrivateCookie({build:altered,output,pin:{...pin,sha256:{...hashes,'worker.mjs':sha(alteredWorker)}}}));
 const manifest=await preparePrivateCookie({build,output,pin});assert.deepEqual((await readdir(output)).sort(),['cookie.wasm','manifest.json','wasm_exec.js','worker.mjs','wrangler.json']);
 const config=JSON.parse(await readFile(join(output,'wrangler.json')));assert.equal(config.workers_dev,false);assert.equal(config.preview_urls,false);assert.equal(config.routes,undefined);assert.deepEqual(config.secrets.required,['KRATOS_COOKIE_KEYS']);assert.equal(JSON.stringify(config).includes('synthetic-cookie-secret'),false);
 assert.equal(config.name,'mapi-kratos-staging-cookie-digest-227');
 const modules=await Promise.all(['worker.mjs','wasm_exec.js'].map(async path=>({type:'ESModule',path,contents:await readFile(join(output,path),'utf8')})));modules.push({type:'CompiledWasm',path:'cookie.wasm',contents:await readFile(join(output,'cookie.wasm'))});
 const caller=`export default {async fetch(req,env){const input=await req.json();return Response.json(await env.COOKIES.verify(input.scope,input.cookie));}}`;
 mf=new Miniflare(convertV4MiniflareOptions({host:'127.0.0.1',port:0,telemetry:{enabled:false},workers:[{name:'caller',compatibilityDate:'2026-11-25',modules:[{type:'ESModule',path:'caller.mjs',contents:caller}],serviceBindings:{COOKIES:{name:'cookie',entrypoint:'KratosCookieDigest'}}},{name:'cookie',compatibilityDate:'2026-11-25',modules,bindings:{...config.vars,KRATOS_COOKIE_KEYS:JSON.stringify(['synthetic-cookie-secret-12345678901234567890'])}}]}));await mf.ready;
 const cookie=execFileSync(join(build,'cookie-fixture'),{encoding:'utf8'});
 const call=async(s,c)=>{const r=await mf.dispatchFetch('http://caller.test/',{method:'POST',body:JSON.stringify({scope:s,cookie:c})});return r.json();};
 assert.deepEqual(await call(scope,cookie),{status:'verified',digest:sha(Buffer.from('synthetic-token'))});
 assert.deepEqual(await call({...scope,projectId:'foreign'},cookie),{status:'unavailable'});assert.deepEqual(await call(scope,cookie+'; '+cookie),{status:'invalid'});
 assert.equal((await (await mf.getWorker('cookie')).fetch('https://private.invalid/')).status,404);
 const dry=execFileSync('node_modules/.bin/wrangler',['deploy','--dry-run','--config',join(output,'wrangler.json'),'--outdir',join(temp,'dry')],{env:{PATH:process.env.PATH,HOME:process.env.HOME,TMPDIR:process.env.TMPDIR,XDG_CONFIG_HOME:join(temp,'wrangler')},encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:60000});
 assert.match(dry,/Total Upload/);assert(!dry.includes('synthetic-cookie-secret'));
 console.log('PASS private cookie package: exact files, synthetic workerd RPC, route-free dry run');
 console.log('Wasm SHA-256 '+manifest.files['cookie.wasm'].sha256+' bytes '+manifest.files['cookie.wasm'].bytes);
 console.log(dry.split('\n').find(line=>line.includes('Total Upload')));
} finally {await mf?.dispose();await rm(temp,{recursive:true,force:true});}
