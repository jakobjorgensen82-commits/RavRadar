const APP_VERSION = "4.0.606";
const CACHE_PREFIX = "ravradar-app-";
const PUBLIC_JSON_TRANSPORT = "public-json-bridge-20261103";
const COMPACT_MAP = "plain-map-v3-20261104";
const CACHE = `${CACHE_PREFIX}${APP_VERSION.replaceAll('.', '-')}-${PUBLIC_JSON_TRANSPORT}-${COMPACT_MAP}-owner-notice-20261109-account-report-20261125-assistant-raman-route-trip-test-water-level-card-20261128-trip-hour-20261129-trip-owner-20261129-auth-tabs-20261129-trip-forecast-20261129-points-complete-revision-20261130-trip-statistics-copy-20261130-zone-link-20261201-trip-statistics-confirmation-20261201-top20-zone-day-20261201-own-trip-export-20261203-review-owner-20261203-account-auth-submit-20261203-review-retry-20261203-trip-feedback-20261204-now-current-20261206-landing-parallel-20261214-module-transport-20261214-first-read-20261215-trip-draft-20261216-account-privacy-20261218-review-archive-20261218-admin-clarity-20261219-operations-20261219-owner-start-20261219-linked-days-20261220-usage-trend-20261225-book-teaser-20261225-seo-20261229-backup-status-20261230-native-reserve-20261230-trip-midpoint-20270101-water-zone-scope-20270102-public-coverage-20270102`;
const ACCOUNT_PANEL_ASSET = `./js/ui/account-panel.js?v=${APP_VERSION}&ui=account-20261006&trip-test=20261125&trip-hour=20261129&trip-owner=20261129&trip-forecast=20261129&trip-statistics-confirmation=20261201&own-trip-export=20261203&account-auth-submit=20261203&account-privacy=20261218&trip-midpoint=20270101`;
const BOOTSTRAP_ASSET = `./bootstrap.js?v=${APP_VERSION}&copy=footer-20261005&ui=zone-panels-20261027&assistant=forecast-followup-20261101&share=custom-domain-20261102&transport=${PUBLIC_JSON_TRANSPORT}&map=${COMPACT_MAP}&assistant-topic=wind-followup-20261110&assistant-find=20261119&assistant-help=20261127-beach-signs&assistant-ready=20261122&assistant-followup=daylight-frame-20261122&assistant-data=ready-20261123&assistant-locale=topic-tab-raman-20261127&trip-test=20261125&water-level-card=20261128&trip-hour=20261129&trip-owner=20261129&trip-forecast=20261129&zone-link=20261201&trip-statistics-confirmation=20261201&top20-zone-day=20261201&own-trip-export=20261203&account-auth-submit=20261203&trip-feedback=20261204&now-current=20261206&landing=parallel-20261214&first-read=20261215&startup=module-transport-20261214&arrow-boundary=20261215-coast&trip-draft=20261216&account-privacy=20261218&linked-days=20261220&trip-midpoint=20270101&water-zone-scope=20270102`;
const APP_ASSET = `./app.js?v=${APP_VERSION}&copy=footer-20261005&ui=zone-panels-20261027&assistant=forecast-followup-20261101&share=custom-domain-20261102&transport=${PUBLIC_JSON_TRANSPORT}&map=${COMPACT_MAP}&assistant-topic=wind-followup-20261110&assistant-find=20261119&assistant-help=20261127-beach-signs&assistant-ready=20261122&assistant-followup=daylight-frame-20261122&assistant-data=ready-20261123&assistant-locale=topic-tab-raman-20261127&trip-test=20261125&water-level-card=20261128&trip-hour=20261129&trip-owner=20261129&trip-forecast=20261129&zone-link=20261201&trip-statistics-confirmation=20261201&top20-zone-day=20261201&own-trip-export=20261203&account-auth-submit=20261203&trip-feedback=20261204&now-current=20261206&landing=parallel-20261214&first-read=20261215&startup=module-transport-20261214&arrow-boundary=20261215-coast&trip-draft=20261216&account-privacy=20261218&linked-days=20261220&trip-midpoint=20270101&water-zone-scope=20270102`;
const AUTH_SESSION_ASSET = `./js/services/auth-service.js?v=${APP_VERSION}&auth-tabs=20261129`;
const TRIP_OBSERVATION_ASSET = `./js/services/observation-service.js?v=${APP_VERSION}&trip-owner=20261129&trip-forecast=20261129&own-trip-export=20261203&trip-midpoint=20270101`;
const I18N_ASSET = `./js/i18n.js?v=${APP_VERSION}`;
// Byte ranges in the SHA-addressed backup and file hashes for equivalent-URL recovery.
const STARTUP_MODULE_SHA256 = "c3c727484b4098ecd23ae5813fa5d3f76e49b02f71b0031f3cd61d2eecefe27b";
const STARTUP_MODULES = {
  "js/core/ravscore-public-profile-contract.js": { start: 1, end: 5566, sha256: "ac011932b79b2ff5adf228e71882cdbea228b6fbc528887ccaa645d318dd86b4" },
  "js/core/ravscore-evidence-trust-contract.js": { start: 5566, end: 9043, sha256: "81a8560d2c9e7b372a7e6608da80dab993b7249ca7ef1c573378e6e9303e9157" },
  "js/core/ravscore-public-weather-source-age.js": { start: 9043, end: 16194, sha256: "e06902c660ad0337be478c5d9140c59cc0477164caa50efb5c9dc3b9f3faca26" },
  "js/core/ravscore-regime-memory.js": { start: 16194, end: 52431, sha256: "fd361b0b0d5cbb6bf7d7af632aad070be7c3e49dd4870837476bc96fe3f1cb22" },
  "js/services/storage-safety.js": { start: 52431, end: 56061, sha256: "44df9c7fdb8df977fc269dcd2fdb20df8a79773502465f7d155c92e9bbd12038" },
  "js/ui/map-tab-copy.js": { start: 56061, end: 56478, sha256: "54dca5460b7361bba41500836022e0baefe186ce3d33f0d0f90a348d4bc04898" },
};
const STARTUP_MODULE_ARCHIVE_BYTES = 56478;
let startupModuleArchive;
let startupModuleRetryAfter = 0;
const STATIC = [
  AUTH_SESSION_ASSET,
  TRIP_OBSERVATION_ASSET,
  `./js/services/public-delivery-transport-binding.js?v=${APP_VERSION}&map=${COMPACT_MAP}`,
  `./js/services/plain-map-hour.js?v=${APP_VERSION}&map=${COMPACT_MAP}`,
  `./js/services/zone-hour-preview.js?v=${APP_VERSION}&map=${COMPACT_MAP}`,
  `./js/ui/info-panel.js?v=${APP_VERSION}&ui=zone-panels-20261027&map=${COMPACT_MAP}&water-level-card=20261128&top20-zone-day=20261201&linked-days=20261220&water-zone-scope=20270102`,
  BOOTSTRAP_ASSET,
  APP_ASSET,
  `./js/services/data-service.js?v=${APP_VERSION}&ui=forecast-share-20261024&share=custom-domain-20261102&transport=${PUBLIC_JSON_TRANSPORT}&map=${COMPACT_MAP}&trip-hour=20261129&landing=parallel-20261214&first-read=20261215`,
  `./js/services/app-update-flow.js?v=${APP_VERSION}&transport=${PUBLIC_JSON_TRANSPORT}&first-read=20261215&arrow-boundary=20261215-coast&trip-draft=20261216&startup=module-transport-20261214&trip-midpoint=20270101&water-zone-scope=20270102`,
  `./js/services/public-json-transport.js?v=${APP_VERSION}&transport=${PUBLIC_JSON_TRANSPORT}`,
  `./js/core/public-page-resume.js?v=${APP_VERSION}`,
  ACCOUNT_PANEL_ASSET,
  "./js/services/vendor/fflate-0.8.2/browser.js",
  "./","./index.html","./about.html","./learn-international.html",`./about.css?v=${APP_VERSION}`,`./learn.css?v=${APP_VERSION}`,`./admin.css?v=${APP_VERSION}&admin-clarity=20261219&links=20261219`,I18N_ASSET,`./js/ui/about.js?v=${APP_VERSION}`,`./js/ui/about-i18n.js?v=${APP_VERSION}`,`./js/ui/learn-i18n.js?v=${APP_VERSION}`,`./js/ui/learn-i18n-de.js?v=${APP_VERSION}`,`./js/ui/learn-i18n-en.js?v=${APP_VERSION}`,`./js/ui/admin-dashboard.js?v=${APP_VERSION}&auth-tabs=20261129&trip-forecast=20261129&own-trip-export=20261203&review-owner=20261203&review-retry=20261203&trip-midpoint=20270101`,`./style.css?v=${APP_VERSION}`,`./bootstrap.js?v=${APP_VERSION}&auth-tabs=20261129&trip-forecast=20261129&own-trip-export=20261203&trip-midpoint=20270101`,`./app.js?v=${APP_VERSION}&auth-tabs=20261129&trip-forecast=20261129&own-trip-export=20261203&trip-midpoint=20270101`,
  `./about.css?v=${APP_VERSION}&ui=about-explainer-20261025`,
  `./js/ui/about.js?v=${APP_VERSION}&ui=about-explainer-20261025`,
  `./js/ui/about-i18n.js?v=${APP_VERSION}&ui=about-explainer-20261025`,
  `./js/ui/about-explainer.js?v=${APP_VERSION}&ui=about-explainer-20261025`,
  `./js/ui/about-explainer-i18n.js?v=${APP_VERSION}&ui=about-explainer-20261025`,
  `./js/ui/admin-dashboard.js?v=${APP_VERSION}&ui=admin-read-surfaces-20261112&map=${COMPACT_MAP}&observations=local-scope-20261129&study=frozen-replay-noise-20261106&points=complete-revision-20261130&probe=owner-notice-20261109&visits=scope-20261108&auth-tabs=20261129&trip-forecast=20261129&acceptance=admin-readonly-20261203&check=admin-forecast-check-20261206&assistant-check=20261206&own-trip-export=20261203&review-owner=20261203&review-retry=20261203&admin-frame=20261217&review-archive=20261218&admin-clarity=20261219&operations=20261219&links=20261219&owner-start=20261219&usage-trend=20261225&backup-status=20261230&native-reserve=20261230&trip-midpoint=20270101&public-coverage=20270102`,
  `./js/services/visitor-report-service.js?v=${APP_VERSION}&report=scope-20261108&auth-tabs=20261129`,
  `./js/ui/admin-direction-editor.js?v=${APP_VERSION}&points=complete-revision-20261130&admin-clarity=20261219`,
  `./js/ui/admin-private-trip-study.js?v=${APP_VERSION}&study=frozen-replay-noise-20261106&auth-tabs=20261129&admin-clarity=20261219`,
  `./js/services/data-service.js?v=${APP_VERSION}&ui=admin-model-startup-20261101&map=${COMPACT_MAP}`,
  `./js/services/site-function-test-service.js?v=${APP_VERSION}&ui=admin-model-startup-20261101&map=${COMPACT_MAP}&auth-tabs=20261129&acceptance=admin-readonly-20261203&check=admin-forecast-check-20261206&assistant-check=20261206`,
  `./js/services/admin-trip-count.js?v=${APP_VERSION}&ui=admin-current-data-20261028&auth-tabs=20261129`,
  `./js/services/admin-account-categories.js?v=${APP_VERSION}&ui=admin-current-data-20261028&auth-tabs=20261129`,
  `./js/ui/admin-account-erasure.js?v=${APP_VERSION}`,
  `./js/core/about-home-return.js?v=${APP_VERSION}`,
  `./assets/about/qrcode.min.js?v=${APP_VERSION}`,
  "./config.js","./manifest.webmanifest","./version.json",
  "./js/core/ravscore-model-contract.js","./js/core/score-presentation.js","./js/core/best-time-policy.js","./js/core/forecast-calendar.js","./js/core/local-zone-score.js","./js/core/ravscore-integrated-explanation-presenter.js",
  `./js/core/public-delivery-contract.js?v=${APP_VERSION}`,
  "./js/services/data-service.js","./js/services/zone-registry.js","./js/services/auth-service.js","./js/services/learning-analysis.js","./js/services/historical-analysis.js","./js/services/storage-safety.js",
  "./js/map/map-view.js","./js/ui/info-panel.js","./js/ui/account-panel.js","./js/ui/developer-panel.js"
];
self.addEventListener('install',event=>{
  const required = [BOOTSTRAP_ASSET, APP_ASSET, ACCOUNT_PANEL_ASSET];
  const reload = [...required, AUTH_SESSION_ASSET, TRIP_OBSERVATION_ASSET, I18N_ASSET];
  event.waitUntil(caches.open(CACHE).then(cache=>Promise.all(STATIC.map(url=>{
    const add=cache.add(reload.includes(url) ? new Request(url, { cache: 'reload' }) : url);
    return required.includes(url) ? add : add.catch(()=>{});
  }))));
});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith(CACHE_PREFIX)&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()));});
self.addEventListener('message',event=>{if(event.data?.type==='SKIP_WAITING')self.skipWaiting();});
async function networkFirst(request) {
  const cache = await caches.open(CACHE);
  try {
    const response = await fetch(request, {cache:'no-store'});
    if (response.ok) cache.put(request, response.clone());
    return response;
  } catch (error) {
    // Admin requires a current entry point and a live session.
    if (new URL(request.url).pathname.endsWith('/admin.html')) return Response.error();
    const cached = await cache.match(request);
    if (cached) return cached;
    if (new URL(request.url).pathname.endsWith('/learn.html')) {
      const guide = await cache.match('./learn-international.html');
      if (guide) return guide;
    }
    return (await cache.match('./index.html')) || Response.error();
  }
}
function isContentAddressedLiveData(url){return Boolean(url.searchParams.get('dataset'))&&/^[a-f0-9]{64}$/i.test(url.searchParams.get('sha')||'');}
async function liveData(request){
  try{
    const url=new URL(request.url);
    // Manifestet og ikke-adresserede livefiler skal altid være aktuelle.
    // Dataset-id + SHA gør derimod en prognosefil uforanderlig og sikker at
    // genbruge, også efter browserlukning og på en ny sideindlæsning.
    return await fetch(request,{cache:isContentAddressedLiveData(url)?'force-cache':'no-store'});
  }catch{return Response.error();}
}
async function cacheFirst(request){const cache=await caches.open(CACHE);const cached=await cache.match(request);if(cached)return cached;const response=await fetch(request);if(response.ok)cache.put(request,response.clone());return response;}
async function staleWhileRevalidate(request){const cache=await caches.open(CACHE);const cached=await cache.match(request);const update=fetch(request).then(response=>{if(response.ok)cache.put(request,response.clone());return response;}).catch(()=>null);return cached||await update||Response.error();}
function isJavaScript(response) {
  const type = response.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase();
  return type === 'text/javascript' || type === 'application/javascript';
}
async function scriptSha256(bytes) {
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  return Array.from(digest, byte => byte.toString(16).padStart(2, '0')).join('');
}
async function loadStartupModuleArchive(signal) {
  const url = new URL(`js/services/ravscore-startup-${STARTUP_MODULE_SHA256}.bin`, self.registration.scope);
  const response = await fetch(url.href, { cache: 'no-store', redirect: 'error', signal });
  if (response.status !== 200) throw new Error('STARTUP_MODULE_ARCHIVE_UNAVAILABLE');
  const bytes = await response.arrayBuffer();
  if (bytes.byteLength !== STARTUP_MODULE_ARCHIVE_BYTES) throw new Error('STARTUP_MODULE_ARCHIVE_SIZE');
  if (await scriptSha256(bytes) !== STARTUP_MODULE_SHA256) throw new Error('STARTUP_MODULE_ARCHIVE_INTEGRITY');
  return bytes;
}
async function hasScriptBody(response) {
  if (!response.body || response.headers.get('content-length') === '0') return false;
  const reader = response.clone().body.getReader();
  try {
    for (;;) {
      const { value, done } = await reader.read();
      if (done || value?.byteLength) return !done;
    }
  } finally {
    // Cancel only the inspection branch without waiting on the original body.
    void reader.cancel().catch(() => {});
  }
}
async function recoverArchivedScript(module, signal) {
  if (startupModuleRetryAfter && Date.now() >= startupModuleRetryAfter) {
    startupModuleArchive = undefined;
    startupModuleRetryAfter = 0;
  }
  startupModuleArchive ??= loadStartupModuleArchive(signal).catch(error => {
    startupModuleRetryAfter = Date.now() + 5000;
    throw error;
  });
  const archive = await startupModuleArchive;
  return new Response(archive.slice(module.start, module.end), {
    headers: { 'content-type': 'text/javascript; charset=utf-8' },
  });
}
async function readEquivalentScript(request, signal, module) {
  const sizeLimit = module ? module.end - module.start : 2 * 1024 * 1024;
  const path = new URL(request.url).pathname;
  for (const suffix of ['%2ejs', '.%6a%73']) {
    const url = new URL(request.url);
    url.pathname = path.slice(0, -3) + suffix;
    if (decodeURIComponent(url.pathname) !== path) return Response.error();
    try {
      const response = await fetch(url.href, {
        cache: 'no-store', credentials: request.credentials, mode: 'same-origin', redirect: 'error', signal,
      });
      if (response.status !== 200 || !isJavaScript(response) || !response.body) {
        await response.body?.cancel();
        continue;
      }
      const reader = response.body.getReader();
      const chunks = [];
      let bytes = 0;
      try {
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          bytes += value.byteLength;
          if (bytes > sizeLimit) throw new Error('Public script exceeds the retry size limit');
          chunks.push(value);
        }
      } finally {
        void reader.cancel().catch(() => {});
      }
      if (bytes) {
        const body = new Blob(chunks);
        if (module && (bytes !== sizeLimit || await scriptSha256(await body.arrayBuffer()) !== module.sha256)) continue;
        // Preserve the original module URL, including relative imports and import.meta.url.
        return new Response(body, {
          headers: { 'content-type': 'text/javascript; charset=utf-8' },
        });
      }
    } catch {
      if (signal.aborted) break;
    }
  }
  return Response.error();
}
async function readStartupModule(event, module, versioned) {
  const { request } = event;
  const cache = await caches.open(CACHE);
  const cached = await cache.match(request);
  const usableCache = cached && isJavaScript(cached) && await hasScriptBody(cached);
  if (versioned && usableCache) return cached;
  let response;
  try {
    response = await fetch(request, { cache: versioned ? 'default' : 'no-store', redirect: 'error' });
    if (response.status !== 200 || !isJavaScript(response)) return response;
    if (!await hasScriptBody(response)) {
      const signal = AbortSignal.timeout(5000);
      response = module ? await recoverArchivedScript(module, signal).catch(() => readEquivalentScript(request, signal, module))
        : await readEquivalentScript(request, signal);
      if (!response.ok) return usableCache ? cached : Response.error();
    }
  } catch {
    return usableCache ? cached : Response.error();
  }
  // respondWith keeps this event active until the response is ready. Extend it for the background write.
  event.waitUntil(cache.put(request, response.clone()).catch(() => {}));
  return response;
}
async function replaceCachedCurrentArrowLandMask(event) {
  const request = event.request;
  const response = await fetch(request);
  if (response.ok) {
    const copy = response.clone();
    event.waitUntil(caches.open(CACHE).then(cache => cache.put(request,copy)).catch(() => {}));
  }
  return response;
}

