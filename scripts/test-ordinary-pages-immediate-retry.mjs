import './test-current-pages-workflow-wiring.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer, request as httpRequest } from 'node:http';
import { createPagesDeploymentRequest, classifyPagesPriorStatus } from './lib/pages-per-artifact-identity.mjs';
import { runSealedPagesDeployment, postJsonOnce, MINIMUM_ADAPTIVE_FIRST_PAGES_POLL_MS,
  hasSealedPagesRetryEvidence, hasSealedPagesTerminalEvidence, hasSealedPagesCreateRejectionEvidence, hasSealedPagesNoPostEvidence } from './lib/run-sealed-pages-deployment.mjs';
import { publishSealedPagesWithRecovery } from './lib/publish-sealed-pages-with-recovery.mjs';
import { selectSealedPagesRecovery, getOrdinaryPagesRetryDeadline, MINIMUM_RECOVERY_WINDOW_MS,
  NORMAL_PAGES_COMPLETION_RESERVE_MS, ORDINARY_PAGES_CLEANUP_RESERVE_MS, ORDINARY_PAGES_FIRST_COMPLETION_RESERVE_MS,
  hasOrdinaryPagesWriteBudget } from './lib/pages-sealed-retry-decision.mjs';

const binding = Object.fromEntries([
  'modelId', 'stateSchemaVersion', 'variantId', 'profileId', 'componentSchemaId',
  'explanationSchemaId', 'rankingPolicyId', 'bestTimePolicyId', 'presentationPolicyId',
].map(key => [key, 'fixture']));
binding.modelContractSha256 = '1'.repeat(64);
binding.modelBundleSha256 = '2'.repeat(64);
const seal = Object.freeze({
  schemaVersion: 'ravscore-operational-pages-artifact-seal-v1',
  repository: 'jakobjorgensen82-commits/RavRadar', ref: 'refs/heads/main',
  runId: 100, runAttempt: 1, headSha: 'a'.repeat(40), attemptId: 'pages-100-1',
  artifactId: 200, artifactName: 'github-pages', artifactDigestSha256: '3'.repeat(64),
  artifactSizeBytes: 500, targetPublicManifestSha256: '4'.repeat(64),
  targetImplementationClosureSha256: '5'.repeat(64), targetModelBinding: binding,
  createdAt: '2026-11-10T01:00:00.000Z', privatePayloadIncluded: false,
});
const old = 'e'.repeat(64);
const host = 'https://ravradar.dk/';
const oidcToken = 'ZXhhbXBsZQ.ZXhhbXBsZQ.ZXhhbXBsZQ';
const githubToken = 'synthetic-gh';
const runnerToken = 'synthetic-oidc';
const env = {
  GITHUB_API_URL: 'https://api.github.com', GITHUB_REPOSITORY: seal.repository, GITHUB_REF: seal.ref,
  GITHUB_RUN_ID: String(seal.runId), GITHUB_RUN_ATTEMPT: String(seal.runAttempt), GITHUB_SHA: seal.headSha,
  GITHUB_REPOSITORY_ID: '1306858343', GH_TOKEN: githubToken, ACTIONS_ID_TOKEN_REQUEST_TOKEN: runnerToken,
  ACTIONS_ID_TOKEN_REQUEST_URL: 'https://pipelines.actions.githubusercontent.com/token?test=1',
};
const artifact = {
  id: seal.artifactId, name: seal.artifactName, digest: 'sha256:' + seal.artifactDigestSha256,
  size_in_bytes: seal.artifactSizeBytes, expired: false, created_at: seal.createdAt, expires_at: '2099-01-01T00:00:00Z',
  workflow_run: { id: seal.runId, head_sha: seal.headSha, head_branch: 'main',
    repository_id: 1306858343, head_repository_id: 1306858343 },
};

function fakeService({ replayOldStatus = false, duplicate = false, createThrows = false, firstTerminal = 'succeed',
  admitCreate = () => true, cancellation = null, priorStatus = 404, immediateFirst = false,
  returnedId = null, createReplyExtra = {}, priorReplyExtra = {}, statusReplyExtra = {}, legacyStatusUrl = false, createHttp = 200,
  deadlineMs = 35 * 60_000, admitDelayMs = 0, statusIdentityFields = false,
  completionReserveMs = NORMAL_PAGES_COMPLETION_RESERVE_MS, fitFirstPollToDeadline = false,
  oidcHttp = 200, artifactListHttp = 200, cancellationWaitMs = 30_000,
  perReadMs = 0, perPostMs = 0, perCancelMs = 0, terminalAfterMs = null,
  frozenPauseClock = false, finalWaitOvershootMs = 0, postClockError = null,
  localSeal = seal, statusSequence = null, readPublicTarget = undefined, publicReadMs = 0 } = {}) {
  const currentEnv = { ...env, GITHUB_RUN_ID: String(localSeal.runId), GITHUB_RUN_ATTEMPT: String(localSeal.runAttempt), GITHUB_SHA: localSeal.headSha };
  const currentArtifact = { ...artifact, id: localSeal.artifactId, name: localSeal.artifactName,
    digest: 'sha256:' + localSeal.artifactDigestSha256, size_in_bytes: localSeal.artifactSizeBytes,
    workflow_run: { ...artifact.workflow_run, id: localSeal.runId, head_sha: localSeal.headSha } };
  const posts = [], reads = [], intents = [], cancels = [];
  const statusById = new Map(), versionById = new Map();
  const postTimes = [], cancelTimes = [], pauses = [];
  let clock = 0, polling = false, lastTerminal = priorStatus;
  const reply = (url, data, status = 200) => {
    const response = new Response(JSON.stringify(data), { status });
    Object.defineProperty(response, 'url', { value: url });
    return response;
  };
  const fetchImpl = async (url, options) => {
    clock += options.method === 'POST' ? perPostMs : perReadMs;
    assert.equal(options.redirect, 'error');
    if (url === currentEnv.ACTIONS_ID_TOKEN_REQUEST_URL) {
      assert.equal(options.headers.Authorization, 'Bearer ' + runnerToken);
      return reply(url, { value: oidcToken }, oidcHttp);
    }
    assert.equal(options.headers.Authorization, 'Bearer ' + githubToken);
    if (url.endsWith('artifacts?per_page=100')) {
      const artifacts = duplicate ? [currentArtifact, { ...currentArtifact, id: currentArtifact.id + 1 }] : [currentArtifact];
      return reply(url, { total_count: artifacts.length, artifacts }, artifactListHttp);
    }
    if (options.method === 'POST') {
      assert.equal(options.headers['User-Agent'], 'RavRadar-Pages-deploy');
      const body = JSON.parse(options.body);
      assert.deepEqual(Object.keys(body).sort(), ['artifact_id', 'oidc_token', 'pages_build_version']);
      assert.equal(body.oidc_token, oidcToken);
      assert.equal(intents.at(-1).buildVersion, body.pages_build_version);
      assert.equal(body.pages_build_version, localSeal.headSha);
      assert.match(intents.at(-1).clientIntentSha256, /^[a-f0-9]{64}$/);
      const id = returnedId ?? body.pages_build_version;
      posts.push({ id, artifactId: body.artifact_id });
      postTimes.push(clock);
      if (createThrows) throw new Error('synthetic create timeout');
      const httpStatus = typeof createHttp === 'function' ? createHttp(posts.length) : createHttp;
      if (httpStatus < 200 || httpStatus >= 300) return reply(url, {}, httpStatus);
      polling = true;
      const terminal = posts.length === 1 ? firstTerminal : 'succeed';
      statusById.set(id, statusSequence ? [...statusSequence] : immediateFirst ? [terminal] : ['deployment_queued', terminal]);
      versionById.set(id, body.pages_build_version);
      const createExtra = typeof createReplyExtra === 'function'
        ? createReplyExtra({ id, buildVersion: body.pages_build_version }) : createReplyExtra;
      return reply(url, { id: replayOldStatus ? '../foreign' : id, page_url: host,
        ...(legacyStatusUrl ? { status_url: 'https://api.github.com/repos/' + localSeal.repository + '/pages/deployment/status/' + id } : {}),
        ...createExtra }, httpStatus);
    }
    const version = url.split('/').at(-1);
    if (!polling) {
      const prior = typeof priorStatus === 'function' ? priorStatus(posts.length) : priorStatus;
      if (prior === 'throws') throw new Error('NEVER_PRINT_PRIVATE_TRANSPORT_TEXT');
      if (typeof prior === 'number') return reply(url, {}, prior);
      const status = typeof priorStatus === 'function' ? prior : lastTerminal;
      return reply(url, status === null ? {} : { status, ...priorReplyExtra });
    }
    reads.push(version);
    assert(statusById.has(version));
    const queue = statusById.get(version);
    let status = queue.length ? queue.shift() : 'syncing_files';
    if (terminalAfterMs !== null && cancels.length === 0)
      status = clock - postTimes.at(-1) >= terminalAfterMs
        ? (posts.length === 1 ? firstTerminal : 'succeed') : 'syncing_files';
    if (['succeed', 'deployment_failed', 'deployment_cancelled', 'deployment_content_failed'].includes(status) && statusById.get(version).length === 0) { polling = false; lastTerminal = status; }
    return reply(url, { status, ...(statusIdentityFields ? { id: version,
      deployment_id: version, pages_build_version: versionById.get(version), artifact_id: localSeal.artifactId } : {}), ...statusReplyExtra });
  };
  const postImpl = async (url, headers, body) => {
    const response = await fetchImpl(url, { redirect: 'error', method: 'POST', headers, body });
    return { status: response.status, url: response.url, data: await response.json() };
  };
  const deploy = deliveryOrdinal => runSealedPagesDeployment({
    env: currentEnv, seal: localSeal, expectedBaseUrl: host, deliveryOrdinal, fetchImpl, postImpl,
    waitMs: deliveryOrdinal === 1 ? 600_000 : 360_000,
    absoluteDeadlineMs: deadlineMs, completionReserveMs,
    fitFirstPollToDeadline,
    beforeCreate: async intent => { intents.push(intent); clock += admitDelayMs; return admitCreate(intent); },
    ...(readPublicTarget === undefined ? {} : { readPublicTarget: async () => {
      assert.equal(posts.length, 1, 'public observation requires this acknowledged CREATE');
      clock += publicReadMs;
      return readPublicTarget();
    } }),
    pause: async ms => {
      pauses.push(ms);
      if (!frozenPauseClock) clock += ms;
      if (ms > 5_000) clock += finalWaitOvershootMs;
    }, clock: () => { if (postClockError && posts.length > 0) throw postClockError; return clock; },
    ...(cancellation !== null ? {
      waitMs: cancellationWaitMs, cancelAtDeadline: true,
      cancelImpl: async (url, headers) => {
        clock += perCancelMs;
        assert.equal(headers['User-Agent'], 'RavRadar-Pages-deploy');
        const version = url.split('/').at(-2);
        cancels.push(version);
        cancelTimes.push(clock - perCancelMs);
        assert.equal(url.split('/').at(-1), 'cancel');
        assert.equal(version, posts[0].id);
        if (cancellation === 'readback' || cancellation === 'throws-readback')
          statusById.set(version, ['deployment_cancelled']);
        if (cancellation === 'slow-readback')
          statusById.set(version, [...Array(6).fill('syncing_files'), 'deployment_cancelled']);
        if (String(cancellation).startsWith('throws')) throw new Error('NEVER_PRINT_CANCEL_TOKEN_' + githubToken);
        return true;
      },
    } : {}),
  });
  return { posts, reads, intents, cancels, deploy, postTimes, cancelTimes, pauses, now: () => clock };
}

