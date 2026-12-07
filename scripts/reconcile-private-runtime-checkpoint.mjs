// Fixed ordinary-workflow repair of CURRENT B -> central S. This is data
// reconciliation, NEVER an origin/native grant or an alternative B restore.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { execFileSync } from 'node:child_process';
import { isDeepStrictEqual as same } from 'node:util';
import { createProtectedPrivateRuntimeClients, validateProtectedPrivateRuntimePointer,
  PROTECTED_PRIVATE_RUNTIME_POLICY, describeCurrentProtectedPrivateProductionRuntime,
  describeTargetProtectedPrivateProductionRuntime } from './protected-private-production-runtime.mjs';
import { verifyPrivateProductionRuntimeBundle } from './private-production-runtime-bundle.mjs';
import { buildPrivateRuntimeExpectation } from './private-production-runtime-workflow.mjs';
import { saveRavScoreContinuationCheckpoint } from './ravscore-continuation-checkpoint.mjs';
import { createCheckpointPublicationRpcRequester } from './publish-checkpoint-with-raw-receipt.mjs';
import { createProtectedRavScoreCheckpointRequester, createProtectedRavScoreCheckpointVersionRequester,
  publishProtectedRavScoreContinuationCheckpoint, restoreProtectedRavScoreContinuationCheckpoint }
  from './protected-ravscore-continuation-checkpoint.mjs';
import { ESTABLISHED_NATIVE_CURRENT_ORIGIN_BINDING as FAMILY }
  from './lib/established-native-current-origin-successor-source.mjs';
import { LAST_MILE_ENCLOSURE_BINDING as NEXT_FAMILY }
  from './lib/last-mile-enclosure-successor-source.mjs';
import { withFrozenLastMileEnclosurePredecessorSource }
  from './check-last-mile-enclosure-predecessor-source.mjs';
import {ACCOUNT_STATISTICS_ASSISTANT_BINDING as METADATA_FAMILY}
  from './lib/account-statistics-assistant-successor-source.mjs';
import {withAuthenticated584PredecessorSource} from './check-account-statistics-assistant-predecessor-source.mjs';
import {assertEstablishedNativeCurrent584MetadataCheckpoint} from './lib/established-native-current-origin.mjs';
import {assertAccountStatisticsAssistantPrewriteCaller} from './account-statistics-assistant-prewrite.mjs';
import {NATIVE_ORIGINAL_CONTINUITY_BINDING as NATIVE_METADATA_FAMILY,requireNativeOriginalContinuityOutput}
  from './lib/native-original-continuity-successor-source.mjs';
import {withAuthenticated585PredecessorSource} from './check-native-original-continuity-predecessor-source.mjs';
import {assertEstablishedNativeCurrent585MetadataCheckpoint} from './lib/established-native-current-origin.mjs';
import {assertNativeOriginalContinuityCodeOnlyCaller} from './select-native-original-continuity-code-only-source.mjs';
import { ownFileDescriptorIdentity, ownedFileDescriptorClosed } from './lib/private-weather-component-pack.mjs';
import { classifyProductionTargetFreshness } from './check-production-target-freshness.mjs';
import { PRIVATE_CONDITIONS_MAX_BYTES } from './lib/bounded-json-writer.mjs';

import {withAuthenticated591PredecessorSource,withSource594OriginalDataSource,withSource597OriginalDataSource,withSource598OriginalDataSource,withSource599OriginalDataSource}
  from './check-assistant-later-h0-predecessor-source.mjs';
import {source601OriginalPredecessor,source603OriginalPredecessor,source604OriginalPredecessor}
  from './lib/authenticated-frozen586-predecessor.mjs';
import {ASSISTANT_LATER_H0_BINDING as ASSISTANT_LATER_FAMILY,
  ASSISTANT_PUBLIC587_SUCCESSOR_BINDING as ASSISTANT_PUBLIC587_FAMILY,
  ASSISTANT_PUBLIC588_SUCCESSOR_BINDING as ASSISTANT_PUBLIC588_FAMILY,
  ASSISTANT_PUBLIC590_SUCCESSOR_BINDING as ASSISTANT_PUBLIC590_FAMILY,
  ASSISTANT_PUBLIC591_SUCCESSOR_BINDING as ASSISTANT_PUBLIC591_FAMILY,
  INSTALLED593_ORIGINAL591_BINDING as INSTALLED593_ORIGINAL591_FAMILY,
  SCALAR597_LATER_H0_BINDING as SCALAR597_FAMILY,
  ASSISTANT_AFTER597_BINDING as ASSISTANT_AFTER597_FAMILY,requireAssistantAfter597Output,
  ASSISTANT_AFTER598_BINDING as ASSISTANT_AFTER598_FAMILY,requireAssistantAfter598Output,
  ASSISTANT_AFTER599_BINDING as ASSISTANT_AFTER599_FAMILY,
  ACTIVE_ASSISTANT_SUCCESSOR,INACTIVE_ASSISTANT_AFTER599_SUCCESSOR,INACTIVE_ASSISTANT_AFTER601_SUCCESSOR,
  INACTIVE_BALTIC_TEMPERATURE_SUCCESSOR,INACTIVE_BALTIC_CURRENT_SUCCESSOR}
  from './lib/assistant-later-h0-successor-source.mjs';
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sha = raw => crypto.createHash('sha256').update(raw).digest('hex');
const need = (condition, code) => assert(condition, 'PAIRED_PUBLICATION_' + code);
const AFTER599_PAIRED_ROUTE=Object.freeze({profile:INACTIVE_ASSISTANT_AFTER599_SUCCESSOR,
  withSource:withSource599OriginalDataSource,label:'599'});
const AFTER601_PAIRED_ROUTE=Object.freeze({profile:INACTIVE_ASSISTANT_AFTER601_SUCCESSOR,
  withSource:source601OriginalPredecessor.withSource,label:'601'});
const BALTIC_TEMPERATURE_PAIRED_ROUTE=Object.freeze({profile:INACTIVE_BALTIC_TEMPERATURE_SUCCESSOR,
  withSource:source603OriginalPredecessor.withSource,label:'603'});
const BALTIC_CURRENT_PAIRED_ROUTE=Object.freeze({profile:INACTIVE_BALTIC_CURRENT_SUCCESSOR,
  withSource:source604OriginalPredecessor.withSource,label:'604'});
const activeAssistantPairedRoute=[AFTER599_PAIRED_ROUTE,AFTER601_PAIRED_ROUTE,BALTIC_TEMPERATURE_PAIRED_ROUTE,
  BALTIC_CURRENT_PAIRED_ROUTE]
  .find(route=>route.profile===ACTIVE_ASSISTANT_SUCCESSOR);
function requireActiveAssistantPairedRoute(){
  need(activeAssistantPairedRoute!==undefined,'UNSUPPORTED_FAMILY');
  if(activeAssistantPairedRoute===BALTIC_CURRENT_PAIRED_ROUTE)activeAssistantPairedRoute.profile.requireOutput();
  return activeAssistantPairedRoute;
}
// Diagnostics never grant admission or alter the original thrown failure.
const DIRECT_RECONCILE_CLI = Boolean(process.argv[1]
  && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url));
