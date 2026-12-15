import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, mkdir, readFile, realpath, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { downloadRawRotationReceipt, findRawRotationArtifact, readRawRotationArtifactOnce,
  readTerminalWeatherArtifactOnce, readInterruptedRawSaveIntentOnce, readRecoveredRawReadbackOnce,
  readModelInputTraceParts, readAcceptedDmiCurrentAuditConfirmation, readPublishedModelInputParts }
  from './find-raw-rotation-artifact.mjs';
import { DMI_PRODUCER_JOB } from './lib/terminal-dmi-cache.mjs';
import { readRawCacheContentIdentity } from './lib/raw-cache-content-identity.mjs';
import { makeRawCacheSaveIntent } from './lib/raw-cache-save-intent.mjs';
import { createInterruptedRawSaveReader } from './recover-interrupted-dmi-raw-save.mjs';

const repository = 'jakobjorgensen82-commits/RavRadar';
const head = 'a'.repeat(40);
const digest = 'sha256:' + 'b'.repeat(64);
const time = seconds => `2026-11-19T08:00:${String(seconds).padStart(2, '0')}Z`;
const python = process.env.PYTHON || (process.platform === 'win32' ? 'python' : 'python3');

function receiptArchive(names, body = '{}') {
  const program = [
    'import io, sys, zipfile',
    'output = io.BytesIO()',
    'contents = sys.stdin.buffer.read()',
    'with zipfile.ZipFile(output, "w", compression=zipfile.ZIP_DEFLATED) as archive:',
    '    for name in sys.argv[1:]: archive.writestr(name, contents)',
    'sys.stdout.buffer.write(output.getvalue())',
  ].join('\n');
  return execFileSync(python, ['-I', '-c', program, ...names], { input: body, timeout: 3000, maxBuffer: 4096 });
}

function directReceipt(archive, { location = 'https://test.blob.core.windows.net/receipt?synthetic=1',
  expectedDigest = 'sha256:' + createHash('sha256').update(archive).digest('hex') } = {}) {
  let requests = 0;
  return {
    requests: () => requests,
    download: kind => downloadRawRotationReceipt({ kind, artifactId: 14, digest: expectedDigest,
      token: 'synthetic-token', python, fetchImpl: async (url, options) => {
        if (++requests === 1) {
          assert.equal(url, 'https://api.github.com/repos/' + repository + '/actions/artifacts/14/zip');
          assert.equal(options.redirect, 'manual');
          assert.equal(options.headers.Authorization, 'Bearer synthetic-token');
          return new Response(null, { status: 302, headers: { location } });
        }
        assert.equal(url, location);
        assert.equal(options.redirect, 'error');
        assert.equal(options.headers, undefined);
        return new Response(archive, { headers: { 'content-length': String(archive.length) } });
      } }),
  };
}

test('RAW receipts use their exact artifact endpoint and leave credentials at GitHub', async () => {
  for (const [kind, name] of [['proof', 'handoff.json'], ['result', 'decision.json'], ['saved-coverage', 'coverage.json'],
    ['save-intent', 'intent.json'], ['save-readback', 'readback.json']]) {
    const client = directReceipt(receiptArchive([name]));
    const downloaded = await client.download(kind);
    assert.deepEqual(downloaded, { name, bytes: Buffer.from('{}') });
    assert.equal(client.requests(), 2);
  }
});

test('RAW decision retries temporary API and storage visibility without relaxing identity', async () => {
  const archive = receiptArchive(['decision.json']);
  const expected = 'sha256:' + createHash('sha256').update(archive).digest('hex');
  const api = 'https://api.github.com/repos/' + repository + '/actions/artifacts/14/zip';
  const storage = 'https://test.blob.core.windows.net/receipt';
  for (const failingPhase of ['api', 'storage']) {
    let apiRequests = 0;
    let storageRequests = 0;
    const pauses = [];
    const downloaded = await downloadRawRotationReceipt({ kind: 'result', artifactId: 14, digest: expected,
      token: 'synthetic-token', python, pause: async ms => { pauses.push(ms); },
      fetchImpl: async (url, options) => {
        if (url === api) {
          assert.equal(options.headers.Authorization, 'Bearer synthetic-token');
          apiRequests++;
          if (failingPhase === 'api' && apiRequests === 1) return new Response(null, { status: 404 });
          return new Response(null, { status: 302, headers: { location: storage + '?ticket=' + apiRequests } });
        }
        assert.equal(options.headers, undefined);
        assert.equal(url, storage + '?ticket=' + apiRequests);
        storageRequests++;
        if (failingPhase === 'storage' && storageRequests === 1) return new Response(null, { status: 404 });
        return new Response(archive);
      } });
    assert.deepEqual(downloaded, { name: 'decision.json', bytes: Buffer.from('{}') });
    assert.equal(apiRequests, 2);
    assert.deepEqual(pauses, [3000]);
  }
  for (const [status, expectedReads] of [[404, 3], [403, 1]]) {
    let reads = 0;
    await assert.rejects(downloadRawRotationReceipt({ kind: 'result', artifactId: 14, digest: expected,
      token: 'synthetic-token', python, pause: async () => {},
      fetchImpl: async () => { reads++; return new Response(null, { status }); } }),
    { message: 'RAW_RECEIPT_API_HTTP_' + status });
    assert.equal(reads, expectedReads);
  }
});

test('RAW receipt refuses a wrong digest, extra member or untrusted redirect', async () => {
  const archive = receiptArchive(['handoff.json']);
  await assert.rejects(directReceipt(archive, { expectedDigest: digest }).download('proof'), /RAW_RECEIPT_DIGEST/);
  await assert.rejects(directReceipt(receiptArchive(['handoff.json', 'extra.json'])).download('proof'), /RAW_RECEIPT_ZIP/);
  await assert.rejects(directReceipt(receiptArchive(['readback.json'])).download('save-intent'), /RAW_RECEIPT_ZIP/);
  const invalid = directReceipt(archive, { location: 'https://invalid.example/receipt' });
  await assert.rejects(invalid.download('proof'), /RAW_RECEIPT_REDIRECT/);
  assert.equal(invalid.requests(), 1);
});

const successful = (name, number, start, end) => ({ name, number, status: 'completed',
  conclusion: 'success', started_at: time(start), completed_at: time(end) });

