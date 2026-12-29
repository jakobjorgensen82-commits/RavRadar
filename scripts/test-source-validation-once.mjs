// Current normal source driver: behavior, failure propagation and child isolation.
// Historical command-map snapshots are not admission rules for today's code.
import './test-source-child-environment.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import {buildSourceValidationPlan,expandSourceCommands,runSourceValidation,
  localSourceControlCommands,sourceCommandsForChangedPaths,isOnlyReleaseVersionChange,
  SOURCE_BINDING_PREFLIGHT} from './validate-source-once.mjs';
import {ACTIVE_ASSISTANT_SUCCESSOR,INACTIVE_BALTIC_TEMPERATURE_SUCCESSOR,INACTIVE_BALTIC_CURRENT_SUCCESSOR}
  from './lib/assistant-later-h0-successor-source.mjs';
const scripts=JSON.parse(fs.readFileSync('package.json','utf8')).scripts;
const plan=buildSourceValidationPlan(scripts);
assert.deepEqual(plan.preflight,[...SOURCE_BINDING_PREFLIGHT]);
assert.equal(plan.gate,'node scripts/source-critical-gate.mjs');
const expected=[
  'node scripts/validate-release-version.mjs',
  'node scripts/validate-rdks.mjs',
  'node scripts/test-security-hardening-4.0.284.mjs',
  'node scripts/test-tracked-runtime-privacy.mjs',
  'node scripts/test-source-validation-once.mjs',
];
assert.deepEqual(plan.remaining,expected);
assert.equal(plan.preflight.length+plan.remaining.length+1,8);
const handbookCommands = [
  'node scripts/test-handbook-plain-language-4.0.70.mjs',
  'node scripts/test-protected-handbook-merge-4.0.270.mjs',
];
const handbookPlan = buildSourceValidationPlan(scripts, sourceCommandsForChangedPaths(['docs/handbook/content.json']));
assert.deepEqual(handbookPlan.preflight, [...plan.preflight, ...handbookCommands]);
assert.ok(handbookCommands.every(command => !handbookPlan.remaining.includes(command)));
const handbookFailedCalls = [];
assert.equal(runSourceValidation(handbookPlan, { execute(command) {
  handbookFailedCalls.push(command);
  return command === handbookCommands[0] ? 1 : 0;
}, log() {} }), 1);
assert.deepEqual(handbookFailedCalls, handbookPlan.preflight);
const alarmChanges=['docs/rdks/90_INDEX/IMPLEMENTATION_STATUS.md','scripts/notify-weather-failure.mjs',
  'scripts/test-weather-cadence-watchdog.mjs'];
const alarmBase='a'.repeat(40),alarmHead='b'.repeat(40);
const cadenceCommand='node scripts/test-weather-cadence-watchdog.mjs';
const alarmPlan={status:'PLANNED',selection:'CURRENT_CONTRACTS',
  areas:{sourceControls:{status:'SELECTED',commands:[cadenceCommand]}}};
function selectLocalControls({mergeBase=alarmBase,worktree='',selection=alarmPlan,paths=alarmChanges,onCurrentPlan}={}){
  const reads=new Map([
    ['rev-parse --verify HEAD^1',alarmBase+'\n'],
    ['merge-base --all refs/remotes/origin/main '+alarmHead,mergeBase+'\n'],
    ['status --porcelain=v1 -z --untracked-files=all --ignore-submodules=none',worktree],
    ['rev-parse HEAD',alarmHead+'\n'],
  ]);
  return localSourceControlCommands({base:'HEAD^1',head:alarmHead,paths},{
    onCurrentPlan,
    git(args){
      assert(reads.has(args.join(' ')));
      return reads.get(args.join(' '));
    },
    plan(input){
      assert.deepEqual(input,{baselineCommit:mergeBase,candidateCommit:alarmHead,expectedHead:alarmHead});
      return selection;
    },
  });
}
const wideAlarmCommands=sourceCommandsForChangedPaths(alarmChanges);
const alarmControls=selectLocalControls();
assert.deepEqual(alarmControls,[cadenceCommand]);
const waterReviewPlan={...alarmPlan,areas:{},controlQualificationRequired:true,
  reasonCodes:['INDEPENDENT_CONTROL_REVIEW_REQUIRED']};
let reportedWaterPlan;
const waterPlanOptions={paths:['scripts/lib/water-source-forecast-routing.mjs'],selection:waterReviewPlan,
  onCurrentPlan(selection){ reportedWaterPlan=selection; }};
