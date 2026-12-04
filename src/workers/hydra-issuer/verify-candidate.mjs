import { readFile } from 'node:fs/promises';
import { assertMatchingCandidate } from './candidate-manifest.mjs';

const [expected, actual, ...extra] = process.argv.slice(2);
if (!expected || !actual || extra.length) throw new Error('Usage: node verify-candidate.mjs EXPECTED.json ACTUAL.json');
assertMatchingCandidate(JSON.parse(await readFile(expected, 'utf8')), JSON.parse(await readFile(actual, 'utf8')));
console.log('Candidate manifest matches. This comparison does not qualify the candidate for deployment.');