test('the retry window is tied to the dispatch even when the runner starts after the next slot', () => {
  const at = time => '2026-11-10T' + time + ':00Z';
  const queued = { createdAt: at('12:19'), startedAt: at('16:20'),
    jobStartedMs: Date.parse(at('16:21')), nowMs: Date.parse(at('16:32')) };
  assert.equal(getOrdinaryPagesRetryDeadline(queued), Date.parse(at('16:19')));
  assert.equal(getOrdinaryPagesRetryDeadline({ ...queued, createdAt: at('16:19') }), Date.parse(at('16:56')));
  assert.throws(() => getOrdinaryPagesRetryDeadline({ ...queued, createdAt: at('16:21') }), /PAGES_RETRY_JOB_CLOCK/);
});

test('the official source SHA keeps the exact artifact and actual receipt ID', async () => {
  const server = fakeService();
  const first = await server.deploy(1);
  assert.equal(first.outcome, 'SUCCEEDED');
  assert.deepEqual(server.reads, [first.receipt.deploymentId, first.receipt.deploymentId]);
  assert.deepEqual(server.posts, [{ id: first.receipt.deploymentId, artifactId: seal.artifactId }]);
  assert.equal(first.receipt.deploymentId, first.request.buildVersion);
  assert.equal(first.request.buildVersion, seal.headSha);
  assert.equal(server.intents.length, 1);
  assert.equal(server.intents[0].artifactDigestSha256, seal.artifactDigestSha256);
  assert(!JSON.stringify(server.intents[0]).includes(oidcToken));
  assert.deepEqual(first.response.data, { status: 'succeed' },
    'Do not add a deployment ID or artifact field that GitHub did not return');
  assert(!JSON.stringify(first).includes(oidcToken));
  assert(!JSON.stringify(first).includes(githubToken));
});

test('known terminal failure with an unchanged public predecessor admits the same artifact once', async () => {
  const server = fakeService({ firstTerminal: 'deployment_failed' });
  const first = await server.deploy(1);
  assert.equal(selectSealedPagesRecovery({
    seal, firstDelivery: first, firstRequest: first.request, firstReceipt: first.receipt, firstStatus: first.response,
    predecessorSha256: old, publicObservations: [old, old], remainingMs: MINIMUM_RECOVERY_WINDOW_MS,
  }), 'RETRY_SAME_SEALED_PACKAGE_ONCE');
  const second = await server.deploy(2);
  assert.equal(second.outcome, 'SUCCEEDED');
  assert.equal(server.posts.length, 2);
  assert(server.posts.every(row => row.artifactId === seal.artifactId));
  assert.equal(server.intents[0].buildVersion, seal.headSha);
  assert.equal(server.intents[1].buildVersion, seal.headSha);
  assert.notEqual(server.intents[0].clientIntentSha256, server.intents[1].clientIntentSha256);
});

test('an invalid CREATE ID or unknown write makes one POST and no post-CREATE status read', async () => {
  for (const problem of [{ replayOldStatus: true }, { createThrows: true }]) {
    const server = fakeService(problem);
    const result = await server.deploy(1);
    assert.equal(result.outcome, 'UNKNOWN');
    assert.equal(result.code, problem.replayOldStatus ? 'PAGES_CREATE_RESPONSE_CREATE_ID' : 'PAGES_CREATE_TRANSPORT_UNPROVED');
    assert.equal(server.posts.length, 1);
    assert.deepEqual(server.reads, []);
  }
});

test('ambiguous same-run artifact names are refused before POST', async () => {
  const server = fakeService({ duplicate: true });
  await assert.rejects(server.deploy(1), /PAGES_TRANSPORT_ARTIFACT_UNIQUE/);
  assert.deepEqual(server.posts, []);
});


test('the whole recovery decision makes one same-package repeat under the existing writer fence', async () => {
  const server = fakeService({ firstTerminal: 'deployment_failed' });
  const seen = [old, old, old];
  let fences = 0;
  const result = await publishSealedPagesWithRecovery({
    seal, predecessorSha256: old, submit: (target, ordinal) => {
      assert.equal(target, seal);
      return server.deploy(ordinal);
    },
    readPublic: async () => seen.shift(),
    revalidateWriter: async target => { assert.equal(target, seal); fences++; return true; },
    timeRemainingMs: () => MINIMUM_RECOVERY_WINDOW_MS, pause: async () => {}, maximumObservations: 2,
  });
  assert.equal(result.kind, 'VERIFY_PUBLIC');
  assert.equal(result.attempts, 2);
  assert.equal(fences, 1);
  assert.equal(seen.length, 0);
  assert(server.posts.every(post => post.artifactId === seal.artifactId));
  assert.equal(server.intents[0].buildVersion, seal.headSha);
  assert.equal(server.intents[1].buildVersion, seal.headSha);
  assert.notEqual(server.intents[0].clientIntentSha256, server.intents[1].clientIntentSha256);
});

test('a late public target, lost writer fence or unknown create cannot make a duplicate POST', async () => {
  for (const testCase of [
    { last: seal.targetPublicManifestSha256, fence: true, expected: 'VERIFY_PUBLIC' },
    { last: old, fence: false, expected: 'HOLD' },
    { replayOldStatus: true, last: old, fence: true, expected: 'HOLD' },
  ]) {
    const server = fakeService({ ...testCase, firstTerminal: 'deployment_failed' });
    const seen = [old, old, testCase.last];
    const result = await publishSealedPagesWithRecovery({
      seal, predecessorSha256: old, submit: (_, ordinal) => server.deploy(ordinal),
      readPublic: async () => seen.shift(), revalidateWriter: async () => testCase.fence,
      timeRemainingMs: () => MINIMUM_RECOVERY_WINDOW_MS, pause: async () => {}, maximumObservations: 2,
    });
    assert.equal(result.kind, testCase.expected);
    assert.equal(server.posts.length, 1);
  }
});


test('the real Node transport submits one POST and logs only a valid GitHub request ID on HTTP 421', async t => {
  const logged = t.mock.method(console, 'error', () => {});
  const githubRequestId = 'ABCD:1234:112233:112244:674B305B';
  let calls = 0;
  const server = createServer((request, response) => {
    calls++;
    request.resume();
    request.once('end', () => {
      response.writeHead(421, {
        Connection: 'close',
        'x-github-request-id': calls === 1 ? githubRequestId : 'invalid header fixture',
      });
      response.end('private response body fixture');
    });
  });
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  try {
    const url = 'http://127.0.0.1:' + server.address().port + '/local-fixture';
    const response = await postJsonOnce(url, { 'Content-Type': 'application/json' }, '{"fixture":true}', 1024, httpRequest);
    assert.equal(response.status, 421);
    assert.equal(response.data, null);
    assert.equal(calls, 1);
    assert.deepEqual(logged.mock.calls.map(call => call.arguments), [[
      'PAGES_CREATE_GITHUB_REQUEST ' + JSON.stringify({ status: 421, githubRequestId }),
    ]]);

    const invalid = await postJsonOnce(url, {}, '{}', 1024, httpRequest);
    assert.equal(invalid.status, 421);
    assert.equal(calls, 2);
    assert.equal(logged.mock.callCount(), 1);
  } finally {
    await new Promise(resolve => server.close(resolve));
  }
});

