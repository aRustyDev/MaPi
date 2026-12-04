// Loopback-only adapter to the private revoke-only engine entry point.
import { loopbackOrigin, stageALane } from './stage-a-lanes.mjs';

export default { fetch(request,env) {
  const lane = stageALane(env.SYNTHETIC_STAGE_LANE);
  const url=new URL(request.url);
  if(url.origin!==loopbackOrigin(lane.ports.revoke) || request.method!=='DELETE' || !/^\/sessions\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(url.pathname) || url.search) return new Response(null,{status:404});
  // The engine requires the same fixed internal origin as the staging proxy.
  return env.KRATOS_ADMIN.fetch(new Request('http://127.0.0.1:8789'+url.pathname,request));
} };
