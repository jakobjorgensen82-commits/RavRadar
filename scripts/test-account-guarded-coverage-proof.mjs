import assert from 'node:assert/strict';
import test from 'node:test';
import { readVerifiedGuardedCoverageProof, readVerifiedIsolatedErasureRestoreProof, readVerifiedInactivityTestDelivery } from './lib/account-guarded-coverage-proof.mjs';

const REPOSITORY = { id: 1306858343, full_name: 'jakobjorgensen82-commits/RavRadar' };
const RUN = 43123456789;
const JOB_ID = 85123456789;
const JOB = 'Configure only the fixed account activity token hook';
const FINAL = 'Owner login window is open with the session guard on';
const SAVE = 'Save the guarded account coverage proof';
const KIND = 'RAVRADAR_GUARDED_COVERAGE_PROOF';
const PROOF = {
  kind: KIND, runId: RUN, attempt: 1, sourceHead: 'a'.repeat(40),
  coverageStartedAt: '2026-12-01T10:43:10.123457Z', epochSha256: 'b'.repeat(64),
  armEpochSha256: 'c'.repeat(64), nativeCapturedAt: '2026-12-01T10:43:10.123456Z',
};
const TOKEN = 'synthetic-only';
const LINE = (step, text) => [JOB, step, '2026-12-01T10:43:10.1234567Z ' + text].join('\t');
const MARKER = (proof = PROOF, step = SAVE) => LINE(step, KIND + ' ' + JSON.stringify(proof));

function fixture({ alterRun, alterJobs, log = MARKER(), runId = RUN } = {}) {
  const reads = [];
  const run = {
    id: RUN, run_attempt: 1, event: 'workflow_dispatch', path: '.github/workflows/deploy-trip-storage.yml',
    head_branch: 'main', repository: REPOSITORY, head_repository: REPOSITORY, head_sha: PROOF.sourceHead,
    status: 'completed', conclusion: 'failure',
  };
  const jobs = [{
    id: JOB_ID, name: JOB, run_id: RUN, run_attempt: 1, head_sha: run.head_sha,
    status: 'completed', conclusion: 'failure',
    steps: [
      { name: 'Owner login window is open with the session guard off', number: 7, status: 'completed', conclusion: 'skipped' },
      { name: FINAL, number: 8, status: 'completed', conclusion: 'success' },
      { name: SAVE, number: 9, status: 'completed', conclusion: 'success' },
      { name: 'Enable notices', number: 10, status: 'completed', conclusion: 'failure' },
    ],
  }];
  alterRun?.(run);
  alterJobs?.(jobs);
  return {
    reads,
    read: () => readVerifiedGuardedCoverageProof({
      runId, githubToken: TOKEN,
      fetchImpl: async (url, options) => {
        const prefix = 'https://api.github.com/repos/' + REPOSITORY.full_name + '/actions/';
        assert.ok(url.startsWith(prefix));
        assert.equal(options.method, 'GET');
        assert.equal(options.redirect, 'error');
        assert.equal(options.headers.authorization, 'Bearer ' + TOKEN);
        const route = url.slice(prefix.length);
        reads.push(route);
        if (route === 'runs/' + RUN) return Response.json(run);
        assert.equal(route, 'runs/' + RUN + '/attempts/1/jobs?per_page=100');
        return Response.json({ jobs, total_count: jobs.length });
      },
      readJobLog: async selection => {
        assert.deepEqual(selection, { runId: String(RUN), jobId: String(JOB_ID), githubToken: TOKEN });
        reads.push('log');
        if (log instanceof Error) throw log;
        return log;
      },
    }),
  };
}

test('accepts the exact final and persisted proof even if the later notices step failed', async () => {
  const source = fixture({
    runId: String(RUN),
    log: [LINE(SAVE, '##[group]Run the proof save step'), MARKER(), LINE('Enable notices', 'Activation failed')].join('\r\n'),
  });
  const proof = await source.read();
  assert.deepEqual(proof, PROOF);
  assert.ok(Object.isFrozen(proof));
  assert.equal(source.reads.at(-1), 'log');
});

test('rejects a foreign run or an unverified final step before reading logs', async () => {
  for (const [options, code] of [
    [{ runId: '../../accounts' }, 'SELECTOR'],
    [{ alterRun: run => { run.path = '.github/workflows/other.yml'; } }, 'RUN'],
    [{ alterRun: run => { run.head_branch = 'other'; } }, 'RUN'],
    [{ alterRun: run => { run.run_attempt = 2; } }, 'RUN'],
    [{ alterRun: run => { run.head_repository = { ...REPOSITORY, id: 23 }; } }, 'RUN'],
    [{ alterJobs: jobs => { jobs[0].head_sha = 'f'.repeat(40); } }, 'JOB'],
    [{ alterJobs: jobs => { jobs[0].steps[1].conclusion = 'skipped'; } }, 'STEP'],
    [{ alterJobs: jobs => { jobs[0].steps[2].number = 6; } }, 'STEP'],
    [{ alterJobs: jobs => { jobs[0].steps.push(jobs[0].steps[2]); } }, 'STEP'],
  ]) {
    const source = fixture(options);
    await assert.rejects(source.read, { message: 'ACCOUNT_GUARDED_PROOF_' + code });
    assert.ok(!source.reads.includes('log'));
  }
});