self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;const url=new URL(event.request.url);if(url.origin!==self.location.origin)return;
  if(event.request.mode==='navigate'){event.respondWith(networkFirst(event.request));return;}
  const registry = url.pathname.endsWith('/data/zones.geojson') || url.pathname.endsWith('/data/live/coastal-parts-v2.json');
  // A registry key is independent of the forecast. Old workers see the new
  // parameter as unaddressed and therefore fetch it from the network.
  if (registry && (/^[a-f0-9]{64}$/i.test(url.searchParams.get('registry-sha') || '') || isContentAddressedLiveData(url))) {
    const request = event.request;
    event.respondWith(fetch(request, { cache: request.cache === 'reload' ? 'reload' : 'force-cache' }));
    return;
  }
  if(url.pathname.includes('/data/live/')){event.respondWith(liveData(event.request));return;}
  // Immutable display-only coast evidence: exact content key, no background
  // refetch or installation prefetch. The map still verifies its pinned SHA.
  if(url.pathname.endsWith('/data/map/current-arrow-land-mask.json')&&/^[a-f0-9]{64}$/.test(url.searchParams.get('sha256')||'')){
    event.respondWith(event.request.cache==='reload' ? replaceCachedCurrentArrowLandMask(event) : cacheFirst(event.request));
    return;
  }
  if(url.pathname.endsWith('/version.json')||url.pathname.includes('/data/diagnostics/')||url.pathname.endsWith('/data/zones.geojson')||url.pathname.endsWith('/data/zone-plan.json')){event.respondWith(networkFirst(event.request));return;}
  const versioned=url.searchParams.get('v')===APP_VERSION;
  if (event.request.destination === 'script' && !event.request.headers.has('range')) {
    const scope = new URL(self.registration.scope).pathname;
    const relative = url.pathname.startsWith(scope) ? url.pathname.slice(scope.length) : '';
    if (/^(?:(?:app|bootstrap|config)|(?:js|knowledge)\/(?:[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*\/)*[A-Za-z0-9_-]+(?:\.[A-Za-z0-9_-]+)*)\.js$/.test(relative)) {
      event.respondWith(readStartupModule(event, STARTUP_MODULES[relative], versioned));
      return;
    }
  }
  if(versioned||/\.(?:png|svg|ico|webp|woff2)$/.test(url.pathname)){event.respondWith(cacheFirst(event.request));return;}
  if(/\.(?:js|css)$/.test(url.pathname)){event.respondWith(networkFirst(event.request));return;}
  if(/\.(?:json|geojson|webmanifest)$/.test(url.pathname)){event.respondWith(staleWhileRevalidate(event.request));return;}
  event.respondWith(cacheFirst(event.request));
});
