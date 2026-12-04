#!/usr/bin/env python3
"""Move constant active Wasm data segments into a compressed memory image."""
import base64
import gzip
import hashlib
import json
import sys
from pathlib import Path

source, target, image_path, manifest_path = map(Path, sys.argv[1:])
wasm = source.read_bytes()
if wasm[:8] != b'\0asm\x01\0\0\0':
    raise SystemExit('unsupported Wasm header')


def leb(pos, signed=False):
    value = shift = 0
    for _ in range(5):
        byte = wasm[pos]
        pos += 1
        value |= (byte & 127) << shift
        shift += 7
        if byte < 128:
            if signed and byte & 64:
                value -= 1 << shift
            return value, pos
    raise ValueError('invalid 32-bit LEB128')


sections, segments = [], []
pos = 8
while pos < len(wasm):
    start = pos
    section = wasm[pos]
    length, pos = leb(pos + 1)
    end = pos + length
    if end > len(wasm):
        raise ValueError('truncated Wasm section')
    if section == 11:
        if segments:
            raise ValueError('multiple data sections')
        count, pos = leb(pos)
        for _ in range(count):
            mode, pos = leb(pos)
            if mode != 0 or wasm[pos] != 0x41:
                raise ValueError('only active memory-zero constant-offset segments are supported')
            offset, pos = leb(pos + 1, signed=True)
            if offset < 0 or wasm[pos] != 0x0b:
                raise ValueError('invalid segment offset')
            length, pos = leb(pos + 1)
            if pos + length > end:
                raise ValueError('truncated data segment')
            segments.append((offset, wasm[pos:pos + length]))
            pos += length
        if pos != end:
            raise ValueError('unexpected data-section content')
    elif section != 12:
        sections.append(wasm[start:end])
    pos = end

if not segments:
    raise ValueError('no active data segments')
size = max(offset + len(data) for offset, data in segments)
if size > 128 * 1024 * 1024:
    raise ValueError('memory image exceeds experiment limit')
image = bytearray(size)
for offset, data in segments:
    image[offset:offset + len(data)] = data
packed = wasm[:8] + b''.join(sections)
encoded = base64.b64encode(gzip.compress(image, compresslevel=9, mtime=0))
target.write_bytes(packed)
image_path.write_bytes(encoded)
manifest_path.write_text(json.dumps({
    'originalWasmSha256': hashlib.sha256(wasm).hexdigest(),
    'packedWasmSha256': hashlib.sha256(packed).hexdigest(),
    'memoryImageSha256': hashlib.sha256(image).hexdigest(),
    'encodedImageSha256': hashlib.sha256(encoded).hexdigest(),
    'memoryImageBytes': len(image), 'encodedImageBytes': len(encoded),
    'dataSegments': len(segments),
}, indent=2) + '\n')
