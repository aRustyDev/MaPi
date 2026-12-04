import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, mkdir, writeFile, readFile, stat, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
const exec = promisify(execFile);
const script = resolve('src/workers/machine-held-app/prepare-scope.mjs');
test('scope requires matching fixture IDs and never overwrites outputs', async () => {
 const dir = await mkdtemp(resolve(tmpdir(),'held-scope-'));
 try {
  const p = resolve(dir,'.mapi/machine-held-private'); await mkdir(p,{recursive:true});
  await writeFile(resolve(p,'owner.json'),JSON.stringify({MAPI_MASTER_KEY:'key',MAPI_OPERATOR_TOKEN:'token'}));
  await writeFile(resolve(p,'relay-token.json'),JSON.stringify({token:'a'.repeat(64)}));
  await writeFile(resolve(p,'fixtures.json'),JSON.stringify([{projectId:'proj_a'},{projectId:'proj_b'}]));
  const rows = [{projectId:'proj_a',origin:'https://a.machine-stage.invalid'},{projectId:'proj_wrong',origin:'https://b.machine-stage.invalid'}];
  const input=resolve(dir,'records.json'); await writeFile(input,JSON.stringify(rows));
  await assert.rejects(exec(process.execPath,[script,input],{cwd:dir}));
  rows[1].projectId='proj_b'; await writeFile(input,JSON.stringify(rows));
  await exec(process.execPath,[script,input],{cwd:dir});
  const scope = await readFile(resolve(p,'app-scoped.json'),'utf8');
  assert.deepEqual(JSON.parse(JSON.parse(scope).MAPI_MACHINE_EVIDENCE_SCOPE),rows);
  for (const file of ['scope.json','app-scoped.json','relay.env']) assert.equal((await stat(resolve(p,file))).mode & 0o777,0o600);
  await assert.rejects(exec(process.execPath,[script,input],{cwd:dir}));
  assert.equal(await readFile(resolve(p,'app-scoped.json'),'utf8'),scope);
 } finally { await rm(dir,{recursive:true,force:true}); }
});

test('malformed protected JSON never appears in errors', async () => {
 const dir = await mkdtemp(resolve(tmpdir(),'held-redaction-'));
 try {
  const p=resolve(dir,'.mapi/machine-held-private'); await mkdir(p,{recursive:true});
  const input=resolve(dir,'records.json'); await writeFile(input,JSON.stringify([{projectId:'proj_a',origin:'https://a.machine-stage.invalid'},{projectId:'proj_b',origin:'https://b.machine-stage.invalid'}]));
  await writeFile(resolve(p,'fixtures.json'),'PRIVATE_SENTINEL malformed');
  await assert.rejects(exec(process.execPath,[script,input],{cwd:dir}), error => !String(error.stderr).includes('PRIVATE_SENTINEL') && String(error.stderr).includes('Invalid protected JSON'));
 } finally { await rm(dir,{recursive:true,force:true}); }
});
