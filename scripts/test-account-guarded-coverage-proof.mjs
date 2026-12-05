import assert from 'node:assert/strict';
import test from 'node:test';
import { readVerifiedGuardedCoverageProof } from './lib/account-guarded-coverage-proof.mjs';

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
