import {execFileSync} from 'node:child_process';

// A health response alone may belong to an unrelated process that won the port.
export async function waitForVerifier(child, port, {fetcher=fetch, attempts=150, delay=ms=>new Promise(resolve=>setTimeout(resolve,ms)), owns=ownsListener}={}) {
  let spawnError;
  child.on('error', error => { spawnError=error; });
  const alive=()=>{
    if (spawnError) throw new Error('Verifier could not start', {cause:spawnError});
    if (child.exitCode !== null || child.signalCode !== null) throw new Error('Verifier exited before readiness');
  };
  for(let i=0;i<attempts;i++) {
    alive();
    if (owns(child.pid,port)) {
      let ready=false;
      try { ready=(await fetcher(`http://127.0.0.1:${port}/health`)).status===204; } catch {}
      alive();
      if (ready && owns(child.pid,port)) return;
    }
    await delay(100);
  }
  alive(); throw new Error('Verifier did not become ready');
}
function ownsListener(pid,port) {
  if (!pid) return false;
  try {return execFileSync('lsof',['-nP','-a','-p',String(pid),`-iTCP:${port}`,'-sTCP:LISTEN','-t'],{encoding:'utf8',stdio:['ignore','pipe','ignore']}).trim().split(/\s+/).includes(String(pid));}
  catch(error) {if(error.code==='ENOENT') throw new Error('lsof is required to verify the local verifier listener'); return false;}
}

// Every owned resource must be attempted even if an earlier cleanup fails.
export async function cleanupAll(steps) {
  const failures=[];
  for(const step of steps) try {await step();} catch(error) {failures.push(error);}
  if(failures.length) throw new AggregateError(failures,'Local outage fixture cleanup failed');
}