test('an unreserved or uncertain create makes no network POST', async () => {
  for (const admitCreate of [() => false, () => { throw new Error('INTENT_UNCERTAIN'); }]) {
    const server = fakeService({ admitCreate });
    await assert.rejects(server.deploy(1), /CREATE_NOT_RESERVED|INTENT_UNCERTAIN/);
    assert.equal(server.intents.length, 1);
    assert.deepEqual(server.posts, []);
    assert.deepEqual(server.reads, []);
  }
});

test('timeout can retry the same artifact only after exact cancellation readback', async () => {
  const server = fakeService({ firstTerminal: 'syncing_files', cancellation: 'readback' });
  const result = await publishSealedPagesWithRecovery({
    seal, predecessorSha256: old, submit: (_seal, ordinal) => server.deploy(ordinal),
    readPublic: async () => old, revalidateWriter: async () => true,
    timeRemainingMs: () => MINIMUM_RECOVERY_WINDOW_MS + 30_000, pause: async () => {},
  });
  assert.equal(result.kind, 'VERIFY_PUBLIC');
  assert.equal(result.attempts, 2);
  assert.deepEqual(server.cancels, [server.posts[0].id]);
  assert.deepEqual(server.posts.map(post => post.artifactId), [seal.artifactId, seal.artifactId]);
  assert.equal(server.intents[0].buildVersion, seal.headSha);
  assert.equal(server.intents[1].buildVersion, seal.headSha);
  assert.notEqual(server.intents[0].clientIntentSha256, server.intents[1].clientIntentSha256);
});

test('a cancellation acknowledgement without terminal readback never makes a second deploy', async () => {
  const server = fakeService({ firstTerminal: 'syncing_files', cancellation: 'pending' });
  const result = await publishSealedPagesWithRecovery({
    seal, predecessorSha256: old, submit: (_seal, ordinal) => server.deploy(ordinal),
    readPublic: async () => old, revalidateWriter: async () => true,
    timeRemainingMs: () => MINIMUM_RECOVERY_WINDOW_MS + 30_000, pause: async () => {},
  });
  assert.equal(result.kind, 'HOLD');
  assert.equal(server.posts.length, 1);
  assert.deepEqual(server.cancels, [server.posts[0].id]);
});


test('documented empty preview and legacy status URL accept the actual returned ID', async () => {
  const server = fakeService({ returnedId: '123456', createReplyExtra: { preview_url: '' }, legacyStatusUrl: true, statusIdentityFields: true });
  const first = await server.deploy(1);
  assert.equal(first.outcome, 'SUCCEEDED');
  assert.equal(first.request.buildVersion, seal.headSha);
  assert.equal(first.receipt.deploymentId, '123456');
  assert.equal(first.receipt.statusUrl, 'https://api.github.com/repos/' + seal.repository + '/pages/deployments/123456');
  assert.deepEqual(server.reads, ['123456', '123456']);
  for (const [pageUrl, canonical] of [
    ['ravradar.dk', host], ['ravradar.dk/', host],
    ['jakobjorgensen82-commits.github.io/RavRadar', 'https://jakobjorgensen82-commits.github.io/RavRadar/'],
    ['jakobjorgensen82-commits.github.io/RavRadar/', 'https://jakobjorgensen82-commits.github.io/RavRadar/'],
  ]) {
    const bare = fakeService({ createReplyExtra: { page_url: pageUrl } });
    const delivery = await bare.deploy(1);
    assert.equal(delivery.outcome, 'SUCCEEDED'); assert.equal(delivery.receipt.pageUrl, canonical);
  }
  for (const pageUrl of ['foreign.invalid', 'ravradar.dk.foreign.invalid', 'ravradar.dk/other',
    'http://ravradar.dk', '//ravradar.dk', 'ravradar.dk?query=1',
    'user@ravradar.dk', 'ravradar.dk:443', 'jakobjorgensen82-commits.github.io']) {
    const foreign = fakeService({ createReplyExtra: { page_url: pageUrl } });
    assert.equal((await foreign.deploy(1)).outcome, 'UNKNOWN'); assert.equal(foreign.posts.length, 1);
    assert.equal(foreign.reads.length, 0);
  }
});

test('a foreign status URL and a concrete CREATE HTTP refusal retain safe causes', async () => {
  for (const [options, code] of [
    [{ createReplyExtra: { status_url: 'https://api.github.com/repos/foreign/repository/pages/deployments/123' } }, 'PAGES_CREATE_RESPONSE_CREATE_STATUS_URL'],
    [{ createHttp: 422 }, 'PAGES_CREATE_HTTP_422'],
  ]) {
    const server = fakeService(options), first = await server.deploy(1);
    assert.equal(first.outcome, 'UNKNOWN'); assert.equal(first.code, code);
    assert.equal(server.posts.length, 1); assert.equal(server.reads.length, 0);
  }
});

test('a distinct positive CREATE ID and immediate known FAILED allow one same-artifact retry', async () => {
  const server = fakeService({ firstTerminal: 'deployment_failed', immediateFirst: true, returnedId: '123456' });
  const result = await publishSealedPagesWithRecovery({ seal, predecessorSha256: old,
    submit: (_seal, ordinal) => server.deploy(ordinal), readPublic: async () => old,
    revalidateWriter: async () => true, timeRemainingMs: () => MINIMUM_RECOVERY_WINDOW_MS, pause: async () => {} });
  assert.equal(result.kind, 'VERIFY_PUBLIC'); assert.equal(result.attempts, 2);
  assert.equal(server.posts.length, 2);
  assert(server.posts.every(post => post.artifactId === seal.artifactId));
});

test('empty or 404 grants no authority while own unique reservation ACK and terminal allow one retry', async () => {
  for (const priorStatus of [null, '', 404]) {
    const successful = fakeService({ priorStatus });
    const done = await successful.deploy(1); assert.equal(done.outcome, 'SUCCEEDED');
    const failed = fakeService({ priorStatus, firstTerminal: 'deployment_failed' });
    const first = await failed.deploy(1);
    assert.equal(selectSealedPagesRecovery({ seal, firstDelivery: first, firstRequest: first.request,
      firstReceipt: first.receipt, firstStatus: first.response, predecessorSha256: old,
      publicObservations: [old, old], remainingMs: MINIMUM_RECOVERY_WINDOW_MS }), 'RETRY_SAME_SEALED_PACKAGE_ONCE');
    assert.equal(first.priorStatus, priorStatus === 404 ? 'PRIOR_STATUS_ABSENCE_UNQUALIFIED' : 'PRIOR_STATUS_EMPTY_UNQUALIFIED');
    assert.equal(failed.posts.length, 1);
  }
});

test('known prior PENDING, permission refusal and uncertain prior transport stop before POST', async () => {
  for (const priorStatus of ['syncing_files', ' ', 'unknown_future_status', 401, 403, 'throws']) {
    const server = fakeService({ priorStatus }), first = await server.deploy(1);
    assert.equal(first.outcome, 'UNKNOWN'); assert.equal(server.posts.length, 0);
    if (typeof priorStatus === 'number') assert.equal(first.code, 'PRIOR_STATUS_HTTP_' + priorStatus);
    assert(!JSON.stringify(first).includes('NEVER_PRINT_PRIVATE_TRANSPORT_TEXT'));
  }
});

test('both write ordinals honor the original absolute deadline and visible thirteen-minute reserve', async () => {
  assert.equal(NORMAL_PAGES_COMPLETION_RESERVE_MS, MINIMUM_RECOVERY_WINDOW_MS - 6 * 60_000);
  for (const [ordinal, pollMs] of [[1, 600_000], [2, 360_000]]) {
    const minimum = 12_000 + pollMs + ORDINARY_PAGES_CLEANUP_RESERVE_MS + NORMAL_PAGES_COMPLETION_RESERVE_MS;
    assert.equal(hasOrdinaryPagesWriteBudget(minimum - 1, pollMs), false);
    assert.equal(hasOrdinaryPagesWriteBudget(minimum, pollMs), true);
    const expired = fakeService({ deadlineMs: minimum - 1, cancellation: 'readback', cancellationWaitMs: pollMs });
    const refused = await expired.deploy(ordinal);
    assert.equal(refused.outcome, 'UNKNOWN'); assert.equal(expired.posts.length, 0);
    const moved = fakeService({ deadlineMs: minimum, admitDelayMs: 1, cancellation: 'readback', cancellationWaitMs: pollMs });
    const late = await moved.deploy(ordinal);
    assert.equal(late.outcome, 'UNKNOWN'); assert.equal(late.code, 'CREATE_BUDGET_EXPIRED');
    assert.equal(moved.posts.length, 0);
  }
});

