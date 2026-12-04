import {WorkerEntrypoint} from 'cloudflare:workers';
import {readLiveSession} from './live-session-read.mjs';
// Private RPC only; no default route or browser binding is enabled.
export class LiveSessionReader extends WorkerEntrypoint {
  async read(scope,tuple) {return readLiveSession(this.env,scope,tuple);}
}
export default {fetch(){return new Response(null,{status:404});}};
