import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFile, mkdir, readFile, realpath, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { readBoundedPublicManifest } from './lib/pages-generation-order.mjs';
import { DMI_PRODUCER_JOB, DMI_PRODUCER_STEP, successfulStep } from './lib/terminal-dmi-cache.mjs';

const REPOSITORY = 'jakobjorgensen82-commits/RavRadar';
const WORKFLOW = '.github/workflows/run-current-weather-once.yml';
const OBSERVE = 'Observe exact restored RAW coverage for the locked successor before DMI';
const PROOF_UPLOAD = 'Publish the bounded RAW rotation handoff before DMI';
const PROOF_WAIT = 'Wait for the RAW rotation decision before DMI';
const PROOF_ACTIVE_STEPS = new Set([
  'Plan bounded current history from the actual selected continuation', OBSERVE,
  'Confirm the two existing RAW copies with read access', PROOF_UPLOAD, PROOF_WAIT,
]);
const RESULT_JOB = 'Retire verified older DMI RAW archives';
const RESULT_UPLOAD = 'Publish the RAW rotation decision';
const SAVED_OBSERVATION = 'Prove that this run saved the required DMI originals';
const SAVED_UPLOAD = 'Publish same-run DMI RAW coverage receipt';
const RAW_SAVE_CLOSURE = 'Require physically stopped ordinary DMI before reading or saving its result';
const RAW_SAVE_ADMISSION = 'Measure room for the next DMI RAW cache';
const RAW_SAVE_MEASUREMENT = 'Measure the closed DMI RAW save input';
const RAW_SAVE_INTENT_UPLOAD = 'Publish the DMI RAW save intent';
const RAW_SAVE_STEP = 'Save progressed DMI GRIB download cache';
const RAW_SAVE_READMISSION = 'Remeasure RAW capacity after a proven local refusal';
const RAW_RETRY_MEASUREMENT = 'Measure the closed DMI RAW retry input';
const RAW_RETRY_INTENT_UPLOAD = 'Publish the DMI RAW retry intent';
const RAW_SAVE_RETRY = 'Save the same DMI RAW cache once after capacity recovers';
const RAW_READBACK_CONFIRMATION = 'Confirm the two existing RAW copies with read access';
const RAW_READBACK_UPLOAD = 'Publish the verified DMI RAW save readback';
const RAW_INTERRUPTION = new Set(['cancelled', 'failure', 'timed_out']);
const TRACE_OBSERVATION = 'Update central weather cache';
const TRACE_UPLOAD = 'Upload the payload-free current input-stage trace for every weather build';
const TERMINAL_JOB = 'Require a verified current-weather deployment';
const TERMINAL_STEP = 'Summarize and require the complete normal production path';
const SHA40 = /^[a-f0-9]{40}$/;
const ARTIFACT_DIGEST = /^sha256:[a-f0-9]{64}$/;
const MAX_ARTIFACT_BYTES = 16 * 1024;
const MAX_RECEIPT_BYTES = 1024;
const MODEL_TRACE_MAX_BYTES = 64 * 1024;
const ACCEPTED_CURRENT_CONFIRMATION = 'AUDIT-ACCEPTED-DMI-CURRENT-ORIGINAL';
const CURRENT_TRACE_PART_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,127}$/;
const RECEIPT_FILES = Object.freeze({ proof: 'handoff.json', result: 'decision.json', 'saved-coverage': 'coverage.json',
  'save-intent': 'intent.json', 'save-readback': 'readback.json',
  'model-input-trace': 'ravscore-current-input-stage-trace.json' });
const POLL_MS = 3000;
const RESULT_FAST_POLL_WINDOW_MS = 3 * 60_000;
const RESULT_LATE_POLL_MS = 10_000;
const RETRYABLE_RESULT_OBSERVATIONS = new Set([
  'artifact-inventory-incomplete', 'incomplete-jobs', 'result-publication-incomplete',
]);
const TEMPORARY_METADATA_HTTP = [429, 500, 502, 503, 504];
const TEMPORARY_METADATA_CONNECTION = ['EAI_AGAIN', 'ECONNRESET', 'ETIMEDOUT', 'UND_ERR_CONNECT_TIMEOUT', 'UND_ERR_SOCKET'];
const MISSING_PROOF_PRODUCER_POLL_INTERVAL = 10;
// The cache writer can still be verifying an exact reply when the old three-minute wait ends.
// This includes time to download proof, run the three-minute writer and publish its result.
const DEADLINE_MS = { proof: 15 * 60_000, 'observe-proof': 90_000, result: 8 * 60_000, 'saved-coverage': 30_000 };
const PROOF_HARD_DEADLINE_MS = 25 * 60_000;
const positive = value => Number.isSafeInteger(value) && value > 0;
const timestamp = value => typeof value === 'string' ? Date.parse(value) : NaN;
const hold = reason => ({ status: 'HOLD', reason });
const pending = () => ({ status: 'PENDING' });

function temporaryMetadataRead(error) {
  return TEMPORARY_METADATA_HTTP.includes(error?.statusCode)
    || (error?.statusCode === 403 && error.rateLimited === true)
    || ['TimeoutError', 'AbortError'].includes(error?.name)
    || TEMPORARY_METADATA_CONNECTION.includes(error?.cause?.code ?? error?.code);
}

function metadataHttpError(response) {
  const retryAfter = response.headers.get('retry-after') ?? '';
  const reset = response.headers.get('x-ratelimit-reset') ?? '';
  const exhausted = response.headers.get('x-ratelimit-remaining') === '0';
  const retryAfterMs = /^\d{1,10}$/.test(retryAfter) ? Number(retryAfter) * 1000 : 0;
  const resetDelayMs = exhausted && /^\d{1,10}$/.test(reset) ? Number(reset) * 1000 - Date.now() : 0;
  const rateLimited = response.status === 429 || (response.status === 403 && (exhausted || retryAfterMs > 0));
  const retryDelayMs = Math.max(0, retryAfterMs, resetDelayMs) || (rateLimited ? 60_000 : 0);
  return Object.assign(new Error('RAW_ARTIFACT_METADATA_HTTP'), {
    statusCode: response.status, rateLimited, retryDelayMs,
  });
}

