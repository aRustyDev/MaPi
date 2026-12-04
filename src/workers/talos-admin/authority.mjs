// Private binding-only authority. No HTTP control or lifecycle route.
import {WorkerEntrypoint} from 'cloudflare:workers';
export { TalosProject } from '../talos/runtime.mjs';
export default { fetch() { return new Response(null,{status:404}); } };
export class TalosAdminEvidence extends WorkerEntrypoint {
  #object(fixture) {
    let projects; try { projects=JSON.parse(this.env.TALOS_ADMIN_FENCE_PROJECTS); } catch {}
    if (!Array.isArray(projects) || projects.length!==2 || projects.some(p=>typeof p!=='string'||!/^proj_[A-Za-z0-9_-]{1,120}$/.test(p)) || projects[0]===projects[1] || ![0,1].includes(fixture)) throw Error('Evidence unavailable');
    return {project:projects[fixture],object:this.env.PROJECTS.getByName(projects[fixture])};
  }
  verify(fixture,token,credential) { const {project,object}=this.#object(fixture);return object.fixtureVerify(project,token,credential); }
  detail(fixture,token,keyId) { const {project,object}=this.#object(fixture);return object.fixtureDetail(project,token,keyId); }
  audit(fixture,token,keyId) { const {project,object}=this.#object(fixture);return object.fixtureAudit(project,token,keyId); }
}