const RECONCILE_DIAGNOSTIC_PHASES = new Set(["UNCLASSIFIED","CLI_REQUEST","CLI_MAIN_IDENTITY","CLI_COMMAND","CLI_SOURCE_SELECTION","CLI_OUTPUT","CURRENT_POINTER","CURRENT_IDENTITY","B_PATH","B_VERIFY","INSTALLED_SOURCE","LOCAL_S_ABSENT","DERIVE_S","RESTORE_S","S_RELATION_GUARD","CAS_STABILITY","CAS_PUBLISH","CAS_READBACK","FINAL_STABILITY","LOCAL_S_INSTALL","TEMP_CLEANUP"]);
const RECONCILE_DIAGNOSTIC_MESSAGES = new Map([["PAIRED_PUBLICATION_B_IDENTITY","B_IDENTITY"],["PAIRED_PUBLICATION_B_PATH","B_PATH"],["PAIRED_PUBLICATION_B_S_DIFFER","B_S_DIFFER"],["PAIRED_PUBLICATION_CLOSE_UNPROVED","CLOSE_UNPROVED"],["PAIRED_PUBLICATION_COMMAND","COMMAND"],["PAIRED_PUBLICATION_CURRENT_IDENTITY","CURRENT_IDENTITY"],["PAIRED_PUBLICATION_DERIVED_REFERENCE","DERIVED_REFERENCE"],["PAIRED_PUBLICATION_FILE","FILE"],["PAIRED_PUBLICATION_FILE_CHANGED","FILE_CHANGED"],["PAIRED_PUBLICATION_GENUINE591_STRICTLY_OLDER","GENUINE591_STRICTLY_OLDER"],["PAIRED_PUBLICATION_GENUINE594_STRICTLY_OLDER","GENUINE594_STRICTLY_OLDER"],["PAIRED_PUBLICATION_INSTALLED_B_CHANGED","INSTALLED_B_CHANGED"],["PAIRED_PUBLICATION_INSTALLED_SOURCE_CHANGED","INSTALLED_SOURCE_CHANGED"],["PAIRED_PUBLICATION_LINK","LINK"],["PAIRED_PUBLICATION_MAIN","MAIN"],["PAIRED_PUBLICATION_METADATA_CURRENT_FAMILY","METADATA_CURRENT_FAMILY"],["PAIRED_PUBLICATION_METADATA_INSTALLED_CURRENT_REQUEST","METADATA_INSTALLED_CURRENT_REQUEST"],["PAIRED_PUBLICATION_METADATA_OPERATIONAL_ACTION","METADATA_OPERATIONAL_ACTION"],["PAIRED_PUBLICATION_NATIVE_METADATA_CURRENT_FAMILY","NATIVE_METADATA_CURRENT_FAMILY"],["PAIRED_PUBLICATION_NATIVE_METADATA_INSTALLED_CURRENT_REQUEST","NATIVE_METADATA_INSTALLED_CURRENT_REQUEST"],["PAIRED_PUBLICATION_NATIVE_METADATA_OPERATIONAL_ACTION","NATIVE_METADATA_OPERATIONAL_ACTION"],["PAIRED_PUBLICATION_NON_ORDINARY_REQUEST","NON_ORDINARY_REQUEST"],["PAIRED_PUBLICATION_OPERATIONAL_ACTION","OPERATIONAL_ACTION"],["PAIRED_PUBLICATION_PARENT","PARENT"],["PAIRED_PUBLICATION_PARENT_CHANGED","PARENT_CHANGED"],["PAIRED_PUBLICATION_POINTER","POINTER"],["PAIRED_PUBLICATION_POINTER_CHANGED","POINTER_CHANGED"],["PAIRED_PUBLICATION_SAME_H0_METADATA_ORIGINALS","SAME_H0_METADATA_ORIGINALS"],["PAIRED_PUBLICATION_SAME_H0_NATIVE_METADATA_ORIGINALS","SAME_H0_NATIVE_METADATA_ORIGINALS"],["PAIRED_PUBLICATION_SAVED_MODE_COLLISION","SAVED_MODE_COLLISION"],["PAIRED_PUBLICATION_SAVED_OPERATIONAL_ACTION","SAVED_OPERATIONAL_ACTION"],["PAIRED_PUBLICATION_SAVED_REQUEST","SAVED_REQUEST"],["PAIRED_PUBLICATION_SAVED_WORK_PATH","SAVED_WORK_PATH"],["PAIRED_PUBLICATION_S_CHANGED_BEFORE_PUBLISH","S_CHANGED_BEFORE_PUBLISH"],["PAIRED_PUBLICATION_S_CHANGED_BEFORE_READ","S_CHANGED_BEFORE_READ"],["PAIRED_PUBLICATION_S_DISPOSITION","S_DISPOSITION"],["PAIRED_PUBLICATION_S_NOT_BEHIND","S_NOT_BEHIND"],["PAIRED_PUBLICATION_S_READBACK_DIFFER","S_READBACK_DIFFER"],["PAIRED_PUBLICATION_S_READBACK_MISSING","S_READBACK_MISSING"],["PAIRED_PUBLICATION_S_ROW","S_ROW"],["PAIRED_PUBLICATION_S_VERSION_CHANGED_BEFORE_PUBLISH","S_VERSION_CHANGED_BEFORE_PUBLISH"],["PAIRED_PUBLICATION_UNSUPPORTED_FAMILY","UNSUPPORTED_FAMILY"],["PAIRED_PUBLICATION_WORKFLOW","WORKFLOW"],["PAIRED_PUBLICATION_WORK_CHANGED","WORK_CHANGED"]]);
RECONCILE_DIAGNOSTIC_MESSAGES.set('PAIRED_PUBLICATION_GENUINE597_STRICTLY_OLDER','GENUINE597_STRICTLY_OLDER');
for(const code of ['GENUINE604_STRICTLY_OLDER','AFTER604_CURRENT_FAMILY','AFTER604_OPERATIONAL_ACTION',
  'GENUINE603_STRICTLY_OLDER','AFTER603_CURRENT_FAMILY','AFTER603_OPERATIONAL_ACTION',
  'GENUINE601_STRICTLY_OLDER','AFTER601_CURRENT_FAMILY','AFTER601_OPERATIONAL_ACTION',
  'GENUINE599_STRICTLY_OLDER','AFTER599_CURRENT_FAMILY','AFTER599_OPERATIONAL_ACTION',
  'GENUINE598_STRICTLY_OLDER','AFTER598_CURRENT_FAMILY','AFTER598_OPERATIONAL_ACTION'])
  RECONCILE_DIAGNOSTIC_MESSAGES.set('PAIRED_PUBLICATION_'+code,code);
const RECONCILE_DIAGNOSTIC_FIXED_ERRORS = new Map([
  ['PRODUCTION_TARGET_TIME_INVALID', 'TARGET_TIME_INVALID'],
  ['PRODUCTION_TARGET_HORIZON_INVALID', 'TARGET_HORIZON_INVALID'],
  ['PRODUCTION_TARGET_FRESHNESS_POLICY_INVALID', 'TARGET_POLICY_INVALID'],
  ['PRODUCTION_TARGET_FROM_FUTURE', 'TARGET_FROM_FUTURE'],
  ['PRODUCTION_TARGET_EXPIRED', 'TARGET_EXPIRED'],
  ['Private runtime payload integrity is invalid', 'B_PAYLOAD_INTEGRITY'],
  ['Private runtime payload inventory does not match its manifest', 'B_PAYLOAD_INVENTORY'],
  ['Private runtime bundle is missing', 'B_MISSING'],
  ['Private runtime bundle generation is from the future', 'B_FROM_FUTURE'],
]);
const RECONCILE_DIAGNOSTIC_CODES = new Map([
  ['ENOENT', 'FILE_NOT_FOUND'], ['EACCES', 'FILE_ACCESS_DENIED'],
  ['EPERM', 'FILE_PERMISSION_DENIED'], ['EEXIST', 'FILE_ALREADY_EXISTS'],
  ['ENOTDIR', 'PATH_NOT_DIRECTORY'], ['EISDIR', 'PATH_IS_DIRECTORY'],
  ['ERR_ASSERTION', 'ASSERTION_REFUSED'],
  ['PROTECTED_RAVSCORE_CHECKPOINT_REMOTE_ERROR', 'S_REMOTE_ERROR'],
]);
let reconcileCliPhase = 'UNCLASSIFIED';
const reconcileErrorPhases = new WeakMap();
function markReconcilePhase(phase) {
  if (DIRECT_RECONCILE_CLI) reconcileCliPhase = phase;
}
function rememberReconcileFailure(error) {
  if (DIRECT_RECONCILE_CLI && error !== null
    && (typeof error === 'object' || typeof error === 'function')
    && !reconcileErrorPhases.has(error)) reconcileErrorPhases.set(error, reconcileCliPhase);
}
export function privateRuntimeCheckpointReconcileFailureDiagnostic(error, phase = 'UNCLASSIFIED') {
  const result = { phase: RECONCILE_DIAGNOSTIC_PHASES.has(phase) ? phase : 'UNCLASSIFIED',
    code: 'OTHER_REFUSED', errorClass: 'OTHER_ERROR' };
  try {
    if (error === null || typeof error !== 'object') return result;
    const properties = Object.getOwnPropertyDescriptors(error);
    const ownValue = key => properties[key] && Object.hasOwn(properties[key], 'value')
      ? properties[key].value : undefined;
    const prototype = Object.getPrototypeOf(error);
    result.errorClass = prototype === SyntaxError.prototype ? 'SYNTAX_ERROR'
      : prototype === TypeError.prototype ? 'TYPE_ERROR'
      : prototype === RangeError.prototype ? 'RANGE_ERROR'
      : prototype === assert.AssertionError.prototype ? 'ASSERTION_ERROR'
      : prototype === Error.prototype ? 'ERROR' : 'OTHER_ERROR';
    result.code = RECONCILE_DIAGNOSTIC_MESSAGES.get(ownValue('message'))
      ?? RECONCILE_DIAGNOSTIC_FIXED_ERRORS.get(ownValue('message'))
      ?? RECONCILE_DIAGNOSTIC_CODES.get(ownValue('code'))
      ?? (result.errorClass === 'SYNTAX_ERROR' ? 'INPUT_JSON_INVALID' : 'OTHER_REFUSED');
    return result;
  } catch {
    return { phase: result.phase, code: 'OTHER_REFUSED', errorClass: 'OTHER_ERROR' };
  }
}
const json = async file => JSON.parse(await fs.readFile(file, 'utf8'));
const identityKeys = ['sourceHead', 'datasetId', 'productionReferenceAt', 'generatedAt',
  'bundleContentSha256', 'modelBinding', 'contractHashes'];
