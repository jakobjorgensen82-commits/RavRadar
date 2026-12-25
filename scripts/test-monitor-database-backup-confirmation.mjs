import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {inspectRecentBackupConfirmation} from './monitor-database-backup-confirmation.mjs';
import {dailyMeasurementDue} from './monitor-trip-storage-cadence.mjs';
import {collectOperationsUsageStatus,saveOperationsUsageStatus,summarizeStorageTrend,newUsageThresholds} from './collect-operations-usage-status.mjs';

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
  assert.match(usage, /SUPABASE_USAGE_ANALYTICS_READ_TOKEN: \$\{\{ secrets\.SUPABASE_USAGE_ANALYTICS_READ_TOKEN \}\}/);
  assert.match(usage, /SUPABASE_BILLING_ORGANIZATION/);
  const probe = usage.split('Verify the dedicated account hook read credential on manual request').at(1);
  assert.match(probe, /if: github.event_name == 'workflow_dispatch'/);
  assert.match(probe, /SUPABASE_ACCOUNT_HOOK_READ_TOKEN/);
  assert.match(probe, /readFixedAccountActivityHookProjection/);
  assert.doesNotMatch(probe, /SUPABASE_SERVICE_ROLE_KEY|SUPABASE_ACCESS_TOKEN|CLOUDFLARE_USAGE_READ_TOKEN|SUPABASE_USAGE_ANALYTICS_READ_TOKEN/);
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
  assert.equal(report.items.length,24);
  assert.equal(rows['github-pages'].status,'unavailable');
  assert.equal(rows['github-pages-artifacts'].status,'unavailable');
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

test('a denied subscription does not hide independently readable usage meters or invent a billing period', async () => {
  const env = {SUPABASE_BILLING_READ_TOKEN:'synthetic',SUPABASE_BILLING_ORGANIZATION:'synthetic-org'};
  const now = new Date('2026-12-25T08:40:00Z');
  const catalog = [{id:'egress',attributes:{display_divisor:1_000_000_000,display_unit:'GB',display_aggregation:'sum'}},
    {id:'database_size',attributes:{display_divisor:1_000_000_000,display_unit:'GB',display_aggregation:'last'}},
    {id:'storage_size',attributes:{display_divisor:1_000_000_000,display_unit:'GB',display_aggregation:'last'}},
    {id:'logs_ingested',attributes:{display_divisor:1_000_000_000,display_unit:'GB',display_aggregation:'sum'}}];
  const calls = [];
  const fetchImpl = async (url,options) => {
    const u = new URL(url);
    assert.equal(u.origin,'https://api.supabase.com');
    assert.equal(options.method,undefined);
    assert.equal(options.redirect,'error');
    if (u.pathname.endsWith('/usage-meter-catalog')) return Response.json({data:catalog});
    assert.equal(options.headers.Authorization,'Bearer synthetic');
    if (u.pathname.endsWith('/billing/subscription')) return Response.json({message:'Not enabled'},{status:403});
    const meter = u.pathname.split('/').at(-1);
    calls.push(meter);
    assert.equal(u.searchParams.get('start_at'),'2026-11-24T08:40:00Z');
    assert.equal(u.searchParams.get('end_at'),'2026-12-25T08:40:00Z');
    if (meter === 'egress') return Response.json({data:{id:'egress',attributes:{aggregation:'sum',summary:{variants:[{variant:'uncached',quantity:1_000_000_000}]}}}});
    if (meter === 'database_size') {
      assert.equal(u.searchParams.get('project_refs'),'afqhhdrkjfjtpadntdzo');
      return Response.json({data:{id:meter,attributes:{aggregation:'last',summary:{quantity:120_000_000}}}});
    }
    if (meter === 'storage_size') return Response.json({data:{id:meter,attributes:{aggregation:'last',summary:{quantity:199_000_000}}}});
    return Response.json({message:'Private provider error'},{status:403});
  };
  const report = await collectOperationsUsageStatus({env,now,fetchImpl});
  const rows = Object.fromEntries(report.items.map(row => [row.id,row]));
  assert.equal(rows['supabase-plan'].status,'unavailable');
  assert.equal(rows['supabase-egress-uncached'].value,1);
  assert.equal(rows['supabase-egress-uncached'].limit,null);
  assert.match(rows['supabase-egress-uncached'].detail,/31 døgn.*afregningsperiode kunne ikke bekræftes/);
  assert.equal(rows['supabase-database'].value,0.12);
  assert.equal(rows['supabase-database'].limit,0.5);
  assert.match(rows['supabase-database'].detail,/Senest rapporterede størrelse.*Free-planens reference/);
  assert.equal(rows['supabase-storage'].value,0.199);
  assert.equal(rows['supabase-egress-cached'].status,'unavailable');
  assert.equal(rows['supabase-log-ingestion'].status,'unavailable');
  assert.equal(report.items.length,24);
  assert.equal(calls.length,5);
  assert.doesNotMatch(JSON.stringify(report),/Private provider error|synthetic-org|Authorization/);
});

