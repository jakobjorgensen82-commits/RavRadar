#!/usr/bin/env node
// Owner link/status alerts only. Read public forecast files and GitHub metadata; never private weather or logs.
import fs from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const WEATHER_FAILURE_REPOSITORY = 'jakobjorgensen82-commits/RavRadar';
export const WEATHER_FAILURE_OWNER = 'jakobjorgensen82-commits';
const repositoryId = 1306858343;
const entry = '.github/workflows/run-current-weather-once.yml';
const scheduledWatchdogPath = '.github/workflows/watch-missed-weather-schedule.yml';
const scheduledWatchdogWorkflowId = 368678463;
const scheduledWatchdogTitle = 'Guard external RavRadar weather cadence';
const nativeWatchdogTitle = 'Guard native RavRadar reserve';
const nativeStartTime = /^\d{4}-\d{2}-\d{2}T(?:(?:00|04|08|12|16|20):5[789]|(?:01|05|09|13|17|21):(?:0\d|1[0-6])):[0-5]\dZ$/;
const scheduledWatchdogOwnerId = 307218967;
const externalStartTime = /^\d{4}-\d{2}-\d{2}T(?:00|04|08|12|16|20):(?:19|20):[0-5]\dZ$/;
const scheduledInspectionJob = 'Inspect scheduled weather start';
const ordinaryDispatchStep = 'Dispatch one ordinary current-weather run';
const freshnessSchedule = '37 1,5,9,13,17,21 * * *';
const publicManifestUrl = 'https://ravradar.dk/data/live/manifest.json';
const maximumPublicForecastAgeMs = 9 * 60 * 60_000;
const failures = new Set(['failure', 'timed_out', 'startup_failure']);
const pendingStates = new Set(['queued', 'requested', 'pending', 'waiting', 'in_progress']);
const integer = value => Number.isSafeInteger(value) && value > 0;
const fail = code => { throw Object.assign(new Error(code), { alertCode: code }); };

function isScheduledWatchdogRun(run) {
  const external = run.event === 'workflow_dispatch' && run.display_title === scheduledWatchdogTitle
    && externalStartTime.test(run.created_at ?? '') && run.actor?.id === scheduledWatchdogOwnerId
    && run.triggering_actor?.id === scheduledWatchdogOwnerId;
  // GitHub assigns the actor of a real schedule to the account that configured
  // the schedule/default branch. Trust the exact scheduled workflow and first attempt,
  // not a mutable account identity; a manually dispatched run still requires the owner.
  const native = run.event === 'schedule' && run.display_title === nativeWatchdogTitle
    && nativeStartTime.test(run.created_at ?? '') && integer(run.actor?.id)
    && run.triggering_actor?.id === run.actor.id;
  return run.path === scheduledWatchdogPath && run.workflow_id === scheduledWatchdogWorkflowId
    && run.run_attempt === 1 && (external || native);
}

export function weatherFailureIssue(run, { allowScheduledWatchdog = false } = {}) {
  const watchdog = allowScheduledWatchdog && run?.path === scheduledWatchdogPath;
  if (!integer(run?.id) || !integer(run.run_attempt)
    || run.repository?.full_name !== WEATHER_FAILURE_REPOSITORY || run.repository.id !== repositoryId
    || run.head_repository?.full_name !== WEATHER_FAILURE_REPOSITORY || run.head_repository.id !== repositoryId
    || run.head_branch !== 'main' || (!watchdog && run.path !== entry)
    || (run.event !== 'workflow_dispatch' && !(watchdog && run.event === 'schedule'))
    || !/^[a-f0-9]{40}$/.test(run.head_sha ?? '')) fail('RUN_SCOPE_REJECTED');
  // Never interpolate an API title, actor, branch, URL, exception or payload.
  const url = `https://github.com/${WEATHER_FAILURE_REPOSITORY}/actions/runs/${run.id}`;
  if (run.html_url !== url) fail('RUN_URL_REJECTED');
  if (run.status !== 'completed' || !failures.has(run.conclusion) || (watchdog && !isScheduledWatchdogRun(run))) return null;
  const label = watchdog ? 'Vejrvagt' : 'Vejrhentning';
  return {
    title: `RavRadar ${label.toLowerCase()} ${run.id}: fejl`,
    body: `${label}: ${url}\n\nStatus: ${run.conclusion}\n\n<!-- ravradar-weather-failure:${run.id} -->`,
    assignees: [WEATHER_FAILURE_OWNER],
  };
}