assert.equal(selectLocalControls({...waterPlanOptions,worktree:' M scripts/lib/water-source-forecast-routing.mjs\0'}),undefined);
assert.equal(reportedWaterPlan,undefined);
assert.equal(selectLocalControls(waterPlanOptions),undefined);
assert.equal(reportedWaterPlan,waterReviewPlan);
let reportedMergedPlan;
assert.equal(selectLocalControls({mergeBase:'c'.repeat(40),
  onCurrentPlan(selection){ reportedMergedPlan=selection; }}),undefined);
assert.equal(reportedMergedPlan,alarmPlan,'Report the hosted plan without narrowing a different local diff.');
assert.equal(localSourceControlCommands({base:'HEAD^1',head:alarmHead,
  paths:['scripts/test-source-targeted-consumer.mjs']},{git:()=>assert.fail('The existing single target is sufficient')}),undefined);
const localAlarmPlan=buildSourceValidationPlan(scripts,sourceCommandsForChangedPaths(alarmChanges,{
  sourceControlCommands:alarmControls,
}));
assert.deepEqual(localAlarmPlan.preflight,handbookPlan.preflight);
assert.deepEqual(localAlarmPlan.remaining,[...expected,'node scripts/test-handbook-review-archive-4.0.91.mjs',
  cadenceCommand]);
assert.equal(localAlarmPlan.gate,plan.gate);
assert(wideAlarmCommands.includes('node scripts/test-source-targeted-consumer.mjs'));
for(const options of [
  {mergeBase:alarmBase+'\n'+'c'.repeat(40)},{mergeBase:'c'.repeat(40)},
  {worktree:' M scripts/notify-weather-failure.mjs\0'},
  {selection:{status:'REFUSED',selection:'FULL',areas:{}}},
]){
  const sourceControlCommands=selectLocalControls(options);
  assert.equal(sourceControlCommands,undefined);
  assert.deepEqual(sourceCommandsForChangedPaths(alarmChanges,{
    sourceControlCommands,
  }),wideAlarmCommands);
}
const sourcePlannerFiles=[
  'scripts/source-current-contract-plan.mjs',
  'scripts/source-impact-domain-inputs.mjs',
  ...[594,597,598].map(release=>'scripts/lib/source-impact-domain-inputs-'+release+'.json'),
];
const sourcePlannerLineEndings=execFileSync('git',['check-attr','-z','eol','--',...sourcePlannerFiles],
  {encoding:'utf8',timeout:10000}).split('\0').slice(0,-1);
assert.deepEqual(sourcePlannerLineEndings,sourcePlannerFiles.flatMap(file=>[file,'eol','lf']));
// Full/local and targeted selection use the same relevant historical owners.
const replayOwners=sourceCommandsForChangedPaths(['scripts/test-ravscore-recovery-replay.mjs']);
assert.equal(replayOwners.length,1);
assert.match(replayOwners[0],/scripts\/test-ravscore-recovery-replay\.mjs/);
assert.doesNotMatch(replayOwners[0],/test-weather-update-entrypoint|test-weather-history-retention/);
const sharedOracleOwners=sourceCommandsForChangedPaths(['scripts/lib/archived-weather-restart-updater-test-input.mjs']);
assert.equal(sharedOracleOwners.length,5);
assert(sharedOracleOwners.includes('node --test scripts/test-weather-update-entrypoint.mjs'));
assert.deepEqual(sourceCommandsForChangedPaths(['.gitattributes']),['node scripts/test-source-validation-once.mjs']);
assert.deepEqual(sourceCommandsForChangedPaths(['requirements-dmi.txt']),
  ['python -B scripts/smoke-test-eccodes.py']);
assert.deepEqual(sourceCommandsForChangedPaths(['scripts/check-fixed-supabase-account-read-idle.mjs']),
  ['node --test scripts/test-fixed-account-activity-hook.mjs']);
assert.deepEqual(sourceCommandsForChangedPaths(['scripts/lib/r2-private-read-denial-storage.mjs',
  'scripts/test-r2-private-runtime-storage.mjs']),['node scripts/test-r2-private-runtime-storage.mjs',
  'node --test scripts/test-admin-document-history-maintenance.mjs',
  'node --test scripts/test-archive-supabase-database-backup.mjs',
  'node --test scripts/test-portable-trip-r2-probe.mjs']);
