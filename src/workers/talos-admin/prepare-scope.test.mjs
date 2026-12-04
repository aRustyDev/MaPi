import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,mkdir,writeFile,readFile,rm,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
const exec=promisify(execFile), script=resolve('src/workers/talos-admin/prepare-scope.mjs');
test('prepares identical two-project scopes without overwriting or exposing malformed input',async()=>{
 const dir=await mkdtemp(resolve(tmpdir(),'talos-admin-scope-'));
 try {
  const p=resolve(dir,'.mapi/talos-admin-private');await mkdir(p,{recursive:true});
  await writeFile(resolve(p,'owner.json'),JSON.stringify({MAPI_MASTER_KEY:'secret',MAPI_TALOS_ADMIN_CONTROL_TOKEN:'control'}));
  await writeFile(resolve(p,'talos.json'),JSON.stringify({TALOS_HMAC:'hmac',TALOS_ADMIN_EVIDENCE_TOKEN:'a'.repeat(64)}));
  const file=resolve(dir,'fixtures.json');await writeFile(file,'PRIVATE_SECRET malformed');
  await assert.rejects(exec(process.execPath,[script,file],{cwd:dir}),e=>!e.stderr.includes('PRIVATE_SECRET'));
  await writeFile(file,JSON.stringify([{projectId:'proj_a'},{projectId:'proj_a'}]));await assert.rejects(exec(process.execPath,[script,file],{cwd:dir}));
  await writeFile(file,JSON.stringify([{projectId:'proj_a'},{projectId:'proj_b'}]));await exec(process.execPath,[script,file],{cwd:dir});
  for(const [name,key] of [['owner-scoped','MAPI_TALOS_ADMIN_PROJECTS'],['talos-scoped','TALOS_ADMIN_FENCE_PROJECTS'],['evaluator-scoped','MAPI_TALOS_ADMIN_PROJECTS']]) {const file=resolve(p,`${name}.json`), value=JSON.parse(await readFile(file,'utf8'));assert.deepEqual(JSON.parse(value[key]),['proj_a','proj_b']);assert.equal((await stat(file)).mode&0o777,0o600);}
  const before=await readFile(resolve(p,'owner-scoped.json'),'utf8');await assert.rejects(exec(process.execPath,[script,file],{cwd:dir}));assert.equal(await readFile(resolve(p,'owner-scoped.json'),'utf8'),before);
 } finally {await rm(dir,{recursive:true,force:true});}
});