test('independent Supabase meter checks are bounded and avoid permission or rate-limit retries', async () => {
  const env = {SUPABASE_BILLING_READ_TOKEN:'synthetic',SUPABASE_BILLING_ORGANIZATION:'synthetic-org'};
  const now = new Date('2026-12-25T08:40:00Z');
  const catalog = ['egress','database_size','storage_size','logs_ingested'].map(id=>({id,attributes:{display_divisor:1_000_000_000,display_unit:'GB',display_aggregation:id.endsWith('size')?'last':'sum'}}));
  for (const [status,body,expectedProbes] of [[403,{message:'Forbidden'},2],[403,{missing_permissions:['billing_read']},0],[429,{message:'Retry later'},0],[401,{message:'Unauthorized'},0]]) {
    let probes = 0;
    const report = await collectOperationsUsageStatus({env,now,fetchImpl:async(url)=>{
      const u = new URL(url);
      if (u.pathname.endsWith('/usage-meter-catalog')) return Response.json({data:catalog});
      if (u.pathname.endsWith('/billing/subscription')) return Response.json(body,{status});
      assert.match(u.pathname,/\/usage\/meters\/(egress|database_size)$/);
      probes++;
      return Response.json({message:'Forbidden'},{status:403});
    }});
    assert.equal(probes,expectedProbes);
    assert(report.items.filter(row=>row.id.startsWith('supabase-')).every(row=>row.status==='unavailable'));
    if (expectedProbes) assert.match(report.items.find(row=>row.id==='supabase-plan').detail,/Særskilte måleropslag kunne heller ikke bekræftes/);
  }
});

test('the separate analytics reader confirms the actual organization plan and meters without inventing a cycle', async () => {
  const env={SUPABASE_BILLING_READ_TOKEN:'billing-test',SUPABASE_USAGE_ANALYTICS_READ_TOKEN:'analytics-test',SUPABASE_BILLING_ORGANIZATION:'synthetic-org'};
  const now=new Date('2026-12-25T08:40:00Z');
  const catalog=['egress','database_size','storage_size'].map(id=>({id,attributes:{display_divisor:1_000_000_000,display_unit:'GB',display_aggregation:id.endsWith('size')?'last':'sum'}}));
  for(const plan of ['free','pro']){
    const calls=[];
    const report=await collectOperationsUsageStatus({env,now,fetchImpl:async(url,options)=>{
      const request=new URL(url);calls.push(request.pathname);
      assert.equal(request.origin,'https://api.supabase.com');
      assert.equal(options.method,undefined);
      if(request.pathname.endsWith('/usage-meter-catalog'))return Response.json({data:catalog});
      if(request.pathname.endsWith('/billing/subscription')){
        assert.equal(options.headers.Authorization,'Bearer billing-test');
        return Response.json({missing_permissions:['billing_read']},{status:403});
      }
      assert.equal(options.headers.Authorization,'Bearer analytics-test');
      if(request.pathname==='/v1/organizations/synthetic-org')return Response.json({id:'synthetic-org',plan,name:'private organization label'});
      const meter=request.pathname.split('/').at(-1);
      assert.equal(request.searchParams.get('start_at'),'2026-11-24T08:40:00Z');
      if(meter==='database_size')assert.equal(request.searchParams.get('project_refs'),'afqhhdrkjfjtpadntdzo');
      return Response.json({data:{id:meter,attributes:{aggregation:meter==='egress'?'sum':'last',summary:meter==='egress'?{variants:[{variant:request.searchParams.get('variants'),quantity:250_000_000}]}:{quantity:120_000_000}}}});
    }});
    const rows=Object.fromEntries(report.items.map(row=>[row.id,row]));
    assert.equal(rows['supabase-plan'].value,plan==='free'?'Free':'PRO – kontrollér abonnementet');
    assert.equal(rows['supabase-plan'].status,'measured');
    assert.equal(rows['supabase-egress-uncached'].value,.25);
    assert.equal(rows['supabase-egress-uncached'].limit,null);
    assert.equal(rows['supabase-database'].limit,plan==='free'?.5:null);
    assert.match(rows['supabase-egress-uncached'].detail,/afregningsperioden kunne ikke bekræftes/);
    assert.equal(calls.filter(route=>route.startsWith('/v1/organizations/')).length,1);
    assert.doesNotMatch(JSON.stringify(report),/billing-test|analytics-test|private organization label|synthetic-org/);
  }
});