async function scheduledDispatchDefinitelySkipped(base, run, get) {
  const view = await get(`${base}/actions/runs/${run.id}/attempts/${run.run_attempt}/jobs?per_page=100`);
  if (!Array.isArray(view?.jobs) || view.total_count !== view.jobs.length || view.jobs.length > 100
    || view.jobs.some(job => !integer(job?.id) || job.run_id !== run.id || job.run_attempt !== run.run_attempt
      || job.head_sha !== run.head_sha || job.head_branch !== run.head_branch
      || job.status !== 'completed')
    || new Set(view.jobs.map(job => job.id)).size !== view.jobs.length) return false;
  // GitHub does not expose dispatch inputs on the run. The trusted workflow
  // names this job only for the ordinary scheduled input, never for a retry.
  if (view.jobs.filter(job => job.name === scheduledInspectionJob).length !== 1) return false;
  const matching = view.jobs.filter(job => job.name === 'dispatch');
  if (matching.length !== 1 || !Array.isArray(matching[0].steps)) return false;
  const steps = matching[0].steps.filter(step => step.name === ordinaryDispatchStep);
  return matching[0].conclusion === 'skipped' && matching[0].steps.length === 0
    || steps.length === 1 && steps[0].status === 'completed' && steps[0].conclusion === 'skipped';
}

async function requireAlertSource(base, sourceHead, get) {
  const repo = await get(base);
  if (repo?.id !== repositoryId || repo.full_name !== WEATHER_FAILURE_REPOSITORY
    || repo.default_branch !== 'main' || repo.has_issues !== true) fail('REPOSITORY_REJECTED');
  if ((await get(`${base}/git/ref/heads/main`))?.object?.sha !== sourceHead) fail('SOURCE_HEAD_CHANGED');
}

export async function notifyWeatherFailure({ runId, eventAttempt = null, sourceHead, get, post,
  allowScheduledWatchdog = false, waitForCompletion = false, wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds)) } = {}) {
  if (!integer(runId) || (eventAttempt !== null && !integer(eventAttempt))
    || !/^[a-f0-9]{40}$/.test(sourceHead ?? '') || typeof get !== 'function' || typeof post !== 'function'
    || typeof allowScheduledWatchdog !== 'boolean' || (allowScheduledWatchdog && !integer(eventAttempt))
    || typeof waitForCompletion !== 'boolean'
    || (waitForCompletion && (!integer(eventAttempt) || typeof wait !== 'function'))) fail('ARGUMENT_REJECTED');
  const base = `/repos/${WEATHER_FAILURE_REPOSITORY}`;
  await requireAlertSource(base, sourceHead, get);
  let run, issue;
  // A bot caller dispatches this separate workflow, then finishes. Do not infer
  // completion from its failed job or create an issue inside the active run.
  // Only metadata reads repeat: at most 12 observations and 11 five-second
  // delays, inside the unchanged ten-minute alert job. A write never retries.
  for (let observation = 0; observation < 12; observation++) {
    run = await get(`${base}/actions/runs/${runId}`);
    if (run?.id !== runId) fail('RUN_ID_REJECTED');
    // A delayed notification from an older attempt must not report a newer one.
    if (eventAttempt !== null && run.run_attempt !== eventAttempt) return { status: 'SKIPPED', reason: 'ATTEMPT_SUPERSEDED' };
    issue = weatherFailureIssue(run, { allowScheduledWatchdog });
    if (!waitForCompletion || run.status === 'completed') break;
    if (!pendingStates.has(run.status)) fail('RUN_WAIT_STATUS_REJECTED');
    if (observation === 11) fail('RUN_COMPLETION_NOT_OBSERVED');
    await wait(5000);
  }
  if (!issue) return { status: 'SKIPPED', reason: 'NOT_COMPLETED_FAILURE' };
  if (run.path === scheduledWatchdogPath && !await scheduledDispatchDefinitelySkipped(base, run, get)) {
    return { status: 'SKIPPED', reason: 'WATCHDOG_NO_DISPATCH_NOT_PROVED' };
  }
  const marker = `<!-- ravradar-weather-failure:${runId} -->`;
  const result = await createOrVerifyOwnerIssue({ base, sourceHead, issue, marker, get, post,
    async confirm() {
      // Re-read the live run immediately before the single write boundary.
      const renewed = await get(`${base}/actions/runs/${runId}`);
      if (renewed?.id !== runId || renewed.run_attempt !== run.run_attempt || renewed.head_sha !== run.head_sha
        || JSON.stringify(weatherFailureIssue(renewed, { allowScheduledWatchdog })) !== JSON.stringify(issue)) fail('RUN_CHANGED_BEFORE_CREATE');
    } });
  return { ...result, runId };
}

