import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { assessWeatherCadenceWatchdog, assessNativeWeatherReserve, requireNativeReserveEvent, NATIVE_RESERVE_SCHEDULE, inspectRawReaderRetry } from './check-weather-cadence-watchdog.mjs';
import { CADENCE_ACTIVE_STATES, PR_SOURCE_VALIDATION, readWeatherCadenceGithub }
  from './read-weather-cadence-github.mjs';
import { notifyStalePublicForecast, notifyWeatherFailure, weatherFailureIssue, WEATHER_FAILURE_REPOSITORY,
  WEATHER_FAILURE_OWNER, resolveRecoveredWeatherAlert, monitorPublicDelivery } from './notify-weather-failure.mjs';

const at = value => Date.parse(value);
const run = (created, updated = created, status = 'completed', branch = 'main', conclusion = 'success') => ({
  head_branch: branch,
  status,
  conclusion: status === 'completed' ? conclusion : null,
  created_at: created,
  updated_at: updated,
  run_attempt: 1,
  run_started_at: created,
});
const old = run('2026-09-27T20:25:00Z', '2026-09-27T23:03:00Z');
const inertLegacy = [
  { id: 34868901509, at: '2026-09-14T16:29:10Z', sha: 'c4930944a6273c00f201994504e3971ad3f2b165' },
  { id: 34613079069, at: '2026-09-11T14:55:55Z', sha: '5587001b45ffea056addaf6cd20084719540336a' },
  { id: 34228112413, at: '2026-09-08T12:47:45Z', sha: 'b814b525962514a368536f456477881390d6b333' },
].map(({ id, at: time, sha }) => ({
  ...run(time, time, 'queued'), id, run_attempt: 1,
  event: 'workflow_dispatch', head_sha: sha,
}));
const base = {
  normalRuns: { workflow_runs: [old, ...inertLegacy] },
  manualRuns: { workflow_runs: [old] },
  nowMs: at('2026-09-28T00:19:00Z'),
};
const check = overrides => assessWeatherCadenceWatchdog({ ...base, ...overrides });

assert.deepEqual(check({}), {
  dispatch: true,
  reason: 'external-four-hour-weather-slot-ready',
  slotAt: '2026-09-28T00:17:00.000Z',
});
for (const legacy of inertLegacy) {
  assert.equal(check({ normalRuns: { workflow_runs: [old, legacy] } }).dispatch, true,
    'Only the exact verified inert legacy queue may be ignored');
  for (const changed of [
    { ...legacy, id: legacy.id + 1 },
    { ...legacy, run_attempt: 2 },
    { ...legacy, event: 'schedule' },
    { ...legacy, status: 'in_progress' },
    { ...legacy, created_at: new Date(Date.parse(legacy.created_at) - 1000).toISOString() },
    { ...legacy, updated_at: '2026-09-28T00:18:00Z' },
    { ...legacy, head_sha: 'a'.repeat(40) },
  ]) assert.equal(check({ normalRuns: { workflow_runs: [old, changed] } }).reason,
    'weather-run-active-or-queued', 'A changed or unknown queued run must block dispatch');
}
assert.equal(check({ nowMs: at('2026-09-28T00:17:59Z') }).reason, 'before-external-cadence-window');
assert.equal(check({ nowMs: at('2026-09-28T01:47:00Z') }).reason, 'external-cadence-window-expired');
assert.equal(check({ normalRuns: { workflow_runs: [old,
  run('2026-09-28T00:18:00Z', '2026-09-28T00:18:30Z')] } }).reason,
'weather-run-already-started-in-slot');
assert.equal(check({ normalRuns: { workflow_runs: [old,
  run('2026-09-28T00:18:00Z', '2026-09-28T00:18:30Z')] } }).dispatch, false);
assert.equal(check({ manualRuns: { workflow_runs: [old,
  run('2026-09-28T00:18:00Z', '2026-09-28T00:18:30Z')] } }).dispatch, false);
// A later GitHub attempt retains the original created_at. The actual latest
// attempt, including a failed one, must still occupy its start slot.
for (const entrance of ['normalRuns', 'manualRuns']) {
  for (const conclusion of ['success', 'failure', 'cancelled']) {
    const retried = { ...run('2026-09-27T20:25:00Z', '2026-09-28T00:18:59Z',
      'completed', 'main', conclusion), run_attempt: 2, run_started_at: '2026-09-28T00:18:00Z' };
    assert.equal(check({ [entrance]: { workflow_runs: [old, retried] } }).reason,
      'weather-run-already-started-in-slot', `${entrance}: latest attempt counts, not original creation`);
    const previousSlot = { ...retried, run_started_at: '2026-09-27T23:00:00Z' };
    assert.equal(check({ [entrance]: { workflow_runs: [old, previousSlot] } }).dispatch, true,
      'Completion in this slot does not move a previous-slot attempt into it');
  }
}
const latestAttempt = { ...run('2026-09-27T20:25:00Z', '2026-09-28T00:18:59Z'),
  run_attempt: 2, run_started_at: '2026-09-28T00:18:00Z' };
for (const fields of [
  { run_attempt: undefined }, { run_attempt: 0 }, { run_attempt: 1.5 }, { run_attempt: '2' },
  { run_started_at: undefined }, { run_started_at: null }, { run_started_at: 'bad' },
  { run_started_at: '2026-09-27T20:24:59Z' },
  { run_started_at: '2026-09-28T00:19:00Z' },
]) assert.throws(() => check({ manualRuns: { workflow_runs: [old, { ...latestAttempt, ...fields }] } }),
  /malformed/, 'Unknown or contradictory attempt timing must not authorize dispatch');
assert.equal(check({ normalRuns: { workflow_runs: [old,
  run('2026-09-28T00:18:00Z', '2026-09-28T00:18:59Z', 'completed', 'main', 'failure')] } }).dispatch, false,
  'A failed normal attempt is still an attempt; never blindly retry it');
assert.equal(check({ manualRuns: { workflow_runs: [old,
  run('2026-09-27T22:00:00Z', '2026-09-27T22:00:00Z', 'queued')] } }).reason,
'weather-run-active-or-queued');
assert.equal(check({ normalRuns: { workflow_runs: [old,
  run('2026-09-27T23:00:00Z', '2026-09-28T00:18:00Z', 'completed', 'main', 'failure')] } }).reason,
'external-four-hour-weather-slot-ready');
assert.equal(check({ normalRuns: { workflow_runs: [old,
  run('2026-09-27T23:00:00Z', '2026-09-28T00:18:00Z')] } }).dispatch, true,
  'A completed previous-slot run must not block the new slot even if it finished late');
assert.equal(check({ manualRuns: { workflow_runs: [old,
  run('2026-09-27T23:10:00Z', '2026-09-27T23:40:00Z', 'completed', 'main', 'failure')] } }).reason,
'external-four-hour-weather-slot-ready');
assert.equal(check({ manualRuns: { workflow_runs: [old,
  run('2026-09-27T23:10:00Z', '2026-09-27T23:40:00Z', 'completed', 'main', 'failure'),
  run('2026-09-27T23:45:00Z', '2026-09-28T00:05:00Z')] } }).dispatch, true);
assert.equal(check({ normalRuns: { workflow_runs: [old,
  run('2026-09-28T00:30:00Z', '2026-09-28T00:30:00Z', 'completed', 'feature/test')] } }).dispatch, true);
assert.equal(check({ nowMs: at('2026-09-28T04:19:00Z') }).slotAt,
  '2026-09-28T04:17:00.000Z');
assert.equal(check({ nowMs: at('2026-09-28T23:00:00Z') }).slotAt,
  '2026-09-28T20:17:00.000Z');
assert.throws(() => check({ normalRuns: { workflow_runs: null } }), /unavailable/);
assert.throws(() => check({ normalRuns: { workflow_runs: [
  { ...old, updated_at: 'bad' },
] } }), /malformed/);
assert.throws(() => check({ manualRuns: { workflow_runs: [] } }), /No verified/);
assert.throws(() => check({ normalRuns: { workflow_runs: [{ ...old, conclusion: null }] } }), /malformed/);

test('Only the one bound terminal recovery watchdog can replace its producer in the same weather slot', () => {
  const headSha = 'a'.repeat(40), sourceId = '41123456789', recipientId = '41123456800';
  const repository = { id: 1306858343, full_name: 'jakobjorgensen82-commits/RavRadar' };
  const owner = {
    ...run('2026-09-28T00:19:00Z', '2026-09-28T02:00:00Z'),
    id: Number(sourceId), head_sha: headSha, path: '.github/workflows/run-current-weather-once.yml',
    event: 'workflow_dispatch', actor: { login: 'github-actions[bot]' }, repository, head_repository: repository,
  };
  const prefix = 'Finish an interrupted generation before new work / ';
  const job = (name, conclusion = 'success', steps = []) => ({
    name, status: 'completed', conclusion, run_id: owner.id, run_attempt: 1, head_sha: headSha,
    steps: steps.map(name => ({ name, status: 'completed', conclusion: 'success' })),
  });
  const commonJobs = [
    job('Require a verified current-weather deployment', 'skipped'),
    job(prefix + 'Require terminal operational recovery before production'),
    job('Hand off recovered weather to the existing cadence watchdog', 'success',
      ['Bind weather recovery recipient ' + recipientId]),
  ];
  const resume = job(prefix + 'resume-pre-activation-pages / Deploy exact pre-activation Pages artifact', 'success',
    ['Verify deployed exact model, implementation and 210/673 artifact', 'Seal exact verified deployment terminal']);
  const redeploy = job(prefix + 'Redeploy only a helper-proven exact sealed Pages target', 'success',
    ['Redeploy the exact sealed Pages target']);
  const finalized = job(prefix + 'Finalize exact recovered target without Pages privileges', 'success',
    ['Reobserve exact target and complete central CAS']);
  const evaluate = ({ rows = [...commonJobs, resume], runs = [owner], receiver = recipientId,
    nowMs = at('2026-09-28T02:01:00Z') } = {}) => check({
    manualRuns: { workflow_runs: runs },
    nowMs,
    recoveryHandoff: { sourceId, recipientId: receiver, headSha, jobs: { total_count: rows.length, jobs: rows } },
  });
  assert.equal(evaluate().reason, 'verified-recovery-needs-fresh-weather');
  assert.equal(evaluate({ rows: [...commonJobs, redeploy, finalized] }).dispatch, true);
  assert.equal(evaluate({ runs: [old] }).dispatch, false);
  assert.equal(evaluate({ runs: [{ ...owner, status: 'in_progress', conclusion: null }] }).dispatch, false);
  assert.equal(evaluate({ rows: commonJobs }).dispatch, false);
  assert.equal(evaluate({ rows: [...commonJobs, redeploy] }).dispatch, false);
  assert.equal(evaluate({ rows: [...commonJobs, resume, redeploy, finalized] }).dispatch, false);
  assert.equal(evaluate({ rows: [job(commonJobs[0].name), ...commonJobs.slice(1), resume] }).dispatch, false);
  assert.equal(evaluate({ receiver: '41123456801' }).dispatch, false);
  assert.equal(evaluate({ nowMs: at('2026-09-28T03:30:00Z') }).dispatch, false);
  const next = run('2026-09-28T02:00:30Z', '2026-09-28T02:00:45Z');
  assert.equal(evaluate({ runs: [owner, { ...next, status: 'queued', conclusion: null }] }).reason,
    'weather-run-active-or-queued');
  assert.equal(evaluate({ runs: [owner, next] }).reason, 'weather-run-already-started-in-slot');
});

test('The independent native last reserve dispatches only after both external calls had time, and only inside the shorter exact slot',()=>{
  const atSlot=overrides=>assessNativeWeatherReserve({...base,nowMs:at('2026-09-28T00:57:30Z'),...overrides});
  assert.deepEqual(atSlot({}),{dispatch:true,reason:'native-reserve-missing-slot-ready',slotAt:'2026-09-28T00:17:00.000Z',deadlineMs:at('2026-09-28T01:17:00Z')});
  for(const time of ['2026-09-28T00:56:59Z','2026-09-28T01:17:00Z','2026-09-28T04:30:00Z']){
    const result=atSlot({nowMs:at(time)});assert.equal(result.dispatch,false);assert.equal(result.reason,'native-reserve-window-closed');
  }
  assert.equal(atSlot({nowMs:at('2026-09-28T04:57:00Z')}).dispatch,true);
  assert.equal(atSlot({nowMs:at('2026-09-28T04:57:00Z'),expectedSlotAt:'2026-09-28T00:17:00.000Z'}).reason,'native-reserve-slot-changed');
  for(const status of ['queued','in_progress','completed']){
    for(const conclusion of ['success','failure']){
      const result=atSlot({manualRuns:{workflow_runs:[old,run('2026-09-28T00:21:00Z','2026-09-28T00:40:00Z',status,'main',conclusion)]}});
      assert.equal(result.dispatch,false);assert.equal(result.reason,status==='completed'?'weather-run-already-started-in-slot':'weather-run-active-or-queued');
    }
  }
  assert.throws(()=>atSlot({manualRuns:{}}),/history is unavailable/);
});

const nativeEnvironment={GITHUB_REPOSITORY:'jakobjorgensen82-commits/RavRadar',GITHUB_REF:'refs/heads/main',
  GITHUB_WORKFLOW_REF:'jakobjorgensen82-commits/RavRadar/.github/workflows/watch-missed-weather-schedule.yml@refs/heads/main',
  GITHUB_EVENT_NAME:'schedule',GITHUB_RUN_ATTEMPT:'1',GITHUB_RUN_ID:'123456789',GITHUB_SHA:'a'.repeat(40),
  RAVRADAR_NATIVE_RESERVE:'true',RAVRADAR_EXTERNAL_WATCHDOG:'false'};
const nativeEvent={schedule:NATIVE_RESERVE_SCHEDULE};
test('Native reserve identity rejects manual, wrong event or mixed owner/ordinary/recovery input',()=>{
  assert.doesNotThrow(()=>requireNativeReserveEvent(nativeEnvironment,nativeEvent));
  for(const patch of [{GITHUB_EVENT_NAME:'workflow_dispatch'},{GITHUB_RUN_ATTEMPT:'2'},{GITHUB_REF:'refs/heads/another'},
    {GITHUB_WORKFLOW_REF:'another'},{GITHUB_REPOSITORY:'other/repo'},{RAVRADAR_NATIVE_RESERVE:'false'},
    {RAVRADAR_EXTERNAL_WATCHDOG:'true'},{RAVRADAR_WEATHER_OWNER_START_NOW:'true'},
    {RAVRADAR_WEATHER_OWNER_FAILED_RUN_ID:'1'},{RAVRADAR_WEATHER_RECOVERY_RUN_ID:'1'},{RAVRADAR_WEATHER_RAW_READER_RETRY_SOURCE_RUN_ID:'1'},{RAVRADAR_NATIVE_RESERVE_RECHECK:'true'}]){
    assert.throws(()=>requireNativeReserveEvent({...nativeEnvironment,...patch},nativeEvent),/WEATHER_NATIVE_RESERVE_REJECTED/);
  }
  assert.throws(()=>requireNativeReserveEvent(nativeEnvironment,{schedule:'19 0,4,8,12,16,20 * * *'}),/WEATHER_NATIVE_RESERVE_REJECTED/);
});