test('a late first Pages publish can use its remaining window without changing the retry budget', async () => {
  const remainingMs = Date.parse('2026-11-25T00:19:00Z') - Date.parse('2026-11-25T00:03:07Z');
  const completionReserveMs = ORDINARY_PAGES_FIRST_COMPLETION_RESERVE_MS;
  assert.equal(hasOrdinaryPagesWriteBudget(remainingMs, 600_000), false);
  assert.equal(hasOrdinaryPagesWriteBudget(remainingMs, MINIMUM_ADAPTIVE_FIRST_PAGES_POLL_MS, completionReserveMs), true);
  const firstOptions = { deadlineMs: remainingMs, cancellation: 'readback', cancellationWaitMs: 600_000,
    completionReserveMs, fitFirstPollToDeadline: true };
  const quick = fakeService({ ...firstOptions, admitDelayMs: 60_000, terminalAfterMs: 90_000 });
  assert.equal((await quick.deploy(1)).outcome, 'SUCCEEDED');
  assert.equal(quick.posts.length, 1);

  const retry = fakeService({ deadlineMs: remainingMs, cancellation: 'readback', cancellationWaitMs: 360_000 });
  assert.equal((await retry.deploy(2)).code, 'CREATE_BUDGET_UNAVAILABLE');
  assert.equal(retry.posts.length, 0);

  const expired = fakeService({ ...firstOptions, deadlineMs: 689_999 });
  assert.equal((await expired.deploy(1)).code, 'CREATE_BUDGET_UNAVAILABLE');
  assert.equal(expired.posts.length, 0);
  const late = fakeService({ ...firstOptions, admitDelayMs: 270_000 });
  assert.equal((await late.deploy(1)).code, 'CREATE_BUDGET_EXPIRED');
  assert.equal(late.posts.length, 0);
});

test('a caller-supplied PENDING flag cannot forge the executor retry witness', async () => {
  const server = fakeService({ firstTerminal: 'deployment_failed' }), first = await server.deploy(1);
  const forged = { ...first, pendingObserved: true };
  assert.equal(selectSealedPagesRecovery({ seal, firstDelivery: forged, firstRequest: forged.request,
    firstReceipt: forged.receipt, firstStatus: forged.response, predecessorSha256: old,
    publicObservations: [old, old], remainingMs: MINIMUM_RECOVERY_WINDOW_MS }), 'HOLD_PUBLICATION');
});


test('uncertain CANCEL is never repeated and only actual terminal readback permits another POST', async () => {
  for (const [cancellation, expectedKind, expectedPosts] of [
    ['throws-readback', 'VERIFY_PUBLIC', 2], ['throws-pending', 'HOLD', 1],
  ]) {
    const server = fakeService({ firstTerminal: 'syncing_files', cancellation });
    const result = await publishSealedPagesWithRecovery({ seal, predecessorSha256: old,
      submit: (_seal, ordinal) => server.deploy(ordinal), readPublic: async () => old,
      revalidateWriter: async () => true, timeRemainingMs: () => MINIMUM_RECOVERY_WINDOW_MS + 30_000, pause: async () => {} });
    assert.equal(result.kind, expectedKind); assert.equal(server.posts.length, expectedPosts);
    assert.equal(server.cancels.length, 1);
    assert(!JSON.stringify(result).includes('NEVER_PRINT_CANCEL_TOKEN'));
  }
});

test('an unknown CREATE keeps only a fixed diagnostic and never exposes credentials', async () => {
  const server = fakeService({ createThrows: true });
  const result = await publishSealedPagesWithRecovery({ seal, predecessorSha256: old,
    submit: (_seal, ordinal) => server.deploy(ordinal), readPublic: async () => old,
    revalidateWriter: async () => true, timeRemainingMs: () => MINIMUM_RECOVERY_WINDOW_MS, pause: async () => {} });
  assert.equal(result.kind, 'HOLD'); assert.equal(result.diagnostic, 'PAGES_CREATE_TRANSPORT_UNPROVED');
  assert.equal(server.posts.length, 1);
  for (const secret of [oidcToken, githubToken, runnerToken, 'synthetic create timeout'])
    assert(!JSON.stringify(result).includes(secret));
});

test('content failure closes its write without retry while lost and unknown outcomes stay unproved', async () => {
  for (const [status, closed] of [['deployment_content_failed', true], ['deployment_lost', false], ['unknown_future_status', false]]) {
    const server = fakeService({ firstTerminal: status });
    const deliveries = [];
    const result = await publishSealedPagesWithRecovery({ seal, predecessorSha256: old,
      submit: async (_seal, ordinal) => { const delivery = await server.deploy(ordinal); deliveries.push(delivery); return delivery; },
      readPublic: async () => old, revalidateWriter: async () => true,
      timeRemainingMs: () => MINIMUM_RECOVERY_WINDOW_MS, pause: async () => {} });
    assert.equal(result.kind, 'HOLD'); assert.equal(server.posts.length, 1);
    assert.equal(hasSealedPagesTerminalEvidence(deliveries[0]), closed);
    assert.equal(hasSealedPagesRetryEvidence(deliveries[0]), false);
    assert.equal(hasSealedPagesTerminalEvidence({ ...deliveries[0] }), false);
  }
});


test('pre-CREATE artifact and OIDC HTTP refusals remain fixed phase-specific diagnostics', async () => {
  for (const [options, expected] of [
    [{ oidcHttp: 403 }, 'PAGES_TRANSPORT_OIDC_HTTP_403'],
    [{ artifactListHttp: 500 }, 'PAGES_TRANSPORT_ARTIFACT_LIST_HTTP_500'],
  ]) {
    const server = fakeService(options);
    const result = await publishSealedPagesWithRecovery({ seal, predecessorSha256: old,
      submit: (_seal, ordinal) => server.deploy(ordinal), readPublic: async () => old,
      revalidateWriter: async () => true, timeRemainingMs: () => MINIMUM_RECOVERY_WINDOW_MS, pause: async () => {} });
    assert.equal(result.kind, 'HOLD'); assert.equal(result.stage, 'FIRST_SUBMISSION');
    assert.equal(result.diagnostic, expected); assert.equal(server.posts.length, 0);
  }
});


test('all bounded status and cancel time accumulates before the operation deadline and preserves the normal tail', async () => {
  const prepReads = 3 * 12_000;
  const deadlineMs = prepReads + 12_000 + 600_000 + ORDINARY_PAGES_CLEANUP_RESERVE_MS + NORMAL_PAGES_COMPLETION_RESERVE_MS;
  const server = fakeService({ firstTerminal: 'syncing_files', cancellation: 'slow-readback',
    cancellationWaitMs: 600_000, deadlineMs, perReadMs: 12_000, perPostMs: 12_000, perCancelMs: 12_000 });
  const first = await server.deploy(1);
  assert.equal(first.outcome, 'FAILED'); assert.equal(first.code, 'deployment_cancelled');
  assert.equal(server.posts.length, 1); assert.equal(server.cancels.length, 1);
  assert(server.reads.length >= 9, 'includes latest GET and all seven terminal readbacks');
  assert(server.cancelTimes[0] - server.postTimes[0] >= 600_000, 'No cancellation before the complete first polling window');
  assert(server.now() <= deadlineMs - NORMAL_PAGES_COMPLETION_RESERVE_MS);
  assert(deadlineMs - server.now() >= NORMAL_PAGES_COMPLETION_RESERVE_MS);
});


test('additive remote metadata is ignored through a legitimate same-job retry and omitted from evidence', async () => {
  const extra = { future_metadata: { informational: 'PASSIVE_REMOTE_MARKER' }, future_url: 'https://untrusted.invalid/unused' };
  const server = fakeService({ firstTerminal: 'deployment_failed', returnedId: '123456', statusIdentityFields: true,
    createReplyExtra: ({ id, buildVersion }) => ({ ...extra, deployment_id: id, pages_build_version: buildVersion, artifact_id: seal.artifactId }),
    statusReplyExtra: { ...extra, page_url: host, preview_url: '',
      status_url: 'https://api.github.com/repos/' + seal.repository + '/pages/deployment/status/123456' } });
  const deliveries = [];
  const result = await publishSealedPagesWithRecovery({ seal, predecessorSha256: old,
    submit: async (_seal, ordinal) => { const first = await server.deploy(ordinal); deliveries.push(first); return first; },
    readPublic: async () => old, revalidateWriter: async () => true, timeRemainingMs: () => 35 * 60_000, pause: async () => {} });
  assert.equal(result.kind, 'VERIFY_PUBLIC'); assert.equal(result.attempts, 2);
  assert.deepEqual(server.posts.map(row => row.artifactId), [seal.artifactId, seal.artifactId]);
  for (const delivery of deliveries) {
    assert.equal(delivery.response.data.artifact_id, seal.artifactId);
    assert.equal(delivery.response.data.deployment_id, delivery.receipt.deploymentId);
    assert(!JSON.stringify(delivery).includes('PASSIVE_REMOTE_MARKER'));
    assert(!JSON.stringify(delivery).includes('untrusted.invalid'));
  }
});

