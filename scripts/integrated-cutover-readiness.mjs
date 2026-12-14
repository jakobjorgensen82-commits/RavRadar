#!/usr/bin/env node

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PUBLIC_CONFIG } from '../config.js';
import {
  assertRavScoreModelBinding,
  ravScoreModelBinding,
} from '../js/core/ravscore-model-contract.js';
import {
  assertIntegratedRavScoreSelection,
} from './lib/ravscore-profile-transition.mjs';
import {
  assertRavScoreModelBinding as assertCandidateGRollbackModelBinding,
  ravScoreModelBinding as candidateGRollbackModelBinding,
} from './rollback-assets/ravscore-model-contract.js';
import { buildSupabaseAdminHeaders } from './lib/supabase-admin-rest.mjs';
import * as accountErasureSchema from './verify-account-assistant-schema.mjs';
// Historical schema namespaces need not export this later, inert app descriptor.
export const ACCOUNT_ERASURE_APP_MIGRATION=accountErasureSchema.ACCOUNT_ERASURE_APP_MIGRATION;
export const ACCOUNT_INACTIVITY_OFF_APP_MIGRATIONS=accountErasureSchema.ACCOUNT_INACTIVITY_OFF_APP_MIGRATIONS;
import {fixedNativeActivityReceiptMigration,currentNativeActivityReceiptSourceContext,readFixedNativeActivityReceiptSource} from './lib/account-native-activity-receipt-source.mjs';
// This versioned SQL receipt has no historic cutover ID. JSON seals its
// position as null, so the in-memory builder must use that exact value too.
export const ACCOUNT_NATIVE_RECEIPT_APP_MIGRATION = Object.freeze({
  id: null,
  version: '20261122200000',
  filename: fixedNativeActivityReceiptMigration,
});
import { ACCOUNT_ASSISTANT_MIGRATION } from './lib/account-assistant-successor-source.mjs';
import { CURRENT_GRID_MIGRATION } from './lib/current-grid-successor-source.mjs';
import { nativeIdentityMigration, readNativeIdentityCanonicalSource }
  from './lib/native-sampling-identity-successor-source.mjs';
import {currentMemoryWarmupMigration,requireCurrentMemoryWarmupOutput,readCurrentMemoryWarmupCanonicalSource,
  assertCurrentMemoryWarmupArchivesAbsent,CURRENT_MEMORY_WARMUP_PROJECTION}
  from './lib/current-memory-warmup-successor-source.mjs';
import {establishedNativeCurrentOriginMigration,requireEstablishedNativeCurrentOriginOutput,
  readEstablishedNativeCurrentOriginCanonicalSource,ESTABLISHED_NATIVE_CURRENT_ORIGIN_PROJECTION}
  from './lib/established-native-current-origin-successor-source.mjs';
import {LAST_MILE_ENCLOSURE_BINDING,lastMileEnclosureMigration,requireLastMileEnclosureOutput,readLastMileEnclosureCanonicalSource,
  lastMileEnclosureCheckpointContractFromBase} from './lib/last-mile-enclosure-successor-source.mjs';
import {ACCOUNT_STATISTICS_ASSISTANT_BINDING,accountStatisticsAssistantMigration,requireAccountStatisticsAssistantOutput,
  readAccountStatisticsAssistantCanonicalSource,accountStatisticsAssistantCheckpointContractFromBase}
  from './lib/account-statistics-assistant-successor-source.mjs';
// Controller-only source phase. Never import this module into model/kernel/pack.
import {NATIVE_ORIGINAL_CONTINUITY_BINDING,NATIVE_ORIGINAL_CONTINUITY_BEFORE,
  nativeOriginalContinuityMigration,requireNativeOriginalContinuityOutput,
  readNativeOriginalContinuityCanonicalSource,nativeOriginalContinuityCheckpointContractFromBase,nativeOriginalContinuityDefinition}
  from './lib/native-original-continuity-successor-source.mjs';
import {ASSISTANT_LATER_H0_BINDING,ASSISTANT_LATER_H0_BEFORE,assistantLaterH0Migration,requireAssistantLaterH0Output,
  readAssistantLaterH0CanonicalSource,assistantLaterH0CheckpointContractFromBase,
  ACTIVE_ASSISTANT_SUCCESSOR as ACTIVE,ASSISTANT_PUBLIC587_SUCCESSOR_BEFORE,
  ASSISTANT_PUBLIC587_SUCCESSOR_BINDING,assistantPublic587SuccessorMigration,requireAssistantPublic587SuccessorOutput,
  readAssistantPublic587SuccessorCanonicalSource,assistantPublic587SuccessorCheckpointContractFromBase,
  ASSISTANT_PUBLIC588_SUCCESSOR_BEFORE,ASSISTANT_PUBLIC588_SUCCESSOR_BINDING,
  assistantPublic588SuccessorMigration,requireAssistantPublic588SuccessorOutput,
  readAssistantPublic588SuccessorCanonicalSource,assistantPublic588SuccessorCheckpointContractFromBase,
  ASSISTANT_PUBLIC590_SUCCESSOR_BEFORE,ASSISTANT_PUBLIC590_SUCCESSOR_BINDING,
  assistantPublic590SuccessorMigration,requireAssistantPublic590SuccessorOutput,
  readAssistantPublic590SuccessorCanonicalSource,assistantPublic590SuccessorCheckpointContractFromBase,
  ASSISTANT_PUBLIC591_SUCCESSOR_BEFORE,ASSISTANT_PUBLIC591_SUCCESSOR_BINDING,
  assistantPublic591SuccessorMigration,requireAssistantPublic591SuccessorOutput,
  readAssistantPublic591SuccessorCanonicalSource,assistantPublic591SuccessorCheckpointContractFromBase,
  INSTALLED593_ORIGINAL591_BINDING,INSTALLED593_ORIGINAL591_DATABASE_BEFORE,
  installed593Original591Migration,requireInstalled593Original591Output,readInstalled593Original591CanonicalSource,
  SCALAR597_LATER_H0_BINDING,SCALAR597_LATER_H0_BEFORE,requireScalar597LaterH0Output,
  scalar597LaterH0Migration,readScalar597LaterH0CanonicalSource,scalar597LaterH0CheckpointContractFromBase,
  ASSISTANT_AFTER597_BINDING,ASSISTANT_AFTER597_BEFORE,requireAssistantAfter597Output,
  assistantAfter597Migration,readAssistantAfter597CanonicalSource,assistantAfter597CheckpointContractFromBase,
  ASSISTANT_AFTER598_BINDING,ASSISTANT_AFTER598_BEFORE,requireAssistantAfter598Output,
  assistantAfter598Migration,readAssistantAfter598CanonicalSource,assistantAfter598CheckpointContractFromBase,ASSISTANT_AFTER599_BINDING,ASSISTANT_AFTER599_BEFORE,requireAssistantAfter599Output,assistantAfter599Migration,readAssistantAfter599CanonicalSource,assistantAfter599CheckpointContractFromBase,
  INACTIVE_ASSISTANT_AFTER601_SUCCESSOR,assistantAfter601CheckpointContractFromBase,
  INACTIVE_BALTIC_TEMPERATURE_SUCCESSOR,balticTemperatureCheckpointContractFromBase,
  INACTIVE_BALTIC_CURRENT_SUCCESSOR,balticCurrentCheckpointContractFromBase}
  from './lib/assistant-later-h0-successor-source.mjs';
import {STATISTICS_REVISION_MIGRATION,STATISTICS_REVISION_PREDECESSOR,buildStatisticsPreferenceRevision}
  from './build-statistics-preference-revision.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MIGRATIONS_DIRECTORY = path.join(ROOT, 'supabase', 'migrations');
export const DEFAULT_CUTOVER_SOURCE_PHASE = ACTIVE.sourcePhase;
const KNOWLEDGE_PATH = path.join(ROOT, 'knowledge', 'rav-assistant-public-v1.json');
const CENTRAL_PROFILE_PATH = path.join(ROOT, 'data', 'admin', 'ravscore-profile-selection.json');
const SHA256_PATTERN = /^[a-f0-9]{64}$/;
const SOURCE_HEAD_PATTERN = /^[a-f0-9]{40}$/;
const MIGRATION_VERSION_PATTERN = /^\d{8,14}$/;
import { ACCOUNT_AUTOMATIC_OFF_MIGRATIONS, readAccountAutomaticOffSql } from './lib/account-automatic-off-source.mjs';

const READINESS_DOCUMENT_KEY = 'ravscore-integrated-cutover-readiness';
const READINESS_SCHEMA = 'ravscore-integrated-cutover-readiness-v1';
const DATABASE_READBACK_SCHEMA = 'ravscore-integrated-cutover-db-v1';
const CHECKPOINT_DATABASE_READBACK_SCHEMA = 'ravscore-checkpoint-db-v1';
export const CHECKPOINT_CAS_CONTRACT_ID = 'ravscore-checkpoint-metadata-cas-v1';
// Operational SQL for the current checkpoint, independent of model issuance.
export const CHECKPOINT_SCALAR_WALK_MIGRATION = Object.freeze({
  version: '20261126152500',
  filename: '20261126152500_checkpoint_scalar_privacy_walk.sql',
  sha256: '23f863a6ba9d3cebdae3944f010fb0517b632200cc2c4eac89e84efc59e78df2',
});
export const CHECKPOINT_DISTINCT_PRIVACY_MIGRATION = Object.freeze({
  version: '20261128104500',
  filename: '20261128104500_checkpoint_distinct_privacy_keys.sql',
  sha256: 'eec837073d416f2a8affb3922884835e1d4f4e43bf6f6eaf4f0f09fa82906a05',
});
export const CHECKPOINT_BOUNDED_PRIVACY_MIGRATION = Object.freeze({
  version: '20261128104600',
  filename: '20261128104600_checkpoint_bounded_privacy_scan.sql',
  sha256: 'c64ce4aae7af06891b88aa7a9e46df4ed09ed24bb20045e78b6b4e126d2b8151',
});
const CHECKPOINT_PRIVACY_MIGRATIONS = [
  CHECKPOINT_DISTINCT_PRIVACY_MIGRATION,
  CHECKPOINT_BOUNDED_PRIVACY_MIGRATION,
];
export const TRIP_ERASURE_RECOVERY_SQL = Object.freeze({
  version: '20261127095500',
  filename: '20261127095500_trip_owner_erasure_intents.sql',
  sha256: 'a642ed82053544f48be7de53867d846736feb6c8d6e0862c029f0493d7b0c59a',
});
import {ACCOUNT_ERASURE_EXPERT_ADDRESS_MIGRATION,readAccountErasureExpertAddressSql} from './lib/account-erasure-expert-address-source.mjs';
import {BACKUP_ADMIN_PRIVACY_MIGRATION,readBackupAdminPrivacySql} from './lib/backup-admin-privacy-source.mjs';
import {ACCOUNT_SESSION_ACTIVITY_GUARD_MIGRATION,readAccountSessionActivityGuardSql,
  ACCOUNT_AUTOMATIC_ADMISSION_MIGRATION,readAccountAutomaticAdmissionSql} from './lib/account-session-activity-guard-source.mjs';
import {STATISTICS_PREFERENCE_PROFILE_SHARE_MIGRATION,readStatisticsPreferenceProfileShareSql}
  from './lib/statistics-preference-profile-share-source.mjs';
export const ACCOUNT_NOTICE_DELIVERY_MIGRATION = Object.freeze({
  version: '20261128142000',
  filename: '20261128142000_account_notice_webhook_delivery.sql',
  sha256: '9eda3c517538eff156c05ffed288080f0d91c5cfd0e777cd71213daaff30862e',
});

export async function readAccountNoticeDeliverySql(migrationsDirectory = MIGRATIONS_DIRECTORY) {
  const file = path.join(migrationsDirectory, ACCOUNT_NOTICE_DELIVERY_MIGRATION.filename);
  const stat = await fs.lstat(file);
  assert(stat.isFile() && !stat.isSymbolicLink() && stat.size > 0 && stat.size <= 65_536,
    'Account notice delivery migration must be a bounded regular file');
  const bytes = await fs.readFile(file);
  assert.equal(bytes.length, stat.size);
  const sql = new TextDecoder('utf-8', {fatal:true}).decode(bytes).replaceAll('\r\n', '\n');
  assert.equal(sha256(sql), ACCOUNT_NOTICE_DELIVERY_MIGRATION.sha256, 'Exact account notice delivery SQL required');
  return sql;
}

const MODEL_BINDING_FIELDS = Object.freeze([
  'modelId', 'stateSchemaVersion', 'variantId', 'profileId', 'componentSchemaId',
  'explanationSchemaId', 'rankingPolicyId', 'bestTimePolicyId',
  'presentationPolicyId', 'modelContractSha256', 'modelBundleSha256',
]);
export const TRIP_BINDING_POLICY_ID =
  'ravradar-trip-v3-exact-integrated-candidate-g-global-warmup-v6';
export const TRIP_ACTIVE_ADMISSION_POLICY_ID =
  'ravradar-trip-v3-exact-operational-active-global-warmup-v6';
const ASSISTANT_FUNCTION = 'ravradar-assistant';
const PUBLIC_ORIGIN = 'https://ravradar.dk';

export const NATIVE0600_REQUIRED_CUTOVER_MIGRATIONS = Object.freeze([
  Object.freeze({
    version: '20260829010000',
    id: '20260829010000_ravscore_operational_documents_no_history',
    filename: '20260829010000_ravscore_operational_documents_no_history.sql',
  }),
  Object.freeze({
    version: '20260829020000',
    id: '20260829020000_integrated_trip_calibration_binding',
    filename: '20260829020000_integrated_trip_calibration_binding.sql',
  }),
  Object.freeze({
    version: '20260901010000',
    id: '20260901010000_integrated_trip_measured_warmup_admission',
    filename: '20260901010000_integrated_trip_measured_warmup_admission.sql',
  }),
  Object.freeze({
    version: '20260903010000',
    id: '20260903010000_ravscore_checkpoint_metadata_cas',
    filename: '20260903010000_ravscore_checkpoint_metadata_cas.sql',
  }),
  Object.freeze({
    version: '20260904140000',
    id: '20260904140000_harmonie_wind_reference_binding',
    filename: '20260904140000_harmonie_wind_reference_binding.sql',
  }),
  Object.freeze({
    version: '20260905090000',
    id: '20260905090000_open_meteo_current_fallback_binding',
    filename: '20260905090000_open_meteo_current_fallback_binding.sql',
  }),
  Object.freeze({
    version: '20260906162332',
    id: '20260906162332_per_pair_weather_fallback_binding',
    filename: '20260906162332_per_pair_weather_fallback_binding.sql',
  }),
  Object.freeze({
    version: '20260907084343',
    id: '20260907084343_horizon_valid_weather_binding',
    filename: '20260907084343_horizon_valid_weather_binding.sql',
  }),
  Object.freeze({
    version: '20260909194000',
    id: '20260909194000_wam_same_run_resolution_binding',
    filename: '20260909194000_wam_same_run_resolution_binding.sql',
  }),
  Object.freeze({
    version: '20260912122607',
    id: '20260912122607_measured_rollback_warmup_binding',
    filename: '20260912122607_measured_rollback_warmup_binding.sql',
  }),
  Object.freeze({
    version: '20260912141641',
    id: '20260912141641_state_only_hold_closure_v2_binding',
    filename: '20260912141641_state_only_hold_closure_v2_binding.sql',
  }),
  Object.freeze({
    version: '20260912194206',
    id: '20260912194206_local_unavailable_cutover_binding',
    filename: '20260912194206_local_unavailable_cutover_binding.sql',
  }),
  Object.freeze({
    version: '20260913010000',
    id: '20260913010000_public_runtime_oracle_binding',
    filename: '20260913010000_public_runtime_oracle_binding.sql',
  }),
  Object.freeze({
    version: '20260914010000',
    id: '20260914010000_h0_reference_recovery_binding',
    filename: '20260914010000_h0_reference_recovery_binding.sql',
  }),
  Object.freeze({
    version: '20260914020000',
    id: '20260914020000_h0_state_snapshot_binding',
    filename: '20260914020000_h0_state_snapshot_binding.sql',
  }),
  Object.freeze({
    version: '20260914234500',
    id: '20260914234500_post_cutover_current_hold_binding',
    filename: '20260914234500_post_cutover_current_hold_binding.sql',
  }),
  Object.freeze({
    version: '20260915020000',
    id: '20260915020000_private_runtime_storage_deny',
    filename: '20260915020000_private_runtime_storage_deny.sql',
  }),
  Object.freeze({
    version: '20260916120000',
    id: '20260916120000_valid_data_before_local_missing_binding',
    filename: '20260916120000_valid_data_before_local_missing_binding.sql',
  }),
  Object.freeze({
    version: '20260917001500',
    id: '20260917001500_partial_zone_public_metadata_binding',
    filename: '20260917001500_partial_zone_public_metadata_binding.sql',
  }),
  Object.freeze({
    version: '20260918125600',
    id: '20260918125600_last_mile_history_envelope_binding',
    filename: '20260918125600_last_mile_history_envelope_binding.sql',
  }),
  Object.freeze({
    version: '20260918190000',
    id: '20260918190000_weather_input_resolution_binding',
    filename: '20260918190000_weather_input_resolution_binding.sql',
  }),
  Object.freeze({
    version: '20260919010000',
    id: '20260919010000_current_input_foundation_binding',
    filename: '20260919010000_current_input_foundation_binding.sql',
  }),
  Object.freeze({
    version: '20260919020000',
    id: '20260919020000_measured_warmup_checkpoint',
    filename: '20260919020000_measured_warmup_checkpoint.sql',
  }),
  Object.freeze({
    version: '20260919231000',
    id: '20260919231000_public_hour_delivery_binding',
    filename: '20260919231000_public_hour_delivery_binding.sql',
  }),
  Object.freeze({
    version: '20260920220000',
    id: '20260920220000_public_hour_pack_capacity_binding',
    filename: '20260920220000_public_hour_pack_capacity_binding.sql',
  }),
  Object.freeze({
    version: '20260922100000',
    id: '20260922100000_integrated_trip_binding_repair',
    filename: '20260922100000_integrated_trip_binding_repair.sql',
  }),
  Object.freeze({
    version: '20260922170000',
    id: '20260922170000_integrated_model_binding_successor',
    filename: '20260922170000_integrated_model_binding_successor.sql',
  }),
  Object.freeze({
    version: '20260923052100',
    id: '20260923052100_integrated_current_projection_binding',
    filename: '20260923052100_integrated_current_projection_binding.sql',
  }),
  Object.freeze({
    version: '20260923091500',
    id: '20260923091500_integrated_native_hold_continuation_binding',
    filename: '20260923091500_integrated_native_hold_continuation_binding.sql',
  }),
  Object.freeze({
    version: '20260923100000',
    id: '20260923100000_integrated_checkpoint_part_identity_binding',
    filename: '20260923100000_integrated_checkpoint_part_identity_binding.sql',
  }),
  Object.freeze({
    version: '20260923110000',
    id: '20260923110000_integrated_checkpoint_warmup_status_binding',
    filename: '20260923110000_integrated_checkpoint_warmup_status_binding.sql',
  }),
  Object.freeze({
    version: '20260923120000',
    id: '20260923120000_integrated_checkpoint_missing_state_binding',
    filename: '20260923120000_integrated_checkpoint_missing_state_binding.sql',
  }),
  Object.freeze({
    version: '20260923130000',
    id: '20260923130000_checkpoint_rejection_diagnostic',
    filename: '20260923130000_checkpoint_rejection_diagnostic.sql',
  }),
  Object.freeze({
    version: '20260923140000',
    id: '20260923140000_checkpoint_native_hold_null_evidence',
    filename: '20260923140000_checkpoint_native_hold_null_evidence.sql',
  }),
  Object.freeze({
    version: '20260923150000',
    id: '20260923150000_checkpoint_candidate_diagnostic_correction',
    filename: '20260923150000_checkpoint_candidate_diagnostic_correction.sql',
  }),
  Object.freeze({
    version: '20260923160000',
    id: '20260923160000_checkpoint_candidate_companion_id',
    filename: '20260923160000_checkpoint_candidate_companion_id.sql',
  }),
  Object.freeze({
    version: '20260923210000',
    id: '20260923210000_checkpoint_cas_bounded_timeout',
    filename: '20260923210000_checkpoint_cas_bounded_timeout.sql',
  }),
  Object.freeze({
    version: '20260925150000',
    id: '20260925150000_weather_selection_model_binding',
    filename: '20260925150000_weather_selection_model_binding.sql',
  }),
  Object.freeze({
    version: '20260926170000',
    id: '20260926170000_exact_checkpoint_predecessor',
    filename: '20260926170000_exact_checkpoint_predecessor.sql',
  }),
  Object.freeze({
    version: '20261002080000',
    id: '20261002080000_top20_display_binding',
    filename: '20261002080000_top20_display_binding.sql',
  }),
  Object.freeze({
    version: '20261002094500',
    id: '20261002094500_restore_checkpoint_cas_timeout',
    filename: '20261002094500_restore_checkpoint_cas_timeout.sql',
  }),
  Object.freeze({
    version: '20261003080000',
    id: '20261003080000_copernicus_child_close_binding',
    filename: '20261003080000_copernicus_child_close_binding.sql',
  }),
  Object.freeze({
    version: '20261004190000',
    id: '20261004190000_owner_current_source_domain_binding',
    filename: '20261004190000_owner_current_source_domain_binding.sql',
  }),
  Object.freeze({
    version:'20261005000000',
    id:'20261005000000_owner_water_level_only_binding',
    filename:'20261005000000_owner_water_level_only_binding.sql',
  }),
  Object.freeze({
    version: '20261010130000',
    id: '20261010130000_owner_export_origin_bound_successor',
    filename: '20261010130000_owner_export_origin_bound_successor.sql',
  }),
  Object.freeze({
    version: '20261012200000',
    id: '20261012200000_checkpoint_cas_single_projection_successor',
    filename: '20261012200000_checkpoint_cas_single_projection_successor.sql',
  }),
  ACCOUNT_ASSISTANT_MIGRATION,
  CURRENT_GRID_MIGRATION,
  STATISTICS_REVISION_MIGRATION,
  nativeIdentityMigration(),
]);

// Frozen installed native0600 is a historical source phase, never current.
// The current phase is fixed only after actual C -> I -> T and SQL issuance.
export const CURRENT_MEMORY_WARMUP_REQUIRED_CUTOVER_MIGRATIONS = Object.freeze([
  ...NATIVE0600_REQUIRED_CUTOVER_MIGRATIONS, currentMemoryWarmupMigration(),
]);
export const ESTABLISHED_NATIVE_CURRENT_ORIGIN_REQUIRED_CUTOVER_MIGRATIONS = Object.freeze([
  ...CURRENT_MEMORY_WARMUP_REQUIRED_CUTOVER_MIGRATIONS, establishedNativeCurrentOriginMigration(),
]);
// No invented descriptor while UNISSUED. Every active default below requires
// the new fixed output before I/O; an issued controller successor appends its exact source.
const BALTIC_SUCCESSORS = Object.freeze([INACTIVE_BALTIC_TEMPERATURE_SUCCESSOR, INACTIVE_BALTIC_CURRENT_SUCCESSOR]);
function balticSuccessorForSourcePhase(sourcePhase) {
  return BALTIC_SUCCESSORS.find(profile => profile.sourcePhase === sourcePhase);
}
function usesBounded603Applications(sourcePhase) {
  return sourcePhase === INACTIVE_ASSISTANT_AFTER601_SUCCESSOR.sourcePhase
    || balticSuccessorForSourcePhase(sourcePhase) !== undefined;
}
export const REQUIRED_CUTOVER_MIGRATIONS = Object.freeze([
  ...ESTABLISHED_NATIVE_CURRENT_ORIGIN_REQUIRED_CUTOVER_MIGRATIONS,
  ...(LAST_MILE_ENCLOSURE_BINDING === null ? [] : [lastMileEnclosureMigration()]),
  ...(ACCOUNT_STATISTICS_ASSISTANT_BINDING === null ? [] : [accountStatisticsAssistantMigration()]),
  ...(NATIVE_ORIGINAL_CONTINUITY_BINDING === null ? [] : [nativeOriginalContinuityMigration()]),
  ...(ASSISTANT_LATER_H0_BINDING === null ? [] : [assistantLaterH0Migration()]),
  ...(ASSISTANT_PUBLIC587_SUCCESSOR_BINDING === null ? [] : [assistantPublic587SuccessorMigration()]),
  ...(ASSISTANT_PUBLIC588_SUCCESSOR_BINDING === null ? [] : [assistantPublic588SuccessorMigration()]),
  ...(ASSISTANT_PUBLIC590_SUCCESSOR_BINDING === null ? [] : [assistantPublic590SuccessorMigration()]),
  ...(ASSISTANT_PUBLIC591_SUCCESSOR_BINDING === null ? [] : [assistantPublic591SuccessorMigration()]),
  ...(INSTALLED593_ORIGINAL591_BINDING === null ? [] : [installed593Original591Migration()]),
  ...(SCALAR597_LATER_H0_BINDING === null ? [] : [scalar597LaterH0Migration()]),
  ...(ASSISTANT_AFTER597_BINDING === null ? [] : [assistantAfter597Migration()]),
  ...(ASSISTANT_AFTER598_BINDING === null ? [] : [assistantAfter598Migration()]),
  ...(ASSISTANT_AFTER599_BINDING === null ? [] : [ACCOUNT_ERASURE_APP_MIGRATION,assistantAfter599Migration()]),
  ...(ACTIVE === INACTIVE_ASSISTANT_AFTER601_SUCCESSOR
    ? [...ACCOUNT_INACTIVITY_OFF_APP_MIGRATIONS,ACCOUNT_NATIVE_RECEIPT_APP_MIGRATION,ACTIVE.migration()] : []),
  ...(BALTIC_SUCCESSORS.includes(ACTIVE)
    ? [...ACCOUNT_INACTIVITY_OFF_APP_MIGRATIONS,ACCOUNT_NATIVE_RECEIPT_APP_MIGRATION,
      INACTIVE_ASSISTANT_AFTER601_SUCCESSOR.migration(),INACTIVE_BALTIC_TEMPERATURE_SUCCESSOR.migration(),
      ...(ACTIVE === INACTIVE_BALTIC_CURRENT_SUCCESSOR ? [ACTIVE.migration()] : [])] : []),
]);
function migrationsForSourcePhase(sourcePhase) {
  if(sourcePhase===INACTIVE_BALTIC_CURRENT_SUCCESSOR.sourcePhase)return balticCurrentRequiredMigrations();
  if(sourcePhase===INACTIVE_BALTIC_TEMPERATURE_SUCCESSOR.sourcePhase)return balticTemperatureRequiredMigrations();
  assert(['native0600','current-memory-warmup','established-native-current-origin','last-mile-enclosure','account-statistics-assistant','native-original-continuity','assistant-later-h0','assistant-public587-successor','assistant-public588-successor','assistant-public590-successor','assistant-public591-successor','assistant-installed593-origin591-successor','scalar597-later-h0-original594-successor','assistant-mixed-after597-successor','assistant-after598-successor','assistant-after599-successor','assistant-after601-successor'].includes(sourcePhase));
  if (sourcePhase === 'assistant-after601-successor') return assistantAfter601RequiredMigrations();
  if (sourcePhase === 'assistant-after599-successor') return assistantAfter599RequiredMigrations();
  if (sourcePhase === 'assistant-after598-successor') return assistantAfter598RequiredMigrations();
  if (sourcePhase === 'assistant-mixed-after597-successor') return assistantAfter597RequiredMigrations();
  if (sourcePhase === 'scalar597-later-h0-original594-successor') return scalar597LaterH0RequiredMigrations();
  if (sourcePhase === 'assistant-installed593-origin591-successor') return installed593Original591RequiredMigrations();
  if (sourcePhase === 'assistant-public591-successor') return assistantPublic591SuccessorRequiredMigrations();
  if (sourcePhase === 'assistant-public590-successor') return assistantPublic590SuccessorRequiredMigrations();
  if (sourcePhase === 'assistant-public588-successor') return assistantPublic588SuccessorRequiredMigrations();
  if (sourcePhase === 'assistant-public587-successor') return assistantPublic587SuccessorRequiredMigrations();
  if (sourcePhase === 'assistant-later-h0') return assistantLaterH0RequiredMigrations();
  if (sourcePhase === 'native-original-continuity') return nativeOriginalContinuityRequiredMigrations();
  if (sourcePhase === 'account-statistics-assistant') return accountStatisticsAssistantRequiredMigrations();
  if (sourcePhase === 'last-mile-enclosure') return lastMileEnclosureRequiredMigrations();
  if (sourcePhase === 'native0600') return NATIVE0600_REQUIRED_CUTOVER_MIGRATIONS;
  if (sourcePhase === 'established-native-current-origin') {
    requireEstablishedNativeCurrentOriginOutput(); return ESTABLISHED_NATIVE_CURRENT_ORIGIN_REQUIRED_CUTOVER_MIGRATIONS;
  }
  requireCurrentMemoryWarmupOutput();
  return CURRENT_MEMORY_WARMUP_REQUIRED_CUTOVER_MIGRATIONS;
}
function canonicalForSourcePhase(sourcePhase,migrationsDirectory) {
  migrationsForSourcePhase(sourcePhase); // Unknown phases fail before filesystem access.
  const baltic = balticSuccessorForSourcePhase(sourcePhase);
  if(baltic)return baltic.readCanonicalSource({migrationsDirectory});
  if(sourcePhase==='assistant-after601-successor')return INACTIVE_ASSISTANT_AFTER601_SUCCESSOR.readCanonicalSource({migrationsDirectory});
  if(sourcePhase==='assistant-after599-successor')return readAssistantAfter599CanonicalSource({migrationsDirectory});
  if(sourcePhase==='assistant-after598-successor')return readAssistantAfter598CanonicalSource({migrationsDirectory});
  if(sourcePhase==='assistant-mixed-after597-successor')return readAssistantAfter597CanonicalSource({migrationsDirectory});
  if(sourcePhase==='scalar597-later-h0-original594-successor')return readScalar597LaterH0CanonicalSource({migrationsDirectory});
  if(sourcePhase==='assistant-installed593-origin591-successor')return readInstalled593Original591CanonicalSource({migrationsDirectory});
  if(sourcePhase==='assistant-public591-successor')return readAssistantPublic591SuccessorCanonicalSource({migrationsDirectory});
  if(sourcePhase==='assistant-public590-successor')return readAssistantPublic590SuccessorCanonicalSource({migrationsDirectory});
  if(sourcePhase==='assistant-public588-successor')return readAssistantPublic588SuccessorCanonicalSource({migrationsDirectory});
  if(sourcePhase==='assistant-public587-successor')return readAssistantPublic587SuccessorCanonicalSource({migrationsDirectory});
  if(sourcePhase==='assistant-later-h0')return readAssistantLaterH0CanonicalSource({migrationsDirectory});
  if(sourcePhase==='native-original-continuity')return readNativeOriginalContinuityCanonicalSource({migrationsDirectory});
  if(sourcePhase==='account-statistics-assistant')return readAccountStatisticsAssistantCanonicalSource({migrationsDirectory});
  if(sourcePhase==='last-mile-enclosure')return readLastMileEnclosureCanonicalSource({migrationsDirectory});
  if(sourcePhase==='established-native-current-origin')
    return readEstablishedNativeCurrentOriginCanonicalSource({migrationsDirectory});
  return sourcePhase==='current-memory-warmup'
    ? readCurrentMemoryWarmupCanonicalSource({migrationsDirectory})
    : readNativeIdentityCanonicalSource({migrationsDirectory});
}

