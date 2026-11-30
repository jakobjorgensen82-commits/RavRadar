import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import vm from 'node:vm';
import { exactRelativeModuleSpecifiers } from './lib/static-module-closure.mjs';
import { createServiceWorkerControllerChangeHandler } from '../js/core/public-page-resume.js';

function harness(initiallyControlled = false) {
  let controlled = initiallyControlled;
  let reloads = 0;
  const handler = createServiceWorkerControllerChangeHandler({
    isControlled: () => controlled,
    reload: () => { reloads += 1; }
  });
  return { handler, control: () => { controlled = true; }, reloads: () => reloads };
}

{
  const test = harness(false);
  assert.equal(test.handler(), 'uncontrolled');
  test.control();
  assert.equal(test.handler(), 'claimed-first-install');
  assert.equal(test.reloads(), 0, 'Første service-worker-overtagelse må ikke genindlæse en allerede startet side.');
  assert.equal(test.handler(), 'reloaded');
  assert.equal(test.handler(), 'ignored');
  assert.equal(test.reloads(), 1, 'En senere reel worker-opdatering må kun genindlæse én gang.');
}

{
  const test = harness(false);
  test.control();
  assert.equal(test.handler(), 'claimed-first-install');
  assert.equal(test.reloads(), 0, 'Den normale første controllerchange-hændelse efter claim må ikke genindlæse siden.');
}

{
  const test = harness(true);
  assert.equal(test.handler(), 'reloaded');
  assert.equal(test.reloads(), 1, 'En allerede styret side skal fortsat tage en reel opdatering i brug.');
}

const [app, worker] = await Promise.all([
  fs.readFile(new URL('../app.js', import.meta.url), 'utf8'),
  fs.readFile(new URL('../service-worker.js', import.meta.url), 'utf8')
]);

// The initial page must load the manifest before the first legacy zone read.
const authCallbackAt = app.indexOf('await consumeAuthCallback()');
const manifestAt = app.indexOf('loadDataManifest()', authCallbackAt);
const firstZoneReadAt = app.indexOf('loadZones({manifest})', authCallbackAt);
assert(authCallbackAt >= 0 && manifestAt > authCallbackAt && firstZoneReadAt > manifestAt);
assert.match(app, /conditionDetailsReady=conditions\.detailsAvailable===true/);
assert.match(app, /if\(!partitioned&&conditionDetailsReady\)return Promise\.resolve\(state\.conditions\)/);

// The visible emergency snapshot, zone panes and re-entry use the exact verified hour.
assert.match(app,
  /function emergencySnapshotReferenceAt\(\)[\s\S]{0,240}productionReferenceAt/,
  'The public view must derive the snapshot time from the manifest-bound startup.',
);
assert.match(app,
  /localZoneScore\(zone,emergencySnapshotReferenceAt\(\)\)/,
  'The public view must use the timestamped manifest-bound startup score.',
);
assert.match(app,
  /emergencyDetailsDeferred[\s\S]{0,360}runtimeSnapshotText\('data'/,
  'The public status must describe the deferred snapshot as older data.',
);
assert.match(app,
  /snapshotReference&&Array\.isArray\(visiblePrepared\)[\s\S]{0,420}Date\.parse\(row\.time\)>=currentHourMs/,
  'The deferred national forecast must discard already elapsed forecast rows.',
);
assert.match(app,
  /tripButton\.disabled=snapshotOnly[\s\S]{0,180}runtimeSnapshotText\('trip'\)/,
  'Trip capture must remain closed when displayed score time is older than the selected runtime hour.',
);
assert.match(app,
  /availability\?\.mode==='EMERGENCY_LAST_COMPLETE'[\s\S]{0,300}t\('data\.emergency',[\s\S]{0,420}selectedReferenceAt[\s\S]{0,420}ageReferenceAt[\s\S]{0,420}ageHours[\s\S]{0,420}knownCount[\s\S]{0,420}unknownComparableAgeCount[\s\S]{0,420}totalCount/,
  'The public status line must identify projected hour, conservative source age, and closed aggregate counts');
assert.match(app,
  /availability\.mode==='FRESH'[\s\S]{0,220}ageReferenceAt\)\+3600000\+1[\s\S]{0,220}selectedReferenceAt\)\+3600000/,
  'fresh data must be re-evaluated at the source-age and selected-hour boundaries');
assert.match(app,
  /conditionDetailsReady=conditions\.detailsAvailable===true;[\s\S]{0,100}scheduleConditionRuntimeGate\(\)/,
  'An atomically loaded emergency detail bundle must not be fetched a second time');
assert.match(app,
  /visibilitychange[\s\S]{0,160}reevaluateConditionRuntime\(\)/,
  'A restored or newly visible page must re-evaluate the emergency horizon');
