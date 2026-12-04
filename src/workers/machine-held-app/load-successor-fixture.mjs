import { createLoadFixture } from './load-fixture.mjs';
import { successorProfile } from './load-qualification.mjs';

export default createLoadFixture({ qualificationProfile: successorProfile, hostedHeldProbes: true });