export async function notifyStalePublicForecast({ sourceHead, get, post, readManifest, nowMs = Date.now() } = {}) {
  if (!/^[a-f0-9]{40}$/.test(sourceHead ?? '') || typeof readManifest !== 'function'
    || typeof get !== 'function' || typeof post !== 'function' || !Number.isFinite(nowMs)) fail('ARGUMENT_REJECTED');
  const base = `/repos/${WEATHER_FAILURE_REPOSITORY}`;
  await requireAlertSource(base, sourceHead, get);
  const readReferenceTime = async () => publicReferenceTime(await readManifest(), nowMs);
  const time = await readReferenceTime();
  if (nowMs - time < maximumPublicForecastAgeMs) return { status: 'SKIPPED', reason: 'PUBLIC_FORECAST_FRESH' };
  const { issue, marker } = staleIssue(time);
  return createOrVerifyOwnerIssue({ base, sourceHead, issue, marker, get, post,
    async confirm() { return await readReferenceTime() === time; } });
}

function publicReferenceTime(manifest, nowMs) {
  const reference = manifest?.productionReferenceAt;
  const time = Date.parse(reference);
  if (manifest?.schemaVersion !== 4 || manifest.complete !== true || manifest.zoneCount !== 210
    || manifest.coastalPartCount !== 673
    || typeof manifest.datasetId !== 'string' || !manifest.datasetId
    || !/^\d{4}-\d\d-\d\dT\d\d:00:00(?:\.000)?Z$/.test(reference ?? '')
    || !Number.isFinite(time) || time > nowMs
    || new Date(time).toISOString() !== reference.replace(/(?:\.000)?Z$/, '.000Z')) {
    fail('PUBLIC_FORECAST_REFERENCE_UNVERIFIED');
  }
  return time;
}

function staleIssue(time) {
  // The actual weather reference stays the same on a code-only deployment.
  const referenceAt = new Date(time).toISOString();
  const marker = `<!-- ravradar-public-forecast-stale:${referenceAt} -->`;
  const issue = {
    title: 'RavRadars prognose bygger på vejr fra mindst ni timer siden',
    body: `Offentlig prognosereference ${referenceAt}.\n\nKontrollér den seneste vejrvagt og den seneste udgivelse.\n\n${publicManifestUrl}\n\n${marker}`,
    assignees: [WEATHER_FAILURE_OWNER],
  };
  return { issue, marker };
}

const publicDeliveryHash = /^[a-f0-9]{64}$/;
const publicDatasetId = /^rr-\d{14}-210$/;
const publicDeliveryRetryDelayMs = 90_000;

function publicDeliverySample(manifest, nowMs, hour = new Date(Math.floor(nowMs / 3600000) * 3600000).toISOString()) {
  const referenceAt = new Date(publicReferenceTime(manifest, nowMs)).toISOString();
  const generated = Date.parse(manifest.generatedAt);
  if (!publicDatasetId.test(manifest.datasetId) || !Number.isFinite(generated) || generated > nowMs
    || manifest.datasetId !== 'rr-' + new Date(generated).toISOString().replace(/\D/g, '').slice(0,14) + '-210'
    || manifest.conditionsPath !== './public-conditions.json') fail('PUBLIC_DELIVERY_SAMPLE_UNVERIFIED');
  const map = manifest.detailDelivery?.mapHours?.[hour];
  if (!map || !publicDeliveryHash.test(map.sha256 ?? '') || map.path !== './forecast/' + map.sha256 + '.json') {
    fail('PUBLIC_DELIVERY_SAMPLE_UNVERIFIED');
  }
  const files = [
    { path: manifest.conditionsPath, sha256: manifest.publicConditionsSha256, bytes: manifest.publicConditionsBytes, limit: 8 * 1024 * 1024 },
    { path: map.path, sha256: map.sha256, bytes: map.bytes, limit: 2 * 1024 * 1024 },
  ];
  if (files.some(file => !publicDeliveryHash.test(file.sha256 ?? '') || !integer(file.bytes) || file.bytes > file.limit)) {
    fail('PUBLIC_DELIVERY_SAMPLE_UNVERIFIED');
  }
  return { datasetId: manifest.datasetId, referenceAt, hour, files };
}

