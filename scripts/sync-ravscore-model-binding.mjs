#!/usr/bin/env node

import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ACCOUNT_STATISTICS_ASSISTANT_BINDING,accountStatisticsAssistantMigration,readAccountStatisticsAssistantCanonicalSource,requireAccountStatisticsAssistantOutput }
  from './lib/account-statistics-assistant-successor-source.mjs';
import {NATIVE_ORIGINAL_CONTINUITY_BINDING,NATIVE_ORIGINAL_CONTINUITY_ALIASES,nativeOriginalContinuityMigration,
  readNativeOriginalContinuityCanonicalSource,requireNativeOriginalContinuityOutput}
  from './lib/native-original-continuity-successor-source.mjs';
import {ASSISTANT_LATER_H0_BINDING,ASSISTANT_LATER_H0_ALIASES,assistantLaterH0Migration,
  readAssistantLaterH0CanonicalSource,requireAssistantLaterH0Output,
  ACTIVE_ASSISTANT_SUCCESSOR as ACTIVE,ASSISTANT_PUBLIC587_SUCCESSOR_ALIASES,
  ASSISTANT_PUBLIC588_SUCCESSOR_ALIASES,requireAssistantPublic588SuccessorOutput,requireAssistantPublic587SuccessorOutput,
  ASSISTANT_PUBLIC590_SUCCESSOR_ALIASES,requireAssistantPublic590SuccessorOutput,
  ASSISTANT_PUBLIC591_SUCCESSOR_ALIASES,requireAssistantPublic591SuccessorOutput,requireInstalled593Original591Output,
  SCALAR597_LATER_H0_ALIASES,requireScalar597LaterH0Output,
  ASSISTANT_AFTER597_ALIASES,requireAssistantAfter597Output,
  ASSISTANT_AFTER598_ALIASES,requireAssistantAfter598Output,ASSISTANT_AFTER599_ALIASES,requireAssistantAfter599Output,
  ASSISTANT_AFTER601_ALIASES,ASSISTANT_AFTER601_BINDING,ASSISTANT_AFTER601_OUTPUT,assistantAfter601Migration,readAssistantAfter601CanonicalSource,
  BALTIC_TEMPERATURE_ALIASES,INACTIVE_BALTIC_TEMPERATURE_SUCCESSOR,BALTIC_CURRENT_ALIASES,INACTIVE_BALTIC_CURRENT_SUCCESSOR}
  from './lib/assistant-later-h0-successor-source.mjs';
import {
  assertRavScoreModelBinding,
  ravScoreModelBinding,
} from '../js/core/ravscore-model-contract.js';
import {
  assertRavScoreModelBinding as assertCandidateGRollbackModelBinding,
  ravScoreModelBinding as candidateGRollbackModelBinding,
} from './rollback-assets/ravscore-model-contract.js';
import {
  ravScoreContinuationImplementationSha256,
} from './lib/ravscore-continuation-implementation-contract.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const JSON_BINDING_FILES = Object.freeze([
  'knowledge/rav-assistant-public-v1.json',
  'scripts/fixtures/rav-assistant-evals-v1.json',
]);
const VERSION_PATH = 'version.json';
const EDGE_PATH = 'supabase/functions/_shared/rav-assistant-contract.ts';
const SQL_BINDING_PATHS = Object.freeze([
  'supabase/schema.sql',
  'supabase/INSTALL-RAVRADAR-4.0.56-SECURITY.sql',
]);
const CHECKPOINT_METADATA_CAS_MARKER = 'RAVSCORE_CHECKPOINT_METADATA_CAS_GENERATED';
const CHECKPOINT_METADATA_CAS_INNER_MARKERS = Object.freeze([
  'RAVSCORE_CHECKPOINT_INTEGRATED_STATE_BINDING_GENERATED',
  'RAVSCORE_CHECKPOINT_CANDIDATE_STATE_BINDING_GENERATED',
  'RAVSCORE_CHECKPOINT_CONTINUATION_STATE_CONTRACT_GENERATED',
  'RAVSCORE_CHECKPOINT_INTEGRATED_BINDING_GENERATED',
  'RAVSCORE_CHECKPOINT_CANDIDATE_G_ROLLBACK_BINDING_GENERATED',
]);

function renderEdgeBinding(binding) {
  return [
    'export const RAV_ASSISTANT_RAVSCORE_MODEL_BINDING = Object.freeze({',
    ...Object.entries(binding).map(([key, value]) => `  ${key}: ${JSON.stringify(value)},`),
    '});',
  ].join('\n');
}