function reconcileFamily(descriptor) {
  return [FAMILY, NEXT_FAMILY, METADATA_FAMILY, NATIVE_METADATA_FAMILY,
    ASSISTANT_LATER_FAMILY, ASSISTANT_PUBLIC587_FAMILY,
    ASSISTANT_PUBLIC588_FAMILY,ASSISTANT_PUBLIC590_FAMILY,ASSISTANT_PUBLIC591_FAMILY,
    INSTALLED593_ORIGINAL591_FAMILY,SCALAR597_FAMILY,ASSISTANT_AFTER597_FAMILY,ASSISTANT_AFTER598_FAMILY,
    ASSISTANT_AFTER599_FAMILY,activeAssistantPairedRoute?.profile.binding].filter(Boolean).find(family =>
    descriptor?.modelBinding?.modelBundleSha256 === family.I
    && descriptor?.contractHashes?.continuationStateContractSha256 === family.T) ?? null;
}
export function requiresPrivateRuntimeCheckpointReconcile(descriptor) {
  return reconcileFamily(descriptor) !== null;
}
// Only the issued after598 pair can select this new historical-maintenance
// caller. These are already-produced CURRENT header metadata, never a grant.
export function requiresAssistantAfter598CheckpointReconcile(descriptor) {
  if(ASSISTANT_AFTER598_FAMILY === null) return false;
  requireAssistantAfter598Output();
  const integrated=descriptor?.modelBinding?.modelBundleSha256 === ASSISTANT_AFTER598_FAMILY.I;
  const continuation=descriptor?.contractHashes?.continuationStateContractSha256 === ASSISTANT_AFTER598_FAMILY.T;
  need(integrated === continuation,'AFTER598_CURRENT_FAMILY');
  return integrated && continuation;
}
function requiresAssistantCheckpointReconcile(route,descriptor){
  if(route.profile.binding===null)return false;
  route.profile.requireOutput();
  const family=route.profile.requireBinding();
  const integrated=descriptor?.modelBinding?.modelBundleSha256===family.I;
  const continuation=descriptor?.contractHashes?.continuationStateContractSha256===family.T;
  need(integrated===continuation,'AFTER'+route.label+'_CURRENT_FAMILY');
  return integrated&&continuation;
}
export function requiresAssistantAfter599CheckpointReconcile(descriptor){
  return requiresAssistantCheckpointReconcile(AFTER599_PAIRED_ROUTE,descriptor);
}
export function requiresActiveAssistantCheckpointReconcile(descriptor){
  return requiresAssistantCheckpointReconcile(requireActiveAssistantPairedRoute(),descriptor);
}
export function assertPrivateRuntimeCheckpointPublicationDisposition(descriptor, disposition) {
  if (requiresPrivateRuntimeCheckpointReconcile(descriptor)) need(
    ['READY_PUBLISHED', 'MEASURED_WARMUP_PUBLISHED'].includes(disposition), 'S_DISPOSITION');
}
function assertOrdinaryReconcileExclusions(env) {
  for (const key of ['COMPLETED_PRIVATE_RUNTIME', 'CHECKPOINT_ONLY', 'QUICK_CONFIRMATION',
    'RAVRADAR_WEATHER_STATE_EPOCH_BOOTSTRAP', 'RAVRADAR_WEATHER_STATE_EPOCH_CHECKPOINT_REENTRY',
    'NATIVE_IDENTITY_RECOVERY']) need(env[key] === 'false', 'NON_ORDINARY_REQUEST');
}
export function assertOrdinaryPrivateRuntimeCheckpointReconcileRequest(env = process.env) {
  need(env.OPERATIONAL_ACTION === 'integrated', 'OPERATIONAL_ACTION');
  assertOrdinaryReconcileExclusions(env);
}
export function assertAssistantAfter598CheckpointReconcileRequest(env = process.env) {
  need(['integrated','integrated-historical-maintenance'].includes(env.OPERATIONAL_ACTION),'AFTER598_OPERATIONAL_ACTION');
  // Preserve every ordinary exclusion; the only additional action is confined
  // to this fixed family and rechecked against the fresh CURRENT below.
  assertOrdinaryReconcileExclusions(env);
}
function assertAssistantPairedReconcileRequest(route,env) {
  need(['integrated','integrated-historical-maintenance'].includes(env.OPERATIONAL_ACTION),'AFTER'+route.label+'_OPERATIONAL_ACTION');
  // Preserve every ordinary exclusion; the only additional action is confined
  // to this fixed family and rechecked against the fresh CURRENT below.
  assertOrdinaryReconcileExclusions(env);
}
export function assertAssistantAfter599CheckpointReconcileRequest(env = process.env) {
  return assertAssistantPairedReconcileRequest(AFTER599_PAIRED_ROUTE,env);
}
export function assertSavedPrivateRuntimeCheckpointReconcileRequest(env = process.env) {
  need(['integrated', 'integrated-historical-maintenance'].includes(env.OPERATIONAL_ACTION), 'SAVED_OPERATIONAL_ACTION');
  need(env.GITHUB_WORKFLOW === 'Deploy RavRadar code-only repair'
    && env.CONFIRMATION === 'DEPLOY-SAVED-WEATHER-REPAIR'
    && env.PUBLISH_NEWEST_SAVED_WEATHER === 'true', 'SAVED_REQUEST');
  for (const key of ['RESTART_ARCHIVED_WEATHER', 'COMPLETED_PRIVATE_RUNTIME', 'CHECKPOINT_ONLY',
    'QUICK_CONFIRMATION', 'RAVRADAR_WEATHER_STATE_EPOCH_BOOTSTRAP',
    'RAVRADAR_WEATHER_STATE_EPOCH_CHECKPOINT_REENTRY', 'NATIVE_IDENTITY_RECOVERY',
    'UPGRADE_LAST_MILE_ENCLOSURE', 'UPGRADE_ESTABLISHED_NATIVE_CURRENT_ORIGIN',
    'UPGRADE_EXISTING_OWNER_EXPORT', 'UPGRADE_ACCOUNT_ASSISTANT', 'UPGRADE_STATISTICS_REVISION',
    'UPGRADE_ACCOUNT_STATISTICS_ASSISTANT', 'UPGRADE_NATIVE_ORIGINAL_CONTINUITY'])
    need(env[key] === 'false', 'SAVED_MODE_COLLISION');
  for (const key of ['RAVRADAR_ARCHIVED_WEATHER_RESTART_CONTEXT_PATH',
    'RAVRADAR_ARCHIVED_WEATHER_RESTART_CONTEXT_SHA256',
    'RAVRADAR_CURRENT_FAMILY_COLD_START_CONTEXT_PATH',
    'RAVRADAR_CURRENT_FAMILY_COLD_START_CONTEXT_SHA256']) need(env[key] === undefined, 'SAVED_MODE_COLLISION');
}
const checkpointQuery = '?document_key=eq.ravscore-continuation-checkpoint&select=document_key,payload,version&limit=2';
async function readCheckpointRows(request) {
  const rows = await request(checkpointQuery, {}, 'read');
  need(Array.isArray(rows) && rows.length <= 1 && rows.every(row =>
    row?.document_key === 'ravscore-continuation-checkpoint'
    && Number.isSafeInteger(Number(row.version)) && Number(row.version) > 0
    && row.payload && typeof row.payload === 'object'), 'S_ROW');
  return rows;
}
// Fast værdiklassifikation alene; normal ægte597-læser og CAS skal stadig
// kontrollere hele S. Uudstedt afvises før rækker, target eller transport læses.
export function assistantAfter597ReconcileParent(rows,targetReference){
  requireAssistantAfter597Output();assert.equal(arguments.length,2);
  const old=Array.isArray(rows)&&rows.length===1
    &&rows[0].payload?.modelBinding?.modelBundleSha256===SCALAR597_FAMILY.I
    &&rows[0].payload?.continuationStateContractSha256===SCALAR597_FAMILY.T;
  if(old){
    const earlier=rows[0].payload.productionReferenceAt;
    for(const value of [earlier,targetReference])need(typeof value==='string'
      &&/^\d{4}-\d{2}-\d{2}T\d{2}:00:00\.000Z$/.test(value)&&Number.isFinite(Date.parse(value))
      &&new Date(value).toISOString()===value,'GENUINE597_STRICTLY_OLDER');
    need(Date.parse(earlier)<Date.parse(targetReference),'GENUINE597_STRICTLY_OLDER');
  }
  return old;
}
// Fast værdiklassifikation alene; normal ægte598-læser og CAS skal stadig
// kontrollere hele S. Uudstedt afvises før rækker, target eller transport læses.
export function assistantAfter598ReconcileParent(rows,targetReference){
  requireAssistantAfter598Output();assert.equal(arguments.length,2);
  const old=Array.isArray(rows)&&rows.length===1
    &&rows[0].payload?.modelBinding?.modelBundleSha256===ASSISTANT_AFTER597_FAMILY.I
    &&rows[0].payload?.continuationStateContractSha256===ASSISTANT_AFTER597_FAMILY.T;
  if(old){
    const earlier=rows[0].payload.productionReferenceAt;
    for(const value of [earlier,targetReference])need(typeof value==='string'
      &&/^\d{4}-\d{2}-\d{2}T\d{2}:00:00\.000Z$/.test(value)&&Number.isFinite(Date.parse(value))
      &&new Date(value).toISOString()===value,'GENUINE598_STRICTLY_OLDER');
    need(Date.parse(earlier)<Date.parse(targetReference),'GENUINE598_STRICTLY_OLDER');
  }
  return old;
}
function isOlderAssistantCheckpoint(route,rows,targetReference){
  route.profile.requireOutput();
  const old=Array.isArray(rows)&&rows.length===1
    &&rows[0].payload?.modelBinding?.modelBundleSha256===route.profile.before.I
    &&rows[0].payload?.continuationStateContractSha256===route.profile.before.T;
  if(old){
    const earlier=rows[0].payload.productionReferenceAt;
    const code='GENUINE'+route.label+'_STRICTLY_OLDER';
    for(const value of [earlier,targetReference])need(typeof value==='string'
      &&/^\d{4}-\d{2}-\d{2}T\d{2}:00:00\.000Z$/.test(value)&&Number.isFinite(Date.parse(value))
      &&new Date(value).toISOString()===value,code);
    need(Date.parse(earlier)<Date.parse(targetReference),code);
  }
  return old;
}
export function assistantAfter599ReconcileParent(rows,targetReference){
  assert.equal(arguments.length,2);
  return isOlderAssistantCheckpoint(AFTER599_PAIRED_ROUTE,rows,targetReference);
}
export function assistantAfter601ReconcileParent(rows,targetReference){
  assert.equal(arguments.length,2);
  return isOlderAssistantCheckpoint(AFTER601_PAIRED_ROUTE,rows,targetReference);
}
async function restoreReconcilePredecessor({ family, checkpointPath, targetReference, request }) {
  const rows = await readCheckpointRows(request);
  // Reader selection is NOT numerical admission. Normal current validation
  // remains unchanged. A 597 CURRENT B can advance strictly older genuine
  // 594 S, but can neither install that S nor perform a same-H0 transition.
  const assistantRoute=family===ASSISTANT_AFTER599_FAMILY?AFTER599_PAIRED_ROUTE
    :activeAssistantPairedRoute?.profile.binding===family?activeAssistantPairedRoute:null;
  const olderAssistant=assistantRoute&&isOlderAssistantCheckpoint(assistantRoute,rows,targetReference);
  const old598 = ASSISTANT_AFTER598_FAMILY!==null&&family===ASSISTANT_AFTER598_FAMILY
    &&assistantAfter598ReconcileParent(rows,targetReference);
  const old597 = ASSISTANT_AFTER597_FAMILY!==null&&family===ASSISTANT_AFTER597_FAMILY
    &&assistantAfter597ReconcileParent(rows,targetReference);
  const old594 = family === SCALAR597_FAMILY && rows.length === 1
    && rows[0].payload.modelBinding?.modelBundleSha256 === INSTALLED593_ORIGINAL591_FAMILY.I
    && rows[0].payload.continuationStateContractSha256 === INSTALLED593_ORIGINAL591_FAMILY.T;
  if(old594) need(Number.isFinite(Date.parse(rows[0].payload.productionReferenceAt))
    && Date.parse(rows[0].payload.productionReferenceAt) < Date.parse(targetReference), 'GENUINE594_STRICTLY_OLDER');
  const old591 = [ASSISTANT_PUBLIC591_FAMILY,INSTALLED593_ORIGINAL591_FAMILY].includes(family) && rows.length === 1
    && rows[0].payload.modelBinding?.modelBundleSha256 === ASSISTANT_PUBLIC590_FAMILY.I
    && rows[0].payload.continuationStateContractSha256 === ASSISTANT_PUBLIC590_FAMILY.T;
  if(old591) need(Number.isFinite(Date.parse(rows[0].payload.productionReferenceAt))
    && Date.parse(rows[0].payload.productionReferenceAt) < Date.parse(targetReference), 'GENUINE591_STRICTLY_OLDER');
  const old585 = family === NATIVE_METADATA_FAMILY && rows.length === 1
    && rows[0].payload.modelBinding?.modelBundleSha256 === METADATA_FAMILY.I
    && rows[0].payload.continuationStateContractSha256 === METADATA_FAMILY.T;
  const old584 = family === METADATA_FAMILY && rows.length === 1
    && rows[0].payload.modelBinding?.modelBundleSha256 === NEXT_FAMILY.I
    && rows[0].payload.continuationStateContractSha256 === NEXT_FAMILY.T;
  const old = family === NEXT_FAMILY && rows.length === 1
    && rows[0].payload.modelBinding?.modelBundleSha256 === FAMILY.I
    && rows[0].payload.continuationStateContractSha256 === FAMILY.T;
  const checkedRequest = async (...args) => {
    const fresh = await request(...args); need(same(fresh, rows), 'S_CHANGED_BEFORE_READ'); return fresh;
  };
  const options = { checkpointPath, targetReference, request: checkedRequest };
  let restored;
  if(olderAssistant) restored = await assistantRoute.withSource(async (_root,load)=>{
    const reader=await load('scripts/protected-ravscore-continuation-checkpoint.mjs');
    return reader.restoreProtectedRavScoreContinuationCheckpoint(options);
  });
  else if(old598) restored = await withSource598OriginalDataSource(async sourceRoot=>{
    const reader=await import(pathToFileURL(path.join(sourceRoot,'scripts/protected-ravscore-continuation-checkpoint.mjs')).href);
    return reader.restoreProtectedRavScoreContinuationCheckpoint(options);
  });
  else if(old597) restored = await withSource597OriginalDataSource(async sourceRoot=>{
    const reader=await import(pathToFileURL(path.join(sourceRoot,'scripts/protected-ravscore-continuation-checkpoint.mjs')).href);
    return reader.restoreProtectedRavScoreContinuationCheckpoint(options);
  });
  else if(old594) restored = await withSource594OriginalDataSource(async sourceRoot=>{
    const reader=await import(pathToFileURL(path.join(sourceRoot,'scripts/protected-ravscore-continuation-checkpoint.mjs')).href);
    return reader.restoreProtectedRavScoreContinuationCheckpoint(options);
  });
  else if(old591) restored = await withAuthenticated591PredecessorSource(async sourceRoot=>{
    const reader=await import(pathToFileURL(path.join(sourceRoot,'scripts/protected-ravscore-continuation-checkpoint.mjs')).href);
    return reader.restoreProtectedRavScoreContinuationCheckpoint(options);
  });
  else if(old585) restored = await withAuthenticated585PredecessorSource(async sourceRoot=>{
    const reader=await import(pathToFileURL(path.join(sourceRoot,'scripts/protected-ravscore-continuation-checkpoint.mjs')).href);
    return reader.restoreProtectedRavScoreContinuationCheckpoint(options);
  });
  else if(old584) restored = await withAuthenticated584PredecessorSource(async sourceRoot=>{
    const reader=await import(pathToFileURL(path.join(sourceRoot,'scripts/protected-ravscore-continuation-checkpoint.mjs')).href);
    return reader.restoreProtectedRavScoreContinuationCheckpoint(options);
  });
  else if (old) restored = await withFrozenLastMileEnclosurePredecessorSource(async sourceRoot => {
    const reader = await import(pathToFileURL(path.join(sourceRoot,
      'scripts/protected-ravscore-continuation-checkpoint.mjs')).href);
    return reader.restoreProtectedRavScoreContinuationCheckpoint(options);
  });
  else restored = await restoreProtectedRavScoreContinuationCheckpoint(options);
  return { restored, rows, predecessorFamily: olderAssistant ? assistantRoute.profile.before
    : old598 ? ASSISTANT_AFTER597_FAMILY : old597 ? SCALAR597_FAMILY : old594 ? INSTALLED593_ORIGINAL591_FAMILY :
    old591 ? ASSISTANT_PUBLIC590_FAMILY : old585 ? METADATA_FAMILY : old584 ? NEXT_FAMILY : old ? FAMILY : family };
}
async function readPointer(request) {
  const key = PROTECTED_PRIVATE_RUNTIME_POLICY.documentKey;
  const rows = await request(`?document_key=eq.${key}&select=document_key,payload,version&limit=2`, {}, 'read');
  need(Array.isArray(rows) && rows.length === 1 && rows[0].document_key === key
    && Number.isSafeInteger(Number(rows[0].version)) && Number(rows[0].version) > 0, 'POINTER');
  return { version: Number(rows[0].version), pointer: validateProtectedPrivateRuntimePointer(rows[0].payload,
    { allowHistoricalCurrentModelBinding: true }) };
}
async function stableFile(file, maximum, { retainRaw = true } = {}) {
  let at = path.parse(path.resolve(file)).root;
  const parents = [];
  for (const piece of path.relative(at, path.resolve(file)).split(path.sep)) {
    at = path.join(at, piece); const stat = await fs.lstat(at, { bigint: true });
    need(!stat.isSymbolicLink(), 'LINK');
    if (at !== file) { need(stat.isDirectory(), 'PARENT'); parents.push([at, stat.dev, stat.ino, stat.mode]); }
  }
  const before = await fs.lstat(file, { bigint: true });
  need(before.isFile() && before.nlink === 1n && before.size >= 2n && before.size <= BigInt(maximum), 'FILE');
  let handle, fd, identity, raw, payloadSha256, first;
  try {
    handle = await fs.open(file, 'r'); fd = handle.fd; identity = ownFileDescriptorIdentity(fd);
    const opened = await handle.stat({ bigint: true });
    need(['dev', 'ino', 'mode', 'size', 'mtimeNs', 'ctimeNs'].every(key => opened[key] === before[key]), 'FILE_CHANGED');
    if (retainRaw) {
      raw = await handle.readFile(); need(BigInt(raw.length) === before.size, 'FILE_CHANGED');
      payloadSha256 = sha(raw);
    } else {
      const digest = crypto.createHash('sha256'), block = Buffer.allocUnsafe(64 * 1024);
      let bytes = 0;
      while (true) {
        const { bytesRead } = await handle.read(block, 0, block.length, null);
        if (bytesRead === 0) break;
        bytes += bytesRead; need(BigInt(bytes) <= before.size, 'FILE_CHANGED');
        digest.update(block.subarray(0, bytesRead));
      }
      need(BigInt(bytes) === before.size, 'FILE_CHANGED'); payloadSha256 = digest.digest('hex');
    }
    for (const after of [await handle.stat({ bigint: true }), await fs.lstat(file, { bigint: true })])
      need(['dev', 'ino', 'mode', 'size', 'mtimeNs', 'ctimeNs'].every(key => after[key] === before[key]), 'FILE_CHANGED');
    for (const [parent, dev, ino, mode] of parents) {
      const after = await fs.lstat(parent, { bigint: true });
      need(!after.isSymbolicLink() && after.dev === dev && after.ino === ino && after.mode === mode, 'PARENT_CHANGED');
    }
  } catch (error) { first = error; }
  if (handle) {
    try { await handle.close(); } catch (error) { first ??= error; }
    if (!await ownedFileDescriptorClosed(fd, identity)) first ??= new Error('PAIRED_PUBLICATION_CLOSE_UNPROVED');
  }
  if (first) throw first;
  return { raw, pin: { dev: before.dev, ino: before.ino, mode: before.mode, size: before.size,
    mtimeNs: before.mtimeNs, ctimeNs: before.ctimeNs, sha256: payloadSha256, parents } };
}

