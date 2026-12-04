// Local operator proxy only. The private service validates the bootstrap token.
import { loopbackOrigin, stageALane } from './stage-a-lanes.mjs';

export default { async fetch(request, env) {
  const lane = stageALane(env.SYNTHETIC_STAGE_LANE);
  const url=new URL(request.url);
  if(url.origin!==loopbackOrigin(lane.ports.bootstrap) || url.pathname!=='/initialize' || url.search || request.method!=='POST') return new Response(null,{status:404});
  const token=request.headers.get('authorization') || '';
  if(token.length>512) return new Response(null,{status:403});
  try { await env.BOOTSTRAP.initialize(token);return new Response(null,{status:204,headers:{'cache-control':'no-store'}}); }
  catch { return new Response(null,{status:403,headers:{'cache-control':'no-store'}}); }
} };
