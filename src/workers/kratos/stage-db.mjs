import { execFileSync } from 'node:child_process';
import { validateDsn, stagingTarget, minimalEnvironment, psqlEnvironment } from './stage-db-dsn.mjs';
const { KRATOS_MIGRATION_DSN: dsn, KRATOS_RUNTIME_ROLE: role, KRATOS_BINARY: binary, KRATOS_MIGRATION_CONFIG: config } = process.env;
if (!dsn || !role || !binary || !config) throw new Error('Set KRATOS_MIGRATION_DSN, KRATOS_RUNTIME_ROLE, KRATOS_BINARY and KRATOS_MIGRATION_CONFIG');
const url = validateDsn(dsn, stagingTarget('KRATOS_MIGRATION_ROLE'));
if (!/^[a-z_][a-z0-9_]{0,62}$/.test(role) || decodeURIComponent(url.username) === role) throw new Error('Runtime role must be distinct and a simple PostgreSQL role name');
let version;
try { version = execFileSync(binary, ['version'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }); } catch { throw new Error('Cannot run Kratos binary'); }
if (!/\b(?:v)?26\.2\.0\b/.test(version)) throw new Error('Migration requires stock Kratos v26.2.0');
try { execFileSync(binary, ['migrate', 'sql', '-c', config, '-e', '--yes'], { env: minimalEnvironment(dsn), stdio: ['ignore', 'ignore', 'pipe'] }); } catch { throw new Error('Kratos migration failed; inspect privately with the migration operator'); }
function quote(value) { if (!value || value.includes('\0')) throw new Error('Invalid identifier'); return `"${value.replaceAll('"', '""')}"`; }
const sql = `GRANT CONNECT ON DATABASE ${quote(decodeURIComponent(url.pathname.slice(1)))} TO ${quote(role)};
GRANT USAGE ON SCHEMA public TO ${quote(role)};
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO ${quote(role)};
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO ${quote(role)};
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO ${quote(role)};
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO ${quote(role)};`;
try { execFileSync('psql', ['-X', '-w', '-v', 'ON_ERROR_STOP=1', '-q'], { env: psqlEnvironment(url), input: sql, stdio: ['pipe', 'ignore', 'pipe'] }); } catch { throw new Error('Runtime grants failed; inspect privately with the database operator'); }
console.log('Kratos v26.2.0 migration and runtime grants completed');