export const LATEST_RAVSCORE_BINDING_MIGRATION =
  REQUIRED_CUTOVER_MIGRATIONS.find(item => item.version === '20260920220000');
export const TRIP_BINDING_POLICY_SOURCE_MIGRATION =
  REQUIRED_CUTOVER_MIGRATIONS.find(item => item.version === '20261010130000');
export const CHECKPOINT_CAS_SOURCE_MIGRATION =
  REQUIRED_CUTOVER_MIGRATIONS.find(item => item.version === '20261012200000');
export const ACCOUNT_ASSISTANT_SOURCE_MIGRATION = ACCOUNT_ASSISTANT_MIGRATION;
export const CHECKPOINT_NATIVE_HOLD_MIGRATION =
  REQUIRED_CUTOVER_MIGRATIONS.find(item => item.version === '20260923140000');
export const CHECKPOINT_COMPANION_ID_MIGRATION =
  REQUIRED_CUTOVER_MIGRATIONS.find(item => item.version === '20260923160000');
export const LATEST_REQUIRED_CUTOVER_MIGRATION = REQUIRED_CUTOVER_MIGRATIONS.at(-1);


// Explicit current phase; the frozen50 list remains a distinct historical source.
export function currentMemoryWarmupRequiredMigrations(){
  requireCurrentMemoryWarmupOutput();
  assert.equal(NATIVE0600_REQUIRED_CUTOVER_MIGRATIONS.length,50);
  assert.equal(NATIVE0600_REQUIRED_CUTOVER_MIGRATIONS.at(-1).version,'20261016060000');
  assert.equal(NATIVE0600_REQUIRED_CUTOVER_MIGRATIONS.filter(m=>m.version==='20261013230000').length,1);
  return CURRENT_MEMORY_WARMUP_REQUIRED_CUTOVER_MIGRATIONS;
}
function currentMemoryWarmupRows(migrationListText){
  const required=currentMemoryWarmupRequiredMigrations(); // guard FIRST
  const rows=parseSupabaseMigrationList(migrationListText);
  const local=uniqueVersions(rows,'local'),remote=uniqueVersions(rows,'remote');
  assertCurrentMemoryWarmupArchivesAbsent(local,remote);
  const allowed=new Set(required.map(m=>m.version));
  for(const {version} of required){assert(local.has(version),'Missing exact local phase source');
    if(version!==required.at(-1).version)assert(remote.has(version),'Missing installed predecessor');}
  for(const versions of [local,remote])for(const version of versions)
    assert(allowed.has(version)||migrationChronologicalKey(version)<migrationChronologicalKey(required[0].version),
      'Unknown post-cutover migration');
  const latest=[...remote].sort((a,b)=>migrationChronologicalKey(a)<migrationChronologicalKey(b)?-1:1).at(-1);
  assert.equal(latest,remote.has(required.at(-1).version)?required.at(-1).version:'20261016060000');
  return {required,local,remote};
}
export function assertCurrentMemoryWarmupMigrationsApplied(migrationListText){
  const {required,local,remote}=currentMemoryWarmupRows(migrationListText);
  assert(remote.has(required.at(-1).version));
  assert.deepEqual([...local].filter(v=>!remote.has(v)),[]);
  return Object.freeze({appliedVersions:Object.freeze(required.map(m=>m.version))});
}
export async function assertCurrentMemoryWarmupMigrationPlan({migrationListText,dryRunText,migrationsDirectory=MIGRATIONS_DIRECTORY}={}){
  requireCurrentMemoryWarmupOutput(); // before fs, SQL parser or any caller input
  const {required,local,remote}=currentMemoryWarmupRows(migrationListText);
  await readCurrentMemoryWarmupCanonicalSource({migrationsDirectory});
  await inspectMigrationSources({migrationsDirectory,sourcePhase:'current-memory-warmup'});
  const next=required.at(-1),pending=[...local].filter(v=>!remote.has(v));
  assert.deepEqual(pending,remote.has(next.version)?[]:[next.version],'Sole pending new phase only');
  assert.deepEqual(parseSupabaseDryRunMigrationFilenames(dryRunText),pending.length?[next.filename]:[]);
  return Object.freeze({pendingVersions:Object.freeze(pending),alreadyAppliedVersions:Object.freeze(required.filter(m=>remote.has(m.version)).map(m=>m.version))});
}
export async function prepareCurrentMemoryWarmupCutoverWorkdir({workdir}={}){
  requireCurrentMemoryWarmupOutput();
  await readCurrentMemoryWarmupCanonicalSource();
  const prepared=await prepareTemporarySupabaseCutoverWorkdir({workdir,includeStatisticsPreferenceRevisionSource:true,
    sourcePhase:'current-memory-warmup'});
  const staged=await fs.readdir(prepared.migrationsDirectory);
  assert(staged.includes('20261013230000_account_statistics_revision.sql'));
  assert(staged.includes('20261016060000_native_sampling_identity_original_bound_successor.sql'));
  for(const v of ['20261014140000','20261015030000','20261016030000'])assert(!staged.some(f=>f.startsWith(v+'_')));
  const descriptor=currentMemoryWarmupMigration();
  assert(staged.includes(descriptor.filename),'Normal current workdir must include the new successor once');
  await readCurrentMemoryWarmupCanonicalSource({migrationsDirectory:prepared.migrationsDirectory});
  return prepared;
}
export async function hydrateCurrentMemoryWarmupRemoteMigrationHistory(options){
  requireCurrentMemoryWarmupOutput();
  const directory=path.join(assertTemporaryCutoverWorkdir(options.workdir),'supabase','migrations');
  currentMemoryWarmupRows(options.migrationListText);
  await readCurrentMemoryWarmupCanonicalSource({migrationsDirectory:directory});
  return hydrateTemporaryRemoteMigrationHistory({...options,sourcePhase:'current-memory-warmup'});
}

// The positive-origin phase is a separate sole-pending transition. These
// checks only select/verify sources; they never install SQL or mint origin.
export function establishedNativeCurrentOriginRequiredMigrations(){
  requireEstablishedNativeCurrentOriginOutput();
  assert.equal(CURRENT_MEMORY_WARMUP_REQUIRED_CUTOVER_MIGRATIONS.length,51);
  assert.equal(CURRENT_MEMORY_WARMUP_REQUIRED_CUTOVER_MIGRATIONS.at(-1).version,'20261017020000');
  assert.equal(ESTABLISHED_NATIVE_CURRENT_ORIGIN_REQUIRED_CUTOVER_MIGRATIONS.length,52);return ESTABLISHED_NATIVE_CURRENT_ORIGIN_REQUIRED_CUTOVER_MIGRATIONS;
}
function establishedNativeCurrentOriginRows(migrationListText){
  const required=establishedNativeCurrentOriginRequiredMigrations();
  const rows=parseSupabaseMigrationList(migrationListText);
  const local=uniqueVersions(rows,'local'),remote=uniqueVersions(rows,'remote');
  assertCurrentMemoryWarmupArchivesAbsent(local,remote);
  const allowed=new Set(required.map(row=>row.version)),next=required.at(-1);
  for(const {version}of required){assert(local.has(version),'Missing exact origin source');
    if(version!==next.version)assert(remote.has(version),'Missing genuine installed predecessor');}
  for(const versions of [local,remote])for(const version of versions)
    assert(allowed.has(version)||migrationChronologicalKey(version)<migrationChronologicalKey(required[0].version),
      'Unknown post-cutover origin migration');
  const latest=[...remote].sort((a,b)=>migrationChronologicalKey(a)<migrationChronologicalKey(b)?-1:1).at(-1);
  assert.equal(latest,remote.has(next.version)?next.version:'20261017020000');
  return {required,local,remote};
}
export function assertEstablishedNativeCurrentOriginMigrationsApplied(migrationListText){
  const {required,local,remote}=establishedNativeCurrentOriginRows(migrationListText);
  assert(remote.has(required.at(-1).version),'Origin requires its installed exact source');
  assert.deepEqual([...local].filter(version=>!remote.has(version)),[]);
  return Object.freeze({appliedVersions:Object.freeze(required.map(row=>row.version))});
}
export async function assertEstablishedNativeCurrentOriginMigrationPlan({migrationListText,dryRunText,migrationsDirectory=MIGRATIONS_DIRECTORY}={}){
  requireEstablishedNativeCurrentOriginOutput();
  const {required,local,remote}=establishedNativeCurrentOriginRows(migrationListText);
  await readEstablishedNativeCurrentOriginCanonicalSource({migrationsDirectory});
  await inspectMigrationSources({migrationsDirectory,sourcePhase:'established-native-current-origin'});
  const next=required.at(-1),pending=[...local].filter(version=>!remote.has(version));
  assert.deepEqual(pending,remote.has(next.version)?[]:[next.version],'Only the exact new origin phase may be pending');
  assert.deepEqual(parseSupabaseDryRunMigrationFilenames(dryRunText),pending.length?[next.filename]:[]);
  return Object.freeze({pendingVersions:Object.freeze(pending),
    alreadyAppliedVersions:Object.freeze(required.filter(row=>remote.has(row.version)).map(row=>row.version))});
}
export async function prepareEstablishedNativeCurrentOriginCutoverWorkdir({workdir}={}){
  requireEstablishedNativeCurrentOriginOutput();await readEstablishedNativeCurrentOriginCanonicalSource();
  const prepared=await prepareTemporarySupabaseCutoverWorkdir({workdir,includeStatisticsPreferenceRevisionSource:true,
    sourcePhase:'established-native-current-origin'});
  const staged=await fs.readdir(prepared.migrationsDirectory);
  for(const version of ['20261014140000','20261015030000','20261016030000'])
    assert(!staged.some(filename=>filename.startsWith(version+'_')));
  await readEstablishedNativeCurrentOriginCanonicalSource({migrationsDirectory:prepared.migrationsDirectory});return prepared;
}
export async function hydrateEstablishedNativeCurrentOriginRemoteMigrationHistory(options){
  requireEstablishedNativeCurrentOriginOutput();
  const directory=path.join(assertTemporaryCutoverWorkdir(options.workdir),'supabase','migrations');
  establishedNativeCurrentOriginRows(options.migrationListText);
  await readEstablishedNativeCurrentOriginCanonicalSource({migrationsDirectory:directory});
  return hydrateTemporaryRemoteMigrationHistory({...options,sourcePhase:'established-native-current-origin'});
}

// Current fixed phase; the genuine historical52 source/oracle runs in its frozen context.
export function lastMileEnclosureRequiredMigrations(){
  requireLastMileEnclosureOutput(); // null output refuses before I/O, never an old-phase fallback.
  const previous=establishedNativeCurrentOriginRequiredMigrations();
  assert.equal(previous.length,52);assert.equal(previous.at(-1).version,'20261017140000');
  return Object.freeze([...previous,lastMileEnclosureMigration()]);
}
function lastMileEnclosureRows(migrationListText){
  const required=lastMileEnclosureRequiredMigrations();
  const rows=parseSupabaseMigrationList(migrationListText);
  const local=uniqueVersions(rows,'local'),remote=uniqueVersions(rows,'remote');
  assertCurrentMemoryWarmupArchivesAbsent(local,remote);
  const allowed=new Set(required.map(row=>row.version)),next=required.at(-1);
  for(const {version}of required){assert(local.has(version),'Missing exact origin source');
    if(version!==next.version)assert(remote.has(version),'Missing genuine installed predecessor');}
  for(const versions of [local,remote])for(const version of versions)
    assert(allowed.has(version)||migrationChronologicalKey(version)<migrationChronologicalKey(required[0].version),
      'Unknown post-cutover origin migration');
  const latest=[...remote].sort((a,b)=>migrationChronologicalKey(a)<migrationChronologicalKey(b)?-1:1).at(-1);
  assert.equal(latest,remote.has(next.version)?next.version:'20261017140000');
  return {required,local,remote};
}
export function assertLastMileEnclosureMigrationsApplied(migrationListText){
  const {required,local,remote}=lastMileEnclosureRows(migrationListText);
  assert(remote.has(required.at(-1).version),'Origin requires its installed exact source');
  assert.deepEqual([...local].filter(version=>!remote.has(version)),[]);
  return Object.freeze({appliedVersions:Object.freeze(required.map(row=>row.version))});
}
export async function assertLastMileEnclosureMigrationPlan({migrationListText,dryRunText,migrationsDirectory=MIGRATIONS_DIRECTORY}={}){
  requireLastMileEnclosureOutput();
  const {required,local,remote}=lastMileEnclosureRows(migrationListText);
  await readLastMileEnclosureCanonicalSource({migrationsDirectory});
  await inspectMigrationSources({migrationsDirectory,sourcePhase:'last-mile-enclosure'});
  const next=required.at(-1),pending=[...local].filter(version=>!remote.has(version));
  assert.deepEqual(pending,remote.has(next.version)?[]:[next.version],'Only the exact new origin phase may be pending');
  assert.deepEqual(parseSupabaseDryRunMigrationFilenames(dryRunText),pending.length?[next.filename]:[]);
  return Object.freeze({pendingVersions:Object.freeze(pending),
    alreadyAppliedVersions:Object.freeze(required.filter(row=>remote.has(row.version)).map(row=>row.version))});
}
export async function prepareLastMileEnclosureCutoverWorkdir({workdir}={}){
  requireLastMileEnclosureOutput();await readLastMileEnclosureCanonicalSource();
  const prepared=await prepareTemporarySupabaseCutoverWorkdir({workdir,includeStatisticsPreferenceRevisionSource:true,
    sourcePhase:'last-mile-enclosure'});
  const staged=await fs.readdir(prepared.migrationsDirectory);
  for(const version of ['20261014140000','20261015030000','20261016030000'])
    assert(!staged.some(filename=>filename.startsWith(version+'_')));
  await readLastMileEnclosureCanonicalSource({migrationsDirectory:prepared.migrationsDirectory});return prepared;
}
export async function hydrateLastMileEnclosureRemoteMigrationHistory(options){
  requireLastMileEnclosureOutput();
  const directory=path.join(assertTemporaryCutoverWorkdir(options.workdir),'supabase','migrations');
  lastMileEnclosureRows(options.migrationListText);
  await readLastMileEnclosureCanonicalSource({migrationsDirectory:directory});
  return hydrateTemporaryRemoteMigrationHistory({...options,sourcePhase:'last-mile-enclosure'});
}

// Separate585 phase; the genuine complete584 source/oracle remains unchanged.
export function accountStatisticsAssistantRequiredMigrations(){
  requireAccountStatisticsAssistantOutput(); // null output refuses before I/O, never an old-phase fallback.
  const previous=lastMileEnclosureRequiredMigrations();
  assert.equal(previous.length,53);assert.equal(previous.at(-1).version,'20261019060000');
  return Object.freeze([...previous,accountStatisticsAssistantMigration()]);
}
function accountStatisticsAssistantRows(migrationListText){
  const required=accountStatisticsAssistantRequiredMigrations();
  const rows=parseSupabaseMigrationList(migrationListText);
  const local=uniqueVersions(rows,'local'),remote=uniqueVersions(rows,'remote');
  assertCurrentMemoryWarmupArchivesAbsent(local,remote);
  const allowed=new Set(required.map(row=>row.version)),next=required.at(-1);
  for(const {version}of required){assert(local.has(version),'Missing exact origin source');
    if(version!==next.version)assert(remote.has(version),'Missing genuine installed predecessor');}
  for(const versions of [local,remote])for(const version of versions)
    assert(allowed.has(version)||migrationChronologicalKey(version)<migrationChronologicalKey(required[0].version),
      'Unknown post-cutover origin migration');
  const latest=[...remote].sort((a,b)=>migrationChronologicalKey(a)<migrationChronologicalKey(b)?-1:1).at(-1);
  assert.equal(latest,remote.has(next.version)?next.version:'20261019060000');
  return {required,local,remote};
}
export function assertAccountStatisticsAssistantMigrationsApplied(migrationListText){
  const {required,local,remote}=accountStatisticsAssistantRows(migrationListText);
  assert(remote.has(required.at(-1).version),'Origin requires its installed exact source');
  assert.deepEqual([...local].filter(version=>!remote.has(version)),[]);
  return Object.freeze({appliedVersions:Object.freeze(required.map(row=>row.version))});
}
export async function assertAccountStatisticsAssistantMigrationPlan({migrationListText,dryRunText,migrationsDirectory=MIGRATIONS_DIRECTORY}={}){
  requireAccountStatisticsAssistantOutput();
  const {required,local,remote}=accountStatisticsAssistantRows(migrationListText);
  await readAccountStatisticsAssistantCanonicalSource({migrationsDirectory});
  await inspectMigrationSources({migrationsDirectory,sourcePhase:'account-statistics-assistant'});
  const next=required.at(-1),pending=[...local].filter(version=>!remote.has(version));
  assert.deepEqual(pending,remote.has(next.version)?[]:[next.version],'Only the exact new origin phase may be pending');
  assert.deepEqual(parseSupabaseDryRunMigrationFilenames(dryRunText),pending.length?[next.filename]:[]);
  return Object.freeze({pendingVersions:Object.freeze(pending),
    alreadyAppliedVersions:Object.freeze(required.filter(row=>remote.has(row.version)).map(row=>row.version))});
}
export async function prepareAccountStatisticsAssistantCutoverWorkdir({workdir}={}){
  requireAccountStatisticsAssistantOutput();await readAccountStatisticsAssistantCanonicalSource();
  const prepared=await prepareTemporarySupabaseCutoverWorkdir({workdir,includeStatisticsPreferenceRevisionSource:true,
    sourcePhase:'account-statistics-assistant'});
  const staged=await fs.readdir(prepared.migrationsDirectory);
  for(const version of ['20261014140000','20261015030000','20261016030000'])
    assert(!staged.some(filename=>filename.startsWith(version+'_')));
  await readAccountStatisticsAssistantCanonicalSource({migrationsDirectory:prepared.migrationsDirectory});return prepared;
}
export async function hydrateAccountStatisticsAssistantRemoteMigrationHistory(options){
  requireAccountStatisticsAssistantOutput();
  const directory=path.join(assertTemporaryCutoverWorkdir(options.workdir),'supabase','migrations');
  accountStatisticsAssistantRows(options.migrationListText);
  await readAccountStatisticsAssistantCanonicalSource({migrationsDirectory:directory});
  return hydrateTemporaryRemoteMigrationHistory({...options,sourcePhase:'account-statistics-assistant'});
}

// Named controller phase only: plan/readback are not runtime or publication authority.
export function assistantLaterH0RequiredMigrations(){
  requireAssistantLaterH0Output();const previous=nativeOriginalContinuityRequiredMigrations();
  assert.equal(previous.length,55);assert.equal(previous.at(-1).version,ASSISTANT_LATER_H0_BEFORE.version);
  return Object.freeze([...previous,assistantLaterH0Migration()]);
}
export function assistantPublic587SuccessorRequiredMigrations(){
  requireAssistantPublic587SuccessorOutput();const previous=assistantLaterH0RequiredMigrations();
  assert.equal(previous.length,56);assert.equal(previous.at(-1).version,ASSISTANT_PUBLIC587_SUCCESSOR_BEFORE.version);
  return Object.freeze([...previous,assistantPublic587SuccessorMigration()]);
}
export function assistantPublic588SuccessorRequiredMigrations(){
  requireAssistantPublic588SuccessorOutput();const previous=assistantPublic587SuccessorRequiredMigrations();
  assert.equal(previous.length,57);assert.equal(previous.at(-1).version,ASSISTANT_PUBLIC588_SUCCESSOR_BEFORE.version);
  return Object.freeze([...previous,assistantPublic588SuccessorMigration()]);
}
export function assistantPublic590SuccessorRequiredMigrations(){
  requireAssistantPublic590SuccessorOutput();const previous=assistantPublic588SuccessorRequiredMigrations();
  assert.equal(previous.length,58);assert.equal(previous.at(-1).version,ASSISTANT_PUBLIC590_SUCCESSOR_BEFORE.version);
  return Object.freeze([...previous,assistantPublic590SuccessorMigration()]);
}

export function assistantPublic591SuccessorRequiredMigrations(){
  requireAssistantPublic591SuccessorOutput();const previous=assistantPublic590SuccessorRequiredMigrations();
  assert.equal(previous.length,59);assert.equal(previous.at(-1).version,ASSISTANT_PUBLIC591_SUCCESSOR_BEFORE.version);
  return Object.freeze([...previous,assistantPublic591SuccessorMigration()]);
}
export function installed593Original591RequiredMigrations(){
  requireInstalled593Original591Output();const previous=assistantPublic591SuccessorRequiredMigrations();
  assert.equal(previous.length,60);assert.equal(previous.at(-1).version,INSTALLED593_ORIGINAL591_DATABASE_BEFORE.version);
  return Object.freeze([...previous,installed593Original591Migration()]);
}
export function scalar597LaterH0RequiredMigrations(){
  requireScalar597LaterH0Output();const previous=installed593Original591RequiredMigrations();
  assert.equal(previous.length,61);assert.equal(previous.at(-1).version,SCALAR597_LATER_H0_BEFORE.version);
  return Object.freeze([...previous,scalar597LaterH0Migration()]);
}
export function assistantAfter597RequiredMigrations(){
  assert.equal(arguments.length,0);requireAssistantAfter597Output();
  const previous=scalar597LaterH0RequiredMigrations();
  assert.equal(previous.length,62);assert.equal(previous.at(-1).version,ASSISTANT_AFTER597_BEFORE.version);
  return Object.freeze([...previous,assistantAfter597Migration()]);
}
export function assistantAfter598RequiredMigrations(){
  assert.equal(arguments.length,0);requireAssistantAfter598Output();
  const previous=assistantAfter597RequiredMigrations();
  assert.equal(previous.length,63);assert.equal(previous.at(-1).version,ASSISTANT_AFTER598_BEFORE.version);
  return Object.freeze([...previous,assistantAfter598Migration()]);
}
export function assistantAfter599RequiredMigrations(){
  assert.equal(arguments.length,0);requireAssistantAfter599Output();
  const previous=assistantAfter598RequiredMigrations();assert.equal(previous.length,64);
  assert.equal(previous.at(-1).version,ASSISTANT_AFTER599_BEFORE.version);
  return Object.freeze([...previous,ACCOUNT_ERASURE_APP_MIGRATION,assistantAfter599Migration()]);
}
export function assistantAfter601RequiredMigrations(){
  assert.equal(arguments.length,0);
  const profile=INACTIVE_ASSISTANT_AFTER601_SUCCESSOR;
  profile.requireOutput();
  const previous=assistantAfter599RequiredMigrations();
  assert.equal(previous.length,66);
  assert.equal(previous.at(-1).version,profile.before.version);
  const applied=[...previous,...ACCOUNT_INACTIVITY_OFF_APP_MIGRATIONS,ACCOUNT_NATIVE_RECEIPT_APP_MIGRATION];
  assert.equal(applied.length,69);
  assert.equal(applied.at(-1).version,profile.databaseBefore.version);
  assert.deepEqual(applied.slice(-3).map(row=>row.version),profile.installedAppMigrations.slice(1).map(row=>row.version));
  assert.deepEqual(applied.map(row=>row.version),[...new Set(applied.map(row=>row.version))].sort());
  const next=profile.migration();
  assert(next.version>applied.at(-1).version);
  return Object.freeze([...applied,next]);
}
function balticTemperatureRequiredMigrations(){
  const profile=INACTIVE_BALTIC_TEMPERATURE_SUCCESSOR;
  profile.requireOutput();
  return Object.freeze([...assistantAfter601RequiredMigrations(),profile.migration()]);
}
function balticCurrentRequiredMigrations(){
  const profile=INACTIVE_BALTIC_CURRENT_SUCCESSOR;
  profile.requireOutput();
  const previous=balticTemperatureRequiredMigrations();
  assert.equal(previous.at(-1).version,profile.databaseBefore.version);
  return Object.freeze([...previous,profile.migration()]);
}
export function nativeOriginalContinuityRequiredMigrations(){
  requireNativeOriginalContinuityOutput(); // Explicit UNISSUED phase refuses before I/O.
  const previous=accountStatisticsAssistantRequiredMigrations();
  assert.equal(previous.length,54);
  assert.equal(previous.at(-1).version,NATIVE_ORIGINAL_CONTINUITY_BEFORE.version);
  return Object.freeze([...previous,nativeOriginalContinuityMigration()]);
}
function nativeOriginalContinuityRows(migrationListText){
  const required=nativeOriginalContinuityRequiredMigrations();
  const rows=parseSupabaseMigrationList(migrationListText);
  const local=uniqueVersions(rows,'local'),remote=uniqueVersions(rows,'remote');
  assertCurrentMemoryWarmupArchivesAbsent(local,remote);
  const allowed=new Set(required.map(row=>row.version)),next=required.at(-1);
  for(const {version}of required){assert(local.has(version),'Missing exact native continuity source');
    if(version!==next.version)assert(remote.has(version),'Missing genuine installed585 predecessor');}
  for(const versions of [local,remote])for(const version of versions)
    assert(allowed.has(version)||migrationChronologicalKey(version)<migrationChronologicalKey(required[0].version),
      'Unknown post-cutover native continuity migration');
  const latest=[...remote].sort((a,b)=>migrationChronologicalKey(a)<migrationChronologicalKey(b)?-1:1).at(-1);
  assert.equal(latest,remote.has(next.version)?next.version:NATIVE_ORIGINAL_CONTINUITY_BEFORE.version);
  return {required,local,remote};
}
export function assertNativeOriginalContinuityMigrationsApplied(migrationListText){
  const {required,local,remote}=nativeOriginalContinuityRows(migrationListText);
  assert(remote.has(required.at(-1).version),'Native continuity requires its installed exact source');
  assert.deepEqual([...local].filter(version=>!remote.has(version)),[]);
  return Object.freeze({appliedVersions:Object.freeze(required.map(row=>row.version))});
}
export async function assertNativeOriginalContinuityMigrationPlan({migrationListText,dryRunText,migrationsDirectory=MIGRATIONS_DIRECTORY}={}){
  requireNativeOriginalContinuityOutput();
  const {required,local,remote}=nativeOriginalContinuityRows(migrationListText);
  await readNativeOriginalContinuityCanonicalSource({migrationsDirectory});
  await inspectMigrationSources({migrationsDirectory,sourcePhase:'native-original-continuity'});
  const next=required.at(-1),pending=[...local].filter(version=>!remote.has(version));
  assert.deepEqual(pending,remote.has(next.version)?[]:[next.version],'Only the exact native continuity phase may be pending');
  assert.deepEqual(parseSupabaseDryRunMigrationFilenames(dryRunText),pending.length?[next.filename]:[]);
  return Object.freeze({pendingVersions:Object.freeze(pending),
    alreadyAppliedVersions:Object.freeze(required.filter(row=>remote.has(row.version)).map(row=>row.version))});
}
export async function prepareNativeOriginalContinuityCutoverWorkdir({workdir}={}){
  requireNativeOriginalContinuityOutput();await readNativeOriginalContinuityCanonicalSource();
  const prepared=await prepareTemporarySupabaseCutoverWorkdir({workdir,includeStatisticsPreferenceRevisionSource:true,
    sourcePhase:'native-original-continuity'});
  const staged=await fs.readdir(prepared.migrationsDirectory);
  for(const version of ['20261014140000','20261015030000','20261016030000'])
    assert(!staged.some(filename=>filename.startsWith(version+'_')));
  await readNativeOriginalContinuityCanonicalSource({migrationsDirectory:prepared.migrationsDirectory});return prepared;
}
export async function hydrateNativeOriginalContinuityRemoteMigrationHistory(options){
  requireNativeOriginalContinuityOutput();
  const directory=path.join(assertTemporaryCutoverWorkdir(options.workdir),'supabase','migrations');
  nativeOriginalContinuityRows(options.migrationListText);
  await readNativeOriginalContinuityCanonicalSource({migrationsDirectory:directory});
  return hydrateTemporaryRemoteMigrationHistory({...options,sourcePhase:'native-original-continuity'});
}