async function checkPublicDeliverySample({ readManifest, readBytes, nowMs, hour, expectedDatasetId }) {
  const manifest = await readManifest();
  if (expectedDatasetId && manifest?.datasetId !== expectedDatasetId) return { status: 'CHANGED' };
  const sample = publicDeliverySample(manifest, nowMs, hour);
  const matches = await Promise.all(sample.files.map(async file => {
    try {
      // Use the ordinary browser's content-addressed URL, including its cache key.
      const url = new URL(file.path, publicManifestUrl);
      url.search = new URLSearchParams({ dataset: sample.datasetId, sha: file.sha256 }).toString();
      const bytes = await readBytes(url.href, file.bytes);
      return bytes instanceof Uint8Array && bytes.byteLength === file.bytes
        && createHash('sha256').update(bytes).digest('hex') === file.sha256;
    } catch { return false; }
  }));
  const latest = await readManifest();
  if (latest?.datasetId !== sample.datasetId) return { status: 'CHANGED' };
  const confirmed = publicDeliverySample(latest, nowMs, sample.hour);
  const identity = JSON.stringify(sample);
  if (JSON.stringify(confirmed) !== identity) return { status: 'CHANGED' };
  return { status: matches.every(Boolean) ? 'VERIFIED' : 'UNVERIFIED', sample, identity };
}

function publicDeliveryIssue(datasetId, referenceAt, hour) {
  const marker = '<!-- ravradar-public-delivery-unverified:' + datasetId + ' -->';
  const issue = {
    title: 'RavRadars offentlige prognosefiler kunne ikke verificeres',
    body: 'Offentlig prognosereference ' + referenceAt + '.\nKontrolleret korttime ' + hour
      + '.\n\nPrognoseoversigten eller korttimen kunne ikke læses med den forventede størrelse og kontrolsum ved flere adskilte opslag. Kontrollér den offentlige levering og GitHub Pages.\n\n'
      + publicManifestUrl + '\n\n' + marker,
    assignees: [WEATHER_FAILURE_OWNER],
  };
  return { issue, marker };
}

async function resolvePublicDeliveryAlert({ sourceHead, get, close, readManifest, readBytes, nowMs, observed }) {
  const base = '/repos/' + WEATHER_FAILURE_REPOSITORY;
  const rows = await get(base + '/issues?state=open&creator=github-actions%5Bbot%5D&per_page=100');
  if (!Array.isArray(rows) || rows.length > 100) fail('ISSUE_LIST_REJECTED');
  for (const row of rows.filter(untouchedAlert)) {
    const datasetId = row.body.match(/<!-- ravradar-public-delivery-unverified:(rr-\d{14}-210) -->$/)?.[1];
    const referenceAt = row.body.match(/^Offentlig prognosereference (\S+)\./)?.[1];
    const hour = row.body.match(/\nKontrolleret korttime (\S+)\./)?.[1];
    if (!datasetId || !referenceAt || !hour || datasetId > observed.sample.datasetId
      || referenceAt > observed.sample.referenceAt || Date.parse(hour) > nowMs
      || !Number.isFinite(Date.parse(referenceAt)) || !Number.isFinite(Date.parse(hour))) continue;
    const expected = publicDeliveryIssue(datasetId, referenceAt, hour).issue;
    if (row.title !== expected.title || row.body !== expected.body) continue;
    // Verify the exact affected hour if it is still in the same generation.
    const rechecked = await checkPublicDeliverySample({ readManifest, readBytes, nowMs,
      expectedDatasetId: observed.sample.datasetId,
      hour: datasetId === observed.sample.datasetId ? hour : observed.sample.hour });
    if (rechecked.status !== 'VERIFIED' || rechecked.sample.datasetId !== observed.sample.datasetId
      || rechecked.sample.referenceAt !== observed.sample.referenceAt) return null;
    await requireAlertSource(base, sourceHead, get);
    const route = base + '/issues/' + row.number;
    const current = await get(route);
    if (!untouchedAlert(current) || current.number !== row.number || current.created_at !== row.created_at
      || current.title !== row.title || current.body !== row.body) return null;
    await close(route);
    const saved = await get(route);
    if (saved?.number !== row.number || saved.state !== 'closed' || saved.state_reason !== 'completed'
      || saved.title !== row.title || saved.body !== row.body) fail('ALERT_CLOSE_UNCONFIRMED');
    return row.number;
  }
  return null;
}

