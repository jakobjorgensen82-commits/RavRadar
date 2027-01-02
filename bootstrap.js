performance.mark?.('ravradar:bootstrap-start');

let appImported = false;
let appStartFailed = false;
addEventListener('pageshow', event => {
  // Safari kan gendanne en side, der blev lagt i page cache, før app-importen
  // var færdig. En færdig app genoptages og genoptegnes i app.js; kun en
  // reelt halvfærdig modulstart må genindlæses.
  if (event.persisted && !appImported && !appStartFailed) location.reload();
});

async function recoverBootstrap() {
  const workers = navigator.serviceWorker;
  if (!workers) return false;
  const workerUrl = new URL('./service-worker.js?v=4.0.606&transport=public-json-bridge-20261103&first-read=20261215&arrow-boundary=20261215-coast&trip-draft=20261216&startup=module-transport-20261214&trip-midpoint=20270101&water-zone-scope=20270102', location.href).href;
  const marker = `ravradar:startup-reload:${workerUrl}`;
  const hasController = () => workers.controller?.scriptURL === workerUrl;
  try {
    if (hasController() || sessionStorage.getItem(marker)) return false;
  } catch { return false; }

  // The updater's own module may have failed. Recover using only browser APIs.
  const controlled = await new Promise(resolve => {
    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    let registration;
    let requested = false;
    const finish = result => {
      clearTimeout(timer);
      listeners.abort();
      resolve(result);
    };
    const checkController = () => { if (hasController()) finish(true); };
    const checkWaiting = () => {
      const waiting = registration?.waiting;
      if (requested || waiting?.scriptURL !== workerUrl) return;
      requested = true;
      try { waiting.postMessage({ type: 'SKIP_WAITING' }); } catch { /* Await control until the deadline. */ }
    };
    const watchInstalling = () => {
      registration.installing?.addEventListener('statechange', checkWaiting, options);
      checkWaiting();
    };
    const timer = setTimeout(() => finish(false), 5000);
    workers.addEventListener('controllerchange', checkController, options);
    Promise.resolve().then(() => workers.register(workerUrl, { updateViaCache: 'none' })).then(result => {
      if (listeners.signal.aborted) return;
      registration = result;
      registration.addEventListener('updatefound', watchInstalling, options);
      watchInstalling();
      checkController();
    }, () => finish(false));
    checkController();
  });
  if (!controlled) return false;
  try { sessionStorage.setItem(marker, '1'); } catch { return false; }
  location.reload();
  return true;
}

let appUpdates, translate;
try {
  const [storage, language, updater] = await Promise.all([
    import("./js/services/storage-safety.js?v=4.0.606"),
    import("./js/i18n.js?v=4.0.606"),
    import("./js/services/app-update-flow.js?v=4.0.606&transport=public-json-bridge-20261103&first-read=20261215&arrow-boundary=20261215-coast&trip-draft=20261216&startup=module-transport-20261214&trip-midpoint=20270101&water-zone-scope=20270102"),
    import("./js/ui/ranking-copy.js?v=4.0.606"),
    import("./js/ui/score-prognosis-copy.js?v=4.0.606"),
    import("./js/ui/site-search-copy.js?v=4.0.606"),
    import("./js/ui/map-tab-copy.js?v=4.0.606"),
    import("./js/ui/map-timeline-copy.js?v=4.0.606"),
  ]);
  const { initializeUserDataSafety } = storage;
  const { initialiseI18n, t, hasTranslation } = language;
  const copyKeys = ['ranking.bestPlace', 'score.plainSummary', 'footer.searchTitle', 'jordrav.navigation', 'map.timeline.title'];
  if (typeof t === 'function') translate = t;
  if (!copyKeys.every(key => hasTranslation(key, 'da'))) throw new Error('Public startup translations are incomplete');
  initialiseI18n();
  await initializeUserDataSafety();
  performance.mark?.('ravradar:storage-ready');
  appUpdates = updater.installPublicAppUpdateFlow({
    version: String(globalThis.RAVRADAR_VERSION || document.querySelector('#appVersion')?.textContent || '').trim(),
    translate: t,
  });
  void import("./js/services/data-service.js?v=4.0.606&ui=forecast-share-20261024&share=custom-domain-20261102&transport=public-json-bridge-20261103&map=plain-map-v3-20261104&trip-hour=20261129&landing=parallel-20261214&first-read=20261215")
    .then(({ prepareInitialDataManifest }) => prepareInitialDataManifest())
    .catch(() => {});
  await import("./app.js?v=4.0.606&copy=footer-20261005&ui=zone-panels-20261027&assistant=forecast-followup-20261101&share=custom-domain-20261102&transport=public-json-bridge-20261103&map=plain-map-v3-20261104&assistant-topic=wind-followup-20261110&assistant-find=20261119&assistant-help=20261127-beach-signs&assistant-ready=20261122&assistant-followup=daylight-frame-20261122&assistant-data=ready-20261123&assistant-locale=topic-tab-raman-20261127&trip-test=20261125&water-level-card=20261128&trip-hour=20261129&trip-owner=20261129&trip-forecast=20261129&zone-link=20261201&trip-statistics-confirmation=20261201&top20-zone-day=20261201&own-trip-export=20261203&account-auth-submit=20261203&trip-feedback=20261204&now-current=20261206&landing=parallel-20261214&first-read=20261215&startup=module-transport-20261214&arrow-boundary=20261215-coast&trip-draft=20261216&account-privacy=20261218&linked-days=20261220&trip-midpoint=20270101&water-zone-scope=20270102");
  appImported = true;
  performance.mark?.('ravradar:app-imported');
} catch (error) {
  appStartFailed = true;
  const recovered = appUpdates ? await appUpdates.recoverStartup() : await recoverBootstrap();
  if (!recovered) {
    const status = document.querySelector('#dataStatus');
    status?.setAttribute('data-i18n', 'data.couldNotLoad');
    if (status) status.textContent = translate?.('data.couldNotLoad') ?? 'RavRadar kunne ikke indlæses. Prøv at genindlæse siden.';
    console.error(error);
  }
}
if (appImported) void import("./js/services/visit-counter.js?v=4.0.606")
  .then(({ schedulePublicPageView }) => schedulePublicPageView())
  .catch(() => {});