// Preserve the exact original/working byte-equality gate without retaining two
// complete conditions buffers. Every opened descriptor and parent is rechecked.
async function assertSameStableFileBytes(leftPath, left, rightPath, right) {
  const opened = [];
  let first;
  const fields = ['dev', 'ino', 'mode', 'size', 'mtimeNs', 'ctimeNs'];
  try {
    need(left.pin.size === right.pin.size && left.pin.sha256 === right.pin.sha256, 'INSTALLED_B_CHANGED');
    for (const [file, previous] of [[leftPath, left], [rightPath, right]]) {
      const handle = await fs.open(file, 'r'), fd = handle.fd;
      const entry = { file, previous, handle, fd, identity: ownFileDescriptorIdentity(fd) };
      opened.push(entry);
      const stat = await handle.stat({ bigint: true });
      need(fields.every(key => stat[key] === previous.pin[key]), 'FILE_CHANGED');
    }
    const blocks = [Buffer.allocUnsafe(64 * 1024), Buffer.allocUnsafe(64 * 1024)];
    const size = Number(left.pin.size);
    for (let position = 0; position < size; position += blocks[0].length) {
      const length = Math.min(blocks[0].length, size - position);
      for (let index = 0; index < opened.length; index++) {
        let filled = 0;
        while (filled < length) {
          const { bytesRead } = await opened[index].handle.read(blocks[index], filled, length - filled, position + filled);
          need(bytesRead > 0, 'FILE_CHANGED'); filled += bytesRead;
        }
      }
      need(blocks[0].subarray(0, length).equals(blocks[1].subarray(0, length)), 'INSTALLED_B_CHANGED');
    }
    for (const { file, previous, handle } of opened) {
      for (const stat of [await handle.stat({ bigint: true }), await fs.lstat(file, { bigint: true })])
        need(fields.every(key => stat[key] === previous.pin[key]), 'FILE_CHANGED');
      for (const [parent, dev, ino, mode] of previous.pin.parents) {
        const after = await fs.lstat(parent, { bigint: true });
        need(!after.isSymbolicLink() && after.dev === dev && after.ino === ino && after.mode === mode, 'PARENT_CHANGED');
      }
    }
  } catch (error) { first = error; }
  for (const { handle, fd, identity } of opened) {
    try { await handle.close(); } catch (error) { first ??= error; }
    if (!await ownedFileDescriptorClosed(fd, identity)) first ??= new Error('PAIRED_PUBLICATION_CLOSE_UNPROVED');
  }
  if (first) throw first;
}

