// Disposable local test only. No production credential or endpoint.
import { WorkerEntrypoint } from 'cloudflare:workers';
export class Auth extends WorkerEntrypoint { authorize(proof,action){return proof==='a'.repeat(64) && action==='refresh';} }
export class Case extends WorkerEntrypoint { current(){return this.env.RACE_PIN;} }
export class Input extends WorkerEntrypoint { current(){return new Request('https://issuer.example.invalid/oauth2/token',{method:'POST',headers:{authorization:'synthetic-secret','content-type':'application/x-www-form-urlencoded'},body:'grant_type=refresh_token&refresh_token=synthetic-secret'});} }
export default {fetch(){return Response.json({error:'invalid_grant',...(this?.unused?{}:{})},{status:400});}};