export async function monitorPublicDelivery({ sourceHead, get, post, close, readManifest, readBytes,
  nowMs = Date.now(), wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds)) }) {
  if (!/^[a-f0-9]{40}$/.test(sourceHead ?? '') || !Number.isFinite(nowMs)
    || [get, post, close, readManifest, readBytes, wait].some(fn => typeof fn !== 'function')) fail('ARGUMENT_REJECTED');
  const base = '/repos/' + WEATHER_FAILURE_REPOSITORY;
  let observed = await checkPublicDeliverySample({ readManifest, readBytes, nowMs });
  const identity = observed.identity;
  const initialDatasetId = observed.sample?.datasetId;
  const observe = () => checkPublicDeliverySample({ readManifest, readBytes, nowMs, expectedDatasetId: initialDatasetId });
  for (let retry = 0; retry < 2 && observed.status === 'UNVERIFIED'; retry++) {
    await wait(publicDeliveryRetryDelayMs);
    observed = await observe();
    if (observed.identity !== identity) return { status: 'SKIPPED', reason: 'PUBLIC_DELIVERY_GENERATION_CHANGED' };
  }
  if (observed.status === 'CHANGED') return { status: 'SKIPPED', reason: 'PUBLIC_DELIVERY_GENERATION_CHANGED' };
  if (observed.status === 'VERIFIED') {
    let recoveredIssue = null;
    try { recoveredIssue = await resolvePublicDeliveryAlert({ sourceHead, get, close, readManifest, readBytes, nowMs, observed }); }
    catch { console.log(JSON.stringify({ status: 'PUBLIC_DELIVERY_RECOVERY_UNCONFIRMED' })); }
    return { status: 'PUBLIC_DELIVERY_SAMPLE_VERIFIED', ...(recoveredIssue ? { recoveredIssue } : {}) };
  }
  await requireAlertSource(base, sourceHead, get);
  const { datasetId, referenceAt, hour } = observed.sample;
  const { issue, marker } = publicDeliveryIssue(datasetId, referenceAt, hour);
  return createOrVerifyOwnerIssue({ base, sourceHead, issue, marker, get, post,
    async confirm() {
      const confirmed = await observe();
      return confirmed.status === 'UNVERIFIED' && confirmed.identity === identity;
    } });
}

// Never touch edited, discussed or human-created tickets. Only a fixed bot
// template is eligible, and its original contents stay intact on closure.
function untouchedAlert(row) {
  return integer(row?.number) && row.state === 'open' && !row.pull_request
    && row.user?.login === 'github-actions[bot]' && row.user.id === 41898282
    && row.comments === 0 && row.locked === false && row.labels?.length === 0 && row.milestone == null
    && typeof row.body === 'string'
    && row.created_at === row.updated_at && Number.isFinite(Date.parse(row.created_at))
    && row.assignees?.length === 1 && row.assignees[0].login === WEATHER_FAILURE_OWNER;
}

function publishedOrdinaryRun(run, view, manifest, reference, nowMs) {
  // The trusted workflow serializes production. Match a public generation
  // created inside its actual weather step, not a later code-only publication.
  const generated = Date.parse(manifest.generatedAt);
  if (!integer(run?.id) || run.workflow_id !== 361561138 || run.path !== entry
    || run.status !== 'completed' || run.conclusion !== 'success' || run.run_attempt !== 1
    || run.event !== 'workflow_dispatch' || run.head_branch !== 'main'
    || run.actor?.id !== 41898282 || run.triggering_actor?.id !== 41898282
    || run.repository?.id !== repositoryId || run.head_repository?.id !== repositoryId
    || !/^[a-f0-9]{40}$/.test(run.head_sha ?? '')
    || Math.floor(Date.parse(run.created_at) / 3600000) * 3600000 !== reference
    || !(generated >= Date.parse(run.created_at) && generated <= nowMs)
    || manifest.datasetId !== 'rr-' + new Date(generated).toISOString().replace(/\D/g, '').slice(0,14) + '-210'
    || !Array.isArray(view?.jobs) || view.total_count !== view.jobs.length || view.jobs.length > 100
    || new Set(view.jobs.map(job => job.id)).size !== view.jobs.length) return false;
  const verifiedStep = (jobName, stepName) => {
    const jobs = view.jobs.filter(job => job.name === jobName);
    const job = jobs[0];
    if (jobs.length !== 1 || !integer(job.id) || job.run_id !== run.id || job.run_attempt !== run.run_attempt
      || job.head_sha !== run.head_sha || job.head_branch !== 'main'
      || job.status !== 'completed' || job.conclusion !== 'success' || !Array.isArray(job.steps)) return null;
    const steps = job.steps.filter(step => step.name === stepName);
    return steps.length === 1 && steps[0].status === 'completed' && steps[0].conclusion === 'success' ? steps[0] : null;
  };
  const weather = verifiedStep('Build and prepare weather production through reusable workflow / build-and-prepare',
    'Update central weather cache');
  const published = verifiedStep('Deploy prepared Pages artifact through reusable workflow / Deploy prepared Pages artifact',
    'Verify deployed exact model, implementation and 210/673 artifact');
  const final = verifiedStep('Require a verified current-weather deployment',
    'Summarize and require the complete normal production path');
  return generated >= Date.parse(weather?.started_at) && generated <= Date.parse(weather?.completed_at)
    && Date.parse(weather.completed_at) <= Date.parse(published?.started_at)
    && Date.parse(published.started_at) <= Date.parse(published.completed_at)
    && Date.parse(published.completed_at) <= Date.parse(final?.started_at)
    && Date.parse(final.started_at) <= Date.parse(final.completed_at)
    && Date.parse(final.completed_at) <= nowMs;
}