test('Actual native reserve CLI uses the ordinary history twice at inspect/recheck and emits a bounded dispatch deadline',async()=>{
  const directory=await fs.mkdtemp(path.join(os.tmpdir(),'ravradar-native-reserve-'));
  const normal=path.join(directory,'normal.json'),manual=path.join(directory,'manual.json'),event=path.join(directory,'event.json'),hook=path.join(directory,'clock.mjs'),output=path.join(directory,'output.txt');
  try{
    await fs.writeFile(normal,JSON.stringify(base.normalRuns));await fs.writeFile(manual,JSON.stringify(base.manualRuns));await fs.writeFile(event,JSON.stringify(nativeEvent));
    await fs.writeFile(hook,"Date.now=()=>Date.parse('2026-09-28T00:58:00Z');\n");
    const call=patch=>spawnSync(process.execPath,['--import',pathToFileURL(hook).href,'scripts/check-weather-cadence-watchdog.mjs','--normal-runs',normal,'--manual-runs',manual,'--github-output',output],{encoding:'utf8',timeout:3000,env:{...process.env,...nativeEnvironment,GITHUB_EVENT_PATH:event,...patch}});
    let result=call({});assert.equal(result.status,0,result.stderr);assert.match(await fs.readFile(output,'utf8'),/dispatch=true\nreason=native-reserve-missing-slot-ready\nnative_reserve_slot_at=2026-09-28T00:17:00.000Z\nnative_reserve_deadline_ms=\d+/);
    await fs.writeFile(manual,JSON.stringify({workflow_runs:[old,run('2026-09-28T00:21:00Z','2026-09-28T00:45:00Z','in_progress')]}));
    await fs.writeFile(output,'');result=call({});assert.equal(result.status,0,result.stderr);assert.match(await fs.readFile(output,'utf8'),/dispatch=false\nreason=weather-run-active-or-queued/);
    await fs.writeFile(output,'');result=call({GITHUB_EVENT_NAME:'workflow_dispatch'});assert.equal(result.status,1);assert.match(result.stderr,/WEATHER_NATIVE_RESERVE_REJECTED/);assert.equal(await fs.readFile(output,'utf8'),'');
  }finally{for(const file of [normal,manual,event,hook,output])await fs.unlink(file).catch(error=>{if(error.code!=='ENOENT')throw error;});await fs.rmdir(directory);}
});