function replaceExactlyOnce(text, pattern, replacement, label) {
  const matches = [...text.matchAll(new RegExp(pattern.source, pattern.flags.includes('g') ? pattern.flags : `${pattern.flags}g`))];
  if (matches.length !== 1) throw new Error(`${label}: expected exactly one binding field, found ${matches.length}`);
  return text.replace(pattern, replacement);
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function exactGeneratedBlock(source, marker, label) {
  const markerLine = suffix => new RegExp(
    `^[\\t ]*-- ${escapeRegExp(marker)}_${suffix}[\\t ]*$`,
    'gm',
  );
  const starts = [...source.matchAll(markerLine('BEGIN'))];
  const ends = [...source.matchAll(markerLine('END'))];
  if (starts.length !== 1 || ends.length !== 1) {
    throw new Error(
      `${label}: exact generated binding markers are missing or duplicated `
      + `(BEGIN=${starts.length}, END=${ends.length})`,
    );
  }
  const start = starts[0].index;
  const end = ends[0].index + ends[0][0].length;
  if (ends[0].index <= start) {
    throw new Error(`${label}: generated binding markers are reversed or overlapping`);
  }
  return Object.freeze({ start, end, text: source.slice(start, end) });
}

function assertStateBindingBlock(block, expectedEntries, label) {
  const matches = [...block.matchAll(
    /p_state\s*->>\s*'([^']+)'\s*is\s*distinct\s*from\s*'([^']*)'/g,
  )];
  const actualEntries = matches.map(match => [match[1], match[2]]);
  assert.deepEqual(
    actualEntries,
    expectedEntries,
    `${label}: exact state binding fields or values drifted`,
  );
}

function assertJsonBindingBlock(block, binding, assertion, label) {
  const matches = [...block.matchAll(/\bis\s+distinct\s+from\s+'(\{[\s\S]*?\})'::jsonb\s+then\b/g)];
  if (matches.length !== 1) {
    throw new Error(`${label}: expected exactly one JSONB binding literal, found ${matches.length}`);
  }
  let parsed;
  try {
    parsed = JSON.parse(matches[0][1]);
  } catch {
    throw new Error(`${label}: JSONB binding literal is not valid JSON`);
  }
  assertion(parsed, label);
  assert.deepEqual(parsed, binding, `${label}: exact model binding drifted`);
}

// Pure source validation seam. The normal synchronizer still obtains its
// canonical source only from the pinned, immutable successor reader.
export function nativeOriginalContinuityCheckpointInspectionView(source){
  const pins=requireNativeOriginalContinuityOutput(); // Unissued before input inspection.
  assert.equal(arguments.length,1);assert.equal(typeof source,'string');
  assert.equal(crypto.createHash('sha256').update(source).digest('hex'),pins.canonicalSha256,
    'Native continuity checkpoint inspection requires the entire issued canonical source');
  let view=source;
  // The genuine585 aliases retain their original generated comments. Remove
  // only their whole definitions from this inspection view AFTER whole-source
  // authentication. Returned/synchronized SQL retains every original byte.
  for(const row of NATIVE_ORIGINAL_CONTINUITY_ALIASES.slice(0,2)){
    const original=exactFunctionDefinition(view,'public.'+row.name,'Exact original585 native continuity alias');
    view=view.slice(0,original.start)+view.slice(original.end);
  }
  return view;
}

// Fixed successor inspection only: the whole issued canonical is authenticated
// BEFORE hiding original generated-marker comments from current-binding checks.
// No returned/synchronized SQL definition is removed or rebound.
export function assistantLaterH0CheckpointInspectionView(source){
  const pins=requireAssistantLaterH0Output();
  assert.equal(arguments.length,1);assert.equal(typeof source,'string');
  assert.equal(crypto.createHash('sha256').update(source).digest('hex'),pins.canonicalSha256,
    'Assistant later-H0 inspection requires the entire issued canonical source');
  let view=source;
  for(const row of [...ASSISTANT_LATER_H0_ALIASES,...NATIVE_ORIGINAL_CONTINUITY_ALIASES.slice(0,2)]){
    const original=exactFunctionDefinition(view,'public.'+row.name,'Exact preserved original assistant later-H0 alias');
    view=view.slice(0,original.start)+view.slice(original.end);
  }
  return view;
}

// Kun den faste aktive588-kildes kontrolvisning. Den bevarede587/586-kilde
// læses fortsat gennem sine egne navngivne, hele hashkontroller ovenfor.
export function assistantPublic587SuccessorCheckpointInspectionView(source){
  const pins=requireAssistantPublic587SuccessorOutput();
  assert.equal(arguments.length,1);assert.equal(typeof source,'string');
  assert.equal(crypto.createHash('sha256').update(source).digest('hex'),pins.canonicalSha256,
    'Public587 successor inspection requires the entire issued canonical source');
  let view=source;
  for(const row of [...ASSISTANT_PUBLIC587_SUCCESSOR_ALIASES,...ASSISTANT_LATER_H0_ALIASES,
    ...NATIVE_ORIGINAL_CONTINUITY_ALIASES.slice(0,2)]){
    const original=exactFunctionDefinition(view,'public.'+row.name,'Exact preserved public587 successor alias');
    view=view.slice(0,original.start)+view.slice(original.end);
  }
  return view;
}

export function assistantPublic588SuccessorCheckpointInspectionView(source){
  const pins=requireAssistantPublic588SuccessorOutput();
  assert.equal(arguments.length,1);assert.equal(typeof source,'string');
  assert.equal(crypto.createHash('sha256').update(source).digest('hex'),pins.canonicalSha256,
    'Public588 successor inspection requires the entire issued canonical source');
  let view=source;
  for(const row of [...ASSISTANT_PUBLIC588_SUCCESSOR_ALIASES,...ASSISTANT_PUBLIC587_SUCCESSOR_ALIASES,...ASSISTANT_LATER_H0_ALIASES,
    ...NATIVE_ORIGINAL_CONTINUITY_ALIASES.slice(0,2)]){
    const original=exactFunctionDefinition(view,'public.'+row.name,'Exact preserved public588 successor alias');
    view=view.slice(0,original.start)+view.slice(original.end);
  }
  return view;
}

export function assistantPublic590SuccessorCheckpointInspectionView(source){
  const pins=requireAssistantPublic590SuccessorOutput();
  assert.equal(arguments.length,1);assert.equal(typeof source,'string');
  assert.equal(crypto.createHash('sha256').update(source).digest('hex'),pins.canonicalSha256,
    'Public590 successor inspection requires the entire issued canonical source');
  let view=source;
  for(const row of [...ASSISTANT_PUBLIC590_SUCCESSOR_ALIASES,...ASSISTANT_PUBLIC588_SUCCESSOR_ALIASES,...ASSISTANT_PUBLIC587_SUCCESSOR_ALIASES,...ASSISTANT_LATER_H0_ALIASES,
    ...NATIVE_ORIGINAL_CONTINUITY_ALIASES.slice(0,2)]){
    const original=exactFunctionDefinition(view,'public.'+row.name,'Exact preserved public590 successor alias');
    view=view.slice(0,original.start)+view.slice(original.end);
  }
  return view;
}

export function assistantPublic591SuccessorCheckpointInspectionView(source){
  const pins=requireAssistantPublic591SuccessorOutput();
  assert.equal(arguments.length,1);assert.equal(typeof source,'string');
  assert.equal(crypto.createHash('sha256').update(source).digest('hex'),pins.canonicalSha256,
    'Public591 successor inspection requires the entire issued canonical source');
  let view=source;
  for(const row of [...ASSISTANT_PUBLIC591_SUCCESSOR_ALIASES,...ASSISTANT_PUBLIC590_SUCCESSOR_ALIASES,...ASSISTANT_PUBLIC588_SUCCESSOR_ALIASES,...ASSISTANT_PUBLIC587_SUCCESSOR_ALIASES,...ASSISTANT_LATER_H0_ALIASES,
    ...NATIVE_ORIGINAL_CONTINUITY_ALIASES.slice(0,2)]){
    const original=exactFunctionDefinition(view,'public.'+row.name,'Exact preserved public591 successor alias');
    view=view.slice(0,original.start)+view.slice(original.end);
  }
  return view;
}

export function installed593Original591CheckpointInspectionView(source){
  const pins=requireInstalled593Original591Output();
  assert.equal(arguments.length,1);assert.equal(typeof source,'string');
  assert.equal(crypto.createHash('sha256').update(source).digest('hex'),pins.canonicalSha256,
    'Public591 successor inspection requires the entire issued canonical source');
  let view=source;
  for(const row of [...ASSISTANT_PUBLIC591_SUCCESSOR_ALIASES,...ASSISTANT_PUBLIC590_SUCCESSOR_ALIASES,...ASSISTANT_PUBLIC588_SUCCESSOR_ALIASES,...ASSISTANT_PUBLIC587_SUCCESSOR_ALIASES,...ASSISTANT_LATER_H0_ALIASES,
    ...NATIVE_ORIGINAL_CONTINUITY_ALIASES.slice(0,2)]){
    const original=exactFunctionDefinition(view,'public.'+row.name,'Exact preserved public591 successor alias');
    view=view.slice(0,original.start)+view.slice(original.end);
  }
  return view;
}

export function scalar597LaterH0CheckpointInspectionView(source){
  const pins=requireScalar597LaterH0Output();
  assert.equal(arguments.length,1);assert.equal(typeof source,'string');
  assert.equal(crypto.createHash('sha256').update(source).digest('hex'),pins.canonicalSha256,
    'Scalar597 successor inspection requires the entire issued canonical source');
  let view=source;
  for(const row of [...SCALAR597_LATER_H0_ALIASES,...ASSISTANT_PUBLIC591_SUCCESSOR_ALIASES,...ASSISTANT_PUBLIC590_SUCCESSOR_ALIASES,...ASSISTANT_PUBLIC588_SUCCESSOR_ALIASES,...ASSISTANT_PUBLIC587_SUCCESSOR_ALIASES,...ASSISTANT_LATER_H0_ALIASES,
    ...NATIVE_ORIGINAL_CONTINUITY_ALIASES.slice(0,2)]){
    const original=exactFunctionDefinition(view,'public.'+row.name,'Exact preserved scalar597 predecessor alias');
    view=view.slice(0,original.start)+view.slice(original.end);
  }
  return view;
}

// Kun den navngivne efter597-kilde. Uudstedt output afvises før input læses.
// Aliasdefinitioner fjernes alene fra kontrolvisningen efter hel kildehashkontrol;
// synkroniseret SQL beholder hele den uændrede kanoniske kilde.
export function assistantAfter597CheckpointInspectionView(source){
  const pins=requireAssistantAfter597Output();
  assert.equal(arguments.length,1);assert.equal(typeof source,'string');
  assert.equal(crypto.createHash('sha256').update(source).digest('hex'),pins.canonicalSha256,
    'Assistant after597 inspection requires the entire issued canonical source');
  let view=source;
  for(const row of [...ASSISTANT_AFTER597_ALIASES,...SCALAR597_LATER_H0_ALIASES,
    ...ASSISTANT_PUBLIC591_SUCCESSOR_ALIASES,...ASSISTANT_PUBLIC590_SUCCESSOR_ALIASES,
    ...ASSISTANT_PUBLIC588_SUCCESSOR_ALIASES,...ASSISTANT_PUBLIC587_SUCCESSOR_ALIASES,
    ...ASSISTANT_LATER_H0_ALIASES,...NATIVE_ORIGINAL_CONTINUITY_ALIASES.slice(0,2)]){
    const original=exactFunctionDefinition(view,'public.'+row.name,'Exact preserved after597 predecessor alias');
    view=view.slice(0,original.start)+view.slice(original.end);
  }
  return view;
}

export function assistantAfter598CheckpointInspectionView(source){
  const pins=requireAssistantAfter598Output();
  assert.equal(arguments.length,1);assert.equal(typeof source,'string');
  assert.equal(crypto.createHash('sha256').update(source).digest('hex'),pins.canonicalSha256,
    'Assistant after598 inspection requires the entire issued canonical source');
  let view=source;
  for(const row of [...ASSISTANT_AFTER598_ALIASES,...ASSISTANT_AFTER597_ALIASES,...SCALAR597_LATER_H0_ALIASES,
    ...ASSISTANT_PUBLIC591_SUCCESSOR_ALIASES,...ASSISTANT_PUBLIC590_SUCCESSOR_ALIASES,
    ...ASSISTANT_PUBLIC588_SUCCESSOR_ALIASES,...ASSISTANT_PUBLIC587_SUCCESSOR_ALIASES,
    ...ASSISTANT_LATER_H0_ALIASES,...NATIVE_ORIGINAL_CONTINUITY_ALIASES.slice(0,2)]){
    const original=exactFunctionDefinition(view,'public.'+row.name,'Exact preserved after598 predecessor alias');
    view=view.slice(0,original.start)+view.slice(original.end);
  }
  return view;
}
const AFTER599_CHECKPOINT_ALIASES=Object.freeze([
  ...ASSISTANT_AFTER599_ALIASES,...ASSISTANT_AFTER598_ALIASES,...ASSISTANT_AFTER597_ALIASES,...SCALAR597_LATER_H0_ALIASES,
  ...ASSISTANT_PUBLIC591_SUCCESSOR_ALIASES,...ASSISTANT_PUBLIC590_SUCCESSOR_ALIASES,
  ...ASSISTANT_PUBLIC588_SUCCESSOR_ALIASES,...ASSISTANT_PUBLIC587_SUCCESSOR_ALIASES,
  ...ASSISTANT_LATER_H0_ALIASES,...NATIVE_ORIGINAL_CONTINUITY_ALIASES.slice(0,2),
]);
const AFTER601_CHECKPOINT_ALIASES=Object.freeze([...ASSISTANT_AFTER601_ALIASES,...AFTER599_CHECKPOINT_ALIASES]);
const BALTIC_TEMPERATURE_CHECKPOINT_ALIASES=Object.freeze([...BALTIC_TEMPERATURE_ALIASES,...AFTER601_CHECKPOINT_ALIASES]);
const BALTIC_CURRENT_CHECKPOINT_ALIASES=Object.freeze([...BALTIC_CURRENT_ALIASES,...BALTIC_TEMPERATURE_CHECKPOINT_ALIASES]);

function pinnedCheckpointInspectionView(source,pins,aliases,family){
  assert.equal(typeof source,'string');
  assert.equal(crypto.createHash('sha256').update(source).digest('hex'),pins.canonicalSha256,
    `Assistant ${family} inspection requires the entire issued canonical source`);
  let view=source;
  for(const row of aliases){
    const original=exactFunctionDefinition(view,'public.'+row.name,`Exact preserved ${family} predecessor alias`);
    view=view.slice(0,original.start)+view.slice(original.end);
  }
  return view;
}

export function assistantAfter599CheckpointInspectionView(source){
  assert.equal(arguments.length,1);
  return pinnedCheckpointInspectionView(source,requireAssistantAfter599Output(),AFTER599_CHECKPOINT_ALIASES,'after599');
}

export function assistantAfter601CheckpointInspectionView(source){
  assert.equal(arguments.length,1);
  return pinnedCheckpointInspectionView(source,ASSISTANT_AFTER601_OUTPUT,AFTER601_CHECKPOINT_ALIASES,'after601');
}

const AFTER601_SETUP_SOURCE=Object.freeze({
  sourcePhase:'assistant-after601-successor',
  migration:assistantAfter601Migration,
  readCanonicalSource:readAssistantAfter601CanonicalSource,
});

function canonicalSetupSource(binding,candidateBinding,continuationHash){
  const actual={I:binding.modelBundleSha256,C:candidateBinding.modelBundleSha256,T:continuationHash};
  const matches=expected=>expected!==null&&actual.I===expected.I&&actual.C===expected.C&&actual.T===expected.T;
  // Source setup can be generated before this family is selected in production.
  if(matches(ASSISTANT_AFTER601_BINDING))return AFTER601_SETUP_SOURCE;
  if(matches(INACTIVE_BALTIC_TEMPERATURE_SUCCESSOR.binding)){
    INACTIVE_BALTIC_TEMPERATURE_SUCCESSOR.requireOutput();
    return INACTIVE_BALTIC_TEMPERATURE_SUCCESSOR;
  }
  if(matches(INACTIVE_BALTIC_CURRENT_SUCCESSOR.binding)){
    INACTIVE_BALTIC_CURRENT_SUCCESSOR.requireOutput();
    return INACTIVE_BALTIC_CURRENT_SUCCESSOR;
  }
  ACTIVE.requireOutput();
  assert(matches(ACTIVE.requireBinding()),'RavScore setup requires one exact C/I/T source family');
  return ACTIVE;
}

export function checkpointMetadataCasBlock(source, binding, candidateBinding, continuationHash) {
  const profile=canonicalSetupSource(binding,candidateBinding,continuationHash);
  assert(['assistant-public587-successor','assistant-public588-successor','assistant-public590-successor',
    'assistant-public591-successor','assistant-installed593-origin591-successor',
    'scalar597-later-h0-original594-successor','assistant-mixed-after597-successor','assistant-after598-successor','assistant-after599-successor','assistant-after601-successor','baltic-temperature-successor','baltic-current-successor'].includes(profile.sourcePhase),
  'ASSISTANT_SYNC_UNKNOWN_SOURCE_PHASE');
  const label = `supabase/migrations/${profile.migration().filename} checkpoint metadata CAS`;
  const outer = exactGeneratedBlock(source, CHECKPOINT_METADATA_CAS_MARKER, label);
  // Frozen0200 aliases deliberately preserve their ORIGINAL generated-marker
  // comments too. Validate both complete immutable definitions before removing
  // them from this current-binding-only inspection view. The returned SQL still
  // contains every original byte; no alias is rebound, hidden or rewritten.
  let currentView=profile===INACTIVE_BALTIC_CURRENT_SUCCESSOR
    ?pinnedCheckpointInspectionView(source,profile.requireOutput(),BALTIC_CURRENT_CHECKPOINT_ALIASES,'Baltic current')
    :profile===INACTIVE_BALTIC_TEMPERATURE_SUCCESSOR
    ?pinnedCheckpointInspectionView(source,profile.requireOutput(),BALTIC_TEMPERATURE_CHECKPOINT_ALIASES,'Baltic temperature')
    :profile.sourcePhase==='assistant-after601-successor'
    ?assistantAfter601CheckpointInspectionView(source):profile.sourcePhase==='assistant-after599-successor'
    ?assistantAfter599CheckpointInspectionView(source):profile.sourcePhase==='assistant-after598-successor'
    ?assistantAfter598CheckpointInspectionView(source):profile.sourcePhase==='assistant-mixed-after597-successor'
    ?assistantAfter597CheckpointInspectionView(source):profile.sourcePhase==='scalar597-later-h0-original594-successor'
    ?scalar597LaterH0CheckpointInspectionView(source):profile.sourcePhase==='assistant-installed593-origin591-successor'
    ?installed593Original591CheckpointInspectionView(source):profile.sourcePhase==='assistant-public591-successor'
    ?assistantPublic591SuccessorCheckpointInspectionView(source):profile.sourcePhase==='assistant-public590-successor'
    ?assistantPublic590SuccessorCheckpointInspectionView(source):profile.sourcePhase==='assistant-public588-successor'
    ?assistantPublic588SuccessorCheckpointInspectionView(source):assistantPublic587SuccessorCheckpointInspectionView(source);
  const originalAliases=[
    ['public.ravradar_ravscore_checkpoint_cmw0200_state_valid','7841b008be46efc651c3c416ded60145fa2265954a39020a50974b353ac3feb0'],
    ['public.ravradar_ravscore_checkpoint_cmw0200_payload_valid','225de0e8252fa5ab814432a0ce0424ecc663d2552062f2b341b7cbab8054dbaa'],
    ['public.ravradar_ravscore_checkpoint_lme140000_state_valid','a8e5a5bfd8c047d7996a4c9b8a1bafbc02785003804dc823222e33c8586bd9d9'],
    ['public.ravradar_ravscore_checkpoint_lme140000_payload_valid','7792672f3bd214973f262454a0f9198be151543d04e61d1599839b77332c4e04'],
    ['public.ravradar_ravscore_checkpoint_asa584_state_valid','90d6006bcc855383dbafd49c629609b3cd961bde8d73650255a18ad9bcff8f4a'],
    ['public.ravradar_ravscore_checkpoint_asa584_payload_valid','267f075649c7c5e305cbc0d4c2cb4ac5292d75e1e271923c95c0b0b4597f3b6f'],
  ];
  for(const group of [originalAliases.slice(0,2),originalAliases.slice(2,4),originalAliases.slice(4,6)]){
   if(group.some(([name])=>source.includes('function '+name+'('))){
    for(const [name,pin]of group){
      const original=exactFunctionDefinition(currentView,name,label+' frozen0200 original');
      assert.equal(crypto.createHash('sha256').update(original.text).digest('hex'),pin,
        'Whole original0200 alias changed');
      currentView=currentView.slice(0,original.start)+currentView.slice(original.end);
    }
   }
  }
  const validationOuter=exactGeneratedBlock(currentView,CHECKPOINT_METADATA_CAS_MARKER,label);
  const innerBlocks = Object.fromEntries(CHECKPOINT_METADATA_CAS_INNER_MARKERS.map(marker => [
    marker,
    exactGeneratedBlock(currentView, marker, `${label} ${marker}`),
  ]));
  for (const [marker, block] of Object.entries(innerBlocks)) {
    if (block.start <= validationOuter.start || block.end >= validationOuter.end) {
      throw new Error(`${label}: ${marker} is not strictly contained by the outer generated block`);
    }
  }

  const expectedMarkerNames = [CHECKPOINT_METADATA_CAS_MARKER, ...CHECKPOINT_METADATA_CAS_INNER_MARKERS]
    .flatMap(marker => [`${marker}_BEGIN`, `${marker}_END`])
    .sort();
  const actualMarkerNames = [...currentView.matchAll(
    /^[\t ]*-- (RAVSCORE_CHECKPOINT_[A-Z0-9_]+_GENERATED_(?:BEGIN|END))[\t ]*$/gm,
  )].map(match => match[1]).sort();
  assert.deepEqual(
    actualMarkerNames,
    expectedMarkerNames,
    `${label}: exact generated marker inventory drifted`,
  );

  assertStateBindingBlock(
    innerBlocks.RAVSCORE_CHECKPOINT_INTEGRATED_STATE_BINDING_GENERATED.text,
    [
      ['schemaVersion', binding.stateSchemaVersion],
      ['modelId', binding.modelId],
      ['variantId', binding.variantId],
      ['profileId', binding.profileId],
      ['componentSchemaId', binding.componentSchemaId],
      ['explanationSchemaId', binding.explanationSchemaId],
      ['rankingPolicyId', binding.rankingPolicyId],
      ['bestTimePolicyId', binding.bestTimePolicyId],
      ['presentationPolicyId', binding.presentationPolicyId],
      ['modelContractSha256', binding.modelContractSha256],
      ['modelBundleSha256', binding.modelBundleSha256],
    ],
    `${label} integrated-state binding`,
  );
  assertStateBindingBlock(
    innerBlocks.RAVSCORE_CHECKPOINT_CANDIDATE_STATE_BINDING_GENERATED.text,
    [
      ['schemaVersion', candidateBinding.stateSchemaVersion],
      ['modelId', candidateBinding.modelId],
      ['variantId', candidateBinding.variantId],
      ['profileId', candidateBinding.profileId],
    ],
    `${label} Candidate G state binding`,
  );

  const continuationBlock =
    innerBlocks.RAVSCORE_CHECKPOINT_CONTINUATION_STATE_CONTRACT_GENERATED.text;
  const continuationMatches = [...continuationBlock.matchAll(
    /p_payload\s*->>\s*'continuationStateContractSha256'\s*is\s*distinct\s*from\s*'([^']*)'/g,
  )];
  if (continuationMatches.length !== 1) {
    throw new Error(
      `${label} continuation-state contract: expected exactly one hash binding, `
      + `found ${continuationMatches.length}`,
    );
  }
  assert.equal(
    continuationMatches[0][1],
    continuationHash,
    `${label}: continuation-state contract hash drifted`,
  );

  assertJsonBindingBlock(
    innerBlocks.RAVSCORE_CHECKPOINT_INTEGRATED_BINDING_GENERATED.text,
    binding,
    assertRavScoreModelBinding,
    `${label} integrated payload binding`,
  );
  assertJsonBindingBlock(
    innerBlocks.RAVSCORE_CHECKPOINT_CANDIDATE_G_ROLLBACK_BINDING_GENERATED.text,
    candidateBinding,
    assertCandidateGRollbackModelBinding,
    `${label} Candidate G rollback payload binding`,
  );
  return outer.text;
}

