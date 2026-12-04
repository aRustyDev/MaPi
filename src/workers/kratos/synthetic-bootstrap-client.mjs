// Read the token from stdin; never accept it on the command line or log it.
import { loopbackOrigin, stageALane } from './stage-a-lanes.mjs';

try {
  if (process.argv.length > 3) throw Error();
  const lane = stageALane(process.argv[2]);
  let token='';
  for await (const chunk of process.stdin) { token+=chunk; if(token.length>514) throw Error(); }
  token=token.replace(/\r?\n$/,'');
  // This deliberately supports only header-safe base64url-style tokens.
  if(!/^[A-Za-z0-9_-]{32,512}$/.test(token)) throw Error();
  const response=await fetch(loopbackOrigin(lane.ports.bootstrap) + '/initialize',{method:'POST',headers:{authorization:token}});
  if(response.status!==204) throw Error();
  console.log('Synthetic scope initialized.');
} catch {
  console.error('Synthetic bootstrap failed.');
  process.exitCode=1;
}
