import { PUBLIC_CONFIG } from '../../config.js?v=4.0.606';
import { collectOwnTripExport } from './own-trip-export.js?v=4.0.606&own-trip-export=20261203';
import { assertAuthIdentitySettled, authIdentityEpoch, authorizedFetch, currentSession, requireFreshSession } from './auth-service.js?v=4.0.606&auth-tabs=20261129';
import {
  TRIP_EVIDENCE_SCHEMA_VERSION,
  assertObservationTripQualityBinding,
  assertTripEvidencePrivacy,
  migrateLegacyUnattestedObservationColumns
} from './trip-evidence-contract.js?v=4.0.606';
import {
  observationOriginFields,
  assertTripObservationNestedPrivacy,
  expectedCalibrationEligibility,
  projectTripStoragePayload,
  tripEvidenceIntegrityIssues
} from './calibration-eligibility.js?v=4.0.606';
import {
  RAVSCORE_MODEL_ID,
  assertRavScoreModelBinding,
  ravScoreModelBinding
} from '../core/ravscore-model-contract.js?v=4.0.606';
import { ACCOUNT_TRIP_REPORT_SOURCE, HISTORICAL_SNAPSHOT_UNAVAILABLE } from './account-trip-report-contract.js?v=4.0.606';
import { markTripEvidenceSubmitted, tripEvidenceStorageKeys, tripEvidenceObservationColumns } from './trip-evidence-store.js?v=4.0.606&trip-owner=20261129&trip-midpoint=20270101';
const enabled=Boolean(PUBLIC_CONFIG.supabaseUrl&&PUBLIC_CONFIG.supabasePublishableKey);
const LOCAL_KEY='ravradar-observations-v2';
const OUTBOX_KEY='ravradar-observation-outbox-v1';
const SNAPSHOT_SCHEMA_VERSION=3;
const WEATHER_SNAPSHOT_FIELDS=Object.freeze([
  'generatedAt','time','provider','providerLabel','windSpeedMps','windDirectionDeg','waveHeightM','wavePeriodS',
  'waveDirectionDeg','currentSpeedMps','currentDirectionDeg','waterLevelCm','waterLevelTrendCm3h','waterTemperatureC'
]);
const LEGACY_CURRENT_RANGES=Object.freeze({windSpeedMps:[0,100],windDirectionDeg:[0,360],waveHeightM:[0,30],wavePeriodS:[0,40],waveDirectionDeg:[0,360],currentSpeedMps:[0,10],currentDirectionDeg:[0,360],waterLevelCm:[-2000,2000],waterLevelTrendCm3h:[-1000,1000],waterTemperatureC:[-10,50]});
const LEGACY_CALIBRATION_FIELDS=Object.freeze(['modelVersion','appVersion','totalScore','huntabilityScore','transportScore','mobilisationScore','windSpeedMs','windDirectionDeg','waveHeightM','wavePeriodS','waveDirectionDeg','currentSpeedMs','currentDirectionDeg','waterLevelM','waterLevelTrendM3h','maxWaveHeight24hM','hoursSinceEnergyPeak','sustainedOnshoreHours','reasonCodes']);
const LEGACY_CALIBRATION_RANGES=Object.freeze({totalScore:[0,100],huntabilityScore:[0,100],transportScore:[0,100],mobilisationScore:[0,100],windSpeedMs:[0,100],windDirectionDeg:[0,360],waveHeightM:[0,30],wavePeriodS:[0,40],waveDirectionDeg:[0,360],currentSpeedMs:[0,10],currentDirectionDeg:[0,360],waterLevelM:[-20,20],waterLevelTrendM3h:[-10,10],maxWaveHeight24hM:[0,30],hoursSinceEnergyPeak:[0,168],sustainedOnshoreHours:[0,168]});
function read(key,fallback=[]){try{return JSON.parse(localStorage.getItem(key)||'null')??fallback;}catch{return fallback;}}
function write(key,value){localStorage.setItem(key,JSON.stringify(value));}
function anonymousId(){const key='ravradar-anonymous-id';let value=localStorage.getItem(key);if(!value){value=crypto.randomUUID();localStorage.setItem(key,value);}return value;}
function publicWeatherSnapshot(weather){const source=weather&&typeof weather==='object'?weather:{};return Object.fromEntries(WEATHER_SNAPSHOT_FIELDS.map(key=>[key,source[key]??null]));}
function immutableWeatherSnapshot(weather,scoreResult){return structuredClone({schemaVersion:SNAPSHOT_SCHEMA_VERSION,capturedAt:new Date().toISOString(),sourceGeneratedAt:weather?.generatedAt??null,forecastTime:weather?.time??null,provider:weather?.provider??null,current:publicWeatherSnapshot(weather),score:{baseScore:scoreResult?.baseScore??scoreResult?.score??null,finalScore:scoreResult?.score??null,level:scoreResult?.level??null},matchedRuleIds:(scoreResult?.ruleEvaluation?.matches??[]).map(match=>String(match?.id??match?.ruleId??'').slice(0,120)).filter(Boolean).slice(0,40)});}
function observedRavScoreModelVersion(scoreResult){
  try{
    assertRavScoreModelBinding(scoreResult?.modelBinding,'Observation RavScore model binding');
    return RAVSCORE_MODEL_ID;
  }catch{return null;}
}
function record(value){return Boolean(value)&&typeof value==='object'&&!Array.isArray(value);}
function assignProjected(output,key,value){if(value!==undefined)output[key]=value;}
function projectedText(value,maximum){if(value===null)return null;return typeof value==='string'&&value.length<=maximum?value:undefined;}
function projectedNumber(value,range){if(value===null)return null;return typeof value==='number'&&Number.isFinite(value)&&value>=range[0]&&value<=range[1]?value:undefined;}
function projectLegacyCurrent(value){if(!record(value))return undefined;const projected={};for(const key of WEATHER_SNAPSHOT_FIELDS){assignProjected(projected,key,Object.hasOwn(LEGACY_CURRENT_RANGES,key)?projectedNumber(value[key],LEGACY_CURRENT_RANGES[key]):projectedText(value[key],160));}return projected;}
function projectLegacyScore(value){if(!record(value))return undefined;const projected={};assignProjected(projected,'baseScore',projectedNumber(value.baseScore,[0,100]));assignProjected(projected,'finalScore',projectedNumber(value.finalScore,[0,100]));assignProjected(projected,'level',projectedText(value.level,40));return projected;}
function projectLegacyPrediction(value){if(!record(value))return undefined;const projected={};assignProjected(projected,'probability',projectedNumber(value.probability,[0,1]));assignProjected(projected,'confidence',projectedNumber(value.confidence,[0,1]));assignProjected(projected,'modelVersion',projectedText(value.modelVersion,128));return projected;}
function projectLegacyCalibration(value){if(!record(value))return undefined;const projected={};for(const key of LEGACY_CALIBRATION_FIELDS){if(key==='reasonCodes'){if(Array.isArray(value[key]))projected[key]=value[key].filter(item=>typeof item==='string'&&item.length<=128).slice(0,12);}else assignProjected(projected,key,Object.hasOwn(LEGACY_CALIBRATION_RANGES,key)?projectedNumber(value[key],LEGACY_CALIBRATION_RANGES[key]):projectedText(value[key],128));}return projected;}
function projectLegacyRuleIds(value){const sources=[];if(Array.isArray(value.matchedRuleIds))sources.push(...value.matchedRuleIds);if(Array.isArray(value.matchedRules))sources.push(...value.matchedRules.map(rule=>typeof rule==='string'?rule:record(rule)?rule.id??rule.ruleId??null:null));if(!Array.isArray(value.matchedRuleIds)&&!Array.isArray(value.matchedRules))return undefined;return [...new Set(sources.filter(item=>typeof item==='string'&&item.length<=120))].slice(0,40);}
export function projectLegacyObservationWeatherSnapshot(value){if(!record(value))return undefined;const projected={};if(value.schemaVersion===null||(Number.isSafeInteger(value.schemaVersion)&&[2,3,4,5].includes(value.schemaVersion)))projected.schemaVersion=value.schemaVersion;for(const key of ['capturedAt','sourceGeneratedAt','forecastTime','provider','forecastSnapshotId','forecastIssuedAt','forecastValidAt','reportSource','selectedAt','historicalSnapshotStatus'])assignProjected(projected,key,projectedText(value[key],200));assignProjected(projected,'current',projectLegacyCurrent(value.current));assignProjected(projected,'score',projectLegacyScore(value.score));assignProjected(projected,'prediction',projectLegacyPrediction(value.prediction));assignProjected(projected,'matchedRuleIds',projectLegacyRuleIds(value));assignProjected(projected,'calibrationFeatures',projectLegacyCalibration(value.calibrationFeatures));return projected;}
function projectLegacyObservationRow(row){if(!record(row)||Number(row.schema_version??1)!==1||!Object.hasOwn(row,'weather_snapshot'))return row;const snapshot=projectLegacyObservationWeatherSnapshot(row.weather_snapshot),projected={...row};if(snapshot===undefined)delete projected.weather_snapshot;else projected.weather_snapshot=snapshot;return JSON.stringify(projected)===JSON.stringify(row)?row:projected;}
export function observationsEnabled(){return enabled;}
function migrateLegacyTripObservationRow(row){
  const migrated=migrateLegacyUnattestedObservationColumns(row);
  let normalized=migrated;
  if(migrated!==row){
    const calibrationFeatures=migrated.calibration_features;
    const weatherSnapshot=row?.weather_snapshot&&typeof row.weather_snapshot==='object'
      ?{...row.weather_snapshot,calibrationFeatures}
      :row?.weather_snapshot;
    normalized={...migrated,weather_snapshot:weatherSnapshot};
  }
  return projectLegacyObservationRow(normalized);
}
function readStoredObservationRows(key){
  const raw=localStorage.getItem(key);
  if(raw===null)return [];
  let rows;
  try{rows=JSON.parse(raw);}catch{throw new Error('Gemte ture kunne ikke læses sikkert.');}
  if(!Array.isArray(rows))throw new Error('Gemte ture kunne ikke læses sikkert.');
  return rows;
}
function readMigratedRows(key,strict=true){const rows=strict?readStoredObservationRows(key):read(key,[]);if(!Array.isArray(rows))return [];const migrated=rows.map(migrateLegacyTripObservationRow);if(migrated.some((row,index)=>row!==rows[index]))write(key,migrated);return migrated;}
export function getLocalObservations(){return readMigratedRows(LOCAL_KEY,false);}
export function getTripsMissingOutbox(){
  const queuedIds=new Set(readStoredObservationRows(OUTBOX_KEY).map(row=>row?.id));
  return readStoredObservationRows(LOCAL_KEY).filter(row=>record(row)
    &&row.schema_version===TRIP_EVIDENCE_SCHEMA_VERSION&&row.sync_status==='pending'
    &&Object.hasOwn(row,'user_id')&&!queuedIds.has(row.id));
}
export function getObservationSyncStatus(){const rows=readMigratedRows(LOCAL_KEY),pending=readMigratedRows(OUTBOX_KEY);return {local:rows.length,pending:pending.length,synced:rows.filter(x=>x.sync_status==='synced').length,lastAttemptAt:localStorage.getItem('ravradar-observation-last-sync')};}
export async function getOwnTripObservations({ limit = 100 } = {}) {
  if (!enabled) throw new Error('Login og turlog er ikke aktiveret endnu.');
  const identity = authIdentityEpoch();
  const active = await requireFreshSession();
  const userId = active?.user?.id;
  if (!userId) throw new Error('Din konto kunne ikke knyttes sikkert til turloggen. Log ind igen.');
  const assertOwner = () => {
    if (authIdentityEpoch() !== identity || currentSession()?.user?.id !== userId)
      throw new Error('Kontoen blev ændret. Prøv igen fra den rigtige konto.');
  };
  assertOwner();
  const safeLimit = Math.max(1, Math.min(200, Math.round(Number(limit) || 100)));
  const url = `${PUBLIC_CONFIG.supabaseUrl}/functions/v1/trip-log`;
  const { response, body } = await authorizedFetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ limit: safeLimit })
  }, { consumeJson: true });
  assertOwner();
  if (!response.ok) throw new Error(`Dine ture kunne ikke hentes (${response.status}).`);
  if (!Array.isArray(body?.rows)) throw new Error('Dine ture kunne ikke hentes sikkert.');
  return body.rows;
}
export async function getOwnTripExport({ isActive = () => true } = {}) {
  if (!enabled) throw new Error('TRIP_EXPORT_UNAVAILABLE');
  if (typeof isActive !== 'function') throw new Error('TRIP_EXPORT_INVALID');
  const identity = authIdentityEpoch();
  const assertActive = () => {
    if (authIdentityEpoch() !== identity) throw new Error('TRIP_EXPORT_OWNER_CHANGED');
    if (isActive() !== true) throw new Error('TRIP_EXPORT_CANCELLED');
  };
  assertActive();
  const active = await requireFreshSession();
  assertActive();
  const userId = active?.user?.id;
  if (!userId) throw new Error('TRIP_EXPORT_OWNER_REQUIRED');
  const assertOwner = async () => {
    assertActive();
    if (currentSession()?.user?.id !== userId) throw new Error('TRIP_EXPORT_OWNER_CHANGED');
    const fresh = await requireFreshSession();
    assertActive();
    if (fresh?.user?.id !== userId || currentSession()?.user?.id !== userId) throw new Error('TRIP_EXPORT_OWNER_CHANGED');
  };
  // Pace NEW pages, not retries. The first twelve pages fit the existing
  // minute bucket; thereafter a full-minute pause and conservative spacing
  // also keep this one export below the unchanged hourly budget. Other
  // traffic and the shared daily limit can still refuse: fail closed then.
  // Only transient time/count metadata is retained, never a resumable copy.
  let completedPages = 0, nextPageAt = 0;
  const awaitPageCapacity = async () => {
    while (performance.now() < nextPageAt) {
      assertActive();
      if (currentSession()?.user?.id !== userId) throw new Error('TRIP_EXPORT_OWNER_CHANGED');
      await new Promise(resolve => setTimeout(resolve, Math.min(1000, nextPageAt - performance.now())));
    }
    // A delay is not fresh-login evidence. Recheck after the final timer,
    // including cancellation/account changes during that asynchronous gap.
    await assertOwner();
  };
  return collectOwnTripExport({
    userId, assertOwner,
    readQueuedEvidence: () => readStoredObservationRows(tripEvidenceStorageKeys.pending),
    readLocal: () => JSON.parse(localStorage.getItem(LOCAL_KEY) ?? '[]'),
    readPending: () => JSON.parse(localStorage.getItem(OUTBOX_KEY) ?? '[]'),
    readPage: async cursor => {
      await awaitPageCapacity();
      assertActive();
      const { response, body } = await authorizedFetch(`${PUBLIC_CONFIG.supabaseUrl}/functions/v1/trip-log`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ operation: 'export-page', cursor }),
      }, { expectedUserId: userId, retry401: false, consumeJson: true });
      assertActive();
      if (!response.ok) throw new Error('TRIP_EXPORT_UNAVAILABLE');
      completedPages += 1;
      nextPageAt = performance.now() + (completedPages < 12 ? 0 : completedPages === 12 ? 61_000 : 36_000);
      return body;
    },
  });
}
function upsertLocal(row){const safe=migrateLegacyTripObservationRow(row),rows=readMigratedRows(LOCAL_KEY);const i=rows.findIndex(x=>x.id===safe.id);if(i>=0)rows[i]=safe;else rows.push(safe);write(LOCAL_KEY,rows);}
function enqueue(row){const safe=migrateLegacyTripObservationRow(row),rows=readMigratedRows(OUTBOX_KEY);if(!rows.some(x=>x.id===safe.id))rows.push(safe);write(OUTBOX_KEY,rows);}
export function remoteObservationPayload(row){const normalized=migrateLegacyTripObservationRow(structuredClone(row||{}));const {id:clientObservationId,gps:localGps,route,track,position,coordinates,latitude,longitude,location,sync_status,sync_error,synced_at,...remote}=normalized;const publicZoneId=remote.actual_zone_id||(typeof remote.zone_id==='string'?remote.zone_id:null);const payload={...remote,zone_id:Number.isSafeInteger(remote.zone_id)?remote.zone_id:null,actual_zone_id:publicZoneId,client_observation_id:clientObservationId,gps:null};return Number(payload.schema_version??1)===TRIP_EVIDENCE_SCHEMA_VERSION?projectTripStoragePayload(payload):payload;}
async function postRemote(row){
  const identity=authIdentityEpoch();
  const assertIdentity=()=>{
    if(authIdentityEpoch()!==identity)throw new Error('Kontoen blev ændret. Prøv igen fra den rigtige konto.');
  };
  const url=`${PUBLIC_CONFIG.supabaseUrl}/functions/v1/submit-observation`;
  const payload=remoteObservationPayload(row);
  const options={method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)};
  let response,receipt;
  if(payload.user_id){
    const active=await requireFreshSession();
    assertIdentity();
    if(active?.user?.id!==payload.user_id)throw new Error('Log ind med den konto, som turen tilhører, før den kan sendes.');
    ({response,body:receipt}=await authorizedFetch(url,options,{consumeJson:true}));
  }else{
    response=await fetch(url,{...options,headers:{apikey:PUBLIC_CONFIG.supabasePublishableKey,Authorization:`Bearer ${PUBLIC_CONFIG.supabasePublishableKey}`,...options.headers}});
  }
  assertIdentity();
  if(!response.ok)throw new Error('Turen kunne ikke sendes lige nu. Den bliver liggende på enheden, så du kan prøve igen.');
  if(!payload.user_id){try{receipt=await response.json();}catch{receipt=null;}}
  assertIdentity();
  if(!receipt||typeof receipt!=='object'||Array.isArray(receipt)||receipt.stored!==true)
    throw new Error('Turen kunne ikke sendes lige nu. Den bliver liggende på enheden, så du kan prøve igen.');
  if (payload.user_id && payload.schema_version === TRIP_EVIDENCE_SCHEMA_VERSION
    && payload.observation_origin === 'self-reported' && payload.trip_id
    && payload.forecast_zone_id && payload.forecast_zone_id === payload.actual_zone_id
    && payload.forecast_coastal_part_id && payload.forecast_coastal_part_id === payload.actual_coastal_part_id) {
    // The receipt already proves that the tour is saved. Forecast-statistics
    // verification is optional, uses only identity keys, and cannot undo it.
    void authorizedFetch(`${PUBLIC_CONFIG.supabaseUrl}/functions/v1/trip-log`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        operation: 'verify-trip-forecast',
        trip_id: payload.trip_id,
        client_observation_id: payload.client_observation_id,
      }),
      keepalive: true,
    }, { expectedUserId: payload.user_id, retry401: false, timeoutMs: 35_000 }).catch(() => {});
  }
  return receipt;
}
function settleObservationSync(row, state){
  const original=JSON.stringify(row);
  // The request awaited external work. Only acknowledge the exact original;
  // another submission/tab may have added, changed or removed a row meanwhile.
  const local=readMigratedRows(LOCAL_KEY);
  const localIndex=local.findIndex(value=>value.id===row.id&&JSON.stringify(value)===original);
  if(localIndex>=0){local[localIndex]={...local[localIndex],...state};write(LOCAL_KEY,local);}
  const pending=readMigratedRows(OUTBOX_KEY);
  const pendingIndex=pending.findIndex(value=>value.id===row.id&&JSON.stringify(value)===original);
  if(pendingIndex>=0){
    if(state.sync_status==='synced')pending.splice(pendingIndex,1);
    else pending[pendingIndex]={...pending[pendingIndex],...state};
    write(OUTBOX_KEY,pending);
  }
  return localIndex>=0&&pendingIndex>=0;
}
function matchingOwnPendingTripEvidence(row){
  if(!row.user_id||row.schema_version!==TRIP_EVIDENCE_SCHEMA_VERSION)return null;
  try{
    // Inspect raw bytes first: automatic receipt cleanup must not migrate
    // unrelated legacy/unknown evidence as a side effect of reading the queue.
    const pending=JSON.parse(localStorage.getItem(tripEvidenceStorageKeys.pending)||'[]');
    if(!Array.isArray(pending)||pending.some(item=>!record(item)||item.schemaVersion!==TRIP_EVIDENCE_SCHEMA_VERSION))return null;
    const matching=pending.filter(item=>item.tripId===row.trip_id);
    if(!matching.length||matching.some(item=>!sameObservationValue(item,matching[0])))return null;
    if(Object.hasOwn(matching[0],'localDraftOwnerId')&&matching[0].localDraftOwnerId!==row.user_id)return null;
    const columns=tripEvidenceObservationColumns(matching[0]);
    if(Object.entries(columns).some(([key,item])=>!sameObservationValue(row[key],item)))return null;
    return matching[0];
  }catch{return null;}
}
// Reserve the existing uploader snapshot, including its later loop rows.
// Tokens protect only exact immutable payloads, not unrelated queue entries.
const tripSubmissionIntents=new Set();
export function reserveTripEvidenceUpload(pending){
  const identity=authIdentityEpoch(),reservations=[],originals=read(LOCAL_KEY);
  for(const evidence of pending){
    try{
      const columns=tripEvidenceObservationColumns(evidence);
      const original=Array.isArray(originals)&&originals.find(row=>row?.trip_id===columns.trip_id);
      const payload=original?.schema_version===TRIP_EVIDENCE_SCHEMA_VERSION
        &&Object.entries(columns).every(([key,item])=>sameObservationValue(original[key],item))
        ?remoteObservationPayload(original):null;
      const intent={identity,columns,payload};
      reservations.push(intent);tripSubmissionIntents.add(intent);
    }catch{} // The normal uploader still validates/reports each invalid row.
  }
  return()=>{for(const intent of reservations)tripSubmissionIntents.delete(intent);};
}
function bindTripEvidenceUpload(row,columns,identity){
  const payload=remoteObservationPayload(row);
  for(const intent of tripSubmissionIntents){
    if(intent.identity===identity&&sameObservationValue(intent.columns,columns)
      &&(!intent.payload||sameObservationValue(intent.payload,payload)))intent.payload=payload;
  }
}
let observationSyncPromise=null;
async function drainPendingObservations(){
  const attempted=new Set();
  while(true){
    const row=readMigratedRows(OUTBOX_KEY).find(value=>!attempted.has(value.id));
    if(!row)break;
    attempted.add(row.id);
    const identity=authIdentityEpoch(),evidence=matchingOwnPendingTripEvidence(row);
    let receipt,settled=false;
    try{
      receipt=await postRemote({...row,sync_status:undefined,sync_error:undefined});
      settled=settleObservationSync(row,{sync_status:'synced',synced_at:new Date().toISOString(),sync_error:null});
    }catch(error){
      settleObservationSync(row,{sync_status:'pending',sync_error:error.message});
    }
    // Only this direct, fresh, typed POST receipt may finish its exact queued draft.
    // A cleanup failure is local: never recast a stored row as upload failure.
    if(evidence&&receipt?.stored===true&&settled&&authIdentityEpoch()===identity
      &&currentSession()?.user?.id===row.user_id
      &&![...tripSubmissionIntents].some(intent=>intent.identity===identity
        &&sameObservationValue(intent.payload,remoteObservationPayload(row)))
      &&sameObservationValue(matchingOwnPendingTripEvidence(row),evidence)){
      markTripEvidenceSubmitted(row.trip_id,localStorage,evidence);
    }
  }
  localStorage.setItem('ravradar-observation-last-sync',new Date().toISOString());
  return getObservationSyncStatus();
}
export async function syncPendingObservations(){
  if(!enabled)return getObservationSyncStatus();
  if(!observationSyncPromise){
    observationSyncPromise=drainPendingObservations().finally(()=>{observationSyncPromise=null;});
  }
  return observationSyncPromise;
}
export async function submitObservation({zone,huntMode,result,grams=null,scoreResult,weather,gps=null,tripId=null,observedAt=null,observationOrigin:origin}){
  assertAuthIdentitySettled();
  const session=currentSession();const row={...(origin===undefined?{}:observationOriginFields({observation_origin:origin})),id:crypto.randomUUID(),zone_id:zone.id,zone_name:zone.name,coast_type:zone.coastType||null,observed_at:observedAt||new Date().toISOString(),submitted_at:new Date().toISOString(),hunt_mode:huntMode,result,grams:grams===''||grams==null?null:Number(grams),anonymous_id:anonymousId(),user_id:session?.user?.id||null,trip_id:tripId,gps,rav_score:scoreResult?.score??null,score_level:scoreResult?.level??null,ai_probability:null,ai_confidence:null,model_version:observedRavScoreModelVersion(scoreResult),weather_snapshot:immutableWeatherSnapshot(weather,scoreResult),wind_speed_mps:weather?.windSpeedMps??null,wind_direction_deg:weather?.windDirectionDeg??null,wave_height_m:weather?.waveHeightM??null,wave_period_s:weather?.wavePeriodS??null,water_level_cm:weather?.waterLevelCm??null,current_speed_mps:weather?.currentSpeedMps??null,current_direction_deg:weather?.currentDirectionDeg??null,water_temperature_c:weather?.waterTemperatureC??null,sync_status:enabled?'pending':'local'};
  upsertLocal(row);if(!enabled)return {stored:'local',row};enqueue(row);const status=await syncPendingObservations();const stored=status.pending?'pending':'remote';return {stored,row,status};
}
function sameObservationValue(left,right){
  if(left===right)return true;
  if(!left||!right||typeof left!=='object'||typeof right!=='object'||Array.isArray(left)!==Array.isArray(right))return false;
  if(Array.isArray(left)&&left.length!==right.length)return false;
  const keys=Object.keys(left);
  return keys.length===Object.keys(right).length&&keys.every(key=>Object.hasOwn(right,key)&&sameObservationValue(left[key],right[key]));
}
function tripObservationReceipt(row,status){
  const local=readMigratedRows(LOCAL_KEY).find(value=>value.id===row.id);
  const pending=readMigratedRows(OUTBOX_KEY).some(value=>value.id===row.id);
  const stored=!pending&&local?.sync_status==='synced'
    &&sameObservationValue(remoteObservationPayload(local),remoteObservationPayload(row))?'remote':'pending';
  return {stored,row,status};
}
export async function submitTripEvidenceObservation(columns,{expectedOwnerId,requireExistingOwner=false}={}){
  assertAuthIdentitySettled();
  const identity=authIdentityEpoch();
  columns=structuredClone(columns||{});
  if(columns?.schema_version!==TRIP_EVIDENCE_SCHEMA_VERSION)throw new Error('Turen har et ugyldigt format og kan ikke gemmes.');
  assertObservationTripQualityBinding(columns);
  const integrityIssues=tripEvidenceIntegrityIssues(columns);
  if(integrityIssues.length)throw new Error(`Turen er inkonsistent og kan ikke gemmes (${integrityIssues.join(', ')}).`);
  if(columns.calibration_eligible!==expectedCalibrationEligibility(columns,ravScoreModelBinding()))throw new Error('Turens kalibreringsstatus er inkonsistent.');
  assertTripEvidencePrivacy(columns);
  let session=currentSession();
  if(session?.access_token&&!session?.user?.id)session=await requireFreshSession();
  const userId=session?.user?.id||null;
  const assertOwner=()=>{
    if(authIdentityEpoch()!==identity||(currentSession()?.user?.id||null)!==userId)
      throw new Error('Kontoen blev ændret. Prøv igen fra den rigtige konto.');
  };
  assertOwner();
  if(expectedOwnerId!==undefined&&userId!==expectedOwnerId)throw new Error('Kontoen blev ændret. Prøv igen fra den rigtige konto.');
  const existing=readMigratedRows(LOCAL_KEY).find(row=>row.trip_id===columns.trip_id);
  if(existing){
    if((existing.user_id||null)!==userId)throw new Error('Log ind med den konto, som turen tilhører, før den kan sendes.');
    if(Object.entries(columns).some(([key,value])=>!sameObservationValue(existing[key],value)))
      throw new Error('Den gemte tur er ændret og kan ikke sendes som samme tur.');
    const pending=readMigratedRows(OUTBOX_KEY).find(row=>row.id===existing.id);
    if(pending&&!sameObservationValue(remoteObservationPayload(pending),remoteObservationPayload(existing)))
      throw new Error('Den gemte tur er ændret og kan ikke sendes som samme tur.');
    bindTripEvidenceUpload(existing,columns,identity);
    if(!enabled)return {stored:'local',row:existing};
    // Retry the original immutable row, including owner and first submission time.
    // Even a restored synced row needs a new normal server acknowledgment.
    enqueue(existing);
    const status=await syncPendingObservations();
    assertOwner();
    return tripObservationReceipt(existing,status);
  }
  if(requireExistingOwner)throw new Error('En tidligere gemt tur uden kendt ejer kan ikke sendes automatisk.');
  const features=columns.calibration_features||{};
  const row={
    ...observationOriginFields(columns),
    id:existing?.id||columns.trip_id,
    zone_id:columns.actual_zone_id,
    zone_name:columns.zone_name||columns.actual_zone_id,
    coast_type:null,
    observed_at:columns.observed_at,
    submitted_at:new Date().toISOString(),
    hunt_mode:columns.hunt_mode,
    result:columns.result,
    grams:columns.grams,
    anonymous_id:existing?.anonymous_id||anonymousId(),
    user_id:session?.user?.id||null,
    trip_id:columns.trip_id,
    gps:null,
    rav_score:columns.rav_score,
    score_level:null,
    ai_probability:null,
    ai_confidence:null,
    model_version:columns.model_version,
    weather_snapshot:columns.weather_snapshot,
    wind_speed_mps:columns.wind_speed_mps,
    wind_direction_deg:columns.wind_direction_deg,
    wave_height_m:columns.wave_height_m,
    wave_period_s:columns.wave_period_s,
    water_level_cm:columns.water_level_cm,
    current_speed_mps:columns.current_speed_mps,
    current_direction_deg:columns.current_direction_deg,
    water_temperature_c:null,
    schema_version:columns.schema_version,
    trip_started_at:columns.trip_started_at,
    trip_ended_at:columns.trip_ended_at,
    search_minutes:columns.search_minutes,
    search_coverage:columns.search_coverage,
    actual_zone_id:columns.actual_zone_id,
    actual_coastal_part_id:columns.actual_coastal_part_id,
    forecast_zone_id:columns.forecast_zone_id,
    forecast_coastal_part_id:columns.forecast_coastal_part_id,
    calibration_eligible:columns.calibration_eligible,
    found:columns.found,
    forecast_snapshot_id:columns.forecast_snapshot_id,
    forecast_issued_at:columns.forecast_issued_at,
    forecast_valid_at:columns.forecast_valid_at,
    forecast_captured_at:columns.forecast_captured_at,
    calibration_features:features,
    data_quality_flags:columns.data_quality_flags,
    sync_status:enabled?'pending':'local'
  };
  const rowIssues=tripEvidenceIntegrityIssues(row);if(rowIssues.length)throw new Error(`Turen kunne ikke bindes sikkert til lagringen (${rowIssues.join(', ')}).`);
  assertTripObservationNestedPrivacy(row);
  bindTripEvidenceUpload(row,columns,identity);
  upsertLocal(row);if(!enabled)return {stored:'local',row};enqueue(row);const status=await syncPendingObservations();assertOwner();return tripObservationReceipt(row,status);
}