function replaceGeneratedBlock(source, marker, replacement, label) {
  const block = exactGeneratedBlock(source, marker, label);
  return `${source.slice(0, block.start)}${replacement}${source.slice(block.end)}`;
}

function exactFunctionDefinition(source, functionName, label) {
  const escaped = escapeRegExp(functionName);
  const matches = [...source.matchAll(new RegExp(
    `create or replace function ${escaped}\\([\\s\\S]*?\\)\\s*returns [\\s\\S]*?as \\$\\$[\\s\\S]*?\\$\\$;`,
    'gi',
  ))];
  if (matches.length !== 1) {
    throw new Error(`${label}: expected exactly one function definition, found ${matches.length}`);
  }
  return Object.freeze({ start: matches[0].index, end: matches[0].index + matches[0][0].length, text: matches[0][0] });
}

function replaceFunctionDefinition(source, canonicalMigration, functionName, label) {
  const canonical = exactFunctionDefinition(canonicalMigration, functionName, `${label} canonical`);
  const current = exactFunctionDefinition(source, functionName, label);
  return `${source.slice(0, current.start)}${canonical.text}${source.slice(current.end)}`;
}

function assertMutableSqlBindingPath(relative) {
  const normalized = relative.replace(/\\/g, '/');
  if (normalized.startsWith('supabase/migrations/')) {
    throw new Error(`Historical migration cannot be a RavScore binding write target: ${relative}`);
  }
}

