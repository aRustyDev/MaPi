// Experimental replacement behind the existing private service binding.
import wasm from '../../../../.mapi/keto-sqlite-do/rust-admin/keto_admin_evaluator_bg.wasm';
import { evaluate, initSync } from '../../../../.mapi/keto-sqlite-do/rust-admin/keto_admin_evaluator.js';
import { createEvaluator } from './evaluator-handler.mjs';
import { decisionPolicy } from './keto-policy.mjs';

export default createEvaluator((snapshot, action) => {
  initSync({ module: wasm });
  const result = evaluate(snapshot, action, decisionPolicy(action));
  if (result !== 0 && result !== 1) throw Error('Rust evaluator unavailable');
  return result === 1;
});
