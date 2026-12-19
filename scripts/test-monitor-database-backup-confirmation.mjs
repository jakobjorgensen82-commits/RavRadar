import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {inspectRecentBackupConfirmation} from './monitor-database-backup-confirmation.mjs';
import {dailyMeasurementDue} from './monitor-trip-storage-cadence.mjs';
import {collectOperationsUsageStatus,saveOperationsUsageStatus} from './collect-operations-usage-status.mjs';

const now = Date.parse('2026-11-27T06:37:00Z');
const past = hours => new Date(now - hours * 3_600_000).toISOString();
const head = 'd1d83b64b057d8540bbefe8b3142974c880f08ff';
const run = {
  id: 45932339037, run_attempt: 1, path: '.github/workflows/maintain-admin-document-history.yml',
  head_branch: 'main', head_sha: head, event: 'workflow_dispatch',
  repository: {id: 1306858343}, head_repository: {id: 1306858343},
  actor: {login: 'github-actions[bot]'}, status: 'completed', conclusion: 'success',
  created_at: past(50), updated_at: past(2),
};
const passed = (number, name, completed_at = past(49)) => ({
  number, name, completed_at, status: 'completed', conclusion: 'success',
});
const job = {
  name: 'Maintain one due private database backup after document history',
  run_id: run.id, run_attempt: 1, head_sha: head, status: 'completed', conclusion: 'success',
  completed_at: past(2),
  steps: [
    passed(5, 'Require the already qualified exact source before backup access'),
    passed(6, 'Reject missing backup source proof before private access'),
    passed(7, 'Plan one due database action in the original weather window'),
    passed(11, 'Database backup plan - current archive not due', past(48)),
  ],
};
function check({runs = [run], jobs = [job], runLimit = runs.length, fetchJobs} = {}) {
  return inspectRecentBackupConfirmation({now, fetchMetadata: async route => {
    if (route.includes('/workflows/')) {
      const endpoint = new URL(route, 'https://api.github.com');
      assert.match(endpoint.pathname, /\/workflows\/maintain-admin-document-history\.yml\/runs$/);
      assert.equal(endpoint.searchParams.get('branch'), 'main');
      assert.equal(endpoint.searchParams.get('created'), '>=' + past(52));
      return {total_count: runLimit, workflow_runs: runs};
    }
    assert.match(route, /\/runs\/45932339037\/attempts\/1\/jobs\?per_page=100$/);
    return fetchJobs ? fetchJobs() : {total_count: jobs.length, jobs};
  }});
}