const workflow = (await fs.readFile('.github/workflows/watch-missed-weather-schedule.yml', 'utf8')).replace(/\r\n/g, '\n');
assert.match(workflow, /\bschedule:\s*\n\s*- cron: '57 0,4,8,12,16,20 \* \* \*'/);
assert.equal((workflow.match(/RAVRADAR_NATIVE_RESERVE:/g)||[]).length,2);
assert.match(workflow,/NATIVE_RESERVE_EXACT_SOURCE_NOT_REUSABLE/);
assert.match(workflow,/NATIVE_RESERVE_CADENCE_END_NEAR_NO_DISPATCH/);
assert.match(workflow, /needs\.inspect\.outputs\.dispatch == 'true' && steps\.recheck\.outputs\.dispatch == 'true'/);
assert.match(workflow, /inputs\.external_watchdog == true/);
assert.match(workflow, /run-current-weather-once\.yml\/dispatches/);
assert.match(workflow, /inputs\[quick_confirmation\]=false/);
const cadenceReader = await fs.readFile('scripts/read-weather-cadence-github.mjs', 'utf8');
assert.match(cadenceReader, /run-current-weather-once\.yml\/runs\?per_page=100/);
assert.equal((workflow.match(/node scripts\/check-weather-cadence-watchdog\.mjs/g) || []).length, 2);
assert.doesNotMatch(workflow, /retry-failed-production|external_watchdog=true/);
assert.match(workflow, /group: .*recovery_source_run_id != '' && 'ravradar-weather-production-v2'/);
assert.equal((workflow.match(/RAVRADAR_WEATHER_RECOVERY_RUN_ID:/g) || []).length, 2);
assert.equal((workflow.match(/RAVRADAR_WEATHER_OWNER_FAILED_RUN_ID:/g) || []).length, 2);
assert.equal((workflow.match(/RAVRADAR_WEATHER_OWNER_START_NOW:/g) || []).length, 2);
assert.match(workflow, /^run-name:.*'Owner weather request'/m);
const ordinaryWeather = (await fs.readFile('.github/workflows/run-current-weather-once.yml', 'utf8')).replace(/\r\n/g, '\n');
const recoveryHandoffJob = ordinaryWeather.split('\n  handoff-recovered-weather:\n')[1]?.split('\n  handoff-raw-reader-retry:\n')[0];
assert.match(recoveryHandoffJob, /closure_deferred == 'true'[\s\S]*terminal-outcome.result == 'skipped'/);
assert.match(recoveryHandoffJob, /Bind weather recovery recipient .*recipient_run_id/);
assert.equal((recoveryHandoffJob.match(/gh api --method POST/g) || []).length, 1);
assert.match(recoveryHandoffJob, /watch-missed-weather-schedule.yml\/dispatches[\s\S]*inputs\[recovery_source_run_id\]/);
const accountSidecar=await fs.readFile('.github/workflows/process-due-account-erasures.yml','utf8');
assert.match(accountSidecar,/concurrency:\r?\n  group: ravradar-weather-production-v2\r?\n  queue: max\r?\n  cancel-in-progress: false/);
assert.match(accountSidecar,/workflow_run\.event == 'workflow_dispatch' && github\.event\.workflow_run\.run_attempt == 1/);
const studySidecar=await fs.readFile('.github/workflows/private-trip-weather-study.yml','utf8');
assert.match(studySidecar,/workflow_run\.event == 'workflow_dispatch' &&[\s\S]*?&& 'ravradar-weather-production-v2' \|\| format\('ravradar-private-study-idle/);
console.log('External four-hour weather cadence: one run per slot and fail-closed guards passed.');

const readCode = code => error => error?.cadenceReadCode === code;
const readOptions = { kind: 'manual', repository: 'owner/repository', token: 'OFFLINE_SYNTHETIC_TOKEN' };
const readResponse = (status, document = { workflow_runs: [old] }) => ({ status, json: async () => document });

const ownerFallbackNow = at('2026-09-28T00:45:00Z');
const cadenceRepo = { id: 1306858343, full_name: WEATHER_FAILURE_REPOSITORY };
const cadenceOwner = { login: WEATHER_FAILURE_OWNER };
const cadenceBot = { login: 'github-actions[bot]' };
const ownerRetryFailure = {
  ...run('2026-09-28T00:19:00Z', '2026-09-28T00:30:00Z', 'completed', 'main', 'failure'),
  id: 40000000100, head_sha: 'a'.repeat(40), path: '.github/workflows/run-current-weather-once.yml',
  event: 'workflow_dispatch', actor: cadenceBot, triggering_actor: cadenceBot,
  repository: cadenceRepo, head_repository: cadenceRepo,
};
const ownerRetryRequest = {
  ...run('2026-09-28T00:40:00Z', '2026-09-28T00:41:00Z', 'in_progress'),
  id: 40000000102, head_sha: 'b'.repeat(40), path: '.github/workflows/watch-missed-weather-schedule.yml',
  display_title: 'Owner weather request', event: 'workflow_dispatch', actor: cadenceOwner,
  triggering_actor: cadenceOwner, repository: cadenceRepo, head_repository: cadenceRepo,
};
const activeInventory = (extra = []) => CADENCE_ACTIVE_STATES.map(status => {
  const workflow_runs = [ownerRetryRequest, ...extra].filter(item => item.status === status);
  return { workflow_runs, total_count: workflow_runs.length };
});
const ownerHistory = (...workflow_runs) => ({ workflow_runs, total_count: workflow_runs.length });
const explicitOrder = {
  failedRunId: String(ownerRetryFailure.id), requestId: String(ownerRetryRequest.id), headSha: ownerRetryRequest.head_sha,
  history: ownerHistory(ownerRetryRequest), activity: activeInventory(),
};

const rawRequest = { ...ownerRetryRequest, head_sha: ownerRetryFailure.head_sha,
  display_title: 'Retry weather after an exact pre-DMI RAW reader hold', actor: cadenceBot, triggering_actor: cadenceBot,
  created_at: '2026-09-28T00:29:58Z', updated_at: '2026-09-28T00:29:59Z' };
const stage = (number, name, conclusion = 'success') => ({ number, name, status: 'completed', conclusion });
const completed = (name, conclusion, steps) => ({ name, conclusion, steps });
const rawJobs = [
  completed('Retire verified older DMI RAW archives', 'success', [
    stage(7, 'Publish the RAW rotation decision'), stage(8, 'Record exact RAW reader hold with zero retirements'),
  ]),
  completed('Build and prepare weather production through reusable workflow / build-and-prepare', 'failure', [
    stage(113, 'Download the immutable RAW rotation decision'),
    stage(114, 'Require successful RAW rotation for this exact target', 'failure'),
    stage(120, 'Update DMI bulk model cache', 'skipped'),
    stage(126, 'Save progressed DMI GRIB download cache', 'skipped'),
    stage(140, 'Fill only exact-hour DMI gaps from Copernicus', 'skipped'),
    stage(144, 'Fill only the exact remaining current gaps from Open-Meteo', 'skipped'),
    stage(201, 'Publish bounded private runtime with one protected rollback generation', 'skipped'),
    stage(203, 'Publish atomic RavScore checkpoint to protected admin storage', 'skipped'),
  ]),
  completed('Hand off the pre-DMI RAW reader hold to the existing cadence watchdog', 'success',
    [stage(3, 'Bind RAW reader retry recipient ' + rawRequest.id)]),
  completed('Require a verified current-weather deployment', 'failure'),
  completed('Finish an interrupted generation before new work / Require terminal operational recovery before production', 'success'),
  completed('Deploy prepared Pages artifact through reusable workflow', 'skipped'),
].map((job, index) => ({ ...job, id: 40000000700 + index, run_id: ownerRetryFailure.id, head_sha: ownerRetryFailure.head_sha,
  head_branch: 'main', run_attempt: 1, status: 'completed' }));
const jobDocument = jobs => ({ jobs, total_count: jobs.length });
const rawOrder = { ...explicitOrder, headSha: rawRequest.head_sha, history: ownerHistory(rawRequest),
  activity: CADENCE_ACTIVE_STATES.map(status => ownerHistory(...[rawRequest].filter(run => run.status === status))),
  rawReaderJobs: jobDocument(rawJobs) };

test('The first terminal ordinary RAW reader hold needs exact same-run evidence before a bot retry', () => {
  const evaluate = (diff = {}, runs = [ownerRetryFailure]) => assessWeatherCadenceWatchdog({
    ...base, nowMs: ownerFallbackNow, manualRuns: ownerHistory(...runs), ownerOrder: { ...rawOrder, ...diff },
  });
  assert.equal(evaluate().reason, 'verified-raw-reader-hold-needs-fresh-weather');
  assert.equal(evaluate().dispatch, true);
  for (const [job, step] of [[0, 1], [1, 0], [1, 2], [1, 3], [1, 4], [1, 7], [2, 0]]) {
    const changed = structuredClone(rawJobs);
    changed[job].steps[step].conclusion = 'cancelled';
    assert.equal(evaluate({ rawReaderJobs: jobDocument(changed) }).dispatch, false);
  }
  assert.equal(evaluate({ rawReaderJobs: { ...rawOrder.rawReaderJobs, total_count: 99 } }).dispatch, false);
  assert.equal(evaluate({ history: ownerHistory(rawRequest, { ...rawRequest, id: rawRequest.id - 1 }) }).dispatch, false);
  const queuedOwner = { ...ownerRetryRequest, id: rawRequest.id + 1, status: 'queued' };
  const waiting = rawOrder.activity.map((list, index) => CADENCE_ACTIVE_STATES[index] === 'queued'
    ? ownerHistory(queuedOwner) : list);
  assert.equal(evaluate({ history: ownerHistory(rawRequest, queuedOwner), activity: waiting }).reason,
    'raw-reader-retry-yields-to-owner');
  const earlier = { ...ownerRetryFailure, id: ownerRetryFailure.id - 1,
    created_at: '2026-09-28T00:18:59Z', updated_at: '2026-09-28T00:18:59Z' };
  assert.equal(evaluate({}, [ownerRetryFailure, earlier]).reason, 'raw-reader-first-attempt-already-used');
});

test('RAW wait sees complete reader activity again and stops at the original slot deadline', async () => {
  const reader = { ...rawRequest, id: rawRequest.id + 1, head_branch: 'fix', path: '.github/workflows/validate-pull-request.yml' };
  let now = ownerFallbackNow;
  let observations = 0;
  const sleeps = [];
  const options = { ...rawOrder, waitForReaders: true, clock: () => now,
    sleep: async ms => { sleeps.push(ms); now += ms; },
    read: async ({ kind, activeRunStatus }) => {
      if (kind === 'manual') return ownerHistory(ownerRetryFailure);
      if (kind === 'owner-orders') return rawOrder.history;
      if (kind === 'recovery-jobs') return rawOrder.rawReaderJobs;
      if (activeRunStatus === 'in_progress') return ownerHistory(rawRequest, ...(++observations === 1 ? [reader] : []));
      return ownerHistory();
    } };
  assert.equal((await inspectRawReaderRetry(options)).dispatch, true);
  assert.deepEqual(sleeps, [60_000]);
  observations = 0;
  assert.match((await inspectRawReaderRetry({ ...options, waitForReaders: false })).reason, /active-or-unproved/);
  now = at('2026-09-28T01:46:59Z');
  observations = 0;
  assert.equal((await inspectRawReaderRetry(options)).reason, 'owner-weather-order-window-closed');
  assert.deepEqual(sleeps, [60_000, 1000]);
});

test('The automatic RAW retry does not wait for an exact cache-disabled source validation', async () => {
  const repository = rawRequest.repository;
  const review = {
    ...rawRequest, id: rawRequest.id + 1, head_branch: 'fix', head_sha: 'e'.repeat(40),
    path: PR_SOURCE_VALIDATION, event: 'pull_request', repository, head_repository: repository,
    referenced_workflows: [],
    pull_requests: [{
      head: {ref: 'fix', sha: 'e'.repeat(40), repo: repository},
      base: {ref: 'main', sha: rawRequest.head_sha, repo: repository},
    }],
  };
  const bytes = await fs.readFile(new URL('../' + PR_SOURCE_VALIDATION, import.meta.url));
  const sha = createHash('sha1').update('blob ' + bytes.length + '\0').update(bytes).digest('hex');
  const options = { ...rawOrder, waitForReaders: false, clock: () => ownerFallbackNow };
  for (const exact of [true, false]) {
    const result = await inspectRawReaderRetry({...options, read: async ({kind, activeRunStatus, workflowRef}) => {
      if (kind === 'manual') return ownerHistory(ownerRetryFailure);
      if (kind === 'owner-orders') return rawOrder.history;
      if (kind === 'recovery-jobs') return rawOrder.rawReaderJobs;
      if (kind === 'source-validation-workflow-file') return {
        type: 'file', path: PR_SOURCE_VALIDATION, sha: exact || workflowRef !== review.head_sha ? sha : '0'.repeat(40),
      };
      if (activeRunStatus === 'in_progress') return ownerHistory(rawRequest, review);
      return ownerHistory();
    }});
    assert.equal(result.dispatch, exact);
  }
});

test('An owner can fall back only after a conclusively skipped automatic dispatch', () => {
  const prior = { ...rawRequest, id: ownerRetryRequest.id - 1, status: 'completed', conclusion: 'success',
    updated_at: '2026-09-28T00:42:00Z' };
  const dispatch = { id: 40000000810, name: 'dispatch', run_id: prior.id, run_attempt: 1,
    head_branch: 'main', head_sha: prior.head_sha, status: 'completed', conclusion: 'skipped', steps: [] };
  const evaluate = priorJobs => assessWeatherCadenceWatchdog({ ...base, nowMs: ownerFallbackNow,
    manualRuns: ownerHistory(ownerRetryFailure), ownerOrder: { ...explicitOrder,
      history: ownerHistory(prior, ownerRetryRequest), samePriorWorkflow: true, priorJobs } });
  assert.equal(evaluate(undefined).dispatch, false);
  assert.equal(evaluate(jobDocument([{ ...dispatch, conclusion: 'failure' }])).dispatch, false);
  assert.equal(evaluate(jobDocument([dispatch])).dispatch, true);
});

test('The owner can order one normal retry after the latest failed bot attempt inside the same slot', () => {
  const context = { ...base, nowMs: ownerFallbackNow, manualRuns: { workflow_runs: [ownerRetryFailure] } };
  const evaluate = (change = {}, scope = {}) => assessWeatherCadenceWatchdog({
    ...context, ownerOrder: { ...explicitOrder, ...change }, ...scope,
  });
  assert.equal(assessWeatherCadenceWatchdog(context).reason, 'weather-run-already-started-in-slot');
  assert.equal(evaluate().reason, 'verified-owner-order-needs-fresh-weather');
  assert.equal(evaluate().dispatch, true);
  assert.equal(evaluate({}, { nowMs: at('2026-09-28T01:47:00Z') }).dispatch, false);
  for (const failed of [
    { ...ownerRetryFailure, conclusion: 'success' },
    { ...ownerRetryFailure, run_attempt: 2 },
    { ...ownerRetryFailure, triggering_actor: cadenceOwner },
    { ...ownerRetryFailure, head_repository: { id: cadenceRepo.id + 1, full_name: cadenceRepo.full_name } },
    { ...ownerRetryFailure, status: 'in_progress', conclusion: null },
  ]) assert.equal(evaluate({}, { manualRuns: { workflow_runs: [failed] } }).dispatch, false);
  const later = { ...run('2026-09-28T00:38:00Z', '2026-09-28T00:38:00Z'), id: ownerRetryFailure.id + 1 };
  assert.equal(evaluate({}, { manualRuns: { workflow_runs: [ownerRetryFailure, later] } }).reason,
    'weather-run-already-started-after-owner-boundary');
  assert.equal(evaluate({}, { normalRuns: { workflow_runs: [{ ...later, status: 'queued', conclusion: null }] } }).reason,
    'weather-run-active-or-queued');
  const activeSource = { ...ownerRetryRequest, id: later.id, path: '.github/workflows/validate-pull-request.yml' };
  assert.equal(evaluate({ activity: activeInventory([activeSource]) }).reason, 'owner-weather-order-actions-active-or-unproved');
  const firstUnknownPost = { ...ownerRetryRequest, id: ownerRetryRequest.id - 1, status: 'completed', conclusion: 'failure' };
  assert.equal(evaluate({ history: ownerHistory(ownerRetryRequest, firstUnknownPost) }).dispatch, false);
  assert.equal(evaluate({ history: ownerHistory({ ...ownerRetryRequest, run_attempt: 2 }) }).dispatch, false);
  assert.equal(evaluate({ history: { ...ownerHistory(ownerRetryRequest), total_count: 2 } }).dispatch, false);
  assert.equal(evaluate({ activity: activeInventory().slice(1) }).dispatch, false);
});

test('The owner can start outside the automatic window using the same protected cadence', () => {
  const request = { ...ownerRetryRequest, workflow_id: 368678463, display_title: 'Manual RavRadar weather start',
    created_at: '2026-09-28T02:25:00Z', updated_at: '2026-09-28T02:26:00Z' };
  const nowMs = at('2026-09-28T02:30:00Z');
  const rejectedDirect = { ...ownerRetryFailure, id: ownerRetryFailure.id + 1,
    actor: cadenceOwner, triggering_actor: cadenceOwner,
    created_at: '2026-09-28T01:36:00Z', updated_at: '2026-09-28T01:38:00Z' };
  const context = { ...base, nowMs, manualRuns: ownerHistory(ownerRetryFailure, rejectedDirect) };
  const order = { ...explicitOrder, failedRunId: '', startNow: true,
    history: ownerHistory(request), activity: CADENCE_ACTIVE_STATES.map(status => ownerHistory(
      ...[request].filter(row => row.status === status),
    )) };
  const evaluate = (changes = {}, overrides = {}) => assessWeatherCadenceWatchdog({
    ...context, ownerOrder: { ...order, ...changes }, ...overrides,
  });

  assert.equal(assessWeatherCadenceWatchdog(context).reason, 'external-cadence-window-expired');
  assert.equal(evaluate().reason, 'verified-manual-weather-start');
  assert.equal(evaluate().dispatch, true);
  assert.equal(evaluate({ failedRunId: explicitOrder.failedRunId }).dispatch, false);
  assert.equal(evaluate({ rawReaderJobs: jobDocument([]) }).dispatch, false);
  for (const change of [
    { actor: cadenceBot }, { triggering_actor: cadenceBot }, { run_attempt: 2 },
    { head_sha: 'f'.repeat(40) }, { workflow_id: 1 }, { display_title: 'Owner weather request' },
  ]) assert.equal(evaluate({ history: ownerHistory({ ...request, ...change }) }).dispatch, false);
  assert.equal(evaluate({}, { nowMs: at('2026-09-28T04:18:00Z') }).dispatch, false);
  assert.equal(evaluate({ activity: order.activity.slice(1) }).dispatch, false);

  const racing = { ...ownerRetryFailure, id: request.id + 1,
    created_at: '2026-09-28T02:26:01Z', updated_at: '2026-09-28T02:29:00Z' };
  assert.equal(evaluate({}, { manualRuns: ownerHistory(ownerRetryFailure, rejectedDirect, racing) }).reason,
    'weather-run-already-started-after-owner-boundary');
  assert.equal(evaluate({}, { manualRuns: ownerHistory(ownerRetryFailure, {
    ...racing, status: 'queued', conclusion: null,
  }) }).reason, 'weather-run-active-or-queued');

  // Equally protect against an earlier request from another owner mode.
  const prior = { ...ownerRetryRequest, id: request.id - 1, status: 'completed', conclusion: 'success' };
  const dispatch = { id: 41000000188, name: 'dispatch', run_id: prior.id, run_attempt: 1,
    head_branch: 'main', head_sha: prior.head_sha, status: 'completed', conclusion: 'skipped', steps: [] };
  const retry = { history: ownerHistory(prior, request), samePriorWorkflow: true };
  assert.equal(evaluate(retry).dispatch, false);
  assert.equal(evaluate({ ...retry, priorJobs: jobDocument([dispatch]) }).dispatch, true);
  for (const result of [{ ...dispatch, conclusion: 'success' }, { ...dispatch, conclusion: 'failure' },
    { ...dispatch, steps: [{ name: 'Dispatch one ordinary current-weather run' }] }]) {
    assert.equal(evaluate({ ...retry, priorJobs: jobDocument([result]) }).dispatch, false);
  }
  assert.equal(evaluate({ ...retry, priorJobs: jobDocument([dispatch]),
    history: ownerHistory(prior, request, { ...prior, id: prior.id - 1 }) }).dispatch, false);
});

test('Only one proven pre-dispatch owner failure may be replaced inside the same slot', () => {
  const prior = { ...ownerRetryRequest, id: ownerRetryRequest.id - 1, head_sha: 'c'.repeat(40),
    created_at: '2026-09-28T00:31:00Z', updated_at: '2026-09-28T00:32:00Z',
    status: 'completed', conclusion: 'failure' };
  const dispatch = { id: 41000000101, name: 'dispatch', run_id: prior.id, run_attempt: 1,
    head_branch: 'main', head_sha: prior.head_sha, status: 'completed', conclusion: 'skipped', steps: [] };
  const jobs = (...rows) => ({ total_count: rows.length, jobs: rows });
  const order = { ...explicitOrder, history: ownerHistory(ownerRetryRequest, prior),
    samePriorWorkflow: true, priorJobs: jobs(dispatch) };
  const evaluate = change => assessWeatherCadenceWatchdog({ ...base, nowMs: ownerFallbackNow,
    manualRuns: { workflow_runs: [ownerRetryFailure] }, ownerOrder: { ...order, ...change } });
  assert.equal(evaluate({}).dispatch, true);
  for (const change of [
    { samePriorWorkflow: false }, { priorJobs: undefined },
    { priorJobs: jobs({ ...dispatch, conclusion: 'failure' }) },
    { priorJobs: jobs({ ...dispatch, steps: [{ name: 'Dispatch one ordinary current-weather run' }] }) },
    { priorJobs: jobs({ ...dispatch, run_id: ownerRetryRequest.id }) },
    { priorJobs: jobs({ ...dispatch, head_sha: order.headSha }) },
    { priorJobs: jobs({ ...dispatch, run_attempt: 2 }) },
    { priorJobs: jobs(dispatch, { ...dispatch, id: dispatch.id + 1 }) },
    { history: ownerHistory(ownerRetryRequest, { ...prior, updated_at: ownerRetryRequest.updated_at }) },
    { history: ownerHistory(ownerRetryRequest, prior, { ...prior, id: prior.id - 1 }) },
  ]) assert.equal(evaluate(change).dispatch, false);
});

test('Owner admission re-reads incomplete GitHub inventories and accepts only complete snapshots', async () => {
  const variants = [
    { kind: 'owner-orders', ownerOrdersSince: '2026-09-28T00:17:00.000Z',
      route: 'workflows/watch-missed-weather-schedule.yml/runs?branch=main&event=workflow_dispatch&per_page=100&created=%3E%3D2026-09-28T00%3A17%3A00.000Z' },
    { kind: 'owner-active-runs', activeRunStatus: 'queued', route: 'runs?status=queued&per_page=100' },
  ];
  for (const { route, ...options } of variants) {
    const document = ownerHistory(ownerRetryRequest);
    const incomplete = { ...document, total_count: 2 };
    assert.deepEqual(await readWeatherCadenceGithub({ ...readOptions, ...options, request: async (url, request) => {
      assert.equal(url, 'https://api.github.com/repos/owner/repository/actions/' + route);
      assert.equal(request.method, 'GET');
      return readResponse(200, document);
    } }), document);
    let reads = 0;
    const waits = [];
    assert.deepEqual(await readWeatherCadenceGithub({ ...readOptions, ...options,
      request: async () => readResponse(200, ++reads === 1 ? incomplete : document),
      wait: async milliseconds => { waits.push(milliseconds); },
    }), document);
    assert.equal(reads, 2);
    assert.deepEqual(waits, [1000]);
    waits.length = 0;
    await assert.rejects(() => readWeatherCadenceGithub({ ...readOptions, ...options,
      request: async () => readResponse(200, incomplete),
      wait: async milliseconds => { waits.push(milliseconds); },
    }), {
      message: 'WEATHER_CADENCE_READ_INCOMPLETE ' + options.kind
        + (options.activeRunStatus ? ':' + options.activeRunStatus : ''),
      cadenceReadCode: 'WEATHER_CADENCE_READ_INCOMPLETE',
    });
    assert.deepEqual(waits, [1000, 2000]);
    await assert.rejects(() => readWeatherCadenceGithub({ ...readOptions, ...options,
      request: async () => readResponse(200, { ...document, total_count: 101 }),
      wait: async () => assert.fail('Impossible to admit more than 100 rows'),
    }), readCode('WEATHER_CADENCE_READ_METADATA_REJECTED'));
  }
});

test('The owner waits through the observed in-progress count lag without trusting a partial list', async () => {
  const document = ownerHistory(ownerRetryRequest);
  const incomplete = { ...document, total_count: 2 };
  const waits = [];
  let reads = 0;
  assert.deepEqual(await readWeatherCadenceGithub({ ...readOptions, kind: 'owner-active-runs',
    activeRunStatus: 'in_progress', waitForInProgress: true,
    request: async () => readResponse(200, ++reads === 6 ? document : incomplete),
    wait: async milliseconds => { waits.push(milliseconds); },
  }), document);
  assert.equal(reads, 6);
  assert.deepEqual(waits, [1000, 2000, 5000, 10_000, 15_000]);
});

test('Recovery metadata reads only the exact first attempt and rejects a partial job inventory', async () => {
  const options = { ...readOptions, kind: 'recovery-jobs', recoveryRunId: '41123456789' };
  const jobs = { total_count: 1, jobs: [{ id: 1 }] };
  assert.deepEqual(await readWeatherCadenceGithub({ ...options, request: async (url, request) => {
    assert.equal(url, 'https://api.github.com/repos/owner/repository/actions/runs/41123456789/attempts/1/jobs?per_page=100');
    assert.equal(request.method, 'GET');
    return readResponse(200, jobs);
  } }), jobs);
  await assert.rejects(() => readWeatherCadenceGithub({ ...options,
    request: async () => readResponse(200, { ...jobs, total_count: 2 }) }),
  readCode('WEATHER_CADENCE_READ_METADATA_REJECTED'));
  await assert.rejects(() => readWeatherCadenceGithub({ ...options, recoveryRunId: '41123456789/attempts/2',
    request: async () => assert.fail('An unbound path must never be read') }),
  readCode('WEATHER_CADENCE_READ_ARGUMENT_REJECTED'));
});

test('A terminal owner order uses small pages of the pinned first attempt only', async () => {
  const run = {
    id: 41123456789, run_attempt: 1, head_sha: 'a'.repeat(40), head_branch: 'main',
    path: '.github/workflows/watch-missed-weather-schedule.yml', event: 'workflow_dispatch',
    status: 'completed', conclusion: 'failure', updated_at: '2026-12-04T00:40:04Z',
    repository: { full_name: readOptions.repository }, head_repository: { full_name: readOptions.repository },
  };
  const jobs = { total_count: 1, jobs: [{
    id: 1, run_id: run.id, run_attempt: 1, head_sha: run.head_sha, head_branch: 'main',
    name: 'dispatch', status: 'completed', conclusion: 'skipped', steps: [],
  }] };
  const root = 'https://api.github.com/repos/' + readOptions.repository + '/actions/runs/' + run.id;
  for (const rerun of [false, true]) {
    const calls = [];
    const response = readWeatherCadenceGithub({
      ...readOptions, kind: 'recovery-jobs', recoveryRunId: String(run.id), terminalRecoveryRun: run,
      request: async (url, request) => {
        assert.equal(request.method, 'GET');
        calls.push(url.slice(root.length));
        if (url === root) {
          return readResponse(200, rerun && calls.length > 1 ? { ...run, run_attempt: 2 } : run);
        }
        assert.equal(url, root + '/jobs?filter=latest&per_page=10&page=1');
        return readResponse(200, jobs);
      },
    });
    if (rerun) await assert.rejects(response, readCode('WEATHER_CADENCE_READ_METADATA_REJECTED'));
    else assert.deepEqual(await response, jobs);
    assert.deepEqual(calls, ['', '/jobs?filter=latest&per_page=10&page=1', '']);
  }
});

test('Cadence metadata retries only 502/503/504 with bounded delays and unchanged GET scope', async () => {
  for (const status of [502, 503, 504]) {
    const calls = [], waits = [];
    const result = await readWeatherCadenceGithub({ ...readOptions,
      request: async (url, options) => {
        calls.push({ url, options });
        return readResponse(calls.length === 1 ? status : 200);
      }, wait: async ms => { waits.push(ms); } });
    assert.deepEqual(result, { workflow_runs: [old] });
    assert.equal(calls.length, 2);
    assert.deepEqual(waits, [1000]);
    for (const { url, options } of calls) {
      assert.equal(url, 'https://api.github.com/repos/owner/repository/actions/workflows/run-current-weather-once.yml/runs?per_page=100');
      assert.equal(options.method, 'GET');
      assert.equal(options.redirect, 'error');
      assert.equal(options.cache, 'no-store');
      assert.ok(options.signal instanceof AbortSignal);
      assert.equal(options.headers['X-GitHub-Api-Version'], '2022-11-28');
    }
  }
  let calls = 0;
  const waits = [];
  await assert.rejects(readWeatherCadenceGithub({ ...readOptions,
    request: async () => { calls++; return readResponse(502); }, wait: async ms => { waits.push(ms); } }),
  readCode('WEATHER_CADENCE_READ_RETRY_EXHAUSTED'));
  assert.equal(calls, 3);
  assert.deepEqual(waits, [1000, 2000]);
  assert.match(cadenceReader, /AbortSignal\.timeout\(10_000\)/);
  assert.ok(5 * (3 * 10 + (1000 + 2000) / 1000) + 20 < 5 * 60);
});

test('Cadence auth, unknown HTTP/JSON/metadata and other network errors never retry', async () => {
  for (const [request, code] of [
    [async () => readResponse(401), 'WEATHER_CADENCE_READ_AUTH_REJECTED'],
    [async () => readResponse(403), 'WEATHER_CADENCE_READ_AUTH_REJECTED'],
    [async () => readResponse(429), 'WEATHER_CADENCE_READ_HTTP_REJECTED'],
    [async () => readResponse(500), 'WEATHER_CADENCE_READ_HTTP_REJECTED'],
    [async () => ({ status: 200, json: async () => { throw Error('PRIVATE_RESPONSE_CANARY'); } }), 'WEATHER_CADENCE_READ_JSON_REJECTED'],
    [async () => readResponse(200, null), 'WEATHER_CADENCE_READ_METADATA_REJECTED'],
    [async () => readResponse(200, { workflow_runs: null }), 'WEATHER_CADENCE_READ_METADATA_REJECTED'],
    [async () => { throw Error('PRIVATE_RESPONSE_CANARY'); }, 'WEATHER_CADENCE_READ_UNAVAILABLE'],
  ]) {
    let calls = 0;
    await assert.rejects(readWeatherCadenceGithub({ ...readOptions,
      request: (...args) => { calls++; return request(...args); },
      wait: async () => assert.fail('Rejected metadata must not wait') }), readCode(code));
    assert.equal(calls, 1, code);
  }
  await assert.rejects(readWeatherCadenceGithub({ ...readOptions, kind: 'workflow',
    request: async () => readResponse(200, { state: 'disabled_manually' }),
    wait: async () => assert.fail('Inactive workflow must not wait') }), readCode('WEATHER_CADENCE_READ_METADATA_REJECTED'));
  for (const kind of ['dispatches', '__proto__', 'https://example.invalid']) {
    await assert.rejects(readWeatherCadenceGithub({ ...readOptions, kind,
      request: async () => assert.fail('Unknown route must not request') }), readCode('WEATHER_CADENCE_READ_ARGUMENT_REJECTED'));
  }
});

test('Only the adapter own read timeout permits retry; exhaustion remains bounded', async () => {
  const originalTimeout = AbortSignal.timeout;
  AbortSignal.timeout = milliseconds => {
    assert.equal(milliseconds, 10_000);
    return AbortSignal.abort(new DOMException('OFFLINE_TIMEOUT_CANARY', 'TimeoutError'));
  };
  try {
    let calls = 0;
    const waits = [];
    await assert.rejects(readWeatherCadenceGithub({ ...readOptions,
      request: async (_url, { signal }) => { calls++; throw signal.reason; },
      wait: async ms => { waits.push(ms); } }), readCode('WEATHER_CADENCE_READ_RETRY_EXHAUSTED'));
    assert.equal(calls, 3);
    assert.deepEqual(waits, [1000, 2000]);
    await assert.rejects(readWeatherCadenceGithub({ ...readOptions,
      request: async () => { throw Error('FOREIGN_ERROR_AFTER_OWN_TIMEOUT'); },
      wait: async () => assert.fail('A coincident timeout must not relabel an unrelated error') }),
    readCode('WEATHER_CADENCE_READ_UNAVAILABLE'));
  } finally { AbortSignal.timeout = originalTimeout; }
  let calls = 0;
  await assert.rejects(readWeatherCadenceGithub({ ...readOptions,
    request: async () => { calls++; throw new DOMException('OFFLINE_ABORT_CANARY', 'AbortError'); },
    wait: async () => assert.fail('Foreign abort must not retry') }), readCode('WEATHER_CADENCE_READ_UNAVAILABLE'));
  assert.equal(calls, 1);
});

test('Actual cadence reader CLI emits one JSON document or a fixed private-safe error', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'rr-cadence-read-'));
  const hookFile = path.join(directory, 'offline-hook.mjs'), callsFile = path.join(directory, 'calls.json');
  await fs.writeFile(hookFile, `
import fs from 'node:fs';
let calls=0,waits=[];
const timer=globalThis.setTimeout;
globalThis.setTimeout=(cb,ms,...args)=>{if(ms===1000||ms===2000){waits.push(ms);queueMicrotask(()=>cb(...args));return 0;}return timer(cb,ms,...args);};
globalThis.fetch=async (url,options)=>{
  calls++;
  if(options.method!=='GET'||!String(url).startsWith('https://api.github.com/repos/owner/repository/actions/workflows/'))throw Error('PRIVATE_RESPONSE_CANARY');
  if(process.env.RR_CADENCE_CASE==='persistent')return new Response('PRIVATE_RESPONSE_CANARY',{status:502});
  if(process.env.RR_CADENCE_CASE==='auth')return new Response('PRIVATE_RESPONSE_CANARY',{status:403});
  if(process.env.RR_CADENCE_CASE==='malformed')return new Response('PRIVATE_RESPONSE_CANARY',{status:200});
  if(calls===1)return new Response('PRIVATE_RESPONSE_CANARY',{status:502});
  return new Response(JSON.stringify({workflow_runs:[]}),{status:200});
};
process.on('exit',()=>fs.writeFileSync(process.env.RR_CADENCE_CALLS,JSON.stringify({calls,waits})));
`);
  try {
    for (const [scenario, status, count, code] of [
      ['success', 0, 2, null], ['persistent', 1, 3, 'WEATHER_CADENCE_READ_RETRY_EXHAUSTED'],
      ['auth', 1, 1, 'WEATHER_CADENCE_READ_AUTH_REJECTED'], ['malformed', 1, 1, 'WEATHER_CADENCE_READ_JSON_REJECTED'],
    ]) {
      const result = spawnSync(process.execPath, ['--import', pathToFileURL(hookFile).href,
        'scripts/read-weather-cadence-github.mjs', 'manual'], { encoding: 'utf8', timeout: 3000,
        env: { ...process.env, GITHUB_REF: 'refs/heads/main', GITHUB_REPOSITORY: 'owner/repository',
          GH_TOKEN: 'OFFLINE_SYNTHETIC_TOKEN', RR_CADENCE_CASE: scenario, RR_CADENCE_CALLS: callsFile } });
      assert.equal(result.error, undefined);
      assert.equal(result.signal, null);
      assert.equal(result.status, status);
      assert.equal((result.stdout + result.stderr).includes('PRIVATE_RESPONSE_CANARY'), false);
      assert.equal(JSON.parse(await fs.readFile(callsFile, 'utf8')).calls, count);
      if (status === 0) { assert.deepEqual(JSON.parse(result.stdout), { workflow_runs: [] }); assert.equal(result.stderr, ''); }
      else { assert.equal(result.stdout, ''); assert.equal(result.stderr.trim(), `${code} manual`); }
    }
  } finally {
    for (const file of [hookFile, callsFile]) await fs.unlink(file);
    await fs.rmdir(directory);
  }
});