assert.match(app, /generation!==runtimeGeneration\|\|selectedReferenceAt!==state\.conditions\.publicRuntimeAvailability\?\.selectedReferenceAt/);
assert.match(app, /refreshPublicLandingRuntime\(\{manifest:activeManifest,view:previousLanding,conditions:previous\}\)/);
assert.match(app, /visibilitychange/);

assert.doesNotMatch(app, /const manifestPromise=loadDataManifest\(\)/, 'Den afviste parallelle startgren må ikke være tilbage.');
const startMarker='  const manifest=await loadDataManifest();activeManifest=manifest;';
const endMarker='  conditionDetailsReady=conditions.detailsAvailable';
const startAt=app.indexOf(startMarker),endAt=app.indexOf(endMarker,startAt);
assert(startAt>=0&&endAt>startAt);
const initialStartup=app.slice(startAt,endAt);
for(const test of ['marked-valid','marked-invalid','legacy']){
  const calls=[];
  const startup=vm.createContext({
    state:{},activeManifest:null,activeLandingView:null,
    loadDataManifest:async()=>{calls.push('manifest');return {detailDelivery:test==='legacy'?{}:{mapHoursLandingSchema:1}};},
    loadPublicLandingView:async()=>{
      calls.push('compact');
      if(test==='marked-invalid')throw new Error('exact compact hour absent');
      return {zones:{verifiedRegistry:true}};
    },
    loadZones:async()=>{calls.push('zones');return {verifiedRegistry:true};},
    loadConditions:async()=>{calls.push('full');return {available:true};},
    projectPublicCoastlines:zones=>zones,renderZones:()=>({mapLayer:true}),map:{},
    performance:{mark(){}},dataStatus:{},t:key=>key,console:{warn(){}},
  });
  await vm.runInContext('(async()=>{'+initialStartup+'})()',startup);
  assert(startup.state.zones.verifiedRegistry && startup.state.zoneLayer.mapLayer);
  assert.deepEqual(calls,test==='marked-valid'?['manifest','compact']
    :test==='marked-invalid'?['manifest','compact','zones']:['manifest','zones','full']);
  assert.equal(startup.state.conditions.available,test==='legacy');
}
assert.match(worker, /self\.clients\.claim\(\)/, 'Service workeren skal fortsat kunne overtage den første åbne side uden manuel reload.');
assert.doesNotMatch(worker, /assets\/about\/(?:jakob-|ravjagt-med-boern-)/, 'Store Om-billeder må ikke hentes under første service-worker-installation.');
assert.equal(worker.includes('`./data/zones.geojson?v=${APP_VERSION}`'), false, 'Kortfilen må ikke hentes igen under første service-worker-installation.');

const index = await fs.readFile(new URL('../index.html', import.meta.url), 'utf8');
const bootstrap = await fs.readFile(new URL('../bootstrap.js', import.meta.url), 'utf8');
const releaseVersion = JSON.parse(await fs.readFile(new URL('../package.json', import.meta.url), 'utf8')).version;
const previousCopySuffix = `?v=${releaseVersion}&copy=footer-20261005`;
const previousUiSuffix = `${previousCopySuffix}&ui=account-20261006`;
const previousShareSuffix = `${previousCopySuffix}&ui=forecast-share-20261024`;
const previousPanelSuffix = `${previousCopySuffix}&ui=zone-panels-20261027`;
const previousAssistantSuffix = `${previousPanelSuffix}&assistant=forecast-followup-20261101`;
const previousDomainSuffix = `${previousAssistantSuffix}&share=custom-domain-20261102`;
const previousTransportSuffix = `${previousDomainSuffix}&transport=public-json-bridge-20261103`;
const previousMapSuffix = `${previousTransportSuffix}&map=plain-map-v3-20261104`;
const assistantSuffix = `${previousMapSuffix}&assistant-topic=wind-followup-20261110&assistant-find=20261119`;
const previousHelpSuffix = `${assistantSuffix}&assistant-help=20261120`;
const previousReadySuffix = `${assistantSuffix}&assistant-help=20261121`;
const previousDaylightSuffix = `${previousReadySuffix}&assistant-ready=20261122`;
const previousFrameSuffix = `${previousDaylightSuffix}&assistant-followup=daylight-frame-20261122`;
const previousDataReadySuffix = `${previousFrameSuffix}&assistant-data=ready-20261123`;
const previousPublishedHelpSuffix = previousDataReadySuffix.replace('assistant-help=20261121', 'assistant-help=20261123');
const previousOriginHelpSuffix = previousPublishedHelpSuffix.replace('assistant-help=20261123', 'assistant-help=20261123-origin-and-net');
const previousRamanHelpSuffix = previousOriginHelpSuffix.replace('assistant-help=20261123-origin-and-net', 'assistant-help=20261124-raman-followup');
const previousLandingHelpSuffix = previousRamanHelpSuffix.replace('assistant-help=20261124-raman-followup', 'assistant-help=20261124-landing-precision');
const previousWaterChangeSuffix = previousLandingHelpSuffix.replace('assistant-help=20261124-landing-precision', 'assistant-help=20261124-water-change');
const previousUvSuffix = previousWaterChangeSuffix.replace('assistant-help=20261124-water-change', 'assistant-help=20261125-uv-identification-daylight');
const previousTabLanguageSuffix = `${previousUvSuffix}&assistant-locale=tab-20261125`;
const previousTopicTabSuffix = `${previousUvSuffix}&assistant-locale=topic-tab-20261125`;
const tripTestTag = '&trip-test=20261125';
const previousCareSuffix = previousTopicTabSuffix.replace('assistant-help=20261125-uv-identification-daylight', 'assistant-help=20261126-cracked-amber-care');
const previousTripTestSuffix = `${previousTopicTabSuffix}${tripTestTag}`;
const previousCareTripTestSuffix = `${previousCareSuffix}${tripTestTag}`;
const previousRamanEntrySuffix = previousCareTripTestSuffix.replace('assistant-help=20261126-cracked-amber-care', 'assistant-help=20261127-beach-signs')
  .replace('assistant-locale=topic-tab-20261125', 'assistant-locale=topic-tab-raman-20261127');
