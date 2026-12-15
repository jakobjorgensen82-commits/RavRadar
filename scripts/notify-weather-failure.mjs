#!/usr/bin/env node
// Owner link/status alerts only. Never read logs, artifacts or private weather.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const WEATHER_FAILURE_REPOSITORY = 'jakobjorgensen82-commits/RavRadar';
export const WEATHER_FAILURE_OWNER = 'jakobjorgensen82-commits';
const repositoryId = 1306858343;
const entry = '.github/workflows/run-current-weather-once.yml';
const scheduledWatchdogPath = '.github/workflows/watch-missed-weather-schedule.yml';
const scheduledWatchdogWorkflowId = 368678463;
const scheduledWatchdogTitle = 'Guard external RavRadar weather cadence';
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
  return run.path === scheduledWatchdogPath && run.workflow_id === scheduledWatchdogWorkflowId
    && run.display_title === scheduledWatchdogTitle && run.run_attempt === 1
    && run.actor?.id === scheduledWatchdogOwnerId && run.triggering_actor?.id === scheduledWatchdogOwnerId
    && externalStartTime.test(run.created_at ?? '');
}

export function weatherFailureIssue(run, { allowScheduledWatchdog = false } = {}) {
  const watchdog = allowScheduledWatchdog && run?.path === scheduledWatchdogPath;
  if (!integer(run?.id) || !integer(run.run_attempt)
    || run.repository?.full_name !== WEATHER_FAILURE_REPOSITORY || run.repository.id !== repositoryId
    || run.head_repository?.full_name !== WEATHER_FAILURE_REPOSITORY || run.head_repository.id !== repositoryId
    || run.head_branch !== 'main' || (!watchdog && run.path !== entry) || run.event !== 'workflow_dispatch'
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
  async function readReferenceTime() {
    const manifest = await readManifest();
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
  const time = await readReferenceTime();
  if (nowMs - time < maximumPublicForecastAgeMs) return { status: 'SKIPPED', reason: 'PUBLIC_FORECAST_FRESH' };
  // The actual weather reference stays the same on a code-only deployment.
  const referenceAt = new Date(time).toISOString();
  const marker = `<!-- ravradar-public-forecast-stale:${referenceAt} -->`;
  const issue = {
    title: 'RavRadars prognose bygger på vejr fra mindst ni timer siden',
    body: `Offentlig prognosereference ${referenceAt}.\n\nKontrollér den seneste vejrvagt og den seneste udgivelse.\n\n${publicManifestUrl}\n\n${marker}`,
    assignees: [WEATHER_FAILURE_OWNER],
  };
  return createOrVerifyOwnerIssue({ base, sourceHead, issue, marker, get, post,
    async confirm() { return await readReferenceTime() === time; } });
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

async function githubApi(route, body) {
  const response = await fetch(`https://api.github.com${route}`, {
    method: body === undefined ? 'GET' : 'POST', redirect: 'error', signal: AbortSignal.timeout(15_000),
    headers: { Authorization: `Bearer ${process.env.GITHUB_TOKEN}`, Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28', ...(body === undefined ? {} : { 'Content-Type': 'application/json' }) },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  if (!response.ok) fail('API_REQUEST_FAILED');
  return response.status === 204 ? null : response.json();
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
    console.log(JSON.stringify(await notifyStalePublicForecast({ sourceHead, get, post, readManifest })));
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