test('a positive backup confirmation less than or exactly 48 hours old counts', async () => {
  assert.deepEqual(await check(), {status: 'BACKUP_CONFIRMATION_OBSERVED', runId: run.id, confirmedAt: past(48)});
});
test('an older confirmation, a closed window and a new capture awaiting restore are unconfirmed', async () => {
  const cases = [
    [{...job.steps[3], completed_at: past(48 + 1 / 60)}],
    [passed(10, 'Confirm backup stopped before private access')],
    [passed(9, 'Capture private Supabase database')],
    [passed(9, 'Restore and seal current private Supabase archive')],
    [passed(11, 'Database backup plan - rotation held')],
  ];
  for (const tail of cases) {
    assert.deepEqual(await check({jobs: [{...job, steps: [...job.steps.slice(0, 3), ...tail]}]}),
      {status: 'BACKUP_CONFIRMATION_UNOBSERVED', windowHours: 48});
  }
});
test('a rerun or owner-dispatched maintenance does not supply the normal marker', async () => {
  const expected = {status: 'BACKUP_CONFIRMATION_UNOBSERVED', windowHours: 48};
  assert.deepEqual(await check({runs: [{...run, run_attempt: 2}]}), expected);
  assert.deepEqual(await check({runs: [{...run, actor: {login: 'owner'}}]}), expected);
});
test('incomplete inventory, a mismatched attempt and missing admission are distinguishable from unconfirmed', async () => {
  await assert.rejects(check({runLimit: 2}), /INVENTORY_INCOMPLETE/);
  await assert.rejects(check({fetchJobs: () => { throw new Error('GITHUB_UNAVAILABLE'); }}), /GITHUB_UNAVAILABLE/);
  await assert.rejects(check({jobs: [{...job, run_id: 42}]}), /JOB_IDENTITY/);
  await assert.rejects(check({jobs: [{...job, steps: job.steps.slice(1)}]}), /PROOF_IDENTITY/);
  const futureProof = {...job.steps[3], completed_at: past(-1)};
  await assert.rejects(check({jobs: [{...job, steps: [...job.steps.slice(0, 3), futureProof]}]}),
    /PROOF_IDENTITY/);
});
test('the daily caller has read-only GitHub metadata access outside the weather and D1 jobs', () => {
  const text = fs.readFileSync(new URL('../.github/workflows/monitor-trip-storage.yml', import.meta.url), 'utf8');
  const observer = text.split(/^  monitor-database-backup-confirmation:\r?$/m).at(1)?.split(/^  operations-usage-status:\r?$/m)[0];
  assert.ok(observer);
  assert.doesNotMatch(text, /^  schedule:/m);
  assert.match(observer, /github\.event_name == 'workflow_run' && github\.event\.workflow_run\.workflow_id == 368678463/);
  assert.match(observer, /github\.event\.workflow_run\.head_repository\.full_name == github\.repository/);
  assert.match(observer, /github\.event\.workflow_run\.head_branch == 'main'/);
  assert.match(observer, /github\.event\.workflow_run\.event == 'workflow_dispatch' && github\.event\.workflow_run\.run_attempt == 1/);
  assert.match(observer, /github\.ref == 'refs\/heads\/main'/);
  assert.match(observer, /ref: \$\{\{ github\.sha \}\}\s+persist-credentials: false/);
  assert.match(observer, /permissions:\s+contents: read\s+actions: read/);
  assert.match(observer, /run: node scripts\/monitor-trip-storage-cadence\.mjs/);
  assert.match(observer, /if: steps\.cadence\.outputs\.due == 'true'\s+run: node scripts\/monitor-database-backup-confirmation\.mjs/);
  assert.doesNotMatch(observer, /secrets\.|: write|concurrency:|needs:|actions\/cache/);
  const usage = text.split(/^  operations-usage-status:\r?$/m).at(1);
  assert.match(usage, /needs: monitor-trip-storage/);
  assert.match(usage, /needs\.monitor-trip-storage\.outputs\.usage_due == 'true'/);
  assert.match(usage, /timeout-minutes: 2\s+continue-on-error: true/);
  assert.match(usage, /permissions:\s+contents: read\s+actions: read/);
  assert.doesNotMatch(usage, /: write|deploy-pages|actions\/cache|SUPABASE_ACCESS_TOKEN|CLOUDFLARE_AUDIT_API_TOKEN/);
  assert.match(usage, /SUPABASE_BILLING_READ_TOKEN/);
  assert.match(usage, /SUPABASE_BILLING_ORGANIZATION/);
  const probe = usage.split('Verify the dedicated account hook read credential on manual request').at(1);
  assert.match(probe, /if: github.event_name == 'workflow_dispatch'/);
  assert.match(probe, /SUPABASE_ACCOUNT_HOOK_READ_TOKEN/);
  assert.match(probe, /readFixedAccountActivityHookProjection/);
  assert.doesNotMatch(probe, /SUPABASE_SERVICE_ROLE_KEY|SUPABASE_ACCESS_TOKEN|CLOUDFLARE_USAGE_READ_TOKEN/);
  assert.match(usage, /CLOUDFLARE_USAGE_READ_TOKEN/);
});

const d1Slot = Date.parse('2026-12-02T06:37:00Z');
const d1Run = {...run, id: 46793760915, path: '.github/workflows/monitor-trip-storage.yml'};
const d1Audit = {
  ...passed(5, 'Check D1 capacity and six-day recovery points', '2026-12-02T06:37:05Z'),
  started_at: '2026-12-02T06:37:00Z',
};
const d1Job = {
  ...job, run_id: d1Run.id, name: 'Audit D1 capacity without reading trips', steps: [d1Audit],
  completed_at: '2026-12-02T06:37:06Z',
};

