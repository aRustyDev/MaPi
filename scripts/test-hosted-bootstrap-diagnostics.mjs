import assert from 'node:assert/strict';
import { classifyRegistrationFailure as classify } from './hosted-bootstrap-diagnostics.mjs';

const future={issuedAt:1200,expiresAt:2000},expired={issuedAt:500,expiresAt:900},now=1000;
assert.equal(classify('Bootstrap source evidence unverified',future,now),'unverified-with-future-issued-at');
assert.equal(classify('Bootstrap source evidence unverified',{issuedAt:1200,expiresAt:'invalid'},now),'unverified-with-future-issued-at');
assert.equal(classify('Bootstrap source evidence unverified',expired,now),'unverified-with-expired-evidence');
assert.equal(classify('Bootstrap source evidence unverified',{issuedAt:500,expiresAt:2000},now),'signature-or-evidence');
assert.equal(classify('Bootstrap source evidence conflict',future,now),'evidence-conflict');
assert.equal(classify('Bootstrap source authority denied',future,now),'unclassified');
assert.equal(classify('Bootstrap source drain unavailable',future,now),'drain-unavailable');
assert.equal(classify('Bootstrap source evidence expired',future,now),'expired-after-verification');
console.log('Synthetic registration diagnostics do not attribute unrelated failures to future timestamps.');