function fixture(kind = 'proof') {
  const context = { kind, head, repositoryId: 11, runId: 12, attempt: 1, now: () => Date.parse(time(20)) };
  const name = kind === 'model-input-trace' ? 'ravscore-current-input-stage-trace-12-1' : kind === 'saved-coverage'
    ? 'raw-saved-coverage-12-1'
    : `raw-rotation-${kind === 'result' ? 'result' : 'proof'}-12-1`;
  const route = `/repos/${repository}/actions/runs/12`;
  const run = { id: 12, run_attempt: 1, head_sha: head, head_branch: 'main', repository: { id: 11, full_name: repository },
    head_repository: { id: 11 }, path: '.github/workflows/run-current-weather-once.yml', event: 'workflow_dispatch',
    status: 'in_progress', conclusion: null, actor: { login: 'github-actions[bot]' },
    triggering_actor: { login: 'github-actions[bot]' } };
  const job = { id: 13, run_id: 12, run_attempt: 1, head_sha: head, head_branch: 'main',
    name: kind === 'result' ? 'Retire verified older DMI RAW archives' : DMI_PRODUCER_JOB,
    status: 'in_progress', conclusion: null, steps: kind === 'result'
      ? [successful('Publish the RAW rotation decision', 2, 6, 9)]
      : [successful('Observe exact restored RAW coverage for the locked successor before DMI', 2, 1, 4),
        successful('Publish the bounded RAW rotation handoff before DMI', 3, 6, 9),
        {name: 'Wait for the RAW rotation decision before DMI', number: 4, status: 'in_progress',
          conclusion: null, started_at: time(10)}] };
  const artifact = { id: 14, name, digest, size_in_bytes: 1024, expired: false,
    created_at: time(7), updated_at: time(7), expires_at: '2026-11-20T08:00:07Z',
    workflow_run: { id: 12, head_sha: head, head_branch: 'main', repository_id: 11, head_repository_id: 11 } };
  const listing = { total_count: 1, artifacts: [artifact] };
  const jobs = { total_count: 1, jobs: [job] };
  const calls = [];
  let onPause;
  let nextJobReadError;
  let nextListingReadError;
  const getJson = async path => {
    calls.push(path);
    if (path === `${route}/artifacts?name=${name}&per_page=2`) {
      if (nextListingReadError) {
        const error = nextListingReadError;
        nextListingReadError = undefined;
        throw error;
      }
      return listing;
    }
    if (path === `${route}/attempts/1`) return run;
    assert.equal(path, `${route}/attempts/1/jobs?per_page=100`);
    if (nextJobReadError) {
      const error = nextJobReadError;
      nextJobReadError = undefined;
      throw error;
    }
    return jobs;
  };
  const find = () => findRawRotationArtifact({...context, getJson, pause: async delay => onPause?.(delay)});
  const recheck = expected => readRawRotationArtifactOnce({...context, getJson, ...expected});
  const recheckTerminal = expected => readTerminalWeatherArtifactOnce({ ...context, getJson, ...expected });
  return { find, recheck, recheckTerminal, calls, run, job, jobs, artifact, listing, afterPause: callback => { onPause = callback; },
    failNextListingRead: error => { nextListingReadError = error; },
    failNextJobRead: (error = new Error('Synthetic job metadata timeout')) => { nextJobReadError = error; } };
}

test('same-run proof and result come only from their exact completed upload steps', async () => {
  for (const kind of ['proof', 'result']) {
    const { find, calls } = fixture(kind);
    assert.deepEqual(await find(), { status: 'FOUND', artifactId: 14, digest });
    assert.equal(calls.length, 3);
  }
});

test('execution waits for real proof success and for the upstream producer to be waiting', async () => {
  const delayed = fixture();
  delayed.job.steps.at(-1).status = 'queued';
  delayed.afterPause(() => { delayed.job.steps.at(-1).status = 'in_progress'; });
  assert.deepEqual(await delayed.find(), { status: 'FOUND', artifactId: 14, digest });

  const finished = fixture();
  finished.job.steps.at(-1).status = 'completed';
  assert.deepEqual(await finished.find(), { status: 'HOLD', reason: 'producer-not-waiting' });
  const observedOnly = fixture('observe-proof');
  observedOnly.job.steps.pop();
  assert.deepEqual(await observedOnly.find(), { status: 'FOUND', artifactId: 14, digest });

  const failed = fixture();
  failed.job.steps[0].conclusion = 'failure';
  assert.deepEqual(await failed.find(), { status: 'HOLD', reason: 'observation-not-successful' });
});

test('saved RAW proof also requires the same run to complete its public weather verification', async () => {
  const subject = fixture('saved-coverage');
  subject.job.steps = [
    successful('Prove that this run saved the required DMI originals', 2, 1, 4),
    successful('Publish same-run DMI RAW coverage receipt', 3, 6, 9),
  ];
  subject.job.status = 'completed';
  subject.job.conclusion = 'success';
  assert.deepEqual(await subject.find(), { status: 'HOLD', reason: 'terminal-coverage-owner-unproved' });
  const terminal = { ...subject.job, id: 15, name: 'Require a verified current-weather deployment',
    steps: [successful('Summarize and require the complete normal production path', 2, 12, 15)] };
  subject.jobs.jobs.push(terminal);
  subject.jobs.total_count++;
  assert.deepEqual(await subject.find(), { status: 'FOUND', artifactId: 14, digest });
  terminal.steps[0].conclusion = 'failure';
  assert.deepEqual(await subject.find(), { status: 'HOLD', reason: 'terminal-coverage-owner-unproved' });
});

function terminalSavedCoverageFixture() {
  const subject = fixture('saved-coverage');
  Object.assign(subject.run, { status: 'completed', conclusion: 'success' });
  Object.assign(subject.job, { status: 'completed', conclusion: 'success', steps: [
    successful('Prove that this run saved the required DMI originals', 2, 1, 4),
    successful('Publish same-run DMI RAW coverage receipt', 3, 6, 9),
  ] });
  subject.jobs.jobs.push({ ...subject.job, id: 15, name: 'Require a verified current-weather deployment',
    steps: [successful('Summarize and require the complete normal production path', 2, 12, 15)] });
  subject.jobs.total_count = 2;
  return subject;
}

test('terminal saved RAW audit binds the actual completed publication and stays separate from active rotation', async () => {
  const subject = terminalSavedCoverageFixture();
  assert.deepEqual(await subject.recheckTerminal({ expectedArtifactId: 14, expectedDigest: digest }),
    { status: 'FOUND', artifactId: 14, digest });
  assert.equal(subject.calls.length, 3);
  assert.deepEqual(await subject.recheck(), { status: 'HOLD', reason: 'run-not-current' });
});

