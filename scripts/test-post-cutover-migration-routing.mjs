import assert from 'node:assert/strict';
import './test-established-native-current-origin591-metadata.mjs';
import './test-installed593-original591-successor.mjs';
import fs from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import { classifyVerifiedRuntimeMigration } from './migrate-post-cutover-private-runtime.mjs';
import {
  assertPostCutoverRepairProjection,
  assertProjectionEquivalent,
} from './prepare-code-only-public-runtime.mjs';
import { validateSameReferencePrivateRuntimeSuccessor } from './protected-private-production-runtime.mjs';
import { PRIVATE_RUNTIME_FILES,privateRuntimeContractHashes } from './private-production-runtime-workflow.mjs';
import { activeAssistantRuntimePredecessor, assertAssistantOriginalRuntimeContracts } from './assistant-later-h0-runtime-transition.mjs';
import {ACTIVE_ASSISTANT_SUCCESSOR as ACTIVE,INACTIVE_INSTALLED593_ORIGINAL591_SUCCESSOR as HISTORICAL,
  INACTIVE_SCALAR597_LATER_H0_SUCCESSOR as SCALAR,
  UNISSUED_ASSISTANT_AFTER597_SUCCESSOR as AFTER597,INACTIVE_ASSISTANT_AFTER598_SUCCESSOR as AFTER598,INACTIVE_ASSISTANT_AFTER599_SUCCESSOR as AFTER599,
  INACTIVE_ASSISTANT_AFTER601_SUCCESSOR as AFTER601,INACTIVE_BALTIC_TEMPERATURE_SUCCESSOR as BALTIC,
  INACTIVE_BALTIC_CURRENT_SUCCESSOR as BALTIC_CURRENT} from './lib/assistant-later-h0-successor-source.mjs';
import {assertFrozen591CompactRuntimeContracts} from './lib/assistant-public591-runtime-contracts.mjs';
import {FROZEN591_CODE_SOURCE_PROVENANCE as ORIGINAL591,SOURCE594_CODE_SOURCE_PROVENANCE as ORIGINAL594,withSource597CodeParent,withSource598CodeParent,withSource599CodeParent,withSource601OriginalDataSource,SOURCE603_ORIGINAL_DATA_PROFILE,
  SOURCE604_ORIGINAL_DATA_PROFILE}
  from './check-assistant-later-h0-predecessor-source.mjs';
import {source603OriginalPredecessor} from './lib/authenticated-frozen586-predecessor.mjs';
import {
  PRIVATE_PUBLIC_HOUR_DELIVERY_PACK_FILE,
  PRIVATE_WEATHER_COMPONENT_PACK_FILE,
} from './lib/private-weather-component-inventory.mjs';
import { PRIVATE_PRODUCTION_RUNTIME_BUNDLE_POLICY, privateRuntimeBundleContentSha256 } from './private-production-runtime-bundle.mjs';
import { ravScoreModelBinding } from '../js/core/ravscore-model-contract.js';

// Actual normal contract computation, not an independently copied guard. This
// exact genuine591 -> issued593 pair failed before suppliers in production.
assert([HISTORICAL,SCALAR,AFTER597,AFTER598,AFTER599,AFTER601,BALTIC,BALTIC_CURRENT].includes(ACTIVE));
assert.equal(HISTORICAL.requireRelease(),'4.0.594');
assert.equal(BALTIC_CURRENT.originalStateFamily,'603');
assert.deepEqual([BALTIC_CURRENT.before.I,BALTIC_CURRENT.before.C,BALTIC_CURRENT.before.T],
  [SOURCE603_ORIGINAL_DATA_PROFILE.integrated,SOURCE603_ORIGINAL_DATA_PROFILE.candidate,
    SOURCE603_ORIGINAL_DATA_PROFILE.runtimeContracts.continuationStateContractSha256]);