test('the alternative key preserves the verified plan even if Alpha meters are denied and does not expand after invalid identity', async () => {
  const env={SUPABASE_USAGE_ANALYTICS_READ_TOKEN:'analytics-test',SUPABASE_BILLING_ORGANIZATION:'synthetic-org'};
  const now=new Date('2026-12-25T08:40:00Z');
  const catalog=['egress','database_size','storage_size'].map(id=>({id,attributes:{display_divisor:1_000_000_000,display_unit:'GB',display_aggregation:id.endsWith('size')?'last':'sum'}}));
  for(const id of ['synthetic-org','wrong-org']){
    const meters=[];
    const report=await collectOperationsUsageStatus({env,now,fetchImpl:async(url,options)=>{
      const request=new URL(url);
      if(request.pathname.endsWith('/usage-meter-catalog'))return Response.json({data:catalog});
      assert.equal(options.headers.Authorization,'Bearer analytics-test');
      if(request.pathname==='/v1/organizations/synthetic-org')return Response.json({id,plan:'free'});
      meters.push(request.pathname.split('/').at(-1));
      return Response.json({message:'Not enabled'},{status:403});
    }});
    const plan=report.items.find(row=>row.id==='supabase-plan');
    assert.equal(plan.status,id==='synthetic-org'?'measured':'unavailable');
    assert.deepEqual(meters,id==='synthetic-org'?['egress','database_size']:[]);
    assert(report.items.filter(row=>row.id.startsWith('supabase-')&&row.id!=='supabase-plan').every(row=>row.status==='unavailable'));
  }
});

test('one successful probe does not justify additional calls after the other probe hits a limit or missing permission', async () => {
  const env = {SUPABASE_BILLING_READ_TOKEN:'synthetic',SUPABASE_BILLING_ORGANIZATION:'synthetic-org'};
  const now = new Date('2026-12-25T08:40:00Z');
  const catalog = ['egress','database_size','storage_size','logs_ingested'].map(id=>({id,attributes:{display_divisor:1_000_000_000,display_unit:'GB',display_aggregation:id.endsWith('size')?'last':'sum'}}));
  for (const [status,body] of [[401,{message:'Unauthorized'}],[429,{message:'Retry later'}],[403,{missing_permissions:['billing_read']}],[403,{missing_permissions:['other']}]] ) {
    const probes = [];
    const report = await collectOperationsUsageStatus({env,now,fetchImpl:async(url)=>{
      const u = new URL(url);
      if (u.pathname.endsWith('/usage-meter-catalog')) return Response.json({data:catalog});
      if (u.pathname.endsWith('/billing/subscription')) return Response.json({message:'Forbidden'},{status:403});
      const meter = u.pathname.split('/').at(-1);
      probes.push(meter);
      if (meter === 'egress') return Response.json({data:{id:meter,attributes:{aggregation:'sum',summary:{variants:[{variant:'uncached',quantity:1_000_000_000}]}}}});
      assert.equal(meter,'database_size');
      return Response.json(body,{status});
    }});
    assert.deepEqual(probes.sort(),['database_size','egress']);
    const rows = Object.fromEntries(report.items.map(row=>[row.id,row]));
    assert.equal(rows['supabase-egress-uncached'].value,1);
    assert.equal(rows['supabase-database'].status,'unavailable');
    assert.equal(rows['supabase-storage'].status,'unavailable');
    assert.match(rows['supabase-plan'].detail,/Yderligere måleropslag blev undladt/);
    assert(rows['supabase-plan'].detail.length<=300);
  }
});