// Like the normal protected publishers, injected requesters are transport seams,
// not authority. Production is ONLY the fixed CLI inside the shared serialized
// weather writer, after a fresh main check and actual verify/install of CURRENT B.
export async function reconcilePrivateRuntimeCheckpoint(options = {}) {
  need((options.operationalAction ?? process.env.OPERATIONAL_ACTION) === 'integrated', 'OPERATIONAL_ACTION');
  return reconcileAuthenticatedPrivateRuntimeCheckpoint(options);
}
export async function reconcileSavedPrivateRuntimeCheckpoint(options = {}) {
  assertSavedPrivateRuntimeCheckpointReconcileRequest();
  need((options.operationalAction ?? process.env.OPERATIONAL_ACTION) === process.env.OPERATIONAL_ACTION,
    'SAVED_OPERATIONAL_ACTION');
  return reconcileAuthenticatedPrivateRuntimeCheckpoint(options);
}
export async function reconcileAssistantAfter598PrivateRuntimeCheckpoint(options = {}) {
  requireAssistantAfter598Output();
  assertAssistantAfter598CheckpointReconcileRequest();
  need(options.operationalAction === undefined || options.operationalAction === process.env.OPERATIONAL_ACTION,
    'AFTER598_OPERATIONAL_ACTION');
  return reconcileAuthenticatedPrivateRuntimeCheckpoint(options,ASSISTANT_AFTER598_FAMILY);
}
async function reconcileAssistantPairedCheckpoint(route,options,savedWeather){
  route.profile.requireOutput();
  if(savedWeather)assertSavedPrivateRuntimeCheckpointReconcileRequest();
  else assertAssistantPairedReconcileRequest(route,process.env);
  need(options.operationalAction===undefined||options.operationalAction===process.env.OPERATIONAL_ACTION,
    savedWeather?'SAVED_OPERATIONAL_ACTION':'AFTER'+route.label+'_OPERATIONAL_ACTION');
  return reconcileAuthenticatedPrivateRuntimeCheckpoint(options,route.profile.requireBinding());
}
export async function reconcileAssistantAfter599PrivateRuntimeCheckpoint(options = {}) {
  return reconcileAssistantPairedCheckpoint(AFTER599_PAIRED_ROUTE,options,false);
}
export async function reconcileSavedAssistantAfter598PrivateRuntimeCheckpoint(options = {}) {
  requireAssistantAfter598Output();
  assertSavedPrivateRuntimeCheckpointReconcileRequest();
  need(options.operationalAction === undefined || options.operationalAction === process.env.OPERATIONAL_ACTION,
    'SAVED_OPERATIONAL_ACTION');
  return reconcileAuthenticatedPrivateRuntimeCheckpoint(options,ASSISTANT_AFTER598_FAMILY);
}
export async function reconcileSavedAssistantAfter599PrivateRuntimeCheckpoint(options = {}) {
  return reconcileAssistantPairedCheckpoint(AFTER599_PAIRED_ROUTE,options,true);
}
export async function reconcileAccountStatisticsAssistantPrivateRuntimeCheckpoint(options = {}) {
  assertAccountStatisticsAssistantPrewriteCaller(process.env);
  need(process.env.RAVRADAR_ACCOUNT_STATISTICS_ASSISTANT_SOURCE_ACTIVE === 'true'
    && process.env.RAVRADAR_ACCOUNT_STATISTICS_ASSISTANT_PHASE === 'installed'
    && process.env.RAVRADAR_ACCOUNT_STATISTICS_ASSISTANT_UPGRADE_OPT_IN === 'false'
    && process.env.RAVRADAR_ACCOUNT_STATISTICS_ASSISTANT_CURRENT_FAMILY === 'current', 'METADATA_INSTALLED_CURRENT_REQUEST');
  need(['integrated','integrated-historical-maintenance'].includes(process.env.OPERATIONAL_ACTION), 'METADATA_OPERATIONAL_ACTION');
  need(options.operationalAction === undefined || options.operationalAction === process.env.OPERATIONAL_ACTION,
    'METADATA_OPERATIONAL_ACTION');
  const request=options.request ?? createProtectedPrivateRuntimeClients({storageBackend:'supabase'}).documentRequest;
  const source=await describeCurrentProtectedPrivateProductionRuntime({request});
  need(METADATA_FAMILY !== null && source.modelBinding?.modelBundleSha256 === METADATA_FAMILY.I
    && source.contractHashes?.continuationStateContractSha256 === METADATA_FAMILY.T, 'METADATA_CURRENT_FAMILY');
  return reconcileAuthenticatedPrivateRuntimeCheckpoint({...options,request});
}
export async function reconcileNativeOriginalContinuityPrivateRuntimeCheckpoint(options = {}) {
  requireNativeOriginalContinuityOutput();
  assertNativeOriginalContinuityCodeOnlyCaller(process.env);
  need(process.env.RAVRADAR_NATIVE_ORIGINAL_CONTINUITY_SOURCE_ACTIVE === 'true'
    && process.env.RAVRADAR_NATIVE_ORIGINAL_CONTINUITY_PHASE === 'installed'
    && process.env.RAVRADAR_NATIVE_ORIGINAL_CONTINUITY_UPGRADE_OPT_IN === 'false'
    && process.env.RAVRADAR_NATIVE_ORIGINAL_CONTINUITY_CURRENT_FAMILY === 'current', 'NATIVE_METADATA_INSTALLED_CURRENT_REQUEST');
  need(['integrated','integrated-historical-maintenance'].includes(process.env.OPERATIONAL_ACTION), 'NATIVE_METADATA_OPERATIONAL_ACTION');
  need(options.operationalAction === undefined || options.operationalAction === process.env.OPERATIONAL_ACTION,
    'NATIVE_METADATA_OPERATIONAL_ACTION');
  const request=options.request ?? createProtectedPrivateRuntimeClients({storageBackend:'supabase'}).documentRequest;
  const source=await describeCurrentProtectedPrivateProductionRuntime({request});
  need(NATIVE_METADATA_FAMILY !== null && source.modelBinding?.modelBundleSha256 === NATIVE_METADATA_FAMILY.I
    && source.contractHashes?.continuationStateContractSha256 === NATIVE_METADATA_FAMILY.T, 'NATIVE_METADATA_CURRENT_FAMILY');
  return reconcileAuthenticatedPrivateRuntimeCheckpoint({...options,request});
}
async function reconcileAuthenticatedPrivateRuntimeCheckpoint(options = {}, requiredFamily = null) {
  try { return await reconcileAuthenticatedPrivateRuntimeCheckpointObserved(options,requiredFamily); }
  catch (error) { rememberReconcileFailure(error); throw error; }
}
async function reconcileAuthenticatedPrivateRuntimeCheckpointObserved({ repositoryRoot = ROOT, privateRoot, bundlePath,
  checkpointPath = path.join(repositoryRoot, '.cache/ravscore-continuation-checkpoint/checkpoint.json'),
  expected, now = new Date().toISOString(), operationalAction = process.env.OPERATIONAL_ACTION,
  request, checkpointRequest, checkpointVersionRequest, rpcRequest, recordRawBaseline = null } = {}, requiredFamily = null) {
  // Both public entry points have their distinct fixed request guard above.
  request ??= createProtectedPrivateRuntimeClients({ storageBackend: 'supabase' }).documentRequest;
  checkpointRequest ??= createProtectedRavScoreCheckpointRequester();
  checkpointVersionRequest ??= createProtectedRavScoreCheckpointVersionRequester();
  rpcRequest ??= createCheckpointPublicationRpcRequester();
  const counts = { pointerReads: 0, checkpointReads: 0, checkpointVersionReads: 0, checkpointPublishCalls: 0, storageDownloads: 0 };
  const pointerRequest = (...args) => { counts.pointerReads++; return request(...args); };
  const Srequest = (...args) => { counts.checkpointReads++; return checkpointRequest(...args); };
  const Sversion = (...args) => { counts.checkpointVersionReads++; return checkpointVersionRequest(...args); };
  markReconcilePhase('CURRENT_POINTER');
  const before = await readPointer(pointerRequest), current = before.pointer.current;
  const family = reconcileFamily(current); need(family !== null, 'UNSUPPORTED_FAMILY');
  need(requiredFamily === null || family === requiredFamily,
    requiredFamily!==null&&requiredFamily===BALTIC_CURRENT_PAIRED_ROUTE.profile.binding?'AFTER604_CURRENT_FAMILY':
      requiredFamily===BALTIC_TEMPERATURE_PAIRED_ROUTE.profile.binding?'AFTER603_CURRENT_FAMILY':
      requiredFamily===AFTER601_PAIRED_ROUTE.profile.binding?'AFTER601_CURRENT_FAMILY':'AFTER598_CURRENT_FAMILY');
  classifyProductionTargetFreshness({ target: current.productionReferenceAt, now, maximumAgeMinutes: 150 });
  markReconcilePhase('B_PATH');
  need(path.isAbsolute(privateRoot) && path.isAbsolute(bundlePath) && path.dirname(bundlePath) === privateRoot, 'B_PATH');
  // No previous-generation fallback and no download: the caller already restored
  // B. Both normal descriptors and the whole versioned pointer bind that CURRENT.
  markReconcilePhase('CURRENT_IDENTITY');
  const described = await describeCurrentProtectedPrivateProductionRuntime({ request: pointerRequest });
  const target = await describeTargetProtectedPrivateProductionRuntime({ request: pointerRequest,
    targetReferenceAt: current.productionReferenceAt, datasetId: current.datasetId,
    bundleContentSha256: current.bundleContentSha256 });
  for (const key of identityKeys) need(same(described[key], current[key]) && same(target[key], current[key]), 'CURRENT_IDENTITY');
  markReconcilePhase('B_VERIFY');
  expected ??= await buildPrivateRuntimeExpectation({ repositoryRoot, targetReferenceAt: current.productionReferenceAt, now });
  const verify = () => verifyPrivateProductionRuntimeBundle({ privateRoot, bundlePath, repositoryRoot,
    expected: { ...expected, datasetId: current.datasetId, productionReferenceAt: current.productionReferenceAt,
      generatedAt: current.generatedAt, bundleContentSha256: current.bundleContentSha256 } });
  const verified = await verify();
  for (const key of ['modelBinding', 'contractHashes']) need(same(verified.manifest[key], current[key]), 'B_IDENTITY');
  markReconcilePhase('INSTALLED_SOURCE');
  const originalPath = path.join(bundlePath, 'payload/data/live/conditions.json');
  const workingPath = path.join(repositoryRoot, 'data/live/conditions.json');
  const registryPath = path.join(repositoryRoot, 'data/live/coastal-parts-v2.json');
  const original = await stableFile(originalPath, PRIVATE_CONDITIONS_MAX_BYTES, { retainRaw: false });
  const working = await stableFile(workingPath, PRIVATE_CONDITIONS_MAX_BYTES, { retainRaw: false });
  const registry = await stableFile(registryPath, 16 * 1024 * 1024);
  const entry = verified.files.find(row => row.relativePath === 'data/live/conditions.json');
  need(entry && entry.bytes === Number(original.pin.size) && entry.sha256 === original.pin.sha256, 'INSTALLED_B_CHANGED');
  await assertSameStableFileBytes(originalPath, original, workingPath, working);
  const originalMetadataConditions = async () => {
    const fresh = await stableFile(originalPath, PRIVATE_CONDITIONS_MAX_BYTES);
    need(same(fresh.pin, original.pin), 'INSTALLED_SOURCE_CHANGED');
    return JSON.parse(fresh.raw.toString('utf8'));
  };
  const stable = async () => {
    need(same(await readPointer(pointerRequest), before), 'POINTER_CHANGED');
    for (const [file, previous, maximum] of [[originalPath, original, PRIVATE_CONDITIONS_MAX_BYTES],
      [workingPath, working, PRIVATE_CONDITIONS_MAX_BYTES], [registryPath, registry, 16 * 1024 * 1024]])
      need(same((await stableFile(file, maximum, { retainRaw: false })).pin, previous.pin), 'INSTALLED_SOURCE_CHANGED');
  };
  // Exclusive local destination: an old Actions cache must not overtake the
  // authenticated readback. All remote JSONB ordering restoration stays normal.
  markReconcilePhase('LOCAL_S_ABSENT');
  await assert.rejects(fs.lstat(checkpointPath), { code: 'ENOENT' });
  const parent = await fs.realpath(os.tmpdir()), work = await fs.mkdtemp(path.join(parent, 'rr-b-s-reconcile-'));
  const workIdentity = await fs.lstat(work, { bigint: true });
  let outcome, first;
  try {
    markReconcilePhase('DERIVE_S');
    const derivedPath = path.join(work, 'derived/.cache/ravscore-continuation-checkpoint/checkpoint.json');
    await saveRavScoreContinuationCheckpoint({ repositoryRoot, sourcePath: originalPath, checkpointPath: derivedPath });
    const derived = await json(derivedPath);
    need(derived.productionReferenceAt === current.productionReferenceAt, 'DERIVED_REFERENCE');
    const restoredPath = path.join(work, 'before/.cache/ravscore-continuation-checkpoint/checkpoint.json');
    markReconcilePhase('RESTORE_S');
    const predecessor = await restoreReconcilePredecessor({ family, checkpointPath: restoredPath,
      targetReference: current.productionReferenceAt, request: Srequest });
    let saved = predecessor.restored.restored ? await json(restoredPath) : null;
    let installedCheckpointVersion = recordRawBaseline ? Number(predecessor.rows[0]?.version) : NaN;
    let publishError = null;
    markReconcilePhase('S_RELATION_GUARD');
    if (!same(derived, saved)) {
      // Missing/older SAME-family S alone can advance. Same-time conflict and
      // S-ahead-B are hard stops. A newer S may already be refused by restore.
      let exact584MetadataOnly = false;
      if(family === METADATA_FAMILY && saved !== null
        && predecessor.predecessorFamily === NEXT_FAMILY && saved.productionReferenceAt === current.productionReferenceAt){
        exact584MetadataOnly = await assertEstablishedNativeCurrent584MetadataCheckpoint({
          descriptor:current,conditions:await originalMetadataConditions(),
          centralContract:JSON.parse(registry.raw.toString('utf8')),previousCheckpoint:saved,incomingCheckpoint:derived});
        need(exact584MetadataOnly === true,'SAME_H0_METADATA_ORIGINALS');
      }
      let exact585MetadataOnly = false;
      if(family === NATIVE_METADATA_FAMILY && saved !== null
        && predecessor.predecessorFamily === METADATA_FAMILY && saved.productionReferenceAt === current.productionReferenceAt){
        exact585MetadataOnly = await assertEstablishedNativeCurrent585MetadataCheckpoint({
          descriptor:current,conditions:await originalMetadataConditions(),
          centralContract:JSON.parse(registry.raw.toString('utf8')),previousCheckpoint:saved,incomingCheckpoint:derived});
        need(exact585MetadataOnly === true,'SAME_H0_NATIVE_METADATA_ORIGINALS');
      }
      need(exact584MetadataOnly || exact585MetadataOnly || saved === null || (saved.modelBinding.modelBundleSha256 === predecessor.predecessorFamily.I
        && saved.continuationStateContractSha256 === predecessor.predecessorFamily.T
        && Date.parse(saved.productionReferenceAt) < Date.parse(current.productionReferenceAt)), 'S_NOT_BEHIND');
      markReconcilePhase('CAS_STABILITY');
      await stable();
      need(same(await readCheckpointRows(Srequest), predecessor.rows), 'S_CHANGED_BEFORE_PUBLISH');
      markReconcilePhase('CAS_PUBLISH');
      counts.checkpointPublishCalls++;
      try { await publishProtectedRavScoreContinuationCheckpoint({ checkpointPath: derivedPath,
        targetReference: current.productionReferenceAt, request: async (...args) => {
          const rows = await Sversion(...args);
          const expected = predecessor.rows.map(row => ({ document_key: row.document_key, version: row.version }));
          need(same(rows, expected), 'S_VERSION_CHANGED_BEFORE_PUBLISH'); return rows;
        }, rpcRequest }); }
      catch (error) { rememberReconcileFailure(error); publishError = error; }
      markReconcilePhase('CAS_READBACK');
      const freshPath = path.join(work, 'after/.cache/ravscore-continuation-checkpoint/checkpoint.json');
      try {
        const readback = await restoreProtectedRavScoreContinuationCheckpoint({ checkpointPath: freshPath,
          targetReference: current.productionReferenceAt, request: recordRawBaseline ? async (...args) => {
            const rows = await Srequest(...args);
            installedCheckpointVersion = Array.isArray(rows) && rows.length === 1 ? Number(rows[0].version) : NaN;
            return rows;
          } : Srequest });
        need(readback.restored, 'S_READBACK_MISSING'); saved = await json(freshPath);
        need(same(derived, saved), 'S_READBACK_DIFFER');
      } catch (error) { throw publishError ?? error; }
      outcome = publishError ? 'COMMITTED_REPLY_LOST_READBACK_PROVED' : 'ADVANCED_READBACK_PROVED';
    } else outcome = 'ALREADY_PAIRED_READBACK_PROVED';
    need(same(derived, saved), 'B_S_DIFFER');
    markReconcilePhase('FINAL_STABILITY');
    await stable(); await verify();
    // Publish only the NORMAL, freshly validated remote representation locally.
    const localSource = path.join(work, outcome === 'ALREADY_PAIRED_READBACK_PROVED' ? 'before' : 'after',
      '.cache/ravscore-continuation-checkpoint/checkpoint.json');
    markReconcilePhase('LOCAL_S_INSTALL');
    await fs.mkdir(path.dirname(checkpointPath), { recursive: true });
    await assert.rejects(fs.lstat(checkpointPath), { code: 'ENOENT' });
    await fs.rename(localSource, checkpointPath);
    if (recordRawBaseline) {
      try {
        const boundary = {
          datasetId: current.datasetId, productionReferenceAt: current.productionReferenceAt,
          bundleContentSha256: current.bundleContentSha256, checkpointGenerationSha256: saved.generationSha256,
          conditionsSha256: entry.sha256,
        };
        await recordRawBaseline({
          bVersion: before.version, sVersion: installedCheckpointVersion, bSourceHead: current.sourceHead,
          boundarySha256: sha(Buffer.from(JSON.stringify(boundary, Object.keys(boundary).sort()))),
        });
      } catch {
        console.warn('RAW_BOOTSTRAP_PAIRED_BASELINE_NOT_RECORDED');
      }
    }
    return { paired: true, outcome, ...counts, requestCountsAreLogicalCalls: true,
      nativeAdmissionIssued: false, payloadLogged: false };
  } catch (error) { rememberReconcileFailure(error); first = error; throw error; }
  finally {
    if (!first) markReconcilePhase('TEMP_CLEANUP');
    try {
      const after = await fs.lstat(work, { bigint: true });
      need(after.isDirectory() && !after.isSymbolicLink() && after.dev === workIdentity.dev && after.ino === workIdentity.ino
        && path.dirname(work) === parent, 'WORK_CHANGED');
      await fs.rm(work, { recursive: true, force: false });
    } catch (error) { if (!first) throw error; }
  }
}

