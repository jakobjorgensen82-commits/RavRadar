import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execute = promisify(execFile);
const REPOSITORY = 'jakobjorgensen82-commits/RavRadar';
const REPOSITORY_ID = 1306858343;
const WORKFLOW = '.github/workflows/deploy-trip-storage.yml';
const JOB = 'Configure only the fixed account activity token hook';
const FINAL_STEP = 'Owner login window is open with the session guard on';
const PROOF_STEP = 'Save the guarded account coverage proof';
const KIND = 'RAVRADAR_GUARDED_COVERAGE_PROOF';
const MARKER = KIND + ' ';
const MAX_METADATA = 128 * 1024;
const MAX_LOG = 1024 * 1024;

function need(condition, reason) {
  if (!condition) throw Object.assign(new Error(reason), { code: reason });
}

function positiveId(value) {
  return typeof value === 'string' && /^[1-9][0-9]{0,15}$/.test(value)
    && Number.isSafeInteger(Number(value));
}

function ownedRepository(value) {
  return value?.id === REPOSITORY_ID && value.full_name === REPOSITORY;
}

function coverageTime(value) {
  if (typeof value !== 'string' || !/^[1-9]\d{3}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{6}Z$/.test(value)) return false;
  const milliseconds = Date.parse(value);
  return Number.isFinite(milliseconds) && new Date(milliseconds).toISOString() === value.slice(0, 23) + 'Z';
}

async function readBoundedJson(response, maxBytes, reason) {
  need(response.status === 200 && !response.redirected && response.body, reason);
  let size = 0;
  const chunks = [];
  for await (const chunk of response.body) {
    size += chunk.byteLength;
    need(size <= maxBytes, reason);
    chunks.push(chunk);
  }
  return JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(Buffer.concat(chunks, size)));
}

async function readMetadata(route, githubToken, fetchImpl) {
  try {
    const response = await fetchImpl('https://api.github.com/repos/' + REPOSITORY + '/actions/' + route, {
      method: 'GET', redirect: 'error', credentials: 'omit', cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
      headers: { authorization: 'Bearer ' + githubToken, accept: 'application/vnd.github+json' },
    });
    return await readBoundedJson(response, MAX_METADATA, 'ACCOUNT_GUARDED_PROOF_GITHUB_READ');
  } catch {
    throw new Error('ACCOUNT_GUARDED_PROOF_GITHUB_READ');
  }
}

async function readGitHubJobLog({ jobId, githubToken }) {
  const environment = Object.fromEntries(['PATH', 'Path', 'HOME', 'USERPROFILE', 'SystemRoot', 'WINDIR', 'TEMP', 'TMP']
    .filter(key => typeof process.env[key] === 'string').map(key => [key, process.env[key]]));
  const { stdout } = await execute('gh', ['run', 'view', '--repo', 'github.com/' + REPOSITORY,
    '--job', jobId, '--attempt', '1', '--log'], {
    env: { ...environment, GH_TOKEN: githubToken, GH_PROMPT_DISABLED: '1' },
    encoding: 'utf8', windowsHide: true, timeout: 20_000, maxBuffer: MAX_LOG,
  });
  return stdout;
}

function successfulStep(steps, name) {
  const matches = steps.filter(step => step?.name === name);
  const [step] = matches;
  need(matches.length === 1 && step.status === 'completed' && step.conclusion === 'success'
    && Number.isSafeInteger(step.number) && step.number > 0, 'ACCOUNT_GUARDED_PROOF_STEP');
  return step.number;
}