export async function resolveRecoveredWeatherAlert({ sourceHead, get, close, readManifest, nowMs = Date.now() }) {
  if (!/^[a-f0-9]{40}$/.test(sourceHead ?? '') || !Number.isFinite(nowMs)
    || [get, close, readManifest].some(fn => typeof fn !== 'function')) fail('ARGUMENT_REJECTED');
  const base = '/repos/' + WEATHER_FAILURE_REPOSITORY;
  const rows = await get(base + '/issues?state=open&creator=github-actions%5Bbot%5D&per_page=100');
  if (!Array.isArray(rows) || rows.length > 100) fail('ISSUE_LIST_REJECTED');
  const candidates = rows.filter(candidate => untouchedAlert(candidate) &&
    /<!-- ravradar-(weather-failure|public-forecast-stale):/.test(candidate.body));
  if (!candidates.length) return null;
  const manifest = await readManifest();
  const reference = publicReferenceTime(manifest, nowMs);
  // The native check at :37 can see the previous slot's forecast aged 5 h 37 min.
  const row = candidates.find(candidate => Date.parse(candidate.created_at) < reference);
  if (!row || nowMs - reference >= 6 * 3600000) return null;
  const failure = row.body.match(/<!-- ravradar-weather-failure:([1-9]\d*) -->$/);
  let expected;
  if (failure && integer(Number(failure[1]))) {
    const original = await get(base + '/actions/runs/' + failure[1]);
    if (original?.id !== Number(failure[1]) || !(Date.parse(original.updated_at) < reference)) return null;
    expected = weatherFailureIssue(original, { allowScheduledWatchdog: true });
    if (expected && original.path === scheduledWatchdogPath && !await scheduledDispatchDefinitelySkipped(base, original, get)) return null;
  } else {
    const stale = row.body.match(/<!-- ravradar-public-forecast-stale:([^ ]+) -->$/);
    const old = Date.parse(stale?.[1]);
    if (!(old < reference)) return null;
    expected = staleIssue(old).issue;
  }
  if (!expected || expected.title !== row.title || expected.body !== row.body) return null;
  const route = base + '/actions/workflows/run-current-weather-once.yml/runs?branch=main&event=workflow_dispatch&status=completed&per_page=1';
  const latest = async () => (await get(route))?.workflow_runs?.[0];
  const run = await latest();
  if (!integer(run?.id) || run.conclusion !== 'success') return null;
  const jobs = await get(base + '/actions/runs/' + run.id + '/attempts/1/jobs?per_page=100');
  if (!publishedOrdinaryRun(run, jobs, manifest, reference, nowMs)) return null;
  const path = base + '/issues/' + row.number;
  const confirmed = await readManifest();
  const rechecked = await latest();
  if (confirmed.datasetId !== manifest.datasetId || confirmed.generatedAt !== manifest.generatedAt
    || publicReferenceTime(confirmed, nowMs) !== reference || rechecked?.id !== run.id
    || !publishedOrdinaryRun(rechecked, jobs, confirmed, reference, nowMs)) return null;
  await requireAlertSource(base, sourceHead, get);
  const current = await get(path);
  if (!untouchedAlert(current) || current.number !== row.number || current.created_at !== row.created_at
    || current.title !== row.title || current.body !== row.body) return null;
  await close(path);
  const saved = await get(path);
  if (saved?.number !== row.number || saved.state !== 'closed' || saved.state_reason !== 'completed'
    || saved.title !== row.title || saved.body !== row.body) fail('ALERT_CLOSE_UNCONFIRMED');
  return { status: 'RECOVERED', issueNumber: row.number, verifiedRunId: run.id };
}

