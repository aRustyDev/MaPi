import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { mkdtempSync,writeFileSync,readFileSync,chmodSync,rmSync,statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { parseEnv } from 'node:util';
const script=resolve('src/workers/machine-held-outage/prepare.mjs');
test('protects ordered scopes and refuses overwrite or insecure input',()=>{
 const dir=mkdtempSync(resolve(tmpdir(),'outage-'));try{
 const input=resolve(dir,'fixtures'),secret=resolve(dir,'secret'),env=resolve(dir,'env');
 writeFileSync(input,JSON.stringify([{projectId:'proj_a',tenantId:'a',principalId:'a'},{projectId:'proj_b',tenantId:'b',principalId:'b'}]),{mode:0o600});
 const run=(mode,out)=>spawnSync(process.execPath,[script,mode,input,out]);
 assert.equal(run('secret',secret).status,0);assert.deepEqual(JSON.parse(JSON.parse(readFileSync(secret,'utf8')).SYNTHETIC_PROJECTS),['proj_a','proj_b']);
 assert.equal(run('loopback',env).status,0);const parsed=parseEnv(readFileSync(env,'utf8'));assert.deepEqual(JSON.parse(parsed.OUTAGE_LOOPBACK_PROJECTS),['proj_a','proj_b']);assert.match(parsed.OUTAGE_LOOPBACK_TOKEN,/^[a-f0-9]{64}$/);assert.equal(statSync(env).mode&0o777,0o600);
 assert.notEqual(run('loopback',env).status,0);chmodSync(input,0o644);assert.notEqual(run('secret',resolve(dir,'other')).status,0);
 }finally{rmSync(dir,{recursive:true,force:true});}
});