test('terminal saved RAW audit refuses active, failed, foreign, ambiguous or out-of-order claims', async () => {
  for (const [mutate, reason] of [
    [f => Object.assign(f.run, { status: 'in_progress', conclusion: null }), 'terminal-run-unproved'],
    [f => { f.run.conclusion = 'failure'; }, 'terminal-run-unproved'],
    [f => { f.run.triggering_actor.login = 'manual'; }, 'terminal-run-unproved'],
    [f => { f.run.head_repository.id++; }, 'terminal-run-unproved'],
    [f => { f.listing.total_count++; }, 'artifact-not-unique'],
    [f => { f.artifact.workflow_run.head_sha = 'c'.repeat(40); }, 'artifact-identity-unproved'],
    [f => { f.artifact.expired = true; }, 'artifact-identity-unproved'],
    [f => { f.job.steps[0].completed_at = time(8); }, 'observation-not-successful'],
    [f => { f.jobs.jobs[1].steps[0].started_at = time(7); }, 'terminal-coverage-owner-unproved'],
    [f => { f.artifact.updated_at = time(13); }, 'artifact-outside-upload-step'],
  ]) {
    const subject = terminalSavedCoverageFixture();
    mutate(subject);
    assert.deepEqual(await subject.recheckTerminal(), { status: 'HOLD', reason });
  }
});

test('terminal saved RAW audit rechecks pinned artifact ID and digest before exposing it', async () => {
  const invalid = terminalSavedCoverageFixture();
  assert.deepEqual(await invalid.recheckTerminal({ attempt: 2 }), { status: 'HOLD', reason: 'invalid-context' });
  assert.deepEqual(invalid.calls, []);
  for (const expected of [{ expectedArtifactId: 15 }, { expectedDigest: 'sha256:' + 'f'.repeat(64) }]) {
    const subject = terminalSavedCoverageFixture();
    assert.deepEqual(await subject.recheckTerminal(expected), { status: 'HOLD', reason: 'artifact-identity-unproved' });
  }
});

function rawSaveFixture(kind) {
  const subject = fixture('proof');
  const { run, job, artifact, listing, jobs, calls } = subject;
  const isRetry = kind === 'retry-intent';
  const isIntent = kind === 'save-intent' || isRetry;
  const name = isIntent ? 'raw-save-intent-12-1' + (isRetry ? '-retry' : '') : 'raw-save-readback-16';
  const api = '/repos/' + repository + '/actions';
  const attemptPath = api + '/runs/12/attempts/1';
  const listingPath = (isIntent ? api + '/runs/12' : api) + '/artifacts?name=' + name + '&per_page=2';
  Object.assign(run, { run_started_at: time(0), updated_at: time(19) });
  Object.assign(job, { started_at: time(1), completed_at: null });
  Object.assign(artifact, { name, created_at: time(7), updated_at: time(8) });
  if (isIntent) {
    Object.assign(run, { status: 'completed', conclusion: 'cancelled' });
    Object.assign(job, { status: 'completed', conclusion: 'cancelled', completed_at: time(16), steps: [
      successful('Update DMI bulk model cache', 1, 1, 2),
      successful('Require physically stopped ordinary DMI before reading or saving its result', 2, 2, 3),
      successful('Measure room for the next DMI RAW cache', 3, 3, 4),
      successful('Measure the closed DMI RAW save input', 4, 4, 6),
      successful('Publish the DMI RAW save intent', 5, 6, 9),
      { ...successful('Save progressed DMI GRIB download cache', 6, 10, 15), conclusion: 'cancelled' },
      { ...successful('Remeasure RAW capacity after a proven local refusal', 7, 15, 15), conclusion: 'skipped' },
      { ...successful('Save the same DMI RAW cache once after capacity recovers', 8, 15, 15), conclusion: 'skipped' },
    ] });
    if (isRetry) {
      run.updated_at = time(29);
      job.completed_at = time(27);
      Object.assign(artifact, { created_at: time(18), updated_at: time(20) });
      job.steps.splice(5, 3,
        successful('Save progressed DMI GRIB download cache', 6, 10, 12),
        successful('Remeasure RAW capacity after a proven local refusal', 7, 12, 15),
        successful('Measure the closed DMI RAW retry input', 8, 15, 17),
        successful('Publish the DMI RAW retry intent', 9, 17, 20),
        { ...successful('Save the same DMI RAW cache once after capacity recovers', 10, 21, 26),
          conclusion: 'cancelled' });
    }
  } else {
    job.steps = [
      successful('Observe exact restored RAW coverage for the locked successor before DMI', 1, 1, 3),
      successful('Confirm the two existing RAW copies with read access', 2, 3, 6),
      successful('Publish the verified DMI RAW save readback', 3, 6, 9),
    ];
  }
  const getJson = async path => {
    calls.push(path);
    if (path === listingPath) return listing;
    if (path === attemptPath) return run;
    assert.equal(path, attemptPath + '/jobs?per_page=100');
    return jobs;
  };
  const context = { repositoryId: 11, runId: 12, attempt: 1, head, cacheId: 16, getJson,
    now: () => Date.parse(time(isRetry ? 30 : 20)) };
  const read = isIntent ? readInterruptedRawSaveIntentOnce : readRecoveredRawReadbackOnce;
  return { ...subject, read: options => read({ ...context, ...options }) };
}

test('interrupted RAW save exposes only the exact intent and the scope of its observed save', async () => {
  const subject = rawSaveFixture('save-intent');
  const found = { status: 'FOUND', artifactId: 14, digest, jobId: 13,
    runEndedAt: Date.parse(time(19)), saveStartedAt: Date.parse(time(10)), saveEndedAt: Date.parse(time(15)) };
  assert.deepEqual(await subject.read(), found);
  assert.equal(subject.calls.length, 3);

  // A terminated runner may leave the started step open in GitHub's metadata.
  const lostRunner = rawSaveFixture('save-intent');
  lostRunner.run.conclusion = 'timed_out';
  lostRunner.job.conclusion = 'timed_out';
  Object.assign(lostRunner.job.steps[5], { status: 'in_progress', conclusion: null, completed_at: null });
  lostRunner.job.steps.length = 6;
  assert.deepEqual(await lostRunner.read(), { ...found, saveEndedAt: Date.parse(time(16)) });
  assert.deepEqual(await lostRunner.read({ attempt: 2 }), { status: 'HOLD', reason: 'invalid-context' });
});

