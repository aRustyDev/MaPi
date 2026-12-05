import worker, { NextgenApplication as Application, ProjectRegistry } from '../../../worker/phase1-owner.js';
import { withReceiptLifecycle } from './receipt-owner.mjs';

export class NextgenApplication extends withReceiptLifecycle(Application) {}
export { ProjectRegistry };
export default worker;
