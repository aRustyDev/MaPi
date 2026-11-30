import engine, { HydraIssuer as BaseIssuer, HydraSessionFence } from './hosted-hydra-isolation-engine.mjs';
import build from '../worker/generated/hydra-build-manifest.json';
export { HydraSessionFence };
export class HydraIssuer extends BaseIssuer {
  proofBuild(){return {wasmSha256:build.wasmSha256,compact:build.compact};}
}
export default engine;
