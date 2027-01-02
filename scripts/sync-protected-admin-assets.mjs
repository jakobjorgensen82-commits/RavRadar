import fs from 'node:fs/promises';
import crypto from 'node:crypto';
import {createSupabaseAdminRequester} from './lib/supabase-admin-rest.mjs';
import {attachPublicWeatherDiagnostics,buildRuntimeDiagnosticsEnvelope} from './lib/runtime-diagnostics-envelope.mjs';
import {syncProtectedHandbook,stableJsonDigest} from './lib/merge-protected-handbook.mjs';
import {assertIntegratedRavScoreSelection} from './lib/ravscore-profile-transition.mjs';
import {readProtectedAdminRavScoreSelection} from './lib/protected-admin-ravscore-selection.mjs';
import {buildProtectedRdksDocumentation} from './lib/protected-rdks-documentation.mjs';
const url=process.env.SUPABASE_URL?.replace(/\/$/,'');
const key=process.env.SUPABASE_SERVICE_ROLE_KEY;
if(!url||!key)throw new Error('SUPABASE_URL og SUPABASE_SERVICE_ROLE_KEY kræves');
const endpoint=`${url}/rest/v1/admin_documents`;
const request=createSupabaseAdminRequester({endpoint,key});
const assets={
 'weather-health':'data/live/weather-health.json',
 'runtime-diagnostics':'data/live/ravradar-runtime-diagnostics.json',
 'dmi-water-stations':'data/live/dmi-water-stations.json',
 'water-station-routing-audit':'data/live/water-station-routing-audit.json',
 'ocean-diagnostics':'data/diagnostics/dmi-ocean-diagnostics.json',
 'cache-audit':'data/diagnostics/dmi-cache-audit.json',
 'implementation-audit':'data/diagnostics/implementation-plan-audit.json',
 'coastal-point-staging-status':'data/live/coastal-point-staging-status.json',
 'coastal-parts-v2-activation':'data/geometry-v2/active-national-coastal-parts/manifest.json',
 'ravscore-profile-selection':'data/admin/ravscore-profile-selection.json',
 'handbook':'docs/handbook/content.json',
 'rdks-documentation-center':null
};
const lifecycleFields=['hasEverDelivered','firstObservationAt','lastObservationAt','lastObservationValueCm','consecutiveMissingObservationRuns','deliveryStatus','forecastCacheGeneratedAt','forecastCacheValidUntil','forecastCacheStatus','overallUsabilityStatus','forecastCacheZoneIds'];
const manifestKey='protected-asset-manifest';
const digest=payload=>crypto.createHash('sha256').update(JSON.stringify(payload)).digest('hex');
async function existingDocumentRow(documentKey){
 return (await request(`?select=payload,version&document_key=eq.${encodeURIComponent(documentKey)}&limit=1`,{},`beskyttet sync: læs ${documentKey}`))?.[0]??null;
}
async function existingDocument(documentKey){
 return (await existingDocumentRow(documentKey))?.payload??null;
}
function mergeStationDocuments(local,central){
 if(!central?.stations?.length)return local;
 const centralById=new Map(central.stations.map(st=>[String(st.stationId),st]));
 const stations=(local?.stations??[]).map(st=>{
  const old=centralById.get(String(st.stationId));
  if(!old)return st;
  const merged={...old,...st,properties:{...(old.properties??{}),...(st.properties??{})}};
  for(const field of lifecycleFields){
   const incoming=st[field];
   const missing=incoming===undefined||incoming===null||incoming==='unknown';
   if(missing&&old[field]!==undefined)merged[field]=old[field];
  }
  return merged;
 });
 for(const old of central.stations){if(!stations.some(st=>String(st.stationId)===String(old.stationId)))stations.push(old);}
 return {...central,...local,schemaVersion:Math.max(Number(local?.schemaVersion||0),Number(central?.schemaVersion||0),3),stations};
}
const previousManifest=await existingDocument(manifestKey);
const nextManifest={schemaVersion:1,assets:{}};
async function canSyncPartialPointStatus(){
 if(process.env.DMI_STAGE_READINESS_OUTCOME!=='success')return false;
 try{
  const metadata=JSON.parse(await fs.readFile('.cache/admin-config-sync.json','utf8'));
  const version=metadata?.documents?.['direction-reviews']?.version;
  return Number.isSafeInteger(version)&&version>0
   &&(await existingDocumentRow('direction-reviews'))?.version===version;
 }catch{
  return false;
 }
}
for(const [document_key,file] of Object.entries(assets)){
 if(document_key==='coastal-point-staging-status'&&process.env.DMI_STAGE_STEP_OUTCOME==='failure'
  &&!(await canSyncPartialPointStatus())){
  const previous=previousManifest?.assets?.[document_key];
  if(previous)nextManifest.assets[document_key]=previous;
  console.warn('POINT_STAGE_STATUS_SYNC_DEFERRED');
  continue;
 }
 let payload;
 if(document_key==='rdks-documentation-center')payload=await buildProtectedRdksDocumentation();
 else try{payload=JSON.parse(await fs.readFile(file,'utf8'));}catch(e){if(e.code==='ENOENT'){console.warn(`Springer over ${file}`);continue;}throw e;}
 if(document_key==='ravscore-profile-selection'){
  assertIntegratedRavScoreSelection(payload,'Lokal ravscore-profile-selection-template');
  const central=await readProtectedAdminRavScoreSelection(request);
  // Model/profile activation is owned exclusively by the two-document atomic
  // operational CAS. Generic protected sync records the observed active truth
  // in its audit manifest but must never write this document.
  payload=central;
 }
 if(document_key==='dmi-water-stations')payload=mergeStationDocuments(payload,await existingDocument(document_key));
 if(document_key==='handbook'){
  const handbook=await syncProtectedHandbook({request,source:payload,previousManifest,
   previousSourceUrl:process.env.RAVRADAR_PREVIOUS_HANDBOOK_URL});
  nextManifest.assets[document_key]=handbook.asset;
  nextManifest.handbookSync=handbook.receipt;
  console.log(`Beskyttet håndbog: ${handbook.strategy}${handbook.preservedSectionIds?.length?` (${handbook.preservedSectionIds.length} ekspertredigerede afsnit bevaret)`:''}`);
  continue;
 }
 if(document_key==='runtime-diagnostics'){
  const optionalJson=async file=>{try{return JSON.parse(await fs.readFile(file,'utf8'));}catch{return null;}};
  const auditPath='.geometry-v2-work/ravscore-integrated-public-runtime-audit.json';
  const [manifestText,audit,coverage,trace]=await Promise.all([
   fs.readFile('data/live/manifest.json','utf8').catch(()=>null),optionalJson(auditPath),
   optionalJson(auditPath+'.coastal-part-weather-coverage.json'),
   optionalJson('data/diagnostics/ravscore-current-input-stage-trace.json'),
  ]);
  payload=attachPublicWeatherDiagnostics(payload,{manifestText,audit,coverage,trace});
  const packed=buildRuntimeDiagnosticsEnvelope(payload);
  payload=packed.payload;
  console.log(`Beskyttet runtime-diagnostik pakket tabsfrit: ${packed.originalBytes} -> ${packed.storedBytes} byte`);
 }
 const hash=digest(payload);nextManifest.assets[document_key]={sha256:hash,bytes:Buffer.byteLength(JSON.stringify(payload))};
 if(document_key==='ravscore-profile-selection'){
  console.log('Central RavScore-profil verificeret read-only; skrivning ejes af operationel atomisk CAS');
 }
 else if(previousManifest?.assets?.[document_key]?.sha256===hash)console.log(`Beskyttet admin-data uændret; springer skrivning over: ${document_key}`);
 else{
  await request('?on_conflict=document_key',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({document_key,payload,updated_by:null})},`beskyttet sync: skriv ${document_key}`);
  console.log(`Beskyttet admin-data synkroniseret: ${document_key}`);
 }
}
nextManifest.generatedAt=new Date().toISOString();
await request('?on_conflict=document_key',{method:'POST',headers:{Prefer:'resolution=merge-duplicates,return=minimal'},body:JSON.stringify({document_key:manifestKey,payload:nextManifest,updated_by:null})},`beskyttet sync: skriv ${manifestKey}`);
const activationLocal=JSON.parse(await fs.readFile(assets['coastal-parts-v2-activation'],'utf8'));
const activationCentral=await existingDocument('coastal-parts-v2-activation');
if(!activationCentral||stableJsonDigest(activationCentral)!==stableJsonDigest(activationLocal)||activationCentral.publicActivation!==activationLocal.publicActivation){
 throw new Error('coastal-parts-v2-activation central readback matcher ikke den publicerede aktivering');
}
console.log(`Central kystdelsaktivering verificeret: ${activationCentral.publicActivation?'aktiv':'rollback'}`);
const ravScoreSelectionLocal=JSON.parse(await fs.readFile(assets['ravscore-profile-selection'],'utf8'));
const ravScoreSelectionCentral=await readProtectedAdminRavScoreSelection(request);
assertIntegratedRavScoreSelection(ravScoreSelectionLocal,'Lokal ravscore-profile-selection-template');
console.log(`Central RavScore-profil verificeret read-only: ${ravScoreSelectionCentral.requestedProfileId}`);