test('interrupted RAW save refuses foreign, unordered, successful or retried evidence', async () => {
  for (const [mutate, reason] of [
    [f => { f.run.conclusion = 'success'; }, 'interrupted-run-unproved'],
    [f => { f.run.conclusion = 'startup_failure'; }, 'interrupted-run-unproved'],
    [f => { f.run.triggering_actor.login = 'manual'; }, 'interrupted-run-unproved'],
    [f => { f.run.head_sha = 'c'.repeat(40); }, 'interrupted-run-unproved'],
    [f => { f.job.run_attempt = 2; }, 'interrupted-publisher-unproved'],
    [f => { f.jobs.total_count++; }, 'interrupted-publisher-unproved'],
    [f => { f.job.steps[0].conclusion = 'failure'; }, 'raw-save-intent-upload-unproved'],
    [f => { f.job.steps[1].conclusion = 'skipped'; }, 'raw-save-intent-upload-unproved'],
    [f => { f.job.steps[2].completed_at = time(5); }, 'raw-save-intent-upload-unproved'],
    [f => { f.job.steps[3].number = 5; }, 'raw-save-intent-upload-unproved'],
    [f => { f.job.steps[4].conclusion = 'failure'; }, 'raw-save-intent-upload-unproved'],
    [f => { f.job.steps[5].conclusion = 'success'; }, 'raw-save-retry-intent-upload-unproved'],
    [f => { f.job.steps[5].started_at = null; }, 'interrupted-save-step-unproved'],
    [f => { f.job.steps[5].completed_at = time(17); }, 'interrupted-save-step-unproved'],
    [f => { f.job.steps.push(f.job.steps[5]); }, 'interrupted-save-step-unproved'],
    [f => { f.job.steps[6].conclusion = 'failure'; }, 'save-retry-not-excluded'],
    [f => { f.job.steps[7].status = 'in_progress'; }, 'save-retry-not-excluded'],
    [f => { f.job.steps.push(successful('Publish the DMI RAW retry intent', 9, 15, 15)); }, 'save-retry-not-excluded'],
    [f => { f.artifact.updated_at = time(12); }, 'artifact-outside-upload-step'],
    [f => { f.artifact.workflow_run.repository_id = 17; }, 'artifact-identity-unproved'],
    [f => { f.listing.total_count++; }, 'artifact-not-unique'],
  ]) {
    const subject = rawSaveFixture('save-intent');
    mutate(subject);
    assert.deepEqual(await subject.read(), { status: 'HOLD', reason });
  }
});

test('interrupted RAW capacity retry binds only the retry upload and its own save window', async () => {
  const subject = rawSaveFixture('retry-intent');
  const found = { status: 'FOUND', artifactId: 14, digest, jobId: 13,
    runEndedAt: Date.parse(time(29)), saveStartedAt: Date.parse(time(21)), saveEndedAt: Date.parse(time(26)) };
  assert.deepEqual(await subject.read(), found);
  assert.deepEqual(subject.calls.filter(route => route.includes('/artifacts?name=')),
    ['/repos/' + repository + '/actions/runs/12/artifacts?name=raw-save-intent-12-1-retry&per_page=2']);

  const lostRunner = rawSaveFixture('retry-intent');
  Object.assign(lostRunner.job.steps.at(-1), { status: 'in_progress', conclusion: null, completed_at: null });
  assert.deepEqual(await lostRunner.read(), { ...found, saveEndedAt: Date.parse(time(27)) });
});

test('RAW capacity retry refuses an unproved local refusal, a competing save interval or the initial receipt', async () => {
  for (const [mutate, reason] of [
    [f => { f.job.steps[5].conclusion = 'failure'; }, 'save-retry-not-excluded'],
    [f => { f.job.steps[6].conclusion = 'skipped'; }, 'raw-save-retry-intent-upload-unproved'],
    [f => { f.job.steps[7].conclusion = 'failure'; }, 'raw-save-retry-intent-upload-unproved'],
    [f => { f.job.steps[8].number = 8; }, 'raw-save-retry-intent-upload-unproved'],
    [f => { f.job.steps[8].conclusion = 'skipped'; }, 'raw-save-retry-intent-upload-unproved'],
    [f => { f.job.steps[9].conclusion = 'success'; }, 'interrupted-save-step-unproved'],
    [f => { f.job.steps[9].started_at = time(15); }, 'interrupted-save-step-unproved'],
    [f => { f.job.steps.push(f.job.steps[9]); }, 'interrupted-save-step-unproved'],
    [f => {
      f.job.steps[5].completed_at = time(15);
      f.job.steps[6].started_at = time(15);
      f.job.steps[9].started_at = time(18);
      f.job.steps[8].completed_at = time(18);
    }, 'save-windows-overlap'],
    [f => { f.artifact.name = 'raw-save-intent-12-1'; }, 'artifact-identity-unproved'],
    [f => { f.artifact.created_at = time(7); }, 'artifact-outside-upload-step'],
    [f => { Object.assign(f.listing, { total_count: 0, artifacts: [] }); }, 'artifact-not-unique'],
  ]) {
    const subject = rawSaveFixture('retry-intent');
    mutate(subject);
    assert.deepEqual(await subject.read(), { status: 'HOLD', reason });
  }
});

test('RAW readback proves the adopter on a witnessed active or terminal upload', async () => {
  const found = { status: 'FOUND', artifactId: 14, digest, runId: 12, head, jobId: 13,
    runStartedAt: Date.parse(time(0)) };
  const subject = rawSaveFixture('save-readback');
  assert.deepEqual(await subject.read(), found);
  assert.equal(subject.calls.length, 3);
  Object.assign(subject.run, { status: 'completed', conclusion: 'cancelled' });
  Object.assign(subject.job, { status: 'completed', conclusion: 'cancelled', completed_at: time(16) });
  assert.deepEqual(await subject.read(), found);

  const absent = rawSaveFixture('save-readback');
  Object.assign(absent.listing, { total_count: 0, artifacts: [] });
  assert.deepEqual(await absent.read(), { status: 'ABSENT' });
  assert.equal(absent.calls.length, 1);
});

test('RAW readback keeps ambiguous, expired, failed, and unordered evidence on hold', async () => {
  for (const [mutate, reason] of [
    [f => { f.listing.total_count = 0; }, 'artifact-not-unique'],
    [f => { f.listing.total_count = 2; f.listing.artifacts.push(f.artifact); }, 'artifact-not-unique'],
    [f => { f.artifact.expired = true; }, 'artifact-identity-unproved'],
    [f => { f.artifact.workflow_run.id = 0; }, 'artifact-identity-unproved'],
    [f => { f.run.triggering_actor.login = 'manual'; }, 'readback-run-unproved'],
    [f => { f.run.run_attempt = 2; }, 'readback-run-unproved'],
    [f => { f.run.run_started_at = time(2); }, 'readback-publisher-unproved'],
    [f => { f.job.head_sha = 'c'.repeat(40); }, 'readback-publisher-unproved'],
    [f => { f.job.steps[0].completed_at = time(5); }, 'readback-upload-unproved'],
    [f => { f.job.steps[1].conclusion = 'skipped'; }, 'readback-upload-unproved'],
    [f => { f.job.steps[2].status = 'in_progress'; }, 'readback-upload-unproved'],
    [f => { f.artifact.created_at = time(3); }, 'artifact-outside-upload-step'],
  ]) {
    const subject = rawSaveFixture('save-readback');
    mutate(subject);
    assert.deepEqual(await subject.read(), { status: 'HOLD', reason });
  }
  const unavailable = rawSaveFixture('save-readback');
  assert.deepEqual(await unavailable.read({ getJson: async () => { throw new Error('unavailable'); } }),
    { status: 'HOLD', reason: 'metadata-unavailable' });
});