assert.deepEqual([BALTIC_CURRENT.databaseBefore.I,BALTIC_CURRENT.databaseBefore.C,BALTIC_CURRENT.databaseBefore.T],
  [SOURCE604_ORIGINAL_DATA_PROFILE.integrated,SOURCE604_ORIGINAL_DATA_PROFILE.candidate,
    SOURCE604_ORIGINAL_DATA_PROFILE.runtimeContracts.continuationStateContractSha256]);
if(BALTIC_CURRENT.binding===null){
  assert.notEqual(ACTIVE,BALTIC_CURRENT);
  assert.throws(()=>BALTIC_CURRENT.requireOutput());
}
const currentContracts=await privateRuntimeContractHashes();
const originalContracts={
  continuationStateContractSha256:HISTORICAL.before.T,
  fullRuntimeContractSha256:ORIGINAL591.fullRuntimeContractSha256,
  publicProjectionContractSha256:ORIGINAL591.publicProjectionContractSha256,
};
const genuine594={
  continuationStateContractSha256:HISTORICAL.requireBinding().T,
  fullRuntimeContractSha256:ORIGINAL594.fullRuntimeContractSha256,
  publicProjectionContractSha256:ORIGINAL594.publicProjectionContractSha256,
};
assert.notEqual(originalContracts.publicProjectionContractSha256,genuine594.publicProjectionContractSha256);
assert.equal(assertFrozen591CompactRuntimeContracts(originalContracts,genuine594),true);
const balticOriginal=[BALTIC,BALTIC_CURRENT].includes(ACTIVE) ? SOURCE603_ORIGINAL_DATA_PROFILE : null;
if(balticOriginal)assert.equal(activeAssistantRuntimePredecessor(),source603OriginalPredecessor);
if(balticOriginal||[AFTER599,AFTER601].includes(ACTIVE)){
  const withOriginal=balticOriginal ? activeAssistantRuntimePredecessor().withSource
    : ACTIVE===AFTER601 ? withSource601OriginalDataSource : withSource599CodeParent;
  await withOriginal(async frozen=>{
    const original=await import(pathToFileURL(path.join(frozen,'scripts/private-production-runtime-workflow.mjs')).href);
    const genuineOriginal=await original.privateRuntimeContractHashes({repositoryRoot:frozen});
    const expectedOriginal=balticOriginal ? balticOriginal.runtimeContracts : {
      ...genuine594,continuationStateContractSha256:(ACTIVE===AFTER601?AFTER599:AFTER598).requireBinding().T,
    };
    assert.deepEqual(genuineOriginal,expectedOriginal,'The genuine predecessor matches its issued runtime contracts');
    assert.equal(ACTIVE.before.T,genuineOriginal.continuationStateContractSha256);
    assert.notEqual(currentContracts.continuationStateContractSha256,genuineOriginal.continuationStateContractSha256);
    assert.equal(assertAssistantOriginalRuntimeContracts(genuineOriginal,currentContracts),true);
    for(const key of Object.keys(genuineOriginal)){
      assert.throws(()=>assertAssistantOriginalRuntimeContracts({...genuineOriginal,[key]:'0'.repeat(64)},currentContracts));
      assert.throws(()=>assertAssistantOriginalRuntimeContracts(genuineOriginal,{...currentContracts,[key]:'0'.repeat(64)}));
      const missing={...currentContracts};delete missing[key];
      assert.throws(()=>assertAssistantOriginalRuntimeContracts(genuineOriginal,missing));
    }
    assert.throws(()=>assertAssistantOriginalRuntimeContracts(originalContracts,currentContracts));
    assert.throws(()=>assertAssistantOriginalRuntimeContracts(genuine594,currentContracts));
    assert.throws(()=>assertAssistantOriginalRuntimeContracts({...genuineOriginal,unknown:'x'},currentContracts));
    assert.throws(()=>assertAssistantOriginalRuntimeContracts(genuineOriginal,{...currentContracts,unknown:'x'}));
    assert.throws(()=>assertAssistantOriginalRuntimeContracts(genuineOriginal,currentContracts,'override'));
  });
}else if(ACTIVE===AFTER598){
  await withSource598CodeParent(async frozen=>{
    const original598=await import(pathToFileURL(path.join(frozen,'scripts/private-production-runtime-workflow.mjs')).href);
    const genuine598=await original598.privateRuntimeContractHashes({repositoryRoot:frozen});
    assert.equal(genuine598.continuationStateContractSha256,AFTER597.requireBinding().T);
    assert.equal(ACTIVE.before.T,genuine598.continuationStateContractSha256);
    assert.deepEqual({...genuine594,continuationStateContractSha256:genuine598.continuationStateContractSha256},genuine598,
      'Whole genuine594/598 persisted ABI retains the old598 metadata transition');
    assert.notEqual(currentContracts.continuationStateContractSha256,genuine598.continuationStateContractSha256);
    assert.equal(assertAssistantOriginalRuntimeContracts(genuine598,currentContracts),true);
    for(const key of Object.keys(genuine598)){
      assert.throws(()=>assertAssistantOriginalRuntimeContracts({...genuine598,[key]:'0'.repeat(64)},currentContracts));
      assert.throws(()=>assertAssistantOriginalRuntimeContracts(genuine598,{...currentContracts,[key]:'0'.repeat(64)}));
      const missing={...currentContracts};delete missing[key];
      assert.throws(()=>assertAssistantOriginalRuntimeContracts(genuine598,missing));
    }
    assert.throws(()=>assertAssistantOriginalRuntimeContracts(originalContracts,currentContracts));
    assert.throws(()=>assertAssistantOriginalRuntimeContracts(genuine594,currentContracts));
    assert.throws(()=>assertAssistantOriginalRuntimeContracts({...genuine598,unknown:'x'},currentContracts));
    assert.throws(()=>assertAssistantOriginalRuntimeContracts(genuine598,{...currentContracts,unknown:'x'}));
    assert.throws(()=>assertAssistantOriginalRuntimeContracts(genuine598,currentContracts,'override'));
  });
}else if(ACTIVE===AFTER597){
  await withSource597CodeParent(async frozen=>{
    const original597=await import(pathToFileURL(path.join(frozen,'scripts/private-production-runtime-workflow.mjs')).href);
    const genuine597=await original597.privateRuntimeContractHashes({repositoryRoot:frozen});
    assert.equal(genuine597.continuationStateContractSha256,SCALAR.requireBinding().T);
    assert.equal(ACTIVE.before.T,genuine597.continuationStateContractSha256);
    assert.deepEqual({...genuine594,continuationStateContractSha256:genuine597.continuationStateContractSha256},genuine597,
      'Whole genuine594/597 persisted ABI retains the scalar597 metadata transition');
    assert.notEqual(currentContracts.continuationStateContractSha256,genuine597.continuationStateContractSha256);
    assert.equal(assertAssistantOriginalRuntimeContracts(genuine597,currentContracts),true);
    for(const key of Object.keys(genuine597)){
      assert.throws(()=>assertAssistantOriginalRuntimeContracts({...genuine597,[key]:'0'.repeat(64)},currentContracts));
      assert.throws(()=>assertAssistantOriginalRuntimeContracts(genuine597,{...currentContracts,[key]:'0'.repeat(64)}));
      const missing={...currentContracts};delete missing[key];
      assert.throws(()=>assertAssistantOriginalRuntimeContracts(genuine597,missing));
    }
    assert.throws(()=>assertAssistantOriginalRuntimeContracts(originalContracts,currentContracts));
    assert.throws(()=>assertAssistantOriginalRuntimeContracts(genuine594,currentContracts));
    assert.throws(()=>assertAssistantOriginalRuntimeContracts({...genuine597,unknown:'x'},currentContracts));
    assert.throws(()=>assertAssistantOriginalRuntimeContracts(genuine597,{...currentContracts,unknown:'x'}));
    assert.throws(()=>assertAssistantOriginalRuntimeContracts(genuine597,currentContracts,'override'));
  });
}else if(ACTIVE===SCALAR){
  assert.equal(ACTIVE.requireRelease(),'4.0.597');
  assert.equal(ACTIVE.before.T,genuine594.continuationStateContractSha256);
  assert.notEqual(currentContracts.continuationStateContractSha256,genuine594.continuationStateContractSha256);
  assert.equal(assertAssistantOriginalRuntimeContracts(genuine594,currentContracts),true);
  for(const key of Object.keys(genuine594)){
    assert.throws(()=>assertAssistantOriginalRuntimeContracts({...genuine594,[key]:'0'.repeat(64)},currentContracts));
    assert.throws(()=>assertAssistantOriginalRuntimeContracts(genuine594,{...currentContracts,[key]:'0'.repeat(64)}));
  }
  assert.throws(()=>assertAssistantOriginalRuntimeContracts(originalContracts,currentContracts));
}else{
assert.equal(assertAssistantOriginalRuntimeContracts(originalContracts,currentContracts),true);
for(const key of Object.keys(originalContracts)){
  assert.throws(()=>assertAssistantOriginalRuntimeContracts({...originalContracts,[key]:'0'.repeat(64)},currentContracts));
  assert.throws(()=>assertAssistantOriginalRuntimeContracts(originalContracts,{...currentContracts,[key]:'0'.repeat(64)}));
  const missing={...currentContracts};delete missing[key];
  assert.throws(()=>assertAssistantOriginalRuntimeContracts(originalContracts,missing));
}
assert.throws(()=>assertAssistantOriginalRuntimeContracts({...originalContracts,unknown:'x'},currentContracts));
assert.throws(()=>assertAssistantOriginalRuntimeContracts(originalContracts,{...currentContracts,unknown:'x'}));
assert.throws(()=>assertAssistantOriginalRuntimeContracts(originalContracts,currentContracts,'override'));
}
assert.deepEqual(await privateRuntimeContractHashes(),currentContracts);