function normalRun(run, { repositoryId, runId, attempt, head }) {
  return run?.id === runId && run.run_attempt === attempt && run.head_sha === head && run.head_branch === 'main'
    && run.repository?.id === repositoryId && run.repository.full_name === REPOSITORY
    && run.head_repository?.id === repositoryId && run.path === WORKFLOW && run.event === 'workflow_dispatch'
    && run.status === 'in_progress' && run.conclusion === null
    && run.actor?.login === 'github-actions[bot]' && run.triggering_actor?.login === 'github-actions[bot]';
}

async function observeMissingProofProducer({ repositoryId, runId, attempt, head, getJson }, requireActiveAttempt = false) {
  const attemptPath = `/repos/${REPOSITORY}/actions/runs/${runId}/attempts/${attempt}`;
  try {
    const response = await getJson(`${attemptPath}/jobs?per_page=100`);
    if (!Array.isArray(response?.jobs) || response.total_count !== response.jobs.length
        || response.jobs.length > 100) return pending();
    const producers = response.jobs.filter(job => job?.name === DMI_PRODUCER_JOB);
    const [producer] = producers;
    if (producers.length !== 1 || !positive(producer.id) || producer.run_id !== runId
        || producer.run_attempt !== attempt || producer.head_sha !== head
        || producer.head_branch !== 'main') return pending();
    const steps = Array.isArray(producer.steps) ? producer.steps : [];
    const upload = steps.filter(step => step?.name === PROOF_UPLOAD);
    if (upload.length === 1 && upload[0].status === 'completed' && upload[0].conclusion === 'skipped') {
      return hold('producer-skipped-proof-upload');
    }
    if (producer.status === 'completed'
        && ['failure', 'cancelled', 'timed_out', 'skipped'].includes(producer.conclusion)) {
      return hold('producer-finished-without-proof');
    }
    if (requireActiveAttempt && producer.status === 'in_progress' && producer.conclusion === null) {
      const active = steps.filter(step => step?.status === 'in_progress');
      const [step] = active;
      if (active.length === 1 && PROOF_ACTIVE_STEPS.has(step.name) && positive(step.number)
          && step.conclusion === null && Number.isFinite(timestamp(step.started_at)) && step.completed_at == null
          && normalRun(await getJson(attemptPath), { repositoryId, runId, attempt, head })) {
        return { status: 'ACTIVE' };
      }
    }
  } catch {
    // An unavailable observation grants no extra time and proves no completion.
  }
  return pending();
}

function exactArtifact(row, { name, repositoryId, runId, head }, now) {
  return row?.name === name && positive(row.id) && row.expired === false
    && positive(row.size_in_bytes) && row.size_in_bytes <= MAX_ARTIFACT_BYTES
    && ARTIFACT_DIGEST.test(row.digest ?? '') && timestamp(row.expires_at) > now
    && row.workflow_run?.id === runId && row.workflow_run?.head_sha === head
    && row.workflow_run?.head_branch === 'main' && row.workflow_run?.repository_id === repositoryId
    && row.workflow_run?.head_repository_id === repositoryId;
}

function publicationStep(response, { kind, runId, attempt, head }) {
  if (!Array.isArray(response?.jobs) || response.total_count !== response.jobs.length
      || response.jobs.length > 100) return hold('incomplete-jobs');
  const result = kind === 'result';
  const jobs = response.jobs.filter(job => job?.name === (result ? RESULT_JOB : DMI_PRODUCER_JOB));
  if (jobs.length !== 1) return jobs.length === 0 ? null : hold('ambiguous-publisher');
  const [job] = jobs;
  if (!positive(job.id) || job.run_id !== runId || job.run_attempt !== attempt || job.head_sha !== head
      || job.head_branch !== 'main' || !Array.isArray(job.steps)) return hold('publisher-identity-unproved');
  if (!(job.status === 'in_progress' && job.conclusion === null)
      && !(job.status === 'completed' && job.conclusion === 'success')) {
    if (result && job.conclusion === null && ['queued', 'pending', 'waiting', 'completed'].includes(job.status)) {
      return hold('result-publication-incomplete');
    }
    return hold('publisher-not-successful');
  }

  const saved = kind === 'saved-coverage';
  const modelTrace = kind === 'model-input-trace';
  const uploadName = modelTrace ? TRACE_UPLOAD : saved ? SAVED_UPLOAD : result ? RESULT_UPLOAD : PROOF_UPLOAD;
  const upload = successfulStep(job, uploadName);
  if (!upload) {
    const rows = job.steps.filter(step => step?.name === uploadName);
    const [row] = rows;
    // GitHub can expose a finalized artifact before the upload step's conclusion
    // or timestamps are visible. Poll again without admitting the artifact.
    if (result && rows.length <= 1 && (!row
      || (row.conclusion === null && ['queued', 'pending', 'in_progress', 'completed'].includes(row.status))
      || (row.status === 'completed' && row.conclusion === 'success'
        && (row.started_at == null || row.completed_at == null)))) return hold('result-publication-incomplete');
    return job.status === 'completed' || rows.length > 1 || row?.status === 'completed'
      ? hold('upload-not-successful') : null;
  }
  if (result) return upload;
  const observed = successfulStep(job, modelTrace ? TRACE_OBSERVATION : saved ? SAVED_OBSERVATION : OBSERVE);
  if (!observed || observed.number >= upload.number || observed.completedAt > upload.startedAt) {
    return hold('observation-not-successful');
  }
  if (kind === 'proof') {
    const waiting = job.steps.filter(step => step?.name === PROOF_WAIT);
    if (job.status !== 'in_progress' || waiting.length > 1 || waiting[0]?.status === 'completed') {
      return hold('producer-not-waiting');
    }
    if (waiting.length === 0 || waiting[0].status === 'queued' || waiting[0].status === 'pending') return null;
    const [step] = waiting;
    if (step.status !== 'in_progress' || step.conclusion !== null || !positive(step.number)
        || step.number <= upload.number || !(timestamp(step.started_at) >= upload.completedAt)) {
      return hold('producer-not-waiting');
    }
  }
  if (modelTrace) {
    const rawPublished = successfulStep(job, SAVED_UPLOAD);
    if (!rawPublished || rawPublished.number <= upload.number || rawPublished.startedAt < upload.completedAt) {
      return hold('trace-before-raw-unproved');
    }
  }
  if (saved || modelTrace) {
    const terminal = response.jobs.filter(row => row?.name === TERMINAL_JOB);
    const [completion] = terminal;
    const finalized = successfulStep(completion ?? {}, TERMINAL_STEP);
    if (job.status !== 'completed' || terminal.length !== 1 || completion.run_id !== runId
        || completion.run_attempt !== attempt || completion.head_sha !== head || completion.head_branch !== 'main'
        || completion.status !== 'completed' || completion.conclusion !== 'success'
        || !finalized || finalized.startedAt < upload.completedAt) {
      return hold('terminal-coverage-owner-unproved');
    }
  }
  return upload;
}