test('rejects unrelated, duplicate or unbound proof rows without relaying the log', async () => {
  for (const log of [
    MARKER(PROOF, 'Owner login window is open with the session guard off'),
    MARKER(PROOF, 'UNKNOWN STEP'),
    MARKER() + '\n' + MARKER(),
    MARKER({ ...PROOF, runId: RUN + 1 }),
    MARKER({ ...PROOF, attempt: 2 }),
    MARKER({ ...PROOF, sourceHead: 'f'.repeat(40) }),
    MARKER({ ...PROOF, coverageStartedAt: '2026-02-31T10:43:10.123457Z' }),
    MARKER({ ...PROOF, nativeCapturedAt: PROOF.coverageStartedAt }),
    MARKER({ ...PROOF, epochSha256: 'E'.repeat(64) }),
    MARKER({ ...PROOF, contents: 'untrusted' }),
    MARKER().replace('"attempt":1', '"attempt":2,"attempt":1'),
  ]) {
    await assert.rejects(fixture({ log }).read, { message: 'ACCOUNT_GUARDED_PROOF_MARKER' });
  }
  await assert.rejects(fixture({ log: new Error('synthetic secret') }).read, { message: 'ACCOUNT_GUARDED_PROOF_LOG' });
  await assert.rejects(fixture({ log: MARKER() + 'X'.repeat(1024 * 1024) }).read, { message: 'ACCOUNT_GUARDED_PROOF_LOG' });
});

test('accepts only the reviewed hosted isolated two-dump replay run', async () => {
  const identity = {
    kind: 'RAVRADAR_ISOLATED_ERASURE_RESTORE_PROOF',
    runId: 47733908398, jobId: 146349370183, sourceHead: '6538d933f2de66f3fe20244883cc341d57068f89',
  };
  const path = 'https://api.github.com/repos/' + REPOSITORY.full_name + '/actions/runs/' + identity.runId;
  const run = {
    id: identity.runId, run_attempt: 1, event: 'workflow_dispatch', workflow_id: 407263891,
    path: '.github/workflows/verify-supabase-cli-local-restore.yml',
    head_branch: 'codex/account-erasure-two-dump-proof-20261207',
    repository: REPOSITORY, head_repository: REPOSITORY, head_sha: identity.sourceHead,
    status: 'completed', conclusion: 'success',
  };
  const job = {
    id: identity.jobId, name: 'standard-local-restore', run_id: identity.runId, run_attempt: 1,
    head_sha: identity.sourceHead, status: 'completed', conclusion: 'success',
    steps: [
      { name: 'Require the exact reviewed manual source', number: 2, status: 'completed', conclusion: 'success' },
      { name: 'Require actual checkout identity', number: 4, status: 'completed', conclusion: 'success' },
      { name: 'Run only the standard synthetic local restore', number: 11, status: 'completed', conclusion: 'success' },
    ],
  };
  const read = (runResponse, jobsResponse) => readVerifiedIsolatedErasureRestoreProof({
    githubToken: TOKEN,
    async fetchImpl(url, options) {
      assert.equal(options.method, 'GET');
      assert.equal(options.redirect, 'error');
      assert.equal(options.headers.authorization, 'Bearer ' + TOKEN);
      if (url === path) return Response.json(runResponse);
      assert.equal(url, path + '/attempts/1/jobs?per_page=100');
      return Response.json({ jobs: jobsResponse, total_count: jobsResponse.length });
    },
  });
  const result = await read(run, [job]);
  assert.deepEqual(result, identity);
  assert.ok(Object.isFrozen(result));
  for (const change of [{ run_attempt: 2 }, { head_sha: 'f'.repeat(40) }, { conclusion: 'failure' },
    { workflow_id: 1 }, { head_repository: { ...REPOSITORY, id: 1 } }]) {
    await assert.rejects(read({ ...run, ...change }, [job]), { message: 'ACCOUNT_ERASURE_RESTORE_PROOF_RUN' });
  }
  await assert.rejects(read(run, [job, job]), { message: 'ACCOUNT_ERASURE_RESTORE_PROOF_JOB' });
  await assert.rejects(read(run, [{ ...job, steps: job.steps.slice(0, 2) }]), { message: 'ACCOUNT_GUARDED_PROOF_STEP' });
  await assert.rejects(read(run, [{ ...job, steps: [
    ...job.steps.slice(0, 2), { ...job.steps[2], number: 3 },
  ] }]), { message: 'ACCOUNT_ERASURE_RESTORE_PROOF_STEP' });
});