export async function submitAccountTripReportObservation(columns){
  assertAuthIdentitySettled();
  const identity=authIdentityEpoch();
  columns=structuredClone(columns||{});
  if(columns?.schema_version!==1||!columns?.data_quality_flags?.includes(ACCOUNT_TRIP_REPORT_SOURCE))throw new Error('Efterregistreringen har et ugyldigt format og kan ikke gemmes.');
  if(columns.calibration_eligible!==false)throw new Error('Efterregistreringen mangler de nødvendige historiske oplysninger og kan ikke gemmes som en almindelig RavRadar-tur.');
  assertTripEvidencePrivacy(columns);
  let session=currentSession();
  if(session?.access_token&&!session?.user?.id)session=await requireFreshSession();
  const assertOwner=()=>{
    if(authIdentityEpoch()!==identity||(currentSession()?.user?.id||null)!==(session?.user?.id||null))
      throw new Error('Kontoen blev ændret. Prøv igen fra den rigtige konto.');
  };
  assertOwner();
  if(!session?.user?.id)throw new Error('Log ind, før du indberetter en tur fra din konto.');
  // Inspect without rewriting legacy storage before owner/content checks.
  const existing=readStoredObservationRows(LOCAL_KEY).find(row=>row?.trip_id===columns.trip_id);
  if(existing&&existing.user_id!==session.user.id)throw new Error('Log ind med den konto, som turen tilhører, før den kan sendes.');
  if(existing&&!sameObservationValue(observationOriginFields(existing),observationOriginFields(columns)))throw new Error('Den gemte tur er ændret og kan ikke sendes som samme tur.');
  const submittedAt=existing?existing.submitted_at:new Date().toISOString();
  const row={
    ...observationOriginFields(columns),
    id:existing?.id||columns.trip_id,
    zone_id:columns.actual_zone_id,
    zone_name:columns.zone_name||columns.actual_zone_id,
    coast_type:null,
    observed_at:columns.observed_at,
    submitted_at:submittedAt,
    hunt_mode:columns.hunt_mode,
    result:columns.result,
    grams:columns.grams,
    anonymous_id:existing?existing.anonymous_id:anonymousId(),
    user_id:session.user.id,
    trip_id:columns.trip_id,
    gps:null,
    rav_score:null,
    score_level:null,
    ai_probability:null,
    ai_confidence:null,
    model_version:null,
    weather_snapshot:{schemaVersion:5,capturedAt:submittedAt,reportSource:ACCOUNT_TRIP_REPORT_SOURCE,selectedAt:columns.observed_at,historicalSnapshotStatus:HISTORICAL_SNAPSHOT_UNAVAILABLE},
    wind_speed_mps:null,
    wind_direction_deg:null,
    wave_height_m:null,
    wave_period_s:null,
    water_level_cm:null,
    current_speed_mps:null,
    current_direction_deg:null,
    water_temperature_c:null,
    schema_version:columns.schema_version,
    trip_started_at:columns.trip_started_at,
    trip_ended_at:columns.trip_ended_at,
    forecast_target_at:columns.forecast_target_at,
    search_minutes:columns.search_minutes,
    search_coverage:columns.search_coverage,
    report_accuracy:columns.report_accuracy,
    actual_zone_id:columns.actual_zone_id,
    actual_coastal_part_id:columns.actual_coastal_part_id,
    forecast_zone_id:columns.forecast_zone_id,
    forecast_coastal_part_id:columns.forecast_coastal_part_id,
    calibration_eligible:columns.calibration_eligible,
    found:columns.found,
    forecast_snapshot_id:columns.forecast_snapshot_id,
    forecast_issued_at:columns.forecast_issued_at,
    forecast_valid_at:columns.forecast_valid_at,
    forecast_captured_at:columns.forecast_captured_at,
    calibration_features:columns.calibration_features,
    data_quality_flags:[...columns.data_quality_flags],
    sync_status:enabled?'pending':'local'
  };
  assertTripEvidencePrivacy(row);
  if(existing){
    if(!sameObservationValue(remoteObservationPayload(existing),remoteObservationPayload(row)))
      throw new Error('Den gemte tur er ændret og kan ikke sendes som samme tur.');
    const pending=readStoredObservationRows(OUTBOX_KEY).find(value=>value?.id===existing.id);
    if(pending&&!sameObservationValue(remoteObservationPayload(pending),remoteObservationPayload(existing)))
      throw new Error('Den gemte tur er ændret og kan ikke sendes som samme tur.');
    if(!enabled)return {stored:'local',row:existing};
    // As for started trips, retry the original body, never a new capture time.
    enqueue(existing);
    const status=await syncPendingObservations();
    assertOwner();
    return tripObservationReceipt(existing,status);
  }
  upsertLocal(row);if(!enabled)return {stored:'local',row};enqueue(row);const status=await syncPendingObservations();return tripObservationReceipt(row,status);
}
if(typeof window!=='undefined'){window.addEventListener('online',()=>syncPendingObservations().catch(()=>{}));}