// Use the same authenticated read again immediately before each retirement.
// The receiver must also authenticate the downloaded contents independently.
export async function readRawRotationArtifactOnce({ kind, repositoryId, runId, attempt, head, getJson,
  expectedArtifactId, expectedDigest, now = Date.now, inspectMissingProofProducer = false } = {}) {
  if (!Object.hasOwn(DEADLINE_MS, kind) || !positive(repositoryId) || !positive(runId) || attempt !== 1
      || typeof head !== 'string' || !SHA40.test(head) || typeof getJson !== 'function'
      || (expectedArtifactId !== undefined && !positive(expectedArtifactId))
      || (expectedDigest !== undefined && (typeof expectedDigest !== 'string' || !ARTIFACT_DIGEST.test(expectedDigest)))) {
    return hold('invalid-context');
  }
  const label = kind === 'saved-coverage' ? 'raw-saved-coverage' : kind === 'result' ? 'raw-rotation-result' : 'raw-rotation-proof';
  const name = `${label}-${runId}-${attempt}`;
  const context = { kind, name, repositoryId, runId, attempt, head };
  const runPath = `/repos/${REPOSITORY}/actions/runs/${runId}`;
  const attemptPath = `${runPath}/attempts/${attempt}`;
  const readMetadata = async (endpoint, route) => {
    try { return await getJson(route); }
    catch (cause) {
      throw Object.assign(new Error('RAW_ARTIFACT_METADATA_READ', { cause }), { endpoint });
    }
  };
  try {
    const listing = await readMetadata('artifact-list', `${runPath}/artifacts?name=${name}&per_page=2`);
    if (!Array.isArray(listing?.artifacts) || listing.total_count > 1 || listing.artifacts.length > 1) {
      return hold('artifact-not-unique');
    }
    if (listing.total_count !== listing.artifacts.length) {
      const discoverProof = kind === 'proof' && expectedArtifactId === undefined && expectedDigest === undefined;
      const transientInventory = kind === 'result' || (discoverProof
        && (listing.total_count === 0 || listing.total_count === 1));
      return hold(transientInventory ? 'artifact-inventory-incomplete' : 'artifact-not-unique');
    }
    if (!listing.total_count) {
      if (kind === 'proof' && inspectMissingProofProducer) {
        return observeMissingProofProducer({ ...context, getJson });
      }
      return pending();
    }
    const [artifact] = listing.artifacts;
    if (!exactArtifact(artifact, context, now())
        || (expectedArtifactId !== undefined && artifact.id !== expectedArtifactId)
        || (expectedDigest !== undefined && artifact.digest !== expectedDigest)) {
      return hold('artifact-identity-unproved');
    }
    const run = await readMetadata('attempt', attemptPath);
    if (!normalRun(run, context)) return hold('run-not-current');
    const jobs = await readMetadata('jobs', `${attemptPath}/jobs?per_page=100`);
    const upload = publicationStep(jobs, context);
    if (!upload) return pending();
    if (upload.status === 'HOLD') return upload;
    const created = timestamp(artifact.created_at), updated = timestamp(artifact.updated_at);
    if (!(created >= upload.startedAt - 1000 && updated >= created && updated <= upload.completedAt + 2000)) {
      return hold('artifact-outside-upload-step');
    }
    return { status: 'FOUND', artifactId: artifact.id, digest: artifact.digest };
  } catch (error) {
    const cause = error?.cause;
    const temporary = (kind === 'proof' || kind === 'result') && temporaryMetadataRead(cause);
    const status = cause?.statusCode;
    return {
      ...hold(temporary ? 'metadata-temporarily-unavailable' : 'metadata-unavailable'),
      metadataEndpoint: error?.endpoint ?? 'response-validation',
      metadataCode: Number.isInteger(status) && status >= 100 && status <= 599
        ? `http-${status}` : temporary ? 'transport' : 'unreadable',
      retryDelayMs: temporary && positive(cause?.retryDelayMs) ? cause.retryDelayMs : 0,
    };
  }
}