test('Cadence workflow retains both fresh gates and exactly one bounded POST without retry', () => {
  assert.equal((workflow.match(/node scripts\/read-weather-cadence-github\.mjs workflow/g) || []).length, 1);
  for (const kind of ['normal', 'manual']) assert.equal((workflow.match(new RegExp('node scripts/read-weather-cadence-github\\.mjs ' + kind, 'g')) || []).length, 2);
  assert.match(workflow, /default: false\s+type: boolean/);
  assert.match(workflow, /timeout-minutes: 5/);
  assert.match(workflow, /test "\$GITHUB_REF" = refs\/heads\/main/);
  const post = workflow.slice(workflow.indexOf('      - name: Dispatch one ordinary current-weather run'));
  assert.equal((post.match(/gh api --method POST/g) || []).length, 1);
  assert.match(post, /timeout --signal=KILL 20s gh api --method POST/);
  assert.match(post, /> \/dev\/null 2>&1; then/);
  assert.match(post, /WEATHER_CADENCE_DISPATCH_OUTCOME_UNKNOWN_DO_NOT_RETRY/);
  assert.doesNotMatch(post, /\b(?:for|while|until)\b|--retry/);
});

// Linux must execute the actual workflow blocks. Missing Bash/timeout is a
// failure there; Windows has no owned Bash runtime and reports this as pending.
test('Actual Bash caller retries reads but never repeats an uncertain dispatch', {
  skip: process.platform === 'win32' ? 'PENDING: actual Bash blocks require Linux CI' : false,
}, async () => {
  for (const command of ['bash', 'timeout']) {
    const probe = spawnSync(command, ['--version'], { encoding: 'utf8', timeout: 3000 });
    assert.equal(probe.error, undefined, `${command} is mandatory on Linux`);
    assert.equal(probe.status, 0);
  }
  const blocks = [...workflow.matchAll(/^        run: \|\r?\n((?:          [^\n]*(?:\n|$)|\r?\n)+)/gm)]
    .map(match => match[1].split(/\r?\n/).map(line => line.startsWith('          ') ? line.slice(10) : line).join('\n').trimEnd());
  const cadenceBlocks = blocks.filter(block => /read-weather-cadence-github\.mjs workflow/.test(block)
    || /normal-runs-recheck\.json/.test(block) || /gh api --method POST/.test(block));
  assert.equal(cadenceBlocks.length, 3);
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'rr-cadence-bash-'));
  const hook = path.join(dir, 'hook.mjs'), gh = path.join(dir, 'gh');
  const calls = path.join(dir, 'calls.jsonl'), writes = path.join(dir, 'writes.jsonl');
  const output = path.join(dir, 'output'), summary = path.join(dir, 'summary');
  const owned = [hook, gh, calls, writes, output, summary,
    ...['normal-runs.json', 'manual-runs.json', 'normal-runs-recheck.json', 'manual-runs-recheck.json'].map(f => path.join(dir, f))];
  await fs.writeFile(hook, String.raw`
import fs from 'node:fs';
import path from 'node:path';
const file=path.basename(process.argv[1]||'');
Date.now=()=>${base.nowMs};
const old=${JSON.stringify(old)};
const timer=globalThis.setTimeout;
globalThis.setTimeout=(cb,ms,...args)=>{if(ms===1000||ms===2000){queueMicrotask(()=>cb(...args));return 0;}return timer(cb,ms,...args);};
let attempts=0;
globalThis.fetch=async (url,options)=> {
  attempts++;
  const base='https://api.github.com/repos/owner/repository/actions/workflows/';
  if(options.method!=='GET'||!String(url).startsWith(base))throw Error('PRIVATE_FIXTURE_CANARY');
  const suffix=String(url).slice(base.length);
  if(!['run-current-weather-once.yml','update-and-deploy.yml/runs?per_page=100','run-current-weather-once.yml/runs?per_page=100'].includes(suffix))throw Error('PRIVATE_FIXTURE_CANARY');
  const scenario=process.env.RR_CADENCE_CASE,stage=process.env.RR_CADENCE_STAGE;
  fs.appendFileSync(process.env.RR_CADENCE_CALLS,JSON.stringify({file,stage,suffix,attempt:attempts})+'\n');
  if(scenario==='persistent')return new Response('PRIVATE_FIXTURE_CANARY',{status:502});
  if(scenario==='auth')return new Response('PRIVATE_FIXTURE_CANARY',{status:403});
  if(scenario==='transient'&&attempts===1)return new Response('PRIVATE_FIXTURE_CANARY',{status:502});
  if(!suffix.includes('/runs?'))return new Response(JSON.stringify({state:'active'}),{status:200});
  const rows=[old];
  if((scenario==='recheck-active'&&stage==='recheck'||scenario==='first-active')&&suffix.startsWith('run-current'))
    rows.push({...old,status:'in_progress',conclusion:null,created_at:'2026-09-28T00:18:00Z',updated_at:'2026-09-28T00:18:30Z'});
  return new Response(JSON.stringify({workflow_runs:rows}),{status:200});
};
if(file==='check-weather-cadence-watchdog.mjs')
  fs.appendFileSync(process.env.RR_CADENCE_CALLS,JSON.stringify({file,stage:process.env.RR_CADENCE_STAGE})+'\n');
`);
  await fs.writeFile(gh, String.raw`#!/usr/bin/env node
const fs=require('node:fs');
fs.appendFileSync(process.env.RR_CADENCE_WRITES,JSON.stringify(process.argv.slice(2))+'\n');
if(['unknown-post','raw-unknown-post','native-unknown-post'].includes(process.env.RR_CADENCE_CASE)){
  console.error('PRIVATE_FIXTURE_CANARY');process.exitCode=1;
}
`);
  await fs.chmod(gh, 0o700);
  const script = `export RR_CADENCE_STAGE=first\n${cadenceBlocks[0]}
first=$(sed -n 's/^dispatch=//p' "$GITHUB_OUTPUT")
if [ "$first" = true ]; then
  export RR_CADENCE_STAGE=recheck
  : > "$GITHUB_OUTPUT"
${cadenceBlocks[1]}
  second=$(sed -n 's/^dispatch=//p' "$GITHUB_OUTPUT")
  if [ "$second" = true ]; then
${cadenceBlocks[2]}
  fi
fi\n`;
  try {
    for (const [scenario, status, checkCount, writeCount, readCount] of [
      ['transient', 0, 2, 1, 10], ['first-active', 0, 1, 0, 3],
      ['recheck-active', 0, 2, 0, 5], ['persistent', 1, 0, 0, 3],
      ['auth', 1, 0, 0, 1], ['unknown-post', 1, 2, 1, 5],
      ['raw-ready', 0, 2, 1, 5], ['raw-cutoff', 0, 2, 0, 5],
      ['raw-missing-deadline', 1, 2, 0, 5], ['raw-unknown-post', 1, 2, 1, 5],
      ['native-ready', 0, 2, 1, 5], ['native-cutoff', 0, 2, 0, 5],
      ['native-missing-deadline', 1, 2, 0, 5], ['native-unknown-post', 1, 2, 1, 5],
    ]) {
      for (const file of [calls, writes, output, summary]) await fs.writeFile(file, '');
      const raw = scenario.startsWith('raw-'),native=scenario.startsWith('native-');
      const deadline = raw && scenario !== 'raw-missing-deadline'
        ? String(Date.now() + (scenario === 'raw-cutoff' ? 0 : 60_000)) : '';
      const nativeDeadline = native && scenario !== 'native-missing-deadline'
        ? String(Date.now() + (scenario === 'native-cutoff' ? 0 : 60_000)) : '';
      const result = spawnSync('bash', ['-c', script], { encoding: 'utf8', timeout: 10_000,
        env: { ...process.env, NODE_OPTIONS: `--import=${pathToFileURL(hook).href}`,
          PATH: dir + path.delimiter + path.dirname(process.execPath) + path.delimiter + process.env.PATH,
          GITHUB_REF: 'refs/heads/main', GITHUB_REPOSITORY: 'owner/repository',
          GH_TOKEN: 'OFFLINE_SYNTHETIC_TOKEN', RUNNER_TEMP: dir,
          GITHUB_OUTPUT: output, GITHUB_STEP_SUMMARY: summary,
          RAW_RETRY_SOURCE: raw ? String(ownerRetryFailure.id) : '', RAW_RETRY_DEADLINE: deadline,
          NATIVE_RESERVE: native?'true':'false',NATIVE_RESERVE_DEADLINE:nativeDeadline,
          RR_CADENCE_CASE: scenario, RR_CADENCE_CALLS: calls, RR_CADENCE_WRITES: writes } });
      assert.equal(result.error, undefined, scenario);
      assert.equal(result.signal, null, scenario);
      assert.equal(result.status, status, scenario);
      assert.equal((result.stdout + result.stderr).includes('PRIVATE_FIXTURE_CANARY'), false);
      const rows = (await fs.readFile(calls, 'utf8')).trim().split('\n').filter(Boolean).map(JSON.parse);
      const actualChecks = rows.filter(row => row.file === 'check-weather-cadence-watchdog.mjs');
      const actualWrites = (await fs.readFile(writes, 'utf8')).trim().split('\n').filter(Boolean).map(JSON.parse);
      assert.equal(actualChecks.length, checkCount, scenario);
      assert.equal(rows.filter(row => row.file === 'read-weather-cadence-github.mjs').length, readCount, scenario);
      assert.equal(actualWrites.length, writeCount, scenario);
      if (checkCount === 2) assert.deepEqual(actualChecks.map(row => row.stage), ['first', 'recheck']);
      if (writeCount) assert.deepEqual(actualWrites[0], ['api', '--method', 'POST', '-H',
        'Accept: application/vnd.github+json', '-H', 'X-GitHub-Api-Version: 2022-11-28',
        'repos/owner/repository/actions/workflows/run-current-weather-once.yml/dispatches',
        '-f', 'ref=main', '-F', 'inputs[quick_confirmation]=false']);
      if (scenario.endsWith('unknown-post')) assert.match(result.stderr, /WEATHER_CADENCE_DISPATCH_OUTCOME_UNKNOWN_DO_NOT_RETRY/);
      if (scenario === 'raw-cutoff') assert.match(result.stdout, /RAW_READER_RETRY_CADENCE_END_NEAR_NO_DISPATCH/);
      if (scenario === 'native-cutoff') assert.match(result.stdout, /NATIVE_RESERVE_CADENCE_END_NEAR_NO_DISPATCH/);
    }
  } finally {
    for (const file of owned) await fs.unlink(file).catch(error => { if (error.code !== 'ENOENT') throw error; });
    await fs.rmdir(dir);
  }
});

