import assert from 'node:assert/strict';
const url = process.argv[2];
if (url !== 'http://127.0.0.1:18979/') throw new Error('expected local fixture URL');
const a = {projectId:'a', orgId:'a', generation:1, origin:'https://a.example'};
const b = {projectId:'b', orgId:'b', generation:1, origin:'https://b.example'};
const call = async (action, scope, extra = {}) => (await fetch(url, {method:'POST', body:JSON.stringify({action, scope, ...extra})})).json();
const handle = await call('issue', a, {cookie:'one'});
const neighbor = await call('issue', a, {cookie:'two'});
const foreign = await call('issue', b, {cookie:'three'});
assert.equal((await call('logout', b, {handle})).status, 'unauthenticated');
assert.equal((await call('logout', {...a, generation:2}, {handle})).status, 'unauthenticated');
assert.equal((await call('logout', a, {handle, cleanupFailure:true})).status, 'pending');
assert.equal((await call('authenticate', a, {handle})).status, 'unauthenticated');
// Discard a successful response, then repeat the same scoped handle.
await call('logout', a, {handle});
assert.equal((await call('logout', a, {handle})).status, 'complete');
assert.equal((await call('authenticate', a, {handle:neighbor})).status, 'active');
assert.equal((await call('authenticate', b, {handle:foreign})).status, 'active');
console.log('workerd scoped logout: passed');
