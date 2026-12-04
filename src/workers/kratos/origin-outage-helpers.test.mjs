import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createServer} from 'node:http';
import {cleanupAll, waitForVerifier} from './origin-outage-helpers.mjs';

const server=createServer((_req,res)=>res.writeHead(204).end());
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const port=server.address().port;
// Another process supplies a plausible health response; this child never owns it.
const child=spawn(process.execPath,['-e',`require('node:net').createServer().listen(${port},'127.0.0.1')`],{stdio:'ignore'});
try {await assert.rejects(waitForVerifier(child,port,{attempts:50}),/exited before readiness/);}
finally {if(child.exitCode===null && child.signalCode===null){const done=once(child,'exit');child.kill();await done;} await new Promise(resolve=>server.close(resolve));}
const attempted=[];
await assert.rejects(cleanupAll([
  ()=>{attempted.push('runtime');throw Error('dispose failed');},
  ()=>{attempted.push('child');},
  ()=>{attempted.push('first container');throw Error('container failed');},
  ()=>{attempted.push('second container');},
  ()=>{attempted.push('directory');},
]),error=>error instanceof AggregateError && error.errors.length===2);
assert.deepEqual(attempted,['runtime','child','first container','second container','directory']);
console.log('PASS verifier listener ownership and complete cleanup after failures');