const source = { coastalParts: { parts: { p1: {
  current: { weather: { wavePeriodS: 5 }, waders: { score: 20 } },
  ravScoreModel: { currentState: {
    modelBundleSha256: 'a'.repeat(64),
    historyBounds: { lastMile: { minimumFactorTrack: { waveNormalMoment: 2 } } },
  } },
} } } };
const bindingPath = 'coastalParts.parts.p1.ravScoreModel.currentState.modelBundleSha256';
const repairPath = 'coastalParts.parts.p1.ravScoreModel.currentState.historyBounds.lastMile.minimumFactorTrack.waveNormalMoment';
const scorePath = 'coastalParts.parts.p1.current.waders.score';
const classify = (migrated, verifiedChangedPaths) => classifyVerifiedRuntimeMigration({
  source, migrated, bindingMetadataPaths: [bindingPath], verifiedChangedPaths,
});
const bindingOnly = structuredClone(source);
bindingOnly.coastalParts.parts.p1.ravScoreModel.currentState.modelBundleSha256 = 'b'.repeat(64);
assert.equal(classify(bindingOnly, [bindingPath]), 'MODEL_BINDING_METADATA_ONLY');
assert.equal(classify(structuredClone(source), []), 'CONTRACT_ONLY_REBIND');
assertProjectionEquivalent(source, bindingOnly, 'Strict metadata-only projection');