test('known CREATE identity status and route conflicts stay refused beside passive extra fields', async () => {
  for (const fields of [{ deployment_id: 'foreign' }, { pages_build_version: 'b'.repeat(40) },
    { artifact_id: seal.artifactId + 1 }, { page_url: 'https://foreign.invalid/' },
    { status_url: 'https://api.github.com/repos/foreign/repo/pages/deployments/123456' },
    { preview_url: 'http://foreign.invalid/' }, { status: 'unknown_future_status' }]) {
    const server = fakeService({ returnedId: '123456', createReplyExtra: { future_metadata: true, ...fields } });
    const result = await server.deploy(1);
    assert.equal(result.outcome, 'UNKNOWN'); assert.match(result.code, /^PAGES_CREATE_RESPONSE_CREATE_/);
    assert.equal(server.posts.length, 1); assert.equal(server.reads.length, 0);
  }
});

test('known post-CREATE status identities and routes cannot be hidden by additive metadata', async () => {
  for (const fields of [{ id: 'foreign' }, { deployment_id: 'foreign' }, { pages_build_version: 'b'.repeat(40) },
    { artifact_id: seal.artifactId + 1 }, { page_url: 'https://foreign.invalid/' },
    { status_url: 'https://api.github.com/repos/foreign/repo/pages/deployments/123456' }, { preview_url: false }]) {
    const server = fakeService({ firstTerminal: 'deployment_failed', statusReplyExtra: { future_metadata: true, ...fields } });
    const result = await server.deploy(1);
    assert.equal(result.outcome, 'UNKNOWN'); assert.match(result.code, /^STATUS_.*_UNPROVED$/);
    assert.equal(server.posts.length, 1); assert.equal(server.cancels.length, 0);
  }
});

test('prior aliases validate known identities without claiming the new physical artifact', async () => {
  for (const fields of [{ id: 'one', deployment_id: 'two' }, { id: null }, { artifact_id: 0 },
    { pages_build_version: 'b'.repeat(40) }, { page_url: 'https://foreign.invalid/' },
    { status_url: 'https://api.github.com/repos/foreign/repo/pages/deployments/123456' }]) {
    const server = fakeService({ priorStatus: 'succeed', priorReplyExtra: { future_metadata: true, ...fields } });
    const result = await server.deploy(1);
    assert.equal(result.outcome, 'UNKNOWN'); assert.match(result.code, /^PRIOR_STATUS_.*_UNPROVED$/);
    assert.equal(server.posts.length, 0);
  }
  for (const priorReplyExtra of [{ artifact_id: seal.artifactId }, { id: '123456' }, { future_metadata: true }]) {
    const blank = fakeService({ priorStatus: '', priorReplyExtra });
    const stopped = await blank.deploy(1);
    assert.equal(stopped.outcome, 'UNKNOWN'); assert.equal(blank.posts.length, 0);
  }
  const oldArtifact = fakeService({ priorStatus: 'succeed', priorReplyExtra: { artifact_id: seal.artifactId - 1, future_metadata: true } });
  const used = await oldArtifact.deploy(1);
  assert.equal(used.outcome, 'SUCCEEDED');
  assert.equal(used.pendingObserved, true);
  assert.equal(used.priorStatus, 'succeed');
  assert.equal(oldArtifact.posts.length, 1);
});

test('additive metadata never turns unknown status or unknown POST into retry authority', async () => {
  for (const options of [{ firstTerminal: 'unknown_future_status', statusReplyExtra: { future_metadata: true } },
    { createThrows: true, createReplyExtra: { future_metadata: true } }]) {
    const server = fakeService(options);
    const result = await publishSealedPagesWithRecovery({ seal, predecessorSha256: old,
      submit: (_seal, ordinal) => server.deploy(ordinal), readPublic: async () => old,
      revalidateWriter: async () => true, timeRemainingMs: () => 35 * 60_000, pause: async () => {} });
    assert.equal(result.kind, 'HOLD'); assert.equal(server.posts.length, 1); assert.equal(server.cancels.length, 0);
  }
});

test('local seals and bindings stay closed while non-data remote properties are refused without execution', () => {
  const request = localSeal => createPagesDeploymentRequest({ env, seal: localSeal, artifact, oidcToken, expectedBaseUrl: host });
  assert.throws(() => request({ ...seal, future_metadata: true }), /PAGES_CREATE_REQUEST_SEAL/);
  assert.throws(() => request({ ...seal, targetModelBinding: { ...binding, future_metadata: true } }), /PAGES_CREATE_REQUEST_SEAL/);
  let executed = false;
  const data = { status: 'succeed' };
  Object.defineProperty(data, 'future_metadata', { get() { executed = true; throw Error('MUST_NOT_EXECUTE'); } });
  const intent = request(seal);
  assert.equal(classifyPagesPriorStatus({ status: 200, url: intent.statusUrl, data }, intent).outcome, 'UNKNOWN');
  assert.equal(executed, false);
});


test('both admitted transport ordinals keep the full polling window and a valid late success', async () => {
  assert.equal(ORDINARY_PAGES_CLEANUP_RESERVE_MS, 138_000);
  for (const [ordinal, pollMs] of [[1, 600_000], [2, 360_000]]) {
    const minimum = 12_000 + pollMs + ORDINARY_PAGES_CLEANUP_RESERVE_MS + NORMAL_PAGES_COMPLETION_RESERVE_MS;
    const server = fakeService({ firstTerminal: 'succeed', terminalAfterMs: pollMs - 10_000,
      cancellation: 'readback', cancellationWaitMs: pollMs, deadlineMs: minimum, perPostMs: 12_000 });
    const delivery = await server.deploy(ordinal);
    assert.equal(delivery.outcome, 'SUCCEEDED');
    assert.equal(server.posts.length, 1); assert.equal(server.cancels.length, 0);
    assert(server.now() - server.postTimes[0] >= pollMs, 'Late success is read at the actual full polling deadline');
    assert(server.now() <= minimum - NORMAL_PAGES_COMPLETION_RESERVE_MS);
  }
});

test('a frozen injected clock yields finite HOLD with one final wait and no CANCEL', async () => {
  const server = fakeService({ firstTerminal: 'syncing_files', cancellation: 'readback',
    cancellationWaitMs: 600_000, frozenPauseClock: true });
  const delivery = await server.deploy(1);
  assert.equal(delivery.outcome, 'UNKNOWN'); assert.equal(delivery.code, 'CANCELLATION_POLL_DEADLINE_UNPROVED');
  assert.equal(server.posts.length, 1); assert.equal(server.cancels.length, 0);
  assert.equal(server.reads.length, 121); assert.equal(server.pauses.length, 121);
  assert.equal(server.pauses.filter(ms => ms > 5_000).length, 1);
  assert.equal(server.now(), 0);
});

test('an observed deadline overshoot refuses cancellation when full cleanup no longer fits', async () => {
  const minimum = 12_000 + 600_000 + ORDINARY_PAGES_CLEANUP_RESERVE_MS + NORMAL_PAGES_COMPLETION_RESERVE_MS;
  const server = fakeService({ firstTerminal: 'syncing_files', cancellation: 'readback',
    cancellationWaitMs: 600_000, deadlineMs: minimum, perPostMs: 12_000, finalWaitOvershootMs: 1 });
  const delivery = await server.deploy(1);
  assert.equal(delivery.outcome, 'UNKNOWN'); assert.equal(delivery.code, 'CANCELLATION_OPERATION_BUDGET_EXHAUSTED');
  assert.equal(server.posts.length, 1); assert.equal(server.cancels.length, 0);
  assert(minimum - server.now() >= NORMAL_PAGES_COMPLETION_RESERVE_MS);
});


test('only an actual pre-POST transport refusal has internal no-write evidence', async () => {
  for (const options of [{priorStatus:401},{priorStatus:'unknown_future_status'},{deadlineMs:1}]) {
    const server=fakeService(options), result=await server.deploy(1);
    assert.equal(server.posts.length,0);
    assert.equal(hasSealedPagesNoPostEvidence(result),true);
    assert.equal(hasSealedPagesNoPostEvidence(structuredClone(result)),false);
  }
  const denied=fakeService({admitCreate:()=>false});
  let refused;
  try { await denied.deploy(1); } catch(error) { refused=error; }
  assert(refused); assert.equal(denied.posts.length,0);
  assert.equal(hasSealedPagesNoPostEvidence(refused),true);
  for(const options of [{createThrows:true},{firstTerminal:'unknown_future_status'},
    {firstTerminal:'deployment_failed'},{priorStatus:'syncing_files'},{priorStatus:'succeed'}]) {
    const server=fakeService(options), result=await server.deploy(1);
    assert.equal(hasSealedPagesNoPostEvidence(result),false);
  }
});

test('normal CLI caller refusal before transport records closure without credentials or a network call', async () => {
  const fs=await import('node:fs/promises'), os=await import('node:os'), path=await import('node:path');
  const {spawnSync}=await import('node:child_process');
  const directory=await fs.mkdtemp(path.join(os.tmpdir(),'rr-pages-before-post-'));
  const output=path.join(directory,'outputs.txt');
  try {
    const result=spawnSync(process.execPath,['scripts/deploy-ordinary-pages-with-immediate-retry.mjs'],{
      cwd:new URL('..',import.meta.url),encoding:'utf8',timeout:20_000,
      env:{PATH:process.env.PATH,...(process.env.SystemRoot?{SystemRoot:process.env.SystemRoot}:{}),GITHUB_OUTPUT:output},
    });
    assert.equal(result.error,undefined);assert.equal(result.status,1);
    assert.match(result.stderr,/PAGES_RETRY_ORDINARY_SCOPE_REQUIRED/);
    assert.equal(await fs.readFile(output,'utf8'),'closed_unpublished=true\n');
  } finally {
    await fs.unlink(output).catch(error=>{if(error.code!=='ENOENT')throw error;});
    await fs.rmdir(directory);
  }
});


