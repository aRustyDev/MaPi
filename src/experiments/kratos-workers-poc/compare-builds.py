#!/usr/bin/env python3
"""Compare separately built Kratos artifacts; missing files and differences fail."""
import hashlib
import sys
from pathlib import Path

if len(sys.argv) != 3:
    raise SystemExit('usage: compare-builds.py BUILD_A BUILD_B')
names = ('kratos.raw.wasm', 'kratos.unpacked.wasm', 'kratos.wasm',
         'kratos.memory.txt', 'memory-manifest.json', 'kratos-verifier',
         'kratos-verifier-linux')
failed = False
for name in names:
    digests = []
    for root in map(Path, sys.argv[1:]):
        try:
            digests.append(hashlib.sha256((root / name).read_bytes()).hexdigest())
        except OSError as error:
            print(f'{name}: {error}', file=sys.stderr)
            failed = True
            break
    if len(digests) == 2:
        equal = digests[0] == digests[1]
        print(f'{name}: {digests[0]} {digests[1]} {"MATCH" if equal else "DIFFER"}')
        failed |= not equal
raise SystemExit(int(failed))