async function createOrVerifyOwnerIssue({ base, sourceHead, issue, marker, get, post, confirm }) {
  // List all states, not eventually-consistent search. No edit/close/comment.
  // The workflow serializes alerts; reaching the bound never authorizes create.
  for (let page = 1; page <= 100; page++) {
    const rows = await get(`${base}/issues?state=all&creator=github-actions%5Bbot%5D&sort=created&direction=desc&per_page=100&page=${page}`);
    if (!Array.isArray(rows) || rows.length > 100) fail('ISSUE_LIST_REJECTED');
    for (const row of rows) {
      if (row?.pull_request || row?.title !== issue.title || !String(row?.body ?? '').includes(marker)) continue;
      if (!integer(row.number) || row.user?.login !== 'github-actions[bot]') fail('EXISTING_ISSUE_REJECTED');
      if (!row.assignees?.some(owner => owner.login === WEATHER_FAILURE_OWNER)) fail('EXISTING_ISSUE_NOT_ASSIGNED');
      return { status: 'EXISTING', issueNumber: row.number, privatePayloadIncluded: false };
    }
    if (rows.length === 100) continue;
    await get(`${base}/assignees/${WEATHER_FAILURE_OWNER}`);
    if (await confirm() === false) return { status: 'SKIPPED', reason: 'ALERT_EVIDENCE_CHANGED' };
    if ((await get(`${base}/git/ref/heads/main`))?.object?.sha !== sourceHead) fail('SOURCE_HEAD_CHANGED');
    let created;
    try { created = await post(`${base}/issues`, issue); }
    catch { fail('ISSUE_CREATE_OUTCOME_UNKNOWN_DO_NOT_RETRY'); }
    if (!integer(created?.number) || created.title !== issue.title || created.body !== issue.body
      || created.user?.login !== 'github-actions[bot]'
      || !created.assignees?.some(owner => owner.login === WEATHER_FAILURE_OWNER)) fail('ISSUE_CREATE_OUTCOME_UNKNOWN_DO_NOT_RETRY');
    const verified = await get(`${base}/issues/${created.number}`);
    if (verified?.number !== created.number || verified.title !== issue.title || verified.body !== issue.body
      || verified.user?.login !== 'github-actions[bot]' || verified.pull_request
      || !verified.assignees?.some(owner => owner.login === WEATHER_FAILURE_OWNER)) fail('ISSUE_VERIFY_FAILED_DO_NOT_RETRY');
    return { status: 'CREATED', issueNumber: created.number, privatePayloadIncluded: false,
      websiteChanged: false, emailReceiptVerified: false };
  }
  fail('ISSUE_LIST_BOUND_NO_CREATE');
}

const transientApiReadStatuses = new Set([408, 500, 502, 503, 504]);
const apiReadRetryDelays = [1000, 2000];

async function githubApi(route, body, method = body === undefined ? 'GET' : 'POST') {
  const readOnly = method === 'GET';
  for (let attempt = 0; ; attempt++) {
    let response;
    try {
      response = await fetch(`https://api.github.com${route}`, {
        method, redirect: 'error', signal: AbortSignal.timeout(15_000),
        headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, Accept: 'application/vnd.github+json',
          'X-GitHub-Api-Version': '2022-11-28', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
      });
    } catch (error) {
      // Only metadata GETs may repeat. The caller must reconcile unknown writes.
      if (!readOnly) throw error;
      if (attempt === apiReadRetryDelays.length) fail('API_READ_TRANSPORT_UNAVAILABLE');
    }
    if (response?.ok) return response.status === 204 ? null : response.json();
    if (response) {
      if (!readOnly) fail('API_REQUEST_FAILED');
      // No response body, route, token or exception is logged. Preserve explicit
      // authorization, rate-limit and other non-transient refusals.
      await response.body?.cancel().catch(() => {});
      if (!transientApiReadStatuses.has(response.status) || attempt === apiReadRetryDelays.length) {
        fail(`API_READ_HTTP_${response.status}`);
      }
    }
    await new Promise(resolve => setTimeout(resolve, apiReadRetryDelays[attempt]));
  }
}