const ISSUED_ASSISTANT587_ROWS=Object.freeze({
  required:assistantLaterH0RequiredMigrations,before:ASSISTANT_LATER_H0_BEFORE});
const PUBLIC587_SUCCESSOR_ROWS=Object.freeze({
  required:assistantPublic587SuccessorRequiredMigrations,before:ASSISTANT_PUBLIC587_SUCCESSOR_BEFORE});
const PUBLIC588_SUCCESSOR_ROWS=Object.freeze({
  required:assistantPublic588SuccessorRequiredMigrations,before:ASSISTANT_PUBLIC588_SUCCESSOR_BEFORE});
const PUBLIC590_SUCCESSOR_ROWS=Object.freeze({
  required:assistantPublic590SuccessorRequiredMigrations,before:ASSISTANT_PUBLIC590_SUCCESSOR_BEFORE});
const PUBLIC591_SUCCESSOR_ROWS=Object.freeze({
  required:assistantPublic591SuccessorRequiredMigrations,before:ASSISTANT_PUBLIC591_SUCCESSOR_BEFORE});
const INSTALLED593_ORIGINAL591_ROWS=Object.freeze({
  required:installed593Original591RequiredMigrations,before:INSTALLED593_ORIGINAL591_DATABASE_BEFORE});
const SCALAR597_LATER_H0_ROWS=Object.freeze({
  required:scalar597LaterH0RequiredMigrations,before:SCALAR597_LATER_H0_BEFORE});
const ASSISTANT_AFTER597_ROWS=Object.freeze({
  required:assistantAfter597RequiredMigrations,before:ASSISTANT_AFTER597_BEFORE});
const ASSISTANT_AFTER598_ROWS=Object.freeze({
  required:assistantAfter598RequiredMigrations,before:ASSISTANT_AFTER598_BEFORE});
const ASSISTANT_AFTER599_ROWS=Object.freeze({
  required:assistantAfter599RequiredMigrations,before:ASSISTANT_AFTER599_BEFORE});
const ASSISTANT_AFTER601_ROWS=Object.freeze({
  required:assistantAfter601RequiredMigrations,before:INACTIVE_ASSISTANT_AFTER601_SUCCESSOR.before,
  latestBefore:INACTIVE_ASSISTANT_AFTER601_SUCCESSOR.databaseBefore.version});
const BALTIC_TEMPERATURE_ROWS=Object.freeze({required:balticTemperatureRequiredMigrations,
  before:INACTIVE_BALTIC_TEMPERATURE_SUCCESSOR.before});
const BALTIC_CURRENT_ROWS=Object.freeze({required:balticCurrentRequiredMigrations,
  before:INACTIVE_BALTIC_CURRENT_SUCCESSOR.databaseBefore});
function assistantLaterH0Rows(migrationListText){
  return fixedAssistantRows(migrationListText,ISSUED_ASSISTANT587_ROWS);
}
function fixedAssistantRows(migrationListText,profile,{
  allowPendingTripRecovery=false,allowPendingAutomaticOff=false,allowPendingDistinctPrivacy=false,
  allowPendingNoticeDelivery=false,allowPendingExpertAddress=false,allowPendingBackupAdminPrivacy=false,
  allowPendingAccountSessionActivityGuard=false,allowPendingStatisticsPreferenceProfileShare=false,
  allowPendingAutomaticAdmission=false,
}={}){
  assert(profile===ISSUED_ASSISTANT587_ROWS||profile===PUBLIC587_SUCCESSOR_ROWS||profile===PUBLIC588_SUCCESSOR_ROWS||profile===PUBLIC590_SUCCESSOR_ROWS||profile===PUBLIC591_SUCCESSOR_ROWS||profile===INSTALLED593_ORIGINAL591_ROWS||profile===SCALAR597_LATER_H0_ROWS||profile===ASSISTANT_AFTER597_ROWS||profile===ASSISTANT_AFTER598_ROWS||profile===ASSISTANT_AFTER599_ROWS||profile===ASSISTANT_AFTER601_ROWS||profile===BALTIC_TEMPERATURE_ROWS||profile===BALTIC_CURRENT_ROWS);
  const required=profile.required();
  const rows=parseSupabaseMigrationList(migrationListText);
  const local=uniqueVersions(rows,'local'),remote=uniqueVersions(rows,'remote');
  assertCurrentMemoryWarmupArchivesAbsent(local,remote);
  const allowed=new Set(required.map(row=>row.version)),next=required.at(-1);
  // One ancillary OFF app migration; historical model profiles remain closed.
  const offVersions=new Set([ASSISTANT_AFTER598_ROWS,ASSISTANT_AFTER599_ROWS].includes(profile)?[ACCOUNT_ERASURE_APP_MIGRATION.version]:[]);
  if([ASSISTANT_AFTER601_ROWS,BALTIC_TEMPERATURE_ROWS,BALTIC_CURRENT_ROWS].includes(profile)){
    const installed603=INACTIVE_ASSISTANT_AFTER601_SUCCESSOR.migration().version;
    const {version}=CHECKPOINT_SCALAR_WALK_MIGRATION;
    offVersions.add(version);
    if(local.has(version)||remote.has(version)){
      assert(local.has(version)&&remote.has(installed603),
        'Checkpoint scalar walk requires exact local source and installed 603');
    }
    const tripVersion = TRIP_ERASURE_RECOVERY_SQL.version;
    offVersions.add(tripVersion);
    if (local.has(tripVersion) || remote.has(tripVersion)) {
      assert(local.has(tripVersion) && (remote.has(tripVersion) || allowPendingTripRecovery) && remote.has(version),
        'Trip recovery SQL requires the matching installed append and scalar-walk predecessor');
    }
    let priorAutomaticVersion = tripVersion;
    for (const {version: automaticVersion} of ACCOUNT_AUTOMATIC_OFF_MIGRATIONS) {
      offVersions.add(automaticVersion);
      if (local.has(automaticVersion) || remote.has(automaticVersion)) {
        assert(local.has(automaticVersion) && remote.has(tripVersion)
          && (remote.has(automaticVersion) ? remote.has(priorAutomaticVersion) : allowPendingAutomaticOff),
          'Automatic account SQL requires its exact source and installed predecessors');
      }
      priorAutomaticVersion = automaticVersion;
    }
    let priorPrivacyVersion = priorAutomaticVersion;
    for (const {version: privacyVersion} of CHECKPOINT_PRIVACY_MIGRATIONS) {
      offVersions.add(privacyVersion);
      if (local.has(privacyVersion) || remote.has(privacyVersion)) {
        assert(local.has(privacyVersion) && remote.has(priorPrivacyVersion)
          && (remote.has(privacyVersion) || allowPendingDistinctPrivacy),
          'Checkpoint privacy requires its exact source and installed predecessors');
      }
      priorPrivacyVersion = privacyVersion;
    }
    const {version: noticeDeliveryVersion} = ACCOUNT_NOTICE_DELIVERY_MIGRATION;
    offVersions.add(noticeDeliveryVersion);
    if (local.has(noticeDeliveryVersion) || remote.has(noticeDeliveryVersion)) {
      assert(local.has(noticeDeliveryVersion) && remote.has(CHECKPOINT_BOUNDED_PRIVACY_MIGRATION.version)
        && (remote.has(noticeDeliveryVersion) || allowPendingNoticeDelivery),
        'Account notice delivery requires its exact source and installed predecessors');
    }
    const {version:expertAddressVersion} = ACCOUNT_ERASURE_EXPERT_ADDRESS_MIGRATION;
    offVersions.add(expertAddressVersion);
    if (local.has(expertAddressVersion) || remote.has(expertAddressVersion)) {
      assert(local.has(expertAddressVersion) && remote.has(noticeDeliveryVersion)
        && (remote.has(expertAddressVersion) || allowPendingExpertAddress),
        'Expert address requires the exact source and installed account notice predecessor');
    }
    const {version:backupPrivacyVersion}=BACKUP_ADMIN_PRIVACY_MIGRATION;
    offVersions.add(backupPrivacyVersion);
    if(local.has(backupPrivacyVersion)||remote.has(backupPrivacyVersion)){
      assert(local.has(backupPrivacyVersion)&&remote.has(expertAddressVersion)
        &&(remote.has(backupPrivacyVersion)||allowPendingBackupAdminPrivacy),
        'Backup privacy metadata requires exact source and installed predecessors');
    }
    const {version:sessionGuardVersion}=ACCOUNT_SESSION_ACTIVITY_GUARD_MIGRATION;
    offVersions.add(sessionGuardVersion);
    if(local.has(sessionGuardVersion)||remote.has(sessionGuardVersion)){
      assert(local.has(sessionGuardVersion)&&remote.has(backupPrivacyVersion)
        &&(remote.has(sessionGuardVersion)||allowPendingAccountSessionActivityGuard),
        'Account session guard requires exact source and installed backup privacy metadata');
    }
    const {version:statisticsShareVersion}=STATISTICS_PREFERENCE_PROFILE_SHARE_MIGRATION;
    offVersions.add(statisticsShareVersion);
    if(local.has(statisticsShareVersion)||remote.has(statisticsShareVersion)){
      assert(local.has(statisticsShareVersion)&&remote.has(sessionGuardVersion)
        &&(remote.has(statisticsShareVersion)||allowPendingStatisticsPreferenceProfileShare),
        'Statistics preference profile SHARE requires exact source and installed account session guard');
    }
    const {version:automaticAdmissionVersion}=ACCOUNT_AUTOMATIC_ADMISSION_MIGRATION;
    offVersions.add(automaticAdmissionVersion);
    if(local.has(automaticAdmissionVersion)||remote.has(automaticAdmissionVersion)){
      assert(local.has(automaticAdmissionVersion)&&remote.has(statisticsShareVersion)
        &&(remote.has(automaticAdmissionVersion)||allowPendingAutomaticAdmission),
        'Automatic account admission requires exact source and installed SQL92');
    }
  }
  if(profile===ASSISTANT_AFTER599_ROWS){
    for(const row of ACCOUNT_INACTIVITY_OFF_APP_MIGRATIONS)offVersions.add(row.version);
    const [notice,capture]=ACCOUNT_INACTIVITY_OFF_APP_MIGRATIONS;
    if(currentNativeActivityReceiptSourceContext()!==null){
      const receipt=ACCOUNT_NATIVE_RECEIPT_APP_MIGRATION;offVersions.add(receipt.version);
      assert(!remote.has(receipt.version)||(remote.has(notice.version)&&remote.has(capture.version)&&local.has(receipt.version)),
        'Receipt requires both installed OFF predecessors and its exact local source');
    }
    assert(!remote.has(capture.version)||remote.has(notice.version),'Native capture requires its exact prior notice append');
    for(const row of ACCOUNT_INACTIVITY_OFF_APP_MIGRATIONS)if(remote.has(row.version))assert(local.has(row.version),'Applied OFF app requires its actual source');
  }
  for(const {version}of required){assert(local.has(version),'Missing exact assistant later-H0 source');
    if(version!==next.version)assert(remote.has(version),'Missing genuine installed assistant predecessor');}
  for(const versions of [local,remote])for(const version of versions)
    assert(allowed.has(version)||offVersions.has(version)||migrationChronologicalKey(version)<migrationChronologicalKey(required[0].version),
      'Unknown post-cutover assistant later-H0 migration');
  const latest=[...remote].filter(version=>!offVersions.has(version))
    .sort((a,b)=>migrationChronologicalKey(a)<migrationChronologicalKey(b)?-1:1).at(-1);
  assert.equal(latest,remote.has(next.version)?next.version:(profile.latestBefore??profile.before.version));
  return {required,local,remote};
}
export function assertAssistantLaterH0MigrationsApplied(migrationListText){
  const {required,local,remote}=assistantLaterH0Rows(migrationListText);
  assert(remote.has(required.at(-1).version),'Native continuity requires its installed exact source');
  assert.deepEqual([...local].filter(version=>!remote.has(version)),[]);
  return Object.freeze({appliedVersions:Object.freeze(required.map(row=>row.version))});
}
export async function assertAssistantLaterH0MigrationPlan({migrationListText,dryRunText,migrationsDirectory=MIGRATIONS_DIRECTORY}={}){
  requireAssistantLaterH0Output();
  const {required,local,remote}=assistantLaterH0Rows(migrationListText);
  await readAssistantLaterH0CanonicalSource({migrationsDirectory});
  await inspectMigrationSources({migrationsDirectory,sourcePhase:'assistant-later-h0'});
  const next=required.at(-1),pending=[...local].filter(version=>!remote.has(version));
  assert.deepEqual(pending,remote.has(next.version)?[]:[next.version],'Only the exact assistant later-H0 phase may be pending');
  assert.deepEqual(parseSupabaseDryRunMigrationFilenames(dryRunText),pending.length?[next.filename]:[]);
  return Object.freeze({pendingVersions:Object.freeze(pending),
    alreadyAppliedVersions:Object.freeze(required.filter(row=>remote.has(row.version)).map(row=>row.version))});
}
export function assertAssistantPublic587SuccessorMigrationsApplied(migrationListText){
  const {required,local,remote}=fixedAssistantRows(migrationListText,PUBLIC587_SUCCESSOR_ROWS);
  assert(remote.has(required.at(-1).version),'Public587 successor requires its installed exact source');
  assert.deepEqual([...local].filter(version=>!remote.has(version)),[]);
  return Object.freeze({appliedVersions:Object.freeze(required.map(row=>row.version))});
}
export async function assertAssistantPublic587SuccessorMigrationPlan({migrationListText,dryRunText,migrationsDirectory=MIGRATIONS_DIRECTORY}={}){
  requireAssistantPublic587SuccessorOutput();
  const {required,local,remote}=fixedAssistantRows(migrationListText,PUBLIC587_SUCCESSOR_ROWS);
  await readAssistantPublic587SuccessorCanonicalSource({migrationsDirectory});
  await inspectMigrationSources({migrationsDirectory,sourcePhase:'assistant-public587-successor'});
  const next=required.at(-1),pending=[...local].filter(version=>!remote.has(version));
  assert.deepEqual(pending,remote.has(next.version)?[]:[next.version],'Only the exact public587 successor may be pending');
  assert.deepEqual(parseSupabaseDryRunMigrationFilenames(dryRunText),pending.length?[next.filename]:[]);
  return Object.freeze({pendingVersions:Object.freeze(pending),
    alreadyAppliedVersions:Object.freeze(required.filter(row=>remote.has(row.version)).map(row=>row.version))});
}
export function assertAssistantPublic588SuccessorMigrationsApplied(migrationListText){
  const {required,local,remote}=fixedAssistantRows(migrationListText,PUBLIC588_SUCCESSOR_ROWS);
  assert(remote.has(required.at(-1).version),'Public588 successor requires its installed exact source');
  assert.deepEqual([...local].filter(version=>!remote.has(version)),[]);
  return Object.freeze({appliedVersions:Object.freeze(required.map(row=>row.version))});
}
export async function assertAssistantPublic588SuccessorMigrationPlan({migrationListText,dryRunText,migrationsDirectory=MIGRATIONS_DIRECTORY}={}){
  requireAssistantPublic588SuccessorOutput();
  const {required,local,remote}=fixedAssistantRows(migrationListText,PUBLIC588_SUCCESSOR_ROWS);
  await readAssistantPublic588SuccessorCanonicalSource({migrationsDirectory});
  await inspectMigrationSources({migrationsDirectory,sourcePhase:'assistant-public588-successor'});
  const next=required.at(-1),pending=[...local].filter(version=>!remote.has(version));
  assert.deepEqual(pending,remote.has(next.version)?[]:[next.version],'Only the exact public588 successor may be pending');
  assert.deepEqual(parseSupabaseDryRunMigrationFilenames(dryRunText),pending.length?[next.filename]:[]);
  return Object.freeze({pendingVersions:Object.freeze(pending),
    alreadyAppliedVersions:Object.freeze(required.filter(row=>remote.has(row.version)).map(row=>row.version))});
}
export function assertAssistantPublic590SuccessorMigrationsApplied(migrationListText){
  const {required,local,remote}=fixedAssistantRows(migrationListText,PUBLIC590_SUCCESSOR_ROWS);
  assert(remote.has(required.at(-1).version),'Public590 successor requires its installed exact source');
  assert.deepEqual([...local].filter(version=>!remote.has(version)),[]);
  return Object.freeze({appliedVersions:Object.freeze(required.map(row=>row.version))});
}

export function assertAssistantPublic591SuccessorMigrationsApplied(migrationListText){
  const {required,local,remote}=fixedAssistantRows(migrationListText,PUBLIC591_SUCCESSOR_ROWS);
  assert(remote.has(required.at(-1).version),'Public591 successor requires its installed exact source');
  assert.deepEqual([...local].filter(version=>!remote.has(version)),[]);
  return Object.freeze({appliedVersions:Object.freeze(required.map(row=>row.version))});
}
export async function assertAssistantPublic590SuccessorMigrationPlan({migrationListText,dryRunText,migrationsDirectory=MIGRATIONS_DIRECTORY}={}){
  requireAssistantPublic590SuccessorOutput();
  const {required,local,remote}=fixedAssistantRows(migrationListText,PUBLIC590_SUCCESSOR_ROWS);
  await readAssistantPublic590SuccessorCanonicalSource({migrationsDirectory});
  await inspectMigrationSources({migrationsDirectory,sourcePhase:'assistant-public590-successor'});
  const next=required.at(-1),pending=[...local].filter(version=>!remote.has(version));
  assert.deepEqual(pending,remote.has(next.version)?[]:[next.version],'Only the exact public590 successor may be pending');
  assert.deepEqual(parseSupabaseDryRunMigrationFilenames(dryRunText),pending.length?[next.filename]:[]);
  return Object.freeze({pendingVersions:Object.freeze(pending),
    alreadyAppliedVersions:Object.freeze(required.filter(row=>remote.has(row.version)).map(row=>row.version))});
}