test('binds one accepted real test template to the signed callback from the same owner probe', async () => {
  const identity = { kind: 'RAVRADAR_INACTIVITY_TEST_DELIVERY_PROOF', runId: RUN, sourceHead: PROOF.sourceHead };
  const path = 'https://api.github.com/repos/' + REPOSITORY.full_name + '/actions/runs/' + RUN;
  const run = {
    id: RUN, run_attempt: 1, event: 'workflow_dispatch', workflow_id: 416498759,
    path: '.github/workflows/test-owner-notice-mail.yml', head_branch: 'main', head_sha: identity.sourceHead,
    repository: REPOSITORY, head_repository: REPOSITORY, status: 'completed', conclusion: 'success',
  };
  const job = {
    name: 'owner-probe', run_id: RUN, run_attempt: 1, head_sha: identity.sourceHead,
    status: 'completed', conclusion: 'success', started_at: '2026-12-07T04:00:00Z',
    completed_at: '2026-12-07T04:10:00Z', steps: [
      { name: 'Open one fixed temporary owner window and remove only that probe',
        number: 8, status: 'completed', conclusion: 'success' },
    ],
  };
  const sent = { kind: 'ACCOUNT_INACTIVITY_TEST_SEND_ACCEPTED', providerSha256: 'c'.repeat(64), outcome: '' };
  const delivered = { ...sent, kind: 'ACCOUNT_INACTIVITY_TEST_DELIVERY_SIGNATURE_VERIFIED', outcome: 'RETRY' };
  const reads = [];
  const read = ({ runResponse = run, jobResponse = job, result = [sent,delivered],
    observedAt = '2026-12-07T04:30:00Z', expectedEnd = '2026-12-07T04:25:01Z' } = {}) =>
    readVerifiedInactivityTestDelivery({ runId: RUN, sourceHead: identity.sourceHead, now: Date.parse(observedAt),
      githubToken: TOKEN, supabaseToken: 'synthetic-supabase',
      async fetchImpl(url, options) {
        reads.push(url);
        assert.equal(options.method, 'GET');
        assert.equal(options.redirect, 'error');
        if (url === path) return Response.json(runResponse);
        if (url === path + '/attempts/1/jobs?per_page=100') {
          return Response.json({ jobs: [jobResponse], total_count: 1 });
        }
        const scope = new URL(url);
        assert.equal(scope.origin, 'https://api.supabase.com');
        assert.match(scope.pathname, /\/analytics\/endpoints\/logs$/);
        assert.equal(options.headers.authorization, 'Bearer synthetic-supabase');
        assert.equal(scope.searchParams.get('iso_timestamp_start'), job.started_at);
        assert.equal(scope.searchParams.get('iso_timestamp_end'), expectedEnd);
        assert.ok(scope.searchParams.get("sql").includes("timestamp < '2026-12-07 04:10:01' AND match(event_message, '^ACCOUNT_INACTIVITY_TEST_SEND_ACCEPTED"));
        assert.ok(scope.searchParams.get("sql").includes("OR match(event_message, '^ACCOUNT_INACTIVITY_TEST_DELIVERY_SIGNATURE_VERIFIED"));
        assert.match(scope.searchParams.get('sql'), /LIMIT 5$/);
        assert.match(scope.searchParams.get('sql'), /AS providerSha256/);
        return Response.json({ result });
      },
    });
  const result = await read();
  assert.deepEqual(result, identity);
  assert.ok(Object.isFrozen(result));
  assert.deepEqual(await read({ observedAt: '2026-12-07T04:13:59Z', expectedEnd: '2026-12-07T04:14:00Z' }), identity);
  for (const result of [[sent], [sent, sent], [sent, delivered, delivered],
    [sent, { ...delivered, providerSha256: 'd'.repeat(64) }],
    [sent, { ...delivered, outcome: 'COMPLETE' }], [sent, { ...delivered, newField: true }]]) {
    await assert.rejects(read({ result }), { message: 'ACCOUNT_NOTICE_DELIVERY_MATCH' });
  }
  reads.length = 0;
  await assert.rejects(read({ runResponse: { ...run, head_sha: 'f'.repeat(40) } }),
    { message: 'ACCOUNT_NOTICE_DELIVERY_RUN' });
  await assert.rejects(read({ jobResponse: { ...job, completed_at: '2026-12-07T05:10:00Z' } }),
    { message: 'ACCOUNT_NOTICE_DELIVERY_WINDOW' });
  assert.equal(reads.filter(url => url.includes('api.supabase.com')).length, 0);
});