test('the ordinary RAW recovery reads actual restored bytes and reuses the authenticated readback', async () => {
  const scratch = await mkdtemp(path.join(await realpath(tmpdir()), 'rr-raw-recovery-'));
  try {
    const cachePath = path.join(scratch, 'raw');
    await mkdir(cachePath);
    await writeFile(path.join(cachePath, 'asset-manifest.json'), '{"fixture":true}');
    const member = path.join(cachePath, 'fixture.grib');
    await writeFile(member, Buffer.from('synthetic-original'));
    const identity = await readRawCacheContentIdentity(cachePath);
    const cache = {id: 16, key: 'dmi-grib-v4-Linux-2026-W47-12-1', ref: 'refs/heads/main',
      version: 'a'.repeat(64), size_in_bytes: 4096, created_at: time(12)};
    const intent = makeRawCacheSaveIntent({runId: 12, head, key: cache.key, budget: 6500, identity});
    const save = rawSaveFixture('save-intent');
    const adopter = rawSaveFixture('save-readback');
    Object.assign(adopter.run, {id: 22, run_started_at: time(20), updated_at: time(40)});
    Object.assign(adopter.job, {id: 23, run_id: 22, started_at: time(21)});
    for (const step of adopter.job.steps) {
      for (const field of ['started_at', 'completed_at']) {
        step[field] = new Date(Date.parse(step[field]) + 20_000).toISOString();
      }
    }
    Object.assign(adopter.artifact, {id: 24, created_at: time(27), updated_at: time(28)});
    adopter.artifact.workflow_run.id = 22;
    const heldArchives = new Map();
    const store = (artifact, name, contents) => {
      const archive = receiptArchive([name], contents);
      artifact.digest = 'sha256:' + createHash('sha256').update(archive).digest('hex');
      artifact.size_in_bytes = archive.length;
      heldArchives.set(String(artifact.id), archive);
    };
    store(save.artifact, 'intent.json', JSON.stringify(intent));
    const root = `/repos/${repository}/actions`;
    const getJson = async route => {
      if (route === root + '/runs/12/attempts/1') return save.run;
      if (route === root + '/runs/12/attempts/1/jobs?per_page=100') return save.jobs;
      if (route === root + '/runs/12/artifacts?name=raw-save-intent-12-1&per_page=2') return save.listing;
      if (route === root + '/runs/22/attempts/1') return adopter.run;
      if (route === root + '/runs/22/attempts/1/jobs?per_page=100') return adopter.jobs;
      assert.equal(route, root + '/artifacts?name=raw-save-readback-16&per_page=2');
      return heldArchives.has('24') ? adopter.listing : {total_count: 0, artifacts: []};
    };
    const fetchImpl = async (url, options) => {
      const parsed = new URL(url);
      if (parsed.hostname === 'api.github.com') {
        const id = parsed.pathname.split('/').at(-2);
        assert.ok(heldArchives.has(id));
        assert.equal(options.headers.Authorization, 'Bearer synthetic-token');
        return new Response(null, {status: 302, headers: {location: 'https://test.blob.core.windows.net/' + id}});
      }
      assert.equal(parsed.hostname, 'test.blob.core.windows.net');
      assert.equal(options.headers, undefined);
      return new Response(heldArchives.get(parsed.pathname.slice(1)));
    };
    const options = {repositoryId: 11, getJson, token: 'synthetic-token', fetchImpl, python,
      now: () => Date.parse(time(43))};
    const localCoverage = {privateProofSha256: 'b'.repeat(64)};
    const projected = {id: cache.id, key: cache.key, ref: cache.ref, version: cache.version};
    let recoveredId;
    const restore = createInterruptedRawSaveReader({...options, local: {
      temp: scratch, cachePath, matchedKey: cache.key, scope: {runId: '22', sourceHead: head},
      onNewReadback: id => { recoveredId = id; },
    }});
    await writeFile(member, Buffer.from('wrong-original'));
    assert.equal(await restore(cache, localCoverage), null);
    assert.equal(recoveredId, undefined);
    await writeFile(member, Buffer.from('synthetic-original'));
    assert.deepEqual(await restore(cache, localCoverage), projected);
    assert.equal(recoveredId, cache.id);
    const receipt = await readFile(path.join(scratch, 'ravradar-dmi-raw-save-readback', 'readback.json'), 'utf8');
    store(adopter.artifact, 'readback.json', receipt);

    // A subsequent worker need not materialize the now-older keeper again.
    const readKeeper = createInterruptedRawSaveReader(options);
    assert.deepEqual(await readKeeper(cache, null), projected);
    Object.assign(adopter.run, {status: 'completed', conclusion: 'timed_out'});
    Object.assign(adopter.job, {status: 'completed', conclusion: 'timed_out', completed_at: time(35)});
    Object.assign(adopter.job.steps[2], {status: 'in_progress', conclusion: null, completed_at: null});
    assert.deepEqual(await readKeeper(cache, null), projected);
    const completeZip = heldArchives.get('24');
    heldArchives.set('24', completeZip.subarray(0, completeZip.length - 1));
    await assert.rejects(() => readKeeper(cache, null), /RAW_RECEIPT_DIGEST/);
    heldArchives.set('24', completeZip);
    adopter.job.steps[1].conclusion = 'failure';
    assert.equal(await readKeeper(cache, null), null);
    adopter.job.steps[1].conclusion = 'success';
    assert.equal(await readKeeper({...cache, version: 'e'.repeat(64)}, null), null);
    adopter.run.run_started_at = time(18);
    assert.equal(await readKeeper(cache, null), null);
  } finally {
    await rm(scratch, {recursive: true, force: true});
  }
});

test('foreign or ambiguous metadata cannot expose a download ID', async () => {
  for (const change of [
    ({artifact}) => { artifact.workflow_run.head_repository_id = 17; },
    ({artifact}) => { artifact.workflow_run.head_sha = 'c'.repeat(40); },
    ({artifact}) => { artifact.expired = true; },
    ({artifact}) => { artifact.digest = 'b'.repeat(64); },
    ({artifact}) => { artifact.size_in_bytes = 16385; },
    ({artifact}) => { artifact.created_at = time(1); },
    ({listing, artifact}) => { listing.total_count = 2; listing.artifacts.push({...artifact, id: 91}); },
    ({jobs}) => { jobs.total_count++; },
    ({run}) => { run.status = 'completed'; },
  ]) {
    const subject = fixture();
    change(subject);
    const found = await subject.find();
    assert.equal(found.status, 'HOLD');
    assert.equal(Object.hasOwn(found, 'artifactId'), false);
  }
});

