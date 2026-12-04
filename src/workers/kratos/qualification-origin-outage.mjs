// An explicitly wired, disposable origin only. This module performs no I/O on import.
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {isAbsolute} from 'node:path';
const execute=promisify(execFile);
const fail=()=>new Error('Disposable origin outage check failed');
const uuid=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const hex32=/^[0-9a-f]{32}$/;
const hex64=/^[0-9a-f]{64}$/;
const count=n=>Number.isSafeInteger(n)&&n>=0;
export function validateOutagePin(pin) {
  if(pin?.confirmation!=='disposable-kratos-origin-outage-227' || !hex64.test(pin.containerId||'') ||
     !/^[a-f0-9]{24}$/.test(pin.run||'') || pin.containerName!==`mapi-outage-${pin.run}` ||
     typeof pin.dockerSocket!=='string' || !isAbsolute(pin.dockerSocket) || /[\x00-\x20]/.test(pin.dockerSocket) ||
     !Number.isInteger(pin.port) || pin.port<1024 || pin.port>65535 ||
     !/^db-[a-f0-9]{24}\.outage\.invalid$/.test(pin.hostname||'') || pin.hostname!==`db-${pin.run}.outage.invalid` ||
     !uuid.test(pin.tunnel||'') || !uuid.test(pin.vpcService||'') || !uuid.test(pin.ca||'') ||
     !hex32.test(pin.hyperdrive||'') || !hex32.test(pin.neighborHyperdrive||'') || pin.hyperdrive===pin.neighborHyperdrive ||
     !hex64.test(pin.engineVersionDigest||'') || !hex64.test(pin.neighborVersionDigest||'')) throw fail();
  return pin;
}

// The full immutable container ID and independent run label must match before
// either stop or restart. Docker errors and inspect output are not exposed.
export function createDisposablePostgresController(pin,{docker=execute}={}) {
  pin=Object.freeze({...validateOutagePin(pin)});
  const call=async args=>{try{return (await docker('docker',['--host',`unix://${pin.dockerSocket}`,...args],{timeout:15000,maxBuffer:1024*1024,env:{PATH:process.env.PATH,HOME:process.env.HOME}})).stdout;}catch{throw fail();}};
  async function inspect(expectedRunning) {
    let data;try{data=JSON.parse(await call(['inspect',pin.containerId]));}catch{throw fail();}const item=data?.[0];
    const bindings=item?.HostConfig?.PortBindings;
    const ports=bindings?.['5432/tcp'];
    if(!Array.isArray(data) || data.length!==1 || item?.Id!==pin.containerId || item.Name!==`/${pin.containerName}` ||
       item.Config?.Labels?.['mapi.fixture']!=='origin-outage-227' || item.Config?.Labels?.['mapi.run']!==pin.run ||
       item.Config?.Image!=='postgres:17-alpine' || item.HostConfig?.NetworkMode==='host' ||
       !bindings || Object.keys(bindings).length!==1 || !Array.isArray(ports) || ports.length!==1 ||
       ports[0].HostIp!=='127.0.0.1' || ports[0].HostPort!==String(pin.port) || item.State?.Running!==expectedRunning)throw fail();
  }
  return {
    async stop(onDispatch){if(typeof onDispatch!=='function')throw fail();await inspect(true);onDispatch();await call(['stop','--time','0',pin.containerId]);await inspect(false);},
    async restore(){
      // Inspect exact identity even if stop itself failed; never start another container.
      let running=true;try{await inspect(true);}catch{running=false;await inspect(false);}
      if(!running){await call(['start',pin.containerId]);await inspect(true);}
    },
  };
}

// Probes are private, scoped adapters supplied by the qualification fixture.
// verifyPin independently checks live tunnel/VPC/Hyperdrive, TLS, both Worker
// bindings and the dedicated origin before any stop. It must not provision.
export function createOriginUnavailable({pin,verifyPin,controller,session,password,preparePassword,sessionCount,waitReady}={}) {
  pin=Object.freeze({...validateOutagePin(pin)});
  if([verifyPin,session,password,preparePassword,sessionCount,waitReady,controller?.stop,controller?.restore].some(fn=>typeof fn!=='function'))throw fail();
  let running=false;
  return async (_input,signal)=>{
    if(running)throw fail();running=true;let attempted=false,passed=false,before;
    try {
      signal?.throwIfAborted();
      if(await verifyPin(pin,signal)!==true)throw fail();
      if((await session(0,signal))?.status!=='active' || (await session(1,signal))?.status!=='active')throw fail();
      const pending=await preparePassword(signal);if(!pending)throw fail();
      before=await sessionCount(signal);if(!count(before))throw fail();
      signal?.throwIfAborted();await controller.stop(()=>{signal?.throwIfAborted();attempted=true;});
      if(!attempted)throw fail();
      if((await session(0,signal))?.status!=='unavailable')throw fail();
      const denied=await password(pending,signal);
      if(denied?.status!=='unavailable' || denied.sessionIssued!==false || (await session(1,signal))?.status!=='active')throw fail();
      passed=true;
    } catch {passed=false;}
    finally {
      if(attempted) {
        try {
          // Restoration must survive caller cancellation and retain the endpoint.
          const restoreSignal=AbortSignal.timeout(30000);
          await controller.restore();await waitReady(pin,restoreSignal);
          if(await verifyPin(pin,restoreSignal)!==true || (await session(0,restoreSignal))?.status!=='active' ||
             (await session(1,restoreSignal))?.status!=='active' || await sessionCount(restoreSignal)!==before)passed=false;
        } catch {passed=false;}
      }
      running=false;
    }
    if(!passed || signal?.aborted)throw fail();
    return {session:'unavailable',password:'unavailable',sessionIssued:false,neighborActive:true,restored:true};
  };
}
