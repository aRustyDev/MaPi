import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {resolve} from 'node:path';
import {once} from 'node:events';
const exec = promisify(execFile), script = resolve('src/workers/machine-held-app/bootstrap.mjs');
test('bootstrap ignores proxy configuration and refuses overwrite', async () => {
 const dir=await mkdtemp(resolve(tmpdir(),'held-bootstrap-')); const requests=[];
 const server=createServer(async (req,res)=>{let body='';for await(const c of req) body+=c;requests.push({path:req.url,gate:req.headers['x-fixture-gate'],auth:req.headers.authorization});res.setHeader('content-type','application/json');res.end(JSON.stringify(req.url==='/identity'?{service:'mapi-machine-held-private-staging'}:{projectId:req.url.endsWith('/init')?'proj_a':'proj_b'}));});
 try {
  const p=resolve(dir,'.mapi/machine-held-private');await mkdir(p,{recursive:true});
  await writeFile(resolve(p,'owner.json'),JSON.stringify({MAPI_OPERATOR_TOKEN:'secret'}));await writeFile(resolve(p,'relay-token.json'),JSON.stringify({token:'a'.repeat(64)}));
  server.listen(0,'127.0.0.1');await once(server,'listening');
  const args=[script,`http://127.0.0.1:${server.address().port}`], options={cwd:dir,env:{...process.env,HTTP_PROXY:'http://127.0.0.1:1',HTTPS_PROXY:'http://127.0.0.1:1',ALL_PROXY:'http://127.0.0.1:1',NO_PROXY:''}};
  await exec(process.execPath,args,options);assert.equal(requests.length,3);assert.ok(requests.every(x=>x.gate==='a'.repeat(64)));assert.ok(requests.slice(1).every(x=>x.auth==='Bearer secret'));
  assert.deepEqual(JSON.parse(await readFile(resolve(p,'fixtures.json'),'utf8')).map(x=>x.projectId),['proj_a','proj_b']);
  await assert.rejects(exec(process.execPath,args,options));assert.equal(requests.length,3);
 } finally {server.close();await rm(dir,{recursive:true,force:true});}
});
