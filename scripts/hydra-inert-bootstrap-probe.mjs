// Local-only caller, not part of the bootstrap or release package.
export default {
  async fetch(request, env) {
    const issuer = new URL(request.url).searchParams.get('issuer');
    const stub = () => env.ISSUER.getByName(issuer);
    const status = (await stub().fetch('https://invalid.example/')).status;
    let discovery = false, close = false;
    try { await stub().discovery(issuer, '/.well-known/jwks.json'); } catch { discovery = true; }
    try { await stub().close({ issuer }); } catch { close = true; }
    return Response.json({ status, discovery, close });
  },
};