// Separate admission for an audit of completed ordinary weather. The active
// rotation handshake above continues to require its in-progress owner.
export async function readTerminalWeatherArtifactOnce({ repositoryId, runId, attempt, head, getJson,
  kind = 'saved-coverage', expectedArtifactId, expectedDigest, now = Date.now } = {}) {
  if (!['saved-coverage', 'model-input-trace'].includes(kind) || !positive(repositoryId) || !positive(runId) || attempt !== 1 || typeof head !== 'string' || !SHA40.test(head)
    || typeof getJson !== 'function' || typeof now !== 'function'
    || (expectedArtifactId !== undefined && !positive(expectedArtifactId))
    || (expectedDigest !== undefined && (typeof expectedDigest !== 'string' || !ARTIFACT_DIGEST.test(expectedDigest)))) {
    return hold('invalid-context');
  }

  const prefix = kind === 'model-input-trace' ? 'ravscore-current-input-stage-trace-' : 'raw-saved-coverage-';
  const name = prefix + runId + '-' + attempt;
  const context = { kind, name, repositoryId, runId, attempt, head };
  const runPath = '/repos/' + REPOSITORY + '/actions/runs/' + runId;
  const attemptPath = runPath + '/attempts/' + attempt;
  try {
    const run = await getJson(attemptPath);
    if (run?.status !== 'completed' || run.conclusion !== 'success' || run.id !== runId || run.run_attempt !== attempt
      || run.head_sha !== head || run.head_branch !== 'main' || run.repository?.id !== repositoryId
      || run.repository.full_name !== REPOSITORY || run.head_repository?.id !== repositoryId || run.path !== WORKFLOW
      || run.event !== 'workflow_dispatch' || run.actor?.login !== 'github-actions[bot]'
      || run.triggering_actor?.login !== 'github-actions[bot]') return hold('terminal-run-unproved');

    const listing = await getJson(runPath + '/artifacts?name=' + name + '&per_page=2');
    if (listing?.total_count !== 1 || !Array.isArray(listing.artifacts) || listing.artifacts.length !== 1) {
      return hold('artifact-not-unique');
    }
    const [artifact] = listing.artifacts;
    if (!exactArtifact(artifact, context, now())
      || (expectedArtifactId !== undefined && artifact.id !== expectedArtifactId)
      || (expectedDigest !== undefined && artifact.digest !== expectedDigest)) return hold('artifact-identity-unproved');

    const upload = publicationStep(await getJson(attemptPath + '/jobs?per_page=100'), context);
    if (!upload) return hold('upload-not-successful');
    if (upload.status === 'HOLD') return upload;
    const created = timestamp(artifact.created_at), updated = timestamp(artifact.updated_at);
    if (!(created >= upload.startedAt - 1000 && updated >= created && updated <= upload.completedAt + 2000)) {
      return hold('artifact-outside-upload-step');
    }
    return { status: 'FOUND', artifactId: artifact.id, digest: artifact.digest };
  } catch {
    return hold('metadata-unavailable');
  }
}

function completedRawSaveRun(run, { repositoryId, runId, attempt, head }) {
  return run?.status === 'completed' && run.id === runId && run.run_attempt === attempt && run.head_sha === head
    && run.head_branch === 'main' && run.repository?.id === repositoryId && run.repository.full_name === REPOSITORY
    && run.head_repository?.id === repositoryId && run.path === WORKFLOW && run.event === 'workflow_dispatch'
    && run.actor?.login === 'github-actions[bot]' && run.triggering_actor?.login === 'github-actions[bot]';
}

function rawSavePublisher(response, { runId, attempt, head }) {
  if (!Array.isArray(response?.jobs) || response.total_count !== response.jobs.length
      || response.jobs.length > 100) return null;
  const jobs = response.jobs.filter(job => job?.name === DMI_PRODUCER_JOB);
  const [job] = jobs;
  return jobs.length === 1 && positive(job.id) && job.run_id === runId && job.run_attempt === attempt
    && job.head_sha === head && job.head_branch === 'main' && Array.isArray(job.steps) ? job : null;
}

function orderedRawSaveSteps(job, names, lower, upper) {
  const steps = names.map(name => successfulStep(job, name));
  if (steps.some((step, index) => !step || !(step.startedAt >= lower && step.completedAt <= upper)
    || (index > 0 && (steps[index - 1].number >= step.number || steps[index - 1].completedAt > step.startedAt)))) {
    return null;
  }
  return steps;
}

function rawSaveArtifactInUpload(artifact, upload) {
  const created = timestamp(artifact.created_at), updated = timestamp(artifact.updated_at);
  return created >= upload.startedAt - 1000 && updated >= created && updated <= upload.completedAt + 2000;
}

function interruptedRawStep(job, name, predecessor, jobEndedAt) {
  const rows = job.steps.filter(step => step?.name === name);
  const [step] = rows;
  const startedAt = timestamp(step?.started_at);
  const completedAt = step?.status === 'completed' && RAW_INTERRUPTION.has(step.conclusion)
    ? timestamp(step.completed_at)
    : step?.status === 'in_progress' && step.conclusion === null && step.completed_at == null ? jobEndedAt : NaN;
  return rows.length === 1 && positive(step.number) && step.number > predecessor.number
    && predecessor.completedAt <= startedAt && startedAt <= completedAt && completedAt <= jobEndedAt
    ? {number: step.number, startedAt, completedAt} : null;
}