export async function assertAssistantPublic591SuccessorMigrationPlan({migrationListText,dryRunText,migrationsDirectory=MIGRATIONS_DIRECTORY}={}){
  requireAssistantPublic591SuccessorOutput();
  const {required,local,remote}=fixedAssistantRows(migrationListText,PUBLIC591_SUCCESSOR_ROWS);
  await readAssistantPublic591SuccessorCanonicalSource({migrationsDirectory});
  await inspectMigrationSources({migrationsDirectory,sourcePhase:'assistant-public590-successor'});
  const next=required.at(-1),pending=[...local].filter(version=>!remote.has(version));
  assert.deepEqual(pending,remote.has(next.version)?[]:[next.version],'Only the exact public590 successor may be pending');
  assert.deepEqual(parseSupabaseDryRunMigrationFilenames(dryRunText),pending.length?[next.filename]:[]);
  return Object.freeze({pendingVersions:Object.freeze(pending),
    alreadyAppliedVersions:Object.freeze(required.filter(row=>remote.has(row.version)).map(row=>row.version))});
}
export function assertInstalled593Original591MigrationsApplied(migrationListText){
  const {required,local,remote}=fixedAssistantRows(migrationListText,INSTALLED593_ORIGINAL591_ROWS);
  assert(remote.has(required.at(-1).version),'Den præcise nye efterfølger skal være installeret');
  assert.deepEqual([...local].filter(version=>!remote.has(version)),[]);
  return Object.freeze({appliedVersions:Object.freeze(required.map(row=>row.version))});
}
export async function assertInstalled593Original591MigrationPlan({migrationListText,dryRunText,migrationsDirectory=MIGRATIONS_DIRECTORY}={}){
  requireInstalled593Original591Output();
  const {required,local,remote}=fixedAssistantRows(migrationListText,INSTALLED593_ORIGINAL591_ROWS);
  await readInstalled593Original591CanonicalSource({migrationsDirectory});
  await inspectMigrationSources({migrationsDirectory,sourcePhase:'assistant-public591-successor'});
  const next=required.at(-1),pending=[...local].filter(version=>!remote.has(version));
  assert.deepEqual(pending,remote.has(next.version)?[]:[next.version],'Kun ny efterfølger efter faktisk installeret593');
  assert.deepEqual(parseSupabaseDryRunMigrationFilenames(dryRunText),pending.length?[next.filename]:[]);
  return Object.freeze({pendingVersions:Object.freeze(pending),alreadyAppliedVersions:Object.freeze(required.filter(row=>remote.has(row.version)).map(row=>row.version))});
}
export function assertScalar597LaterH0MigrationsApplied(migrationListText){
  const {required,local,remote}=fixedAssistantRows(migrationListText,SCALAR597_LATER_H0_ROWS);
  assert(remote.has(required.at(-1).version),'Exact scalar597 later-H0 successor must be installed');
  assert.deepEqual([...local].filter(version=>!remote.has(version)),[]);
  return Object.freeze({appliedVersions:Object.freeze(required.map(row=>row.version))});
}
export async function assertScalar597LaterH0MigrationPlan({migrationListText,dryRunText,migrationsDirectory=MIGRATIONS_DIRECTORY}={}){
  requireScalar597LaterH0Output();
  const {required,local,remote}=fixedAssistantRows(migrationListText,SCALAR597_LATER_H0_ROWS);
  await inspectMigrationSources({migrationsDirectory,sourcePhase:'scalar597-later-h0-original594-successor'});
  const next=required.at(-1),pending=[...local].filter(version=>!remote.has(version));
  assert.deepEqual(pending,remote.has(next.version)?[]:[next.version],'Only the one scalar597 migration may follow installed 594');
  assert.deepEqual(parseSupabaseDryRunMigrationFilenames(dryRunText),pending.length?[next.filename]:[]);
  return Object.freeze({pendingVersions:Object.freeze(pending),
    alreadyAppliedVersions:Object.freeze(required.filter(row=>remote.has(row.version)).map(row=>row.version))});
}
export function assertAssistantAfter597MigrationsApplied(migrationListText){
  requireAssistantAfter597Output();
  const{required,local,remote}=fixedAssistantRows(migrationListText,ASSISTANT_AFTER597_ROWS);
  assert(remote.has(required.at(-1).version),'Den præcise assistentmigration efter597 skal være installeret');
  assert.deepEqual([...local].filter(version=>!remote.has(version)),[]);
  return Object.freeze({appliedVersions:Object.freeze(required.map(row=>row.version))});
}
export async function assertAssistantAfter597MigrationPlan(options){
  requireAssistantAfter597Output(); // Før argumentlæsning, filer eller anden familie.
  assert(arguments.length<=1);
  const{migrationListText,dryRunText,migrationsDirectory=MIGRATIONS_DIRECTORY}=options??{};
  const{required,local,remote}=fixedAssistantRows(migrationListText,ASSISTANT_AFTER597_ROWS);
  await readAssistantAfter597CanonicalSource({migrationsDirectory});
  await inspectMigrationSources({migrationsDirectory,sourcePhase:'assistant-mixed-after597-successor'});
  const next=required.at(-1),pending=[...local].filter(version=>!remote.has(version));
  assert.deepEqual(pending,remote.has(next.version)?[]:[next.version],
    'Kun den ene præcise assistentmigration må følge den installerede597');
  assert.deepEqual(parseSupabaseDryRunMigrationFilenames(dryRunText),pending.length?[next.filename]:[]);
  return Object.freeze({pendingVersions:Object.freeze(pending),
    alreadyAppliedVersions:Object.freeze(required.filter(row=>remote.has(row.version)).map(row=>row.version))});
}
export async function prepareAssistantAfter597CutoverWorkdir(options){
  requireAssistantAfter597Output();assert.equal(arguments.length,1);
  assert(options&&Object.getPrototypeOf(options)===Object.prototype);assert.deepEqual(Object.keys(options),['workdir']);
  await readAssistantAfter597CanonicalSource();
  const prepared=await prepareTemporarySupabaseCutoverWorkdir({workdir:options.workdir,
    includeStatisticsPreferenceRevisionSource:true,sourcePhase:'assistant-mixed-after597-successor'});
  await readAssistantAfter597CanonicalSource({migrationsDirectory:prepared.migrationsDirectory});
  return prepared;
}
export async function hydrateAssistantAfter597RemoteMigrationHistory(options){
  requireAssistantAfter597Output();assert.equal(arguments.length,1);
  assert(options&&Object.getPrototypeOf(options)===Object.prototype);
  assert.deepEqual(Object.keys(options).sort(),['migrationListText','workdir']);
  fixedAssistantRows(options.migrationListText,ASSISTANT_AFTER597_ROWS);
  const directory=path.join(assertTemporaryCutoverWorkdir(options.workdir),'supabase','migrations');
  await readAssistantAfter597CanonicalSource({migrationsDirectory:directory});
  return hydrateTemporaryRemoteMigrationHistory({...options,sourcePhase:'assistant-mixed-after597-successor'});
}
export function assertAssistantAfter598MigrationsApplied(migrationListText,{allowPendingAccountErasure=false}={}){
  assert.equal(typeof allowPendingAccountErasure,'boolean');
  requireAssistantAfter598Output();
  const{required,local,remote}=fixedAssistantRows(migrationListText,ASSISTANT_AFTER598_ROWS);
  assert(remote.has(required.at(-1).version),'Den præcise assistentmigration efter597 skal være installeret');
  if(remote.has(ACCOUNT_ERASURE_APP_MIGRATION.version))assert(local.has(ACCOUNT_ERASURE_APP_MIGRATION.version),
    'The installed ancillary app migration must retain its actual local source');
  assert.deepEqual([...local].filter(version=>!remote.has(version)
    &&!(allowPendingAccountErasure&&version===ACCOUNT_ERASURE_APP_MIGRATION.version)),[]);
  return Object.freeze({appliedVersions:Object.freeze(required.map(row=>row.version))});
}
export async function assertAssistantAfter598MigrationPlan(options){
  requireAssistantAfter598Output(); // Før argumentlæsning, filer eller anden familie.
  assert(arguments.length<=1);
  const{migrationListText,dryRunText,migrationsDirectory=MIGRATIONS_DIRECTORY}=options??{};
  const{required,local,remote}=fixedAssistantRows(migrationListText,ASSISTANT_AFTER598_ROWS);
  await readAssistantAfter598CanonicalSource({migrationsDirectory});
  await inspectMigrationSources({migrationsDirectory,sourcePhase:'assistant-after598-successor'});
  const next=required.at(-1),pending=[...local].filter(version=>!remote.has(version));
  assert.deepEqual(pending,remote.has(next.version)?[]:[next.version],
    'Kun den ene præcise assistentmigration må følge den installerede598');
  assert.deepEqual(parseSupabaseDryRunMigrationFilenames(dryRunText),pending.length?[next.filename]:[]);
  return Object.freeze({pendingVersions:Object.freeze(pending),
    alreadyAppliedVersions:Object.freeze(required.filter(row=>remote.has(row.version)).map(row=>row.version))});
}
export function assertAssistantAfter599MigrationsApplied(migrationListText){
  requireAssistantAfter599Output();assert.equal(arguments.length,1);
  const{required,local,remote}=fixedAssistantRows(migrationListText,ASSISTANT_AFTER599_ROWS);
  assert(remote.has(required.at(-1).version),'ASSISTANT_AFTER599_PREWRITE_ROUTE_REQUIRED');
  assert.deepEqual([...local].filter(version=>!remote.has(version)),[]);
  return Object.freeze({appliedVersions:Object.freeze(required.map(row=>row.version))});
}
export async function assertAssistantAfter599MigrationPlan(options){
  requireAssistantAfter599Output(); // Før argumentlæsning, filer eller anden familie.
  assert(arguments.length<=1);
  const{migrationListText,dryRunText,migrationsDirectory=MIGRATIONS_DIRECTORY}=options??{};
  const{required,local,remote}=fixedAssistantRows(migrationListText,ASSISTANT_AFTER599_ROWS);
  await readAssistantAfter599CanonicalSource({migrationsDirectory});
  await inspectMigrationSources({migrationsDirectory,sourcePhase:'assistant-after599-successor'});
  const next=required.at(-1),pending=[...local].filter(version=>!remote.has(version));
  assert.deepEqual(pending,remote.has(next.version)?[]:[next.version],
    'Kun den ene præcise assistentmigration må følge den installerede598');
  assert.deepEqual(parseSupabaseDryRunMigrationFilenames(dryRunText),pending.length?[next.filename]:[]);
  return Object.freeze({pendingVersions:Object.freeze(pending),
    alreadyAppliedVersions:Object.freeze(required.filter(row=>remote.has(row.version)).map(row=>row.version))});
}
export function assertAssistantAfter601MigrationsApplied(migrationListText){
  assert.equal(arguments.length,1);
  const {required,local,remote}=fixedAssistantRows(migrationListText,ASSISTANT_AFTER601_ROWS);
  assert(remote.has(required.at(-1).version),'ASSISTANT_AFTER601_PREWRITE_ROUTE_REQUIRED');
  assert.deepEqual([...local].filter(version=>!remote.has(version)),[]);
  return Object.freeze({appliedVersions:Object.freeze(required.map(row=>row.version))});
}
export async function assertAssistantAfter601MigrationPlan(options){
  assert.equal(arguments.length,1);
  const profile=INACTIVE_ASSISTANT_AFTER601_SUCCESSOR;
  profile.requireOutput();
  assert(options&&Object.getPrototypeOf(options)===Object.prototype);
  const {migrationListText,dryRunText,migrationsDirectory=MIGRATIONS_DIRECTORY}=options;
  const {required,local,remote}=fixedAssistantRows(migrationListText,ASSISTANT_AFTER601_ROWS);
  await profile.readCanonicalSource({migrationsDirectory});
  await inspectMigrationSources({migrationsDirectory,sourcePhase:profile.sourcePhase});
  const next=required.at(-1),pending=[...local].filter(version=>!remote.has(version));
  assert.deepEqual(pending,remote.has(next.version)?[]:[next.version],
    'Kun den ene præcise assistentmigration må følge den installerede601');
  assert.deepEqual(parseSupabaseDryRunMigrationFilenames(dryRunText),pending.length?[next.filename]:[]);
  return Object.freeze({pendingVersions:Object.freeze(pending),
    alreadyAppliedVersions:Object.freeze(required.filter(row=>remote.has(row.version)).map(row=>row.version))});
}
export async function assertBalticTemperatureMigrationPlan(options){
  assert.equal(arguments.length,1);
  return assertBalticMigrationPlan(INACTIVE_BALTIC_TEMPERATURE_SUCCESSOR,BALTIC_TEMPERATURE_ROWS,options);
}
export async function assertBalticCurrentMigrationPlan(options){
  assert.equal(arguments.length,1);
  return assertBalticMigrationPlan(INACTIVE_BALTIC_CURRENT_SUCCESSOR,BALTIC_CURRENT_ROWS,options);
}
async function assertBalticMigrationPlan(profile,rows,{migrationListText,dryRunText,migrationsDirectory=MIGRATIONS_DIRECTORY}){
  const {required,local,remote}=fixedAssistantRows(migrationListText,rows);
  const installedPrivacy=[CHECKPOINT_SCALAR_WALK_MIGRATION,...CHECKPOINT_PRIVACY_MIGRATIONS];
  for(const {version} of installedPrivacy)assert(local.has(version)&&remote.has(version),
    'Baltic successor requires the installed checkpoint privacy migrations');
  await profile.readCanonicalSource({migrationsDirectory});
  await inspectMigrationSources({migrationsDirectory,sourcePhase:profile.sourcePhase});
  const next=required.at(-1),pending=[...local].filter(version=>!remote.has(version));
  assert.deepEqual(pending,remote.has(next.version)?[]:[next.version]);
  assert.deepEqual(parseSupabaseDryRunMigrationFilenames(dryRunText),pending.length?[next.filename]:[]);
  return Object.freeze({pendingVersions:Object.freeze(pending),
    alreadyAppliedVersions:Object.freeze(required.filter(row=>remote.has(row.version)).map(row=>row.version))});
}
function assertBalticMigrationsApplied(migrationListText,profile){
  const current=profile===INACTIVE_BALTIC_CURRENT_SUCCESSOR;
  assert(current||profile===INACTIVE_BALTIC_TEMPERATURE_SUCCESSOR);
  const {required,local,remote}=fixedAssistantRows(migrationListText,current?BALTIC_CURRENT_ROWS:BALTIC_TEMPERATURE_ROWS);
  assert(remote.has(required.at(-1).version),current?'BALTIC_CURRENT_PREWRITE_ROUTE_REQUIRED':'BALTIC_TEMPERATURE_PREWRITE_ROUTE_REQUIRED');
  for(const {version} of [CHECKPOINT_SCALAR_WALK_MIGRATION,...CHECKPOINT_PRIVACY_MIGRATIONS]){
    assert(local.has(version)&&remote.has(version),'Installed Baltic successor requires the bounded checkpoint privacy migrations');
  }
  assert.deepEqual([...local].filter(version=>!remote.has(version)),[]);
}
export async function assertTripErasureRecoveryMigrationPlan({migrationListText, dryRunText, migrationsDirectory} = {}) {
  assert(ACTIVE === INACTIVE_ASSISTANT_AFTER601_SUCCESSOR);
  ACTIVE.requireOutput();
  const {required, local, remote} = fixedAssistantRows(migrationListText, ASSISTANT_AFTER601_ROWS, {
    allowPendingTripRecovery:true,
  });
  assert(remote.has(required.at(-1).version), 'Trip recovery requires installed 603');
  const trip = TRIP_ERASURE_RECOVERY_SQL;
  assert(local.has(trip.version), 'Trip recovery plan requires the exact local append');
  assert(typeof migrationsDirectory === 'string' && migrationsDirectory.length > 0);
  const staged = await inspectMigrationSources({migrationsDirectory});
  assert.equal(staged.versionToFilename.get(trip.version), trip.filename, 'Trip recovery SQL missing from the prepared view');
  await readCheckpointScalarWalkSource(migrationsDirectory);
  const pendingVersions = [...local].filter(version => !remote.has(version));
  assert.deepEqual(pendingVersions, remote.has(trip.version) ? [] : [trip.version],
    'Only the exact trip recovery migration may be pending');
  assert.deepEqual(parseSupabaseDryRunMigrationFilenames(dryRunText), pendingVersions.length ? [trip.filename] : []);
  return Object.freeze({pendingVersions:Object.freeze(pendingVersions)});
}
export async function assertAutomaticAccountOffMigrationPlan({migrationListText, dryRunText, migrationsDirectory}) {
  assert(ACTIVE === INACTIVE_ASSISTANT_AFTER601_SUCCESSOR);
  ACTIVE.requireOutput();
  assert(typeof migrationsDirectory === 'string' && migrationsDirectory.length > 0);
  const {local, remote} = fixedAssistantRows(migrationListText, ASSISTANT_AFTER601_ROWS, {
    allowPendingAutomaticOff: true,
  });
  assert(remote.has(TRIP_ERASURE_RECOVERY_SQL.version), 'Automatic account installation requires installed trip recovery');
  const staged = await inspectMigrationSources({migrationsDirectory});
  for (const {version, filename} of ACCOUNT_AUTOMATIC_OFF_MIGRATIONS) {
    assert(local.has(version) && staged.versionToFilename.get(version) === filename,
      'Both exact automatic account migrations must be present in the prepared view');
  }
  const absent = ACCOUNT_AUTOMATIC_OFF_MIGRATIONS.filter(({version}) => !remote.has(version));
  const pendingVersions = [...local].filter(version => !remote.has(version));
  assert.deepEqual(pendingVersions, absent.map(({version}) => version),
    'Only the uninstalled suffix of the automatic account migrations may be pending');
  assert.deepEqual(parseSupabaseDryRunMigrationFilenames(dryRunText), absent.map(({filename}) => filename));
  return Object.freeze({pendingVersions: Object.freeze(pendingVersions)});
}

export async function assertAccountNoticeDeliveryMigrationPlan({migrationListText, dryRunText, migrationsDirectory, expertAddress=false}) {
  assert(typeof expertAddress === 'boolean');
  assert(ACTIVE === INACTIVE_ASSISTANT_AFTER601_SUCCESSOR);
  ACTIVE.requireOutput();
  assert(typeof migrationsDirectory === 'string' && migrationsDirectory.length > 0);
  const {local, remote} = fixedAssistantRows(migrationListText, ASSISTANT_AFTER601_ROWS, {
    allowPendingNoticeDelivery: !expertAddress,
    allowPendingExpertAddress: expertAddress,
  });
  const {version, filename} = expertAddress ? ACCOUNT_ERASURE_EXPERT_ADDRESS_MIGRATION : ACCOUNT_NOTICE_DELIVERY_MIGRATION;
  const staged = await inspectMigrationSources({migrationsDirectory});
  assert(local.has(version) && staged.versionToFilename.get(version) === filename);
  const bounded = CHECKPOINT_BOUNDED_PRIVACY_MIGRATION;
  assert(remote.has(bounded.version) && staged.versionToFilename.get(bounded.version) === bounded.filename,
    'Account notice delivery requires the exact installed bounded checkpoint privacy source');
  const pendingVersions = remote.has(version) ? [] : [version];
  assert.deepEqual([...local].filter(item => !remote.has(item)), pendingVersions,
    'Only the selected exact account migration may be pending');
  assert.deepEqual(parseSupabaseDryRunMigrationFilenames(dryRunText), pendingVersions.length ? [filename] : []);
  return Object.freeze({pendingVersions:Object.freeze(pendingVersions)});
}

export async function assertBackupAdminPrivacyMigrationPlan({migrationListText,dryRunText,migrationsDirectory}){
  assert(ACTIVE===INACTIVE_ASSISTANT_AFTER601_SUCCESSOR);
  ACTIVE.requireOutput();
  const {local,remote}=fixedAssistantRows(migrationListText,ASSISTANT_AFTER601_ROWS,{
    allowPendingBackupAdminPrivacy:true,
  });
  const {version,filename}=BACKUP_ADMIN_PRIVACY_MIGRATION;
  const staged=await inspectMigrationSources({migrationsDirectory});
  const predecessor=ACCOUNT_ERASURE_EXPERT_ADDRESS_MIGRATION;
  assert(local.has(version)&&staged.versionToFilename.get(version)===filename);
  assert(remote.has(predecessor.version)&&staged.versionToFilename.get(predecessor.version)===predecessor.filename);
  const pendingVersions=remote.has(version)?[]:[version];
  assert.deepEqual([...local].filter(item=>!remote.has(item)),pendingVersions);
  assert.deepEqual(parseSupabaseDryRunMigrationFilenames(dryRunText),pendingVersions.length?[filename]:[]);
  return Object.freeze({pendingVersions:Object.freeze(pendingVersions)});
}

export async function assertAccountSessionActivityGuardMigrationPlan({migrationListText,dryRunText,migrationsDirectory}){
  assert(ACTIVE===INACTIVE_ASSISTANT_AFTER601_SUCCESSOR);
  ACTIVE.requireOutput();
  const {local,remote}=fixedAssistantRows(migrationListText,ASSISTANT_AFTER601_ROWS,{
    allowPendingAccountSessionActivityGuard:true,
  });
  const {version,filename}=ACCOUNT_SESSION_ACTIVITY_GUARD_MIGRATION;
  const staged=await inspectMigrationSources({migrationsDirectory});
  const predecessor=BACKUP_ADMIN_PRIVACY_MIGRATION;
  assert(local.has(version)&&staged.versionToFilename.get(version)===filename);
  assert(remote.has(predecessor.version)&&staged.versionToFilename.get(predecessor.version)===predecessor.filename);
  const pendingVersions=remote.has(version)?[]:[version];
  assert.deepEqual([...local].filter(item=>!remote.has(item)),pendingVersions);
  assert.deepEqual(parseSupabaseDryRunMigrationFilenames(dryRunText),pendingVersions.length?[filename]:[]);
  return Object.freeze({pendingVersions:Object.freeze(pendingVersions)});
}

export async function assertStatisticsPreferenceProfileShareMigrationPlan({migrationListText,dryRunText,migrationsDirectory}){
  assert(ACTIVE===INACTIVE_ASSISTANT_AFTER601_SUCCESSOR);
  ACTIVE.requireOutput();
  const {local,remote}=fixedAssistantRows(migrationListText,ASSISTANT_AFTER601_ROWS,{
    allowPendingStatisticsPreferenceProfileShare:true,
  });
  const {version,filename}=STATISTICS_PREFERENCE_PROFILE_SHARE_MIGRATION;
  const staged=await inspectMigrationSources({migrationsDirectory});
  assert(local.has(version)&&staged.versionToFilename.get(version)===filename);
  assert(remote.has(ACCOUNT_SESSION_ACTIVITY_GUARD_MIGRATION.version)
    &&staged.versionToFilename.get(ACCOUNT_SESSION_ACTIVITY_GUARD_MIGRATION.version)===ACCOUNT_SESSION_ACTIVITY_GUARD_MIGRATION.filename);
  const pendingVersions=remote.has(version)?[]:[version];
  assert.deepEqual([...local].filter(item=>!remote.has(item)),pendingVersions);
  assert.deepEqual(parseSupabaseDryRunMigrationFilenames(dryRunText),pendingVersions.length?[filename]:[]);
  return Object.freeze({pendingVersions:Object.freeze(pendingVersions)});
}

export async function assertAutomaticAdmissionMigrationPlan({migrationListText,dryRunText,migrationsDirectory}){
  assert(ACTIVE===INACTIVE_ASSISTANT_AFTER601_SUCCESSOR);
  ACTIVE.requireOutput();
  const {local,remote}=fixedAssistantRows(migrationListText,ASSISTANT_AFTER601_ROWS,{allowPendingAutomaticAdmission:true});
  const {version,filename}=ACCOUNT_AUTOMATIC_ADMISSION_MIGRATION;
  const staged=await inspectMigrationSources({migrationsDirectory});
  assert(local.has(version)&&staged.versionToFilename.get(version)===filename);
  const previous=STATISTICS_PREFERENCE_PROFILE_SHARE_MIGRATION;
  assert(remote.has(previous.version)&&staged.versionToFilename.get(previous.version)===previous.filename);
  const pendingVersions=remote.has(version)?[]:[version];
  assert.deepEqual([...local].filter(item=>!remote.has(item)),pendingVersions);
  assert.deepEqual(parseSupabaseDryRunMigrationFilenames(dryRunText),pendingVersions.length?[filename]:[]);
  return Object.freeze({pendingVersions:Object.freeze(pendingVersions)});
}

export async function prepareAssistantAfter598CutoverWorkdir(options){
  requireAssistantAfter598Output();assert.equal(arguments.length,1);
  assert(options&&Object.getPrototypeOf(options)===Object.prototype);assert.deepEqual(Object.keys(options),['workdir']);
  await readAssistantAfter598CanonicalSource();
  const prepared=await prepareTemporarySupabaseCutoverWorkdir({workdir:options.workdir,
    includeStatisticsPreferenceRevisionSource:true,sourcePhase:'assistant-after598-successor'});
  await readAssistantAfter598CanonicalSource({migrationsDirectory:prepared.migrationsDirectory});
  return prepared;
}
export async function prepareAssistantAfter599CutoverWorkdir(options){
  requireAssistantAfter599Output();assert.equal(arguments.length,1);
  assert(options&&Object.getPrototypeOf(options)===Object.prototype);assert.deepEqual(Object.keys(options),['workdir']);
  await readAssistantAfter599CanonicalSource();
  const prepared=await prepareTemporarySupabaseCutoverWorkdir({workdir:options.workdir,
    includeStatisticsPreferenceRevisionSource:true,sourcePhase:'assistant-after599-successor'});
  await readAssistantAfter599CanonicalSource({migrationsDirectory:prepared.migrationsDirectory});
  return prepared;
}
export async function hydrateAssistantAfter598RemoteMigrationHistory(options){
  requireAssistantAfter598Output();assert.equal(arguments.length,1);
  assert(options&&Object.getPrototypeOf(options)===Object.prototype);
  assert.deepEqual(Object.keys(options).sort(),['migrationListText','workdir']);
  fixedAssistantRows(options.migrationListText,ASSISTANT_AFTER598_ROWS);
  const directory=path.join(assertTemporaryCutoverWorkdir(options.workdir),'supabase','migrations');
  await readAssistantAfter598CanonicalSource({migrationsDirectory:directory});
  return hydrateTemporaryRemoteMigrationHistory({...options,sourcePhase:'assistant-after598-successor'});
}
export async function hydrateAssistantAfter599RemoteMigrationHistory(options){
  requireAssistantAfter599Output();assert.equal(arguments.length,1);
  assert(options&&Object.getPrototypeOf(options)===Object.prototype);
  assert.deepEqual(Object.keys(options).sort(),['migrationListText','workdir']);
  fixedAssistantRows(options.migrationListText,ASSISTANT_AFTER599_ROWS);
  const directory=path.join(assertTemporaryCutoverWorkdir(options.workdir),'supabase','migrations');
  await readAssistantAfter599CanonicalSource({migrationsDirectory:directory});
  return hydrateTemporaryRemoteMigrationHistory({...options,sourcePhase:'assistant-after599-successor'});
}
export async function prepareAssistantLaterH0CutoverWorkdir({workdir}={}){
  requireAssistantLaterH0Output();await readAssistantLaterH0CanonicalSource();
  const prepared=await prepareTemporarySupabaseCutoverWorkdir({workdir,includeStatisticsPreferenceRevisionSource:true,
    sourcePhase:'assistant-later-h0'});
  const staged=await fs.readdir(prepared.migrationsDirectory);
  for(const version of ['20261014140000','20261015030000','20261016030000'])
    assert(!staged.some(filename=>filename.startsWith(version+'_')));
  await readAssistantLaterH0CanonicalSource({migrationsDirectory:prepared.migrationsDirectory});return prepared;
}
export async function hydrateAssistantLaterH0RemoteMigrationHistory(options){
  requireAssistantLaterH0Output();
  const directory=path.join(assertTemporaryCutoverWorkdir(options.workdir),'supabase','migrations');
  assistantLaterH0Rows(options.migrationListText);
  await readAssistantLaterH0CanonicalSource({migrationsDirectory:directory});
  return hydrateTemporaryRemoteMigrationHistory({...options,sourcePhase:'assistant-later-h0'});
}

export const ASSISTANT_BINDING_HEADERS = Object.freeze({
  modelId: 'x-ravradar-model-id',
  stateSchemaVersion: 'x-ravradar-model-state-version',
  modelContractSha256: 'x-ravradar-model-contract-sha256',
  modelBundleSha256: 'x-ravradar-model-bundle-sha256',
  knowledgeSchema: 'x-ravradar-assistant-knowledge-schema',
  knowledgeSha256: 'x-ravradar-assistant-knowledge-sha256',
});

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function normaliseTripBindingPolicyDefinition(value) {
  return String(value ?? '').replace(/\r\n?/g, '\n').trim();
}

export async function expectedTripBindingPolicy({ migrationsDirectory = MIGRATIONS_DIRECTORY, sourcePhase = DEFAULT_CUTOVER_SOURCE_PHASE } = {}) {
  const { canonicalSource: migration } = await canonicalForSourcePhase(sourcePhase,migrationsDirectory);
  return tripBindingPolicyFromCanonicalSource(migration);
}

// Pure renderer shared by the fixed source issuer and normal readback. A
// caller-provided string is data only; it cannot install/admit a source.
export function tripBindingPolicyFromCanonicalSource(migration) {
  assert.equal(typeof migration,'string');
  const scoreQualityMatch = migration.match(
    /create or replace function public\.ravradar_trip_v3_score_quality_allowed\([\s\S]*?\)\s*returns boolean[\s\S]*?as \$\$([\s\S]*?)\$\$;/i,
  );
  const truthMatch = migration.match(
    /create or replace function public\.ravradar_trip_v3_calibration_truth_allowed\([\s\S]*?\)\s*returns boolean[\s\S]*?as \$\$([\s\S]*?)\$\$;/i,
  );
  const bindingMatch = migration.match(
    /create or replace function public\.ravradar_trip_v3_binding_allowed\([\s\S]*?\)\s*returns boolean[\s\S]*?as \$\$([\s\S]*?)\$\$;/i,
  );
  assert.ok(scoreQualityMatch?.[1] && truthMatch?.[1] && bindingMatch?.[1],
    'trip score-quality/truth/binding policy definition is missing from the migration');
  const definition = `${normaliseTripBindingPolicyDefinition(scoreQualityMatch[1])}\n-- calibration-truth-function --\n${normaliseTripBindingPolicyDefinition(truthMatch[1])}\n-- binding-function --\n${normaliseTripBindingPolicyDefinition(bindingMatch[1])}`;
  return Object.freeze({
    id: TRIP_BINDING_POLICY_ID,
    sha256: sha256(definition),
    definition,
  });
}

function sqlFunctionBody(source, functionName, label) {
  const escaped = functionName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = source.match(new RegExp(
    `create or replace function ${escaped}\\([\\s\\S]*?\\)\\s*returns [\\s\\S]*?as \\$\\$([\\s\\S]*?)\\$\\$;`,
    'i',
  ));
  assert.ok(match && match[1], `${label} definition is missing from the migration`);
  return normaliseTripBindingPolicyDefinition(match[1]);
}

export async function expectedCheckpointCasContract({
  migrationsDirectory = MIGRATIONS_DIRECTORY, sourcePhase = DEFAULT_CUTOVER_SOURCE_PHASE,
} = {}) {
  // Exact reviewed successor, including independent fixed-I71 originals.
  // Historical220/230 bytes and the legacy returned migration ID stay intact.
  const { canonicalSource: migration } = await canonicalForSourcePhase(sourcePhase,migrationsDirectory);
  return checkpointCasContractFromCanonicalSource(migration,{sourcePhase});
}

async function readCheckpointPrivacySource(migrationsDirectory, migration, description) {
  const file = path.join(migrationsDirectory, migration.filename);
  const stat = await fs.lstat(file);
  assert(stat.isFile() && !stat.isSymbolicLink() && stat.size > 0 && stat.size <= 16_384,
    description + ' migration must be a bounded regular file');
  const bytes = await fs.readFile(file);
  assert.equal(bytes.length, stat.size);
  const sql = new TextDecoder('utf-8', {fatal: true}).decode(bytes).replaceAll('\r\n', '\n');
  assert.equal(sha256(sql), migration.sha256, description + ' migration source changed');
  return sql;
}

export async function readCheckpointScalarWalkSource(migrationsDirectory = MIGRATIONS_DIRECTORY) {
  return readCheckpointPrivacySource(migrationsDirectory, CHECKPOINT_SCALAR_WALK_MIGRATION, 'Checkpoint scalar-walk');
}

export async function readCheckpointDistinctPrivacySource(migrationsDirectory = MIGRATIONS_DIRECTORY) {
  return readCheckpointPrivacySource(migrationsDirectory, CHECKPOINT_DISTINCT_PRIVACY_MIGRATION, 'Checkpoint distinct privacy');
}

export async function readCheckpointBoundedPrivacySource(migrationsDirectory = MIGRATIONS_DIRECTORY) {
  return readCheckpointPrivacySource(migrationsDirectory, CHECKPOINT_BOUNDED_PRIVACY_MIGRATION, 'Checkpoint bounded privacy');
}

export async function latestCheckpointPrivacyMigration(migrationsDirectory = MIGRATIONS_DIRECTORY) {
  try {
    await fs.lstat(path.join(migrationsDirectory, CHECKPOINT_BOUNDED_PRIVACY_MIGRATION.filename));
    return CHECKPOINT_BOUNDED_PRIVACY_MIGRATION;
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return CHECKPOINT_DISTINCT_PRIVACY_MIGRATION;
  }
}

async function readTripErasureRecoverySql(migrationsDirectory) {
  const migration = TRIP_ERASURE_RECOVERY_SQL;
  const file = path.join(migrationsDirectory, migration.filename);
  const stat = await fs.lstat(file);
  assert(stat.isFile() && !stat.isSymbolicLink() && stat.size > 0 && stat.size <= 16_384,
    'Trip recovery migration must be a bounded regular file');
  const bytes = await fs.readFile(file);
  assert.equal(bytes.length, stat.size);
  const sql = new TextDecoder('utf-8', {fatal: true}).decode(bytes).replaceAll('\r\n', '\n');
  assert.equal(sha256(sql), migration.sha256, 'Trip recovery migration source changed');
  return sql;
}

export async function expectedCheckpointScalarWalkContract({
  migrationsDirectory = MIGRATIONS_DIRECTORY,
} = {}) {
  const sql = await readCheckpointScalarWalkSource(migrationsDirectory);
  const predecessor = await expectedCheckpointCasContract({
    migrationsDirectory, sourcePhase: 'assistant-after601-successor',
  });
  return replaceCheckpointPrivacyContract(predecessor, sql,
    '7efd040c084a2d99c6ceb1b12d431374196ec151a86950a3b9ba5e7ea0d1c4d7');
}

export async function expectedCheckpointDistinctPrivacyContract({
  migrationsDirectory = MIGRATIONS_DIRECTORY,
} = {}) {
  const sql = await readCheckpointDistinctPrivacySource(migrationsDirectory);
  const predecessor = await expectedCheckpointScalarWalkContract({migrationsDirectory});
  return replaceCheckpointPrivacyContract(predecessor, sql,
    '2aff2a4bf3ac0b29eeffeccdd96dfaaf1e1597c28adf257c1b74fee0b1d04258');
}

