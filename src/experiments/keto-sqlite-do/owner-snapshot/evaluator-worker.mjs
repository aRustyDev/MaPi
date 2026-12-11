// Private service binding only. It has no route and no authorization storage.
import wasm from '../../../../.mapi/keto-sqlite-do/reactor.wasm';
import { createEvaluator } from './evaluator-handler.mjs';
import { evaluateSnapshot } from './keto-profile.mjs';

export default createEvaluator((snapshot, action) => evaluateSnapshot(wasm, snapshot, action));