// Admission of the intent alone does not establish that the GitHub cache was
// finalized. The receiver must also check cache creation and restored bytes.
export async function readInterruptedRawSaveIntentOnce({ repositoryId, runId, attempt, head, getJson,
  now = Date.now } = {}) {
  if (!positive(repositoryId) || !positive(runId) || attempt !== 1 || typeof head !== 'string' || !SHA40.test(head)
      || typeof getJson !== 'function' || typeof now !== 'function') return hold('invalid-context');
  const context = { repositoryId, runId, attempt, head };
  const runPath = '/repos/' + REPOSITORY + '/actions/runs/' + runId;
  const attemptPath = runPath + '/attempts/' + attempt;
  try {
    const observedAt = now();
    if (!Number.isFinite(observedAt)) return hold('invalid-context');
    const run = await getJson(attemptPath);
    if (!completedRawSaveRun(run, context) || !RAW_INTERRUPTION.has(run.conclusion)) {
      return hold('interrupted-run-unproved');
    }

    const job = rawSavePublisher(await getJson(attemptPath + '/jobs?per_page=100'), context);
    const started = timestamp(job?.started_at), ended = timestamp(job?.completed_at), runEnded = timestamp(run.updated_at);
    if (job?.status !== 'completed' || !RAW_INTERRUPTION.has(job.conclusion)
        || !(timestamp(run.run_started_at) <= started && started <= ended && ended <= runEnded && runEnded <= observedAt)) {
      return hold('interrupted-publisher-unproved');
    }
    const firstSave = successfulStep(job, RAW_SAVE_STEP);
    const preparation = firstSave
      ? [RAW_SAVE_STEP, RAW_SAVE_READMISSION, RAW_RETRY_MEASUREMENT, RAW_RETRY_INTENT_UPLOAD]
      : [RAW_SAVE_MEASUREMENT, RAW_SAVE_INTENT_UPLOAD];
    const prerequisites = orderedRawSaveSteps(job, [
      DMI_PRODUCER_STEP, RAW_SAVE_CLOSURE, RAW_SAVE_ADMISSION, ...preparation,
    ], started, ended);
    if (!prerequisites) return hold(firstSave ? 'raw-save-retry-intent-upload-unproved' : 'raw-save-intent-upload-unproved');
    const upload = prerequisites.at(-1);

    const save = interruptedRawStep(job, firstSave ? RAW_SAVE_RETRY : RAW_SAVE_STEP, upload, ended);
    if (!save) return hold('interrupted-save-step-unproved');
    const {startedAt: saveStartedAt, completedAt: saveEndedAt} = save;
    if (firstSave) {
      // The receiver admits one second before and two seconds after the save
      // timestamps. The expanded retry window must exclude the initial save.
      if (saveStartedAt - 1000 <= firstSave.completedAt + 2000) return hold('save-windows-overlap');
    } else {
      for (const stepName of [RAW_SAVE_READMISSION, RAW_RETRY_MEASUREMENT, RAW_RETRY_INTENT_UPLOAD, RAW_SAVE_RETRY]) {
        const retries = job.steps.filter(step => step?.name === stepName);
        const [retry] = retries;
        if (retries.length > 1 || (retry && (!positive(retry.number) || retry.number <= save.number
            || retry.status !== 'completed' || retry.conclusion !== 'skipped'))) {
          return hold('save-retry-not-excluded');
        }
      }
    }
    const name = 'raw-save-intent-' + runId + '-' + attempt + (firstSave ? '-retry' : '');
    const listing = await getJson(runPath + '/artifacts?name=' + name + '&per_page=2');
    if (listing?.total_count !== 1 || !Array.isArray(listing.artifacts) || listing.artifacts.length !== 1) {
      return hold('artifact-not-unique');
    }
    const [artifact] = listing.artifacts;
    if (!exactArtifact(artifact, { ...context, name }, observedAt)) return hold('artifact-identity-unproved');
    if (!rawSaveArtifactInUpload(artifact, upload)) return hold('artifact-outside-upload-step');
    return { status: 'FOUND', artifactId: artifact.id, digest: artifact.digest, jobId: job.id,
      runEndedAt: runEnded, saveStartedAt, saveEndedAt };
  } catch {
    return hold('metadata-unavailable');
  }
}

// The adopter publishes this receipt after its normal coverage observation.
// The positively witnessed upload can survive a later weather failure.
export async function readRecoveredRawReadbackOnce({ repositoryId, cacheId, getJson, now = Date.now } = {}) {
  if (!positive(repositoryId) || !positive(cacheId) || typeof getJson !== 'function' || typeof now !== 'function') {
    return hold('invalid-context');
  }
  const name = 'raw-save-readback-' + cacheId;
  const base = '/repos/' + REPOSITORY + '/actions';
  try {
    const observedAt = now();
    if (!Number.isFinite(observedAt)) return hold('invalid-context');
    const listing = await getJson(base + '/artifacts?name=' + name + '&per_page=2');
    if (listing?.total_count === 0 && Array.isArray(listing.artifacts) && listing.artifacts.length === 0) {
      return { status: 'ABSENT' };
    }
    if (listing?.total_count !== 1 || !Array.isArray(listing.artifacts) || listing.artifacts.length !== 1) {
      return hold('artifact-not-unique');
    }
    const [artifact] = listing.artifacts;
    const runId = artifact?.workflow_run?.id, head = artifact?.workflow_run?.head_sha, attempt = 1;
    const context = { repositoryId, runId, attempt, head, name };
    if (!positive(runId) || typeof head !== 'string' || !SHA40.test(head) || !exactArtifact(artifact, context, observedAt)) {
      return hold('artifact-identity-unproved');
    }

    const attemptPath = base + '/runs/' + runId + '/attempts/1';
    const run = await getJson(attemptPath);
    const active = normalRun(run, context);
    const terminal = completedRawSaveRun(run, context)
      && (run.conclusion === 'success' || RAW_INTERRUPTION.has(run.conclusion));
    if (!active && !terminal) return hold('readback-run-unproved');

    const job = rawSavePublisher(await getJson(attemptPath + '/jobs?per_page=100'), context);
    const started = timestamp(job?.started_at), runStartedAt = timestamp(run.run_started_at);
    const runEnded = timestamp(run.updated_at);
    const closed = job?.status === 'completed' && (job.conclusion === 'success' || RAW_INTERRUPTION.has(job.conclusion));
    const ended = closed ? timestamp(job.completed_at) : observedAt;
    if ((!closed && !(active && job?.status === 'in_progress' && job.conclusion === null && job.completed_at == null))
        || !(runStartedAt <= started && started <= ended && ended <= observedAt)
        || (terminal && !(ended <= runEnded && runEnded <= observedAt))) {
      return hold('readback-publisher-unproved');
    }
    const names = [OBSERVE, RAW_READBACK_CONFIRMATION];
    const steps = orderedRawSaveSteps(job, [...names, RAW_READBACK_UPLOAD], started, ended);
    let upload = steps?.at(-1);
    if (!upload && terminal && RAW_INTERRUPTION.has(run.conclusion) && RAW_INTERRUPTION.has(job.conclusion)) {
      const readback = orderedRawSaveSteps(job, names, started, ended);
      if (readback) upload = interruptedRawStep(job, RAW_READBACK_UPLOAD, readback.at(-1), ended);
    }
    // A terminal runner may have finalized the artifact before recording a
    // green step. The caller must still download and authenticate the full ZIP.
    if (!upload) return hold('readback-upload-unproved');
    if (!rawSaveArtifactInUpload(artifact, upload)) return hold('artifact-outside-upload-step');
    return { status: 'FOUND', artifactId: artifact.id, digest: artifact.digest, runId, head, jobId: job.id, runStartedAt };
  } catch {
    return hold('metadata-unavailable');
  }
}

