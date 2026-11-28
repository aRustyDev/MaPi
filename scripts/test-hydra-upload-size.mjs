import test from 'node:test';
import assert from 'node:assert/strict';
import { hydraUploadHeadroom } from './hydra-upload-size.mjs';
test('uncompressed Worker size is conservatively gated at 55 MiB', () => {
  assert(hydraUploadHeadroom('Total Upload: 56259.43 KiB / gzip: 11488.21 KiB').minimumHeadroomBytes > 0);
  assert.throws(() => hydraUploadHeadroom('Total Upload: 56320.00 KiB / gzip: 1 KiB'), /exceeds/);
  assert.throws(() => hydraUploadHeadroom('Total Upload: 56321.00 KiB / gzip: 1 KiB'), /exceeds/);
  assert.throws(() => hydraUploadHeadroom('No upload size found'), /did not report/);
});