const repaired = structuredClone(bindingOnly);
repaired.coastalParts.parts.p1.ravScoreModel.currentState.historyBounds.lastMile.minimumFactorTrack.waveNormalMoment = 1;
repaired.coastalParts.parts.p1.current.waders.score = 21;
assert.equal(classify(repaired, [bindingPath, repairPath, scorePath]), 'MODEL_BINDING_MIGRATION');
assert.throws(() => classify(repaired, [bindingPath]), /exact verified changes/);
assert.throws(() => assertProjectionEquivalent(source, repaired, 'Strict metadata-only projection'), /mismatch/);

const changedWeather = structuredClone(bindingOnly);
changedWeather.coastalParts.parts.p1.current.weather.wavePeriodS = 8;
assert.throws(() => classify(changedWeather, [bindingPath]), /exact verified changes/);
assert.throws(() => assertProjectionEquivalent(source, changedWeather, 'Strict code-only weather'), /mismatch/);
const changedScoreOnly = structuredClone(bindingOnly);
changedScoreOnly.coastalParts.parts.p1.current.waders.score = 21;
assert.throws(() => classify(changedScoreOnly, [bindingPath, scorePath]), /narrow last-mile repair/);
assert.throws(() => classifyVerifiedRuntimeMigration({
  source, migrated: changedWeather,
  bindingMetadataPaths: ['coastalParts.parts.p1.current.weather.wavePeriodS'],
  verifiedChangedPaths: [bindingPath, 'coastalParts.parts.p1.current.weather.wavePeriodS'],
}), /non-binding path/);