export async function findRawRotationArtifact({ pause = wait, signal, ...context } = {}) {
  if (!Object.hasOwn(DEADLINE_MS, context.kind)) return hold('invalid-context');
  const isProof = context.kind === 'proof';
  const isResult = context.kind === 'result';
  const originalDeadline = DEADLINE_MS[context.kind];
  const startedAt = performance.now();
  const normalLookups = Math.ceil((isResult ? RESULT_FAST_POLL_WINDOW_MS : originalDeadline) / POLL_MS);
  const lateResultLookups = isResult ? Math.ceil((originalDeadline - RESULT_FAST_POLL_WINDOW_MS) / RESULT_LATE_POLL_MS) : 0;
  const lookups = isProof ? Math.ceil(PROOF_HARD_DEADLINE_MS / POLL_MS) : normalLookups + lateResultLookups;
  let lastProgressPoll = -MISSING_PROOF_PRODUCER_POLL_INTERVAL;
  let lastIncompleteObservation;
  let delay = POLL_MS;
  try {
    for (let poll = 0; poll < lookups && !signal?.aborted; poll += 1) {
      if (poll) await pause(delay, undefined, { signal });
      delay = isResult && poll >= normalLookups - 1 ? RESULT_LATE_POLL_MS : POLL_MS;
      const extending = isProof && (poll >= normalLookups || performance.now() - startedAt >= originalDeadline);
      // Waiting longer is independent of authenticating any artifact that appears.
      if (extending && poll - lastProgressPoll >= MISSING_PROOF_PRODUCER_POLL_INTERVAL) {
        const builder = await observeMissingProofProducer(context, true);
        if (builder.status === 'HOLD') return builder;
        if (builder.status !== 'ACTIVE' || signal?.aborted) break;
        lastProgressPoll = poll;
      }
      const finding = await readRawRotationArtifactOnce({
        ...context, inspectMissingProofProducer: !extending && poll % MISSING_PROOF_PRODUCER_POLL_INTERVAL === 0,
      });
      if (signal?.aborted) break;
      if (finding.status === 'PENDING') continue;
      const retryable = finding.reason === 'metadata-temporarily-unavailable'
        || (context.kind === 'proof' && finding.reason === 'artifact-inventory-incomplete')
        || (context.kind === 'result' && RETRYABLE_RESULT_OBSERVATIONS.has(finding.reason));
      if (!retryable) return finding;
      lastIncompleteObservation = finding;
      delay = Math.max(delay, finding.retryDelayMs ?? 0);
      if (delay >= originalDeadline) return finding;
      if (isProof && !extending && delay > POLL_MS
          && performance.now() - startedAt + delay >= originalDeadline) return finding;
    }
  } catch {
    if (!signal?.aborted) return hold('metadata-unavailable');
  }
  return lastIncompleteObservation ?? hold('artifact-not-ready');
}

function receiptHttpError(response, phase) {
  const error = metadataHttpError(response);
  error.message = 'RAW_RECEIPT_' + phase + '_HTTP_' + response.status;
  return error;
}