const waterLevelCardTag = '&water-level-card=20261128';
const tripHourTag = '&trip-hour=20261129';
const previousWaterLevelCardSuffix = previousRamanEntrySuffix + waterLevelCardTag;
const tripOwnerTag = '&trip-owner=20261129';
const tripForecastTag = '&trip-forecast=20261129';
const suffix = previousWaterLevelCardSuffix + tripHourTag + tripOwnerTag + tripForecastTag;
assert.ok(index.includes(`src="bootstrap.js${suffix}"`));
assert.ok(bootstrap.includes(`await import("./app.js${suffix}")`));
const oldAccountPanelSuffix = `?v=${releaseVersion}&ui=account-20261006`;
const oldTripModuleSuffix = `?v=${releaseVersion}`;
const accountPanelSuffix = oldAccountPanelSuffix + tripTestTag + tripHourTag + tripOwnerTag + tripForecastTag;
const tripModuleSuffix = oldTripModuleSuffix + tripTestTag + tripHourTag;
const accountPanel = await fs.readFile(new URL('../js/ui/account-panel.js', import.meta.url), 'utf8');
const tripRuntime = await fs.readFile(new URL('../js/services/trip-evidence-runtime.js', import.meta.url), 'utf8');
const tripController = await fs.readFile(new URL('../js/services/trip-evidence-controller.js', import.meta.url), 'utf8');
assert.ok(app.includes(`"./js/ui/account-panel.js${accountPanelSuffix}"`));
assert.ok(app.includes(`'./js/services/trip-evidence-runtime.js${tripModuleSuffix + tripOwnerTag + tripForecastTag}'`));
assert.ok(tripRuntime.includes(`'./trip-evidence-controller.js${tripModuleSuffix + tripOwnerTag + tripForecastTag}'`));
assert.ok(accountPanel.includes(`"./trip-evidence-dialog.js${tripModuleSuffix}"`));
for (const caller of [tripRuntime, tripController]) {
  assert.ok(caller.includes(`'../ui/trip-evidence-dialog.js${tripModuleSuffix}'`),
    'Account reporting and start/finish must load the same version of the shared trip dialog.');
}
const admin = await fs.readFile(new URL('../admin.html', import.meta.url), 'utf8');
const dashboard = await fs.readFile(new URL('../js/ui/admin-dashboard.js', import.meta.url), 'utf8');
const adminDependencySuffix = `?v=${releaseVersion}&ui=admin-model-startup-20261101&map=plain-map-v3-20261104`;
const previousAdminEntrypointSuffix = `${adminDependencySuffix}&observations=local-scope-20261106`;
const authTabsTag = '&auth-tabs=20261129';
const adminStudySuffix = `?v=${releaseVersion}&study=frozen-replay-noise-20261106${authTabsTag}`;
const previousStudyEntrypointSuffix = `${previousAdminEntrypointSuffix}&study=frozen-replay-noise-20261106`;
const previousProbeEntrypointSuffix = `${previousStudyEntrypointSuffix}&probe=owner-notice-20261109`;
const previousVisitEntrypointSuffix = `${previousProbeEntrypointSuffix}&visits=scope-20261108`;
const adminEntrypointSuffix = admin.match(/src="js\/ui\/admin-dashboard\.js(\?[^"]+)"/)?.[1];
assert.ok(adminEntrypointSuffix);
assert.equal(new URLSearchParams(adminEntrypointSuffix).get('v'), releaseVersion);
assert.ok(dashboard.includes(`../services/data-service.js${adminDependencySuffix}`));
assert.ok(dashboard.includes(`./admin-private-trip-study.js${adminStudySuffix}`));
const visitorReportSuffix = `?v=${releaseVersion}&report=scope-20261108${authTabsTag}`;
assert.ok(dashboard.includes(`../services/visitor-report-service.js${visitorReportSuffix}`));
const workerMapTag = worker.match(/const COMPACT_MAP = "([^"]+)";/)?.[1];
assert.ok(workerMapTag);
const workerTransportTag = worker.match(/const PUBLIC_JSON_TRANSPORT = "([^"]+)";/)?.[1];
assert.ok(workerTransportTag);
const workerAssets = worker.replaceAll('${APP_VERSION}', releaseVersion)
  .replaceAll('${COMPACT_MAP}', workerMapTag).replaceAll('${PUBLIC_JSON_TRANSPORT}', workerTransportTag);
