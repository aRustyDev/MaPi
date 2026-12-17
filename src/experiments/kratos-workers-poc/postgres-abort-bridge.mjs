// Opt-in disposable engine control. The Worker cannot choose SQL, the image,
// container name or target. No port, host path or external network is exposed.
import assert from 'node:assert/strict';
import {execFileSync,spawn} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {once} from 'node:events';
import {setTimeout as wait} from 'node:timers/promises';
import {createInterface} from 'node:readline';

const image=execFileSync('docker',['image','inspect','postgres:17-alpine','--format','{{.Id}}'],{encoding:'utf8'}).trim();
assert.match(image,/^sha256:[a-f0-9]{64}$/);
const script=readFileSync(new URL('postgres-statement.sh',import.meta.url),'utf8');
let current, completed=0;

export async function stop() {
  if (!current) return;
  const {child,closed,name}=current;
  child.stdin.end();
  const [code]=await closed;
  current=null;
  const present=()=>execFileSync('docker',['ps','-aq','--filter','name=^/'+name+'$'],{encoding:'utf8'}).trim();
  for(let i=0;i<20 && present();i++) await wait(100);
  assert.equal(present(),'');
  assert.equal(code,0);
}

export async function handle(request) {
  if (request.url==='http://fixture/hold') {
    assert.ok(!current);
    const name='kratos-abort-'+crypto.randomUUID();
    const child=spawn('docker',['run','--pull=never','--rm','-i','--network=none','--name',name,
      '--user','postgres','--tmpfs','/tmp:rw,nosuid,nodev,mode=1777','--tmpfs','/var/lib/postgresql/data:rw,mode=1777',
      '--entrypoint','sh',image,'-eu','-c',script,'fixture','hold'],{stdio:['pipe','pipe','inherit']});
    const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]();
    current={child,name,closed:once(child,'close'),lines};
    assert.equal((await lines.next()).value,'ACTIVE');
    return new Response('ACTIVE');
  }
  assert.equal(request.url,'http://fixture/cancel');
  assert.ok(current);
  current.child.stdin.end('CANCEL\n');
  assert.match((await current.lines.next()).value ?? '',/^PASS active statement canceled \(57014\), transaction rolled back, neighbor committed, retry committed once$/);
  await stop();
  completed++;
  return new Response('ROLLED_BACK');
}

export function verify() {
  assert.equal(completed,2);
  console.log('PASS two bridged PostgreSQL cancellations, rollback, neighbor, retry and container absence',image);
}