const startup = { datasetId: 'synthetic', zones: { z1: { waveHeightM: 1 } } };
const details = { datasetId: 'synthetic', zones: startup.zones, coastalParts: {
  parts: { p1: { current: { time: '2026-09-19T12:00:00Z', weather: { wavePeriodS: 5 },
    waders: { score: 20 }, beach: { score: 30 } } } },
  zones: { z1: { currentReferenceAt: '2026-09-19T12:00:00Z', expectedPartCount: 1,
    scoredPartCount: 1, hourly: [{ time: '2026-09-19T12:00:00Z', waders: { score: 20 }, beach: { score: 30 } }] } },
} };
const repairedDetails = structuredClone(details);
repairedDetails.coastalParts.parts.p1.current.waders.score = 21;
repairedDetails.coastalParts.zones.z1.hourly[0].waders.score = 21;
assertPostCutoverRepairProjection(startup, details, structuredClone(startup), repairedDetails);
assert.throws(() => assertPostCutoverRepairProjection(startup, details, startup, details), /did not change any derived score/);
repairedDetails.coastalParts.parts.p1.current.weather.wavePeriodS = 8;
assert.throws(() => assertPostCutoverRepairProjection(startup, details, startup, repairedDetails), /weather and geometry/);

// Only nine tiny manifest descriptors: no national weather or state fixture.
const policy = PRIVATE_PRODUCTION_RUNTIME_BUNDLE_POLICY;
const makeManifest = (binding, digest) => {
  const result = { schemaVersion: policy.schemaVersion, kind: policy.kind,
    privacyClass: policy.privacyClass, fileCount: 9, zoneCount: 210, partCount: 673,
    datasetId: 'synthetic-routing', productionReferenceAt: '2026-09-19T12:00:00.000Z',
    generatedAt: '2026-09-19T12:10:00.000Z', generationId: 'synthetic-generation',
    modelBinding: binding, contractHashes: { inputSha256: 'c'.repeat(64) },
    files: PRIVATE_RUNTIME_FILES.map(item => ({ ...item, bytes: 2,
      sha256: item.id === 'full-conditions' ? digest : 'd'.repeat(64), privacyClass: policy.privacyClass })),
  };
  result.bundleContentSha256 = privateRuntimeBundleContentSha256(result);
  return result;
};
const nextManifest = makeManifest(ravScoreModelBinding(), 'f'.repeat(64));
const oldManifest = makeManifest({ ...ravScoreModelBinding(), modelBundleSha256: 'e'.repeat(64) }, '9'.repeat(64));
const descriptor = manifest => ({ sourceHead: '1'.repeat(40), datasetId: manifest.datasetId,
  productionReferenceAt: manifest.productionReferenceAt, modelBinding: manifest.modelBinding,
  contractHashes: manifest.contractHashes, bundleContentSha256: manifest.bundleContentSha256 });