assert.ok(workerAssets.includes(`./bootstrap.js${suffix}`));
assert.ok(workerAssets.includes(`./app.js${suffix}`));
const previousZonePanel = `./js/ui/info-panel.js?v=${releaseVersion}&ui=zone-panels-20261027&map=${workerMapTag}`;
const zonePanel = previousZonePanel + waterLevelCardTag;
assert.ok(app.includes(`"${zonePanel}"`));
assert.ok(workerAssets.includes(zonePanel));
assert.ok(workerAssets.includes(`./js/ui/account-panel.js${accountPanelSuffix}`));
assert.ok(workerAssets.includes(`./js/i18n.js?v=${releaseVersion}`));
assert.ok(workerAssets.includes(`./js/ui/admin-dashboard.js${adminEntrypointSuffix}`));
assert.ok(workerAssets.includes(`./js/services/visitor-report-service.js${visitorReportSuffix}`));
assert.ok(worker.replaceAll('${APP_VERSION}',releaseVersion).includes(`./js/ui/admin-private-trip-study.js${adminStudySuffix}`),
  'Offline-listen skal følge den præcise nye statistikimportadresse.');

// Exercise the existing worker with earlier same-version assets in cache.
// A new app URL must bypass previous same-version copies without deleting
// them or refetching the new asset once cached.
const handlers = new Map();
const origin = 'https://ravradar.test';
// Every published path to the login singleton must cross new URLs, even
// while a browser still uses the preceding same-version cache-first worker.
const authPath = '/js/services/auth-service.js';
const canonicalAuth = new URL(authPath + '?v=' + releaseVersion + authTabsTag, origin).href;
const observationPath = '/js/services/observation-service.js';
const canonicalObservation = new URL(observationPath + '?v=' + releaseVersion + tripOwnerTag + tripForecastTag, origin).href;
function assetsDependingOn(paths, seeds) {
  const callers = new Set(seeds);
  let previousSize;
  do {
    previousSize = callers.size;
    for (const [url, imports] of paths) if (imports.some(next => callers.has(next))) callers.add(url);
  } while (callers.size !== previousSize);
  return callers;
}
for (const htmlName of ['index.html', 'admin.html', 'handbook.html']) {
  const html = await fs.readFile(new URL('../' + htmlName, import.meta.url), 'utf8');
  const roots = [...html.matchAll(/<script\b[^>]*type="module"[^>]*src="([^"]+)"[^>]*>/g)];
  assert.equal(roots.length, 1, htmlName);
  const paths = new Map();
  const stack = [new URL(roots[0][1], origin).href];
  while (stack.length) {
    const url = new URL(stack.pop());
    if (paths.has(url.href)) continue;
    const bytes = await fs.readFile(new URL('..' + url.pathname, import.meta.url), 'utf8')
      .catch(error => {
        if (error.code === 'ENOENT' && url.pathname === '/knowledge/rav-assistant-local-v2.js') return '';
        throw error;
      });
    const imports = exactRelativeModuleSpecifiers(bytes, url.pathname).map(specifier => new URL(specifier, url).href);
    paths.set(url.href, imports);
    stack.push(...imports);
  }
  const authAssets = [...paths.keys()].filter(url => new URL(url).pathname === authPath);
  assert.deepEqual(authAssets, [canonicalAuth], htmlName + ' must use one fresh auth singleton');
  for (const caller of assetsDependingOn(paths, authAssets)) {
    assert.match(new URL(caller).search, /[?&](?:auth-tabs|trip-owner)=20261129(?:&|$)/,
      'The prior worker must not supply an old auth caller to ' + htmlName + ': ' + caller);
  }
  const observationAssets = [...paths.keys()].filter(url => new URL(url).pathname === observationPath);
  assert.deepEqual(observationAssets, htmlName === 'handbook.html' ? [] : [canonicalObservation]);
  for (const caller of assetsDependingOn(paths, observationAssets)) {
    assert.equal(new URL(caller).searchParams.get('trip-forecast'), '20261129',
      'An old cache entry cannot stand in for an observation caller in ' + htmlName + ': ' + caller);
  }
}
const cached = new Map([
  [`${origin}${observationPath}?v=${releaseVersion}${tripOwnerTag}`, new Response('previous-account-observations')],
  [`${origin}${observationPath}?v=${releaseVersion}${authTabsTag}`, new Response('previous-admin-observations')],
  [`${origin}/bootstrap.js?v=${releaseVersion}`, new Response('old-bootstrap')],
  [`${origin}/app.js?v=${releaseVersion}`, new Response('old-app')],
  [`${origin}/bootstrap.js${previousCopySuffix}`, new Response('footer-bootstrap')],
  [`${origin}/app.js${previousCopySuffix}`, new Response('footer-app')],
  [`${origin}/bootstrap.js${previousUiSuffix}`, new Response('account-bootstrap')],
  [`${origin}/app.js${previousUiSuffix}`, new Response('account-app')],
  [`${origin}/bootstrap.js${previousShareSuffix}`, new Response('share-bootstrap')],
  [`${origin}/app.js${previousShareSuffix}`, new Response('share-app')],
  [`${origin}/js/ui/admin-dashboard.js${adminDependencySuffix}`, new Response('old-admin')],
  [`${origin}/js/ui/admin-dashboard.js${previousAdminEntrypointSuffix}`, new Response('old-observations-admin')],
  [`${origin}/js/ui/admin-dashboard.js${previousStudyEntrypointSuffix}`, new Response('old-study-admin')],
  [`${origin}/js/ui/admin-dashboard.js${previousProbeEntrypointSuffix}`, new Response('old-probe-admin')],
  [`${origin}/js/ui/admin-dashboard.js${previousVisitEntrypointSuffix}`, new Response('old-visits-admin')],
  [`${origin}/js/ui/admin-private-trip-study.js?v=${releaseVersion}`, new Response('old-private-study')],
  [`${origin}/js/services/data-service.js${adminDependencySuffix}`, new Response('current-admin-data')],
]);
const previousDeliveredAssets = [
  [previousPanelSuffix, 'panel'], [previousAssistantSuffix, 'assistant'], [previousDomainSuffix, 'domain'],
  [previousTransportSuffix, 'transport'], [previousMapSuffix, 'map'], [previousHelpSuffix, 'help'], [previousReadySuffix, 'ready'], [previousDaylightSuffix, 'startup-ready'],
  [previousFrameSuffix, 'data-ready'], [previousDataReadySuffix, 'previous-data-ready'],
  [previousPublishedHelpSuffix, 'previous-published-help'], [previousRamanHelpSuffix, 'previous-raman-help'],
  [previousLandingHelpSuffix, 'previous-landing-help'],
  [previousWaterChangeSuffix, 'previous-water-change'], [previousUvSuffix, 'previous-uv-identification'],
  [previousTabLanguageSuffix, 'previous-tab-language'],
  [previousTopicTabSuffix, 'previous-topic-tab'],
  [previousCareSuffix, 'previous-care'], [previousTripTestSuffix, 'previous-trip-test'],
  [previousCareTripTestSuffix, 'previous-care-trip-test'], [previousRamanEntrySuffix, 'previous-raman-entry'],
  [previousWaterLevelCardSuffix, 'previous-water-level-card'],
  [previousWaterLevelCardSuffix + tripHourTag + tripOwnerTag, 'previous-trip-owner'],
];
for (const [oldSuffix, label] of previousDeliveredAssets) {
  for (const file of ['bootstrap.js', 'app.js']) cached.set(`${origin}/${file}${oldSuffix}`, new Response(`${label}-${file}`));
}
const fetched = [], precached = [];
vm.runInNewContext(worker, {
  URL, Response, Request: class extends Request {
    constructor(url, options) { super(new URL(url, origin), options); }
  },
  self: { location: {origin}, addEventListener: (event, handler) => handlers.set(event, handler) },
  caches: { open: async () => ({
    match: async request => cached.get(request.url),
    put: (request, response) => cached.set(request.url, response),
    add: async request => { precached.push(request); },
  }) },
  fetch: async request => { fetched.push(request.url); return new Response(`new:${request.url}`); },
});
let installation;
handlers.get('install')({waitUntil: promise => {installation=promise;}});
await installation;
const accountPanelUrl = new URL(`./js/ui/account-panel.js${accountPanelSuffix}`, origin);
assert.deepEqual(precached.filter(request => request instanceof Request).map(request => [request.url, request.cache]),
  [[canonicalAuth, 'reload'], [canonicalObservation, 'reload'], [accountPanelUrl.href, 'reload']]);
