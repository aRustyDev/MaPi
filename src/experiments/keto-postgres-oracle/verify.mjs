import assert from 'node:assert/strict';
import { spawn, spawnSync, execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, existsSync, rmSync, mkdirSync, copyFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';

const root = resolve(import.meta.dirname, '../../..'), build = resolve(root, '.mapi/keto-sqlite-do');
const source = resolve(build, 'source'), oracle = resolve(build, 'keto');
const tmp = mkdtempSync(resolve(tmpdir(), 'keto-pg-oracle-'));
const container = `mapi-keto-oracle-${process.pid}-${Date.now()}`;
let server;
let containerAttempted = false;
let dockerEndpoint;
const dockerEnv = { ...process.env };
delete dockerEnv.DOCKER_CONTEXT;
delete dockerEnv.DOCKER_HOST;
const dockerArgs = (...args) => ['--host', dockerEndpoint, ...args];
const docker = (...args) => execFileSync('docker', dockerArgs(...args), { encoding: 'utf8', env: dockerEnv }).trim();
const contextCommand = (...args) => execFileSync('docker', ['context', ...args], { encoding: 'utf8' }).trim();
function requireLocalDocker() {
  // Docker resolves DOCKER_CONTEXT before DOCKER_HOST, then the selected context.
  let endpoint;
  if (process.env.DOCKER_CONTEXT) {
    endpoint = contextCommand('inspect', process.env.DOCKER_CONTEXT, '--format', '{{.Endpoints.docker.Host}}');
  } else if (process.env.DOCKER_HOST) {
    endpoint = process.env.DOCKER_HOST;
  } else {
    const context = contextCommand('show');
    endpoint = contextCommand('inspect', context, '--format', '{{.Endpoints.docker.Host}}');
  }
  // This fixture supports macOS/Linux local Unix sockets only.
  if (process.platform === 'win32' || !/^unix:\/\/\/[^\s]+$/.test(endpoint)) {
    throw new Error('The PostgreSQL fixture requires a local Unix-socket Docker endpoint');
  }
  return endpoint;
}
try {
  dockerEndpoint = requireLocalDocker();
  containerAttempted = true;
  docker('run' , '-d', '--rm', '--name', container, '--pull=never', '-e', 'POSTGRES_PASSWORD=synthetic', '-e', 'POSTGRES_DB=keto', '-p', '127.0.0.1::5432', 'postgres:15.7-alpine');
  for (let i=0; i<600; i++) { if (spawnSync('docker', dockerArgs('exec', container, 'pg_isready', '-h', '127.0.0.1', '-d', 'keto', '-U', 'postgres'), { stdio: 'ignore', env: dockerEnv }).status === 0) break; if (i===599) throw Error('PostgreSQL did not become ready'); await delay(200); }
  const endpoint = docker('port', container, '5432/tcp').split('\n')[0];
  const config = resolve(tmp, 'keto.json');
  const serve = Object.fromEntries(['read','write','metrics','opl'].map(name => [name, {host:'127.0.0.1', port:0, write_listen_file:pathToFileURL(resolve(tmp,name)).href}]));
  writeFileSync(config, JSON.stringify({dsn:`postgres://postgres:synthetic@${endpoint}/keto?sslmode=disable`, namespaces:{location:pathToFileURL(resolve(source,'contrib/rewrites-example/namespaces.keto.ts')).href,experimental_strict_mode:false}, limit:{max_read_depth:16,max_read_width:100},serve,log:{level:'error'}}));
  execFileSync(oracle, ['migrate','up','--yes','--config',config], {stdio:'inherit'});
  server = spawn(oracle, ['serve','--sqa-opt-out','--config',config], {stdio:['ignore','ignore','inherit']});
  for (let i=0;i<200;i++) { if (server.exitCode !== null) throw Error('Keto exited'); if (['read','write'].every(n=>existsSync(resolve(tmp,n)) && readFileSync(resolve(tmp,n),'utf8').trim())) break; if (i===199) throw Error('Keto startup timeout'); await delay(50); }
  const url = n => `http://${readFileSync(resolve(tmp,n),'utf8').trim()}`;
  async function request(base,path,method,body,status,allowed) {
    const r=await fetch(url(base)+path,{method,redirect:'manual',headers:{'content-type':'application/json'},...(body ? {body:JSON.stringify(body)}:{})}); const text=await r.text();
    assert.equal(r.status,status,`${method} ${path}: ${text}`); if (allowed !== undefined) assert.equal(JSON.parse(text).allowed,allowed); return {status:r.status,body:text};
  }
  const tuple={namespace:'File',object:'design',relation:'owners',subject_set:{namespace:'User',object:'bob'}};
  await request('write','/admin/relation-tuples','PATCH',[{action:'insert',relation_tuple:tuple}],204);
  for (const [object,allowed] of [['design',true],['missing',false]]) {
    const check={...tuple,object};
    const query=new URLSearchParams({namespace:'File',object,relation:'owners','subject_set.namespace':'User','subject_set.object':'bob','subject_set.relation':''});
    for (const [suffix,status] of [['',allowed?200:403],['/openapi',200]]) {
      await request('read',`/relation-tuples/check${suffix}`,'POST',check,status,allowed);
      await request('read',`/relation-tuples/check${suffix}?${query}`,'GET',null,status,allowed);
    }
  }
  const sdkdir=resolve(source,'cmd/mapi-keto-oracle-sdk'); mkdirSync(sdkdir,{recursive:true}); copyFileSync(resolve(import.meta.dirname,'sdk.go'),resolve(sdkdir,'main.go'));
  execFileSync('go',['run','-mod=readonly','./cmd/mapi-keto-oracle-sdk'],{cwd:source,stdio:'inherit',env:{...process.env,GOWORK:'off',GOTOOLCHAIN:'go1.26.9',KETO_READ_URL:url('read')}});
  console.log('Native Keto PostgreSQL canonical GET/POST Check allow/deny fixture passed.');
} finally {
  if(server && server.exitCode===null) { server.kill('SIGTERM'); await Promise.race([new Promise(r=>server.once('exit',r)),delay(5000)]); if(server.exitCode===null) server.kill('SIGKILL'); }
  if (containerAttempted) spawnSync('docker', dockerArgs('rm', '-f', container), { stdio: 'ignore', env: dockerEnv });
  rmSync(tmp,{recursive:true,force:true});
}