test('the result waits for a same-run artifact publication to become consistently visible', async () => {
  for (const lag of ['step', 'timestamp', 'job-inventory', 'artifact-inventory']) {
    const subject = fixture('result');
    const [upload] = subject.job.steps;
    subject.job.status = 'completed';
    subject.job.conclusion = 'success';
    if (lag === 'step') subject.job.steps = [{ ...upload, status: 'in_progress', conclusion: null }];
    if (lag === 'timestamp') subject.job.steps = [{ ...upload, completed_at: null }];
    if (lag === 'job-inventory') subject.jobs.total_count++;
    if (lag === 'artifact-inventory') {
      subject.listing.total_count = 1;
      subject.listing.artifacts = [];
    }
    subject.afterPause(() => {
      subject.job.steps = [upload];
      subject.jobs.total_count = 1;
      subject.listing.artifacts = [subject.artifact];
    });
    assert.deepEqual(await subject.find(), { status: 'FOUND', artifactId: 14, digest });
  }
});

test('result retries temporary metadata requests and refuses permission or contradictory publication evidence', async () => {
  for (const error of [Object.assign(new Error('Temporary'), { statusCode: 503 }),
    Object.assign(new Error('Timeout'), { name: 'TimeoutError' })]) {
    const subject = fixture('result');
    subject.failNextJobRead(error);
    assert.deepEqual(await subject.find(), { status: 'FOUND', artifactId: 14, digest });
    assert.equal(subject.calls.length, 6);
  }
  const forbidden = fixture('result');
  forbidden.failNextJobRead(Object.assign(new Error('Forbidden'), { statusCode: 403 }));
  assert.deepEqual(await forbidden.find(), { status: 'HOLD', reason: 'metadata-unavailable',
    metadataEndpoint: 'jobs', metadataCode: 'http-403', retryDelayMs: 0 });
  assert.equal(forbidden.calls.length, 3);

  for (const [change, reason] of [
    [subject => { subject.job.steps[0].conclusion = 'skipped'; }, 'upload-not-successful'],
    [subject => { subject.job.conclusion = 'failure'; subject.job.status = 'completed'; }, 'publisher-not-successful'],
    [subject => { subject.artifact.workflow_run.head_sha = 'c'.repeat(40); }, 'artifact-identity-unproved'],
    [subject => { subject.artifact.created_at = time(1); }, 'artifact-outside-upload-step'],
    [subject => { subject.listing.artifacts.push({ ...subject.artifact, id: 91 }); }, 'artifact-not-unique'],
  ]) {
    const subject = fixture('result');
    change(subject);
    subject.afterPause(() => { throw new Error('Contradictory result should not be retried'); });
    assert.deepEqual(await subject.find(), { status: 'HOLD', reason });
  }
});

test('the initial RAW handoff recovers a transient listing read before the builder publishes', async () => {
  const subject = fixture();
  subject.listing.total_count = 0;
  subject.listing.artifacts = [];
  subject.failNextListingRead(Object.assign(new Error('Briefly unavailable'), { name: 'TimeoutError' }));
  let polls = 0;
  subject.afterPause(() => {
    if (++polls !== 2) return;
    subject.listing.total_count = 1;
    subject.listing.artifacts = [subject.artifact];
  });
  assert.deepEqual(await subject.find(), { status: 'FOUND', artifactId: 14, digest });
  assert.equal(polls, 2);
});

test('initial proof discovery waits for a consistent single-artifact inventory', async () => {
  for (const totalCount of [0, 1]) {
    const subject = fixture();
    subject.listing.total_count = totalCount;
    subject.listing.artifacts = totalCount === 1 ? [] : [subject.artifact];
    subject.afterPause(() => {
      subject.listing.total_count = 1;
      subject.listing.artifacts = [subject.artifact];
    });
    assert.deepEqual(await subject.find(), { status: 'FOUND', artifactId: 14, digest });
    assert.equal(subject.calls.length, 4);
  }

  const knownProof = fixture();
  knownProof.listing.artifacts = [];
  assert.deepEqual(await knownProof.recheck({ expectedArtifactId: 14, expectedDigest: digest }), {
    status: 'HOLD', reason: 'artifact-not-unique',
  });
  assert.equal(knownProof.calls.length, 1);

  for (const totalCount of [2, '1', undefined]) {
    const subject = fixture();
    subject.listing.total_count = totalCount;
    subject.listing.artifacts = [];
    assert.deepEqual(await subject.find(), { status: 'HOLD', reason: 'artifact-not-unique' });
    assert.equal(subject.calls.length, 1);
  }
});

test('the initial handoff honours read backoff and checks the exact waiting producer again', async () => {
  const subject = fixture();
  const limited = Object.assign(new Error('Limited'), { statusCode: 403, rateLimited: true, retryDelayMs: 60_000 });
  subject.failNextJobRead(limited);
  subject.afterPause(delay => {
    assert.equal(delay, 60_000);
    subject.job.status = 'completed';
    subject.job.conclusion = 'failure';
  });
  assert.deepEqual(await subject.find(), { status: 'HOLD', reason: 'publisher-not-successful' });

  const forbidden = fixture();
  forbidden.failNextListingRead(Object.assign(new Error('Access denied'), { statusCode: 403 }));
  assert.deepEqual(await forbidden.find(), { status: 'HOLD', reason: 'metadata-unavailable',
    metadataEndpoint: 'artifact-list', metadataCode: 'http-403', retryDelayMs: 0 });
  assert.equal(forbidden.calls.length, 1);
});

test('a transient low-level proof read does not authorize retirement or poll on its own', async () => {
  const subject = fixture();
  subject.failNextListingRead(Object.assign(new Error('Temporary'), { statusCode: 503 }));
  assert.deepEqual(await subject.recheck({ expectedArtifactId: 14, expectedDigest: digest }), {
    status: 'HOLD', reason: 'metadata-temporarily-unavailable', metadataEndpoint: 'artifact-list',
    metadataCode: 'http-503', retryDelayMs: 0,
  });
  assert.equal(subject.calls.length, 1);
});

test('a delayed result after the former deadline can still be verified', async () => {
  const subject = fixture('result');
  subject.listing.total_count = 0;
  subject.listing.artifacts.length = 0;
  let waited = 0;
  const delays = [];
  subject.afterPause(delay => {
    delays.push(delay);
    waited += delay;
    if (waited >= 210_000 && subject.listing.total_count === 0) {
      subject.listing.total_count = 1;
      subject.listing.artifacts.push(subject.artifact);
    }
  });
  assert.deepEqual(await subject.find(), { status: 'FOUND', artifactId: 14, digest });
  assert.equal(waited, 217_000);
  assert.deepEqual([...new Set(delays)], [3000, 10_000]);
});