for (let pass = 0; pass < 2; pass++) {
  let response;
  const request = { method: 'GET', mode: 'cors', url: canonicalObservation };
  handlers.get('fetch')({ request, respondWith: value => { response = value; } });
  assert.equal(await (await response).text(), `new:${canonicalObservation}`);
}
assert.equal(fetched.filter(url => url === canonicalObservation).length, 1);
for (const file of ['bootstrap.js', 'app.js']) {
  let response;
  const request = {method:'GET',mode:'cors',url:`${origin}/${file}${suffix}`};
  handlers.get('fetch')({request,respondWith:value => {response=value;}});
  assert.equal(await (await response).text(),`new:${request.url}`);
  assert.ok(cached.has(`${origin}/${file}?v=${releaseVersion}`), 'Do not delete unrelated existing caches.');
  assert.equal(await cached.get(`${origin}/${file}?v=${releaseVersion}`).clone().text(),
    file === 'bootstrap.js' ? 'old-bootstrap' : 'old-app');
  assert.equal(await cached.get(`${origin}/${file}${previousCopySuffix}`).clone().text(),
    file === 'bootstrap.js' ? 'footer-bootstrap' : 'footer-app');
  assert.equal(await cached.get(`${origin}/${file}${previousUiSuffix}`).clone().text(),
    file === 'bootstrap.js' ? 'account-bootstrap' : 'account-app');
  assert.equal(await cached.get(`${origin}/${file}${previousShareSuffix}`).clone().text(),
    file === 'bootstrap.js' ? 'share-bootstrap' : 'share-app');
  for (const [oldSuffix, label] of previousDeliveredAssets) {
    assert.equal(await cached.get(`${origin}/${file}${oldSuffix}`).clone().text(), `${label}-${file}`,
      'Previously delivered same-version assets stay separate from the new app cache key.');
  }
  handlers.get('fetch')({request,respondWith:value => {response=value;}});
  assert.equal(await (await response).text(), `new:${request.url}`,
    'The exact new UI asset must be reusable from its own cache key.');
}
assert.ok(precached.includes(zonePanel));
const previousZonePanelUrl = new URL(previousZonePanel, origin).href;
const zonePanelUrl = new URL(zonePanel, origin).href;
cached.set(previousZonePanelUrl, new Response('previous-zone-panel'));
for (let pass = 0; pass < 2; pass++) {
  let response;
  handlers.get('fetch')({request:{method:'GET',mode:'cors',url:zonePanelUrl},respondWith:value => {response=value;}});
  assert.equal(await (await response).text(), `new:${zonePanelUrl}`);
}
assert.equal(await cached.get(previousZonePanelUrl).clone().text(), 'previous-zone-panel');
const oldHelpUrl = `${origin}/js/services/rav-assistant-public-help.js?v=${releaseVersion}&ui=public-help-20261120`;
const previousPublishedHelpPath = `./js/services/rav-assistant-public-help.js?v=${releaseVersion}&ui=public-help-20261123&followup=daylight-20261122`;
const previousOriginHelpPath = previousPublishedHelpPath.replace('ui=public-help-20261123', 'ui=public-help-20261123-origin-and-net');
const previousRamanHelpPath = previousOriginHelpPath.replace('ui=public-help-20261123-origin-and-net', 'ui=public-help-20261124-raman-followup');
const previousLandingHelpPath = previousRamanHelpPath.replace('ui=public-help-20261124-raman-followup', 'ui=public-help-20261124-landing-precision');
const previousWaterChangeHelpPath = previousLandingHelpPath.replace('ui=public-help-20261124-landing-precision', 'ui=public-help-20261124-water-change');
const previousUvHelpPath = previousWaterChangeHelpPath.replace('ui=public-help-20261124-water-change', 'ui=public-help-20261125-uv-identification-daylight');
const previousTopicTabHelpPath = `${previousUvHelpPath}&locale=topic-tab-20261125`;
const previousCareHelpPath = previousTopicTabHelpPath.replace('ui=public-help-20261125-uv-identification-daylight', 'ui=public-help-20261126-cracked-amber-care');
const helpPath = previousCareHelpPath.replace('ui=public-help-20261126-cracked-amber-care', 'ui=public-help-20261127-beach-signs')
  .replace('locale=topic-tab-20261125', 'locale=topic-tab-raman-20261127');