const logHost = 'productionresultssa15.blob.core.windows.net';
const footprint = '2026-11-27T03:37:00.2345678Z Pages artifact footprint: uncompressed_regular_file_bytes=768370000; regular_files=4032.';
function pagesFixture() {
  const weather = {...run, path: '.github/workflows/run-current-weather-once.yml', run_number: 561};
  const build = {...job, id: 2, name: 'Build and prepare weather production through reusable workflow / build-and-prepare',
    steps: [passed(2, 'Update central weather cache', past(4)),
      {...passed(3, 'Audit the complete Pages artifact for private runtime material', past(3)), started_at: past(3 + 1/60)}]};
  const jobs = [
    {...job, id: 1, name: 'Lock one normal run to exact current main and UTC hour',
      steps: [passed(1, 'Identify the default scheduled weather caller', past(5))]},
    build,
    {...job, id: 3, name: 'Require a verified current-weather deployment',
      steps: [passed(4, 'Summarize and require the complete normal production path', past(2))]},
  ];
  const artifact = {id: 14, name: 'github-pages', size_in_bytes: 199_900_000, expired: false,
    expires_at: past(-24), workflow_run: {repository_id: run.repository.id}};
  const state = {
    runs: [weather], jobs, build, calls: [],
    inventory: {total_count: 3, artifacts: [artifact, {...artifact,id:15}, {...artifact,id:16,expired:true,expires_at:past(1)}]},
    location: 'https://' + logHost + '/log?sig=private-signature',
    log: 'private-log-content\r\n' + footprint + '\r\n',
  };
  const repo = 'jakobjorgensen82-commits/RavRadar';
  const fetchImpl = async (url, options) => {
    const route = url.replace('https://api.github.com/repos/' + repo + '/actions/', '');
    state.calls.push({route, options});
    let response;
    if (route === 'cache/usage') return Response.json({full_name: repo, active_caches_size_in_bytes: 5_000_000_000});
    if (route === 'artifacts?name=github-pages&per_page=100') response = Response.json(state.inventory);
    else if (route === 'workflows/run-current-weather-once.yml/runs?branch=main&event=workflow_dispatch&status=success&per_page=5') {
      response = Response.json({total_count: state.runs.length, workflow_runs: state.runs});
    } else if (route === 'runs/' + run.id + '/attempts/1/jobs?per_page=100') {
      response = Response.json({total_count: state.jobCount ?? jobs.length, jobs});
    } else if (route === 'runs/' + (run.id+1) + '/attempts/1/jobs?per_page=100') {
      const saved = structuredClone(jobs);
      for (const entry of saved) entry.run_id++;
      saved[1].id = 4;
      saved[1].steps[0].conclusion = 'skipped';
      response = Response.json({total_count: saved.length, jobs:saved});
    } else if (route === 'jobs/2/logs') {
      response = state.location ? new Response(null, {status:302, headers:{location:state.location}}) : new Response(state.log);
    } else if (url === state.location) {
      const bytes = Buffer.from(state.log);
      const start = Math.max(0,bytes.length-1024*1024);
      const range = start + '-' + (bytes.length-1);
      if (options.method === 'HEAD') response = state.head ?? new Response(null,{headers:{'content-length':String(bytes.length)}});
      else response = state.blob ?? new Response(bytes.subarray(start),{status:206,headers:{
        'content-range':'bytes ' + range + '/' + bytes.length}});
    } else throw Error('unexpected network request');
    return Object.defineProperty(response, 'url', {value:url});
  };
  state.read = async () => {
    const result = await collectOperationsUsageStatus({fetchImpl, now:new Date(now),env:{GITHUB_TOKEN:'private-token'}});
    assert.doesNotMatch(JSON.stringify(result), /private-token|private-log-content|private-signature|blob\.core|Authorization/);
    assert(result.items.every(row=>row.detail.length<=300));
    const rows = Object.fromEntries(result.items.map(row=>[row.id,row]));
    assert.equal(rows['github-cache'].value,5);
    return {pages:rows['github-pages'], artifacts:rows['github-pages-artifacts']};
  };
  return state;
}