function checkDailyCadence({
  jobId = 'monitor-trip-storage', runs = [d1Run], jobs = [d1Job], runCount = runs.length,
  jobsByRun = new Map(),
} = {}) {
  return dailyMeasurementDue({
    jobId, now: Date.parse('2026-12-02T08:21:00Z'),
    currentRunId: d1Run.id + 2,
    fetchMetadata: async route => {
      if (route.includes('/workflows/')) {
        const endpoint = new URL(route, 'https://api.github.com');
        assert.match(endpoint.pathname, /\/workflows\/monitor-trip-storage\.yml\/runs$/);
        assert.equal(endpoint.searchParams.get('branch'), 'main');
        assert.equal(endpoint.searchParams.get('status'), 'completed');
        assert.equal(endpoint.searchParams.get('created'), '>=2026-12-02T00:00:00.000Z');
        return {total_count: runCount, workflow_runs: runs};
      }
      const requestRun = route.match(/\/runs\/(\d+)\/attempts\/1\/jobs\?per_page=100$/);
      assert.ok(requestRun);
      const selectedJobs = jobsByRun.get(Number(requestRun[1])) ?? jobs;
      return {total_count: selectedJobs.length, jobs: selectedJobs};
    },
  });
}

test('the first ordinary weather tick after the daily threshold runs a missing measurement', async () => {
  assert.equal(await dailyMeasurementDue({
    jobId: 'monitor-trip-storage', now: d1Slot - 1, currentRunId: 46793760916,
    fetchMetadata: () => assert.fail('API used before slot'),
  }), false);
  assert.equal(await checkDailyCadence({runs: []}), true);
  assert.equal(await checkDailyCadence({jobs: [job]}), true);
  const oldCapacityOnly = {...d1Audit, name: 'Check aggregate and largest-shard headroom'};
  assert.equal(await checkDailyCadence({jobs: [{...d1Job, steps: [oldCapacityOnly]}]}), true);
  const missingRecoveryPoint = {...d1Audit, conclusion: 'failure'};
  assert.equal(await checkDailyCadence({jobs: [{...d1Job, conclusion: 'failure', steps: [missingRecoveryPoint]}]}), true);
  assert.equal(await checkDailyCadence({jobs: [{...d1Job, steps: [{...d1Audit, conclusion: 'skipped'}]}]}), true);
  const earlyAudit = {...d1Audit, started_at: '2026-12-02T02:16:33Z', completed_at: '2026-12-02T02:16:38Z'};
  assert.equal(await checkDailyCadence({jobs: [{...d1Job, steps: [earlyAudit]}]}), true);
});

test('completed full D1 recovery-point measurements count as daily proof', async () => {
  for (const event of ['schedule', 'workflow_dispatch', 'workflow_run']) {
    assert.equal(await checkDailyCadence({runs: [{...d1Run, event}]}), false);
  }
  await assert.rejects(checkDailyCadence({runCount: 2}), /INVENTORY_INCOMPLETE/);
  await assert.rejects(checkDailyCadence({jobs: [{...d1Job, run_id: d1Run.id + 1}]}), /JOB_IDENTITY/);
  await assert.rejects(checkDailyCadence({jobs: [{...d1Job, completed_at: d1Audit.started_at}]}), /STEP_TIME/);
});