async function main() {
  if (process.argv.length !== 2 || process.env.GITHUB_REPOSITORY !== WEATHER_FAILURE_REPOSITORY
    || process.env.GITHUB_REF !== 'refs/heads/main' || !process.env.GITHUB_TOKEN) fail('ENVIRONMENT_REJECTED');
  const event = JSON.parse(await fs.readFile(process.env.GITHUB_EVENT_PATH, 'utf8'));
  const sourceHead = process.env.GITHUB_SHA;
  const get = route => githubApi(route);
  const post = (route, body) => githubApi(route, body);
  const eventName = process.env.GITHUB_EVENT_NAME;
  const automated = eventName === 'workflow_run';
  const completedRun = event.workflow_run;
  if (automated && event.action !== 'completed') fail('EVENT_REJECTED');
  const nativeFreshnessCheck = eventName === 'schedule' && event.schedule === freshnessSchedule;
  if (eventName === 'schedule' && !nativeFreshnessCheck) fail('EVENT_REJECTED');
  // The externally called cadence also checks freshness after success. This
  // path stays usable if GitHub's schedule is disabled for repository inactivity.
  const externalFreshnessCheck = automated && completedRun?.status === 'completed'
    && completedRun.conclusion === 'success' && completedRun.head_branch === 'main'
    && integer(completedRun.id) && completedRun.event === 'workflow_dispatch'
    && completedRun.repository?.id === repositoryId && completedRun.head_repository?.id === repositoryId
    && isScheduledWatchdogRun(completedRun);
  if (nativeFreshnessCheck || externalFreshnessCheck) {
    const { fetchBoundedPublicManifest } = await import('./lib/pages-generation-order.mjs');
    const readManifest = async () => {
      try { return JSON.parse(await fetchBoundedPublicManifest(publicManifestUrl, { retryTransientStatus: true })); }
      catch { fail('PUBLIC_FORECAST_REFERENCE_UNVERIFIED'); }
    };
    const freshness = await notifyStalePublicForecast({ sourceHead, get, post, readManifest });
    console.log(JSON.stringify(freshness));
    if (freshness.reason === 'PUBLIC_FORECAST_FRESH') {
      const { readExactMapResponse } = await import('./lib/public-map-hour-pages.mjs');
      const readBytes = async (url, bytes) => {
        const response = await fetch(url, { redirect: 'error', cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(15_000),
          headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' } });
        if (response.status !== 200 || response.redirected) {
          await response.body?.cancel().catch(() => {});
          return null;
        }
        return readExactMapResponse(response, bytes);
      };
      const delivery = await monitorPublicDelivery({ sourceHead, get, post, readManifest, readBytes,
        close: route => githubApi(route, { state: 'closed', state_reason: 'completed' }, 'PATCH') });
      console.log(JSON.stringify(delivery));
      if (delivery.status !== 'PUBLIC_DELIVERY_SAMPLE_VERIFIED') return;
      try {
        const recovered = await resolveRecoveredWeatherAlert({ sourceHead, get, readManifest,
          close: route => githubApi(route, { state: 'closed', state_reason: 'completed' }, 'PATCH') });
        if (recovered) {
          console.log(JSON.stringify(recovered));
          const link = 'https://github.com/' + WEATHER_FAILURE_REPOSITORY + '/actions/runs/' + recovered.verifiedRunId;
          if (process.env.GITHUB_STEP_SUMMARY) await fs.appendFile(process.env.GITHUB_STEP_SUMMARY,
            'Driften er genoprettet. Alarm #' + recovered.issueNumber + ' er lukket efter [kontrol af den nye prognose](' + link + ').\n');
        }
      } catch {
        // An optional close must never hide an actual alert or retry an uncertain write.
        console.log(JSON.stringify({status:'RECOVERY_UNCONFIRMED'}));
      }
    }
    return;
  }
  if (!automated && eventName !== 'workflow_dispatch') fail('EVENT_REJECTED');
  // Keep any delivered completion event, including bot-origin runs whose last
  // job never executed. The existing workflow queue and assigned-issue lookup
  // serialize/deduplicate it against the explicit normal-caller handoff.
  const waitRaw = process.env.WAIT_FOR_COMPLETION ?? '';
  const attemptRaw = process.env.SOURCE_RUN_ATTEMPT ?? '';
  if (!['', 'true', 'false'].includes(waitRaw)
    || (attemptRaw !== '' && !/^[1-9]\d*$/.test(attemptRaw))) fail('ARGUMENT_REJECTED');
  const waitForCompletion = waitRaw === 'true';
  if (automated && waitForCompletion) fail('EVENT_REJECTED');
  const rawId = automated ? event.workflow_run?.id : process.env.FAILED_RUN_ID;
  if (!/^\d+$/.test(String(rawId ?? ''))) fail('ARGUMENT_REJECTED');
  const result = await notifyWeatherFailure({ runId: Number(rawId),
    eventAttempt: automated ? event.workflow_run?.run_attempt : (attemptRaw === '' ? null : Number(attemptRaw)),
    allowScheduledWatchdog: automated, waitForCompletion, sourceHead, get, post });
  console.log(JSON.stringify(result));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error?.alertCode ?? 'WEATHER_FAILURE_ALERT_UNAVAILABLE'); process.exitCode = 1; });
}