// Exercise the actual owner-alert caller with a bounded, network-free API seam.
// Fixtures are synthetic metadata, never production logs or weather payloads.
const alertHead = 'a'.repeat(40);
const alertBase = `/repos/${WEATHER_FAILURE_REPOSITORY}`;
const alertRun = {
  id: 123, run_attempt: 1, head_branch: 'main', head_sha: 'b'.repeat(40),
  path: '.github/workflows/run-current-weather-once.yml', event: 'workflow_dispatch',
  status: 'completed', conclusion: 'failure',
  repository: { id: 1306858343, full_name: WEATHER_FAILURE_REPOSITORY },
  head_repository: { id: 1306858343, full_name: WEATHER_FAILURE_REPOSITORY },
  html_url: `https://github.com/${WEATHER_FAILURE_REPOSITORY}/actions/runs/123`,
};
function alertApi({ candidate = alertRun, renewed = candidate, rows = [],
  mainHeads = [alertHead, alertHead], createError = false, createdFields = {},
  verifiedFields = {}, allowScheduledWatchdog = false, cadenceJobs, expectedIssue } = {}) {
  const calls = [];
  let reads = 0, heads = 0;
  const issue = expectedIssue ?? weatherFailureIssue(allowScheduledWatchdog ? candidate : alertRun, { allowScheduledWatchdog });
  const saved = { ...issue, number: 7, user: { login: 'github-actions[bot]' },
    assignees: [{ login: WEATHER_FAILURE_OWNER }] };
  const get = async route => {
    calls.push({ method: 'GET', route });
    if (route === alertBase) return { id: 1306858343, full_name: WEATHER_FAILURE_REPOSITORY,
      default_branch: 'main', has_issues: true };
    if (route === `${alertBase}/git/ref/heads/main`) return { object: { sha: mainHeads[heads++] } };
    if (route === `${alertBase}/actions/runs/123`) return structuredClone(reads++ ? renewed : candidate);
    if (route === `${alertBase}/actions/runs/123/attempts/1/jobs?per_page=100`) return structuredClone(cadenceJobs);
    if (route.startsWith(`${alertBase}/issues?`)) return structuredClone(rows);
    if (route === `${alertBase}/assignees/${WEATHER_FAILURE_OWNER}`) return null;
    if (route === `${alertBase}/issues/7`) return { ...saved, ...verifiedFields };
    assert.fail(`Unexpected metadata route: ${route}`);
  };
  const post = async (route, body) => {
    calls.push({ method: 'POST', route, body: structuredClone(body) });
    assert.equal(route, `${alertBase}/issues`);
    assert.deepEqual(body, issue);
    if (createError) throw new Error('SYNTHETIC_PRIVATE_ERROR_MUST_NOT_ESCAPE');
    return { ...saved, ...createdFields };
  };
  return { calls, get, post, invoke: () => notifyWeatherFailure({ runId: 123,
    eventAttempt: 1, sourceHead: alertHead, get, post, allowScheduledWatchdog }) };
}
const alertCode = code => error => error?.alertCode === code && error.message === code;
const writes = api => api.calls.filter(call => call.method === 'POST');

const staleManifest = { schemaVersion: 4, complete: true, zoneCount: 210, coastalPartCount: 673,
  datasetId: 'private-test-field', productionReferenceAt: '2021-01-01T04:00:00Z' };
const staleIssue = {
  title: 'RavRadars prognose bygger på vejr fra mindst ni timer siden',
  body: 'Offentlig prognosereference 2021-01-01T04:00:00.000Z.\n\nKontrollér den seneste vejrvagt og den seneste udgivelse.\n\nhttps://ravradar.dk/data/live/manifest.json\n\n<!-- ravradar-public-forecast-stale:2021-01-01T04:00:00.000Z -->',
  assignees: [WEATHER_FAILURE_OWNER],
};

function recoveryFixture(template = weatherFailureIssue(alertRun)) {
  const at = time => '2021-01-01T' + time + ':00Z';
  const bot = { id:41898282, login:'github-actions[bot]' };
  const run = { ...alertRun, id:124, workflow_id:361561138, actor:bot, triggering_actor:bot,
    conclusion:'success', created_at:at('12:21') };
  const jobs = [
    ['Build and prepare weather production through reusable workflow / build-and-prepare',
      'Update central weather cache','13:30','14:15'],
    ['Deploy prepared Pages artifact through reusable workflow / Deploy prepared Pages artifact',
      'Verify deployed exact model, implementation and 210/673 artifact','14:55','14:59'],
    ['Require a verified current-weather deployment',
      'Summarize and require the complete normal production path','15:02','15:03'],
  ].map(([name,step,start,stop],i)=>({ name, id:i+1, run_id:run.id, run_attempt:1,
    head_branch:'main', head_sha:run.head_sha, status:'completed', conclusion:'success',
    steps:[{name:step,status:'completed',conclusion:'success',started_at:at(start),completed_at:at(stop)}] }));
  const row = { ...template, number:7, user:bot, state:'open', comments:0, locked:false, labels:[],
    assignees:[{login:WEATHER_FAILURE_OWNER}],created_at:at('10:05'),updated_at:at('10:05') };
  const manifest = { ...staleManifest, productionReferenceAt:at('12:00'),
    generatedAt:at('14:02'),datasetId:'rr-20210101140200-210' };
  const state = { run, row, jobs, manifest, nowMs:Date.parse(at('17:37')), writes:[],
    original:{...alertRun,updated_at:at('10:03')} };
  const api = alertApi();
  state.check = () => {
    let runs = 0, manifests = 0;
    return resolveRecoveredWeatherAlert({ sourceHead:alertHead,nowMs:state.nowMs,
      readManifest: async () => manifests++ && state.confirmed ? state.confirmed : state.manifest,
      get: async route => {
        if (route.startsWith(alertBase + '/issues?')) return [structuredClone(state.row)];
        if (route === alertBase + '/actions/runs/123') return state.original;
        if (route.startsWith(alertBase + '/actions/workflows/run-current-weather-once.yml/runs?')) {
          return {workflow_runs:[runs++ && state.rechecked ? state.rechecked : state.run]};
        }
        if (route === alertBase + '/actions/runs/124/attempts/1/jobs?per_page=100') return {jobs,total_count:3};
        if (route === alertBase + '/issues/7') return state.current ?? state.row;
        return api.get(route);
      },
      close: async route => {
        state.writes.push(route);
        if (!state.uncertain) state.current = {...row,state:'closed',state_reason:'completed'};
      },
    });
  };
  return state;
}

test('only an untouched bot alert closes after a newer normal deployment and matching public reference', async () => {
  for (const template of [weatherFailureIssue(alertRun), staleIssue]) {
    const state = recoveryFixture(template);
    assert.deepEqual(await state.check(),{status:'RECOVERED', issueNumber:7,verifiedRunId:124});
    assert.deepEqual(state.writes,[alertBase + '/issues/7']);
  }
});

test('never close a manual, edited, discussed or newly changed issue', async () => {
  for (const fields of [{user:{login:'human'}},{labels:[{}]},{comments:1},{locked:true},{milestone:{}},
    {state:'closed'},{title:'edited'},{body:'edited'},{pull_request:{}},{assignees:[]},
    {updated_at:'2021-01-01T10:06:00Z'}]) {
    for (const late of [false,true]) {
      const state = recoveryFixture();
      if (late) state.current = {...state.row,...fields};
      else Object.assign(state.row,fields);
      assert.equal(await state.check(),null);
      assert.deepEqual(state.writes,[]);
    }
  }
});

test('green alone, old weather, missing steps and changing evidence cannot close an alarm', async () => {
  for (const change of [
    s=>{s.original.updated_at=s.manifest.productionReferenceAt;},
    s=>{s.original.conclusion='success';},
    s=>{s.nowMs+=3600000;},
    s=>{s.manifest.productionReferenceAt='2021-01-01T08:00:00Z';},
    s=>{s.manifest.datasetId='other';},
    s=>{s.manifest.generatedAt='2021-01-01T14:45:00Z';s.manifest.datasetId='rr-20210101144500-210';},
    s=>{s.run.conclusion='failure';},
    s=>{s.run.run_attempt++;},
    s=>{s.run.actor={id:123};},
    s=>{s.jobs[0].steps=[];},
    s=>{s.jobs[1].steps[0].conclusion='skipped';},
    s=>{s.jobs[2].head_sha=alertHead;},
    s=>{s.rechecked={...s.run,id:125};},
    s=>{s.confirmed={...s.manifest,datasetId:'other'};},
  ]) {
    const state = recoveryFixture();
    change(state);
    assert.equal(await state.check(),null);
    assert.deepEqual(state.writes,[]);
  }
  const state = recoveryFixture();
  state.uncertain = true;
  await assert.rejects(state.check(),alertCode('ALERT_CLOSE_UNCONFIRMED'));
  assert.equal(state.writes.length,1);
});

test('Freshness alarm rechecks the published weather clock and deduplicates across code-only deployments', async () => {
  const fresh = { ...staleManifest, productionReferenceAt: '2021-01-01T08:00:00Z' };
  const codeOnly = { ...staleManifest, datasetId: 'other-test-field', generatedAt: '2021-01-01T12:59:00Z' };
  for (const [first, second, result, postCount] of [
    [fresh, fresh, 'PUBLIC_FORECAST_FRESH', 0],
    [staleManifest, fresh, 'ALERT_EVIDENCE_CHANGED', 0],
    [staleManifest, codeOnly, 'CREATED', 1],
  ]) {
    const api = alertApi({ expectedIssue: staleIssue });
    const values = [first, second];
    const receipt = await notifyStalePublicForecast({ sourceHead: alertHead, get: api.get, post: api.post,
      nowMs: at('2021-01-01T13:00:00Z'), readManifest: async () => values.shift() });
    assert.equal(receipt.reason ?? receipt.status, result);
    assert.equal(writes(api).length, postCount);
    assert.equal(values.length, first === fresh ? 1 : 0);
  }
  const storedIssue = { ...staleIssue, number: 7, state: 'closed', user: { login: 'github-actions[bot]' },
    assignees: [{ login: WEATHER_FAILURE_OWNER }] };
  const already = alertApi({ expectedIssue: staleIssue, rows: [storedIssue] });
  const options = { sourceHead: alertHead, get: already.get, post: already.post,
    nowMs: at('2021-01-01T13:00:00Z'), readManifest: async () => codeOnly };
  assert.equal((await notifyStalePublicForecast(options)).status, 'EXISTING');
  assert.equal(writes(already).length, 0);
  for (const field of [{ productionReferenceAt: '2021-01-02T04:00:00Z' }, { productionReferenceAt: '2020-02-31T04:00:00Z' },
    { productionReferenceAt: null }, { complete: false }, { coastalPartCount: 672 }, { datasetId: '' }]) {
    const unverified = alertApi();
    await assert.rejects(notifyStalePublicForecast({ ...options, get: unverified.get, post: unverified.post,
      readManifest: async () => ({ ...staleManifest, ...field }) }), alertCode('PUBLIC_FORECAST_REFERENCE_UNVERIFIED'));
    assert.equal(writes(unverified).length, 0);
  }
});