test('ordinary weather footprint and active Pages inventory remain distinct and bound to the measured build', async () => {
  const state = pagesFixture();
  state.runs.push({...state.runs[0],id:run.id+1,run_number:562});
  const {pages, artifacts} = await state.read();
  assert.equal(pages.status, 'measured');
  assert.deepEqual([pages.value,pages.limit,pages.unit], [768.37,1000,'MB']);
  assert.match(pages.detail,/231,63 MB tilbage.*#561.*04[.:]37 dansk tid.*offentlige pakke kan have ændret sig/);
  assert.doesNotMatch(pages.detail,/Advarsel/);
  assert.equal(pages.url,'https://github.com/jakobjorgensen82-commits/RavRadar/actions/runs/' + run.id + '/job/2');
  assert.deepEqual([artifacts.value,artifacts.limit,artifacts.status], [399.8,null,'measured']);
  assert.match(artifacts.detail,/Antal gemte udgivelsespakker: 2.*adskilt fra vejrcachen/);
  const calls = state.calls.filter(call=>call.route!=='cache/usage' && !call.route.startsWith('artifacts?'));
  assert.equal(calls.length,6);
  assert.match(calls[1].route, new RegExp('^runs/' + (run.id+1) + '/'));
  for (const {route, options} of calls) {
    assert.equal(options.method, options === calls[4].options ? 'HEAD' : 'GET');
    assert.equal(options.signal, calls[0].options.signal);
    assert(options.signal instanceof AbortSignal);
    assert.equal(options.redirect, route.endsWith('/logs') ? 'manual' : 'error');
    assert.equal(options.credentials, 'omit');
    if (route === state.location) assert.deepEqual(options.headers, options.method === 'HEAD'
      ? undefined : {Range:'bytes=0-' + (Buffer.byteLength(state.log)-1)});
    else assert.equal(options.headers.Authorization, 'Bearer private-token');
  }
});

test('the 850 MB warning uses exact bytes even when rounding the displayed measurement', async () => {
  for (const bytes of [849999999,850000000,1000000000]) {
    const state = pagesFixture();
    state.location = null;
    state.log = footprint.replace('768370000',String(bytes));
    const {pages} = await state.read();
    assert.equal(pages.value,bytes / 1e6);
    assert.equal(pages.detail.includes('Advarsel'),bytes>=850000000);
    if (bytes===1000000000) assert.match(pages.detail,/ 0 MB tilbage/);
  }
});

test('incomplete or mismatched run, build, audit or verification prevents a log request', async () => {
  for (const change of [
    s=>s.runs[0].head_repository={id:42}, s=>s.runs[0].run_attempt=2, s=>s.runs[0].head_branch='other',
    s=>s.jobCount=4, s=>s.build.head_sha='0'.repeat(40), s=>s.build.run_attempt=2, s=>s.build.run_id++,
    s=>s.jobs[0].steps[0].conclusion='skipped', s=>s.build.steps[0].conclusion='skipped',
    s=>s.build.steps[1].conclusion='failure', s=>s.build.steps.push(s.build.steps[1]),
    s=>s.jobs[2].steps[0].conclusion='skipped', s=>s.jobs[2].conclusion='failure',
    s=>s.build.steps[0].completed_at=past(1), s=>s.jobs[2].steps[0].completed_at=past(-1),
  ]) {
    const state = pagesFixture();
    change(state);
    const {pages,artifacts} = await state.read();
    assert.equal(pages.status,'unavailable');
    assert.equal(artifacts.status,'measured');
    assert(!state.calls.some(call=>call.route.endsWith('/logs')));
  }
});

test('only the final MiB of a large build log is requested and the returned range must agree', async () => {
  const state = pagesFixture();
  state.log = 'x'.repeat(11*1024*1024) + '\n' + state.log;
  assert.equal((await state.read()).pages.status,'measured');
  const bytes = Buffer.byteLength(state.log);
  assert.deepEqual(state.calls.at(-1).options.headers,{Range:'bytes='+(bytes-1024*1024)+'-'+(bytes-1)});
  state.blob = new Response(footprint,{status:206,headers:{'content-range':'bytes 0-5/6'}});
  assert.equal((await state.read()).pages.status,'unavailable');
  state.head = new Response(null,{status:403});
  assert.equal((await state.read()).pages.status,'unavailable');
  assert.equal(state.calls.at(-1).options.method,'HEAD');
});

test('unsafe redirect, repeated redirect, invalid or oversized log only invalidate the footprint', async () => {
  for (const location of ['http://' + logHost + '/log?sig=x','https://' + logHost + '.example.org/log?sig=x',
    'https://u@' + logHost + '/log?sig=x','https://' + logHost + ':80/log?sig=x','https://' + logHost + '/log']) {
    const state = pagesFixture();
    state.location = location;
    assert.equal((await state.read()).pages.status,'unavailable');
    assert(!state.calls.some(call=>call.route===location));
  }
  for (const blob of [new Response(null,{status:302,headers:{location:'https://example.org/'}}),
    new Response(footprint + '\n' + footprint), new Response(footprint.replace('03:37','04:37')),
    new Response(footprint,{status:403}), new Response(footprint,{headers:{'content-length':'999999999'}}),
    new Response(footprint.replace('768370000','1000000001')), new Response('unrelated log'),
    new Response(footprint + '\n' + 'x'.repeat(12*1024*1024))]) {
    const state = pagesFixture();
    state.blob = blob;
    const {pages,artifacts} = await state.read();
    assert.equal(pages.status,'unavailable');
    assert.equal(artifacts.status,'measured');
    assert.equal(state.calls.filter(call=>call.route.startsWith('https:')).length,2);
  }
});

test('partial, inconsistent or ambiguous inventory never becomes measured storage', async () => {
  for (const change of [
    s=>s.total_count=101, s=>s.artifacts[1].id=14, s=>s.artifacts[1].name='other',
    s=>s.artifacts[1].size_in_bytes=-1, s=>s.artifacts[1].expires_at=past(1), s=>s.artifacts[1].expired=null,
  ]) {
    const state = pagesFixture();
    change(state.inventory);
    const {pages,artifacts} = await state.read();
    assert.equal(pages.status,'measured');
    assert.equal(artifacts.status,'unavailable');
  }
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
  assert.equal(JSON.parse(calls[1].body).payload.storageTrend.length,1);
  assert.deepEqual(JSON.parse(calls[1].body).payload.newThresholds,[]);
  assert.equal(await saveOperationsUsageStatus({fetchImpl:async()=>Response.json([{payload:JSON.parse(calls[1].body).payload}]),env,now:date}),'ALREADY_MEASURED');
  const legacy = JSON.parse(calls[1].body).payload;
  legacy.items = legacy.items.filter(row=>!row.id.startsWith('github-pages'));
  assert.equal(legacy.items.length,22);
  let lookups = 0;
  assert.equal(await saveOperationsUsageStatus({env:{...env,GITHUB_TOKEN:'synthetic'},now:date,
    fetchImpl:async()=>{lookups++;return Response.json([{payload:legacy}]);}}),'ALREADY_MEASURED');
  assert.equal(lookups,1);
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

test('storage trend keeps only seven UTC dates, retains provenance and replaces a repeated date', () => {
  const entry=(date,value,status='measured')=>({measuredAt:date,items:[{id:'github-cache',unit:'GB',value,status},{id:'cf-workers',unit:'kald',value:1,status:'measured'}]});
  const snapshot=entry('2026-12-25T13:00:00.000Z',5.5);
  const older=Array.from({length:10},(_,i)=>entry(`2026-12-${String(15+i).padStart(2,'0')}T10:00:00.000Z`,i));
  const prior={...entry('2026-12-25T11:00:00.000Z',5),storageTrend:[entry('2026-12-24T11:00:00.000Z',null,'unavailable')]};
  const result=summarizeStorageTrend(snapshot,prior,older);
  assert.equal(result.length,7);
  assert.equal(result[0].measuredAt,'2026-12-19T10:00:00.000Z');
  assert.equal(result.at(-1).items[0].value,5.5);
  assert.deepEqual(result.at(-2).items,[{id:'github-cache',unit:'GB',value:null,status:'unavailable'}]);
  assert(result.every(day=>day.items.length===1));
});

test('first trend measurement seeds only the existing private usage history with a bounded read', async () => {
  const date=new Date('2026-12-25T13:00:00Z');
  const env={SUPABASE_URL:'https://afqhhdrkjfjtpadntdzo.supabase.co',SUPABASE_SERVICE_ROLE_KEY:'sb_secret_synthetic'};
  const previous={schemaVersion:1,measuredAt:'2026-12-24T10:00:00.000Z',items:[{id:'github-cache',unit:'GB',value:5,status:'measured'}]};
  let saved=null,historyReads=0;
  const fetchImpl=async(url,options)=>{
    const request=new URL(url);
    assert.equal(request.origin,env.SUPABASE_URL);
    if(options.method==='POST') {saved=JSON.parse(options.body).payload;return new Response(null,{status:204});}
    if(options.method==='DELETE')return new Response(null,{status:204});
    if(request.pathname.endsWith('/admin_document_versions')){
      historyReads++;
      assert.equal(request.searchParams.get('document_key'),'eq.operations-usage-status');
      assert.equal(request.searchParams.get('select'),'payload');
      assert.equal(request.searchParams.get('limit'),'16');
      assert.equal(request.searchParams.get('created_at'),'gte.2026-12-19T00:00:00.000Z');
      return Response.json([{payload:{...previous,measuredAt:'2026-12-23T10:00:00.000Z'}}]);
    }
    return Response.json([{payload:saved??previous}]);
  };
  assert.equal(await saveOperationsUsageStatus({fetchImpl,env,now:date}),'STORED');
  assert.equal(historyReads,1);
  assert.equal(saved.storageTrend.length,3);
  assert.equal(saved.storageTrend[0].measuredAt,'2026-12-23T10:00:00.000Z');
  assert.equal(saved.storageTrend.at(-1).measuredAt,'2026-12-25T13:00:00.000Z');
  assert.equal(await saveOperationsUsageStatus({fetchImpl,env,now:date}),'ALREADY_MEASURED');
  assert.equal(historyReads,1);
});

test('threshold notices only identify fresh comparable crossings and omit the planned D1 count', () => {
  const row=(id,value,limit=10,status='measured')=>({id,value,limit,unit:'GB',status});
  const prior={measuredAt:'2026-12-24T10:00:00.000Z',items:[row('github-cache',7),row('cf-d1-count',9),row('same',8),row('unknown',null,10,'unavailable'),row('different',4,5)]};
  const snapshot={measuredAt:'2026-12-25T10:00:00.000Z',items:[row('github-cache',8),row('cf-d1-count',10),row('same',9),row('unknown',9),row('different',9)]};
  assert.deepEqual(newUsageThresholds(snapshot,prior),[{id:'github-cache',level:1}]);
  assert.deepEqual(newUsageThresholds({...snapshot,items:[row('github-cache',11)]},prior),[{id:'github-cache',level:3}]);
  assert.deepEqual(newUsageThresholds(snapshot,{...prior,measuredAt:snapshot.measuredAt}),[]);
});