const previousAssistantPath = `./js/services/rav-assistant.js?v=${releaseVersion}`;
const assistantPath = `${previousAssistantPath}&locale=topic-tab-raman-20261127`;
assert.ok(app.includes(`from "${assistantPath}"`));
const helpSource = await fs.readFile(new URL('../js/services/rav-assistant-public-help.js', import.meta.url), 'utf8');
assert.ok(helpSource.includes(`from '${assistantPath.replace('./js/services/', './')}'`));
const assistantSource = await fs.readFile(new URL('../js/services/rav-assistant.js', import.meta.url), 'utf8');
const cataloguePath = `../../knowledge/rav-assistant-local-v2.js?v=${releaseVersion}&method=raman-compare-20261127`;
assert.ok(helpSource.includes(`from '${cataloguePath}'`));
assert.ok(assistantSource.includes(`from "${cataloguePath}"`));
assert.ok(app.includes(`from "${helpPath}"`));
cached.set(oldHelpUrl, new Response('old-help-module'));
const previousHelpUrl = `${origin}/js/services/rav-assistant-public-help.js?v=${releaseVersion}&ui=public-help-20261121`;
cached.set(previousHelpUrl, new Response('previous-help-module'));
const previousDaylightHelpUrl = `${previousHelpUrl}&followup=daylight-20261122`;
cached.set(previousDaylightHelpUrl, new Response('previous-daylight-help-module'));
const previousPublishedHelpUrl = new URL(previousPublishedHelpPath, origin).href;
cached.set(previousPublishedHelpUrl, new Response('previous-published-help-module'));
const previousOriginHelpUrl = new URL(previousOriginHelpPath, origin).href;
cached.set(previousOriginHelpUrl, new Response('previous-origin-help-module'));
const previousRamanHelpUrl = new URL(previousRamanHelpPath, origin).href;
cached.set(previousRamanHelpUrl, new Response('previous-raman-help-module'));
const previousLandingHelpUrl = new URL(previousLandingHelpPath, origin).href;
cached.set(previousLandingHelpUrl, new Response('previous-landing-help-module'));
const previousWaterChangeHelpUrl = new URL(previousWaterChangeHelpPath, origin).href;
cached.set(previousWaterChangeHelpUrl, new Response('previous-water-change-help-module'));
const previousUvHelpUrl = new URL(previousUvHelpPath, origin).href;
const previousAssistantUrl = new URL(previousAssistantPath, origin).href;
cached.set(previousUvHelpUrl, new Response('previous-uv-help-module'));
const previousTopicTabHelpUrl = new URL(previousTopicTabHelpPath, origin).href;
cached.set(previousTopicTabHelpUrl, new Response('previous-topic-tab-help-module'));
const previousCareHelpUrl = new URL(previousCareHelpPath, origin).href;
cached.set(previousCareHelpUrl, new Response('previous-care-help-module'));
cached.set(previousAssistantUrl, new Response('previous-assistant-module'));
const assistantModuleUrls = [helpPath, assistantPath].map(path => new URL(path, origin).href);
for (const url of assistantModuleUrls) {
  const request = {method:'GET',mode:'cors',url};
  for (let pass = 0; pass < 2; pass++) {
    let response;
    handlers.get('fetch')({request,respondWith:value => {response=value;}});
    assert.equal(await (await response).text(), `new:${url}`);
  }
}
assert.equal(await cached.get(previousUvHelpUrl).clone().text(), 'previous-uv-help-module');
assert.equal(await cached.get(previousTopicTabHelpUrl).clone().text(), 'previous-topic-tab-help-module');
assert.equal(await cached.get(previousCareHelpUrl).clone().text(), 'previous-care-help-module');
assert.equal(await cached.get(previousAssistantUrl).clone().text(), 'previous-assistant-module');
assert.equal(await cached.get(oldHelpUrl).clone().text(), 'old-help-module');
assert.equal(await cached.get(previousHelpUrl).clone().text(), 'previous-help-module');
assert.equal(await cached.get(previousDaylightHelpUrl).clone().text(), 'previous-daylight-help-module');
assert.equal(await cached.get(previousPublishedHelpUrl).clone().text(), 'previous-published-help-module');
assert.equal(await cached.get(previousOriginHelpUrl).clone().text(), 'previous-origin-help-module');
assert.equal(await cached.get(previousLandingHelpUrl).clone().text(), 'previous-landing-help-module');
assert.equal(await cached.get(previousWaterChangeHelpUrl).clone().text(), 'previous-water-change-help-module');
const tripDialogUrl = new URL(`./js/ui/trip-evidence-dialog.js${tripModuleSuffix}`, origin);
const tripAssets = [[accountPanelUrl, oldAccountPanelSuffix], [tripDialogUrl, oldTripModuleSuffix]];
for (const [url, oldSuffix] of tripAssets) {
  const oldUrl = url.origin + url.pathname + oldSuffix;
  cached.set(oldUrl, new Response('previous-trip-module'));
  for (let pass = 0; pass < 2; pass++) {
    let response;
    handlers.get('fetch')({request:{method:'GET',mode:'cors',url:url.href},respondWith:value => {response=value;}});
    assert.equal(await (await response).text(), `new:${url.href}`);
  }
  assert.equal(await cached.get(oldUrl).clone().text(), 'previous-trip-module');
}
const startupRequests = [canonicalObservation, `${origin}/bootstrap.js${suffix}`, `${origin}/app.js${suffix}`, zonePanelUrl, ...assistantModuleUrls,
  ...tripAssets.map(([url]) => url.href)];