export async function expectedCheckpointBoundedPrivacyContract({
  migrationsDirectory = MIGRATIONS_DIRECTORY,
} = {}) {
  return boundedPrivacyContract(await expectedCheckpointDistinctPrivacyContract({migrationsDirectory}), migrationsDirectory);
}

export async function readBounded603CanonicalSource(){
  assert.equal(arguments.length,0);
  const [issued,privacy,payload,expected]=await Promise.all([
    INACTIVE_ASSISTANT_AFTER601_SUCCESSOR.readCanonicalSource(),readCheckpointDistinctPrivacySource(),
    readCheckpointBoundedPrivacySource(),expectedCheckpointBoundedPrivacyContract(),
  ]);
  let canonicalSource=issued.canonicalSource;
  for(const [suffix,sql] of [['has_forbidden_key',privacy],['payload_valid',payload]]){
    const name='ravradar_ravscore_checkpoint_'+suffix;
    const original=nativeOriginalContinuityDefinition(canonicalSource,name);
    assert.equal(canonicalSource.split(original).length,2);
    canonicalSource=canonicalSource.replace(original,()=>nativeOriginalContinuityDefinition(sql,name));
  }
  assert.deepEqual(checkpointCasContractFromCanonicalSource(canonicalSource,{sourcePhase:'assistant-after601-successor'}),expected);
  return Object.freeze({...issued,canonicalSource});
}

async function boundedPrivacyContract(predecessor, migrationsDirectory) {
  const sql = await readCheckpointBoundedPrivacySource(migrationsDirectory);
  const replacement = sql.match(
    /create or replace function public\.ravradar_ravscore_checkpoint_payload_valid\(\s*p_payload jsonb,\s*p_target_reference timestamptz\s*\)[\s\S]*?\bas \$\$([\s\S]*?)\$\$;/i,
  );
  assert(replacement, 'Checkpoint bounded privacy migration must replace the exact payload validator');
  return replaceCheckpointContractBody(predecessor, 'payload-validator', replacement[1],
    'e80476fb1b98daf5151c9e9a55ba556d8b89b7ba34e031563016c88577a8664f');
}

function replaceCheckpointPrivacyContract(predecessor, sql, predecessorBodySha256) {
  const replacement = sql.match(
    /create or replace function public\.ravradar_ravscore_checkpoint_has_forbidden_key\(\s*p_value jsonb\s*\)[\s\S]*?\bas \$\$([\s\S]*?)\$\$;/i,
  );
  assert(replacement, 'Checkpoint privacy migration must replace the exact privacy function');
  return replaceCheckpointContractBody(predecessor, 'forbidden-key-validator', replacement[1], predecessorBodySha256);
}

function replaceCheckpointContractBody({id, definition}, name, body, predecessorBodySha256) {
  const marker = '\n-- ' + name + ' --\n';
  const start = definition.indexOf(marker) + marker.length;
  const end = definition.indexOf('\n-- ', start);
  assert(start >= marker.length && end > start, 'Issued checkpoint privacy definition is missing');
  assert.equal(sha256(definition.slice(start, end)), predecessorBodySha256);
  const updated = definition.slice(0, start) + body.trim() + definition.slice(end);
  return Object.freeze({id, definition: updated, sha256: sha256(updated)});
}

export function checkpointCasContractFromCanonicalSource(migration,{sourcePhase=DEFAULT_CUTOVER_SOURCE_PHASE}={}) {
  assert.equal(typeof migration,'string');
  if(sourcePhase===INACTIVE_BALTIC_CURRENT_SUCCESSOR.sourcePhase)return balticCurrentCheckpointContractFromBase(migration,
    checkpointCasContractFromCanonicalSource(migration,{sourcePhase:'native-original-continuity'}));
  if(sourcePhase===INACTIVE_BALTIC_TEMPERATURE_SUCCESSOR.sourcePhase)return balticTemperatureCheckpointContractFromBase(migration,
    checkpointCasContractFromCanonicalSource(migration,{sourcePhase:'native-original-continuity'}));
  assert(['native0600','current-memory-warmup','established-native-current-origin','last-mile-enclosure','account-statistics-assistant','native-original-continuity','assistant-later-h0','assistant-public587-successor','assistant-public588-successor','assistant-public590-successor','assistant-public591-successor','assistant-installed593-origin591-successor','scalar597-later-h0-original594-successor','assistant-mixed-after597-successor','assistant-after598-successor','assistant-after599-successor','assistant-after601-successor'].includes(sourcePhase));
  if(sourcePhase==='assistant-after601-successor')return assistantAfter601CheckpointContractFromBase(migration,
    checkpointCasContractFromCanonicalSource(migration,{sourcePhase:'native-original-continuity'}));
  if(sourcePhase==='assistant-after599-successor')return assistantAfter599CheckpointContractFromBase(migration,
    checkpointCasContractFromCanonicalSource(migration,{sourcePhase:'native-original-continuity'}));
  if(sourcePhase==='assistant-after598-successor')return assistantAfter598CheckpointContractFromBase(migration,
    checkpointCasContractFromCanonicalSource(migration,{sourcePhase:'native-original-continuity'}));
  if(sourcePhase==='assistant-mixed-after597-successor')return assistantAfter597CheckpointContractFromBase(migration,
    checkpointCasContractFromCanonicalSource(migration,{sourcePhase:'native-original-continuity'}));
  if(sourcePhase==='scalar597-later-h0-original594-successor')return scalar597LaterH0CheckpointContractFromBase(migration,
    checkpointCasContractFromCanonicalSource(migration,{sourcePhase:'native-original-continuity'}));
  if(sourcePhase==='assistant-installed593-origin591-successor')return assistantPublic591SuccessorCheckpointContractFromBase(migration,
    checkpointCasContractFromCanonicalSource(migration,{sourcePhase:'native-original-continuity'}));
  if(sourcePhase==='assistant-public591-successor')return assistantPublic591SuccessorCheckpointContractFromBase(migration,
    checkpointCasContractFromCanonicalSource(migration,{sourcePhase:'native-original-continuity'}));
  if(sourcePhase==='assistant-public590-successor')return assistantPublic590SuccessorCheckpointContractFromBase(migration,
    checkpointCasContractFromCanonicalSource(migration,{sourcePhase:'native-original-continuity'}));
  if(sourcePhase==='assistant-public588-successor')return assistantPublic588SuccessorCheckpointContractFromBase(migration,
    checkpointCasContractFromCanonicalSource(migration,{sourcePhase:'native-original-continuity'}));
  if(sourcePhase==='assistant-public587-successor')return assistantPublic587SuccessorCheckpointContractFromBase(migration,
    checkpointCasContractFromCanonicalSource(migration,{sourcePhase:'native-original-continuity'}));
  if(sourcePhase==='assistant-later-h0')return assistantLaterH0CheckpointContractFromBase(migration,
    checkpointCasContractFromCanonicalSource(migration,{sourcePhase:'native-original-continuity'}));
  if(sourcePhase==='native-original-continuity')return nativeOriginalContinuityCheckpointContractFromBase(migration,
    checkpointCasContractFromCanonicalSource(migration,{sourcePhase:'account-statistics-assistant'}));
  if(sourcePhase==='account-statistics-assistant')return accountStatisticsAssistantCheckpointContractFromBase(migration,
    checkpointCasContractFromCanonicalSource(migration,{sourcePhase:'last-mile-enclosure'}));
  if(sourcePhase==='last-mile-enclosure')return lastMileEnclosureCheckpointContractFromBase(migration,
    checkpointCasContractFromCanonicalSource(migration,{sourcePhase:'established-native-current-origin'}));
  const definitions = [
    ['public.ravradar_ravscore_checkpoint_canonical_time', 'canonical-time validator'],
    ['public.ravradar_ravscore_checkpoint_has_forbidden_key', 'forbidden-key validator'],
    ['public.ravradar_ravscore_checkpoint_integrated_state_valid', 'integrated-state validator'],
    ['public.ravradar_ravscore_checkpoint_candidate_state_valid', 'Candidate-state validator'],
    ['public.ravradar_ravscore_checkpoint_payload_valid', 'checkpoint payload validator'],
    ['public.ravradar_ravscore_checkpoint_predecessor_payload_valid',
      'exact predecessor payload validator'],
    ['public.ravradar_ravscore_checkpoint_cas', 'checkpoint CAS'],
    ['public.version_admin_document', 'checkpoint history-exclusion trigger'],
    ['public.ravradar_ravscore_checkpoint_top20_predecessor_projection',
      'exact Top5 binding predecessor projection'],
    ['public.ravradar_ravscore_checkpoint_cp_close_predecessor_projection',
      'exact CP child-close binding predecessor projection'],
    ['public.ravradar_ravscore_checkpoint_owner_current_predecessor_projection',
      'exact owner current binding predecessor projection'],
    ['public.ravradar_ravscore_checkpoint_water_level_predecessor_projection',
      'exact water-level-only binding predecessor projection'],
    ['public.ravradar_ravscore_checkpoint_userdata_predecessor_projection',
      'exact userdata binding predecessor projection'],
    ['public.ravradar_ravscore_checkpoint_account_assistant_predecessor_projection',
      'exact account/assistant binding predecessor projection'],
    ['public.ravradar_ravscore_checkpoint_grid_ffc_state_valid',
      'whole original ffc state validator'],
    ['public.ravradar_ravscore_checkpoint_grid_ffc_payload_valid',
      'whole original ffc payload validator'],
    ['public.ravradar_ravscore_checkpoint_grid_249_state_valid',
      'whole original 249 state validator'],
    ['public.ravradar_ravscore_checkpoint_grid_249_payload_valid',
      'whole original 249 payload validator'],
    ['public.ravradar_ravscore_checkpoint_grid_c1ac_state_valid',
      'whole original c1ac state validator'],
    ['public.ravradar_ravscore_checkpoint_grid_c1ac_payload_valid',
      'whole original c1ac payload validator'],
    ['public.ravradar_ravscore_checkpoint_native_identity_i71_state_valid',
      'whole original I71 state validator'],
    ['public.ravradar_ravscore_checkpoint_native_identity_i71_payload_valid',
      'whole original I71 payload validator'],
    ...(sourcePhase !== 'native0600' ? [['public.'+CURRENT_MEMORY_WARMUP_PROJECTION,'exact assistant after0600 projection']] : []),
    ...(sourcePhase === 'established-native-current-origin' ? [
      ['public.ravradar_ravscore_checkpoint_cmw0200_state_valid','whole original0200 state validator'],
      ['public.ravradar_ravscore_checkpoint_cmw0200_payload_valid','whole original0200 payload validator'],
      ['public.'+ESTABLISHED_NATIVE_CURRENT_ORIGIN_PROJECTION,'exact authentic seed metadata projection'],
    ] : []),
  ].map(([functionName, label]) => sqlFunctionBody(
    migration,
    functionName,
    label,
  ));
  let definition = definitions[0]
    + `\n-- forbidden-key-validator --\n${definitions[1]}`
    + `\n-- integrated-state-validator --\n${definitions[2]}`
    + `\n-- candidate-state-validator --\n${definitions[3]}`
    + `\n-- payload-validator --\n${definitions[4]}`
    + `\n-- predecessor-payload-validator --\n${definitions[5]}`
    + `\n-- cas-function --\n${definitions[6]}`
    + `\n-- checkpoint-history-exclusion --\n${definitions[7]}`
    + `\n-- top20-predecessor-projection --\n${definitions[8]}`
    + `\n-- cp-close-predecessor-projection --\n${definitions[9]}`
    + `\n-- owner-current-predecessor-projection --\n${definitions[10]}`
    + `\n-- water-level-predecessor-projection --\n${definitions[11]}`
    + `\n-- userdata-predecessor-projection --\n${definitions[12]}`
    + `\n-- account-assistant-predecessor-projection --\n${definitions[13]}`
    + `\n-- grid-original-ffc-state-validator --\n${definitions[14]}`
    + `\n-- grid-original-ffc-payload-validator --\n${definitions[15]}`
    + `\n-- grid-original-249-state-validator --\n${definitions[16]}`
    + `\n-- grid-original-249-payload-validator --\n${definitions[17]}`
    + `\n-- grid-original-c1ac-state-validator --\n${definitions[18]}`
    + `\n-- grid-original-c1ac-payload-validator --\n${definitions[19]}`
    + `\n-- native-identity-i71-state-validator --\n${definitions[20]}`
    + `\n-- native-identity-i71-payload-validator --\n${definitions[21]}`;
  if(sourcePhase !== 'native0600'){assert.equal(definitions.length,sourcePhase==='current-memory-warmup'?23:26);
    definition += `\n-- current-memory-warmup-predecessor-projection --\n${definitions[22]}`;}
  else assert.equal(definitions.length,22);
  if(sourcePhase === 'established-native-current-origin'){
    definition += `\n-- cmw0200-original-state-validator --\n${definitions[23]}`
      + `\n-- cmw0200-original-payload-validator --\n${definitions[24]}`
      + `\n-- established-native-current-origin-projection --\n${definitions[25]}`;
  }
  return Object.freeze({
    id: CHECKPOINT_CAS_CONTRACT_ID,
    sha256: sha256(definition),
    definition,
  });
}

export async function expectedTripActiveAdmissionPolicy({ migrationsDirectory = MIGRATIONS_DIRECTORY } = {}) {
  const migration = await fs.readFile(path.join(
    migrationsDirectory,
    LATEST_RAVSCORE_BINDING_MIGRATION.filename,
  ), 'utf8');
  const triggerMigration = await fs.readFile(path.join(
    migrationsDirectory,
    REQUIRED_CUTOVER_MIGRATIONS[1].filename,
  ), 'utf8');
  const definition = sqlFunctionBody(
    migration,
    'public.ravradar_trip_v3_active_binding_admitted',
    'active trip admission policy',
  );
  const triggerFunctionDefinition = sqlFunctionBody(
    triggerMigration,
    'public.ravradar_observation_require_active_v3_binding',
    'active trip admission trigger function',
  );
  return Object.freeze({
    id: TRIP_ACTIVE_ADMISSION_POLICY_ID,
    sha256: sha256(`${definition}\n-- trigger-function --\n${triggerFunctionDefinition}`),
    definition,
    triggerFunctionDefinition,
  });
}

function stable(value) {
  if (Array.isArray(value)) return value.map(stable);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])]));
  }
  return value;
}

function stableJson(value) {
  return JSON.stringify(stable(value));
}

function assertExactKeys(value, expectedKeys, label) {
  assert.ok(value && typeof value === 'object' && !Array.isArray(value), `${label} must be an object`);
  assert.deepEqual(Object.keys(value).sort(), [...expectedKeys].sort(), `${label} has an incompatible exact key set`);
}

function normaliseSourceHead(value, label = 'source head') {
  const sourceHead = String(value || '').trim().toLowerCase();
  assert.match(sourceHead, SOURCE_HEAD_PATTERN, `${label} must be an exact 40-character Git SHA`);
  return sourceHead;
}

async function expectedAssistantKnowledge() {
  const knowledge = JSON.parse(await fs.readFile(KNOWLEDGE_PATH, 'utf8'));
  assert.equal(knowledge.schemaVersion, 'rav-assistant-public-knowledge-v1', 'assistant knowledge schema is incompatible');
  assert.ok(Array.isArray(knowledge.facts) && knowledge.facts.length > 0, 'assistant knowledge facts are missing');
  const knowledgeSha256 = sha256(JSON.stringify(knowledge.facts));
  assert.match(knowledgeSha256, SHA256_PATTERN);
  return Object.freeze({
    schemaVersion: knowledge.schemaVersion,
    sha256: knowledgeSha256,
  });
}

export async function expectedAssistantBinding() {
  const binding = ravScoreModelBinding();
  assertRavScoreModelBinding(binding);
  const knowledge = await expectedAssistantKnowledge();
  return Object.freeze({
    modelId: binding.modelId,
    stateSchemaVersion: binding.stateSchemaVersion,
    modelContractSha256: binding.modelContractSha256,
    modelBundleSha256: binding.modelBundleSha256,
    knowledgeSchema: knowledge.schemaVersion,
    knowledgeSha256: knowledge.sha256,
  });
}

export async function buildIntegratedCutoverReadiness(sourceHeadInput, {
  publicImplementationClosureSha256,
} = {}) {
  ACTIVE.requireOutput(); // Fast aktiv familie før readiness/input.
  const sourceHead = normaliseSourceHead(sourceHeadInput);
  assert.match(String(publicImplementationClosureSha256 ?? ''), SHA256_PATTERN,
    'public implementation closure must be an exact SHA-256');
  const modelBinding = ravScoreModelBinding();
  assertRavScoreModelBinding(modelBinding);
  const candidateBinding = candidateGRollbackModelBinding();
  assertCandidateGRollbackModelBinding(candidateBinding);
  const centralProfile = JSON.parse(await fs.readFile(CENTRAL_PROFILE_PATH, 'utf8'));
  assertIntegratedRavScoreSelection(centralProfile,
    'Integrated cutover readiness central profile');
  const assistantBinding = await expectedAssistantBinding();
  const tripBindingPolicy = await expectedTripBindingPolicy();
  const tripActiveAdmissionPolicy = await expectedTripActiveAdmissionPolicy();
  return Object.freeze({
    schemaVersion: READINESS_SCHEMA,
    sourceHead,
    modelContractSha256: modelBinding.modelContractSha256,
    modelBundleSha256: modelBinding.modelBundleSha256,
    publicImplementationClosureSha256,
    migrationIds: Object.freeze(REQUIRED_CUTOVER_MIGRATIONS.map(item => item.id)),
    tripSchemaVersion: 3,
    tripBindingPolicyId: tripBindingPolicy.id,
    tripBindingPolicySha256: tripBindingPolicy.sha256,
    tripActiveAdmissionPolicyId: tripActiveAdmissionPolicy.id,
    tripActiveAdmissionPolicySha256: tripActiveAdmissionPolicy.sha256,
    modelBinding: Object.freeze({ ...modelBinding }),
    candidateModelBinding: Object.freeze({ ...candidateBinding }),
    centralProfile: Object.freeze(centralProfile),
    assistantBinding,
  });
}

export async function inspectMigrationSources({ migrationsDirectory = MIGRATIONS_DIRECTORY, sourcePhase = DEFAULT_CUTOVER_SOURCE_PHASE } = {}) {
  const requiredMigrations = migrationsForSourcePhase(sourcePhase);
  const filenames = (await fs.readdir(migrationsDirectory))
    .filter(filename => filename.endsWith('.sql'))
    .sort();
  const versionToFilename = new Map();
  const historicalDuplicateVersions = new Set();
  for (const filename of filenames) {
    const match = filename.match(/^(\d{8,14})_[A-Za-z0-9_.-]+\.sql$/);
    assert.ok(match, `migration filename is not versioned safely: ${filename}`);
    const version = match[1];
    if (versionToFilename.has(version)) {
      // RavRadar's historical repository used date-only migration names and
      // therefore contains pre-cutover duplicates. They are never passed to db
      // push: the workflow builds a temporary normalized view from remote
      // applied history plus the exact allowlisted cutover migrations. New duplicates are
      // still a hard error.
      assert.ok(version.length === 8 && version <= '20260828',
        `duplicate Supabase migration version ${version}: ${versionToFilename.get(version)} and ${filename}`);
      historicalDuplicateVersions.add(version);
      continue;
    }
    versionToFilename.set(version, filename);
  }
  for (const migration of requiredMigrations) {
    assert.equal(versionToFilename.get(migration.version), migration.filename,
      `required cutover migration is missing or renamed: ${migration.filename}`);
  }
  if(usesBounded603Applications(sourcePhase)){
    for(const {version,sha256:expected} of INACTIVE_ASSISTANT_AFTER601_SUCCESSOR.installedAppMigrations){
      const file=path.join(migrationsDirectory,versionToFilename.get(version));
      const stat=await fs.lstat(file);
      assert(stat.isFile()&&!stat.isSymbolicLink()&&stat.size>0&&stat.size<=65_536,
        'Installed account migration must be a bounded regular original source');
      const bytes=await fs.readFile(file);
      assert.equal(bytes.length,stat.size);
      const sql=new TextDecoder('utf-8',{fatal:true}).decode(bytes).replaceAll('\r\n','\n');
      assert.equal(sha256(sql),expected,'Installed account migration bytes do not match the exact source');
    }
    const tripFilename = versionToFilename.get(TRIP_ERASURE_RECOVERY_SQL.version);
    if (tripFilename !== undefined) {
      assert.equal(tripFilename, TRIP_ERASURE_RECOVERY_SQL.filename);
      await readTripErasureRecoverySql(migrationsDirectory);
    }
    for (const migration of ACCOUNT_AUTOMATIC_OFF_MIGRATIONS) {
      const filename = versionToFilename.get(migration.version);
      if (filename === undefined) continue;
      assert.equal(filename, migration.filename);
      await readAccountAutomaticOffSql(migration, migrationsDirectory);
    }
    for (const privacy of CHECKPOINT_PRIVACY_MIGRATIONS) {
      if (!versionToFilename.has(privacy.version)) continue;
      assert.equal(versionToFilename.get(privacy.version), privacy.filename);
      await readCheckpointPrivacySource(migrationsDirectory, privacy, 'Checkpoint privacy');
    }
    const noticeDelivery = ACCOUNT_NOTICE_DELIVERY_MIGRATION;
    if (versionToFilename.has(noticeDelivery.version)) {
      assert.equal(versionToFilename.get(noticeDelivery.version), noticeDelivery.filename);
      await readAccountNoticeDeliverySql(migrationsDirectory);
    }
    if (versionToFilename.has(ACCOUNT_ERASURE_EXPERT_ADDRESS_MIGRATION.version)) {
      assert.equal(versionToFilename.get(ACCOUNT_ERASURE_EXPERT_ADDRESS_MIGRATION.version), ACCOUNT_ERASURE_EXPERT_ADDRESS_MIGRATION.filename);
      await readAccountErasureExpertAddressSql(migrationsDirectory);
    }
    if(versionToFilename.has(BACKUP_ADMIN_PRIVACY_MIGRATION.version)){
      assert.equal(versionToFilename.get(BACKUP_ADMIN_PRIVACY_MIGRATION.version),BACKUP_ADMIN_PRIVACY_MIGRATION.filename);
      await readBackupAdminPrivacySql(migrationsDirectory);
    }
    if(versionToFilename.has(ACCOUNT_SESSION_ACTIVITY_GUARD_MIGRATION.version)){
      assert.equal(versionToFilename.get(ACCOUNT_SESSION_ACTIVITY_GUARD_MIGRATION.version),ACCOUNT_SESSION_ACTIVITY_GUARD_MIGRATION.filename);
      await readAccountSessionActivityGuardSql(migrationsDirectory);
    }
    const statisticsShare=STATISTICS_PREFERENCE_PROFILE_SHARE_MIGRATION;
    if(versionToFilename.has(statisticsShare.version)){
      assert.equal(versionToFilename.get(statisticsShare.version),statisticsShare.filename);
      await readStatisticsPreferenceProfileShareSql(migrationsDirectory);
    }
    const automaticAdmission=ACCOUNT_AUTOMATIC_ADMISSION_MIGRATION;
    if(versionToFilename.has(automaticAdmission.version)){
      assert.equal(versionToFilename.get(automaticAdmission.version),automaticAdmission.filename);
      await readAccountAutomaticAdmissionSql(migrationsDirectory);
    }
  }
  return Object.freeze({
    filenames: Object.freeze(filenames),
    versionToFilename,
    historicalDuplicateVersions: Object.freeze([...historicalDuplicateVersions].sort()),
  });
}

function assertTemporaryCutoverWorkdir(value) {
  const workdir = path.resolve(String(value || ''));
  assert.ok(workdir && workdir !== path.parse(workdir).root, 'cutover workdir must be a specific temporary directory');
  assert.ok(workdir !== ROOT && !workdir.startsWith(`${ROOT}${path.sep}`),
    'cutover workdir must stay outside the repository');
  return workdir;
}

