// Local Wrangler proxy only. Never deploy or expose this listener.
import { loopbackOrigin, stageALane } from './stage-a-lanes.mjs';

export default { async fetch(request, env) {
  const lane = stageALane(env.SYNTHETIC_STAGE_LANE);
  const url=new URL(request.url);
  if (url.origin!==loopbackOrigin(lane.ports.browser) || !/^\/(?!\/)[^\x00-\x20#\\]*$/.test(url.pathname)) return new Response(null,{status:404});
  const target=new URL(url.pathname+url.search,lane.scope.origin);
  if (target.origin!==lane.scope.origin) return new Response(null,{status:404});
  return env.BROWSER.fetch(new Request(target,request));
} };