test('reusing a previous pre-POST error after an attempted POST cannot carry its no-write evidence', async () => {
  const sentinel=new Error('synthetic reused error');
  const before=fakeService({admitCreate:()=>{throw sentinel;}});
  await assert.rejects(before.deploy(1),error=>error===sentinel);
  assert.equal(before.posts.length,0);assert.equal(hasSealedPagesNoPostEvidence(sentinel),true);
  const after=fakeService({postClockError:sentinel});
  await assert.rejects(after.deploy(1),error=>error===sentinel);
  assert.equal(after.posts.length,1);assert.equal(hasSealedPagesNoPostEvidence(sentinel),false);
});


test('different physical artifacts on the same source SHA keep distinct local intents', async () => {
  const nextSeal = Object.freeze({ ...seal, runId: seal.runId + 1, attemptId: 'pages-101-1',
    artifactId: seal.artifactId + 1, artifactDigestSha256: '6'.repeat(64),
    targetPublicManifestSha256: '7'.repeat(64) });
  const firstServer = fakeService({ priorStatus: 'succeed', priorReplyExtra: { artifact_id: seal.artifactId - 1 } });
  const secondServer = fakeService({ localSeal: nextSeal, priorStatus: 'succeed', priorReplyExtra: { artifact_id: seal.artifactId } });
  const first = await firstServer.deploy(1), second = await secondServer.deploy(1);
  assert.equal(first.outcome, 'SUCCEEDED'); assert.equal(second.outcome, 'SUCCEEDED');
  assert.equal(first.pendingObserved, true); assert.equal(second.pendingObserved, true);
  assert.equal(first.request.buildVersion, seal.headSha);
  assert.equal(second.request.buildVersion, seal.headSha);
  assert.notEqual(first.request.clientIntentSha256, second.request.clientIntentSha256);
  assert.equal(firstServer.posts[0].artifactId, seal.artifactId);
  assert.equal(secondServer.posts[0].artifactId, nextSeal.artifactId);
  assert.notEqual(firstServer.intents[0].targetPublicManifestSha256, secondServer.intents[0].targetPublicManifestSha256);
});

test('a shared terminal SHA alias never grants publication closure or retry for the new target', async () => {
  for (const stale of ['succeed', 'deployment_failed', 'deployment_cancelled', 'deployment_content_failed']) {
    const server = fakeService({ priorStatus: stale, firstTerminal: stale, immediateFirst: true });
    let delivery;
    const result = await publishSealedPagesWithRecovery({ seal, predecessorSha256: old,
      submit: async (_seal, ordinal) => delivery = await server.deploy(ordinal), readPublic: async () => old,
      revalidateWriter: async () => true, timeRemainingMs: () => MINIMUM_RECOVERY_WINDOW_MS, pause: async () => {} });
    assert.equal(result.kind, 'HOLD'); assert.equal(delivery.outcome, 'UNKNOWN');
    assert.equal(delivery.code, 'STATUS_SHARED_ALIAS_UNPROVED');
    assert.equal(hasSealedPagesTerminalEvidence(delivery), false);
    assert.equal(hasSealedPagesRetryEvidence(delivery), false);
    assert.equal(hasSealedPagesNoPostEvidence(delivery), false);
    assert.equal(server.posts.length, 1); assert.equal(server.cancels.length, 0);
  }
  // The independent exact target, rather than an old SHA status, may reach the full public verifier.
  const visible = fakeService({ priorStatus: 'succeed', immediateFirst: true });
  const result = await publishSealedPagesWithRecovery({ seal, predecessorSha256: old,
    submit: (_seal, ordinal) => visible.deploy(ordinal), readPublic: async () => seal.targetPublicManifestSha256,
    revalidateWriter: async () => true, timeRemainingMs: () => MINIMUM_RECOVERY_WINDOW_MS, pause: async () => {} });
  assert.equal(result.kind, 'VERIFY_PUBLIC'); assert.equal(result.delivery.outcome, 'UNKNOWN');
  assert.equal(visible.posts.length, 1);
});

test('an independently visible exact target ends acknowledged alias waiting without terminal or retry authority', async () => {
  let observations = 0, finalPublicReads = 0, delivery;
  const server = fakeService({ priorStatus: 'succeed', immediateFirst: true,
    readPublicTarget: async () => ++observations < 3 ? old : seal.targetPublicManifestSha256 });
  const result = await publishSealedPagesWithRecovery({ seal, predecessorSha256: old,
    submit: async (_seal, ordinal) => delivery = await server.deploy(ordinal),
    readPublic: async () => { finalPublicReads++; return seal.targetPublicManifestSha256; },
    revalidateWriter: async () => true, timeRemainingMs: () => MINIMUM_RECOVERY_WINDOW_MS,
    pause: async () => {} });
  assert.equal(result.kind, 'VERIFY_PUBLIC'); assert.equal(finalPublicReads, 1);
  assert.equal(delivery.outcome, 'UNKNOWN'); assert.equal(delivery.code, 'EXACT_PUBLIC_TARGET_OBSERVED');
  assert.equal(delivery.receipt.deploymentId, seal.headSha);
  assert.equal(hasSealedPagesTerminalEvidence(delivery), false);
  assert.equal(hasSealedPagesRetryEvidence(delivery), false);
  assert.equal(hasSealedPagesNoPostEvidence(delivery), false);
  assert.equal(server.posts.length, 1); assert.equal(server.cancels.length, 0);
  assert.equal(observations, 3); assert.equal(server.now(), 60_000);

  // The transport observation alone cannot replace the publisher's fresh read.
  const moved = fakeService({ priorStatus: 'succeed', immediateFirst: true,
    readPublicTarget: async () => seal.targetPublicManifestSha256 });
  const held = await publishSealedPagesWithRecovery({ seal, predecessorSha256: old,
    submit: (_seal, ordinal) => moved.deploy(ordinal), readPublic: async () => old,
    revalidateWriter: async () => true, timeRemainingMs: () => MINIMUM_RECOVERY_WINDOW_MS,
    pause: async () => {} });
  assert.equal(held.kind, 'HOLD'); assert.equal(moved.posts.length, 1); assert.equal(moved.cancels.length, 0);
});

test('finished file sync hands a visible exact target to verification without terminal or retry evidence', async () => {
  let observations = 0, finalPublicReads = 0, delivery;
  const server = fakeService({ statusSequence: ['deployment_queued', 'finished_file_sync'],
    readPublicTarget: async () => { observations++; return seal.targetPublicManifestSha256; } });
  const result = await publishSealedPagesWithRecovery({ seal, predecessorSha256: old,
    submit: async (_seal, ordinal) => delivery = await server.deploy(ordinal),
    readPublic: async () => { finalPublicReads++; return seal.targetPublicManifestSha256; },
    revalidateWriter: async () => true, timeRemainingMs: () => MINIMUM_RECOVERY_WINDOW_MS,
    pause: async () => {} });
  assert.equal(result.kind, 'VERIFY_PUBLIC');
  assert.equal(delivery.outcome, 'UNKNOWN');
  assert.equal(delivery.code, 'EXACT_PUBLIC_TARGET_OBSERVED');
  assert.equal(observations, 1); assert.equal(finalPublicReads, 1);
  assert.equal(hasSealedPagesTerminalEvidence(delivery), false);
  assert.equal(hasSealedPagesRetryEvidence(delivery), false);
  assert.equal(server.posts.length, 1); assert.equal(server.cancels.length, 0);
});

test('finished file sync with the prior manifest cannot complete, cancel or retry the deployment', async () => {
  let delivery;
  const server = fakeService({ statusSequence: ['deployment_queued', 'finished_file_sync'],
    statusReplyExtra: { status: 'finished_file_sync' }, cancellation: 'readback',
    readPublicTarget: async () => old });
  const result = await publishSealedPagesWithRecovery({ seal, predecessorSha256: old,
    submit: async (_seal, ordinal) => delivery = await server.deploy(ordinal), readPublic: async () => old,
    revalidateWriter: async () => true, timeRemainingMs: () => MINIMUM_RECOVERY_WINDOW_MS, pause: async () => {} });
  assert.equal(result.kind, 'HOLD');
  assert.equal(delivery.outcome, 'UNKNOWN'); assert.equal(delivery.code, 'STATUS_VALUE_UNPROVED');
  assert.equal(hasSealedPagesTerminalEvidence(delivery), false);
  assert.equal(hasSealedPagesRetryEvidence(delivery), false);
  assert.equal(server.posts.length, 1); assert.equal(server.cancels.length, 0);
});