async function readRawRotationZip({ artifactId, digest, token, fetchImpl }, signal) {
  const route = `https://api.github.com/repos/${REPOSITORY}/actions/artifacts/${artifactId}/zip`;
  const response = await fetchImpl(route, { redirect: 'manual', cache: 'no-store', signal,
    headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2026-03-10' } });
  await response.body?.cancel().catch(() => {});
  if (response.status !== 302) throw receiptHttpError(response, 'API');
  const location = response.headers.get('location');
  if (!location) throw new Error('RAW_RECEIPT_REDIRECT');
  const storage = new URL(location);
  if (storage.protocol !== 'https:' || storage.username || storage.password || storage.port || storage.hash
    || !['.blob.core.windows.net', '.githubusercontent.com'].some(suffix => storage.hostname.endsWith(suffix))) {
    throw new Error('RAW_RECEIPT_REDIRECT');
  }

  // The short-lived storage URL already authenticates this request.
  const archive = await fetchImpl(storage.href, { redirect: 'error', cache: 'no-store', signal });
  if (archive.status !== 200) {
    await archive.body?.cancel().catch(() => {});
    throw receiptHttpError(archive, 'STORAGE');
  }
  const contentLength = archive.headers.get('content-length');
  if (!archive.body || ![null, 'identity'].includes(archive.headers.get('content-encoding'))
    || (contentLength !== null && (!/^[1-9][0-9]*$/.test(contentLength) || Number(contentLength) > MAX_ARTIFACT_BYTES))) {
    await archive.body?.cancel();
    throw new Error('RAW_RECEIPT_HTTP');
  }
  const reader = archive.body.getReader();
  const chunks = [];
  let size = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_ARTIFACT_BYTES) throw new Error('RAW_RECEIPT_SIZE');
      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
  const zip = Buffer.concat(chunks, size);
  if (!size || (contentLength !== null && size !== Number(contentLength))
    || 'sha256:' + createHash('sha256').update(zip).digest('hex') !== digest) throw new Error('RAW_RECEIPT_DIGEST');
  return zip;
}

// The finder already proved the artifact identity. Retry only a temporary
// read of that same immutable ZIP. Begin at GitHub again for a fresh signed URL.
export async function downloadRawRotationReceipt({ kind, artifactId, digest, token,
  fetchImpl = fetch, pause = wait, python = process.platform === 'win32' ? 'python' : 'python3' } = {}) {
  if (!Object.hasOwn(RECEIPT_FILES, kind) || !positive(artifactId) || !ARTIFACT_DIGEST.test(digest ?? '')
    || typeof token !== 'string' || !/^\S{1,4096}$/.test(token)) throw new Error('RAW_RECEIPT_IDENTITY');

  const receiptTimeoutMs = 30_000;
  const expiresAt = performance.now() + receiptTimeoutMs;
  const deadline = AbortSignal.timeout(receiptTimeoutMs);
  let zip;
  for (let attempt = 1; ; attempt++) {
    try {
      zip = await readRawRotationZip({ artifactId, digest, token, fetchImpl },
        AbortSignal.any([deadline, AbortSignal.timeout(8_000)]));
      break;
    } catch (error) {
      if (attempt === 3 || deadline.aborted || (error?.statusCode !== 404 && !temporaryMetadataRead(error))) throw error;
      const delay = Math.max(POLL_MS, error.retryDelayMs ?? 0);
      if (performance.now() + delay >= expiresAt) throw error;
      await pause(delay, undefined, { signal: deadline });
    }
  }

  const name = RECEIPT_FILES[kind];
  const maximumBytes = kind === 'model-input-trace' ? MODEL_TRACE_MAX_BYTES : MAX_RECEIPT_BYTES;
  const extractor = [
    'import io, sys, zipfile',
    'archive = zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read()))',
    'assert archive.namelist() == [sys.argv[1]]',
    'member = archive.infolist()[0]',
    'assert not member.is_dir() and not (member.flag_bits & 1) and 0 < member.file_size <= int(sys.argv[2])',
    'data = archive.read(member)',
    'assert len(data) == member.file_size',
    'sys.stdout.buffer.write(data)',
  ].join('\n');
  try {
    const bytes = execFileSync(python, ['-I', '-c', extractor, name, String(maximumBytes)],
      { input: zip, timeout: 3000, maxBuffer: Math.max(4096, maximumBytes), windowsHide: true,
        env: { PATH: process.env.PATH }, stdio: ['pipe', 'pipe', 'pipe'] });
    if (!bytes.length || bytes.length > maximumBytes) throw new Error();
    return { name, bytes };
  } catch {
    throw new Error('RAW_RECEIPT_ZIP');
  }
}

// The exact terminal artifact was located above and read through the SHA-bound
// ZIP reader. Older traces without the comparison remain archive-only evidence.
export function readModelInputTraceParts(bytes, productionReferenceAt, expectedPartId = null) {
  if (!Buffer.isBuffer(bytes) || !bytes.length || bytes.length > MODEL_TRACE_MAX_BYTES) return [];
  const value = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  if (value?.schemaVersion !== 1 || value.kind !== 'RAVSCORE_CURRENT_INPUT_STAGE_TRACE'
    || value.productionReferenceAt !== productionReferenceAt
    || value.rawVectorsIncluded !== false || value.coordinatesIncluded !== false
    || !Array.isArray(value.rows) || value.rows.length < 1 || value.rows.length > 32
    || value.requestedPartCount !== value.rows.length || value.tracedPartCount !== value.rows.length) return [];

  const seen = new Set();
  const matched = [];
  for (const row of value.rows) {
    if (typeof row?.partId !== 'string' || !CURRENT_TRACE_PART_ID.test(row.partId)
      || seen.has(row.partId) || typeof row.archiveModelInputMatch !== 'boolean') return [];
    seen.add(row.partId);
    if (!row.archiveModelInputMatch) continue;
    if (row.model?.currentVerified !== true || row.model.currentTransition === 'NATIVE_CADENCE_HOLD'
      || row.sanitized?.stateOnlyHoldPresent !== false) return [];
    if (expectedPartId === null || expectedPartId === row.partId) matched.push(row.partId);
  }
  return matched;
}

export function readAcceptedDmiCurrentAuditConfirmation(value) {
  if (value === ACCEPTED_CURRENT_CONFIRMATION) return { partId: null };
  const prefix = ACCEPTED_CURRENT_CONFIRMATION + ':';
  if (typeof value !== 'string' || !value.startsWith(prefix)) return null;
  const [partId, mode, ...extra] = value.slice(prefix.length).split(':');
  if (!CURRENT_TRACE_PART_ID.test(partId) || partId === 'OFFICIAL-ORIGINAL' || extra.length
    || mode !== undefined && mode !== 'OFFICIAL-ORIGINAL') return null;
  return mode === undefined ? { partId } : { partId, officialOriginal: true };
}

// Only the source run of the already qualified saved generation is eligible.
// Transport failure leaves the original archive-only comparison available.
export async function readPublishedModelInputParts({ runId, head, productionReferenceAt, expectedPartId = null,
  officialOriginal = false }, env = process.env) {
  const token = env.GH_TOKEN;
  if (env.GITHUB_REPOSITORY !== REPOSITORY || env.GITHUB_REF !== 'refs/heads/main'
    || env.GITHUB_EVENT_NAME !== 'workflow_dispatch' || env.GITHUB_RUN_ATTEMPT !== '1'
    || env.GITHUB_WORKFLOW_REF !== REPOSITORY + '/.github/workflows/audit-saved-weather-inputs.yml@refs/heads/main'
    || env.GITHUB_ACTIONS !== 'true' || env.RUNNER_ENVIRONMENT !== 'github-hosted'
    || !/^\S{1,4096}$/.test(token ?? '')) return [];
  try {
    const { inputs } = JSON.parse(await readFile(env.GITHUB_EVENT_PATH, 'utf8'));
    const requested = readAcceptedDmiCurrentAuditConfirmation(inputs?.confirmation);
    if (!requested || requested.partId !== expectedPartId || (requested.officialOriginal === true) !== officialOriginal
      || inputs.expected_main_head !== env.GITHUB_SHA || !SHA40.test(env.GITHUB_SHA ?? '')
      || inputs.progress_source_run_id !== String(runId) || inputs.progress_source_attempt !== '1'
      || inputs.component_summary_reference_at !== productionReferenceAt) return [];
    const artifact = await readTerminalWeatherArtifactOnce({
      kind: 'model-input-trace', runId, head, attempt: 1, repositoryId: Number(env.GITHUB_REPOSITORY_ID),
      getJson: async route => {
        const response = await fetch('https://api.github.com' + route, {
          redirect: 'error', cache: 'no-store', signal: AbortSignal.timeout(6000),
          headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
        });
        if (response.status !== 200) throw new Error('MODEL_INPUT_TRACE_METADATA');
        return JSON.parse(await readBoundedPublicManifest(response));
      },
    });
    if (artifact.status !== 'FOUND') return [];
    const { bytes } = await downloadRawRotationReceipt({
      kind: 'model-input-trace', artifactId: artifact.artifactId, digest: artifact.digest, token,
    });
    return readModelInputTraceParts(bytes, productionReferenceAt, expectedPartId);
  } catch {
    return [];
  }
}

async function main(env, args) {
  const option = args.length === 1 && args[0].startsWith('--') ? args[0].slice(2) : '';
  const download = option.startsWith('download-');
  const kind = download ? option.slice('download-'.length) : option;
  if (env.GITHUB_REPOSITORY !== REPOSITORY || env.GITHUB_API_URL !== 'https://api.github.com'
      || env.GITHUB_WORKFLOW_REF !== `${REPOSITORY}/${WORKFLOW}@refs/heads/main`
      || env.GITHUB_ACTIONS !== 'true' || env.RUNNER_ENVIRONMENT !== 'github-hosted'
      || env.GITHUB_REF !== 'refs/heads/main' || env.GITHUB_EVENT_NAME !== 'workflow_dispatch'
      || env.GITHUB_ACTOR !== 'github-actions[bot]' || env.GITHUB_TRIGGERING_ACTOR !== 'github-actions[bot]'
      || !/^\S{1,4096}$/.test(env.GITHUB_TOKEN ?? '') || !env.GITHUB_OUTPUT
      || ![env.GITHUB_REPOSITORY_ID, env.GITHUB_RUN_ID, env.GITHUB_RUN_ATTEMPT]
        .every(value => /^[1-9][0-9]{0,15}$/.test(value ?? '')) || !Object.hasOwn(DEADLINE_MS, kind)) {
    if (download) throw new Error('RAW_RECEIPT_CONTEXT');
    if (env.GITHUB_OUTPUT) await appendFile(env.GITHUB_OUTPUT, 'artifact_status=hold\nartifact_reason=invalid-context\n');
    return;
  }
  if (download) {
    const { name, bytes } = await downloadRawRotationReceipt({ kind,
      artifactId: Number(env.RAW_ROTATION_ARTIFACT_ID), digest: env.RAW_ROTATION_ARTIFACT_DIGEST, token: env.GITHUB_TOKEN });
    const parent = path.resolve(env.RUNNER_TEMP);
    if (await realpath(parent) !== parent) throw new Error('RAW_RECEIPT_DIRECTORY');
    const directory = path.join(parent, 'ravradar-raw-rotation-received');
    await mkdir(directory, { mode: 0o700 });
    await writeFile(path.join(directory, name), bytes, { flag: 'wx', mode: 0o600 });
    return;
  }
  const signal = AbortSignal.timeout(kind === 'proof' ? PROOF_HARD_DEADLINE_MS : DEADLINE_MS[kind]);
  const finding = await findRawRotationArtifact({ kind, repositoryId: Number(env.GITHUB_REPOSITORY_ID),
    runId: Number(env.GITHUB_RUN_ID), attempt: Number(env.GITHUB_RUN_ATTEMPT), head: env.GITHUB_SHA, signal,
    getJson: async route => {
      const response = await fetch('https://api.github.com' + route, {
        method: 'GET', redirect: 'error', cache: 'no-store',
        signal: AbortSignal.any([signal, AbortSignal.timeout(6000)]),
        headers: { Authorization: 'Bearer ' + env.GITHUB_TOKEN, Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2026-03-10' },
      });
      if (response.status !== 200) {
        const error = metadataHttpError(response);
        await response.body?.cancel().catch(() => {});
        throw error;
      }
      return JSON.parse(await readBoundedPublicManifest(response));
    },
  });
  if (finding.status !== 'FOUND') console.log('RAW_ROTATION_ARTIFACT_HOLD ' + kind + ' ' + finding.reason);
  if (finding.metadataEndpoint) {
    console.log('RAW_ROTATION_METADATA_READ ' + kind + ' ' + finding.metadataEndpoint + ' ' + finding.metadataCode);
  }
  await appendFile(env.GITHUB_OUTPUT, finding.status === 'FOUND'
    ? `artifact_status=found\nartifact_id=${finding.artifactId}\nartifact_digest=${finding.digest}\n`
    : `artifact_status=hold\nartifact_reason=${finding.reason}\n`);
}

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  try { await main(process.env, process.argv.slice(2)); }
  catch (error) {
    const code = error?.message;
    if (/^RAW_RECEIPT_(?:IDENTITY|CONTEXT|DIRECTORY|REDIRECT|HTTP|DIGEST|SIZE|ZIP|(?:API|STORAGE)_HTTP_[1-5][0-9]{2})$/.test(code ?? '')) {
      console.error(code);
    } else {
      console.error('RAW_ROTATION_ARTIFACT_FINDER_REFUSED');
    }
    process.exitCode = 1;
  }
}