const calls=[];
assert.equal(runSourceValidation(plan,{execute(c){calls.push(c);return 0;},log(){}}),0);
assert.deepEqual(calls,[...plan.preflight,...expected,plan.gate]);
for(const failure of calls.keys()){
  let count=0;
  assert.equal(runSourceValidation(plan,{execute(){return count++===failure?1:0;},log(){}}),1);
  assert.equal(count,failure<plan.preflight.length?plan.preflight.length:calls.length);
}
for(const changes of [
  {'validate:source':'node other.mjs'},
  {'source:critical-gate':'node other.mjs'},
  {'validate:source:checks':'node scripts/test-score-engine.mjs'},
  {'validate:source:checks':'npm run source:critical-gate && npm run source:critical-gate'},
  {'validate:source:checks':'npm run source:critical-gate && node scripts/test-score-engine.mjs'},
  {'validate:source:checks':'npm run missing'},
  {'validate:source:checks':'npm run validate:source:checks'},
  {'validate:source:checks':'echo ok || true && npm run source:critical-gate'},
])assert.throws(()=>buildSourceValidationPlan({...scripts,...changes}));
assert.throws(()=>expandSourceCommands({a:'npm run b',b:'npm run a'},'a'));
const sharing=sourceCommandsForChangedPaths(['scripts/forecast-share/handler.mjs',
  'scripts/test-forecast-share-projection.mjs']);
assert(sharing.includes('node scripts/test-forecast-share-projection.mjs'));
assert.equal(new Set(sharing).size,sharing.length);
assert(!sharing.some(c=>/native-postgres|test-source-current-contracts/.test(c)));
const pythonContracts='node --test scripts/test-current-operational-python-contracts.mjs';
assert.deepEqual(sourceCommandsForChangedPaths([
  'scripts/build-live-current-pilot.py','scripts/lib/copernicus_current.py',
  'scripts/lib/copernicus_current_donor_bank.py','scripts/lib/copernicus_current_segment_journal.py',
  'scripts/lib/copernicus_current_source_stage.py','scripts/lib/live-current-pilot.mjs',
  'scripts/run-copernicus-current-pilot.py','scripts/test-copernicus-current-source-stage.py',
  'scripts/test-copernicus-segment-journal.py','scripts/test-current-operational-live-builder.py',
]),[
  'python -B scripts/test-current-operational-live-builder.py',
  'python -B scripts/test-copernicus-range-runner-v2.py',
  'python -B scripts/test-copernicus-current-source-stage.py',
  'python -B scripts/test-copernicus-segment-journal.py',
  'node scripts/test-current-operational-live-adapter.mjs',
]);
assert.deepEqual(sourceCommandsForChangedPaths(['scripts/test-copernicus-range-runner-v2.py']),
  ['python -B scripts/test-copernicus-range-runner-v2.py']);
const dmiFixture='scripts/test-dmi-native-provenance.py';
assert.deepEqual(sourceCommandsForChangedPaths([dmiFixture]),[pythonContracts]);
assert.deepEqual(sourceCommandsForChangedPaths(['scripts/test-dmi-exact-original-restore.py']),
  ['python -B scripts/test-dmi-exact-original-restore.py']);
const directPythonTests=['scripts/test-dmi-transactional-checkpoint.py',
  'scripts/test_dmi_wave_bootstrap_update_integration.py'];
assert.deepEqual(sourceCommandsForChangedPaths([...directPythonTests,'scripts/validate-source-once.mjs']),
  [...directPythonTests.map(file=>'python -B '+file),'node scripts/test-source-validation-once.mjs']);
const weatherUpdater='scripts/update-weather.mjs';
const weatherOnly=sourceCommandsForChangedPaths([weatherUpdater]);
assert(weatherOnly.includes(pythonContracts));
assert(weatherOnly.includes('node --test ' + [
  'scripts/test-dmi-bulk-forecast-integration.mjs',
  'scripts/test-dmi-protected-tuple-continuity.mjs',
  'scripts/test-protected-live-current-assembly.mjs',
].join(' ')));
for(const paths of [[weatherUpdater,dmiFixture],[dmiFixture,weatherUpdater]]){
  const mixed=sourceCommandsForChangedPaths(paths);
  assert.deepEqual(new Set(mixed),new Set(weatherOnly));
  assert.equal(mixed.join(' ').split(' ')
    .filter(argument=>argument==='scripts/test-current-operational-python-contracts.mjs').length,1);
}
const nativeFixture='node --test scripts/test-native-postgres-evidence.mjs';
assert.deepEqual(sourceCommandsForChangedPaths([],{includeNativeEvidenceFixture:true}),[nativeFixture]);
assert.deepEqual(sourceCommandsForChangedPaths(['scripts/native-postgres-evidence.mjs'],
  {includeNativeEvidenceFixture:true}),[nativeFixture]);