test('a later failed D1 measurement invalidates an earlier positive receipt', async () => {
  const laterRun = {...d1Run, id: d1Run.id + 1, event: 'workflow_dispatch'};
  const laterAudit = {...d1Audit, started_at: '2026-12-02T07:15:00Z', completed_at: '2026-12-02T07:15:05Z'};
  const laterJob = {...d1Job, run_id: laterRun.id, completed_at: '2026-12-02T07:15:06Z'};
  const failedLater = {...laterJob, conclusion: 'failure', steps: [{...laterAudit, conclusion: 'failure'}]};
  const positiveLater = {...laterJob, steps: [laterAudit]};
  for (const runs of [[d1Run, laterRun], [laterRun, d1Run]]) {
    assert.equal(await checkDailyCadence({runs, jobsByRun: new Map([[laterRun.id, [failedLater]]])}), true);
    assert.equal(await checkDailyCadence({
      runs, jobs: [{...d1Job, conclusion: 'failure', steps: [{...d1Audit, conclusion: 'failure'}]}],
      jobsByRun: new Map([[laterRun.id, [positiveLater]]]),
    }), false);
  }
});

test('completed historical schedules and current starts count as backup proof', async () => {
  const jobId = 'monitor-database-backup-confirmation';
  const step = {...d1Audit, name: 'Require a recent positive backup confirmation from GitHub'};
  const observer = {...d1Job, name: 'Check recent database backup confirmation', steps: [step]};

  assert.equal(await checkDailyCadence({jobId, jobs: [d1Job]}), true);
  assert.equal(await checkDailyCadence({jobs: [observer]}), true);
  for (const event of ['schedule', 'workflow_run']) {
    assert.equal(await checkDailyCadence({jobId, runs: [{...d1Run, event}], jobs: [observer]}), false);
  }
  assert.equal(await checkDailyCadence({jobId, jobs: [{...observer, conclusion: 'failure'}]}), true);
});