function readProofMarker(log, runId, sourceHead) {
  need(typeof log === 'string' && Buffer.byteLength(log) <= MAX_LOG, 'ACCOUNT_GUARDED_PROOF_LOG');
  const markers = [];
  for (const line of log.split(/\r?\n/)) {
    const row = /^([^\t]+)\t([^\t]+)\t\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,9})?Z (.*)$/.exec(line);
    if (!row?.[3].startsWith(MARKER)) continue;
    need(row[1] === JOB && row[2] === PROOF_STEP, 'ACCOUNT_GUARDED_PROOF_MARKER');
    markers.push(row[3].slice(MARKER.length));
  }
  need(markers.length === 1 && markers[0].length <= 512, 'ACCOUNT_GUARDED_PROOF_MARKER');
  let proof;
  try {
    proof = JSON.parse(markers[0]);
  } catch {
    throw new Error('ACCOUNT_GUARDED_PROOF_MARKER');
  }
  const keys = ['kind', 'runId', 'attempt', 'sourceHead', 'coverageStartedAt', 'epochSha256', 'armEpochSha256', 'nativeCapturedAt'];
  need(proof && typeof proof === 'object' && !Array.isArray(proof)
    && Object.keys(proof).length === keys.length && keys.every(key => Object.hasOwn(proof, key))
    && JSON.stringify(proof) === markers[0] && proof.kind === KIND && proof.runId === Number(runId)
    && proof.attempt === 1 && proof.sourceHead === sourceHead
    && coverageTime(proof.coverageStartedAt) && coverageTime(proof.nativeCapturedAt)
    && proof.nativeCapturedAt < proof.coverageStartedAt
    && [proof.epochSha256, proof.armEpochSha256]
      .every(digest => typeof digest === 'string' && /^[a-f0-9]{64}$/.test(digest)), 'ACCOUNT_GUARDED_PROOF_MARKER');
  return Object.freeze(Object.fromEntries(keys.map(key => [key, proof[key]])));
}

export async function readVerifiedGuardedCoverageProof({
  runId: requestedRunId, githubToken, fetchImpl = globalThis.fetch, readJobLog = readGitHubJobLog,
} = {}) {
  const runId = typeof requestedRunId === 'number' && Number.isSafeInteger(requestedRunId)
    ? String(requestedRunId) : requestedRunId;
  need(positiveId(runId) && typeof githubToken === 'string' && githubToken.trim(), 'ACCOUNT_GUARDED_PROOF_SELECTOR');
  const run = await readMetadata('runs/' + runId, githubToken, fetchImpl);
  need(String(run?.id) === runId && run.run_attempt === 1 && run.event === 'workflow_dispatch'
    && run.path === WORKFLOW && run.head_branch === 'main' && ownedRepository(run.repository)
    && ownedRepository(run.head_repository) && run.status === 'completed'
    && typeof run.head_sha === 'string' && /^[a-f0-9]{40}$/.test(run.head_sha), 'ACCOUNT_GUARDED_PROOF_RUN');

  const inventory = await readMetadata('runs/' + runId + '/attempts/1/jobs?per_page=100', githubToken, fetchImpl);
  need(Array.isArray(inventory?.jobs) && inventory.jobs.length === inventory.total_count
    && inventory.jobs.length > 0 && inventory.jobs.length <= 100, 'ACCOUNT_GUARDED_PROOF_JOBS');
  const matches = inventory.jobs.filter(job => job?.name === JOB);
  const [job] = matches;
  need(matches.length === 1 && String(job.run_id) === runId && job.run_attempt === 1 && job.head_sha === run.head_sha
    && Number.isSafeInteger(job.id) && positiveId(String(job.id)) && job.status === 'completed'
    && Array.isArray(job.steps), 'ACCOUNT_GUARDED_PROOF_JOB');
  need(successfulStep(job.steps, FINAL_STEP) < successfulStep(job.steps, PROOF_STEP), 'ACCOUNT_GUARDED_PROOF_STEP');

  let log;
  try {
    log = await readJobLog({ runId, jobId: String(job.id), githubToken });
  } catch {
    // The transport can include runner output or secret-bearing diagnostics.
    throw new Error('ACCOUNT_GUARDED_PROOF_LOG');
  }
  return readProofMarker(log, runId, run.head_sha);
}

// The reviewed test-only source exercises both actual isolated CLI dumps and
// the later erasure journal. A generic green restore run is a different proof.
const ERASURE_RESTORE_PROOF = Object.freeze({
  runId: 47733908398,
  jobId: 146349370183,
  workflowId: 407263891,
  sourceHead: '6538d933f2de66f3fe20244883cc341d57068f89',
  branch: 'codex/account-erasure-two-dump-proof-20261207',
  workflow: '.github/workflows/verify-supabase-cli-local-restore.yml',
});