const sampleData = { conditions: Buffer.from('public-conditions-fixture'), current: Buffer.from('public-map-current'), previous: Buffer.from('public-map-previous') };
const sampleDigest = bytes => createHash('sha256').update(bytes).digest('hex');
const sampleDescriptor = bytes => ({ path:'./forecast/' + sampleDigest(bytes) + '.json',sha256:sampleDigest(bytes),bytes:bytes.length });
const sampleNow = at('2021-01-01T13:20:00Z');
const sampleHour = '2021-01-01T13:00:00.000Z';
const previousHour = '2021-01-01T12:00:00.000Z';
const sampleManifest = {...staleManifest, productionReferenceAt:'2021-01-01T12:00:00.000Z',
  generatedAt:'2021-01-01T12:55:00.000Z',datasetId:'rr-20210101125500-210',
  conditionsPath:'./public-conditions.json',publicConditionsSha256:sampleDigest(sampleData.conditions),
  publicConditionsBytes:sampleData.conditions.length,
  detailDelivery:{mapHours:{[sampleHour]:sampleDescriptor(sampleData.current),[previousHour]:sampleDescriptor(sampleData.previous)}}};
const newSampleManifest = {...sampleManifest, generatedAt:'2021-01-01T13:19:00.000Z',datasetId:'rr-20210101131900-210'};
const sampleIssue = (hour=sampleHour) => ({
  title:'RavRadars offentlige prognosefiler kunne ikke verificeres',
  body:'Offentlig prognosereference ' + sampleManifest.productionReferenceAt + '.\nKontrolleret korttime ' + hour
    + '.\n\nPrognoseoversigten eller korttimen kunne ikke læses med den forventede størrelse og kontrolsum ved flere adskilte opslag. Kontrollér den offentlige levering og GitHub Pages.\n\nhttps://ravradar.dk/data/live/manifest.json\n\n<!-- ravradar-public-delivery-unverified:' + sampleManifest.datasetId + ' -->',
  assignees:[WEATHER_FAILURE_OWNER],
});
function sampleFixture({ manifests=[sampleManifest], defectRounds=[], defect='digest', badPreviousHour=false, api=alertApi({expectedIssue:sampleIssue()}) } = {}) {
  const waits=[], fileReads=[]; let reads=0;
  const readManifest=async()=>structuredClone(manifests[Math.min(reads++,manifests.length-1)]);
  const readBytes=async(url, bytes)=>{
    const round=Math.floor((reads-1)/2);
    fileReads.push(url);
    const parsed=new URL(url);
    const item = parsed.pathname.endsWith('/public-conditions.json') ? sampleData.conditions :
      parsed.pathname.endsWith(sampleDigest(sampleData.previous)+'.json') ? sampleData.previous :
      parsed.pathname.endsWith(sampleDigest(sampleData.current)+'.json') ? sampleData.current : assert.fail('Unexpected sample URL');
    assert.equal(parsed.origin,'https://ravradar.dk');assert.equal(item.length,bytes);
    const manifest=manifests[Math.min(reads-1,manifests.length-1)];
    assert.equal(parsed.search,'?'+new URLSearchParams({dataset:manifest.datasetId,sha:sampleDigest(item)}));
    if(item===sampleData.previous&&badPreviousHour)return null;
    if(item===sampleData.conditions&&defectRounds.includes(round)) {
      if(defect==='transport')throw Error('PRIVATE_FIXTURE_CANARY');
      if(defect==='empty')return Buffer.alloc(0);
      if(defect==='missing')return null;
      return Buffer.alloc(bytes,90);
    }
    return item;
  };
  const invoke=()=>monitorPublicDelivery({sourceHead:alertHead,get:api.get,post:api.post,
    close:api.close??(()=>assert.fail('Unqualified closure')),readManifest,readBytes,nowMs:sampleNow,
    wait:async ms=>waits.push(ms)});
  return { invoke, api, waits, fileReads, get reads(){return reads;} };
}

test('Public delivery samples only the ordinary conditions and current map file; transient mismatch or generation switch does not open an alarm',async()=>{
  const healthy=sampleFixture();
  assert.equal((await healthy.invoke()).status,'PUBLIC_DELIVERY_SAMPLE_VERIFIED');
  assert.equal(healthy.reads,2);assert.equal(healthy.fileReads.length,2);assert.equal(writes(healthy.api).length,0);
  const transient=sampleFixture({defectRounds:[0]});
  assert.equal((await transient.invoke()).status,'PUBLIC_DELIVERY_SAMPLE_VERIFIED');
  assert.deepEqual(transient.waits,[90000]);assert.equal(writes(transient.api).length,0);
  for(const manifests of [[sampleManifest,newSampleManifest],[sampleManifest,sampleManifest,newSampleManifest]]){
    const switching=sampleFixture({manifests,defectRounds:[0]});
    assert.equal((await switching.invoke()).reason,'PUBLIC_DELIVERY_GENERATION_CHANGED');
    assert.equal(writes(switching.api).length,0);
  }
  const unsafe=structuredClone(sampleManifest);unsafe.detailDelivery.mapHours[sampleHour].path='https://evil.invalid/private';
  const unsupported=sampleFixture({manifests:[unsafe]});
  await assert.rejects(unsupported.invoke(),alertCode('PUBLIC_DELIVERY_SAMPLE_UNVERIFIED'));
  assert.equal(unsupported.fileReads.length,0);assert.equal(writes(unsupported.api).length,0);
});

test('Persistent public delivery failures are confirmed against one unchanged generation before a single owner alarm',async()=>{
  for(const defect of ['digest','empty','missing','transport']) {
    const bad=sampleFixture({defectRounds:[0,1,2,3],defect});
    assert.equal((await bad.invoke()).status,'CREATED');
    assert.deepEqual(bad.waits,[90000,90000]);assert.equal(bad.reads,8);assert.equal(bad.fileReads.length,8);
    assert.equal(writes(bad.api).length,1);assert.deepEqual(writes(bad.api)[0].body,sampleIssue());
  }
  const corrected=sampleFixture({defectRounds:[0,1,2]});
  assert.equal((await corrected.invoke()).reason,'ALERT_EVIDENCE_CHANGED');assert.equal(writes(corrected.api).length,0);
  const duplicate=sampleFixture({defectRounds:[0,1,2],api:alertApi({expectedIssue:sampleIssue(),rows:[{...sampleIssue(),number:7,user:{login:'github-actions[bot]'},assignees:[{login:WEATHER_FAILURE_OWNER}]}]})});
  assert.equal((await duplicate.invoke()).status,'EXISTING');assert.equal(writes(duplicate.api).length,0);
});

test('A public delivery alarm closes only after the actual originally affected hour or a newer generation verifies',async()=>{
  for (const scenario of ['same','newer','edited','still-broken','changed-before-close']) {
    const edited=scenario==='edited';
    const row={...sampleIssue(previousHour),number:7,state:'open',user:{login:'github-actions[bot]',id:41898282},
      comments:0,locked:false,labels:[],milestone:null,created_at:'2021-01-01T13:01:00Z',updated_at:edited?'2021-01-01T13:02:00Z':'2021-01-01T13:01:00Z',
      assignees:[{login:WEATHER_FAILURE_OWNER}]};
    const normal=alertApi();let closed=0;
    const api={...normal,get:async route=>{
      if(route.startsWith(alertBase+'/issues?'))return [row];
      if(route===alertBase+'/issues/7')return {...row};
      return normal.get(route);
    },close:async route=>{assert.equal(route,alertBase+'/issues/7');closed++;row.state='closed';row.state_reason='completed';}};
    const manifests=scenario==='newer'?[newSampleManifest]:scenario==='changed-before-close'?[sampleManifest,sampleManifest,newSampleManifest]:[sampleManifest];
    const recovered=sampleFixture({api,manifests,badPreviousHour:scenario==='still-broken'});const receipt=await recovered.invoke();
    const shouldClose=['same','newer'].includes(scenario);
    assert.equal(receipt.status,'PUBLIC_DELIVERY_SAMPLE_VERIFIED');
    assert.equal(closed,shouldClose?1:0);assert.equal(receipt.recoveredIssue,shouldClose?7:undefined);
    assert.equal(recovered.fileReads.some(url=>new URL(url).pathname.endsWith(sampleDigest(sampleData.previous)+'.json')),['same','still-broken'].includes(scenario));
    assert.equal(writes(api).length,0);
  }
});

test('Owner alert emits only the approved fixed link/status and assignment', () => {
  const canary = 'SYNTHETIC_PRIVATE_PAYLOAD_MUST_NOT_ESCAPE';
  const candidate = { ...alertRun, display_title: canary, name: canary,
    actor: { login: canary }, triggering_actor: { login: canary }, error: canary };
  for (const conclusion of ['failure', 'timed_out', 'startup_failure']) {
    const issue = weatherFailureIssue({ ...candidate, conclusion });
    assert.deepEqual(Object.keys(issue), ['title', 'body', 'assignees']);
    assert.deepEqual(issue.assignees, [WEATHER_FAILURE_OWNER]);
    assert.equal(issue.body, `Vejrhentning: ${alertRun.html_url}\n\nStatus: ${conclusion}\n\n<!-- ravradar-weather-failure:123 -->`);
    assert.equal(JSON.stringify(issue).includes(canary), false);
  }
  for (const fields of [{ status: 'in_progress', conclusion: null },
    { conclusion: 'success' }, { conclusion: 'cancelled' }, { conclusion: 'skipped' }]) {
    assert.equal(weatherFailureIssue({ ...alertRun, ...fields }), null);
  }
});

test('Owner alert rejects other repositories, forks, workflows and untrusted identities', () => {
  for (const fields of [{ id: 0 }, { id: '123' }, { run_attempt: 1.5 },
    { repository: { ...alertRun.repository, id: 1 } },
    { head_repository: { ...alertRun.head_repository, full_name: 'other/RavRadar' } },
    { head_branch: 'feature' }, { event: 'pull_request' }, { head_sha: 'bad' },
    { path: '.github/workflows/update-weather.yml' }]) {
    assert.throws(() => weatherFailureIssue({ ...alertRun, ...fields }), alertCode('RUN_SCOPE_REJECTED'));
  }
  assert.throws(() => weatherFailureIssue({ ...alertRun, html_url: 'https://example.invalid/private' }),
    alertCode('RUN_URL_REJECTED'));
});

test('Owner alert makes one metadata-only write and verifies persisted assignment', async () => {
  const api = alertApi();
  assert.deepEqual(await api.invoke(), { status: 'CREATED', issueNumber: 7, runId: 123,
    privatePayloadIncluded: false, websiteChanged: false, emailReceiptVerified: false });
  assert.equal(writes(api).length, 1);
  assert.equal(api.calls.at(-1).route, `${alertBase}/issues/7`);
  assert.equal(api.calls.some(call => /logs|artifacts|caches|dispatches|contents/.test(call.route)), false);
});

test('A scheduled watchdog alert requires proof that this exact attempt skipped ordinary dispatch', async () => {
  const candidate = { ...alertRun, path: '.github/workflows/watch-missed-weather-schedule.yml',
    workflow_id: 368678463, display_title: 'Guard external RavRadar weather cadence',
    created_at: '2026-12-12T20:19:09Z', actor: { id: 307218967 }, triggering_actor: { id: 307218967 } };
  const skippedDispatch = { id: 77, name: 'dispatch', run_id: 123, run_attempt: 1,
    head_sha: candidate.head_sha, head_branch: 'main', status: 'completed', conclusion: 'skipped', steps: [] };
  const inspect = { ...skippedDispatch, id: 78, name: 'Inspect scheduled weather start', conclusion: 'failure' };
  const jobs = (...items) => ({ total_count: items.length, jobs: items });
  const runAlert = (fields, cadenceJobs) => alertApi({
    candidate: { ...candidate, ...fields }, allowScheduledWatchdog: true, cadenceJobs,
  });
  const schedule = await fs.readFile('.github/workflows/watch-missed-weather-schedule.yml', 'utf8');
  assert.match(schedule, /run-name: .*\|\| 'Guard external RavRadar weather cadence'/);
  assert.match(schedule, /name: \$\{\{ github\.event_name == 'schedule' && 'Inspect scheduled weather start' \|\| inputs\.external_watchdog == true && inputs\.owner_start_now != true && inputs\.recovery_source_run_id == '' && inputs\.owner_retry_after_failed_run_id == '' && inputs\.raw_reader_retry_source_run_id == '' && 'Inspect scheduled weather start' \|\| 'inspect' \}\}/);
  const accepted = runAlert({}, jobs(inspect, skippedDispatch));
  assert.equal((await accepted.invoke()).status, 'CREATED');
  assert.deepEqual(writes(accepted)[0].body, {
    title: 'RavRadar vejrvagt 123: fejl',
    body: `Vejrvagt: ${alertRun.html_url}\n\nStatus: failure\n\n<!-- ravradar-weather-failure:123 -->`,
    assignees: [WEATHER_FAILURE_OWNER],
  });
  const skippedStep = { name: 'Dispatch one ordinary current-weather run', status: 'completed', conclusion: 'skipped' };
  const nativeFields={event:'schedule',display_title:'Guard native RavRadar reserve',created_at:'2026-12-12T20:57:09Z'};
  const native=runAlert(nativeFields,jobs(inspect,skippedDispatch));
  assert.equal((await native.invoke()).status,'CREATED');assert.equal(writes(native).length,1);
  const nativeActor=runAlert({...nativeFields,actor:{id:99},triggering_actor:{id:99}},jobs(inspect,skippedDispatch));
  assert.equal((await nativeActor.invoke()).status,'CREATED');
  for(const invalid of [{...nativeFields,actor:{id:99},triggering_actor:{id:98}},{...nativeFields,created_at:'2026-12-12T20:56:59Z'},{...nativeFields,created_at:'2026-12-12T21:17:00Z'},{...nativeFields,display_title:'Guard external RavRadar weather cadence'}]){
    const blocked=runAlert(invalid,jobs(inspect,skippedDispatch));assert.equal((await blocked.invoke()).status,'SKIPPED');assert.equal(writes(blocked).length,0);
  }
  const beforeDispatch = runAlert({}, jobs({ ...inspect, conclusion: 'success' },
    { ...skippedDispatch, conclusion: 'failure', steps: [skippedStep] }));
  assert.equal((await beforeDispatch.invoke()).status, 'CREATED');
  for (const fields of [
    { display_title: 'Owner weather request' }, { display_title: 'Manual RavRadar weather start' },
    { display_title: 'Retry weather after an exact pre-DMI RAW reader hold' },
    { workflow_id: 1 }, { actor: { id: 1 } }, { triggering_actor: { id: 1 } },
    { created_at: '2026-12-12T20:26:09Z' }, { run_attempt: 2 },
  ]) {
    const ignored = runAlert(fields, jobs(inspect, skippedDispatch));
    assert.equal((await ignored.invoke()).status, 'SKIPPED');
    assert.equal(writes(ignored).length, 0);
    assert.equal(ignored.calls.some(call => call.route.includes('/jobs?')), false);
  }
  for (const view of [
    jobs(),
    jobs(skippedDispatch),
    jobs({ ...inspect, name: 'inspect' }, skippedDispatch),
    jobs(inspect, inspect, skippedDispatch),
    jobs(inspect, skippedDispatch, skippedDispatch),
    { total_count: 3, jobs: [inspect, skippedDispatch] },
    jobs(inspect, { ...skippedDispatch, run_attempt: 2 }),
    jobs(inspect, { ...skippedDispatch, conclusion: 'failure', steps: [] }),
    ...['success', 'failure', 'timed_out', 'cancelled'].map(conclusion =>
      jobs(inspect, { ...skippedDispatch, conclusion: 'failure', steps: [{ ...skippedStep, conclusion }] })),
  ]) {
    const ignored = runAlert({}, view);
    assert.deepEqual(await ignored.invoke(), { status: 'SKIPPED', reason: 'WATCHDOG_NO_DISPATCH_NOT_PROVED' });
    assert.equal(writes(ignored).length, 0);
  }
  assert.throws(() => weatherFailureIssue(candidate), alertCode('RUN_SCOPE_REJECTED'));
});