export async function prepareTemporarySupabaseCutoverWorkdir({ workdir: inputWorkdir, includeStatisticsPreferenceRevisionSource = false,
  includeAccountErasureSource = false, includeAccountNativeReceiptSource = false, includeTripErasureRecoverySource = false,
  includeAutomaticAccountOffSource = false, includeCheckpointDistinctPrivacySource = false,
  includeAccountNoticeDeliverySource = false, includeAccountErasureExpertAddressSource = false, includeBackupAdminPrivacySource = false,
  includeAccountSessionActivityGuardSource = false, includeStatisticsPreferenceProfileShareSource = false,
  includeAutomaticAdmissionSource = false,
  sourcePhase = DEFAULT_CUTOVER_SOURCE_PHASE } = {}) {
  assert.equal(typeof includeAccountErasureSource,'boolean');
  assert.equal(typeof includeAccountNativeReceiptSource,'boolean');
  assert.equal(typeof includeTripErasureRecoverySource, 'boolean');
  assert.equal(typeof includeAutomaticAccountOffSource, 'boolean');
  assert.equal(typeof includeCheckpointDistinctPrivacySource, 'boolean');
  assert.equal(typeof includeAccountNoticeDeliverySource, 'boolean');
  assert.equal(typeof includeAccountErasureExpertAddressSource, 'boolean');
  assert.equal(typeof includeBackupAdminPrivacySource, 'boolean');
  assert.equal(typeof includeAccountSessionActivityGuardSource, 'boolean');
  assert.equal(typeof includeStatisticsPreferenceProfileShareSource,'boolean');
  assert.equal(typeof includeAutomaticAdmissionSource,'boolean');
  const accountSchemaAppend=[includeBackupAdminPrivacySource,includeAccountSessionActivityGuardSource,
    includeStatisticsPreferenceProfileShareSource,includeAutomaticAdmissionSource].filter(Boolean).length;
  if(accountSchemaAppend){
    assert.equal(sourcePhase,'assistant-after601-successor');
    assert(!includeAccountNoticeDeliverySource&&!includeAccountErasureExpertAddressSource
      &&!includeAutomaticAccountOffSource&&!includeTripErasureRecoverySource&&!includeAccountErasureSource
      &&!includeAccountNativeReceiptSource&&!includeStatisticsPreferenceRevisionSource&&!includeCheckpointDistinctPrivacySource
      &&accountSchemaAppend===1,
      'Select exactly one ancillary account schema plan');
  }
  if (includeAccountNoticeDeliverySource || includeAccountErasureExpertAddressSource) {
    assert.equal(sourcePhase, 'assistant-after601-successor');
    assert(!includeAutomaticAccountOffSource && !includeTripErasureRecoverySource
      && !includeAccountErasureSource && !includeAccountNativeReceiptSource
      && !includeStatisticsPreferenceRevisionSource && !includeCheckpointDistinctPrivacySource,
      'Account notice delivery uses a separate exact schema plan');
  }
  if (includeCheckpointDistinctPrivacySource) {
    assert.equal(sourcePhase, 'assistant-after601-successor');
    assert(!includeAutomaticAccountOffSource && !includeTripErasureRecoverySource
      && !includeAccountErasureSource && !includeAccountNativeReceiptSource,
      'Checkpoint privacy is a separate exact schema plan');
  }
  if (includeAutomaticAccountOffSource) {
    assert.equal(sourcePhase, 'assistant-after601-successor');
    assert(!includeTripErasureRecoverySource && !includeAccountErasureSource
      && !includeAccountNativeReceiptSource && !includeStatisticsPreferenceRevisionSource,
      'Automatic account installation is a separate exact schema plan');
  }
  if (includeTripErasureRecoverySource) {
    assert.equal(sourcePhase, 'assistant-after601-successor');
    assert(!includeAccountErasureSource && !includeAccountNativeReceiptSource && !includeStatisticsPreferenceRevisionSource,
      'Trip recovery is a separate exact schema plan');
  }
  if(includeAccountNativeReceiptSource){
    assert.equal(sourcePhase,'assistant-after599-successor');assert.equal(includeAccountErasureSource,false);
    assert(currentNativeActivityReceiptSourceContext(),'Exact current80 source required');
  }
  if(includeAccountErasureSource)assert(['assistant-after598-successor','assistant-after599-successor'].includes(sourcePhase),
    'The OFF app installer requires an explicitly supported installed family');
  const requiredMigrations = migrationsForSourcePhase(sourcePhase);
  assert.equal(typeof includeStatisticsPreferenceRevisionSource,'boolean');
  if (includeStatisticsPreferenceRevisionSource) await assertStatisticsPreferenceRevisionSource(MIGRATIONS_DIRECTORY);
  const workdir = assertTemporaryCutoverWorkdir(inputWorkdir);
  await inspectMigrationSources({sourcePhase});
  await fs.mkdir(workdir, { recursive: true });
  const existing = await fs.readdir(workdir);
  assert.deepEqual(existing, [], 'cutover workdir must be empty before preparation');
  const supabaseDirectory = path.join(workdir, 'supabase');
  const migrationsDirectory = path.join(supabaseDirectory, 'migrations');
  await fs.mkdir(migrationsDirectory, { recursive: true });
  await fs.copyFile(path.join(ROOT, 'supabase', 'config.toml'), path.join(supabaseDirectory, 'config.toml'));
  for (const migration of requiredMigrations) {
    await fs.copyFile(
      path.join(MIGRATIONS_DIRECTORY, migration.filename),
      path.join(migrationsDirectory, migration.filename),
    );
  }
  // Expose the active app dependency to normal code-only/weather too. The
  // named app plan alone grants a write; no dormant repository SQL is copied.
  if(sourcePhase==='assistant-after598-successor'&&ACCOUNT_ERASURE_APP_MIGRATION)await fs.copyFile(
    path.join(MIGRATIONS_DIRECTORY,ACCOUNT_ERASURE_APP_MIGRATION.filename),
    path.join(migrationsDirectory,ACCOUNT_ERASURE_APP_MIGRATION.filename));
  if((includeAccountErasureSource||includeAccountNativeReceiptSource)&&sourcePhase==='assistant-after599-successor'){
    const source=accountErasureSchema.readAccountInactivitySource();
    for(const row of source.migrations)await fs.copyFile(path.join(MIGRATIONS_DIRECTORY,row.filename),path.join(migrationsDirectory,row.filename));
  }
  if(includeAccountNativeReceiptSource)await fs.copyFile(
    path.join(MIGRATIONS_DIRECTORY,ACCOUNT_NATIVE_RECEIPT_APP_MIGRATION.filename),
    path.join(migrationsDirectory,ACCOUNT_NATIVE_RECEIPT_APP_MIGRATION.filename));
  if(usesBounded603Applications(sourcePhase)){
    const sql=await readCheckpointScalarWalkSource();
    await fs.writeFile(path.join(migrationsDirectory,CHECKPOINT_SCALAR_WALK_MIGRATION.filename),sql,{flag:'wx'});
  }
  if (includeCheckpointDistinctPrivacySource) {
    const latest = await latestCheckpointPrivacyMigration();
    const sql = await readCheckpointPrivacySource(MIGRATIONS_DIRECTORY, latest, 'Checkpoint privacy');
    await fs.writeFile(path.join(migrationsDirectory, latest.filename), sql, {flag:'wx'});
  }
  if (includeAccountNoticeDeliverySource || includeAccountErasureExpertAddressSource) {
    const sql = await readAccountNoticeDeliverySql();
    await fs.writeFile(path.join(migrationsDirectory, ACCOUNT_NOTICE_DELIVERY_MIGRATION.filename), sql, {flag:'wx'});
  }
  if (includeAccountErasureExpertAddressSource) {
    const sql = await readAccountErasureExpertAddressSql();
    await fs.writeFile(path.join(migrationsDirectory, ACCOUNT_ERASURE_EXPERT_ADDRESS_MIGRATION.filename), sql, {flag:'wx'});
  }
  if(includeBackupAdminPrivacySource){
    const sql=await readBackupAdminPrivacySql();
    await fs.writeFile(path.join(migrationsDirectory,BACKUP_ADMIN_PRIVACY_MIGRATION.filename),sql,{flag:'wx'});
  }
  if(includeAccountSessionActivityGuardSource){
    const sql=await readAccountSessionActivityGuardSql();
    await fs.writeFile(path.join(migrationsDirectory,ACCOUNT_SESSION_ACTIVITY_GUARD_MIGRATION.filename),sql,{flag:'wx'});
  }
  if(includeStatisticsPreferenceProfileShareSource){
    const sql=await readStatisticsPreferenceProfileShareSql();
    await fs.writeFile(path.join(migrationsDirectory,STATISTICS_PREFERENCE_PROFILE_SHARE_MIGRATION.filename),sql,{flag:'wx'});
  }
  if(includeAutomaticAdmissionSource){
    const sql=await readAccountAutomaticAdmissionSql();
    await fs.writeFile(path.join(migrationsDirectory,ACCOUNT_AUTOMATIC_ADMISSION_MIGRATION.filename),sql,{flag:'wx'});
  }
  if (includeAutomaticAccountOffSource) {
    for (const migration of ACCOUNT_AUTOMATIC_OFF_MIGRATIONS) {
      const sql = await readAccountAutomaticOffSql(migration);
      await fs.writeFile(path.join(migrationsDirectory, migration.filename), sql, {flag:'wx'});
    }
  }
  if (includeTripErasureRecoverySource) {
    const sql = await readTripErasureRecoverySql(MIGRATIONS_DIRECTORY);
    await fs.writeFile(path.join(migrationsDirectory, TRIP_ERASURE_RECOVERY_SQL.filename), sql, {flag:'wx'});
  }
  // Statistics230 is now a required historical source and was copied above.
  // Its explicit legacy option still verifies the immutable source, not a grant.
  return Object.freeze({ workdir, migrationsDirectory });
}

