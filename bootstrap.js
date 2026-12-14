performance.mark?.('ravradar:bootstrap-start');
import { initializeUserDataSafety } from "./js/services/storage-safety.js?v=4.0.606";
import { initialiseI18n, t } from "./js/i18n.js?v=4.0.606";
import "./js/ui/ranking-copy.js?v=4.0.606";
import "./js/ui/score-prognosis-copy.js?v=4.0.606";
import "./js/ui/site-search-copy.js?v=4.0.606";
import "./js/ui/map-tab-copy.js?v=4.0.606";
import "./js/ui/map-timeline-copy.js?v=4.0.606";

import { installPublicAppUpdateFlow } from "./js/services/app-update-flow.js?v=4.0.606&transport=public-json-bridge-20261103&startup=module-repair-20261214";

let appImported = false;
let appStartFailed = false;
addEventListener('pageshow', event => {
  // Safari kan gendanne en side, der blev lagt i page cache, før app-importen
  // var færdig. En færdig app genoptages og genoptegnes i app.js; kun en
  // reelt halvfærdig modulstart må genindlæses.
  if (event.persisted && !appImported && !appStartFailed) location.reload();
});

initialiseI18n();
await initializeUserDataSafety();
performance.mark?.('ravradar:storage-ready');
const appUpdates = installPublicAppUpdateFlow({
  version: String(globalThis.RAVRADAR_VERSION || document.querySelector('#appVersion')?.textContent || '').trim(),
  translate: t,
});
try {
  await import("./app.js?v=4.0.606&copy=footer-20261005&ui=zone-panels-20261027&assistant=forecast-followup-20261101&share=custom-domain-20261102&transport=public-json-bridge-20261103&map=plain-map-v3-20261104&assistant-topic=wind-followup-20261110&assistant-find=20261119&assistant-help=20261127-beach-signs&assistant-ready=20261122&assistant-followup=daylight-frame-20261122&assistant-data=ready-20261123&assistant-locale=topic-tab-raman-20261127&trip-test=20261125&water-level-card=20261128&trip-hour=20261129&trip-owner=20261129&trip-forecast=20261129&zone-link=20261201&trip-statistics-confirmation=20261201&top20-zone-day=20261201&own-trip-export=20261203&account-auth-submit=20261203&trip-feedback=20261204&now-current=20261206&landing=parallel-20261214&startup=module-repair-20261214");
  appImported = true;
  performance.mark?.('ravradar:app-imported');
} catch (error) {
  appStartFailed = true;
  if (!(await appUpdates.recoverStartup())) {
    const status = document.querySelector('#dataStatus');
    status?.setAttribute('data-i18n', 'data.couldNotLoad');
    if (status) status.textContent = t('data.couldNotLoad');
    console.error(error);
  }
}
if (appImported) void import("./js/services/visit-counter.js?v=4.0.606")
  .then(({ schedulePublicPageView }) => schedulePublicPageView())
  .catch(() => {});
