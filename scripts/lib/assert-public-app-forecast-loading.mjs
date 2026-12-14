import assert from 'node:assert/strict';

export function assertPublicAppForecastLoading(app) {
  // The initial page must load the manifest before the first legacy zone read.
  const authCallbackAt = app.indexOf('await consumeAuthCallback()');
  const manifestAt = app.indexOf('loadInitialDataManifest()', authCallbackAt);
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
    /tripButton\.disabled\s*=\s*snapshotOnly(?:\s*\|\|\s*tripActionPending)?[\s\S]{0,180}runtimeSnapshotText\('trip'\)/,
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
}