const report = { schemaVersion: 2, kind: 'RAVRADAR_POST_CUTOVER_PRIVATE_RUNTIME_REBIND',
  transitionKind: 'MODEL_BINDING_METADATA_ONLY', predecessorSourceHead: '1'.repeat(40),
  datasetId: oldManifest.datasetId, sourceBundleContentSha256: oldManifest.bundleContentSha256,
  previousIntegratedBundleSha256: oldManifest.modelBinding.modelBundleSha256,
  currentIntegratedBundleSha256: nextManifest.modelBinding.modelBundleSha256,
  previousCandidateBundleSha256: '7'.repeat(64), currentCandidateBundleSha256: '7'.repeat(64),
  previousContractHashes: oldManifest.contractHashes, currentContractHashes: nextManifest.contractHashes,
  candidateRuntimeKind: 'ravScoreCandidateGWarmup', migratedPartCount: 673,
  changedBindingFieldCount: 673, copiedPrivateFileCount: 9, migratedConditionsBytes: 2,
  migratedConditionsSha256: 'f'.repeat(64), measurementsChanged: false,
  publicHourDeliveryRebound: false, migratedPublicHourPackBytes: null,
  migratedPublicHourPackSha256: null,
  candidateStatesChanged: false, privatePayloadIncluded: false };
const successor = { existingDescriptor: descriptor(oldManifest), successorDescriptor: descriptor(nextManifest),
  predecessorManifest: oldManifest, successorManifest: nextManifest, migrationReport: report };
assert.equal(validateSameReferencePrivateRuntimeSuccessor(successor), true,
  'a verified integrated binding-only migration does not require a fictitious Candidate G bundle change');
for (const mutation of [{ measurementsChanged: true }, { candidateStatesChanged: true },
  { transitionKind: 'CONTRACT_ONLY_REBIND' }]) {
  assert.throws(() => validateSameReferencePrivateRuntimeSuccessor({ ...successor,
    migrationReport: { ...report, ...mutation } }));
}
const changedCache = structuredClone(nextManifest);
changedCache.files[1].sha256 = '8'.repeat(64);
changedCache.bundleContentSha256 = privateRuntimeBundleContentSha256(changedCache);
assert.throws(() => validateSameReferencePrivateRuntimeSuccessor({ ...successor,
  successorManifest: changedCache, successorDescriptor: descriptor(changedCache) }), /non-conditions private file/);

// New generations retain the tenth packed input unchanged; migration cannot add,
// remove or silently refresh it while only rebinding the same weather generation.
const extend = manifest => {
  const result = structuredClone(manifest);
  result.files.push({ ...PRIVATE_WEATHER_COMPONENT_PACK_FILE, bytes: 123, sha256: '6'.repeat(64), privacyClass: policy.privacyClass });
  result.fileCount = result.files.length;
  result.bundleContentSha256 = privateRuntimeBundleContentSha256(result);
  return result;
};
const extendedOld = extend(oldManifest);
const extendedNext = extend(nextManifest);
const extendedReport = { ...report, copiedPrivateFileCount: 10, sourceBundleContentSha256: extendedOld.bundleContentSha256 };
const extendedSuccessor = { existingDescriptor: descriptor(extendedOld), successorDescriptor: descriptor(extendedNext),
  predecessorManifest: extendedOld, successorManifest: extendedNext, migrationReport: extendedReport };
assert.equal(validateSameReferencePrivateRuntimeSuccessor(extendedSuccessor), true);
const changedPack = structuredClone(extendedNext);
changedPack.files.at(-1).sha256 = '5'.repeat(64);
changedPack.bundleContentSha256 = privateRuntimeBundleContentSha256(changedPack);
assert.throws(() => validateSameReferencePrivateRuntimeSuccessor({ ...extendedSuccessor,
  successorManifest: changedPack, successorDescriptor: descriptor(changedPack) }), /non-conditions private file/);
assert.throws(() => validateSameReferencePrivateRuntimeSuccessor({ ...extendedSuccessor,
  successorManifest: nextManifest, successorDescriptor: descriptor(nextManifest) }));

