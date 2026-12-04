import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { localOperatorChannel } from './smoke-channel.mjs';

const received=[];
const server=createServer((req,res)=>{
  const chunks=[]; req.on('data',chunk=>chunks.push(chunk)); req.on('end',()=>{ received.push({method:req.method,headers:req.headers,body:Buffer.concat(chunks).toString()}); res.writeHead(400); res.end(); });
});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
try {
  const gate='a'.repeat(43), credential='b'.repeat(43);
  const channel=localOperatorChannel(`http://127.0.0.1:${server.address().port}/operator`,gate,()=>true);
  assert.equal(await channel.probe(),false);
  await assert.rejects(channel.post({lane:'primary',read:{operator:credential}}),{message:'Local operator proxy unavailable'});
  assert.equal(received.length,2);
  for (const request of received) {
    assert.equal(request.method,'GET');
    assert.equal(request.headers['x-mapi-local-gate'],undefined);
    assert.equal(request.body,'');
    assert(!JSON.stringify(request).includes(gate));
    assert(!JSON.stringify(request).includes(credential));
  }
  const stopped=localOperatorChannel(`http://127.0.0.1:${server.address().port}/operator`,gate,()=>false);
  await assert.rejects(stopped.post({read:{operator:credential}}),{message:'Local operator proxy unavailable'});
  assert.equal(received.length,2);
} finally { await new Promise(resolve=>server.close(resolve)); }
console.log('PASS foreign loopback 400 receives no gate or operator credential');