async function main() {
  markReconcilePhase('CLI_REQUEST');
  need(process.env.GITHUB_REF === 'refs/heads/main' && process.env.GITHUB_EVENT_NAME === 'workflow_dispatch', 'WORKFLOW');
  const command = process.argv[2];
  const after599 = ['select-after599','reconcile-after599','select-after599-saved','reconcile-after599-saved'].includes(command);
  const assistantCurrent=['select-assistant-current','reconcile-assistant-current',
    'select-assistant-current-saved','reconcile-assistant-current-saved'].includes(command);
  if(after599||assistantCurrent)need(process.argv.length===3,'COMMAND');
  const after598 = ['select-after598','reconcile-after598','select-after598-saved','reconcile-after598-saved'].includes(command);
  if(after598) need(process.argv.length === 3,'COMMAND');
  const savedWeather = ['select-saved', 'reconcile-saved','select-after599-saved','reconcile-after599-saved',
    'select-after598-saved','reconcile-after598-saved','select-assistant-current-saved','reconcile-assistant-current-saved'].includes(command);
  const metadata = command === 'reconcile-account-statistics-assistant';
  const nativeMetadata = command === 'reconcile-native-original-continuity';
  if (nativeMetadata) { requireNativeOriginalContinuityOutput(); assertNativeOriginalContinuityCodeOnlyCaller(process.env); }
  else if (metadata) assertAccountStatisticsAssistantPrewriteCaller(process.env);
  else if (savedWeather) assertSavedPrivateRuntimeCheckpointReconcileRequest();
  else if(assistantCurrent)assertAssistantPairedReconcileRequest(requireActiveAssistantPairedRoute(),process.env);
  else if(after599) assertAssistantAfter599CheckpointReconcileRequest();
  else if(after598) assertAssistantAfter598CheckpointReconcileRequest();
  else assertOrdinaryPrivateRuntimeCheckpointReconcileRequest();
  markReconcilePhase('CLI_MAIN_IDENTITY');
  const head = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: ROOT, encoding: 'utf8' }).trim();
  const main = execFileSync('git', ['rev-parse', 'origin/main'], { cwd: ROOT, encoding: 'utf8' }).trim();
  need(head === process.env.GITHUB_SHA && head === main, 'MAIN');
  markReconcilePhase('CLI_COMMAND');
  if (['select','select-saved','select-after599','select-after599-saved','select-after598','select-after598-saved',
    'select-assistant-current','select-assistant-current-saved'].includes(command)) {
    markReconcilePhase('CLI_SOURCE_SELECTION');
    if (savedWeather) need(path.isAbsolute(process.env.RAVRADAR_OPERATIONAL_WORK ?? ''), 'SAVED_WORK_PATH');
    const source = await json(savedWeather
      ? path.join(process.env.RAVRADAR_OPERATIONAL_WORK, 'current-private-runtime-source.json')
      : path.join(process.env.RUNNER_TEMP, 'private-runtime-current-source.json'));
    const required=assistantCurrent?requiresActiveAssistantCheckpointReconcile(source)
      :after599?requiresAssistantAfter599CheckpointReconcile(source)
      :after598?requiresAssistantAfter598CheckpointReconcile(source):requiresPrivateRuntimeCheckpointReconcile(source);
    await fs.appendFile(process.env.GITHUB_OUTPUT, `required=${required}\n`);
  } else {
    need(['reconcile','reconcile-saved','reconcile-after599','reconcile-after599-saved','reconcile-after598','reconcile-after598-saved',
      'reconcile-assistant-current','reconcile-assistant-current-saved'].includes(command)||metadata||nativeMetadata,'COMMAND');
    const reconcile = nativeMetadata ? reconcileNativeOriginalContinuityPrivateRuntimeCheckpoint : metadata ? reconcileAccountStatisticsAssistantPrivateRuntimeCheckpoint
      : assistantCurrent ? options=>reconcileAssistantPairedCheckpoint(requireActiveAssistantPairedRoute(),options,savedWeather)
      : after599 ? (savedWeather ? reconcileSavedAssistantAfter599PrivateRuntimeCheckpoint : reconcileAssistantAfter599PrivateRuntimeCheckpoint)
      : after598 ? (savedWeather ? reconcileSavedAssistantAfter598PrivateRuntimeCheckpoint : reconcileAssistantAfter598PrivateRuntimeCheckpoint)
      : savedWeather ? reconcileSavedPrivateRuntimeCheckpoint : reconcilePrivateRuntimeCheckpoint;
    const recordRawBaseline = command === 'reconcile' && ['observe', 'enforce'].includes(process.env.RAVRADAR_RAW_BOOTSTRAP_PROOF)
      ? async evidence => {
        need(['bVersion', 'sVersion'].every(key => Number.isSafeInteger(evidence[key]) && evidence[key] > 0)
          && /^[a-f0-9]{40}$/.test(evidence.bSourceHead) && /^[a-f0-9]{64}$/.test(evidence.boundarySha256),
        'RAW_BOOTSTRAP_BASELINE');
        const temporary = process.env.RUNNER_TEMP;
        need(path.isAbsolute(temporary ?? '') && await fs.realpath(temporary) === temporary, 'RAW_BOOTSTRAP_BASELINE');
        const metadata = JSON.stringify({schemaVersion: 1, kind: 'DMI_PAIRED_RAW_BASELINE_V1', ...evidence});
        await fs.writeFile(path.join(temporary, 'ravradar-raw-baseline-evidence.json'),
          metadata, {mode: 0o600, flag: 'wx'});
        await fs.appendFile(process.env.GITHUB_OUTPUT, 'raw_baseline_proved=true\n');
      }
      : null;
    const result = await reconcile({ privateRoot: process.env.RAVRADAR_PRIVATE_RUNTIME_ROOT,
      bundlePath: process.env.RAVRADAR_PRIVATE_RUNTIME_BUNDLE, recordRawBaseline });
    markReconcilePhase('CLI_OUTPUT');
    await fs.appendFile(process.env.GITHUB_OUTPUT, `paired=${result.paired}\n`);
    console.log(JSON.stringify({ kind: 'PRIVATE_B_S_RECONCILE', ...result }));
  }
}
if (DIRECT_RECONCILE_CLI) main().catch(error => {
  console.error('PRIVATE_B_S_RECONCILE_REFUSED');
  const phase = error !== null && (typeof error === 'object' || typeof error === 'function')
    ? reconcileErrorPhases.get(error) ?? reconcileCliPhase : reconcileCliPhase;
  console.error(JSON.stringify({ kind: 'PRIVATE_B_S_RECONCILE_DIAGNOSTIC',
    ...privateRuntimeCheckpointReconcileFailureDiagnostic(error, phase) }));
  process.exitCode = 1;
});