const withPublicHourPack = (manifest, sha256) => {
  const result = structuredClone(manifest);
  result.files.push({ ...PRIVATE_PUBLIC_HOUR_DELIVERY_PACK_FILE, bytes: 321, sha256,
    privacyClass: policy.privacyClass });
  result.fileCount = result.files.length;
  result.bundleContentSha256 = privateRuntimeBundleContentSha256(result);
  return result;
};
const publicHourOld = withPublicHourPack(oldManifest, '4'.repeat(64));
const publicHourNext = withPublicHourPack(nextManifest, '5'.repeat(64));
const publicHourReport = { ...report, copiedPrivateFileCount: 10,
  sourceBundleContentSha256: publicHourOld.bundleContentSha256,
  publicHourDeliveryRebound: true, migratedPublicHourPackBytes: 321,
  migratedPublicHourPackSha256: '5'.repeat(64) };
const publicHourSuccessor = { existingDescriptor: descriptor(publicHourOld),
  successorDescriptor: descriptor(publicHourNext), predecessorManifest: publicHourOld,
  successorManifest: publicHourNext, migrationReport: publicHourReport };
assert.equal(validateSameReferencePrivateRuntimeSuccessor(publicHourSuccessor), true,
  'the exactly proven rebound 118-hour pack may change with its conditions binding');
assert.throws(() => validateSameReferencePrivateRuntimeSuccessor({ ...publicHourSuccessor,
  migrationReport: { ...publicHourReport, migratedPublicHourPackSha256: '6'.repeat(64) } }),
/public-hour pack/);
const movedPublicHourPack = structuredClone(publicHourNext);
movedPublicHourPack.files.at(-1).relativePath = '.cache/moved-public-hour-delivery.pack';
movedPublicHourPack.bundleContentSha256 = privateRuntimeBundleContentSha256(movedPublicHourPack);
assert.throws(() => validateSameReferencePrivateRuntimeSuccessor({ ...publicHourSuccessor,
  successorManifest: movedPublicHourPack,
  successorDescriptor: descriptor(movedPublicHourPack) }), /inventory is incompatible|public-hour pack/);
assert.throws(() => validateSameReferencePrivateRuntimeSuccessor({ ...publicHourSuccessor,
  migrationReport: { ...publicHourReport, publicHourDeliveryRebound: false,
    migratedPublicHourPackBytes: null, migratedPublicHourPackSha256: null } }),
/non-conditions private file/);

const migration = await fs.readFile('scripts/migrate-post-cutover-private-runtime.mjs', 'utf8');
assert.match(migration, /transitionKind: currentGridOriginalOnly \? classifyCurrentGridOriginalArchiveBridge\(\{[\s\S]*?\}\) : ownerArchiveRequired \? classifyOwnerCurrentArchiveBridge\(\{[\s\S]*?\}\) : classifyVerifiedRuntimeMigration\(\{/,
  'current-grid and owner-original branches must retain the normal strict migration classifier as their fallback');
assert.match(migration,/const ownerArchiveRequired=ownerCurrentOriginalOnly[\s\S]*?OWNER_CURRENT_DOMAIN_PREDECESSOR\.modelBinding\.modelBundleSha256/,
  'The water-only metadata bridge must not recreate or relabel the earlier control archive.');
assert.match(migration, /if \(result\.transitionKind !== 'CONTRACT_ONLY_REBIND'\)/,
  'metadata-only migration must actually write its changed bindings');
const workflow = await fs.readFile('.github/workflows/deploy-code-only-repair.yml', 'utf8');
assert.match(workflow, /MODEL_BINDING_METADATA_ONLY\|OWNER_CURRENT_ORIGINAL_ARCHIVE_BRIDGE\) mode=code-only-reuse/,
  'both explicit same-reference technical transitions must use strict score-preserving code-only reuse');
assert.match(workflow, /MODEL_BINDING_MIGRATION\) mode=post-cutover-last-mile-repair/);
assert.match(workflow, /CONTRACT_ONLY_REBIND\) mode=post-cutover-contract-rebind/);
console.log('Post-cutover routing: exact binding-only reuse, narrow last-mile repair and rejected input change passed.');
