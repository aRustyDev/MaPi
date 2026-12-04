import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp,readFile,writeFile,rm,mkdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {prepareFaultEngine} from './prepare-fault-engine.mjs';
const files=['worker.mjs','runtime.mjs','telemetry.mjs','sql.js','wasm_exec.js','kratos.wasm','kratos.memory.txt','identity.schema.txt'];
const hash=b=>createHash('sha256').update(b).digest('hex');
async function setup() {
  const dir=await mkdtemp(join(tmpdir(),'mapi-fault-package-')),source=join(dir,'source');await mkdir(source);
  const artifacts={};for(const file of files){const data=Buffer.from('synthetic '+file);await writeFile(join(source,file),data);artifacts[file]=hash(data);}
  const config={account_id:'a'.repeat(32),compatibility_date:'2026-12-02',workers_dev:false,preview_urls:false,observability:{enabled:false},name:'mapi-kratos-staging-engine',main:'./worker.mjs',rules:[{type:'Text',globs:['**/*.txt'],fallthrough:true}],hyperdrive:[{binding:'KRATOS_POSTGRES',id:'b'.repeat(32)}],services:[{binding:'KRATOS_VERIFIER',service:'mapi-kratos-staging-verifier'}],vars:{KRATOS_PUBLIC_URL:'http://127.0.0.1:8788',KRATOS_UI_URL:'http://127.0.0.1:8788',KRATOS_FIXTURE:'false',KRATOS_ENABLED:'true',KRATOS_TIMINGS:'true'}};
  const contents=Buffer.from(JSON.stringify(config));await writeFile(join(source,'engine.json'),contents);
  const pin={confirmation:'disposable-kratos-fault-engine-227',run:'c'.repeat(24),account:config.account_id,hyperdrive:'d'.repeat(32),protectedHyperdrives:['b'.repeat(32),'e'.repeat(32)],verifier:'mapi-kratos-staging-verifier',engineConfigSha256:hash(contents),artifacts};
  return {dir,source,config,pin,output:join(dir,'output')};
}
test('copies exact reviewed engine artifacts and emits isolated route-free bindings',async()=>{
  const x=await setup();try{
    await prepareFaultEngine(x);const engine=JSON.parse(await readFile(join(x.output,'engine.json'))),local=JSON.parse(await readFile(join(x.output,'local.json')));
    assert.equal(engine.name,'mapi-kratos-fault-'+x.pin.run);assert.equal(engine.hyperdrive[0].id,x.pin.hyperdrive);
    assert.deepEqual({...engine,name:x.config.name,hyperdrive:x.config.hyperdrive},x.config);
    assert.equal(local.services[0].service,engine.name);assert.equal(local.services[0].remote,true);assert.equal(local.workers_dev,false);assert.equal(local.preview_urls,false);assert.equal(local.main,'./fault-engine-local.mjs');assert.equal(local.routes,undefined);
    assert.deepEqual(local.dev,{ip:'127.0.0.1',port:18882});
    for(const file of files)assert.equal(hash(await readFile(join(x.output,file))),x.pin.artifacts[file]);
    await assert.rejects(prepareFaultEngine(x));
  }finally{await rm(x.dir,{recursive:true,force:true});}
});
test('rejects artifact/config drift, source substitution and shared Hyperdrive',async()=>{
  const x=await setup();try{
    await assert.rejects(prepareFaultEngine({...x,pin:{...x.pin,hyperdrive:x.pin.protectedHyperdrives[0]}}));
    await writeFile(join(x.source,'worker.mjs'),'changed');await assert.rejects(prepareFaultEngine(x));
    await writeFile(join(x.source,'worker.mjs'),'synthetic worker.mjs');
    const routed=Buffer.from(JSON.stringify({...x.config,routes:['example.invalid/*']}));await writeFile(join(x.source,'engine.json'),routed);
    await assert.rejects(prepareFaultEngine({...x,pin:{...x.pin,engineConfigSha256:hash(routed)}}));
  }finally{await rm(x.dir,{recursive:true,force:true});}
});