test('Closed assigned owner alert is deduplicated; old attempt and success never write', async () => {
  const issue = weatherFailureIssue(alertRun);
  const api = alertApi({ rows: [{ ...issue, number: 9, state: 'closed',
    user: { login: 'github-actions[bot]' }, assignees: [{ login: WEATHER_FAILURE_OWNER }] }] });
  assert.deepEqual(await api.invoke(), { status: 'EXISTING', issueNumber: 9, runId: 123,
    privatePayloadIncluded: false });
  assert.equal(writes(api).length, 0);
  for (const [candidate, reason] of [[{ ...alertRun, run_attempt: 2 }, 'ATTEMPT_SUPERSEDED'],
    [{ ...alertRun, conclusion: 'success' }, 'NOT_COMPLETED_FAILURE']]) {
    const skipped = alertApi({ candidate });
    assert.deepEqual(await skipped.invoke(), { status: 'SKIPPED', reason });
    assert.equal(writes(skipped).length, 0);
  }
});

test('Changed live run/main and bounded incomplete issue inventory fail before create', async () => {
  for (const [settings, code] of [
    [{ renewed: { ...alertRun, run_attempt: 2 } }, 'RUN_CHANGED_BEFORE_CREATE'],
    [{ renewed: { ...alertRun, conclusion: 'success' } }, 'RUN_CHANGED_BEFORE_CREATE'],
    [{ renewed: { ...alertRun, head_sha: 'd'.repeat(40) } }, 'RUN_CHANGED_BEFORE_CREATE'],
    [{ mainHeads: [alertHead, 'c'.repeat(40)] }, 'SOURCE_HEAD_CHANGED'],
    [{ rows: Array.from({ length: 100 }, (_, index) => ({ number: index + 1, title: 'other' })) },
      'ISSUE_LIST_BOUND_NO_CREATE'],
  ]) {
    const api = alertApi(settings);
    await assert.rejects(api.invoke(), alertCode(code));
    assert.equal(writes(api).length, 0);
    if (code === 'ISSUE_LIST_BOUND_NO_CREATE') {
      assert.equal(api.calls.filter(call => call.route.startsWith(`${alertBase}/issues?`)).length, 100);
    }
  }
});

test('Unknown create outcome or failed readback never retries or echoes the primary error', async () => {
  for (const [settings, code] of [
    [{ createError: true }, 'ISSUE_CREATE_OUTCOME_UNKNOWN_DO_NOT_RETRY'],
    [{ createdFields: { assignees: [] } }, 'ISSUE_CREATE_OUTCOME_UNKNOWN_DO_NOT_RETRY'],
    [{ verifiedFields: { assignees: [] } }, 'ISSUE_VERIFY_FAILED_DO_NOT_RETRY'],
    [{ verifiedFields: { pull_request: {} } }, 'ISSUE_VERIFY_FAILED_DO_NOT_RETRY'],
  ]) {
    const api = alertApi(settings);
    await assert.rejects(api.invoke(), alertCode(code));
    assert.equal(writes(api).length, 1);
  }
  const api = alertApi({ rows: [{ ...weatherFailureIssue(alertRun), number: 9,
    user: { login: 'github-actions[bot]' }, assignees: [] }] });
  await assert.rejects(api.invoke(), alertCode('EXISTING_ISSUE_NOT_ASSIGNED'));
  assert.equal(writes(api).length, 0);
});

test('Owner alarm workflow uses default-branch code without production writes or website messages', async () => {
  const alarm = await fs.readFile('.github/workflows/notify-weather-failure.yml', 'utf8');
  assert.match(alarm, /workflows: \[Run current RavRadar weather once, Guard external RavRadar weather cadence\]/);
  assert.match(alarm, /types: \[completed\]/);
  assert.match(alarm, /schedule:\s+- cron: '37 1,5,9,13,17,21 \* \* \*'/);
  assert.match(alarm, /github\.event_name == 'schedule'/);
  assert.match(alarm, /contents: read\s+actions: read\s+issues: write/);
  assert.match(alarm, /group: ravradar-weather-failure-owner-alert\s+queue: max\s+cancel-in-progress: false/);
  assert.match(alarm, /ref: \$\{\{ github\.sha \}\}/);
  assert.doesNotMatch(alarm, /workflow_run\.head_sha|secrets\.|upload-artifact|download-artifact|weather-production|update-dmi|supabase|deploy-pages|send-mail|smtp/i);
  assert.equal((alarm.match(/run: node scripts\/notify-weather-failure\.mjs/g) || []).length, 1);
});

test('Bot-started ordinary failure explicitly dispatches the existing alert, without a weather retry', async () => {
  const caller = ordinaryWeather;
  const alarm = await fs.readFile('.github/workflows/notify-weather-failure.yml', 'utf8');
  const tail = caller.slice(caller.indexOf('\n  notify-owner-failure:'));
  assert.ok(caller.includes('\n  notify-owner-failure:'), 'A workflow_run event alone is not a bot-started failure handoff.');
  const dependencies = tail.match(/^    needs: (.+)$/m)?.[1].replace(/^\[|\]$/g, '').split(', ');
  assert.ok(dependencies?.includes('terminal-outcome'));
  const completed = new Set(['terminal-outcome']);
  const pending = () => dependencies.filter(job => !completed.has(job));
  assert.deepEqual(pending(), ['retire-dmi-raw-archives'],
    'The alert cannot dispatch after the failed outcome while the parallel archive job is still running, as in ordinary run 353.');
  completed.add('retire-dmi-raw-archives');
  assert.deepEqual(pending(), []);
  assert.match(tail, /always\(\).*?!cancelled\(\)/s);
  assert.match(tail, /github\.actor == 'github-actions\[bot\]'/);
  assert.match(tail, /needs\.terminal-outcome\.result == 'failure'/);
  assert.doesNotMatch(tail, /needs\.retire-dmi-raw-archives/,
    'A failed or skipped archive job must not suppress the failed outcome alert.');
  assert.match(tail, /github\.repository == 'jakobjorgensen82-commits\/RavRadar'/);
  assert.match(tail, /github\.ref == 'refs\/heads\/main'/);
  assert.match(tail, /timeout-minutes: 2/);
  assert.match(tail, /actions: write/);
  assert.doesNotMatch(tail, /issues: write|secrets\.|update-dmi|supabase|deploy-pages|providers|force=true/);
  assert.equal((tail.match(/gh api --method POST/g) || []).length, 1);
  assert.match(tail, /notify-weather-failure\.yml\/dispatches/);
  assert.match(tail, /inputs\[source_run_attempt\]/);
  assert.match(tail, /inputs\[wait_for_completion\]=true/);
  assert.match(tail, /DISPATCH_OUTCOME_UNKNOWN_DO_NOT_RETRY/);
  assert.doesNotMatch(tail, /for |while |workflow run|run-current-weather-once\.yml\/dispatches/);
  assert.doesNotMatch(alarm, /workflow_run\.actor\.login/, 'Keep the existing bot completion event as a safety path.');
  assert.match(alarm, /WAIT_FOR_COMPLETION: \$\{\{ inputs\.wait_for_completion \}\}/);
  assert.match(alarm, /SOURCE_RUN_ATTEMPT: \$\{\{ inputs\.source_run_attempt \}\}/);
});

test('Explicit alert waits for the exact attempt to complete before the normal one-write boundary', async () => {
  const api = alertApi();
  let observations = 0, waits = 0;
  const get = async route => {
    if (route === `${alertBase}/actions/runs/123` && observations++ < 2) {
      return { ...alertRun, status: 'in_progress', conclusion: null };
    }
    return api.get(route);
  };
  const result = await notifyWeatherFailure({ runId: 123, eventAttempt: 1,
    sourceHead: alertHead, get, post: api.post, waitForCompletion: true,
    wait: async milliseconds => {
      assert.equal(milliseconds, 5000);
      assert.equal(writes(api).length, 0, 'Never create an issue while the run is active.');
      waits++;
    } });
  assert.equal(result.status, 'CREATED');
  assert.equal(waits, 2);
  assert.equal(writes(api).length, 1);
  assert.equal(api.calls.at(-1).route, `${alertBase}/issues/7`);
});

test('Completion wait is bounded and never turns unknown status, scope or changed attempt into a write', async () => {
  for (const [changed, code, reason] of [
    [{ status: 'in_progress', conclusion: null }, 'RUN_COMPLETION_NOT_OBSERVED', null],
    [{ status: 'unknown', conclusion: null }, 'RUN_WAIT_STATUS_REJECTED', null],
    [{ id: 124 }, 'RUN_ID_REJECTED', null],
    [{ path: '.github/workflows/update-and-deploy.yml' }, 'RUN_SCOPE_REJECTED', null],
    [{ html_url: 'https://example.invalid/private' }, 'RUN_URL_REJECTED', null],
    [{ run_attempt: 2 }, null, 'ATTEMPT_SUPERSEDED'],
    [{ conclusion: 'success' }, null, 'NOT_COMPLETED_FAILURE'],
  ]) {
    const api = alertApi();
    let reads = 0, waits = 0;
    const promise = notifyWeatherFailure({ runId: 123, eventAttempt: 1,
      sourceHead: alertHead, post: api.post, waitForCompletion: true,
      wait: async milliseconds => { assert.equal(milliseconds, 5000); waits++; },
      get: async route => {
        if (route === `${alertBase}/actions/runs/123`) { reads++; return { ...alertRun, ...changed }; }
        return api.get(route);
      } });
    if (code) await assert.rejects(promise, alertCode(code));
    else assert.deepEqual(await promise, { status: 'SKIPPED', reason });
    assert.equal(writes(api).length, 0);
    assert.ok(reads <= 12);
    assert.ok(waits <= 11);
  }
  const api = alertApi();
  await assert.rejects(notifyWeatherFailure({ runId: 123, eventAttempt: null,
    sourceHead: alertHead, get: api.get, post: api.post, waitForCompletion: true,
    wait: async () => assert.fail('Missing attempt may never wait.') }), alertCode('ARGUMENT_REJECTED'));
  assert.equal(writes(api).length, 0);
});