assert.deepEqual(fetched, startupRequests);

// The admin-only copy update gets a new exact key; its unchanged data import
// must still reuse its existing key. Exercise the real service-worker handler.
const adminRequest={method:'GET',mode:'cors',url:`${origin}/js/ui/admin-dashboard.js${adminEntrypointSuffix}`};
for(let pass=0;pass<2;pass++){
  let response;
  handlers.get('fetch')({request:adminRequest,respondWith:value=>{response=value;}});
  assert.equal(await (await response).text(),`new:${adminRequest.url}`,
    'The new admin entry must bypass an old same-version URL and then reuse its own cached response.');
  assert.equal(await cached.get(`${origin}/js/ui/admin-dashboard.js${adminDependencySuffix}`).clone().text(),'old-admin',
    'An admin entry update must not delete an older cached asset.');
  assert.equal(await cached.get(`${origin}/js/ui/admin-dashboard.js${previousAdminEntrypointSuffix}`).clone().text(),'old-observations-admin',
    'Den tidligere leverede observationsadresse bevares som særskilt gammel kode.');
  assert.equal(await cached.get(`${origin}/js/ui/admin-dashboard.js${previousStudyEntrypointSuffix}`).clone().text(),'old-study-admin',
    'Prøvemailens adminadresse omgår den tidligere leverede studieadresse.');
  assert.equal(await cached.get(`${origin}/js/ui/admin-dashboard.js${previousProbeEntrypointSuffix}`).clone().text(),'old-probe-admin',
    'The joined admin address preserves an older probe-only entry.');
}
assert.equal(await cached.get(`${origin}/js/ui/admin-dashboard.js${previousVisitEntrypointSuffix}`).clone().text(),'old-visits-admin',
  'The previous delivered admin remains intact while the new UI URL gets fresh code.');
