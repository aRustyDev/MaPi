#!/usr/bin/env python3
"""Compare the actual Hydra history query on disposable PostgreSQL data."""
import json
import os
from pathlib import Path
import secrets
import statistics
import subprocess
import time

container = None
password = secrets.token_hex(24)
env = {**os.environ, "POSTGRES_PASSWORD": password}

def sql(statement):
    result = subprocess.run(["docker", "exec", "-i", container, "psql", "-X", "-q", "-A", "-t", "-v", "ON_ERROR_STOP=1", "-U", "postgres", "-d", "postgres"],
                            input=statement, text=True, capture_output=True, check=True)
    return result.stdout.strip()

def collect():
    samples = []
    plans = []
    for cursor in ("", "sess_00001000", "sess_00004000", "sess_00004900") * 3:
        query = """EXPLAIN (ANALYZE, BUFFERS, FORMAT JSON)
        SELECT DISTINCT session_id COLLATE "C" AS session_id FROM mapi_hydra_identity
        WHERE project_id = 'proj_target' AND user_id = 'user_target' AND issuer = 'https://issuer.example/oauth/proj_target'
        AND session_id COLLATE "C" > '%s' ORDER BY session_id LIMIT 4;""" % cursor
        plan = json.loads(sql(query))[0]
        samples.append(plan["Execution Time"])
        def visit(node):
            return [node["Node Type"]] + [item for child in node.get("Plans", []) for item in visit(child)]
        plans.extend(visit(plan["Plan"]))
    return {"median_ms": round(statistics.median(samples), 3), "min_ms": round(min(samples), 3),
            "max_ms": round(max(samples), 3), "samples": len(samples), "plan_nodes": sorted(set(plans))}

try:
    container = subprocess.run(["docker", "run", "--rm", "-d", "--env", "POSTGRES_PASSWORD", "postgres:17-alpine"],
                               env=env, capture_output=True, text=True, check=True).stdout.strip()
    for _ in range(60):
        if subprocess.run(["docker", "exec", container, "pg_isready", "-U", "postgres"], capture_output=True).returncode == 0:
            # The image briefly starts PostgreSQL during initialization and
            # then restarts it; require a stable, usable post-init connection.
            time.sleep(1)
            if subprocess.run(["docker", "exec", container, "psql", "-X", "-q", "-U", "postgres", "-d", "postgres", "-c", "SELECT 1"], capture_output=True).returncode == 0:
                break
        time.sleep(.5)
    else:
        raise RuntimeError("disposable PostgreSQL did not become ready")
    sql("""SET synchronous_commit = off;
    CREATE TABLE mapi_hydra_identity (grant_id text PRIMARY KEY, project_id text NOT NULL, user_id text NOT NULL, session_id text NOT NULL, issuer text NOT NULL);
    INSERT INTO mapi_hydra_identity
    SELECT 'grant_' || i,
      CASE WHEN i % 20 = 0 THEN 'proj_target' ELSE 'proj_' || (i % 113) END,
      CASE WHEN i % 20 = 0 THEN 'user_target' ELSE 'user_' || (i % 1009) END,
      'sess_' || lpad((i / 200)::text, 8, '0'),
      CASE WHEN i % 20 = 0 THEN 'https://issuer.example/oauth/proj_target' ELSE 'https://other.example/oauth/proj_other' END
    FROM generate_series(1, 1000000) i;
    ANALYZE mapi_hydra_identity;""")
    unindexed = collect()
    started = time.perf_counter()
    sql(Path('experiments/hydra-phase0/bound-history-index.sql').read_text())
    sql('ANALYZE mapi_hydra_identity;')
    build_ms = round((time.perf_counter() - started) * 1000, 1)
    indexed = collect()
    sizes = sql("SELECT pg_relation_size('mapi_hydra_identity'), pg_relation_size('mapi_hydra_identity_session_lookup_idx');")
    migration = Path('experiments/hydra-phase0/bound-history-index.sql').read_text()
    sql(migration)  # Safe repeated application.
    sql('DROP INDEX mapi_hydra_identity_session_lookup_idx; CREATE INDEX mapi_hydra_identity_session_lookup_idx ON mapi_hydra_identity (project_id);')
    try:
        sql(migration)
        raise AssertionError('same-named incorrect index was accepted')
    except subprocess.CalledProcessError as error:
        if 'Hydra history index is invalid' not in error.stderr:
            raise
    print(json.dumps({"rows": 1000000, "target_grants": 50000, "target_distinct_sessions": 5001,
                      "unindexed": unindexed, "indexed": indexed, "index_build_ms": build_ms,
                      "table_and_index_bytes": [int(x) for x in sizes.split('|')],
                      "repeat_and_wrong_index_checks": "passed"}, sort_keys=True))
finally:
    if container:
        subprocess.run(["docker", "rm", "-f", container], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=False)