export async function readVerifiedIsolatedErasureRestoreProof({
  githubToken, fetchImpl = globalThis.fetch,
} = {}) {
  need(typeof githubToken === 'string' && githubToken.trim(), 'ACCOUNT_ERASURE_RESTORE_PROOF_SELECTOR');
  const { runId, jobId, workflowId, sourceHead, branch, workflow } = ERASURE_RESTORE_PROOF;
  const route = 'runs/' + runId;
  const run = await readMetadata(route, githubToken, fetchImpl);
  need(run?.id === runId && run.run_attempt === 1 && run.event === 'workflow_dispatch'
    && run.workflow_id === workflowId && run.path === workflow && run.head_branch === branch
    && ownedRepository(run.repository) && ownedRepository(run.head_repository)
    && run.head_sha === sourceHead && run.status === 'completed' && run.conclusion === 'success',
  'ACCOUNT_ERASURE_RESTORE_PROOF_RUN');

  const inventory = await readMetadata(route + '/attempts/1/jobs?per_page=100', githubToken, fetchImpl);
  const [job] = Array.isArray(inventory?.jobs) ? inventory.jobs : [];
  need(inventory?.total_count === 1 && Array.isArray(inventory.jobs) && inventory.jobs.length === 1 && job?.id === jobId
    && job.name === 'standard-local-restore' && job.run_id === runId && job.run_attempt === 1
    && job.head_sha === sourceHead && job.status === 'completed' && job.conclusion === 'success'
    && Array.isArray(job.steps), 'ACCOUNT_ERASURE_RESTORE_PROOF_JOB');
  const sourceStep = successfulStep(job.steps, 'Require the exact reviewed manual source');
  const checkoutStep = successfulStep(job.steps, 'Require actual checkout identity');
  const restoreStep = successfulStep(job.steps, 'Run only the standard synthetic local restore');
  need(sourceStep < checkoutStep && checkoutStep < restoreStep,
    'ACCOUNT_ERASURE_RESTORE_PROOF_STEP');

  return Object.freeze({ kind: 'RAVRADAR_ISOLATED_ERASURE_RESTORE_PROOF', runId, jobId, sourceHead });
}

const NOTICE_WORKFLOW = '.github/workflows/test-owner-notice-mail.yml';
const NOTICE_PROBE_STEP = 'Open one fixed temporary owner window and remove only that probe';
const NOTICE_SEND_MARKER = 'ACCOUNT_INACTIVITY_TEST_SEND_ACCEPTED';
const NOTICE_DELIVERY_MARKER = 'ACCOUNT_INACTIVITY_TEST_DELIVERY_SIGNATURE_VERIFIED';
const NOTICE_CALLBACK_GRACE_MS = 15 * 60_000;
const NOTICE_LOGS_URL = 'https://api.supabase.com/v1/projects/afqhhdrkjfjtpadntdzo/analytics/endpoints/logs';
const ISO_SECOND = /^[1-9]\d{3}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/;
const SHA256 = /^[a-f0-9]{64}$/;

function noticeProbeTime(value) {
  const millis = typeof value === 'string' && ISO_SECOND.test(value) ? Date.parse(value) : NaN;
  need(Number.isFinite(millis) && new Date(millis).toISOString().replace('.000Z', 'Z') === value,
    'ACCOUNT_NOTICE_DELIVERY_WINDOW');
  return millis;
}

function readNoticeDeliveryMarkers(envelope) {
  const rows = envelope?.result;
  need(!envelope?.error && Array.isArray(rows) && rows.length === 2, 'ACCOUNT_NOTICE_DELIVERY_MATCH');
  const sent = rows.find(row => row?.kind === NOTICE_SEND_MARKER);
  const delivered = rows.find(row => row?.kind === NOTICE_DELIVERY_MARKER);
  need(rows.every(row => Object.keys(row ?? {}).length === 3 && SHA256.test(row?.providerSha256 ?? ''))
    && sent?.outcome === '' && delivered?.outcome === 'RETRY'
    && delivered.providerSha256 === sent.providerSha256, 'ACCOUNT_NOTICE_DELIVERY_MATCH');
}