test('the external trigger uses trusted source and passes Cloudflare access only to the measurement', () => {
  const text = fs.readFileSync(new URL('../.github/workflows/monitor-trip-storage.yml', import.meta.url), 'utf8');
  const d1 = text.split(/^  monitor-database-backup-confirmation:\r?$/m)[0];
  assert.match(d1, /workflow_run:\s+workflows: \["Guard external RavRadar weather cadence"\]\s+types: \[completed\]\s+branches: \[main\]/);
  assert.match(d1, /group: ravradar-trip-storage-monitor\s+queue: max\s+cancel-in-progress: false/);
  assert.match(d1, /github\.repository == 'jakobjorgensen82-commits\/RavRadar' && github\.ref == 'refs\/heads\/main' &&\s+\(github\.event_name != 'workflow_run' \|\|/);
  assert.match(d1, /github\.event\.workflow_run\.workflow_id == 368678463/);
  assert.match(d1, /github\.event\.workflow_run\.head_repository\.full_name == github\.repository/);
  assert.match(d1, /ref: \$\{\{ github\.sha \}\}\s+persist-credentials: false/);
  assert.doesNotMatch(d1, /workflow_run\.head_sha|download-artifact|actions\/cache|: write/);
  assert.match(d1, /id: cadence[\s\S]+GITHUB_TOKEN:[^\r\n]+\s+- name: Check D1 capacity and six-day recovery points\s+if: github\.event_name == 'workflow_dispatch' \|\| steps\.cadence\.outputs\.due == 'true'\s+run: node scripts\/audit-cloudflare-trip-storage\.mjs --require-recovery-points/);
  assert.match(d1, /CLOUDFLARE_AUDIT_API_TOKEN/g);
});

// The optional overview uses only dedicated metadata and a single private row.
// A provider outage must remain an explicit missing measurement.
test('operations usage records measured providers and isolates unavailable meters', async () => {
  const env = { GITHUB_TOKEN: 'synthetic', CLOUDFLARE_ACCOUNT_ID: 'a'.repeat(32),
    CLOUDFLARE_USAGE_READ_TOKEN: 'synthetic', SUPABASE_BILLING_READ_TOKEN: 'synthetic', SUPABASE_BILLING_ORGANIZATION: 'synthetic-org',
    OPERATIONS_D1_COUNT:'10',OPERATIONS_D1_TOTAL_BYTES:'1000000',OPERATIONS_D1_LARGEST_BYTES:'200000' };
  const date = new Date('2026-12-19T08:40:00Z');
  const fetchImpl = async (url, options) => {
    const u = new URL(url);
    assert.equal(options.redirect, 'error');
    if (u.hostname === 'api.github.com') return Response.json({full_name:'jakobjorgensen82-commits/RavRadar',active_caches_size_in_bytes:5_000_000_000});
    if (u.hostname === 'api.cloudflare.com') {
        assert.equal(options.method,'POST');
      const query=JSON.parse(options.body).query;
      if (query.includes('d1AnalyticsAdaptiveGroups')) return Response.json({data:{viewer:{accounts:[{d1AnalyticsAdaptiveGroups:[{sum:{rowsRead:12,rowsWritten:3}}]}]}}});
      if (query.includes('r2OperationsAdaptiveGroups')) return Response.json({data:{viewer:{accounts:[{r2OperationsAdaptiveGroups:[{dimensions:{actionType:'PutObject'},sum:{requests:3}},{dimensions:{actionType:'GetObject'},sum:{requests:5}},{dimensions:{actionType:'DeleteObject'},sum:{requests:7}},{dimensions:{actionType:'GetBucketSippyConfiguration'},sum:{requests:2}}]}]}}});
      return Response.json({errors:[{message:'synthetic unavailable'}]});
    }
    if (u.pathname.endsWith('/usage-meter-catalog')) {
      assert.equal(options.headers.Authorization,undefined);
      return Response.json({data:[{id:'egress',attributes:{display_divisor:1_000_000_000,display_unit:'GB',display_aggregation:'sum'}},{id:'logs_ingested',attributes:{display_divisor:1_000_000_000,display_unit:'GB',display_aggregation:'sum'}}]});
    }
    assert(u.pathname.startsWith('/v2/organizations/synthetic-org/'));
    assert.equal(options.headers.Authorization,'Bearer synthetic');
    if (u.pathname.endsWith('/billing/subscription')) return Response.json({data:{id:'synthetic-org',type:'billing_subscription',attributes:{plan:{id:'free'},billing_cycle:{start:'2026-12-01T00:00:00Z',end:'2027-01-01T00:00:00Z'},rates:[{meter:'egress',variant:'uncached',included:{quantity:5_000_000_000,scope:'organization'}}]}}});
    if (u.pathname.endsWith('/usage/meters/egress')) return Response.json({data:{id:'egress',attributes:{aggregation:'sum',summary:{variants:[{variant:'uncached',quantity:1_000_000_000}]}}}});
    if (u.pathname.endsWith('/usage/meters/logs_ingested')) return Response.json({data:{id:'logs_ingested',attributes:{aggregation:'sum',summary:{quantity:80000000}}}});
    throw new Error('unexpected network request');
  };
  const report=await collectOperationsUsageStatus({fetchImpl,env,now:date});
  const rows=Object.fromEntries(report.items.map(row=>[row.id,row]));
  assert.equal(rows['github-cache'].value,5);
  assert.equal(rows['cf-d1-count'].value,10);
  assert.equal(rows['cf-d1-read'].value,12);
  assert.equal(rows['cf-d1-read'].status,'estimate');
  assert.equal(rows['cf-workers'].value,null);
  assert.equal(rows['cf-r2-a'].value,5);
  assert.equal(rows['cf-r2-b'].value,7);
  assert.match(rows['cf-r2-a'].detail,/øvre grænse/);
  assert.equal(rows['supabase-plan'].value,'Free');
  assert.equal(rows['supabase-egress-uncached'].value,1);
  assert.equal(rows['supabase-egress-uncached'].limit,5);
  assert.equal(rows['supabase-egress-cached'].status,'unavailable');
  assert.equal(rows['supabase-log-ingestion'].value,0.08);
  assert.equal(rows['supabase-log-ingestion'].limit,1);
  assert.equal(report.items.length,22);
  assert.equal(rows.resend.status,'unavailable');
  assert.doesNotMatch(JSON.stringify(report),/synthetic-org|synthetic unavailable|Authorization/);
  const oldCredentials = { CLOUDFLARE_ACCOUNT_ID: 'a'.repeat(32), CLOUDFLARE_AUDIT_API_TOKEN: 'old-audit', SUPABASE_ACCESS_TOKEN: 'old-deploy' };
  let requests = 0;
  const unavailableReport = await collectOperationsUsageStatus({env:oldCredentials,now:date,fetchImpl:async()=>{requests++;throw Error('unexpected provider call');}});
  assert.equal(requests,0);
  assert(unavailableReport.items.filter(row=>row.id.startsWith('supabase-')).every(row=>row.status==='unavailable'));
  const deniedReport = await collectOperationsUsageStatus({env,now:date,fetchImpl:async(url,options)=>{
    if (new URL(url).pathname.endsWith('/billing/subscription')) {
      return Response.json({missing_permissions:['billing_read'],message:'synthetic private error'},{status:403});
    }
    return fetchImpl(url,options);
  }});
  const deniedPlan = deniedReport.items.find(row=>row.id==='supabase-plan');
  assert.equal(deniedPlan.status,'unavailable');
  assert.match(deniedPlan.detail,/HTTP 403.*læsetilladelsen/);
  assert.doesNotMatch(JSON.stringify(deniedReport),/synthetic private error/);
});

test('operations snapshot never writes other documents or deletes other history', async () => {
  const date=new Date('2026-12-19T08:40:00Z');
  const env={SUPABASE_URL:'https://afqhhdrkjfjtpadntdzo.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'sb_secret_synthetic'};
  const calls=[];
  const fetchImpl=async(url,options)=>{
    const u=new URL(url); calls.push({u,method:options.method??'GET',body:options.body});
    assert.equal(u.origin,env.SUPABASE_URL);
    assert.equal(options.headers.apikey,env.SUPABASE_SERVICE_ROLE_KEY);
    assert.equal(options.headers.Authorization,undefined);
    if (!options.method) {
      const previous=calls.find(call=>call.method==='POST');
      return Response.json(previous?[{payload:JSON.parse(previous.body).payload}]:[]);
    }
    return new Response(null,{status:204});
  };
  assert.equal(await saveOperationsUsageStatus({fetchImpl,env,now:date}),'STORED');
  assert.deepEqual(calls.map(call=>call.method),['GET','POST','GET','DELETE']);
  assert.equal(calls[0].u.searchParams.get('document_key'),'eq.operations-usage-status');
  assert.equal(JSON.parse(calls[1].body).document_key,'operations-usage-status');
  assert.equal(calls[3].u.pathname,'/rest/v1/admin_document_versions');
  assert.equal(calls[3].u.searchParams.get('document_key'),'eq.operations-usage-status');
  assert.equal(calls[3].u.searchParams.get('created_at'),'lt.2026-12-11T08:40:00.000Z');
  assert.equal(await saveOperationsUsageStatus({fetchImpl:async()=>Response.json([{payload:JSON.parse(calls[1].body).payload}]),env,now:date}),'ALREADY_MEASURED');
  let writes = 0;
  let readback = JSON.parse(calls[1].body).payload;
  const retryEnv = {...env,GITHUB_EVENT_NAME:'workflow_dispatch',SUPABASE_BILLING_READ_TOKEN:'synthetic',SUPABASE_BILLING_ORGANIZATION:'synthetic-org'};
  assert.equal(await saveOperationsUsageStatus({env:retryEnv,now:date,fetchImpl:async(url,options)=>{
    const u = new URL(url);
    if (u.hostname==='api.supabase.com') return Response.json({message:'Not enabled'},{status:403});
    if (options.method==='POST') {writes++;readback=JSON.parse(options.body).payload;return new Response(null,{status:204});}
    if (options.method==='DELETE') return new Response(null,{status:204});
    return Response.json([{payload:readback}]);
  }}),'STORED');
  assert.equal(writes,1);
  assert.match(readback.items.find(row=>row.id==='supabase-plan').detail,/ikke er aktiveret/);
});