assert(sourceCommandsForChangedPaths(['js/services/rav-assistant-public-help.js'])
  .includes('node --test scripts/test-assistant-ui-error-boundary.mjs'),
  'Public help-only changes must execute the normal whole UI caller contract');
const syncBindingFixture='scripts/test-assistant-after597-sync-binding.mjs';
const syncBindingCommands=ACTIVE_ASSISTANT_SUCCESSOR===INACTIVE_BALTIC_TEMPERATURE_SUCCESSOR
  ?['node '+syncBindingFixture+' --baltic-temperature-current']
  :ACTIVE_ASSISTANT_SUCCESSOR===INACTIVE_BALTIC_CURRENT_SUCCESSOR
  ?['node '+syncBindingFixture+' --baltic-current-setup']
  :expandSourceCommands(scripts,'test:assistant-later-h0-source').filter(command=>command.includes(syncBindingFixture));
assert.deepEqual(sourceCommandsForChangedPaths([syncBindingFixture]),syncBindingCommands);
assert(!sourceCommandsForChangedPaths(['supabase/functions/ravradar-assistant/index.ts'])
  .some(command=>command.includes('test-fixed-assistant-failure-log-20261101.mjs')));
assert.deepEqual(sourceCommandsForChangedPaths(['scripts/read-fixed-assistant-failure-log-20261101.mjs']),
  ['node scripts/test-fixed-assistant-failure-log-20261101.mjs']);
assert.deepEqual(sourceCommandsForChangedPaths(['scripts/read-fixed-assistant-failure-log-20261121-1712.mjs']),
  ['node scripts/test-fixed-assistant-failure-log-20261121-1712.mjs']);
assert.deepEqual(sourceCommandsForChangedPaths(['scripts/read-fixed-account-activity-hook.mjs',
  'scripts/test-fixed-account-activity-hook.mjs']),
  ['node --test scripts/test-fixed-account-activity-hook.mjs']);
assert.deepEqual(sourceCommandsForChangedPaths(['.github/workflows/deploy-trip-storage.yml']),
  ['node scripts/test-fixed-assistant-failure-log-20261101.mjs',
    'node scripts/test-fixed-assistant-failure-log-20261121-1712.mjs']);
assert.deepEqual(sourceCommandsForChangedPaths(['scripts/lib/pages-closure-historical-test-input.mjs']),[]);
assert.deepEqual(sourceCommandsForChangedPaths(['scripts/audit-cloudflare-trip-storage.mjs']),
  ['node scripts/test-hybrid-trip-storage-4.0.287.mjs']);
const rawCacheCaller = sourceCommandsForChangedPaths(['.github/actions/save-owned-dmi-grib/index.cjs']);
assert.equal(rawCacheCaller.length,1);
assert(rawCacheCaller[0].includes('scripts/test-terminal-dmi-cache.mjs'));
for(const dependency of ['.github/actions/save-owned-dmi-grib/package.json','.github/actions/save-owned-dmi-grib/package-lock.json',
  'scripts/test-owned-dmi-cache-dependency.mjs'])
  assert.deepEqual(sourceCommandsForChangedPaths([dependency]),rawCacheCaller);
assert.deepEqual(sourceCommandsForChangedPaths(['supabase/functions/_shared/admin-account-categories.ts']),
  ['node scripts/test-hybrid-trip-storage-4.0.287.mjs']);
assert.deepEqual(sourceCommandsForChangedPaths(['scripts/audit-pages-artifact-privacy.mjs',
  'scripts/build-forecast-share-projection.mjs','scripts/verify-ravscore-operational-pages-deployment.mjs']),
  ['node scripts/test-pages-artifact-privacy.mjs','node scripts/test-forecast-share-projection.mjs',
    'node scripts/test-ravscore-operational-pages-deployment.mjs --public-verification-only']);
assert.deepEqual(sourceCommandsForChangedPaths(['scripts/verify-code-only-migration-plan.mjs',
  'scripts/lib/account-erasure-outbox-native-fixture.mjs','scripts/test-account-erasure-outbox.mjs',
  'scripts/lib/statistics-preference-profile-share-source.mjs',
  'scripts/verify-statistics-preference-revision-schema.mjs']),
  ['node --test scripts/test-account-erasure-outbox.mjs']);
