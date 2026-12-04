import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp,readFile,writeFile,chmod,rm,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {validateManifest,item} from './capacity-seed-core.mjs';
const dir=await mkdtemp(join(tmpdir(),'mapi-capacity-manifest-')),path=join(dir,'private.json');
const env={PATH:process.env.PATH,HOME:process.env.HOME,TMPDIR:process.env.TMPDIR,CAPACITY_SYNTHETIC_CONFIRM:'dedicated-kratos-capacity-227',CAPACITY_DB_NAME:'kratos_stage',CAPACITY_SYNTHETIC_DB_NAME:'kratos_stage',CAPACITY_DB_ORIGIN:'db.example.invalid:5432',CAPACITY_DB_ROLE:'migration',CAPACITY_RUNTIME_ROLE:'runtime',CAPACITY_DB_DSN:'postgres://migration:SECRET_SENTINEL@db.example.invalid:5432/kratos_stage?sslmode=verify-full&sslrootcert=%2Ftmp%2Fca',CAPACITY_LANE:'primary',CAPACITY_PROJECT:'proj_a',CAPACITY_ORGANIZATION:'org_a',CAPACITY_NETWORK_ID:'11111111-1111-1111-1111-111111111111',CAPACITY_SENTINEL_ID:'22222222-2222-2222-2222-222222222222',CAPACITY_SENTINEL_MARKER:'a'.repeat(32),CAPACITY_ADMIN_URL:'http://127.0.0.1:8790',CAPACITY_GENERATION:'1',CAPACITY_SCHEMA_VERSION:'1',CAPACITY_COUNT:'6',CAPACITY_PASSWORD_COUNT:'2'};
const run=(action,extra={})=>spawnSync(process.execPath,['src/workers/kratos/capacity-seed.mjs',action,path],{env:{...env,...extra},encoding:'utf8'});
try {
  const created=run('new');assert.equal(created.status,0);assert.equal(created.stdout,'Private capacity manifest created.\n');assert.ok(!created.stdout.includes('SECRET_SENTINEL'));
  assert.equal((await stat(path)).mode&0o777,0o600);
  const m=validateManifest(JSON.parse(await readFile(path,'utf8')));assert.equal(m.count,6);assert.equal(m.passwords.length,2);assert.equal(item(m,0).cohort,'password');assert.equal(item(m,5).cohort,'background');assert.ok(!JSON.stringify(m).includes('SECRET_SENTINEL'));
  assert.equal(run('new').status,1);assert.equal(run('new',{CAPACITY_DB_ROLE:'runtime'}).status,1);assert.equal(run('new',{CAPACITY_DB_DSN:env.CAPACITY_DB_DSN.replace('verify-full','disable')}).status,1);
  assert.throws(()=>validateManifest({...m,admin:'http://example.invalid:8790'}));assert.throws(()=>item(m,6));
  const secondaryAdmin='http://127.0.0.1:18796';
  assert.equal(validateManifest({...m,lane:'secondary',admin:secondaryAdmin}).admin,secondaryAdmin);
  assert.throws(()=>validateManifest({...m,admin:secondaryAdmin}));
  assert.throws(()=>validateManifest({...m,lane:'secondary',admin:secondaryAdmin+'/identities'}));
  assert.equal(validateManifest({...m,lane:'secondary',admin:'http://127.0.0.1:18791'}).admin,'http://127.0.0.1:18791');
  m.pending=true;await writeFile(path,JSON.stringify(m),{mode:0o600});const refused=run('seed');assert.equal(refused.status,1);assert.equal(refused.stdout,'');assert.ok(!refused.stderr.includes('SECRET_SENTINEL'));assert.ok(!refused.stderr.includes(m.passwords[0]));
  await chmod(path,0o644);assert.equal(run('cleanup').status,1);
  console.log('PASS private capacity manifest, target guards and uncertain-dispatch refusal');
} finally {await rm(dir,{recursive:true,force:true});}