function expectedMigration(source, canonicalMigration, migrationPath) {
  let synchronized = source;
  for (const functionName of [
    'public.ravradar_trip_v3_score_quality_allowed',
    'public.ravradar_trip_v3_calibration_truth_allowed',
    'public.ravradar_trip_v3_binding_allowed',
  ]) {
    synchronized = replaceFunctionDefinition(
      synchronized,
      canonicalMigration,
      functionName,
      `${functionName} mutable SQL consumer`,
    );
  }
  for (const marker of [
    'RAVSCORE_INTEGRATED_BINDING',
    'RAVSCORE_CANDIDATE_G_ROLLBACK_BINDING',
  ]) {
    const canonical = exactGeneratedBlock(
      canonicalMigration,
      marker,
      `${migrationPath} ${marker}`,
    );
    synchronized = replaceGeneratedBlock(
      synchronized,
      marker,
      canonical.text,
      `${marker} mutable SQL consumer`,
    );
  }
  return synchronized;
}

const ACCOUNT_SCHEMA_MARKER = 'ACCOUNT_ASSISTANT_SCHEMA_GENERATED';
function synchronizeAccountSchema(source, accountSource, relative) {
  const block = '-- ' + ACCOUNT_SCHEMA_MARKER + '_BEGIN\n'
    + accountSource.trimEnd() + '\n-- ' + ACCOUNT_SCHEMA_MARKER + '_END';
  const hasStart = source.includes('-- ' + ACCOUNT_SCHEMA_MARKER + '_BEGIN');
  const hasEnd = source.includes('-- ' + ACCOUNT_SCHEMA_MARKER + '_END');
  if (hasStart || hasEnd) {
    return replaceGeneratedBlock(source, ACCOUNT_SCHEMA_MARKER, block, relative + ' account schema');
  }
  // Refuse an unowned pre-existing table/RPC instead of duplicating or adopting it.
  for (const name of ['account_activity_journal', 'account_statistics_preferences',
    'record_account_activity', 'get_own_statistics_preference',
    'enable_own_statistics_preference', 'disable_own_statistics_preference']) {
    assert(!source.includes('public.' + name), relative + ' already contains account objects outside their generated block');
  }
  if (relative === 'supabase/schema.sql') return source.trimEnd() + '\n\n' + block + '\n';
  const end = /notify pgrst,\s*'reload schema';\s*commit;\s*$/.exec(source);
  assert(end, 'Installation copy must retain its final transaction');
  return source.slice(0, end.index) + block + '\n\n' + source.slice(end.index);
}