const adminDataRequest={method:'GET',mode:'cors',url:`${origin}/js/services/data-service.js${adminDependencySuffix}`};
let adminDataResponse;
handlers.get('fetch')({request:adminDataRequest,respondWith:value=>{adminDataResponse=value;}});
assert.equal(await (await adminDataResponse).text(),'current-admin-data',
  'The unchanged admin data-service address must remain reusable without a network request.');
assert.deepEqual(fetched,[...startupRequests, adminRequest.url]);

// A fresh dashboard address must lead to a fresh child address, even when the
// old worker already cached both previous same-version modules.
const studyRequest={method:'GET',mode:'cors',url:`${origin}/js/ui/admin-private-trip-study.js${adminStudySuffix}`};
for(let pass=0;pass<2;pass++){
  let response;
  handlers.get('fetch')({request:studyRequest,respondWith:value=>{response=value;}});
  assert.equal(await (await response).text(),`new:${studyRequest.url}`);
  assert.equal(await cached.get(`${origin}/js/ui/admin-private-trip-study.js?v=${releaseVersion}`).clone().text(),'old-private-study',
    'Den nye statistikadresse må ikke genbruge eller slette den gamle v-only-kopi.');
}
assert.deepEqual(fetched,[...startupRequests, adminRequest.url, studyRequest.url]);



const maskSha='a'.repeat(64);
const maskRequest={method:'GET',mode:'cors',url:`${origin}/data/map/current-arrow-land-mask.json?sha256=${maskSha}`};
for(let pass=0;pass<2;pass++) {
  let response;
  handlers.get('fetch')({request:maskRequest,respondWith:value=>{response=value;}});
  assert.equal(await (await response).text(),`new:${maskRequest.url}`);
}
assert.equal(fetched.filter(url=>url===maskRequest.url).length,1,
  'The immutable pinned coast mask must be reused without background refetch on every page.');
assert.ok(!worker.slice(worker.indexOf('const STATIC'),worker.indexOf("self.addEventListener('install'")).includes('current-arrow-land-mask.json'),
  'The large mask must not be added to service-worker installation prefetch.');

console.log('Public cold start 4.0.303: sekventiel start, én første visning og let service-worker-installation består.');
