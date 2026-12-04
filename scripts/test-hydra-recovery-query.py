#!/usr/bin/env python3
"""Disposable PostgreSQL test for the staged Hydra recovery cursor."""
import os
import secrets
import subprocess
import time
from pathlib import Path

name = 'mapi-recovery-query-' + secrets.token_hex(8)
env = dict(os.environ, POSTGRES_PASSWORD=secrets.token_hex(24))

def docker(*args, input=None):
    return subprocess.run(['docker', *args], env=env, input=input, text=True, check=True, capture_output=True)

def sql(source):
    return docker('exec', '-i', name, 'psql', '-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', '-U', 'postgres', '-d', 'postgres', input=source).stdout.strip()

try:
    docker('run', '--rm', '-d', '--name', name, '--env', 'POSTGRES_PASSWORD', 'postgres:17-alpine')
    for _ in range(100):
        logs = subprocess.run(['docker','logs',name],env=env,capture_output=True,text=True)
        # The image starts a temporary server during initialization and then
        # stops it. pg_isready alone can succeed just before that shutdown.
        initialized = 'PostgreSQL init process complete; ready for start up.' in logs.stdout + logs.stderr
        if initialized and subprocess.run(['docker','exec',name,'pg_isready','-U','postgres'],env=env,capture_output=True).returncode == 0:
            break
        time.sleep(.2)
    else:
        raise RuntimeError('disposable PostgreSQL did not start')
    sql('CREATE TABLE mapi_hydra_identity (grant_id text PRIMARY KEY,project_id text NOT NULL,user_id text NOT NULL,session_id text NOT NULL,issuer text NOT NULL);')
    index=Path('experiments/hydra-phase0/bound-recovery-index.sql').read_text()
    sql(index);sql(index)
    sql("""INSERT INTO mapi_hydra_identity VALUES
      ('g1','a','u1','s1','issuer-a'),('g2','a','u1','s1','issuer-a'),('g3','a','u1','s2','issuer-a'),
      ('g4','a','u2','s1','issuer-a'),('g5','a','u2','s2','issuer-a'),('g6','a','u3','s1','issuer-a'),
      ('g7','a','u1','s0','issuer-other'),('g8','b','u0','s0','issuer-a');""")
    query='''SELECT DISTINCT user_id COLLATE "C" AS user_id, session_id COLLATE "C" AS session_id
       FROM mapi_hydra_identity WHERE project_id = 'a' AND issuer = 'issuer-a' AND (user_id COLLATE "C", session_id COLLATE "C") > ({}, {}) ORDER BY user_id, session_id LIMIT 4;'''
    assert sql(query.format("''","''")).splitlines()==['u1|s1','u1|s2','u2|s1','u2|s2']
    assert sql(query.format("'u2'","'s2'")).splitlines()==['u3|s1']
    sql('DROP INDEX mapi_hydra_identity_recovery_idx; CREATE INDEX mapi_hydra_identity_recovery_idx ON mapi_hydra_identity (user_id);')
    try:
        sql(index)
    except subprocess.CalledProcessError:
        pass
    else:
        raise AssertionError('incorrect index was accepted')
    print('PostgreSQL Hydra recovery cursor passed deduplication, pagination, issuer/project isolation and index validation.')
finally:
    subprocess.run(['docker','rm','-f',name],env=env,capture_output=True)
