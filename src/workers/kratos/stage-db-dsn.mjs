// Match each DSN to the explicitly selected private staging origin, DB and role.
export function validateDsn(dsn, { origin, database, role }) {
  try {
    if (!origin || !database || !role || !/^[a-z_][a-z0-9_]{0,62}$/.test(role) || !/^[a-z_][a-z0-9_]{0,62}$/.test(database)) throw 0;
    const url = new URL(dsn);
    const expected = new URL(`postgres://${origin}`);
    if (!['postgres:', 'postgresql:'].includes(url.protocol) || !expected.hostname || expected.username || expected.password || expected.pathname !== '' || expected.search || expected.hash || url.host !== expected.host || url.hash || decodeURIComponent(url.username) !== role || decodeURIComponent(url.pathname.slice(1)) !== database) throw 0;
    const keys = [...url.searchParams.keys()];
    if (keys.length !== 2 || new Set(keys).size !== 2 || !keys.every(key => ['sslmode', 'sslrootcert'].includes(key)) || url.searchParams.get('sslmode') !== 'verify-full' || !url.searchParams.get('sslrootcert')?.startsWith('/')) throw 0;
    return url;
  } catch { throw new Error('DSN must match the selected staging origin, database and role with verify-full and an absolute CA path'); }
}
export function stagingTarget(roleName) {
  return { origin: process.env.KRATOS_DB_ORIGIN, database: process.env.KRATOS_DB_NAME, role: process.env[roleName] };
}
export function minimalEnvironment(dsn) {
  return { PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: process.env.TMPDIR, DSN: dsn };
}
export function psqlEnvironment(url) {
  return { PATH: process.env.PATH, HOME: process.env.HOME, TMPDIR: process.env.TMPDIR, PGHOST: url.hostname.replace(/^\[|\]$/g, ''), PGPORT: url.port || '5432', PGDATABASE: decodeURIComponent(url.pathname.slice(1)), PGUSER: decodeURIComponent(url.username), PGPASSWORD: decodeURIComponent(url.password), PGSSLMODE: 'verify-full', PGSSLROOTCERT: url.searchParams.get('sslrootcert') };
}