test('a result still awaiting successful publication is held at the bounded deadline', async () => {
  const subject = fixture('result');
  subject.job.status = 'completed';
  subject.job.conclusion = 'success';
  subject.job.steps = [{ ...subject.job.steps[0], completed_at: null }];
  assert.deepEqual(await subject.find(), { status: 'HOLD', reason: 'result-publication-incomplete' });
  assert.equal(subject.calls.length, 270);
});

test('empty artifact listing polls to its fixed bound and reports a hold', async () => {
  const absent = fixture('result');
  absent.listing.total_count = 0;
  absent.listing.artifacts.length = 0;
  assert.deepEqual(await absent.find(), { status: 'HOLD', reason: 'artifact-not-ready' });
  assert.equal(absent.calls.length, 90);
});

test('initial rotation stops when the exact builder has failed without uploading proof', async () => {
  const subject = fixture();
  subject.listing.total_count = 0;
  subject.listing.artifacts.length = 0;
  subject.afterPause(() => {
    subject.job.status = 'completed';
    subject.job.conclusion = 'failure';
  });
  assert.deepEqual(await subject.find(), { status: 'HOLD', reason: 'producer-finished-without-proof' });
  assert.equal(subject.calls.length, 13);
});

test('the cache writer stops looking when the live builder skipped proof publication', async () => {
  const subject=fixture();
  subject.listing.total_count=0;
  subject.listing.artifacts.length=0;
  const upload=subject.job.steps.find(step=>step.name==='Publish the bounded RAW rotation handoff before DMI');
  upload.conclusion='skipped';
  assert.deepEqual(await subject.find(),{status:'HOLD',reason:'producer-skipped-proof-upload'});
  assert.equal(subject.calls.length,2);
});

test('RAW proof gets more time only for the exact active builder and keeps its hard deadline', async () => {
  const stillPlanning = () => {
    const subject = fixture();
    subject.listing.total_count = 0;
    subject.listing.artifacts.length = 0;
    const publication = subject.job.steps;
    subject.job.steps = [{
      name: 'Plan bounded current history from the actual selected continuation', number: 1,
      status: 'in_progress', conclusion: null, started_at: time(1),
    }];
    return {subject, publication};
  };

  const {subject, publication} = stillPlanning();
  let pauses = 0;
  subject.afterPause(() => {
    if (++pauses !== 360) return; // 18 minutes after the receiver began.
    subject.job.steps = publication;
    subject.listing.total_count = 1;
    subject.listing.artifacts.push(subject.artifact);
  });
  assert.deepEqual(await subject.find(), {status: 'FOUND', artifactId: 14, digest});
  assert.equal(pauses, 360);

  const wrongRun = stillPlanning().subject;
  wrongRun.run.head_sha = 'b'.repeat(40);
  const unrelatedStep = stillPlanning().subject;
  unrelatedStep.job.steps[0].name = 'Update DMI bulk model cache';
  const deadline = stillPlanning().subject;
  for (const [source, expectedPauses] of [[wrongRun, 300], [unrelatedStep, 300], [deadline, 499]]) {
    let waited = 0;
    source.afterPause(() => { waited++; });
    assert.deepEqual(await source.find(), {status: 'HOLD', reason: 'artifact-not-ready'});
    assert.equal(waited, expectedPauses);
  }

  const stopped = stillPlanning().subject;
  let waited = 0;
  stopped.afterPause(() => {
    if (++waited !== 305) return;
    stopped.job.status = 'completed';
    stopped.job.conclusion = 'failure';
  });
  assert.deepEqual(await stopped.find(), {status: 'HOLD', reason: 'producer-finished-without-proof'});
  assert.equal(waited, 310);
});

test('an unavailable optional builder status does not stop an arriving proof', async () => {
  const subject = fixture();
  subject.listing.total_count = 0;
  subject.listing.artifacts.length = 0;
  subject.failNextJobRead();
  subject.afterPause(() => {
    subject.listing.total_count = 1;
    subject.listing.artifacts.push(subject.artifact);
  });
  assert.deepEqual(await subject.find(), { status: 'FOUND', artifactId: 14, digest });
  assert.equal(subject.calls.length, 5);
});

test('an exact pre-write recheck never substitutes another artifact or waits for the producer', async () => {
  const subject = fixture();
  const expected = {expectedArtifactId: 14, expectedDigest: digest};
  assert.deepEqual(await subject.recheck(expected), { status: 'FOUND', artifactId: 14, digest });
  subject.job.steps.at(-1).status = 'queued';
  assert.deepEqual(await subject.recheck(expected), { status: 'PENDING' });
  subject.artifact.id++;
  assert.deepEqual(await subject.recheck(expected), { status: 'HOLD', reason: 'artifact-identity-unproved' });
  assert.equal(subject.calls.length, 7);
});