function stripAnsi(value) {
  return String(value || '').replace(/\u001b\[[0-?]*[ -/]*[@-~]/g, '');
}

function migrationChronologicalKey(version) {
  assert.match(version, MIGRATION_VERSION_PATTERN);
  return BigInt(version.padEnd(14, '0'));
}

export function parseSupabaseMigrationList(value) {
  const rows = [];
  let headerCount = 0;
  const seenVersions = new Set();
  for (const line of stripAnsi(value).split(/\r?\n/)) {
    if (!/[|│]/.test(line)) continue;
    const columns = line.split(/[|│]/).map(column => column.trim());
    if (columns.length > 3 && columns[0] === '') columns.shift();
    if (columns.length > 3 && columns.at(-1) === '') columns.pop();
    if (columns.length === 3
      && columns[0].toLowerCase() === 'local'
      && columns[1].toLowerCase() === 'remote'
      && ['time', 'time (utc)'].includes(columns[2].toLowerCase())) {
      headerCount += 1;
      continue;
    }
    if (columns.every(column => /^[-─━┄┅┈┉ ]+$/.test(column))) continue;
    assert.equal(headerCount, 1,
      'Supabase migration-list row appeared without one recognized Local/Remote/Time header');
    assert.equal(columns.length, 3,
      'Supabase migration-list row did not contain exactly three columns');

    const parseVersionCell = (column, field) => {
      let cell = column;
      if (cell.startsWith('`') || cell.endsWith('`')) {
        const quoted = cell.match(/^`([^`]*)`$/);
        assert.ok(quoted, `Supabase migration-list ${field} cell had malformed backtick quoting`);
        cell = quoted[1].trim();
      }
      if (!cell) return null;
      assert.match(cell, MIGRATION_VERSION_PATTERN,
        `Supabase migration-list ${field} cell was neither blank nor an exact migration version`);
      return cell;
    };

    const local = parseVersionCell(columns[0], 'Local');
    const remote = parseVersionCell(columns[1], 'Remote');
    assert.ok(local || remote,
      'Supabase migration-list row contained neither a local nor a remote version');
    assert.ok(!(local && remote) || local === remote,
      'Supabase migration-list row ambiguously paired different local and remote versions');
    for (const version of new Set([local, remote].filter(Boolean))) {
      assert.ok(!seenVersions.has(version),
        `Supabase migration-list output repeated migration version ${version} across rows`);
      seenVersions.add(version);
    }
    rows.push(Object.freeze({ local, remote }));
  }
  assert.equal(headerCount, 1,
    'Supabase migration-list output did not contain one recognized Local/Remote/Time header');
  assert.ok(rows.length > 0, 'Supabase migration-list output contained no parseable migration rows');
  return Object.freeze(rows);
}

export function parseSupabaseDryRunMigrationFilenames(value) {
  const lines = stripAnsi(value).split(/\r?\n/);
  const dryRunMarkerIndexes = lines
    .map((line, index) =>
      line.trim() === 'DRY RUN: migrations will *not* be pushed to the database.' ? index : -1)
    .filter(index => index >= 0);
  assert.equal(dryRunMarkerIndexes.length, 1,
    'Supabase db push --dry-run output did not contain one exact no-write marker');
  assert.equal(lines.some(line => /^Would (?:seed|create)\b/.test(line.trim())), false,
    'Supabase db push --dry-run proposed an operation outside the migration plan');
  const sectionIndexes = lines
    .map((line, index) => line.trim() === 'Would push these migrations:' ? index : -1)
    .filter(index => index >= 0);
  assert.ok(sectionIndexes.length <= 1,
    'Supabase db push --dry-run output contained multiple migration sections');
  if (sectionIndexes.length === 0) {
    const upToDateIndexes = lines
      .map((line, index) => line.trim() === 'Remote database is up to date.' ? index : -1)
      .filter(index => index >= 0);
    assert.equal(upToDateIndexes.length, 1,
      'Supabase db push --dry-run output contained neither a migration plan nor an exact up-to-date result');
    assert.ok(dryRunMarkerIndexes[0] < upToDateIndexes[0],
      'Supabase db push --dry-run up-to-date result appeared before its no-write marker');
    return Object.freeze([]);
  }
  assert.ok(dryRunMarkerIndexes[0] < sectionIndexes[0],
    'Supabase db push --dry-run migration plan appeared before its no-write marker');
  assert.equal(lines.some(line => line.trim() === 'Remote database is up to date.'), false,
    'Supabase db push --dry-run ambiguously reported both pending migrations and up-to-date');

  const filenames = [];
  let finished = false;
  for (const line of lines.slice(sectionIndexes[0] + 1)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (trimmed === 'Finished supabase db push.') {
      finished = true;
      break;
    }
    const bullet = trimmed.match(/^[•*-]\s+(.+)$/);
    assert.ok(bullet,
      'Supabase db push --dry-run migration section contained an unrecognized row');
    let filename = bullet[1].trim();
    if (filename.startsWith('`') || filename.endsWith('`')) {
      const quoted = filename.match(/^`([^`]*)`$/);
      assert.ok(quoted,
        'Supabase db push --dry-run migration filename had malformed backtick quoting');
      filename = quoted[1].trim();
    }
    assert.match(filename, /^\d{8,14}_[^/\\\r\n]+\.sql$/,
      'Supabase db push --dry-run contained an invalid migration filename');
    filenames.push(filename);
  }
  assert.ok(filenames.length > 0,
    'Supabase db push --dry-run migration section contained no migration filenames');
  assert.equal(new Set(filenames).size, filenames.length,
    'Supabase db push --dry-run repeated a migration filename');
  assert.equal(finished, true,
    'Supabase db push --dry-run migration plan had no exact completion marker');
  return Object.freeze(filenames);
}

export async function hydrateTemporaryRemoteMigrationHistory({
  workdir: inputWorkdir,
  migrationListText, sourcePhase = DEFAULT_CUTOVER_SOURCE_PHASE,
} = {}) {
  const requiredMigrations = migrationsForSourcePhase(sourcePhase);
  const uses603Applications=usesBounded603Applications(sourcePhase);
  const workdir = assertTemporaryCutoverWorkdir(inputWorkdir);
  const migrationsDirectory = path.join(workdir, 'supabase', 'migrations');
  const source = await inspectMigrationSources({ migrationsDirectory, sourcePhase });
  const rows = parseSupabaseMigrationList(migrationListText);
  const local = uniqueVersions(rows, 'local');
  const remote = uniqueVersions(rows, 'remote');
  const required = new Set(requiredMigrations.map(item => item.version));
  const firstUniqueCutoverVersion = migrationChronologicalKey(requiredMigrations[0].version);
  for (const migration of requiredMigrations) {
    assert.ok(local.has(migration.version), `temporary migration view is missing ${migration.filename}`);
  }
  const placeholders = [];
  for (const version of [...remote].filter(item => !local.has(item)).sort()) {
    assert.ok(!required.has(version), `required migration ${version} was remote-only in the temporary source view`);
    if(sourcePhase==='assistant-after599-successor'&&ACCOUNT_INACTIVITY_OFF_APP_MIGRATIONS.some(row=>row.version===version)){
      const source=accountErasureSchema.readAccountInactivitySource();
      const row=source.migrations.find(item=>item.version===version);
      await fs.copyFile(path.join(MIGRATIONS_DIRECTORY,row.filename),path.join(migrationsDirectory,row.filename));
      continue; // The fixed app source, never a history placeholder.
    }
    if(sourcePhase==='assistant-after598-successor'&&version===ACCOUNT_ERASURE_APP_MIGRATION.version){
      const file=path.join(MIGRATIONS_DIRECTORY,ACCOUNT_ERASURE_APP_MIGRATION.filename),stat=await fs.lstat(file);
      assert(stat.isFile()&&!stat.isSymbolicLink(),'The known applied app migration requires its actual regular source');
      await fs.copyFile(file,path.join(migrationsDirectory,ACCOUNT_ERASURE_APP_MIGRATION.filename));
      continue; // Exact real SQL source, never a remote-history placeholder.
    }
    if(sourcePhase==='assistant-after599-successor'&&version===ACCOUNT_NATIVE_RECEIPT_APP_MIGRATION.version){
      assert(currentNativeActivityReceiptSourceContext(),'Applied receipt needs its exact current80 source');
      assert(ACCOUNT_INACTIVITY_OFF_APP_MIGRATIONS.every(row=>remote.has(row.version)),'Receipt predecessors required');
      await fs.copyFile(path.join(MIGRATIONS_DIRECTORY,ACCOUNT_NATIVE_RECEIPT_APP_MIGRATION.filename),path.join(migrationsDirectory,ACCOUNT_NATIVE_RECEIPT_APP_MIGRATION.filename));
      continue; // A known applied source, never pending-write or history-placeholder authority.
    }
    if (uses603Applications && version === TRIP_ERASURE_RECOVERY_SQL.version) {
      assert(remote.has(CHECKPOINT_SCALAR_WALK_MIGRATION.version), 'Trip recovery requires installed scalar-walk');
      const sql = await readTripErasureRecoverySql(MIGRATIONS_DIRECTORY);
      await fs.writeFile(path.join(migrationsDirectory, TRIP_ERASURE_RECOVERY_SQL.filename), sql, {flag: 'wx'});
      continue;
    }
    const automaticMigration = uses603Applications
      ? ACCOUNT_AUTOMATIC_OFF_MIGRATIONS.find(item => item.version === version) : undefined;
    if (automaticMigration) {
      const priorIndex = ACCOUNT_AUTOMATIC_OFF_MIGRATIONS.indexOf(automaticMigration) - 1;
      const priorVersion = ACCOUNT_AUTOMATIC_OFF_MIGRATIONS[priorIndex]?.version ?? TRIP_ERASURE_RECOVERY_SQL.version;
      assert(remote.has(priorVersion) && remote.has(TRIP_ERASURE_RECOVERY_SQL.version),
        'An installed automatic account migration requires its installed predecessors');
      const sql = await readAccountAutomaticOffSql(automaticMigration);
      await fs.writeFile(path.join(migrationsDirectory, automaticMigration.filename), sql, {flag:'wx'});
      continue;
    }
    const privacyIndex = uses603Applications
      ? CHECKPOINT_PRIVACY_MIGRATIONS.findIndex(row => row.version === version) : -1;
    if (privacyIndex >= 0) {
      const predecessors = [CHECKPOINT_SCALAR_WALK_MIGRATION, TRIP_ERASURE_RECOVERY_SQL,
        ...ACCOUNT_AUTOMATIC_OFF_MIGRATIONS, ...CHECKPOINT_PRIVACY_MIGRATIONS.slice(0, privacyIndex)];
      assert(predecessors.every(row => remote.has(row.version)),
        'Installed checkpoint privacy requires the installed predecessors');
      const privacy = CHECKPOINT_PRIVACY_MIGRATIONS[privacyIndex];
      const sql = await readCheckpointPrivacySource(MIGRATIONS_DIRECTORY, privacy, 'Checkpoint privacy');
      await fs.writeFile(path.join(migrationsDirectory, privacy.filename), sql, {flag:'wx'});
      continue;
    }
    if (uses603Applications && version === ACCOUNT_NOTICE_DELIVERY_MIGRATION.version) {
      assert(CHECKPOINT_PRIVACY_MIGRATIONS.every(row => remote.has(row.version))
        && remote.has(CHECKPOINT_SCALAR_WALK_MIGRATION.version) && remote.has(TRIP_ERASURE_RECOVERY_SQL.version)
        && ACCOUNT_AUTOMATIC_OFF_MIGRATIONS.every(row => remote.has(row.version)),
        'Installed account notice delivery requires installed predecessors');
      const sql = await readAccountNoticeDeliverySql();
      await fs.writeFile(path.join(migrationsDirectory, ACCOUNT_NOTICE_DELIVERY_MIGRATION.filename), sql, {flag:'wx'});
      continue;
    }
    if (uses603Applications && version === ACCOUNT_ERASURE_EXPERT_ADDRESS_MIGRATION.version) {
      assert(remote.has(ACCOUNT_NOTICE_DELIVERY_MIGRATION.version), 'Installed expert address requires installed account notice delivery');
      const sql = await readAccountErasureExpertAddressSql();
      await fs.writeFile(path.join(migrationsDirectory, ACCOUNT_ERASURE_EXPERT_ADDRESS_MIGRATION.filename), sql, {flag:'wx'});
      continue;
    }
    if(uses603Applications&&version===BACKUP_ADMIN_PRIVACY_MIGRATION.version){
      assert(remote.has(ACCOUNT_ERASURE_EXPERT_ADDRESS_MIGRATION.version),'Installed backup privacy requires installed predecessors');
      const sql=await readBackupAdminPrivacySql();
      await fs.writeFile(path.join(migrationsDirectory,BACKUP_ADMIN_PRIVACY_MIGRATION.filename),sql,{flag:'wx'});
      continue;
    }
    if(uses603Applications&&version===ACCOUNT_SESSION_ACTIVITY_GUARD_MIGRATION.version){
      assert(remote.has(BACKUP_ADMIN_PRIVACY_MIGRATION.version),'Installed account session guard requires installed backup privacy metadata');
      const sql=await readAccountSessionActivityGuardSql();
      await fs.writeFile(path.join(migrationsDirectory,ACCOUNT_SESSION_ACTIVITY_GUARD_MIGRATION.filename),sql,{flag:'wx'});
      continue;
    }
    if(uses603Applications&&version===STATISTICS_PREFERENCE_PROFILE_SHARE_MIGRATION.version){
      assert(remote.has(ACCOUNT_SESSION_ACTIVITY_GUARD_MIGRATION.version),'Installed preference SHARE requires installed account session guard');
      const sql=await readStatisticsPreferenceProfileShareSql();
      await fs.writeFile(path.join(migrationsDirectory,STATISTICS_PREFERENCE_PROFILE_SHARE_MIGRATION.filename),sql,{flag:'wx'});
      continue;
    }
    if(uses603Applications&&version===ACCOUNT_AUTOMATIC_ADMISSION_MIGRATION.version){
      assert(remote.has(STATISTICS_PREFERENCE_PROFILE_SHARE_MIGRATION.version),'Installed automatic account admission requires installed SQL92');
      const sql=await readAccountAutomaticAdmissionSql();
      await fs.writeFile(path.join(migrationsDirectory,ACCOUNT_AUTOMATIC_ADMISSION_MIGRATION.filename),sql,{flag:'wx'});
      continue;
    }
    assert.ok(migrationChronologicalKey(version) < firstUniqueCutoverVersion,
      `remote contains an unknown post-cutover migration ${version}; refusing to normalize history`);
    const filename = `${version}_remote_applied_history_placeholder.sql`;
    assert.ok(!source.versionToFilename.has(version), `temporary migration version already exists: ${version}`);
    await fs.writeFile(
      path.join(migrationsDirectory, filename),
      `-- Temporary CI-only placeholder for already-applied remote migration ${version}.\n-- It is never committed and contains no executable SQL.\n`,
      { encoding: 'utf8', flag: 'wx' },
    );
    placeholders.push(filename);
  }
  return Object.freeze({ placeholders: Object.freeze(placeholders) });
}

function uniqueVersions(rows, field) {
  const values = rows.map(row => row[field]).filter(Boolean);
  assert.equal(new Set(values).size, values.length, `Supabase migration list contains duplicate ${field} versions`);
  return new Set(values);
}

async function assertStatisticsPreferenceRevisionSource(migrationsDirectory) {
  const output=await buildStatisticsPreferenceRevision({migrationsDirectory});
  const file=path.join(migrationsDirectory,STATISTICS_REVISION_MIGRATION.filename);
  const stat=await fs.lstat(file);assert.ok(stat.isFile()&&!stat.isSymbolicLink());
  assert.deepEqual(await fs.readFile(file),Buffer.from(output.migration),'Exact statistics revision migration source required');
}

export async function assertSupabaseMigrationPlan({
  migrationListText,
  dryRunText,
  migrationsDirectory = MIGRATIONS_DIRECTORY,
  allowAccountAssistantPrewritePlan = false,
  allowStatisticsPreferenceRevisionPlan = false,
  allowAccountErasurePlan = false,
  allowAccountNativeReceiptPlan = false,
  allowCheckpointScalarWalkPlan = false,
  allowCheckpointDistinctPrivacyPlan = false,
} = {}) {
  ACTIVE.requireOutput(); // Fast aktiv familie; UNISSUED må ikke falde tilbage.
  assert.equal(typeof allowStatisticsPreferenceRevisionPlan,'boolean');
  assert.equal(typeof allowAccountErasurePlan,'boolean');
  assert.equal(typeof allowAccountNativeReceiptPlan,'boolean');
  if(allowAccountNativeReceiptPlan){
    assert.equal(ACTIVE.sourcePhase,'assistant-after599-successor');
    assert(!allowAccountErasurePlan&&!allowAccountAssistantPrewritePlan&&!allowStatisticsPreferenceRevisionPlan);
    assert(currentNativeActivityReceiptSourceContext(),'Exact current80 source required');
  }
  if(allowAccountErasurePlan){
    assert(['assistant-after598-successor','assistant-after599-successor'].includes(ACTIVE.sourcePhase));
    assert.equal(allowAccountAssistantPrewritePlan,false);assert.equal(allowStatisticsPreferenceRevisionPlan,false);
  }
  assert.equal(typeof allowCheckpointScalarWalkPlan,'boolean');
  assert.equal(typeof allowCheckpointDistinctPrivacyPlan, 'boolean');
  if(allowCheckpointScalarWalkPlan || allowCheckpointDistinctPrivacyPlan){
    assert(ACTIVE===INACTIVE_ASSISTANT_AFTER601_SUCCESSOR);
    assert(!allowAccountAssistantPrewritePlan&&!allowStatisticsPreferenceRevisionPlan
      &&!allowAccountErasurePlan&&!allowAccountNativeReceiptPlan);
    assert(!(allowCheckpointScalarWalkPlan && allowCheckpointDistinctPrivacyPlan));
  }
  const inspected=await inspectMigrationSources({ migrationsDirectory });
  const scalarWalk=CHECKPOINT_SCALAR_WALK_MIGRATION;
  const privacyMigrations = CHECKPOINT_PRIVACY_MIGRATIONS.filter(row => inspected.versionToFilename.has(row.version));
  const hasScalarWalk=inspected.versionToFilename.has(scalarWalk.version);
  if(hasScalarWalk||allowCheckpointScalarWalkPlan){
    assert(usesBounded603Applications(ACTIVE.sourcePhase));
    assert.equal(inspected.versionToFilename.get(scalarWalk.version),scalarWalk.filename);
    await readCheckpointScalarWalkSource(migrationsDirectory);
  }
  if(['assistant-after598-successor','assistant-after599-successor'].includes(ACTIVE.sourcePhase)&&ACCOUNT_ERASURE_APP_MIGRATION){
    assert.equal(inspected.versionToFilename.get(ACCOUNT_ERASURE_APP_MIGRATION.version),ACCOUNT_ERASURE_APP_MIGRATION.filename,
      'The active app dependency may not be omitted through a special migration view');
    const appSource=await fs.readFile(path.join(migrationsDirectory,ACCOUNT_ERASURE_APP_MIGRATION.filename),'utf8');
    assert.equal(appSource.replaceAll('\r\n','\n'),accountErasureSchema.readAccountErasureSource().sql,
      'The app plan requires the exact current normal SQL source');
  }
  const selectedAppMigrations=allowAccountErasurePlan
    ?(ACTIVE.sourcePhase==='assistant-after599-successor'?ACCOUNT_INACTIVITY_OFF_APP_MIGRATIONS:[ACCOUNT_ERASURE_APP_MIGRATION]):[];
  if(allowAccountErasurePlan&&ACTIVE.sourcePhase==='assistant-after599-successor'){
    const source=accountErasureSchema.readAccountInactivitySource();
    for(const row of source.migrations){
      assert.equal(inspected.versionToFilename.get(row.version),row.filename,'OFF app source may not be omitted or renamed');
      const staged=await fs.readFile(path.join(migrationsDirectory,row.filename),'utf8');
      assert.equal(staged.replaceAll('\r\n','\n'),row.sql,'OFF plan requires the exact current app source');
    }
  }
  if (allowStatisticsPreferenceRevisionPlan) {
    assert.equal(allowAccountAssistantPrewritePlan,false,'Statistics revision is a separate sole prewrite route');
    await assertStatisticsPreferenceRevisionSource(migrationsDirectory);
  }
  const rows = parseSupabaseMigrationList(migrationListText);
  const local = uniqueVersions(rows, 'local');
  const remote = uniqueVersions(rows, 'remote');
  if(allowAccountNativeReceiptPlan){
    for(const row of [...REQUIRED_CUTOVER_MIGRATIONS,...ACCOUNT_INACTIVITY_OFF_APP_MIGRATIONS])assert(remote.has(row.version),'Receipt requires every installed predecessor');
    const receipt=ACCOUNT_NATIVE_RECEIPT_APP_MIGRATION;assert.equal(inspected.versionToFilename.get(receipt.version),receipt.filename);
    assert.deepEqual(await fs.readFile(path.join(migrationsDirectory,receipt.filename)),await fs.readFile(path.join(MIGRATIONS_DIRECTORY,receipt.filename)),'Receipt source bytes changed');
    assert.deepEqual([...local].filter(version=>!remote.has(version)),remote.has(receipt.version)?[]:[receipt.version],'Only the exact receipt append may be pending');
  }
  // A normal/code-only installer may observe an already-installed successor,
  // never acquire its separate original-preserving recovery write authority.
  assert.ok(remote.has(nativeIdentityMigration().version),
    'NATIVE_SAMPLING_IDENTITY_RECOVERY_ROUTE_REQUIRED');
  assert.ok(remote.has(currentMemoryWarmupMigration().version),
    'CURRENT_MEMORY_WARMUP_PREWRITE_ROUTE_REQUIRED');
  assert.ok(remote.has(establishedNativeCurrentOriginMigration().version),
    'ESTABLISHED_NATIVE_CURRENT_ORIGIN_PREWRITE_ROUTE_REQUIRED');
  if(ACTIVE.sourcePhase==='assistant-after599-successor'){
    if(allowAccountErasurePlan||allowAccountNativeReceiptPlan){
      const {required}=fixedAssistantRows(migrationListText,ASSISTANT_AFTER599_ROWS);
      for(const row of required)assert(remote.has(row.version),'OFF installation requires installed601 and app600');
    }else assertAssistantAfter599MigrationsApplied(migrationListText);
  }
  if(ACTIVE===INACTIVE_ASSISTANT_AFTER601_SUCCESSOR){
    if(allowCheckpointScalarWalkPlan || allowCheckpointDistinctPrivacyPlan){
      const selected = allowCheckpointDistinctPrivacyPlan ? privacyMigrations.at(-1) : scalarWalk;
      assert(selected, 'The selected checkpoint privacy source is missing');
      fixedAssistantRows(migrationListText,ASSISTANT_AFTER601_ROWS, {
        allowPendingDistinctPrivacy: allowCheckpointDistinctPrivacyPlan,
      });
      assert.equal(inspected.versionToFilename.get(selected.version), selected.filename);
      assert(local.has(selected.version));
      if (allowCheckpointDistinctPrivacyPlan) {
        assert(remote.has(scalarWalk.version) && remote.has(TRIP_ERASURE_RECOVERY_SQL.version)
          && ACCOUNT_AUTOMATIC_OFF_MIGRATIONS.every(row => remote.has(row.version))
          && CHECKPOINT_PRIVACY_MIGRATIONS.slice(0, CHECKPOINT_PRIVACY_MIGRATIONS.indexOf(selected))
            .every(row => remote.has(row.version) && local.has(row.version)),
          'Checkpoint privacy cannot install any predecessor');
      }
      assert.deepEqual([...local].filter(version=>!remote.has(version)),
        remote.has(selected.version)?[]:[selected.version],
        'Only the selected exact checkpoint migration may be pending');
    }else assertAssistantAfter601MigrationsApplied(migrationListText);
  }
  if(BALTIC_SUCCESSORS.includes(ACTIVE))assertBalticMigrationsApplied(migrationListText,ACTIVE);
  if(ACTIVE.sourcePhase==='assistant-after598-successor'){
    assert.ok(remote.has(assistantAfter598Migration().version),'ASSISTANT_AFTER598_PREWRITE_ROUTE_REQUIRED');
    assertAssistantAfter598MigrationsApplied(migrationListText,{allowPendingAccountErasure:allowAccountErasurePlan});
  }
  if(ACTIVE.sourcePhase==='assistant-mixed-after597-successor'){
    assert.ok(remote.has(assistantAfter597Migration().version),'ASSISTANT_AFTER597_PREWRITE_ROUTE_REQUIRED');
    assertAssistantAfter597MigrationsApplied(migrationListText);
  }
  if(ACTIVE.sourcePhase==='scalar597-later-h0-original594-successor'){
    assert.ok(remote.has(scalar597LaterH0Migration().version),'SCALAR597_LATER_H0_PREWRITE_ROUTE_REQUIRED');
    assertScalar597LaterH0MigrationsApplied(migrationListText);
  }
  if(ACTIVE.sourcePhase==='assistant-installed593-origin591-successor'){
    assert.ok(remote.has(installed593Original591Migration().version),'INSTALLED593_ORIGINAL591_PREWRITE_ROUTE_REQUIRED');
    assertInstalled593Original591MigrationsApplied(migrationListText);
  }
  if(ACTIVE.sourcePhase==='assistant-public591-successor'){
    assert.ok(remote.has(assistantPublic591SuccessorMigration().version),'ASSISTANT_PUBLIC591_SUCCESSOR_PREWRITE_ROUTE_REQUIRED');
    assertAssistantPublic591SuccessorMigrationsApplied(migrationListText);
  }
  if(ACTIVE.sourcePhase==='assistant-public590-successor'){
    assert.ok(remote.has(assistantPublic590SuccessorMigration().version),'ASSISTANT_PUBLIC590_SUCCESSOR_PREWRITE_ROUTE_REQUIRED');
    assertAssistantPublic590SuccessorMigrationsApplied(migrationListText);
  }
  if(ACTIVE.sourcePhase==='assistant-public588-successor'){
    assert.ok(remote.has(assistantPublic588SuccessorMigration().version),'ASSISTANT_PUBLIC588_SUCCESSOR_PREWRITE_ROUTE_REQUIRED');
    assertAssistantPublic588SuccessorMigrationsApplied(migrationListText);
  }
  assert.ok(remote.has(assistantPublic587SuccessorMigration().version),'ASSISTANT_PUBLIC587_SUCCESSOR_PREWRITE_ROUTE_REQUIRED');
  if(!['assistant-public588-successor','assistant-public590-successor','assistant-public591-successor','assistant-installed593-origin591-successor','scalar597-later-h0-original594-successor','assistant-mixed-after597-successor','assistant-after598-successor','assistant-after599-successor','assistant-after601-successor',...BALTIC_SUCCESSORS.map(profile=>profile.sourcePhase)].includes(ACTIVE.sourcePhase))assertAssistantPublic587SuccessorMigrationsApplied(migrationListText);
  const plannedMigrations = allowAccountNativeReceiptPlan
    ? [...REQUIRED_CUTOVER_MIGRATIONS,ACCOUNT_NATIVE_RECEIPT_APP_MIGRATION]
    : allowAccountErasurePlan? [...REQUIRED_CUTOVER_MIGRATIONS,...selectedAppMigrations]
    : allowCheckpointDistinctPrivacyPlan ? [...REQUIRED_CUTOVER_MIGRATIONS, scalarWalk, ...privacyMigrations]
    : hasScalarWalk? [...REQUIRED_CUTOVER_MIGRATIONS,scalarWalk] : REQUIRED_CUTOVER_MIGRATIONS;
  const requiredVersions = new Set(plannedMigrations.map(item => item.version));

  for (const migration of REQUIRED_CUTOVER_MIGRATIONS) {
    assert.ok(local.has(migration.version), `Supabase CLI did not see required local migration ${migration.filename}`);
  }

  const pending = [...local].filter(version => !remote.has(version));
  if(allowAccountErasurePlan){
    for(const row of REQUIRED_CUTOVER_MIGRATIONS)assert(remote.has(row.version),'OFF installation requires every actual installed predecessor');
    for(const row of selectedAppMigrations)assert(local.has(row.version));
    assert.deepEqual(pending,selectedAppMigrations.filter(row=>!remote.has(row.version)).map(row=>row.version),
      'Only the selected finite OFF app catalogue may be pending');
  }
  if (pending.includes(STATISTICS_REVISION_MIGRATION.version)) {
    assert.equal(allowStatisticsPreferenceRevisionPlan,true,'Pending statistics revision requires its named prewrite route');
  }
  if (allowStatisticsPreferenceRevisionPlan) {
    assert.ok(local.has(STATISTICS_REVISION_MIGRATION.version));
    for (const migration of REQUIRED_CUTOVER_MIGRATIONS) assert.ok(remote.has(migration.version),'Statistics revision cannot install older migrations');
    assert.ok(remote.has(STATISTICS_REVISION_PREDECESSOR));
    assert.deepEqual(pending,remote.has(STATISTICS_REVISION_MIGRATION.version)?[]:[STATISTICS_REVISION_MIGRATION.version]);
  }
  if (pending.includes(ACCOUNT_ASSISTANT_MIGRATION.version)) {
    assert.equal(allowAccountAssistantPrewritePlan, true,
      'Pending account/assistant successor requires its exact prewrite route');
  }
  const unexpectedPending = pending.filter(version => !requiredVersions.has(version));
  assert.deepEqual(unexpectedPending, [],
    `refusing db push with unexpected pending migrations: ${unexpectedPending.join(', ')}`);
  for (let index = 1; index < REQUIRED_CUTOVER_MIGRATIONS.length; index += 1) {
    const earlier = REQUIRED_CUTOVER_MIGRATIONS[index - 1].version;
    const later = REQUIRED_CUTOVER_MIGRATIONS[index].version;
    assert.ok(!(remote.has(later) && !remote.has(earlier)),
      `remote cutover migration order is inconsistent: ${later} is applied before ${earlier}`);
  }

  const dryRunFilenames = parseSupabaseDryRunMigrationFilenames(dryRunText);
  const expectedPendingFilenames = plannedMigrations
    .filter(migration => pending.includes(migration.version))
    .map(migration => migration.filename);
  assert.deepEqual(dryRunFilenames, expectedPendingFilenames,
    'Supabase db push --dry-run did not propose exactly the pending required migrations in order');
  return Object.freeze({
    pendingVersions: Object.freeze(pending.sort()),
    alreadyAppliedVersions: Object.freeze([...requiredVersions].filter(version => remote.has(version)).sort()),
  });
}

export function assertSupabaseMigrationsApplied(migrationListText,{requireAccountErasure=false,requireAccountNativeReceipt=false}={}) {
  assert.equal(typeof requireAccountNativeReceipt,'boolean');
  if(requireAccountNativeReceipt){
    assert.equal(ACTIVE.sourcePhase,'assistant-after599-successor');assert.equal(requireAccountErasure,false);
    assert(currentNativeActivityReceiptSourceContext());
  }
  assert.equal(typeof requireAccountErasure,'boolean');
  if(ACTIVE.sourcePhase==='assistant-after598-successor')assertAssistantAfter598MigrationsApplied(migrationListText);
  else if(ACTIVE.sourcePhase==='assistant-after599-successor')assertAssistantAfter599MigrationsApplied(migrationListText);
  else if(ACTIVE===INACTIVE_ASSISTANT_AFTER601_SUCCESSOR)assertAssistantAfter601MigrationsApplied(migrationListText);
  else if(BALTIC_SUCCESSORS.includes(ACTIVE))assertBalticMigrationsApplied(migrationListText,ACTIVE);
  else if(ACTIVE.sourcePhase==='assistant-mixed-after597-successor')assertAssistantAfter597MigrationsApplied(migrationListText);
  else if(ACTIVE.sourcePhase==='scalar597-later-h0-original594-successor')assertScalar597LaterH0MigrationsApplied(migrationListText);
  else if(ACTIVE.sourcePhase==='assistant-installed593-origin591-successor')assertInstalled593Original591MigrationsApplied(migrationListText);
  else if(ACTIVE.sourcePhase==='assistant-public591-successor')assertAssistantPublic591SuccessorMigrationsApplied(migrationListText);
  else if(ACTIVE.sourcePhase==='assistant-public590-successor')assertAssistantPublic590SuccessorMigrationsApplied(migrationListText);
  else if(ACTIVE.sourcePhase==='assistant-public588-successor')assertAssistantPublic588SuccessorMigrationsApplied(migrationListText);
  else assertAssistantPublic587SuccessorMigrationsApplied(migrationListText);
  const rows = parseSupabaseMigrationList(migrationListText);
  const local = uniqueVersions(rows, 'local');
  const remote = uniqueVersions(rows, 'remote');
  const requiredVersions = REQUIRED_CUTOVER_MIGRATIONS.map(item => item.version);
  if(ACTIVE===INACTIVE_ASSISTANT_AFTER601_SUCCESSOR&&local.has(CHECKPOINT_SCALAR_WALK_MIGRATION.version)){
    requiredVersions.push(CHECKPOINT_SCALAR_WALK_MIGRATION.version);
  }
  if (ACTIVE === INACTIVE_ASSISTANT_AFTER601_SUCCESSOR) {
    for (const {version} of CHECKPOINT_PRIVACY_MIGRATIONS) {
      if (local.has(version)) requiredVersions.push(version);
    }
  }
  if (ACTIVE === INACTIVE_ASSISTANT_AFTER601_SUCCESSOR && local.has(TRIP_ERASURE_RECOVERY_SQL.version)) {
    requiredVersions.push(TRIP_ERASURE_RECOVERY_SQL.version);
    for (const {version} of ACCOUNT_AUTOMATIC_OFF_MIGRATIONS) {
      if (local.has(version)) requiredVersions.push(version);
    }
  }
  for (const version of requiredVersions) {
    assert.ok(local.has(version), `required local migration ${version} disappeared after db push`);
    assert.ok(remote.has(version), `required migration ${version} was not recorded remotely after db push`);
  }
  const pending = [...local].filter(version => !remote.has(version));
  assert.deepEqual(pending, [], `pending migrations remain after db push: ${pending.join(', ')}`);
  if(requireAccountErasure){
    assert(['assistant-after598-successor','assistant-after599-successor'].includes(ACTIVE.sourcePhase));
    const selected=ACTIVE.sourcePhase==='assistant-after599-successor'?ACCOUNT_INACTIVITY_OFF_APP_MIGRATIONS:[ACCOUNT_ERASURE_APP_MIGRATION];
    for(const row of selected)assert(local.has(row.version)&&remote.has(row.version),
      'Every selected OFF app migration must actually be applied');
  }
  if(requireAccountNativeReceipt)for(const row of [...ACCOUNT_INACTIVITY_OFF_APP_MIGRATIONS,ACCOUNT_NATIVE_RECEIPT_APP_MIGRATION])
    assert(local.has(row.version)&&remote.has(row.version),'Receipt and all OFF predecessors must be applied');
  return Object.freeze({ appliedVersions: Object.freeze([...requiredVersions]) });
}

function expectedRpcBody(binding, candidate) {
  return {
    p_model_id: binding.modelId,
    p_state_schema_version: binding.stateSchemaVersion,
    p_variant_id: binding.variantId,
    p_profile_id: binding.profileId,
    p_component_schema_id: binding.componentSchemaId,
    p_explanation_schema_id: binding.explanationSchemaId,
    p_ranking_policy_id: binding.rankingPolicyId,
    p_best_time_policy_id: binding.bestTimePolicyId,
    p_presentation_policy_id: binding.presentationPolicyId,
    p_model_contract_sha256: binding.modelContractSha256,
    p_model_bundle_sha256: binding.modelBundleSha256,
    p_candidate_model_id: candidate.modelId,
    p_candidate_state_schema_version: candidate.stateSchemaVersion,
    p_candidate_variant_id: candidate.variantId,
    p_candidate_profile_id: candidate.profileId,
    p_candidate_component_schema_id: candidate.componentSchemaId,
    p_candidate_explanation_schema_id: candidate.explanationSchemaId,
    p_candidate_ranking_policy_id: candidate.rankingPolicyId,
    p_candidate_best_time_policy_id: candidate.bestTimePolicyId,
    p_candidate_presentation_policy_id: candidate.presentationPolicyId,
    p_candidate_model_contract_sha256: candidate.modelContractSha256,
    p_candidate_model_bundle_sha256: candidate.modelBundleSha256,
  };
}

function assertDatabaseReadback(
  value,
  expectedPolicy,
  expectedActiveAdmissionPolicy,
) {
  assertExactKeys(value, [
    'schemaVersion', 'tripSchemaVersion', 'appliedMigrationVersions',
    'tripBindingPolicy', 'tripActiveAdmissionPolicy', 'checks',
  ], 'database cutover readback');
  assert.equal(value.schemaVersion, DATABASE_READBACK_SCHEMA);
  assert.equal(value.tripSchemaVersion, 3);
  assert.deepEqual(value.appliedMigrationVersions,
    REQUIRED_CUTOVER_MIGRATIONS.slice(0, 3).map(item => item.version),
    'trip database readback is missing its exact applied migrations');
  assertExactKeys(value.tripBindingPolicy, ['id', 'definition'],
    'database trip binding policy readback');
  assert.equal(value.tripBindingPolicy.id, expectedPolicy.id,
    'database trip binding policy id is incompatible');
  assert.equal(
    sha256(normaliseTripBindingPolicyDefinition(value.tripBindingPolicy.definition)),
    expectedPolicy.sha256,
    'database trip binding policy definition hash drifted',
  );
  assertExactKeys(value.tripActiveAdmissionPolicy,
    ['id', 'definition', 'triggerFunctionDefinition', 'triggerDefinition'],
    'database active trip admission policy readback');
  assert.equal(value.tripActiveAdmissionPolicy.id, expectedActiveAdmissionPolicy.id,
    'database active trip admission policy id is incompatible');
  assert.equal(
    sha256(`${normaliseTripBindingPolicyDefinition(value.tripActiveAdmissionPolicy.definition)}\n-- trigger-function --\n${normaliseTripBindingPolicyDefinition(value.tripActiveAdmissionPolicy.triggerFunctionDefinition)}`),
    expectedActiveAdmissionPolicy.sha256,
    'database active trip admission policy definition hash drifted',
  );
  const activeTriggerDefinition = String(
    value.tripActiveAdmissionPolicy.triggerDefinition ?? '',
  ).replaceAll('"', '').replace(/\s+/g, ' ').trim();
  assert.match(activeTriggerDefinition,
    /^CREATE TRIGGER ravradar_observations_active_v3_binding_trigger BEFORE INSERT OR UPDATE OF schema_version, model_version, calibration_features, calibration_eligible, actual_zone_id, actual_coastal_part_id, forecast_zone_id, forecast_coastal_part_id ON (?:public\.)?observations FOR EACH ROW EXECUTE FUNCTION (?:public\.)?ravradar_observation_require_active_v3_binding\(\);?$/i,
    'database active trip admission trigger definition is incompatible');
  assertExactKeys(value.checks, [
    'schemaVersionConstraintPresent',
    'dataQualityConstraintPresent',
    'nestedPrivacyConstraintPresent',
    'tripV3ConstraintPresent',
    'tripV3ConstraintValidatedAgainstHistoricalRows',
    'tripIdIndexPresent',
    'bindingPolicyDefinitionPresent',
    'bindingTruthCalledForBothModels',
    'activeBindingAdmissionDefinitionPresent',
    'activeBindingTriggerPresent',
    'activeBindingTriggerCallsGateExactlyOnce',
    'bindingGateCalledExactlyOnce',
    'integratedModelBindingPresent',
    'integratedProxyCeilingBindingPresent',
    'integratedMissingCalibrationCeilingRejected',
    'candidateGRollbackBindingPresent',
    'unknownModelBindingRejected',
    'exactModelBindingPresent',
  ], 'database cutover checks');
  for (const key of [
    'schemaVersionConstraintPresent',
    'dataQualityConstraintPresent',
    'nestedPrivacyConstraintPresent',
    'tripV3ConstraintPresent',
    'tripIdIndexPresent',
    'bindingPolicyDefinitionPresent',
    'bindingTruthCalledForBothModels',
    'activeBindingAdmissionDefinitionPresent',
    'activeBindingTriggerPresent',
    'activeBindingTriggerCallsGateExactlyOnce',
    'bindingGateCalledExactlyOnce',
    'integratedModelBindingPresent',
    'integratedProxyCeilingBindingPresent',
    'integratedMissingCalibrationCeilingRejected',
    'candidateGRollbackBindingPresent',
    'unknownModelBindingRejected',
    'exactModelBindingPresent',
  ]) assert.equal(value.checks[key], true, `database cutover check failed: ${key}`);
  assert.equal(typeof value.checks.tripV3ConstraintValidatedAgainstHistoricalRows, 'boolean');
  return true;
}

function assertCheckpointDatabaseReadback(value, expectedCheckpointContract, expectedMigrationVersion=LATEST_RAVSCORE_BINDING_MIGRATION.version) {
  assertExactKeys(value, [
    'schemaVersion', 'appliedMigrationVersion', 'checkpointContract', 'checks',
  ], 'checkpoint database readback');
  assert.equal(value.schemaVersion, CHECKPOINT_DATABASE_READBACK_SCHEMA);
  assert.equal(value.appliedMigrationVersion, expectedMigrationVersion,
    'checkpoint database readback is missing its applied migration');
  assertExactKeys(value.checkpointContract, ['id', 'definition'],
    'database checkpoint CAS contract readback');
  assert.equal(value.checkpointContract.id, expectedCheckpointContract.id,
    'database checkpoint CAS contract id is incompatible');
  assert.equal(
    sha256(normaliseTripBindingPolicyDefinition(value.checkpointContract.definition)),
    expectedCheckpointContract.sha256,
    'database checkpoint CAS contract definition hash drifted',
  );
  const expectedChecks = [
    'checkpointContractDefinitionPresent',
    'checkpointCanonicalTimeHelperStableSecurityInvoker',
    'checkpointHistoryExclusionInstalled',
    'checkpointDirectPayloadReadRestricted',
    'checkpointCasSecurityDefiner',
    'checkpointCasStatementTimeout55Seconds',
    'checkpointCasServiceRoleExecutable',
    'checkpointCasAnonymousExecutionRejected',
    'checkpointValidatorExecutionRestricted',
    'checkpointFunctionsSearchPathLocked',
  ];
  assertExactKeys(value.checks, expectedChecks, 'checkpoint database checks');
  for (const key of expectedChecks) {
    assert.equal(value.checks[key], true, `checkpoint database check failed: ${key}`);
  }
  return true;
}

function requiredSupabaseConfiguration({ requireServiceRole = true } = {}) {
  const url = String(process.env.SUPABASE_URL || PUBLIC_CONFIG.supabaseUrl || '').trim().replace(/\/$/, '');
  const serviceRoleKey = String(process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  const publishableKey = String(process.env.SUPABASE_PUBLISHABLE_KEY || PUBLIC_CONFIG.supabasePublishableKey || '').trim();
  assert.ok(url, 'SUPABASE_URL is required');
  if (requireServiceRole) assert.ok(serviceRoleKey, 'SUPABASE_SERVICE_ROLE_KEY is required');
  assert.ok(publishableKey, 'Supabase publishable key is required');
  return Object.freeze({ url, serviceRoleKey, publishableKey });
}

async function readJsonResponse(response, label) {
  const text = await response.text();
  let value;
  try { value = text ? JSON.parse(text) : null; }
  catch { throw new Error(`${label} returned invalid JSON`); }
  if (!response.ok) {
    const code = value && typeof value === 'object' ? String(value.code || value.error || '') : '';
    throw new Error(`${label} failed with HTTP ${response.status}${code ? ` (${code.slice(0, 80)})` : ''}`);
  }
  return value;
}

export async function verifyIntegratedDatabaseReadback({
  url,
  serviceRoleKey,
  fetchImpl = globalThis.fetch,
  modelBinding = null,
  candidateModelBinding = null,
  tripBindingPolicy = null,
  tripActiveAdmissionPolicy = null, sourcePhase = DEFAULT_CUTOVER_SOURCE_PHASE,
  checkpointScalarWalkInstalled = sourcePhase==='assistant-after601-successor',
  checkpointDistinctPrivacyInstalled,
  checkpointBoundedPrivacyInstalled,
} = {}) {
  assert.equal(typeof checkpointScalarWalkInstalled,'boolean');
  if(checkpointScalarWalkInstalled)assert.equal(sourcePhase,'assistant-after601-successor');
  if (checkpointDistinctPrivacyInstalled !== undefined) {
    assert.equal(typeof checkpointDistinctPrivacyInstalled, 'boolean');
    assert(checkpointScalarWalkInstalled);
  }
  if (checkpointBoundedPrivacyInstalled !== undefined) {
    assert.equal(typeof checkpointBoundedPrivacyInstalled, 'boolean');
    assert.equal(checkpointDistinctPrivacyInstalled, true);
  }
  assert(['native0600','current-memory-warmup','established-native-current-origin','last-mile-enclosure','account-statistics-assistant','native-original-continuity','assistant-later-h0','assistant-public587-successor','assistant-public588-successor','assistant-public590-successor','assistant-public591-successor','assistant-installed593-origin591-successor','scalar597-later-h0-original594-successor','assistant-mixed-after597-successor','assistant-after598-successor','assistant-after599-successor','assistant-after601-successor',...BALTIC_SUCCESSORS.map(profile=>profile.sourcePhase)].includes(sourcePhase));
  const baltic = balticSuccessorForSourcePhase(sourcePhase);
  baltic?.requireOutput();
  if(sourcePhase === 'current-memory-warmup')requireCurrentMemoryWarmupOutput();
  if(sourcePhase === 'established-native-current-origin')requireEstablishedNativeCurrentOriginOutput();
  if(sourcePhase === 'assistant-after598-successor')requireAssistantAfter598Output();
  if(sourcePhase === 'assistant-after599-successor')requireAssistantAfter599Output();
  if(sourcePhase === 'assistant-after601-successor')INACTIVE_ASSISTANT_AFTER601_SUCCESSOR.requireOutput();
  if(sourcePhase === 'assistant-mixed-after597-successor')requireAssistantAfter597Output();
  if(sourcePhase === 'scalar597-later-h0-original594-successor')requireScalar597LaterH0Output();
  if(sourcePhase === 'assistant-installed593-origin591-successor')requireInstalled593Original591Output();
  if(sourcePhase === 'assistant-public591-successor')requireAssistantPublic591SuccessorOutput();
  if(sourcePhase === 'assistant-public590-successor')requireAssistantPublic590SuccessorOutput();
  if(sourcePhase === 'assistant-public588-successor')requireAssistantPublic588SuccessorOutput();
  if(sourcePhase === 'assistant-public587-successor')requireAssistantPublic587SuccessorOutput();
  if(sourcePhase === 'assistant-later-h0')requireAssistantLaterH0Output();
  if(sourcePhase === 'native-original-continuity')requireNativeOriginalContinuityOutput();
  if(sourcePhase === 'account-statistics-assistant')requireAccountStatisticsAssistantOutput();
  if(sourcePhase === 'last-mile-enclosure')requireLastMileEnclosureOutput();
  assert.ok(typeof fetchImpl === 'function', 'fetch is required');
  assert.ok(url && serviceRoleKey, 'Supabase URL and service role are required for database readback');
  const binding = modelBinding ?? ravScoreModelBinding();
  const candidate = candidateModelBinding ?? candidateGRollbackModelBinding();
  assertExactKeys(binding, MODEL_BINDING_FIELDS, 'database expected integrated binding');
  assertExactKeys(candidate, MODEL_BINDING_FIELDS, 'database expected Candidate binding');
  const baseUrl = String(url).replace(/\/$/, '');
  const response = await fetchImpl(`${baseUrl}/rest/v1/rpc/ravradar_integrated_cutover_contract`, {
    method: 'POST',
    headers: buildSupabaseAdminHeaders(serviceRoleKey),
    body: JSON.stringify(expectedRpcBody(binding, candidate)),
  });
  const value = await readJsonResponse(response, 'integrated database metadata readback');
  const expectedPolicy = tripBindingPolicy ?? await expectedTripBindingPolicy({sourcePhase});
  const expectedActiveAdmissionPolicy = tripActiveAdmissionPolicy
    ?? await expectedTripActiveAdmissionPolicy();
  const previousCheckpointContract = checkpointScalarWalkInstalled
    ? await expectedCheckpointScalarWalkContract()
    : await expectedCheckpointCasContract({sourcePhase});
  assertDatabaseReadback(value, expectedPolicy, expectedActiveAdmissionPolicy);
  const checkpointResponse = await fetchImpl(
    `${baseUrl}/rest/v1/rpc/ravradar_ravscore_checkpoint_contract`,
    {
      method: 'POST',
      headers: buildSupabaseAdminHeaders(serviceRoleKey),
      body: '{}',
    },
  );
  const checkpointValue = await readJsonResponse(
    checkpointResponse,
    'checkpoint database metadata readback',
  );
  const reportedDefinition = checkpointValue?.checkpointContract?.definition;
  const reportedSha = typeof reportedDefinition === 'string'
    ? sha256(normaliseTripBindingPolicyDefinition(reportedDefinition)) : null;
  const useDistinctPrivacy = checkpointDistinctPrivacyInstalled ?? (
    checkpointScalarWalkInstalled && reportedSha !== null && reportedSha !== previousCheckpointContract.sha256
  );
  let expectedCheckpointContract = previousCheckpointContract;
  if (useDistinctPrivacy) {
    const distinct = await readCheckpointDistinctPrivacySource();
    expectedCheckpointContract = replaceCheckpointPrivacyContract(previousCheckpointContract, distinct,
      '2aff2a4bf3ac0b29eeffeccdd96dfaaf1e1597c28adf257c1b74fee0b1d04258');
    // Normal callers accept exact old and new definitions during installation.
    // Installer callers use their verified ledger to enforce a single definition.
    const useBounded = checkpointBoundedPrivacyInstalled ?? (
      checkpointDistinctPrivacyInstalled === undefined && reportedSha !== expectedCheckpointContract.sha256
      && await latestCheckpointPrivacyMigration() === CHECKPOINT_BOUNDED_PRIVACY_MIGRATION
    );
    if (useBounded) expectedCheckpointContract = await boundedPrivacyContract(expectedCheckpointContract, MIGRATIONS_DIRECTORY);
  }
  // The installed 603 RPC returns the original binding marker after checking
  // its own migration row. Baltic successors report their own migration version.
  const expectedMigrationVersion = baltic
    ? baltic.migration().version
    : LATEST_RAVSCORE_BINDING_MIGRATION.version;
  assertCheckpointDatabaseReadback(checkpointValue, expectedCheckpointContract, expectedMigrationVersion);
  return value;
}

function expectedAssistantHeaders(binding) {
  return Object.freeze({
    [ASSISTANT_BINDING_HEADERS.modelId]: binding.modelId,
    [ASSISTANT_BINDING_HEADERS.stateSchemaVersion]: binding.stateSchemaVersion,
    [ASSISTANT_BINDING_HEADERS.modelContractSha256]: binding.modelContractSha256,
    [ASSISTANT_BINDING_HEADERS.modelBundleSha256]: binding.modelBundleSha256,
    [ASSISTANT_BINDING_HEADERS.knowledgeSchema]: binding.knowledgeSchema,
    [ASSISTANT_BINDING_HEADERS.knowledgeSha256]: binding.knowledgeSha256,
  });
}

export async function verifyTripStorageEdgeBoundaries({
  url,
  publishableKey,
  fetchImpl = globalThis.fetch,
} = {}) {
  assert.ok(typeof fetchImpl === 'function', 'fetch is required');
  assert.ok(url && publishableKey, 'Supabase URL and publishable key are required for trip Edge checks');
  const baseUrl = String(url).replace(/\/$/, '');
  async function invoke(functionName, { origin, method = 'POST', body = '{}' } = {}) {
    return fetchImpl(`${baseUrl}/functions/v1/${functionName}`, {
      method,
      headers: {
        apikey: publishableKey,
        authorization: `Bearer ${publishableKey}`,
        origin,
        ...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(method === 'POST' ? { body } : {}),
    });
  }

  for (const functionName of ['submit-observation', 'trip-log']) {
    const preflight = await invoke(functionName, { origin: PUBLIC_ORIGIN, method: 'OPTIONS' });
    assert.equal(preflight.status, 204, `${functionName}: allowed CORS preflight returned ${preflight.status}`);
    assert.equal(preflight.headers.get('access-control-allow-origin'), PUBLIC_ORIGIN,
      `${functionName}: allowed CORS preflight did not expose the public origin`);
    const foreign = await invoke(functionName, { origin: 'https://example.invalid', method: 'OPTIONS' });
    assert.equal(foreign.status, 403, `${functionName}: foreign origin was not rejected`);
    assert.equal(foreign.headers.get('access-control-allow-origin'), null,
      `${functionName}: foreign origin received an allow-origin header`);
  }

  const unauthenticatedLog = await invoke('trip-log', {
    origin: PUBLIC_ORIGIN,
    body: JSON.stringify({ limit: 1 }),
  });
  assert.equal(unauthenticatedLog.status, 401,
    `trip-log accepted an unauthenticated read (${unauthenticatedLog.status})`);
  const unauthenticatedBody = await assistantJson(unauthenticatedLog, 'trip-log unauthenticated boundary');
  assert.equal(unauthenticatedBody?.error, 'LOGIN_REQUIRED', 'trip-log safe login error is missing');

  const invalidObservation = await invoke('submit-observation', { origin: PUBLIC_ORIGIN });
  assert.equal(invalidObservation.status, 400,
    `submit-observation field gate returned ${invalidObservation.status}`);
  return true;
}

function assertAssistantResponseBinding(response, expectedHeaders, { required = true } = {}) {
  const present = Object.keys(expectedHeaders).filter(name => response.headers.get(name) !== null);
  if (present.length > 0 && present.length !== Object.keys(expectedHeaders).length) {
    throw new Error('assistant returned a partial model/knowledge binding header set');
  }
  if (required) assert.equal(present.length, Object.keys(expectedHeaders).length,
    'assistant did not return the required integrated model/knowledge binding headers');
  if (present.length) {
    for (const [name, expected] of Object.entries(expectedHeaders)) {
      assert.equal(response.headers.get(name), expected, `assistant binding header mismatch: ${name}`);
    }
    const exposed = new Set(String(response.headers.get('access-control-expose-headers') || '')
      .toLowerCase().split(',').map(value => value.trim()).filter(Boolean));
    for (const name of Object.keys(expectedHeaders)) {
      assert.ok(exposed.has(name), `assistant binding header is not CORS-exposed: ${name}`);
    }
  }
  return present.length > 0;
}

async function assistantJson(response, label) {
  let body;
  try { body = await response.json(); }
  catch { throw new Error(`${label} returned invalid JSON`); }
  return body;
}

export async function verifyIntegratedAssistantEdge({
  url,
  publishableKey,
  fetchImpl = globalThis.fetch,
  requireBinding = true,
  assistantBinding: sealedAssistantBinding = null,
  modelBinding: sealedModelBinding = null,
} = {}) {
  assert.ok(typeof fetchImpl === 'function', 'fetch is required');
  assert.ok(url && publishableKey, 'Supabase URL and publishable key are required for assistant readback');
  const assistantBinding = sealedAssistantBinding ?? await expectedAssistantBinding();
  const endpoint = `${String(url).replace(/\/$/, '')}/functions/v1/${ASSISTANT_FUNCTION}`;
  const headers = {
    apikey: publishableKey,
    authorization: `Bearer ${publishableKey}`,
    origin: PUBLIC_ORIGIN,
  };
  const response = await fetchImpl(endpoint, { method: 'OPTIONS', headers });
  assert.equal(response.status, 204, `assistant CORS metadata check returned ${response.status}`);
  assert.equal(response.headers.get('access-control-allow-origin'), PUBLIC_ORIGIN,
    'assistant CORS metadata check did not allow the public origin');

  const expectedHeaders = expectedAssistantHeaders(assistantBinding);
  const bindingPresent = assertAssistantResponseBinding(response, expectedHeaders, { required: requireBinding });

  const foreign = await fetchImpl(endpoint, {
    method: 'OPTIONS',
    headers: { ...headers, origin: 'https://example.invalid' },
  });
  assert.equal(foreign.status, 403, 'assistant accepted a foreign CORS origin');
  assert.equal(foreign.headers.get('access-control-allow-origin'), null,
    'assistant exposed an allow-origin header to a foreign origin');

  if (requireBinding) {
    const exactBinding = sealedModelBinding ?? ravScoreModelBinding();
    assertExactKeys(exactBinding, MODEL_BINDING_FIELDS,
      'assistant expected exact model binding');
    const basePayload = Object.freeze({
      question: 'Hvad er hovedstaden i Frankrig?',
      locale: 'da',
    });
    const cases = [
      ['missing', undefined],
      ['extra', { ...exactBinding, unexpected: 'forbidden' }],
      ['mismatch', { ...exactBinding, modelBundleSha256: '0'.repeat(64) }],
    ];
    for (const [label, modelBinding] of cases) {
      const context = modelBinding === undefined ? {} : { modelBinding };
      const rejected = await fetchImpl(endpoint, {
        method: 'POST',
        headers: { ...headers, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...basePayload, context }),
      });
      assert.equal(rejected.status, 409, `assistant accepted ${label} model binding (${rejected.status})`);
      assertAssistantResponseBinding(rejected, expectedHeaders);
      assert.deepEqual(await assistantJson(rejected, `assistant ${label}-binding rejection`),
        { error: 'MODEL_BINDING_MISMATCH' },
        `assistant ${label}-binding rejection body is incompatible`);
    }

    const accepted = await fetchImpl(endpoint, {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...basePayload, context: { modelBinding: exactBinding } }),
    });
    assert.equal(accepted.status, 200, `assistant rejected the exact model binding (${accepted.status})`);
    assertAssistantResponseBinding(accepted, expectedHeaders);
    const acceptedBody = await assistantJson(accepted, 'assistant exact-binding fixed refusal');
    assertExactKeys(acceptedBody, ['answer'], 'assistant exact-binding fixed refusal');
    assert.ok(typeof acceptedBody.answer === 'string' && acceptedBody.answer.trim(),
      'assistant exact-binding fixed refusal has no safe answer');
  }
  return Object.freeze({ bindingPresent, assistantBinding });
}

async function readReadinessDocument({ url, serviceRoleKey, fetchImpl }) {
  const endpoint = `${String(url).replace(/\/$/, '')}/rest/v1/admin_documents`;
  const response = await fetchImpl(
    `${endpoint}?select=payload&document_key=eq.${encodeURIComponent(READINESS_DOCUMENT_KEY)}&limit=1`,
    { headers: buildSupabaseAdminHeaders(serviceRoleKey) },
  );
  const rows = await readJsonResponse(response, 'protected integrated readiness readback');
  assert.ok(Array.isArray(rows), 'protected integrated readiness readback was not a row list');
  return rows[0]?.payload ?? null;
}

function assertReadinessDocument(actual, expected) {
  assert.ok(actual, 'protected integrated cutover readiness document is missing');
  assert.equal(stableJson(actual), stableJson(expected),
    'protected integrated cutover readiness document does not match the exact source/model/backend binding');
  return true;
}

function assertSealedModelBindingShape(binding, label) {
  assertExactKeys(binding, MODEL_BINDING_FIELDS, label);
  for (const field of MODEL_BINDING_FIELDS.slice(0, 9)) {
    assert.match(String(binding[field] ?? ''), /^[A-Za-z0-9][A-Za-z0-9._:-]{0,255}$/,
      `${label} has an invalid ${field}`);
  }
  assert.match(String(binding.modelContractSha256 ?? ''), SHA256_PATTERN,
    `${label} has an invalid contract digest`);
  assert.match(String(binding.modelBundleSha256 ?? ''), SHA256_PATTERN,
    `${label} has an invalid implementation digest`);
}

function assertSealedCentralProfile(profile, binding) {
  assertExactKeys(profile, [
    'schemaVersion', 'sourceVersion', 'switchVersion', 'requestedProfileId',
    'activeModelId', 'stateSchemaVersion', 'variantId', 'profileId',
    'componentSchemaId', 'explanationSchemaId', 'rankingPolicyId',
    'bestTimePolicyId', 'presentationPolicyId', 'modelContractSha256',
    'modelBundleSha256', 'rollbackModelId', 'runtimeFallbackModelId',
    'modelActivationEnabled', 'automaticActivationAllowed',
    'publicAvailabilityPolicy', 'crossModelRuntimeFallbackAllowed',
    'migrationRequiredAtFirstCutover', 'status', 'activationAuthority', 'evidence',
  ], 'sealed readiness central profile');
  assertExactKeys(profile.evidence, [
    'decisionId', 'exactHeadValidationRequired', 'freshProductionValidationRequired',
  ], 'sealed readiness central profile evidence');
  assert.match(String(profile.sourceVersion ?? ''), /^\d+\.\d+\.\d+$/,
    'sealed readiness central profile sourceVersion is invalid');
  assert.equal(profile.schemaVersion, '3.0.0');
  assert.equal(profile.switchVersion, 'RAVSCORE-PROFILE-SWITCH-INTEGRATED-1.0.0');
  assert.equal(profile.requestedProfileId, binding.modelId);
  assert.equal(profile.activeModelId, binding.modelId);
  for (const field of MODEL_BINDING_FIELDS.slice(1)) {
    assert.equal(profile[field], binding[field],
      `sealed readiness central profile differs at ${field}`);
  }
  assert.equal(profile.runtimeFallbackModelId, null);
  assert.equal(profile.rollbackModelId, candidateGRollbackModelBinding().modelId);
  assert.equal(profile.modelActivationEnabled, true);
  assert.equal(profile.automaticActivationAllowed, false);
  assert.equal(profile.publicAvailabilityPolicy, 'integrated-model-local-fail-closed');
  assert.equal(profile.crossModelRuntimeFallbackAllowed, false);
  assert.equal(profile.migrationRequiredAtFirstCutover, true);
  assert.equal(profile.status, 'owner-approved-integrated-model-only-local-fail-closed');
  assert.equal(profile.activationAuthority, 'DEC-0110-integrated-ravscore-release-decision');
  assert.deepEqual(profile.evidence, {
    decisionId: 'DEC-0110',
    exactHeadValidationRequired: true,
    freshProductionValidationRequired: true,
  });
}

export function assertSealedIntegratedCutoverReadiness(value) {
  assertExactKeys(value, [
    'schemaVersion', 'sourceHead', 'modelContractSha256', 'modelBundleSha256',
    'publicImplementationClosureSha256',
    'migrationIds', 'tripSchemaVersion', 'tripBindingPolicyId',
    'tripBindingPolicySha256', 'tripActiveAdmissionPolicyId',
    'tripActiveAdmissionPolicySha256', 'modelBinding', 'candidateModelBinding',
    'centralProfile', 'assistantBinding',
  ], 'sealed integrated cutover readiness');
  assert.equal(value.schemaVersion, READINESS_SCHEMA);
  normaliseSourceHead(value.sourceHead, 'sealed readiness source head');
  assertSealedModelBindingShape(value.modelBinding, 'sealed readiness integrated binding');
  assertSealedModelBindingShape(value.candidateModelBinding,
    'sealed readiness Candidate binding');
  assert.equal(value.modelContractSha256, value.modelBinding.modelContractSha256);
  assert.equal(value.modelBundleSha256, value.modelBinding.modelBundleSha256);
  assert.match(String(value.publicImplementationClosureSha256 ?? ''), SHA256_PATTERN);
  assert.deepEqual(value.migrationIds, REQUIRED_CUTOVER_MIGRATIONS.map(item => item.id));
  assert.equal(value.tripSchemaVersion, 3);
  assert.equal(value.tripBindingPolicyId, TRIP_BINDING_POLICY_ID);
  assert.match(String(value.tripBindingPolicySha256 ?? ''), SHA256_PATTERN);
  assert.equal(value.tripActiveAdmissionPolicyId, TRIP_ACTIVE_ADMISSION_POLICY_ID);
  assert.match(String(value.tripActiveAdmissionPolicySha256 ?? ''), SHA256_PATTERN);
  assertSealedCentralProfile(value.centralProfile, value.modelBinding);
  assertExactKeys(value.assistantBinding, [
    'modelId', 'stateSchemaVersion', 'modelContractSha256', 'modelBundleSha256',
    'knowledgeSchema', 'knowledgeSha256',
  ], 'sealed readiness assistant binding');
  assert.equal(value.assistantBinding.modelId, value.modelBinding.modelId);
  assert.equal(value.assistantBinding.stateSchemaVersion, value.modelBinding.stateSchemaVersion);
  assert.equal(value.assistantBinding.modelContractSha256,
    value.modelBinding.modelContractSha256);
  assert.equal(value.assistantBinding.modelBundleSha256,
    value.modelBinding.modelBundleSha256);
  assert.equal(value.assistantBinding.knowledgeSchema, 'rav-assistant-public-knowledge-v1');
  assert.match(String(value.assistantBinding.knowledgeSha256 ?? ''), SHA256_PATTERN);
  return true;
}

export async function checkSealedIntegratedCutoverReadiness({
  expected,
  url,
  serviceRoleKey,
  publishableKey,
  fetchImpl = globalThis.fetch,
} = {}) {
  assertSealedIntegratedCutoverReadiness(expected);
  const actual = await readReadinessDocument({ url, serviceRoleKey, fetchImpl });
  assertReadinessDocument(actual, expected);
  await verifyIntegratedDatabaseReadback({
    url,
    serviceRoleKey,
    fetchImpl,
    modelBinding: expected.modelBinding,
    candidateModelBinding: expected.candidateModelBinding,
    tripBindingPolicy: {
      id: expected.tripBindingPolicyId,
      sha256: expected.tripBindingPolicySha256,
    },
    tripActiveAdmissionPolicy: {
      id: expected.tripActiveAdmissionPolicyId,
      sha256: expected.tripActiveAdmissionPolicySha256,
    },
  });
  await verifyTripStorageEdgeBoundaries({ url, publishableKey, fetchImpl });
  await verifyIntegratedAssistantEdge({
    url,
    publishableKey,
    fetchImpl,
    requireBinding: true,
    assistantBinding: expected.assistantBinding,
    modelBinding: expected.modelBinding,
  });
  return actual;
}

export async function publishIntegratedCutoverReadiness({
  sourceHead,
  publicImplementationClosureSha256,
  url,
  serviceRoleKey,
  publishableKey,
  fetchImpl = globalThis.fetch,
} = {}) {
  const expected = await buildIntegratedCutoverReadiness(sourceHead, {
    publicImplementationClosureSha256,
  });

  // All calls before the upsert are read-only. A marker is never written for a
  // source head whose committed DB or deployed assistant contract is stale.
  await verifyIntegratedDatabaseReadback({ url, serviceRoleKey, fetchImpl });
  await verifyTripStorageEdgeBoundaries({ url, publishableKey, fetchImpl });
  await verifyIntegratedAssistantEdge({ url, publishableKey, fetchImpl, requireBinding: true });

  const current = await readReadinessDocument({ url, serviceRoleKey, fetchImpl });
  if (!current || stableJson(current) !== stableJson(expected)) {
    const endpoint = `${String(url).replace(/\/$/, '')}/rest/v1/admin_documents`;
    const response = await fetchImpl(`${endpoint}?on_conflict=document_key&select=payload`, {
      method: 'POST',
      headers: {
        ...buildSupabaseAdminHeaders(serviceRoleKey),
        Prefer: 'resolution=merge-duplicates,return=representation',
      },
      body: JSON.stringify({ document_key: READINESS_DOCUMENT_KEY, payload: expected, updated_by: null }),
    });
    const rows = await readJsonResponse(response, 'protected integrated readiness write');
    assert.ok(Array.isArray(rows) && rows.length === 1, 'protected readiness write did not return exactly one row');
    assertReadinessDocument(rows[0]?.payload, expected);
  }
  const readback = await readReadinessDocument({ url, serviceRoleKey, fetchImpl });
  assertReadinessDocument(readback, expected);
  return expected;
}

export async function checkIntegratedCutoverReadiness({
  sourceHead,
  publicImplementationClosureSha256,
  url,
  serviceRoleKey,
  publishableKey,
  fetchImpl = globalThis.fetch,
} = {}) {
  const expected = await buildIntegratedCutoverReadiness(sourceHead, {
    publicImplementationClosureSha256,
  });
  const actual = await readReadinessDocument({ url, serviceRoleKey, fetchImpl });
  assertReadinessDocument(actual, expected);
  await verifyIntegratedDatabaseReadback({ url, serviceRoleKey, fetchImpl });
  await verifyTripStorageEdgeBoundaries({ url, publishableKey, fetchImpl });
  await verifyIntegratedAssistantEdge({ url, publishableKey, fetchImpl, requireBinding: true });
  return expected;
}

function sourceHeadFromEnvironment() {
  const githubSha = normaliseSourceHead(process.env.GITHUB_SHA, 'GITHUB_SHA');
  if (process.env.RAVRADAR_EXPECTED_SOURCE_HEAD) {
    assert.equal(normaliseSourceHead(process.env.RAVRADAR_EXPECTED_SOURCE_HEAD, 'RAVRADAR_EXPECTED_SOURCE_HEAD'), githubSha,
      'RAVRADAR_EXPECTED_SOURCE_HEAD does not match GITHUB_SHA');
  }
  if (process.env.GITHUB_REF) assert.equal(process.env.GITHUB_REF, 'refs/heads/main',
    'integrated cutover readiness may only run from refs/heads/main');
  return githubSha;
}

function argumentValue(name) {
  const index = process.argv.indexOf(name);
  assert.ok(index >= 0 && process.argv[index + 1], `${name} is required`);
  return process.argv[index + 1];
}

function optionalArgumentValue(name) {
  const index = process.argv.indexOf(name);
  return index >= 0 ? process.argv[index + 1] : null;
}

async function runCli() {
  ACTIVE.requireOutput(); // Fast aktiv familie før CLI/input.
  const command = process.argv[2];
  if (command === 'assert-source') {
    const sourceHead = sourceHeadFromEnvironment();
    await inspectMigrationSources();
    const expected = await buildIntegratedCutoverReadiness(sourceHead, {
      publicImplementationClosureSha256:
        argumentValue('--public-implementation-closure-sha256'),
    });
    console.log(`Integrated cutover source verified: ${expected.sourceHead}; bundle ${expected.modelBundleSha256}.`);
    return;
  }
  if (command === 'prepare-workdir') {
    const prepared = await prepareTemporarySupabaseCutoverWorkdir({ workdir: argumentValue('--output'),
      includeStatisticsPreferenceRevisionSource:process.argv.includes('--statistics-preference-revision-source'),
      includeAccountErasureSource:process.argv.includes('--account-erasure-source'),
      includeAccountNativeReceiptSource:process.argv.includes('--account-native-receipt-source'),
      includeTripErasureRecoverySource:process.argv.includes('--trip-erasure-recovery-source'),
      includeCheckpointDistinctPrivacySource:process.argv.includes('--checkpoint-distinct-privacy-source'),
      includeAutomaticAccountOffSource:process.argv.includes('--automatic-account-off-source'),
      includeAccountNoticeDeliverySource:process.argv.includes('--account-notice-delivery-source'),
      includeAccountErasureExpertAddressSource:process.argv.includes('--account-erasure-expert-address-source'),
      includeBackupAdminPrivacySource:process.argv.includes('--backup-admin-privacy-source'),
      includeAccountSessionActivityGuardSource:process.argv.includes('--account-session-activity-guard-source'),
      includeStatisticsPreferenceProfileShareSource:process.argv.includes('--statistics-preference-profile-share-source'),
      includeAutomaticAdmissionSource:process.argv.includes('--automatic-admission-source') });
    console.log(`Temporary Supabase cutover view prepared with ${REQUIRED_CUTOVER_MIGRATIONS.length} exact source migrations.`);
    assert.ok(prepared.migrationsDirectory);
    return;
  }
  if (command === 'hydrate-history') {
    const migrationListText = await fs.readFile(argumentValue('--migration-list'), 'utf8');
    const result = await hydrateTemporaryRemoteMigrationHistory({
      workdir: argumentValue('--workdir'),
      migrationListText,
    });
    console.log(`Temporary migration view normalized with ${result.placeholders.length} already-applied remote history marker(s).`);
    return;
  }
  if (command === 'account-notice-delivery-plan' || command === 'account-erasure-expert-address-plan') {
    const plan = await assertAccountNoticeDeliveryMigrationPlan({
      expertAddress:command === 'account-erasure-expert-address-plan',
      migrationListText:await fs.readFile(argumentValue('--migration-list'), 'utf8'),
      dryRunText:await fs.readFile(argumentValue('--dry-run'), 'utf8'),
      migrationsDirectory:argumentValue('--migrations-directory'),
    });
    console.log(JSON.stringify(plan));
    return;
  }
  if(['backup-admin-privacy-plan','account-session-activity-guard-plan','statistics-preference-profile-share-plan'].includes(command)){
    const assertPlan=command==='backup-admin-privacy-plan'
      ?assertBackupAdminPrivacyMigrationPlan:command==='account-session-activity-guard-plan'
      ?assertAccountSessionActivityGuardMigrationPlan:assertStatisticsPreferenceProfileShareMigrationPlan;
    const plan=await assertPlan({
      migrationListText:await fs.readFile(argumentValue('--migration-list'),'utf8'),
      dryRunText:await fs.readFile(argumentValue('--dry-run'),'utf8'),
      migrationsDirectory:argumentValue('--migrations-directory'),
    });
    console.log(JSON.stringify(plan));
    return;
  }
  if(command==='automatic-admission-plan'){
    const plan=await assertAutomaticAdmissionMigrationPlan({
      migrationListText:await fs.readFile(argumentValue('--migration-list'),'utf8'),
      dryRunText:await fs.readFile(argumentValue('--dry-run'),'utf8'),
      migrationsDirectory:argumentValue('--migrations-directory'),
    });
    console.log(JSON.stringify(plan));
    return;
  }
  if (command === 'automatic-account-off-plan') {
    const plan = await assertAutomaticAccountOffMigrationPlan({
      migrationListText:await fs.readFile(argumentValue('--migration-list'), 'utf8'),
      dryRunText:await fs.readFile(argumentValue('--dry-run'), 'utf8'),
      migrationsDirectory:argumentValue('--migrations-directory'),
    });
    console.log(JSON.stringify(plan));
    return;
  }
  if (command === 'trip-erasure-recovery-plan') {
    const plan = await assertTripErasureRecoveryMigrationPlan({
      migrationListText:await fs.readFile(argumentValue('--migration-list'), 'utf8'),
      dryRunText:await fs.readFile(argumentValue('--dry-run'), 'utf8'),
      migrationsDirectory:argumentValue('--migrations-directory'),
    });
    console.log(JSON.stringify(plan));
    return;
  }
  if (command === 'plan') {
    const migrationListText = await fs.readFile(argumentValue('--migration-list'), 'utf8');
    const dryRunText = await fs.readFile(argumentValue('--dry-run'), 'utf8');
    const migrationsDirectory = optionalArgumentValue('--migrations-directory') || MIGRATIONS_DIRECTORY;
    const plan = await assertSupabaseMigrationPlan({ migrationListText, dryRunText, migrationsDirectory });
    console.log(`Supabase dry-run accepted: ${plan.pendingVersions.length} required migration(s) pending; no unexpected writes.`);
    return;
  }
  if (command === 'applied') {
    const migrationListText = await fs.readFile(argumentValue('--migration-list'), 'utf8');
    const result = assertSupabaseMigrationsApplied(migrationListText,{requireAccountErasure:process.argv.includes('--account-erasure'),requireAccountNativeReceipt:process.argv.includes('--account-native-receipt')});
    console.log(`Supabase migration metadata readback is complete: ${result.appliedVersions.join(', ')}.`);
    return;
  }
  const { url, serviceRoleKey, publishableKey } = requiredSupabaseConfiguration();
  if (command === 'check-sealed') {
    if (process.env.GITHUB_REF) assert.equal(process.env.GITHUB_REF, 'refs/heads/main',
      'sealed readiness reconciliation may only run from refs/heads/main');
    if (process.env.GITHUB_SHA) normaliseSourceHead(process.env.GITHUB_SHA, 'GITHUB_SHA');
    const expected = JSON.parse(await fs.readFile(argumentValue('--document'), 'utf8'));
    const payload = await checkSealedIntegratedCutoverReadiness({
      expected,
      url,
      serviceRoleKey,
      publishableKey,
    });
    const output = optionalArgumentValue('--output');
    if (output) await fs.writeFile(output, `${JSON.stringify(payload)}\n`, { mode: 0o600 });
    console.log(`Protected sealed integrated readiness is live-verified for ${payload.sourceHead}.`);
    return;
  }
  const sourceHead = sourceHeadFromEnvironment();
  if (command === 'verify-db') {
    await verifyIntegratedDatabaseReadback({
      url, serviceRoleKey,
      ...(process.argv.includes('--checkpoint-distinct-privacy-installed') ? {
        checkpointDistinctPrivacyInstalled: true,
        checkpointBoundedPrivacyInstalled: await latestCheckpointPrivacyMigration() === CHECKPOINT_BOUNDED_PRIVACY_MIGRATION,
      } : {}),
    });
    console.log('Integrated trip schema metadata readback is exact and reads no observation rows.');
    return;
  }
  if (command === 'publish') {
    assert.equal(process.env.RAVRADAR_REQUIRE_INTEGRATED_BINDING, 'true',
      'protected readiness publish requires explicit integrated-binding attestation intent');
    const publicImplementationClosureSha256 =
      argumentValue('--public-implementation-closure-sha256');
    const payload = await publishIntegratedCutoverReadiness({
      sourceHead,
      publicImplementationClosureSha256,
      url,
      serviceRoleKey,
      publishableKey,
    });
    const output = optionalArgumentValue('--output');
    if (output) await fs.writeFile(output, `${JSON.stringify(payload)}\n`, { mode: 0o600 });
    console.log(`Protected integrated cutover readiness published for ${payload.sourceHead}; bundle ${payload.modelBundleSha256}.`);
    return;
  }
  if (command === 'check') {
    const publicImplementationClosureSha256 =
      argumentValue('--public-implementation-closure-sha256');
    const payload = await checkIntegratedCutoverReadiness({
      sourceHead,
      publicImplementationClosureSha256,
      url,
      serviceRoleKey,
      publishableKey,
    });
    const output = optionalArgumentValue('--output');
    if (output) await fs.writeFile(output, `${JSON.stringify(payload)}\n`, { mode: 0o600 });
    console.log(`Protected integrated cutover readiness is exact and read-only verified for ${payload.sourceHead}.`);
    return;
  }
  throw new Error('Usage: integrated-cutover-readiness.mjs assert-source|prepare-workdir|hydrate-history|trip-erasure-recovery-plan|automatic-account-off-plan|plan|applied|verify-db|publish|check|check-sealed');
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runCli().catch(error => {
    console.error(error instanceof Error ? error.message : 'Integrated cutover readiness failed');
    process.exitCode = 1;
  });
}