test('older same-SHA public artifacts and unavailable observations preserve bounded alias HOLD', async () => {
  const newerSeal = { ...seal, artifactId: seal.artifactId + 1, targetPublicManifestSha256: '9'.repeat(64) };
  for (const observation of [seal.targetPublicManifestSha256, true, null, 'throws']) {
    let observations = 0;
    const server = fakeService({ localSeal: newerSeal, priorStatus: 'succeed', immediateFirst: true,
      readPublicTarget: async () => {
        observations++;
        if (observation === 'throws') throw new Error('PRIVATE_PUBLIC_READ_FAILURE');
        return observation;
      } });
    const delivery = await server.deploy(1);
    assert.equal(delivery.outcome, 'UNKNOWN'); assert.equal(delivery.code, 'STATUS_SHARED_ALIAS_UNPROVED');
    assert.equal(server.posts[0].artifactId, newerSeal.artifactId);
    assert.equal(server.posts.length, 1); assert.equal(server.cancels.length, 0);
    assert.equal(hasSealedPagesTerminalEvidence(delivery), false);
    assert.equal(hasSealedPagesRetryEvidence(delivery), false);
    assert(observations > 1 && observations <= 21);
  }
});

test('the public observer cannot bypass missing CREATE acknowledgement or conflicting status identity', async () => {
  for (const problem of [{ priorStatus: 'deployment_in_progress' }, { createThrows: true },
    { createHttp: 404 }, { replayOldStatus: true }, { statusReplyExtra: { artifact_id: seal.artifactId + 1 } }]) {
    let observations = 0;
    const server = fakeService({ immediateFirst: true, ...problem,
      readPublicTarget: async () => { observations++; return seal.targetPublicManifestSha256; } });
    const delivery = await server.deploy(1);
    assert.equal(observations, 0); assert.notEqual(delivery.outcome, 'SUCCEEDED');
    assert.equal(hasSealedPagesTerminalEvidence(delivery), false);
    assert.equal(hasSealedPagesRetryEvidence(delivery), false);
    assert(server.posts.length <= 1); assert.equal(server.cancels.length, 0);
  }
});

test('a public target observed after the original polling deadline grants no early handoff', async () => {
  let observations = 0;
  const server = fakeService({ priorStatus: 'succeed', immediateFirst: true, publicReadMs: 600_001,
    readPublicTarget: async () => { observations++; return seal.targetPublicManifestSha256; } });
  const delivery = await server.deploy(1);
  assert.equal(delivery.outcome, 'UNKNOWN'); assert.equal(delivery.code, 'STATUS_SHARED_ALIAS_UNPROVED');
  assert.equal(observations, 1); assert.equal(server.posts.length, 1); assert.equal(server.cancels.length, 0);
  assert.equal(hasSealedPagesTerminalEvidence(delivery), false);
  assert.equal(hasSealedPagesRetryEvidence(delivery), false);
});

test('bounded shared-alias reads can outlive an old terminal response and observe the new deployment', async () => {
  for (const stale of ['succeed', 'deployment_failed']) {
    const server = fakeService({ priorStatus: stale, statusSequence: [stale, 'deployment_queued', 'succeed'] });
    const delivery = await server.deploy(1);
    assert.equal(delivery.outcome, 'SUCCEEDED'); assert.equal(delivery.pendingObserved, true);
    assert.equal(server.reads.length, 3); assert.equal(server.posts.length, 1);
  }
});

test('post-CREATE unknown status values keep bounded GET observation on the same acknowledged write', async () => {
  for (const status of ['', 'unknown_future_status', null, true, 7, [], {}]) {
    const server = fakeService({ statusSequence: [status, 'deployment_queued', 'succeed'], cancellation: 'readback' });
    const delivery = await server.deploy(1);
    assert.equal(delivery.outcome, 'SUCCEEDED');
    assert.equal(delivery.pendingObserved, true);
    assert.equal(server.posts.length, 1); assert.equal(server.reads.length, 3);
    assert.equal(server.intents.length, 1); assert.equal(server.cancels.length, 0);
    assert.equal(hasSealedPagesRetryEvidence(delivery), false);
    assert.equal(hasSealedPagesNoPostEvidence(delivery), false);
  }
});

test('post-CREATE unknown status remains finite HOLD without cancellation or retry', async () => {
  for (const status of ['', 'unknown_future_status', null, true, 7, [], {}]) {
    const server = fakeService({ firstTerminal: status,
      statusReplyExtra: { status }, cancellation: 'readback' });
    let delivery;
    const result = await publishSealedPagesWithRecovery({ seal, predecessorSha256: old,
      submit: async (_seal, ordinal) => delivery = await server.deploy(ordinal), readPublic: async () => old,
      revalidateWriter: async () => true, timeRemainingMs: () => 35 * 60_000, pause: async () => {} });
    assert.equal(result.kind, 'HOLD'); assert.equal(delivery.outcome, 'UNKNOWN');
    assert.equal(delivery.code, 'STATUS_VALUE_UNPROVED');
    assert(server.reads.length > 1 && server.reads.length <= 121);
    assert(server.now() <= 35 * 60_000 - NORMAL_PAGES_COMPLETION_RESERVE_MS);
    assert.equal(server.posts.length, 1); assert.equal(server.cancels.length, 0);
    assert.equal(hasSealedPagesTerminalEvidence(delivery), false);
    assert.equal(hasSealedPagesRetryEvidence(delivery), false);
    assert.equal(hasSealedPagesNoPostEvidence(delivery), false);
  }
});

test('post-CREATE non-string last status keeps finite HOLD even after actual PENDING', async () => {
  for (const status of [null, true, 7, [], {}]) {
    const server = fakeService({ statusSequence: ['deployment_queued', ...Array(121).fill(status)], cancellation: 'readback' });
    const delivery = await server.deploy(1);
    assert.equal(delivery.outcome, 'UNKNOWN'); assert.equal(delivery.code, 'STATUS_VALUE_UNPROVED');
    assert.equal(server.posts.length, 1); assert(server.reads.length > 2 && server.reads.length <= 121);
    assert(server.now() <= 35 * 60_000 - NORMAL_PAGES_COMPLETION_RESERVE_MS);
    assert.equal(server.intents.length, 1); assert.equal(server.cancels.length, 0);
    assert.equal(hasSealedPagesTerminalEvidence(delivery), false);
    assert.equal(hasSealedPagesRetryEvidence(delivery), false);
    assert.equal(hasSealedPagesNoPostEvidence(delivery), false);
  }
});

test('a concrete CREATE 404 rejection is separately branded rather than terminal or no-POST evidence', async () => {
  const server = fakeService({ createHttp: 404 });
  const delivery = await server.deploy(1);
  assert.equal(delivery.outcome, 'REJECTED'); assert.equal(delivery.code, 'PAGES_CREATE_HTTP_404');
  assert.equal(delivery.receipt, undefined); assert.equal(server.posts.length, 1); assert.equal(server.reads.length, 0);
  assert.equal(hasSealedPagesCreateRejectionEvidence(delivery), true);
  assert.equal(hasSealedPagesCreateRejectionEvidence(structuredClone(delivery)), false);
  for (const predicate of [hasSealedPagesRetryEvidence, hasSealedPagesTerminalEvidence, hasSealedPagesNoPostEvidence])
    assert.equal(predicate(delivery), false);
  const submitServer = fakeService({ createHttp: 404 });
  const result = await publishSealedPagesWithRecovery({ seal, predecessorSha256: old,
    submit: (_seal, ordinal) => submitServer.deploy(ordinal), readPublic: async () => old,
    revalidateWriter: async () => true, timeRemainingMs: () => MINIMUM_RECOVERY_WINDOW_MS, pause: async () => {} });
  assert.equal(result.kind, 'HOLD'); assert.equal(result.stage, 'SECOND_DEPLOYMENT');
  assert.equal(submitServer.posts.length, 2);
  for (const options of [{ createHttp: 403 }, { createHttp: 422 }, { createHttp: 500 }, { createThrows: true }]) {
    const other = fakeService(options), unknown = await other.deploy(1);
    assert.equal(unknown.outcome, 'UNKNOWN'); assert.equal(hasSealedPagesCreateRejectionEvidence(unknown), false);
    assert.equal(hasSealedPagesNoPostEvidence(unknown), false); assert.equal(other.posts.length, 1);
  }
});

test('the exact first CREATE 404 can retry the same sealed artifact once under the normal fences', async () => {
  const recovered = fakeService({ createHttp: count => count === 1 ? 404 : 200 });
  const run = (server, { visible = [old, old, old], fence = true, remaining = MINIMUM_RECOVERY_WINDOW_MS,
    cloneDelivery = false, targetSeal = seal } = {}) => publishSealedPagesWithRecovery({
      seal: targetSeal, predecessorSha256: old,
      submit: async (_seal, ordinal) => {
        const delivery = await server.deploy(ordinal);
        return cloneDelivery ? structuredClone(delivery) : delivery;
      },
      readPublic: async () => visible.shift(), revalidateWriter: async () => fence,
      timeRemainingMs: () => remaining, pause: async () => {},
    });
  const result = await run(recovered);
  assert.equal(result.kind, 'VERIFY_PUBLIC');
  assert.equal(result.attempts, 2);
  assert.equal(result.delivery.receipt.pageUrl, host);
  assert.deepEqual(recovered.posts.map(({ artifactId }) => artifactId), [seal.artifactId, seal.artifactId]);
  assert.deepEqual(recovered.intents.map(({ buildVersion, artifactDigestSha256, deliveryOrdinal }) =>
    [buildVersion, artifactDigestSha256, deliveryOrdinal]),
  [[seal.headSha, seal.artifactDigestSha256, 1], [seal.headSha, seal.artifactDigestSha256, 2]]);
  assert.notEqual(recovered.intents[0].clientIntentSha256, recovered.intents[1].clientIntentSha256);

  for (const options of [{ fence: false }, { remaining: MINIMUM_RECOVERY_WINDOW_MS - 1 },
    { cloneDelivery: true }, { targetSeal: { ...seal, targetPublicManifestSha256: '6'.repeat(64) } },
    { visible: [old, old, '9'.repeat(64)] }, { visible: [old, seal.targetPublicManifestSha256] }]) {
    const stopped = fakeService({ createHttp: count => count === 1 ? 404 : 200 });
    assert.equal((await run(stopped, options)).kind, 'HOLD');
    assert.equal(stopped.posts.length, 1);
  }
  const pending = fakeService({ createHttp: count => count === 1 ? 404 : 200,
    priorStatus: sent => sent === 0 ? 404 : 'deployment_queued' });
  assert.equal((await run(pending)).kind, 'HOLD');
  assert.equal(pending.posts.length, 1);
  const uncertain = fakeService({ createThrows: true, priorStatus: 404 });
  assert.equal((await run(uncertain)).kind, 'HOLD');
  assert.equal(uncertain.posts.length, 1);
});