test('Normal owner-alert CLI enforces the handoff inputs and completion gates without network access', async () => {
  const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'rr-owner-alert-cli-'));
  const eventFile = path.join(directory, 'event.json');
  const hookFile = path.join(directory, 'offline-hook.mjs');
  // This is a private synthetic transport fixture, never a provider or GitHub
  // request. Fail immediately on any route outside the normal metadata seam.
  await fs.writeFile(hookFile, `
import assert from 'node:assert/strict';
const base = ${JSON.stringify(alertBase)}, head = ${JSON.stringify(alertHead)};
const original = ${JSON.stringify(alertRun)};
const scenario = process.env.RR_ALERT_FIXTURE;
const issue = scenario === 'external-stale' ? ${JSON.stringify(staleIssue)} : ${JSON.stringify(weatherFailureIssue(alertRun))};
const stored = {...issue, number:7, user:{login:'github-actions[bot]'},
  assignees:[{login:${JSON.stringify(WEATHER_FAILURE_OWNER)}}]};
let reads=0,writes=0,waits=0,calls=0,manifestReads=0,publicFileReads=0,repositoryReads=0,refReads=0,readWaits=0;
const timer=globalThis.setTimeout;
globalThis.setTimeout=(callback,milliseconds,...args)=> {
  if([1000,2000].includes(milliseconds)){readWaits++;queueMicrotask(()=>callback(...args));return 0;}
  if(milliseconds!==5000)return timer(callback,milliseconds,...args);
  waits++;queueMicrotask(()=>callback(...args));return 0;
};
globalThis.fetch=async (url,options={})=> {
  calls++;
  if(url === 'https://ravradar.dk/data/live/manifest.json') {
    assert.ok(['native-fresh','native-read-transient','external-stale'].includes(scenario));
    assert.equal(new Headers(options.headers).has('Authorization'), false);
    assert.equal(options.cache, 'no-store');
    manifestReads++;
    if (scenario === 'native-fresh' && manifestReads === 1) return new Response(null, {status:503});
    const manifest = ${JSON.stringify(staleManifest)};
    if (scenario.startsWith('native-')) {
      const slot=new Date().toISOString().slice(0,13)+':00:00.000Z';
      Object.assign(manifest,{productionReferenceAt:slot,generatedAt:slot,datasetId:'rr-'+slot.replace(/\\D/g,'').slice(0,14)+'-210',
        conditionsPath:'./public-conditions.json',publicConditionsSha256:${JSON.stringify(sampleDigest(sampleData.conditions))},publicConditionsBytes:${sampleData.conditions.length},
        detailDelivery:{mapHours:{[slot]:${JSON.stringify(sampleDescriptor(sampleData.current))}}}});
    }
    return new Response(JSON.stringify(manifest), {status:200});
  }
  const parsedUrl=new URL(url);
  if(parsedUrl.origin === 'https://ravradar.dk' && (parsedUrl.pathname === '/data/live/public-conditions.json' || parsedUrl.pathname === '/data/live/forecast/' + ${JSON.stringify(sampleDigest(sampleData.current))} + '.json')) {
    assert.ok(['native-fresh','native-read-transient'].includes(scenario));
    assert.equal(new Headers(options.headers).has('Authorization'),false);
    assert.equal(options.credentials,'omit');
    const slot=new Date().toISOString().slice(0,13)+':00:00.000Z';
    const dataset='rr-'+slot.replace(/\\D/g,'').slice(0,14)+'-210';
    const conditions=parsedUrl.pathname.endsWith('/public-conditions.json');
    const sha=conditions?${JSON.stringify(sampleDigest(sampleData.conditions))}:${JSON.stringify(sampleDigest(sampleData.current))};
    assert.equal(parsedUrl.search,'?'+new URLSearchParams({dataset,sha}));
    publicFileReads++;
    return new Response(conditions ? ${JSON.stringify(sampleData.conditions.toString())} : ${JSON.stringify(sampleData.current.toString())});
  }
  assert.equal(new URL(url).origin,'https://api.github.com');
  const route=new URL(url).pathname+new URL(url).search;
  let body;
  if(options.method==='POST') {
    assert.equal(route,base+'/issues');
    if (scenario === 'external-stale') assert.equal(manifestReads, 2);
    else assert.ok(reads>=(scenario.startsWith('bot-event')?2:3),
      'No issue before actual completion observation and immediate recheck.');
    assert.deepEqual(JSON.parse(options.body),issue);
    assert.equal(writes++,0,'No repeated create.');
    if(process.env.RR_ALERT_FIXTURE==='unknown-write')throw new Error('PRIVATE_FIXTURE_CANARY');
    if(scenario==='write-service-unavailable')return new Response(null,{status:503});
    body=stored;
  } else if(route===base) {
    repositoryReads++;
    if(scenario==='native-read-transient' && repositoryReads===1)return new Response('PRIVATE_FIXTURE_CANARY',{status:500});
    if((scenario==='native-read-transient' && repositoryReads===2)||scenario==='native-read-transport-exhausted')
      throw new Error('PRIVATE_FIXTURE_CANARY');
    if(scenario==='native-read-exhausted')return new Response('PRIVATE_FIXTURE_CANARY',{status:502});
    if(scenario==='native-read-refused')return new Response('PRIVATE_FIXTURE_CANARY',{status:403});
    if(scenario==='native-read-rate-limited')return new Response('PRIVATE_FIXTURE_CANARY',{status:429});
    body={id:1306858343,full_name:${JSON.stringify(WEATHER_FAILURE_REPOSITORY)},default_branch:'main',has_issues:true};
  } else if(route===base+'/git/ref/heads/main') {
    refReads++;
    if(scenario==='native-read-transient' && refReads===1)return new Response(null,{status:503});
    body={object:{sha:head}};
  }
  else if(route===base+'/actions/runs/123') {
    reads++;body=reads<3&&!process.env.RR_ALERT_FIXTURE.startsWith('bot-event')
      ?{...original,status:'in_progress',conclusion:null}
      :{...original,conclusion:process.env.RR_ALERT_FIXTURE==='success'?'success':'failure'};
  } else if(route.startsWith(base+'/issues?'))body=process.env.RR_ALERT_FIXTURE==='bot-event-existing'?[stored]:[];
  else if(route===base+'/assignees/'+${JSON.stringify(WEATHER_FAILURE_OWNER)})return new Response(null,{status:204});
  else if(route===base+'/issues/7')body=stored;
  else throw new Error('PRIVATE_FIXTURE_CANARY');
  return new Response(JSON.stringify(body),{status:200});
};
process.on('exit',()=>console.log(JSON.stringify({offlineFixture:true,calls,reads,writes,waits,manifestReads,publicFileReads,repositoryReads,refReads,readWaits})));
`);
  try {
    for (const [scenario, fields, expectedStatus, expectedCode, expectedWrites] of [
      ['failure', {}, 0, 'CREATED', 1],
      ['success', {}, 0, 'NOT_COMPLETED_FAILURE', 0],
      ['unknown-write', {}, 1, 'ISSUE_CREATE_OUTCOME_UNKNOWN_DO_NOT_RETRY', 1],
      ['write-service-unavailable', {}, 1, 'ISSUE_CREATE_OUTCOME_UNKNOWN_DO_NOT_RETRY', 1],
      ['failure', { WAIT_FOR_COMPLETION: 'not-a-boolean' }, 1, 'ARGUMENT_REJECTED', 0],
      ['failure', { SOURCE_RUN_ATTEMPT: '' }, 1, 'ARGUMENT_REJECTED', 0],
      ['failure', { SOURCE_RUN_ATTEMPT: '1.5' }, 1, 'ARGUMENT_REJECTED', 0],
      ['bot-event', { GITHUB_EVENT_NAME: 'workflow_run', WAIT_FOR_COMPLETION: '',
        SOURCE_RUN_ATTEMPT: '' }, 0, 'CREATED', 1],
      ['bot-event-existing', { GITHUB_EVENT_NAME: 'workflow_run', WAIT_FOR_COMPLETION: '',
        SOURCE_RUN_ATTEMPT: '' }, 0, 'EXISTING', 0],
      ['native-fresh', { GITHUB_EVENT_NAME: 'schedule' }, 0, 'PUBLIC_FORECAST_FRESH', 0],
      ['native-read-transient', { GITHUB_EVENT_NAME: 'schedule' }, 0, 'PUBLIC_FORECAST_FRESH', 0],
      ['native-read-exhausted', { GITHUB_EVENT_NAME: 'schedule' }, 1, 'API_READ_HTTP_502', 0],
      ['native-read-transport-exhausted', { GITHUB_EVENT_NAME: 'schedule' }, 1, 'API_READ_TRANSPORT_UNAVAILABLE', 0],
      ['native-read-refused', { GITHUB_EVENT_NAME: 'schedule' }, 1, 'API_READ_HTTP_403', 0],
      ['native-read-rate-limited', { GITHUB_EVENT_NAME: 'schedule' }, 1, 'API_READ_HTTP_429', 0],
      ['native-wrong-schedule', { GITHUB_EVENT_NAME: 'schedule' }, 1, 'EVENT_REJECTED', 0],
      ['external-stale', { GITHUB_EVENT_NAME: 'workflow_run' }, 0, 'CREATED', 1],
    ]) {
      let event = {};
      if (scenario.startsWith('bot-event')) event = {action:'completed',workflow_run:{...alertRun,actor:{login:'github-actions[bot]'}}};
      if (scenario === 'native-fresh' || scenario.startsWith('native-read-')) event = {schedule:'37 1,5,9,13,17,21 * * *'};
      if (scenario === 'external-stale') event = {action:'completed',workflow_run:{...alertRun,
        path:'.github/workflows/watch-missed-weather-schedule.yml', workflow_id:368678463, conclusion:'success',
        display_title:'Guard external RavRadar weather cadence', created_at:'2021-01-01T04:19:00Z',
        actor:{id:307218967}, triggering_actor:{id:307218967}}};
      await fs.writeFile(eventFile, JSON.stringify(event));
      const result = spawnSync(process.execPath, ['--import', pathToFileURL(hookFile).href,
        'scripts/notify-weather-failure.mjs'], { encoding:'utf8', timeout:3000,
        env:{...process.env,GITHUB_REPOSITORY:WEATHER_FAILURE_REPOSITORY,GITHUB_REF:'refs/heads/main',
          GITHUB_EVENT_NAME:'workflow_dispatch',GITHUB_EVENT_PATH:eventFile,GITHUB_SHA:alertHead,
          GITHUB_TOKEN:'OFFLINE_SYNTHETIC_TOKEN',FAILED_RUN_ID:'123',SOURCE_RUN_ATTEMPT:'1',
          WAIT_FOR_COMPLETION:'true',RR_ALERT_FIXTURE:scenario,...fields} });
      assert.equal(result.error, undefined);
      assert.equal(result.signal, null);
      assert.equal(result.status, expectedStatus, scenario);
      assert.ok((result.stdout+result.stderr).includes(expectedCode), scenario);
      assert.equal((result.stdout+result.stderr).includes('PRIVATE_FIXTURE_CANARY'), false);
      const fixture = result.stdout.trim().split(/\r?\n/).map(line=>JSON.parse(line))
        .find(row=>row.offlineFixture);
      assert.equal(fixture.writes, expectedWrites, scenario);
      assert.equal(fixture.manifestReads, scenario === 'native-fresh' ? 4 : scenario === 'external-stale' ? 2
        : scenario === 'native-read-transient' ? 3 : 0, scenario);
      assert.equal(fixture.publicFileReads, ['native-fresh','native-read-transient'].includes(scenario)?2:0,scenario);
      if(scenario==='native-read-transient') {
        assert.deepEqual([fixture.repositoryReads,fixture.refReads,fixture.readWaits],[3,2,3],scenario);
      } else if(scenario.endsWith('exhausted')) {
        assert.deepEqual([fixture.repositoryReads,fixture.refReads,fixture.readWaits],[3,0,2],scenario);
      } else if(['native-read-refused','native-read-rate-limited'].includes(scenario)) {
        assert.deepEqual([fixture.repositoryReads,fixture.refReads,fixture.readWaits],[1,0,0],scenario);
      } else assert.equal(fixture.readWaits,0,scenario);
      assert.ok(fixture.reads<=4);
      if (scenario === 'failure' && expectedStatus === 0) assert.equal(fixture.waits, 2);
      if (scenario.startsWith('bot-event')) {
        assert.equal(fixture.waits, 0, 'A delivered completion event must not need the explicit-handoff wait.');
        assert.ok(fixture.calls > 0, 'Do not discard the existing bot completion path.');
      }
      if (fields.WAIT_FOR_COMPLETION === 'not-a-boolean'
        || !scenario.startsWith('bot-event') && Object.hasOwn(fields,'SOURCE_RUN_ATTEMPT')
          && fields.SOURCE_RUN_ATTEMPT!=='1') {
        assert.equal(fixture.calls, 0, 'Rejected input/event must not even request metadata.');
      }
    }
  } finally {
    // Only these two owned files, after each real child has exited. No recursive
    // deletion, adoption, provider process or production artifact is involved.
    await fs.unlink(eventFile);
    await fs.unlink(hookFile);
    await fs.rmdir(directory);
  }
});


test('Source renewal is a separate bounded source-only job and preserves immutable cache identities',()=>{
  const source=workflow.slice(workflow.indexOf('\n  qualify-source:'),workflow.indexOf('\n  dispatch:'));
  const inspect=workflow.slice(workflow.indexOf('\n  inspect:'),workflow.indexOf('\n  qualify-source:'));
  const dispatch=workflow.slice(workflow.indexOf('\n  dispatch:'));
  assert.match(inspect,/timeout-minutes: .*raw_reader_retry_source_run_id != '' && 95 \|\| 5/);
  assert.doesNotMatch(inspect,/npm run validate:source/);
  assert.match(inspect,/actions\/setup-python@v7\n        with:\n          python-version: \"3\.12\"/);
  assert.match(dispatch,/actions\/setup-python@v7\n        with:\n          python-version: \"3\.12\"/);
  const record=source.slice(source.indexOf('      - name: Record the actual isolated source-step outcome'),
    source.indexOf('      - name: Preserve the isolated source locator'));
  assert.doesNotMatch(record,/GITHUB_TOKEN|GH_TOKEN/);
  assert.doesNotMatch(inspect,/pip install|npm ci/);
  assert.doesNotMatch(dispatch,/pip install|npm ci/);
  assert.match(source,/timeout-minutes: 180/);
  assert.match(source,/name: Qualify exact main source without production/);
  assert.match(source,/name: Run actual exact-main source gate without production/);
  assert.match(source,/npm run validate:source/);
  assert.equal((source.match(/git diff --exit-code HEAD/g)||[]).length,2);
  assert.match(source,/SOURCE_GATE_OUTCOME: \$\{\{ steps\.source-gate\.outcome \}\}/);
  assert.match(source,/weather-source-proof-v2-\$\{\{ runner\.os \}\}-\$\{\{ github\.sha \}\}-\$\{\{ github\.run_id \}\}-\$\{\{ github\.run_attempt \}\}-source-only/);
  assert.doesNotMatch(source,/SUPABASE_|COPERNICUSMARINE_|R2_|update-dmi|deploy-pages|gh api --method POST|cache\/delete|--write/);
  assert.match(dispatch,/timeout-minutes: 5/);
  assert.match(dispatch,/needs: \[inspect, qualify-source\]/);
  assert.match(dispatch,/needs\.qualify-source\.result == 'success'/);
  assert.match(dispatch,/needs\.qualify-source\.result == 'skipped' && needs\.inspect\.outputs\.renew_source == 'false'/);
  assert.match(dispatch,/Reconfirm exact main after any completed source job/);
  assert.match(dispatch,/Reconfirm a reused proof without consuming our own source run/);
  assert.match(dispatch,/if: needs\.inspect\.outputs\.renew_source == 'false'/);
  assert.equal((workflow.match(/gh api --method POST/g)||[]).length,1);
  assert.match(inspect,/REASON: \$\{\{ steps\.source-proof\.outputs\.reason \}\}/);
  assert.match(inspect,/source-proof-renewal-required/);
  assert.match(inspect,/SOURCE_PROOF_UNKNOWN_OR_CONTRADICTORY_NO_DISPATCH/);
  // The existing normal cadence policy must be evaluated at the later time.
  assert.equal(check({nowMs:at('2026-09-28T00:19:00Z')}).dispatch,true);
  assert.equal(check({nowMs:at('2026-09-28T01:47:00Z')}).dispatch,false);
});

test('Actual source-decision Bash accepts only reuse or explicit renewal',{
  skip:process.platform==='win32'?'PENDING: actual Bash block requires Linux CI':false,
},async()=>{
  const start=workflow.indexOf('      - name: Choose real validation only after positive proof absence or expiry');
  const end=workflow.indexOf('\n  qualify-source:',start);
  const block=workflow.slice(start,end).match(/        run: \|\n((?:          [^\n]*(?:\n|$)|\n)+)/)[1]
    .split('\n').map(line=>line.startsWith('          ')?line.slice(10):line).join('\n');
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'rr-source-decision-'));
  const output=path.join(dir,'output');
  try{
    for(const [required,reason,status,expected,rawSource='',native='false']of[
      ['false','verified-exact-main-source-content',0,'renew_source=false\n'],
      ['true','source-proof-renewal-required',0,'renew_source=true\n'],
      ['true','later-source-not-green',1,''],['true','later-source-unresolved',1,''],
      ['true','source-history-inspection-limit',1,''],['true','source-history-limit',1,''],
      ['true','main-source-proof-discovery-unavailable',1,''],['','source-proof-renewal-required',1,''],
      ['false','verified-exact-main-source-content',0,'renew_source=false\n',String(ownerRetryFailure.id)],
      ['true','source-proof-renewal-required',1,'',String(ownerRetryFailure.id)],
      ['false','verified-exact-main-source-content',0,'renew_source=false\n','','true'],
      ['true','source-proof-renewal-required',1,'','','true'],
    ]){
      await fs.writeFile(output,'');
      const actual=spawnSync('bash',['-c',block],{encoding:'utf8',timeout:3000,
        env:{...process.env,REQUIRED:required,REASON:reason,RAW_RETRY_SOURCE:rawSource,NATIVE_RESERVE:native,GITHUB_OUTPUT:output}});
      assert.equal(actual.error,undefined);assert.equal(actual.status,status);
      assert.equal(await fs.readFile(output,'utf8'),expected);
      if(status)assert.match(actual.stderr,native==='true'? /NATIVE_RESERVE_EXACT_SOURCE_NOT_REUSABLE/ : rawSource ? /WEATHER_RAW_READER_RETRY_SOURCE_NOT_REUSABLE/
        : /SOURCE_PROOF_UNKNOWN_OR_CONTRADICTORY_NO_DISPATCH/);
    }
  }finally{await fs.unlink(output);await fs.rmdir(dir);}
});