// A one-shot proof from the existing owner workflow and callback. No delivery
// state can be written by this reader, even if the logs contain several events.
export async function readVerifiedInactivityTestDelivery({
  runId: requestedRunId, sourceHead, githubToken, supabaseToken, fetchImpl = globalThis.fetch, now = Date.now(),
} = {}) {
  const runId = typeof requestedRunId === 'number' && Number.isSafeInteger(requestedRunId)
    ? String(requestedRunId) : requestedRunId;
  need(positiveId(runId) && /^[a-f0-9]{40}$/.test(sourceHead ?? '')
    && typeof githubToken === 'string' && githubToken.trim()
    && typeof supabaseToken === 'string' && supabaseToken.trim(), 'ACCOUNT_NOTICE_DELIVERY_SELECTOR');
  const route = 'runs/' + runId;
  const run = await readMetadata(route, githubToken, fetchImpl);
  need(String(run?.id) === runId && run.run_attempt === 1 && run.event === 'workflow_dispatch'
    && run.workflow_id === 416498759 && run.path === NOTICE_WORKFLOW && run.head_branch === 'main'
    && run.head_sha === sourceHead && ownedRepository(run.repository) && ownedRepository(run.head_repository)
    && run.status === 'completed' && run.conclusion === 'success', 'ACCOUNT_NOTICE_DELIVERY_RUN');
  const inventory = await readMetadata(route + '/attempts/1/jobs?per_page=100', githubToken, fetchImpl);
  const [job] = Array.isArray(inventory?.jobs) ? inventory.jobs : [];
  need(inventory?.total_count === 1 && Array.isArray(inventory.jobs) && inventory.jobs.length === 1 && job?.name === 'owner-probe'
    && String(job.run_id) === runId && job.run_attempt === 1 && job.head_sha === sourceHead
    && job.status === 'completed' && job.conclusion === 'success' && Array.isArray(job.steps),
  'ACCOUNT_NOTICE_DELIVERY_JOB');
  successfulStep(job.steps, NOTICE_PROBE_STEP);
  const start = noticeProbeTime(job.started_at);
  const sendEnd = noticeProbeTime(job.completed_at) + 1_000;
  // The provider receipt can arrive after the temporary sender has been removed.
  const readEnd = Math.min(sendEnd + NOTICE_CALLBACK_GRACE_MS, (Math.floor(now / 1_000) + 1) * 1_000);
  need(sendEnd > start && sendEnd - start <= 20 * 60_000 && readEnd >= sendEnd,
    'ACCOUNT_NOTICE_DELIVERY_WINDOW');

  const isoSecond = millis => new Date(millis).toISOString().replace('.000Z', 'Z');
  const startIso = job.started_at;
  const sendEndIso = isoSecond(sendEnd);
  const endIso = isoSecond(readEnd);
  const kinds = NOTICE_SEND_MARKER + '|' + NOTICE_DELIVERY_MARKER;
  const statuses = 'COMPLETE|REFUSED|RETRY|UNRESOLVED';
  const sqlTime = value => value.slice(0, -1).replace('T', ' ');
  const url = new URL(NOTICE_LOGS_URL);
  url.searchParams.set('iso_timestamp_start', startIso);
  url.searchParams.set('iso_timestamp_end', endIso);
  url.searchParams.set('sql', `SELECT DISTINCT
  extract(event_message, '^(${kinds}) ') AS kind,
  extract(event_message, '^[A-Z_]+ ([a-f0-9]{64})') AS providerSha256,
  extract(event_message, '^[A-Z_]+ [a-f0-9]{64} (${statuses})') AS outcome
FROM logs
WHERE source = 'function_logs'
  AND timestamp >= '${sqlTime(startIso)}'
  AND timestamp < '${sqlTime(endIso)}'
  AND ((timestamp < '${sqlTime(sendEndIso)}' AND match(event_message, '^${NOTICE_SEND_MARKER} [a-f0-9]{64}[[:space:]]*$'))
    OR match(event_message, '^${NOTICE_DELIVERY_MARKER} [a-f0-9]{64} (${statuses})[[:space:]]*$'))
LIMIT 5`);
  let markers;
  try {
    const response = await fetchImpl(url.href, {
      method: 'GET', redirect: 'error', credentials: 'omit', cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
      headers: { authorization: 'Bearer ' + supabaseToken, accept: 'application/json' },
    });
    markers = await readBoundedJson(response, 8_192, 'ACCOUNT_NOTICE_DELIVERY_LOG_READ');
  } catch {
    throw new Error('ACCOUNT_NOTICE_DELIVERY_LOG_READ');
  }
  readNoticeDeliveryMarkers(markers);
  return Object.freeze({ kind: 'RAVRADAR_INACTIVITY_TEST_DELIVERY_PROOF', runId: Number(runId), sourceHead });
}
