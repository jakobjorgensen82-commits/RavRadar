import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { downloadRawRotationReceipt, findRawRotationArtifact, readRawRotationArtifactOnce,
  readTerminalWeatherArtifactOnce, readModelInputTraceParts, readAcceptedDmiCurrentAuditConfirmation,
  readPublishedModelInputParts } from './find-raw-rotation-artifact.mjs';
import { DMI_PRODUCER_JOB } from './lib/terminal-dmi-cache.mjs';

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
  for (const [kind, name] of [['proof', 'handoff.json'], ['result', 'decision.json'], ['saved-coverage', 'coverage.json']]) {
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