export async function synchronizeRavScoreModelBinding({ write = false, root = ROOT } = {}) {
  const binding = ravScoreModelBinding();
  assertRavScoreModelBinding(binding);
  const candidateBinding = candidateGRollbackModelBinding();
  assertCandidateGRollbackModelBinding(candidateBinding);
  const continuationHash = await ravScoreContinuationImplementationSha256({ repositoryRoot: root });

  // Sparse immutable successor is reconstructed only as a pinned READ view.
  const profile=canonicalSetupSource(binding,candidateBinding,continuationHash);
  const migrationPath='supabase/migrations/'+profile.migration().filename;
  const { canonicalSource: checkpointMigration, statisticsSchema2Source: accountSource } =
    await profile.readCanonicalSource({ migrationsDirectory: path.join(root, 'supabase/migrations') });
  const checkpointBlock = checkpointMetadataCasBlock(
    checkpointMigration,
    binding,
    candidateBinding,
    continuationHash,
  );
  const sqlPlans = [];
  for (const relative of SQL_BINDING_PATHS) {
    assertMutableSqlBindingPath(relative);
    const sqlPath = path.join(root, relative);
    const sql = (await fs.readFile(sqlPath, 'utf8')).replace(/\r\n?/g, '\n');
    const expectedTripBindings = expectedMigration(sql, checkpointMigration, migrationPath);
    const expectedSql = synchronizeAccountSchema(replaceGeneratedBlock(
      expectedTripBindings,
      CHECKPOINT_METADATA_CAS_MARKER,
      checkpointBlock,
      `${relative} checkpoint metadata CAS`,
    ), accountSource, relative);
    sqlPlans.push(Object.freeze({ relative, sqlPath, sql, expectedSql }));
  }

  const changed = [];
  for (const relative of JSON_BINDING_FILES) {
    const absolute = path.join(root, relative);
    const document = JSON.parse(await fs.readFile(absolute, 'utf8'));
    if (write) {
      document.ravScoreModelBinding = { ...binding };
      await fs.writeFile(absolute, `${JSON.stringify(document, null, 2)}\n`, 'utf8');
      changed.push(relative);
    } else {
      assertRavScoreModelBinding(document.ravScoreModelBinding, `${relative} RavScore model binding`);
      assert.deepEqual(document.ravScoreModelBinding, binding, `${relative} has a stale RavScore model binding`);
    }
  }

  const versionPath = path.join(root, VERSION_PATH);
  const versionDocument = JSON.parse(await fs.readFile(versionPath, 'utf8'));
  if (write) {
    const releaseContract = versionDocument.releaseContract
      && typeof versionDocument.releaseContract === 'object'
      && !Array.isArray(versionDocument.releaseContract)
      ? versionDocument.releaseContract
      : {};
    const modelBindings = releaseContract.modelBindings
      && typeof releaseContract.modelBindings === 'object'
      && !Array.isArray(releaseContract.modelBindings)
      ? releaseContract.modelBindings
      : {};
    versionDocument.releaseContract = {
      ...releaseContract,
      modelBindings: {
        ...modelBindings,
        integrated: { ...binding },
        candidateGRollback: { ...candidateBinding },
      },
    };
    await fs.writeFile(versionPath, `${JSON.stringify(versionDocument, null, 2)}\n`, 'utf8');
    changed.push(VERSION_PATH);
  } else {
    const integrated = versionDocument?.releaseContract?.modelBindings?.integrated;
    const candidateGRollback = versionDocument?.releaseContract?.modelBindings?.candidateGRollback;
    assertRavScoreModelBinding(integrated, `${VERSION_PATH} integrated release binding`);
    assert.deepEqual(integrated, binding, `${VERSION_PATH} has a stale integrated release binding`);
    assertCandidateGRollbackModelBinding(candidateGRollback, `${VERSION_PATH} Candidate G rollback release binding`);
    assert.deepEqual(candidateGRollback, candidateBinding, `${VERSION_PATH} has a stale Candidate G rollback release binding`);
  }

  const adminPath = path.join(root, 'data/admin/ravscore-profile-selection.json');
  const admin = JSON.parse(await fs.readFile(adminPath, 'utf8'));
  if (write) {
    admin.requestedProfileId = binding.modelId;
    admin.activeModelId = binding.modelId;
    admin.stateSchemaVersion = binding.stateSchemaVersion;
    admin.variantId = binding.variantId;
    admin.profileId = binding.profileId;
    admin.componentSchemaId = binding.componentSchemaId;
    admin.explanationSchemaId = binding.explanationSchemaId;
    admin.rankingPolicyId = binding.rankingPolicyId;
    admin.bestTimePolicyId = binding.bestTimePolicyId;
    admin.presentationPolicyId = binding.presentationPolicyId;
    admin.modelContractSha256 = binding.modelContractSha256;
    admin.modelBundleSha256 = binding.modelBundleSha256;
    await fs.writeFile(adminPath, `${JSON.stringify(admin, null, 2)}\n`, 'utf8');
    changed.push('data/admin/ravscore-profile-selection.json');
  } else {
    assert.equal(admin.requestedProfileId, binding.modelId);
    assert.equal(admin.activeModelId, binding.modelId);
    assert.equal(admin.stateSchemaVersion, binding.stateSchemaVersion);
    assert.equal(admin.variantId, binding.variantId);
    assert.equal(admin.profileId, binding.profileId);
    assert.equal(admin.componentSchemaId, binding.componentSchemaId);
    assert.equal(admin.explanationSchemaId, binding.explanationSchemaId);
    assert.equal(admin.rankingPolicyId, binding.rankingPolicyId);
    assert.equal(admin.bestTimePolicyId, binding.bestTimePolicyId);
    assert.equal(admin.presentationPolicyId, binding.presentationPolicyId);
    assert.equal(admin.modelContractSha256, binding.modelContractSha256);
    assert.equal(admin.modelBundleSha256, binding.modelBundleSha256);
  }

  const edgePath = path.join(root, EDGE_PATH);
  const edge = (await fs.readFile(edgePath, 'utf8')).replace(/\r\n?/g, '\n');
  const edgePattern = /export const RAV_ASSISTANT_RAVSCORE_MODEL_BINDING = Object\.freeze\(\{[\s\S]*?\n\}\);/;
  const expectedEdge = replaceExactlyOnce(edge, edgePattern, renderEdgeBinding(binding), 'Edge assistant binding');
  if (write) {
    await fs.writeFile(edgePath, expectedEdge, 'utf8');
    changed.push(EDGE_PATH);
  } else {
    assert.equal(edge, expectedEdge, `${EDGE_PATH} has a stale generated RavScore binding`);
  }

  for (const { relative, sqlPath, sql, expectedSql } of sqlPlans) {
    if (write) {
      await fs.writeFile(sqlPath, expectedSql, 'utf8');
      changed.push(relative);
    } else {
      assert.equal(sql, expectedSql, `${relative} has a stale RavScore binding`);
    }
  }
  return Object.freeze({ binding, candidateBinding, changed: Object.freeze(changed) });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const write = process.argv.includes('--write');
    const result = await synchronizeRavScoreModelBinding({ write });
    console.log(`RavScore binding ${write ? 'synchronized' : 'verified'} for ${JSON_BINDING_FILES.length + SQL_BINDING_PATHS.length + 3} consumers: ${result.binding.modelBundleSha256}.`);
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'RavScore binding synchronization failed');
    process.exitCode = 1;
  }
}