test('ordinary publication checks same-manifest empty-response recovery before POST', async () => {
  const fs = await import('node:fs/promises'), { runInNewContext } = await import('node:vm');
  const path = await import('node:path');
  const { fetchBoundedPublicManifest } = await import('./lib/pages-generation-order.mjs');
  const { sha256CanonicalJson } = await import('./ravscore-operational-pages-recovery.mjs');
  const source = (await fs.readFile(new URL('./deploy-ordinary-pages-with-immediate-retry.mjs', import.meta.url), 'utf8')).replaceAll('\r\n', '\n');
  const readStart = source.indexOf('  let observations = 0;');
  const readEnd = source.indexOf('  const revalidateWriter', readStart);
  const createStart = source.indexOf('beforeCreate: async intent => {');
  const createEnd = source.indexOf('\n    },', createStart);
  const admit = source.slice(createStart + 'beforeCreate: '.length, createEnd) + '\n}';
  const program = source.slice(readStart, readEnd) + '(' + admit + ')({})';
  const previous = { datasetId: 'earlier-forecast' };
  const expected = JSON.stringify(previous);
  for (const { replies, published } of [
    { replies: [expected], published: true },
    { replies: ['', '', expected], published: true },
    { replies: ['', '', '{"datasetId":"different-forecast"}'], published: false },
    { replies: ['', '', '', ''], published: false },
  ]) {
    const requests = [], reservations = [];
    const server = fakeService({ admitCreate: () => runInNewContext(program, {
      URL, AbortSignal, assert,
      publicBase: 'https://ravradar.dk/', env: { GITHUB_RUN_ID: String(seal.runId) },
      fetchBoundedPublicManifest: (url, options) => fetchBoundedPublicManifest(url, {
        ...options, fetchImpl: async (target, request) => {
          assert(requests.length < replies.length);
          requests.push({ target: new URL(target), signal: request.signal });
          assert.equal(request.redirect, 'error');
          assert.equal(request.headers.Authorization, undefined);
          return new Response(replies[requests.length - 1]);
        },
      }),
      sha256CanonicalJson, predecessorSha256: sha256CanonicalJson(previous),
      timeRemainingMs: () => 35 * 60_000, hasOrdinaryPagesWriteBudget,
      deliveryOrdinal: 1, minimumPollMs: MINIMUM_ADAPTIVE_FIRST_PAGES_POLL_MS,
      completionReserveMs: ORDINARY_PAGES_FIRST_COMPLETION_RESERVE_MS,
      expectedSeal: seal, readHandoff: async () => seal, revalidateWriter: async () => true,
      path, receiptDir: 'synthetic-intent', runId: seal.runId,
      fs: { writeFile: async (...args) => reservations.push(args) },
    }), firstTerminal: 'succeed' });
    if (published) assert.equal((await server.deploy(1)).outcome, 'SUCCEEDED');
    else await assert.rejects(server.deploy(1));
    assert.equal(server.posts.length, Number(published));
    assert.equal(reservations.length, Number(published));
    assert.equal(requests.length, replies.length);
    for (const { target, signal } of requests) {
      assert.equal(target.origin, 'https://ravradar.dk');
      assert.equal(decodeURIComponent(target.pathname), '/data/live/manifest.json');
      assert.equal(signal, requests[0].signal);
    }
    if (replies.length > 1) assert.notEqual(requests[2].target.href, requests[0].target.href);
  }
});

test('the ordinary caller reserves a post-rejection write only after its fresh writer and budget checks', async () => {
  const fs = await import('node:fs/promises'), { runInNewContext } = await import('node:vm');
  const path = await import('node:path');
  const source = (await fs.readFile(new URL('./deploy-ordinary-pages-with-immediate-retry.mjs', import.meta.url), 'utf8')).replaceAll('\r\n', '\n');
  const start = source.indexOf('beforeCreate: async intent => {');
  const end = source.indexOf('\n    },', start);
  assert(start >= 0 && end > start);
  const program = '(' + source.slice(start + 'beforeCreate: '.length, end) + '\n})({})';
  const rejected = await fakeService({ createHttp: 404 }).deploy(1);
  for (const { overrides, admitted } of [
    { overrides: {}, admitted: true },
    { overrides: { deliveries: [structuredClone(rejected)] }, admitted: false },
    { overrides: { timeRemainingMs: () => MINIMUM_RECOVERY_WINDOW_MS }, admitted: false },
    { overrides: { revalidateWriter: async () => false }, admitted: false },
    { overrides: { readHandoff: async () => ({ ...seal, artifactDigestSha256: '6'.repeat(64) }) }, admitted: false },
  ]) {
    const reservations = [];
    assert.equal(await runInNewContext(program, { deliveryOrdinal: 2, deliveries: [rejected],
      predecessorSha256: old, readPublic: async () => old, revalidateWriter: async () => true,
      expectedSeal: seal, readHandoff: async () => seal, sha256CanonicalJson: JSON.stringify,
      timeRemainingMs: () => MINIMUM_RECOVERY_WINDOW_MS + 3 * 60_000, NORMAL_PAGES_COMPLETION_RESERVE_MS,
      MINIMUM_RECOVERY_WINDOW_MS, completionReserveMs: NORMAL_PAGES_COMPLETION_RESERVE_MS, minimumPollMs: 6 * 60_000,
      hasOrdinaryPagesWriteBudget, hasSealedPagesRetryEvidence, hasSealedPagesCreateRejectionEvidence,
      readJson: async () => assert.fail('A rejected CREATE has no status receipt to read'),
      path, receiptDir: 'synthetic-intent', runId: seal.runId,
      fs: { writeFile: async (...args) => reservations.push(args) }, ...overrides,
    }), admitted);
    assert.equal(reservations.length, Number(admitted));
    if (admitted) assert.equal(reservations[0][2].flag, 'wx');
  }
});

test('the actual CLI closure block accounts for every attempted transport and a fresh public predecessor', async () => {
  const fs = await import('node:fs/promises'), { runInNewContext } = await import('node:vm');
  const source = await fs.readFile(new URL('./deploy-ordinary-pages-with-immediate-retry.mjs', import.meta.url), 'utf8');
  const start = source.indexOf("    const closed = new Set(['deployment_failed'");
  const end = source.indexOf("    console.error('PAGES_RETRY_DIAGNOSTIC '", start);
  assert(start > 0 && end > start);
  const program = '(async () => {\n' + source.slice(start, end) + '\n})()';
  const failed = await fakeService({ firstTerminal: 'deployment_failed' }).deploy(1);
  const rejected = await fakeService({ createHttp: 404 }).deploy(1);
  const secondRejected = await fakeService({ createHttp: 404 }).deploy(2);
  const unknown = await fakeService({ createThrows: true }).deploy(2);
  for (const entry of [
    { deliveries: [rejected], expected: true },
    { deliveries: [failed, secondRejected], expected: true },
    { deliveries: [rejected, secondRejected], expected: true },
    { deliveries: [structuredClone(rejected)], expected: false },
    { deliveries: [failed, unknown], expected: false },
    { deliveries: [rejected], visible: seal.targetPublicManifestSha256, expected: false },
    { deliveries: [rejected], outcomes: [], count: 1, expected: false },
    { deliveries: [failed], outcomes: [failed, new Error('unknown second POST')], count: 2, expected: false },
    { deliveries: [], outcomes: [new Error('unknown POST')], count: 1, expected: false },
  ]) {
    const outputs = [];
    await runInNewContext(program, { deliveries: entry.deliveries,
      transportInvocations: entry.count ?? entry.deliveries.length,
      transportOutcomes: entry.outcomes ?? entry.deliveries,
      hasSealedPagesTerminalEvidence, hasSealedPagesCreateRejectionEvidence, assert,
      readPublic: async () => entry.visible ?? old, predecessorSha256: old,
      fs: { appendFile: async (...args) => outputs.push(args) }, env: { GITHUB_OUTPUT: 'synthetic-output' } });
    assert.equal(outputs.length, Number(entry.expected));
    if (entry.expected) assert.deepEqual(outputs[0], ['synthetic-output', 'closed_unpublished=true\n']);
  }
});
