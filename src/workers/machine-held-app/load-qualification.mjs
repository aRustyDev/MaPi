import { createHash } from 'node:crypto';
import { constants } from 'node:fs';
import { lstat, open } from 'node:fs/promises';
import { resolve } from 'node:path';
import { readBenchmarkJsonResponse } from '../../../scripts/phase1-benchmark-inventory.mjs';
import { verifyDeploymentPin } from '../../../scripts/talos-deployment-pin.mjs';

const issueUrl = 'https://api.github.com/repos/aRustyDev/MaPi/issues/198';
const commentsPerPage = 100;
const maxCommentPages = 10;
const githubResponseLimit = 256 * 1024;
const legacyLine = /^Talos #198 qualification SHA-256: ([a-f0-9]{64})$/gm;
const successorLine = /^Talos #198 successor qualification SHA-256: ([a-f0-9]{64})$/gm;
const historicalDirectory = resolve('.mapi/machine-held-private');
export const successorProfile = 'successor-v1';
export const qualificationDigest = raw => createHash('sha256').update(raw).digest('hex');
const ensure = condition => { if (!condition) throw Error('Private load qualification unavailable'); };

export function qualificationDirectory(profile) {
  ensure(profile === undefined || profile === successorProfile);
  return profile === successorProfile ? resolve(historicalDirectory, 'successor') : historicalDirectory;
}

async function protectedBytes(path) {
  const file = await open(path, constants.O_RDONLY | constants.O_NOFOLLOW);
  try {
    const info = await file.stat();
    ensure(info.isFile() && (info.mode & 0o777) === 0o600 && info.size <= 262144);
    return await file.readFile();
  } finally { await file.close(); }
}

const completed = issue => issue?.state === 'closed' && issue?.state_reason === 'completed';
const canonicalIssueUrl = value => typeof value === 'string' && value.toLowerCase() === issueUrl.toLowerCase();
const owner = comment => comment?.author_association === 'OWNER' && typeof comment.body === 'string';

// Retain the historical format and require one exact OWNER line across all pages.
export async function verifyQualification(raw, issue, comments) {
  const qualified = JSON.parse(raw);
  ensure(qualified?.issue === 198 && qualified.passed === true && completed(issue));
  const matches = comments.flat().filter(owner).flatMap(comment => [...comment.body.matchAll(legacyLine)]);
  ensure(matches.length === 1 && matches[0][1] === qualificationDigest(raw));
  return qualified;
}

export async function verifySuccessorQualification({ raw, historicalRaw, provenanceRaw, ownerCommentId }, issue, comments) {
  ensure(issue?.number === 198 && canonicalIssueUrl(issue.url) && completed(issue));
  ensure(Number.isSafeInteger(ownerCommentId) && ownerCommentId > 0);
  const historical = await verifyQualification(historicalRaw, issue, comments);
  const qualified = JSON.parse(raw);
  ensure(qualified?.profile === successorProfile &&
    qualified.historicalQualificationSha256 === qualificationDigest(historicalRaw) &&
    qualified.provenanceSha256 === qualificationDigest(provenanceRaw));

  const selected = comments.flat().filter(comment => comment?.id === ownerCommentId);
  ensure(selected.length === 1 && owner(selected[0]) && canonicalIssueUrl(selected[0].issue_url));
  const lines = [...selected[0].body.matchAll(successorLine)];
  ensure(lines.length === 1 && lines[0][1] === qualificationDigest(raw));

  // Reusing the historical authority alone cannot select a successor deployment.
  verifyDeploymentPin(historical, historical.deployment);
  verifyDeploymentPin(qualified, qualified.deployment);
  const old = historical.deployment, candidate = qualified.deployment;
  ensure(candidate.accountId === old.accountId && candidate.projects.every((id, i) => id === old.projects[i]) &&
    candidate.workers.some((worker, i) => worker.versionId !== old.workers[i].versionId));
  return qualified;
}

export async function readQualificationInputs(profile) {
  const directory = qualificationDirectory(profile);
  if (profile === successorProfile) {
    for (const path of [historicalDirectory, directory]) {
      const info = await lstat(path);
      ensure(info.isDirectory() && (info.mode & 0o777) === 0o700);
    }
  }
  const [raw, provenanceRaw] = await Promise.all([
    protectedBytes(resolve(directory, 'qualification.json')),
    protectedBytes(resolve(directory, 'load-provenance.json')),
  ]);
  if (profile === undefined) return { raw, provenanceRaw };
  const [historicalRaw, selectionRaw] = await Promise.all([
    protectedBytes(resolve(historicalDirectory, 'qualification.json')),
    protectedBytes(resolve(directory, 'owner-commitment.json')),
  ]);
  const selection = JSON.parse(selectionRaw);
  ensure(selection && Object.keys(selection).length === 1 && Object.hasOwn(selection, 'ownerCommentId'));
  return { raw, provenanceRaw, historicalRaw, ownerCommentId: selection.ownerCommentId };
}

async function githubComments(get) {
  const pages = [], seen = new Set();
  for (let page = 1; page <= maxCommentPages; page++) {
    // The link indicates another page, but never supplies the request URL.
    const { data, next } = await get(`${issueUrl}/comments?per_page=${commentsPerPage}&page=${page}`);
    ensure(Array.isArray(data) && data.length <= commentsPerPage && (!next || data.length > 0));
    for (const comment of data) {
      ensure(Number.isSafeInteger(comment?.id) && comment.id > 0 && !seen.has(comment.id) && canonicalIssueUrl(comment.issue_url));
      seen.add(comment.id);
    }
    pages.push(data);
    if (!next && data.length < commentsPerPage) return pages;
  }
  throw Error('Private load qualification comments exceed the page limit');
}

export async function authenticateQualification(profile, inputs, signal, fetcher = fetch) {
  ensure(profile === undefined || profile === successorProfile);
  const get = async url => {
    const deadline = AbortSignal.timeout(15_000);
    const requestSignal = signal ? AbortSignal.any([signal, deadline]) : deadline;
    requestSignal.throwIfAborted();
    const response = await fetcher(url, {
      method: 'GET', headers: { accept: 'application/vnd.github+json' }, credentials: 'omit', redirect: 'error', signal: requestSignal,
    });
    ensure(response.status === 200 && !response.redirected);
    const data = await readBenchmarkJsonResponse(response, githubResponseLimit);
    requestSignal.throwIfAborted();
    return { data, next: /;\s*rel="next"/i.test(response.headers.get('link') ?? '') };
  };
  const [{ data: issue }, comments] = await Promise.all([get(issueUrl), githubComments(get)]);
  ensure(issue?.number === 198 && canonicalIssueUrl(issue.url));
  return profile === successorProfile
    ? verifySuccessorQualification(inputs, issue, comments)
    : verifyQualification(inputs.raw, issue, comments);
}

export function matchRecoveryProfile(record, profile, { qualificationSha256, ownerCommentId }, legacy) {
  if (record?.event !== 'profile') { ensure(legacy && profile === undefined); return false; }
  ensure(record.qualificationProfile === profile && record.qualificationSha256 === qualificationSha256 &&
    record.ownerCommentId === ownerCommentId);
  return true;
}
