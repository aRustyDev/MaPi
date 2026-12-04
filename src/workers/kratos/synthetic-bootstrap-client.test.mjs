import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp,rm,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
const temp=await mkdtemp(join(tmpdir(),'mapi-client-test-'));
try {
  const failing=join(temp,'failure.mjs');await writeFile(failing,"globalThis.fetch=async (_url, options)=>{throw Error('sensitive transport detail '+options.headers.authorization)};");
  const success=join(temp,'success.mjs');await writeFile(success,"globalThis.fetch=async ()=>new Response(null,{status:204});");
  const client='src/workers/kratos/synthetic-bootstrap-client.mjs';
  const run=(preload,input)=>spawnSync(process.execPath,['--import',preload,client],{input,encoding:'utf8'});
  const valid='synthetic_token_0123456789_abcdefghijklmnopqrstuvwxyz';
  const injected='SECRET_SENTINEL_0123456789_abcdefgh\nunsafe_header';
  for (const value of [injected,valid+'=',valid+'\r\ntrailing','x'.repeat(513)]) {
    const result=run(failing,value);assert.equal(result.status,1);assert.equal(result.stderr,'Synthetic bootstrap failed.\n');assert.ok(!result.stderr.includes(value));assert.equal(result.stdout,'');
  }
  const failure=run(failing,valid+'\n');assert.equal(failure.status,1);assert.equal(failure.stderr,'Synthetic bootstrap failed.\n');assert.ok(!failure.stderr.includes(valid));
  const ok=run(success,valid+'\n');assert.equal(ok.status,0);assert.equal(ok.stdout,'Synthetic scope initialized.\n');assert.equal(ok.stderr,'');
  console.log('PASS bootstrap client: header-safe tokens and redacted failures');
} finally {await rm(temp,{recursive:true,force:true});}
