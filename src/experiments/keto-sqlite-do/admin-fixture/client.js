// Run only locally; this service binding reaches the private staging fixture.
export default { async fetch(request, env) { return env.ADMIN_FIXTURE.fetch(request); } };