test('model input trace requires its successful same-run publish before the RAW receipt', async t => {
  const subject = fixture('model-input-trace');
  Object.assign(subject.run, { status: 'completed', conclusion: 'success' });
  Object.assign(subject.job, { status: 'completed', conclusion: 'success', steps: [
    successful('Update central weather cache', 2, 1, 4),
    successful('Upload the payload-free current input-stage trace for every weather build', 3, 6, 9),
    successful('Publish same-run DMI RAW coverage receipt', 5, 10, 11),
  ] });
  subject.jobs.jobs.push({ ...subject.job, id: 15, name: 'Require a verified current-weather deployment',
    steps: [successful('Summarize and require the complete normal production path', 2, 12, 15)] });
  subject.jobs.total_count = 2;
  assert.deepEqual(await subject.recheckTerminal(), { status: 'FOUND', artifactId: 14, digest });

  const member = 'ravscore-current-input-stage-trace.json';
  const productionReferenceAt = '2026-11-19T08:00:00.000Z';
  const partId = 'target-part.01';
  const archive = receiptArchive([member], JSON.stringify({ kind: 'RAVSCORE_CURRENT_INPUT_STAGE_TRACE',
    schemaVersion: 1, productionReferenceAt, rawVectorsIncluded: false, coordinatesIncluded: false,
    requestedPartCount: 1, tracedPartCount: 1, rows: [{ partId, archiveModelInputMatch: true,
      model: { currentVerified: true, currentTransition: 'VERIFIED_REPLAY' }, sanitized: { stateOnlyHoldPresent: false } }] }));
  const originalArtifact = { ...subject.artifact };
  Object.assign(subject.artifact, { digest: 'sha256:' + createHash('sha256').update(archive).digest('hex'),
    size_in_bytes: archive.length, expires_at: new Date(Date.now() + 60_000).toISOString() });
  const directory = await mkdtemp(path.join(tmpdir(), 'rr-official-model-trace-'));
  t.after(() => rm(directory, { recursive: true, force: true }));
  const event = path.join(directory, 'event.json');
  const env = { GH_TOKEN: 'synthetic-token', GITHUB_EVENT_PATH: event, GITHUB_SHA: head,
    GITHUB_REPOSITORY: repository, GITHUB_REPOSITORY_ID: '11', GITHUB_REF: 'refs/heads/main',
    GITHUB_EVENT_NAME: 'workflow_dispatch', GITHUB_RUN_ATTEMPT: '1', GITHUB_ACTIONS: 'true',
    RUNNER_ENVIRONMENT: 'github-hosted',
    GITHUB_WORKFLOW_REF: repository + '/.github/workflows/audit-saved-weather-inputs.yml@refs/heads/main' };
  const publishInputs = confirmation => writeFile(event, JSON.stringify({ inputs: { confirmation,
    expected_main_head: head, progress_source_run_id: '12', progress_source_attempt: '1',
    component_summary_reference_at: productionReferenceAt } }));
  const runUrl = 'https://api.github.com/repos/' + repository + '/actions/runs/12';
  const archiveUrl = 'https://test.blob.core.windows.net/receipt?synthetic=1';
  const fetch = t.mock.method(globalThis, 'fetch', async url => {
    if (url === runUrl + '/attempts/1') return Response.json(subject.run);
    if (url === runUrl + '/attempts/1/jobs?per_page=100') return Response.json(subject.jobs);
    if (url === runUrl + '/artifacts?name=' + subject.artifact.name + '&per_page=2') return Response.json(subject.listing);
    if (url === 'https://api.github.com/repos/' + repository + '/actions/artifacts/14/zip') {
      return new Response(null, { status: 302, headers: { location: archiveUrl } });
    }
    assert.equal(url, archiveUrl);
    return new Response(archive, { headers: { 'content-length': String(archive.length) } });
  });
  const base = 'AUDIT-ACCEPTED-DMI-CURRENT-ORIGINAL';
  const query = { runId: 12, head, productionReferenceAt, expectedPartId: partId, officialOriginal: true };
  await publishInputs(base + ':' + partId + ':OFFICIAL-ORIGINAL');
  assert.deepEqual(await readPublishedModelInputParts(query, env), [partId]);
  const validRequests = fetch.mock.callCount();
  for (const invalid of [base + ':OFFICIAL-ORIGINAL', base + ':' + partId, base + ':' + partId + ':OFFICIAL-ORIGINAL:extra']) {
    await publishInputs(invalid);
    assert.deepEqual(await readPublishedModelInputParts(query, env), []);
  }
  assert.equal(fetch.mock.callCount(), validRequests);
  fetch.mock.restore();
  Object.assign(subject.artifact, originalArtifact);

  subject.artifact.updated_at = time(10);
  assert.deepEqual(await subject.recheckTerminal(), { status: 'FOUND', artifactId: 14, digest }); // bounded upload clock skew
  subject.artifact.updated_at = time(12);
  assert.deepEqual(await subject.recheckTerminal(), { status: 'HOLD', reason: 'artifact-outside-upload-step' });
  subject.artifact.updated_at = time(7);
  subject.job.steps.pop();
  assert.deepEqual(await subject.recheckTerminal(), { status: 'HOLD', reason: 'trace-before-raw-unproved' });
  const downloaded = await directReceipt(receiptArchive([member])).download('model-input-trace');
  assert.equal(downloaded.name, member);
});

test('model input trace projects only coherent part matches from the exact saved hour', () => {
  const reference = '2026-11-19T08:00:00.000Z';
  const matched = { partId: 'actual-part', archiveModelInputMatch: true,
    model: { currentVerified: true, currentTransition: 'DIRECT' }, sanitized: { stateOnlyHoldPresent: false } };
  const value = { kind: 'RAVSCORE_CURRENT_INPUT_STAGE_TRACE', schemaVersion: 1, productionReferenceAt: reference,
    rawVectorsIncluded: false, coordinatesIncluded: false, requestedPartCount: 1, tracedPartCount: 1, rows: [matched] };
  const read = (input, hour = reference, partId = null) => readModelInputTraceParts(Buffer.from(JSON.stringify(input)), hour, partId);
  assert.deepEqual(read(value), ['actual-part']);
  const different = { ...matched, partId: 'target-part' };
  const both = { ...value, requestedPartCount: 2, tracedPartCount: 2, rows: [matched, different] };
  assert.deepEqual(read(both, reference, 'target-part'), ['target-part']);
  assert.deepEqual(read(both, reference, 'absent-part'), []);
  assert.deepEqual(read({ ...both, rows: [{ ...matched, model: { currentVerified: false } }, different] },
    reference, 'target-part'), []);
  assert.deepEqual(read(value, '2026-11-19T09:00:00.000Z'), []);
  assert.deepEqual(read({ ...value, rows: [{ ...matched, archiveModelInputMatch: undefined }] }), []);
  assert.deepEqual(read({ ...value, rows: [{ ...matched, model: { currentVerified: false } }] }), []);
  assert.deepEqual(read({ ...value, rows: [{ ...matched, sanitized: { stateOnlyHoldPresent: true } }] }), []);
  assert.deepEqual(read({ ...value, requestedPartCount: 2, tracedPartCount: 2, rows: [matched, matched] }), []);
});

test('current audit confirmation accepts the exact old mode or one scoped part without shell syntax', () => {
  const base = 'AUDIT-ACCEPTED-DMI-CURRENT-ORIGINAL';
  assert.deepEqual(readAcceptedDmiCurrentAuditConfirmation(base), { partId: null });
  assert.deepEqual(readAcceptedDmiCurrentAuditConfirmation(base + ':target-part.01'), { partId: 'target-part.01' });
  assert.deepEqual(readAcceptedDmiCurrentAuditConfirmation(base + ':target-part.01:OFFICIAL-ORIGINAL'),
    { partId: 'target-part.01', officialOriginal: true });
  for (const suffix of [':', ':part' + String.fromCharCode(10), ':part:second', ':part with space', ':$(id)',
    ':../escape', ':' + 'p'.repeat(129), ':OFFICIAL-ORIGINAL', '::OFFICIAL-ORIGINAL', ':part:OFFICIAL-ORIGINAL:other']) {
    assert.equal(readAcceptedDmiCurrentAuditConfirmation(base + suffix), null);
  }
  assert.equal(readAcceptedDmiCurrentAuditConfirmation(base.toLowerCase()), null);
});