assert.deepEqual(sourceCommandsForChangedPaths(['supabase/functions/trip-log/index.ts',
  'supabase/functions/_shared/account-lifecycle.js','supabase/functions/_shared/inactivity-notice-mail.mjs']),
  ['node --test scripts/test-user-account-trip-log-4.0.264.mjs',
    'node --test scripts/test-trip-evidence-upload-receipt.mjs scripts/test-trip-evidence-contract.mjs scripts/test-trip-evidence-storage-interruption.mjs scripts/test-public-page-resume-4.0.292.mjs',
    'node --test scripts/test-delete-trip-owner-data-readback.mjs',
    'node --test scripts/test-inactivity-notice-webhook.mjs',
    'node --test scripts/test-owner-notice-probe-ci.mjs']);
for(const path of ['scripts/audit-pages-artifact-unreviewed.mjs','supabase/functions/trip-log/unreviewed.ts',
  'scripts/test-unregistered-source-fixture.py'])
  assert.throws(()=>sourceCommandsForChangedPaths([path]),/SOURCE_CHANGED_OWNER_REQUIRED/);
assert.throws(()=>sourceCommandsForChangedPaths(['../arbitrary.mjs']));
assert.throws(()=>sourceCommandsForChangedPaths(['unowned-source.mjs']),/SOURCE_CHANGED_OWNER_REQUIRED/);
for(const file of ['sitemap.xml','jordrav.html','js/jordrav/messages.js','js/ui/site-search-copy.js','scripts/test-public-search-pages.mjs'])
  assert.ok(sourceCommandsForChangedPaths([file]).includes('node scripts/test-public-search-pages.mjs'),file);
assert.equal(isOnlyReleaseVersionChange('import x from "a?v=4.0.600"','import x from "a?v=4.0.601"','4.0.600','4.0.601'),true);
for(const value of ['import y from "a?v=4.0.601"','import x from "a?v=4.0.601";extra',
  'import x from "a?v=4.0.601"\0','import x from "a?v=4.0.601"\uFFFD'])
  assert.equal(isOnlyReleaseVersionChange('import x from "a?v=4.0.600"',value,'4.0.600','4.0.601'),false);
for(const [before,after] of [
  ['} from "./a.js?lang=da&v=4.0.600#asset";','} from "./a.js?lang=da&v=4.0.601#asset";'],
  ['<script src="./app.js?v=4.0.600"></script>','<script src="./app.js?v=4.0.601"></script>'],
  ['  <link href="./style.css?v=4.0.600" rel="stylesheet">','  <link href="./style.css?v=4.0.601" rel="stylesheet">'],
])assert.equal(isOnlyReleaseVersionChange(before,after,'4.0.600','4.0.601'),true);
for(const before of [
  "if(version==='4.0.600')return fallback;",
  "if(version>='4.0.600')activate();",
  "const minimumVersion='4.0.600';",
  '{"version":"4.0.600"}',
  "const cache='?v=4.0.600';",
  "if(html==='<script src=\"a.js?v=4.0.600\"></script>')activate();",
  "import('./module.js').then(()=>check('from \"a?v=4.0.600\"'));",
  'import x from "a?v=4.0.600";\nconst minimumVersion="4.0.600";',
  'import x from "a?v=4.0.600-extra";',
])assert.equal(isOnlyReleaseVersionChange(before,before.replaceAll('4.0.600','4.0.601'),'4.0.600','4.0.601'),false);
const weatherWorkflow = '.github/workflows/reusable-weather-build.yml';
const weatherUserAgent = '          WEATHER_USER_AGENT: "RavRadar/4.0.600 (${{ github.server_url }}/${{ github.repository }})"';
const beforeWeatherRelease = weatherUserAgent + '\r\n        timeout-minutes: 80\r\n' + weatherUserAgent;
const afterWeatherRelease = beforeWeatherRelease.replaceAll('4.0.600', '4.0.601');
assert.equal(isOnlyReleaseVersionChange(beforeWeatherRelease,afterWeatherRelease,'4.0.600','4.0.601',weatherWorkflow),true);
assert.equal(isOnlyReleaseVersionChange(beforeWeatherRelease,afterWeatherRelease,'4.0.600','4.0.601','.github/workflows/validate-copernicus-current-pilot.yml'),false);
for(const changedWeatherWorkflow of [
  afterWeatherRelease.replace('timeout-minutes: 80', 'timeout-minutes: 90'),
  afterWeatherRelease.replace('github.repository', 'github.repository_owner'),
  afterWeatherRelease.replace('4.0.601', '4.0.600'),
])assert.equal(isOnlyReleaseVersionChange(beforeWeatherRelease,changedWeatherWorkflow,'4.0.600','4.0.601',weatherWorkflow),false);
console.log('Current source driver: eight fixed commands, actual changed natural owners, unique execution, red preconditions and failures preserved; historical and SQL proof not claimed.');
