import { mountPrivateTripStudyCard } from './admin-private-trip-study.js?v=4.0.606&study=frozen-replay-noise-20261106&auth-tabs=20261129&admin-clarity=20261219';
import { PUBLIC_CONFIG } from '../../config.js?v=4.0.606';
import { analyzeObservations } from '../services/learning-analysis.js?v=4.0.606&auth-tabs=20261129&trip-forecast=20261129&own-trip-export=20261203&trip-midpoint=20270101';
import { historicalSummary } from '../services/historical-analysis.js?v=4.0.606&auth-tabs=20261129&trip-forecast=20261129&own-trip-export=20261203&trip-midpoint=20270101';
import { loadZoneRegistry } from '../services/zone-registry.js?v=4.0.606';
import { recommendWaterStationBracket } from '../core/water-station-routing.js?v=4.0.606';
import { loadAdminDocument, readAdminDocumentNow, queueAdminDocumentSave, saveAdminDocumentNow, onAdminSaveStatus, centralAdminStorageEnabled, adminStorageHealth } from '../services/admin-document-store.js?v=4.0.606&auth-tabs=20261129';
import { listProfiles, savePermissions, PERMISSIONS, EXPERT_PERMISSIONS, myAccess, hasPermission } from '../services/permissions-service.js?v=4.0.606&auth-tabs=20261129';
import { authEnabled, currentSession, requireFreshSession, testConnection, signOut, authIdentityEpoch, onAuthChange, authorizedFetch } from '../services/auth-service.js?v=4.0.606&auth-tabs=20261129';
import { loadAdminTripCount } from '../services/admin-trip-count.js?v=4.0.606&ui=admin-current-data-20261028&auth-tabs=20261129';
import { loadAdminAccountCategories, filterAdminAccountProfiles } from '../services/admin-account-categories.js?v=4.0.606&ui=admin-current-data-20261028&auth-tabs=20261129';
import { mountOwnerAccountErasure } from './admin-account-erasure.js?v=4.0.606';
import { auditCurrentDirection } from '../core/current-direction-audit.js?v=4.0.606';
import { renderCoastlineEditor, destroyCoastlineEditor } from './admin-coastline-editor.js?v=4.0.606';
import { createDirectionEditor } from './admin-direction-editor.js?v=4.0.606&points=complete-revision-20261130&admin-clarity=20261219';
import { runFullSiteFunctionTest } from '../services/site-function-test-service.js?v=4.0.606&ui=admin-model-startup-20261101&map=plain-map-v3-20261104&auth-tabs=20261129&acceptance=admin-readonly-20261203&check=admin-forecast-check-20261206&assistant-check=20261206';
import { submitHandbookReview, listHandbookReviews, updateHandbookReview, exportLocalHandbookDrafts, localHandbookDraftCount, listLocalHandbookDrafts, deleteLocalHandbookDraft, retryLocalHandbookDraft, archiveHandbookReview, isHandbookSystemTestReview } from '../services/handbook-review-store.js?v=4.0.606&auth-tabs=20261129&review-owner=20261203&review-retry=20261203&review-archive=20261218';
import { loadVisitorReport } from '../services/visitor-report-service.js?v=4.0.606&report=scope-20261108&auth-tabs=20261129';
import { decodeRuntimeDiagnosticsEnvelope } from '../services/protected-runtime-envelope.js?v=4.0.606';
import { sanitizeTrustedHtml } from '../services/html-sanitizer.js?v=4.0.606';
import { projectAdminObservationDto } from '../services/calibration-eligibility.js?v=4.0.606';
import {
 applyAdminObservationModelPolicy,
 resolveAdminActivePublicRavScore,
} from './admin-active-ravscore.js?v=4.0.606';
import {
 loadConditions,
 loadDataManifest,
 loadPublicStartupSnapshot,
 loadZones,
} from '../services/data-service.js?v=4.0.606&ui=admin-model-startup-20261101&map=plain-map-v3-20261104';

const SITE_TEST_MODE=new URLSearchParams(location.search).has('ravradarAdminSiteTest');
function canOpenAdmin() {
 if (window.self === window.top) return true;
 // The built-in site test uses a single frame on the same origin.
 if (!SITE_TEST_MODE || window.parent !== window.top) return false;
 try {
  return window.parent.location.origin === location.origin;
 } catch {
  return false;
 }
}

if (!canOpenAdmin()) {
 const gate = document.querySelector('.admin-auth-gate');
 if (gate) gate.textContent = 'Åbn RavRadars administration direkte i en fane.';
 throw new Error('Admin kræver en selvstændig fane.');
}

const VERSION='4.0.606';
const WATER_ROUTING_KEY='ravradar-water-station-routing-v1';
const DIRECTION_REVIEW_KEY='ravradar-direction-reviews-v1';
const COASTLINE_DRAFT_KEY='ravradar-coastline-overrides-v1';
const esc=v=>String(v??'').replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
const getJson=async url=>{const r=await fetch(url,{cache:'no-store'});if(!r.ok)throw new Error(`${url}: ${r.status}`);return r.json();};
const download=(name,data)=>{const blob=new Blob([typeof data==='string'?data:JSON.stringify(data,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),0);};
const sha256Text=async value=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(value)))).map(byte=>byte.toString(16).padStart(2,'0')).join('');


const state={access:null,connection:null,storageHealth:null,publicLoadStatus:'pending',publicLoadError:null,zoneRegistryStatus:'pending',coastlineDraftsStatus:'pending',coastlineDraftsError:null,waterStations:[],waterStationsLoading:true,waterStationsReady:false,waterStationsError:null,stationRoutingAudit:null,waterRouting:{schemaVersion:1,zones:{}},waterRoutingSource:'unknown',waterStationsSource:'unknown',stationMap:null,selectedRoutingZoneId:null,tab:'dashboard',zones:[],zoneCollection:{type:'FeatureCollection',features:[]},coastalParts:{zones:{}},zoneRegistry:{counts:{registered:0,active:0,legacy:0}},coastlineDrafts:{schemaVersion:4,overrides:{},partOwnership:{},disabledParts:{}},selectedCoastlineZoneId:null,publicManifest:null,conditions:{zones:{}},health:null,runtime:null,runtimeDetails:null,oceanDiagnostics:null,cacheAudit:null,implementationAudit:null,pointStagingStatus:{schemaVersion:null,entries:[],available:false},profiles:[]};
const content=document.querySelector('#adminContent');
let verifiedPublicRuntimePromise=null;
let adminTripCountRenderEpoch=0;
let disposeAdminTripCount=null;
let adminUserRenderEpoch=0;
let disposeAdminUserCategories=null;
let disposeOwnerAccountErasure=null;
function invalidateAdminUserCategories(){adminUserRenderEpoch++;disposeAdminUserCategories?.();disposeAdminUserCategories=null;}

function invalidateAdminTripCount(){adminTripCountRenderEpoch++;disposeAdminTripCount?.();disposeAdminTripCount=null;}
function adminTripCountCard(){
 if(state.access?.profile?.is_active!==true||!allowed('full_admin'))return '';
 return '<article class="admin-card" id="adminTripCount"><h2>Samlet gemte ture/observationer</h2><div class="metric" data-trip-count-total>AFVENTER</div><p>Heraf markerede testture: <span data-trip-count-test>—</span></p><p class="muted">Alle gemte rækker i det aktive lager, også anonyme og ældre indberetninger. Umarkerede rækker er ikke verificerede virkelige ture.</p><p class="hint" data-trip-count-time>Optællingen hentes sikkert.</p><button class="admin-button secondary" data-trip-count-refresh>Opdatér optælling</button></article>';
}
function mountAdminTripCount(){
 const card=document.querySelector('#adminTripCount');if(!card)return;
 const generation=adminTripCountRenderEpoch,identity=authIdentityEpoch(),owner=currentSession()?.user?.id;
 const total=card.querySelector('[data-trip-count-total]'),test=card.querySelector('[data-trip-count-test]');
 const time=card.querySelector('[data-trip-count-time]'),button=card.querySelector('[data-trip-count-refresh]');let serial=0;
 const visible=()=>generation===adminTripCountRenderEpoch&&state.tab==='dashboard'&&card.isConnected
  &&document.querySelector('#adminTripCount')===card&&identity===authIdentityEpoch()&&owner===currentSession()?.user?.id
  &&Boolean(owner)&&state.access?.profile?.id===owner&&state.access.profile.is_active===true&&allowed('full_admin');
 const unavailable=()=>{total.textContent='IKKE TILGÆNGELIGT';test.textContent='—';time.textContent='Optællingen kunne ikke bekræftes. Prøv at opdatere.';};
 const unsubscribe=onAuthChange(()=>{if(identity===authIdentityEpoch()&&owner===currentSession()?.user?.id)return;serial++;if(card.isConnected)unavailable();});
 disposeAdminTripCount=()=>{serial++;unsubscribe();};
 const refresh=async()=>{
  const request=++serial;if(!visible())return;button.disabled=true;total.textContent='HENTER…';test.textContent='—';time.textContent='Optællingen hentes sikkert.';
  try{const result=await loadAdminTripCount();if(!visible()||request!==serial)return;
   total.textContent=String(result.storedCount);test.textContent=String(result.markedTestCount);
   time.textContent='Optalt '+new Date(result.startedAt).toLocaleString('da-DK')+' – '+new Date(result.completedAt).toLocaleTimeString('da-DK')+'. Lagerdelene læses efter hinanden.';
  }catch{if(visible()&&request===serial)unavailable();}
  finally{if(visible()&&request===serial)button.disabled=false;}
 };
 button.onclick=refresh;void refresh();
}

function loadVerifiedPublicRuntime(){
 if(!verifiedPublicRuntimePromise){
   const pending=(async()=>{
   const manifest=await loadDataManifest();
   if(!manifest)throw new Error('Det offentlige manifest kunne ikke verificeres.');
   const [conditions,zones,modelStartup]=await Promise.all([
    loadConditions({manifest}),
    loadZones({manifest}),
    loadPublicStartupSnapshot({manifest}),
   ]);
   if(conditions?.available!==true)throw new Error('Den offentlige startpakke kunne ikke verificeres.');
   return{manifest,conditions,zones,modelStartup};
   })();
   verifiedPublicRuntimePromise=pending;
   pending.catch(()=>{if(verifiedPublicRuntimePromise===pending)verifiedPublicRuntimePromise=null;});
 }
 return verifiedPublicRuntimePromise;
}

function activePublicRavScoreState(){
 if(state.publicLoadStatus==='pending'||state.publicLoadStatus==='failed')return{ok:false,error:state.publicLoadError||new Error('Den offentlige vejrpakke afventer kontrol.')};
 try{
  return{ok:true,value:resolveAdminActivePublicRavScore({
   manifest:state.publicManifest,
   conditions:state.publicModelStartup,
  })};
 }catch(error){
  return{ok:false,error};
 }
}

function activeModelUnavailableCard(active,{title='Offentlig RavScore-model'}={}){
 const waiting=state.publicLoadStatus==='pending'||(state.publicLoadStatus!=='failed'&&(!state.publicManifest||!state.conditions?.ravScoreRuntime));
 return `<article class="admin-card status-warning"><h2>${esc(title)}</h2><div class="metric status-warning">${waiting?'AFVENTER VERIFIKATION':'BLOKERET'}</div><p class="muted">${waiting?'Den manifestbundne offentlige model hentes og verificeres.':'Modelbindingen kunne ikke verificeres på tværs af manifest, startpakke og scoreprofil.'}</p>${waiting?'':`<p class="hint">${esc(active?.error?.message||'Ukendt modelbindingsfejl')}</p>`}</article>`;
}

function activeAdminObservationDto(row,activeModel){
 return applyAdminObservationModelPolicy(
  projectAdminObservationDto(row,activeModel.binding),
  activeModel,
 );
}

function setLocalJsonSafely(key,payload){try{localStorage.setItem(key,JSON.stringify(payload));return true}catch(error){console.warn(`[RavRadar] Lokal browsercache kunne ikke gemmes for ${key}; Supabase-gemning fortsætter.`,error);return false}}

let adminConnectionRead=0,adminPublicRead=0,adminWaterRead=0,adminCoastlineRead=0,adminHandbookRead=0,adminViewEpoch=0,pendingCleanAdminRead=null;
function currentAdminRead(){
 const identity=authIdentityEpoch(),owner=currentSession()?.user?.id;
 return()=>Boolean(owner)&&identity===authIdentityEpoch()&&owner===currentSession()?.user?.id
  &&state.access?.profile?.id===owner&&state.access.profile.is_active===true&&hasPermission(state.access,'admin_access');
}
function rememberCleanBlockedAdminRead(tab,host=null){
 pendingCleanAdminRead={tab,host,epoch:adminViewEpoch,current:currentAdminRead()};
}
function updateCleanBlockedAdminRead(){
 const pending=pendingCleanAdminRead;
 if(!pending||pending.tab!==state.tab||pending.epoch!==adminViewEpoch||!pending.current()
   ||!content.isConnected||document.querySelector('#adminContent')!==content)return;
 if(pending.tab==='directionAudit'){
  const host=document.querySelector('#adminDirectionEditorRead');
  if(document.body.dataset.adminReady!=='true'||host!==pending.host||!host?.isConnected||host.parentNode!==content)return;
  mountAdminDirectionEditor(host);pendingCleanAdminRead=null;return;
 }
 const active=activePublicRavScoreState();
 if(pending.tab==='system'){
  const host=document.querySelector('#adminSystemModelRead'),button=document.querySelector('#exportDiag');
  if(host!==pending.host||!host?.isConnected||host.parentNode?.parentNode!==content||!button?.isConnected)return;
  host.innerHTML=systemModelReadHtml(active);button.hidden=!active.ok;button.disabled=!active.ok;
  if(active.ok)pendingCleanAdminRead=null;return;
 }
 if(pending.tab==='learning'){
  const host=document.querySelector('#adminLearningModelRead');
  if(host!==pending.host||!host?.isConnected||host.parentNode!==content)return;
  host.innerHTML=learningModelReadHtml(active);if(active.ok)pendingCleanAdminRead=null;return;
 }
 if(!active.ok)return;
 const guideHidden=document.querySelector('#moduleGuideBody')?.hidden===true;
 render();
 if(guideHidden){const body=document.querySelector('#moduleGuideBody'),toggle=document.querySelector('#toggleModuleGuide');
  if(body)body.hidden=true;if(toggle){toggle.textContent='Vis guide';toggle.setAttribute('aria-expanded','false');}}
}
function waterRoutingSourceNotice(){
 const labels={central:'læst fra databasen','local-cache':'gemt kopi på enheden','project-file':'projektets standardfil','empty-default':'ingen gemte valg',unknown:'ikke bekræftet'};
 const routing=labels[state.waterRoutingSource]||labels.unknown,stations=labels[state.waterStationsSource]||labels.unknown;
 const central=state.waterRoutingSource==='central'&&state.waterStationsSource==='central';
 return '<article class="admin-card '+(central?'':'status-warning')+'"><h2>Grundlag for stationsvisningen</h2><p>Ved indlæsning: valg af kilder '+esc(routing)+' · stationsregister '+esc(stations)+'.</p><p class="hint">'+(central?'Både kildevalget og stationslisten blev hentet fra databasen.':'Databasens oplysninger kunne ikke hentes fuldt ud. Derfor kan den viste kopi være ældre end de senest gemte valg.')+' Kortet viser valgene i denne visning. Den offentlige prognose bruger kun kilder med gyldige data for den enkelte time. Senere ændringers gemmestatus vises særskilt.</p></article>';
}
function updatePendingAdminWeather(){
 if(!currentAdminRead()()||state.tab!=='weather')return;
 const query=document.querySelector('#weatherZoneSearch')?.value||'';
 const guideHidden=document.querySelector('#moduleGuideBody')?.hidden===true;
 renderWeather();content.insertAdjacentHTML('afterbegin',moduleGuide());bindModuleGuide();
 const search=document.querySelector('#weatherZoneSearch');
 if(search){search.value=query;search.oninput?.();}
 if(guideHidden){const body=document.querySelector('#moduleGuideBody'),toggle=document.querySelector('#toggleModuleGuide');
  if(body)body.hidden=true;if(toggle){toggle.textContent='Vis guide';toggle.setAttribute('aria-expanded','false');}}
}
function weatherHealthDisplay(status){
 const states={ok:['I orden','status-good'],good:['I orden','status-good'],degraded:['Advarsel om vejrdata','status-warning'],warning:['Advarsel','status-warning'],alarm:['Driftsfejl','status-bad'],bad:['Driftsfejl','status-bad'],error:['Driftsfejl','status-bad']};
 const [label,style]=states[status]??['Afventer status','status-warning'];
 return {label,css:'metric '+style};
}

function adminOverviewReadiness(){
 const connection=state.connection,storage=state.storageHealth;
 const knownRegistry=state.zoneRegistryStatus==='ready';
 const publicReady=state.publicLoadStatus==='ready';
 const documents=['water-level-station-routing','direction-reviews','coastline-overrides'].map(key=>{
  const row=storage?.documents?.[key];
  const confirmed=row?.ok===true&&row.exists===true&&Number.isSafeInteger(row.version)&&row.version>0;
  return {key,row,confirmed};
 });
 const storageReady=storage?.ok===true&&documents.every(({confirmed})=>confirmed);
 const documentLabels={'water-level-station-routing':'Vandstandskilder','direction-reviews':'Land- og havpunkter','coastline-overrides':'Kystlinjer'};
 const documentRows=documents.map(({key,row,confirmed})=>{
  let status='Ikke bekræftet';
  if(!storage)status='Afventer kontrol';
  else if(row?.ok===false)status='✕ Fejl';
  else if(row?.ok===true&&row.exists===false)status='○ Ikke oprettet endnu';
  else if(confirmed)status='✓ Centralt';
  return `<tr><td>${esc(documentLabels[key])}</td><td>${status}</td><td>${row?.updatedAt?esc(new Date(row.updatedAt).toLocaleString('da-DK')):'—'}</td><td>${confirmed?row.version:'—'}</td></tr>`;
 }).join('');
 return{
  connectionLabel:!connection?'AFVENTER':connection.ok?'TILSLUTTET':'IKKE BEKRÆFTET',
  connectionDetail:!connection?'Forbindelsen kontrolleres…':connection.ok?'Login og central database er bekræftet':'Central forbindelse kunne ikke bekræftes',
  connectionClass:connection?.ok?'metric status-good':'metric status-warning',
  storageLabel:!storage?'AFVENTER':storageReady?'KLAR':'IKKE BEKRÆFTET',
  storageClass:storageReady?'metric status-good':'metric status-warning',
  zoneLabel:`${publicReady?Object.keys(state.conditions.zones||{}).length:'—'}/${knownRegistry?state.zoneRegistry.counts.registered:'—'}`,
  zoneDetail:knownRegistry?`${state.zoneRegistry.counts.active} aktive, ${state.zoneRegistry.counts.legacy} historiske. ${publicReady?'Offentlige vejrdata er verificeret.':'Vejrdata er endnu ikke bekræftet.'}`
   :state.zoneRegistryStatus==='failed'?'Zoneregisteret kunne ikke bekræftes.':'Zoneregisteret hentes…',
  documentRows,
 };
}
function updateAdminOverviewReadiness(){
 updatePendingAdminCoastlineEditor();
  updatePendingAdminZones();
 if(state.tab==='operations')updateOperationsPublicReference();
 if(state.tab!=='dashboard'||!currentAdminRead()())return;
 const view=adminOverviewReadiness();
 const text=(id,value,css)=>{const node=document.querySelector('#'+id);if(node){node.textContent=value;if(css)node.className=css;}};
 text('adminConnectionState',view.connectionLabel,view.connectionClass);text('adminConnectionDetail',view.connectionDetail);
 text('adminStorageState',view.storageLabel,view.storageClass);text('adminZoneCount',view.zoneLabel);text('adminZoneDetail',view.zoneDetail);
 const health=weatherHealthDisplay(state.health?.status);
 text('adminHealthState',health.label,health.css);
  text('adminAlarmStatus',adminAlarmNotice());
 const rows=document.querySelector('#adminDocumentStatusRows');if(rows)rows.innerHTML=view.documentRows;
 const active=activePublicRavScoreState(),model=document.querySelector('#adminModelStatus');
 if(model)model.innerHTML=active.ok?`<article class="admin-card"><h2>Scoremotor</h2><div class="metric">20/50/30</div><p class="muted">${esc(active.value.statusDa)} Faglige ændringer gennemgår kode, tests og versionsstyring.</p></article>`:activeModelUnavailableCard(active,{title:'Scoremotor'});
 const availability=document.querySelector('#adminScoreAvailability');if(availability)availability.innerHTML=scoreAvailabilityCard();
 text('adminPublicPackageState',state.publicLoadStatus==='ready'?'Bekræftet':state.publicLoadStatus==='pending'?'Kontrollerer…':'Ikke bekræftet',state.publicLoadStatus==='ready'?'metric status-good':'metric status-warning');
 const retry=document.querySelector('#retryAdminPublicRuntime');if(retry)retry.disabled=state.publicLoadStatus==='pending';
}
async function refreshAdminOverviewConnections(){
 const serial=++adminConnectionRead,current=currentAdminRead(),keep=()=>current()&&serial===adminConnectionRead;
 if(!keep())return;
 state.storageHealth=null;state.connection=null;updateAdminOverviewReadiness();
 const tasks=[Promise.resolve().then(()=>adminStorageHealth(['water-level-station-routing','direction-reviews','coastline-overrides']))
  .catch(()=>({ok:false,documents:{},error:'Central lagring kunne ikke bekræftes.'}))
  .then(result=>{if(keep()){state.storageHealth=result;updateAdminOverviewReadiness();}})];
 tasks.push(Promise.resolve().then(()=>testConnection()).catch(()=>({ok:false}))
  .then(result=>{if(keep()){state.connection=result;const header=document.querySelector('#adminSupabaseHeader');
   if(header){header.textContent=result.ok?'Supabase tilsluttet':'Supabase ikke bekræftet';header.classList.toggle('ok',result.ok);header.classList.toggle('bad',!result.ok);}
   updateAdminOverviewReadiness();}}));
 await Promise.all(tasks);
}
async function refreshAdminPublicRuntime(){
 const serial=++adminPublicRead,current=currentAdminRead(),keep=()=>current()&&serial===adminPublicRead;
 if(!keep())return;
 state.publicLoadStatus='pending';state.publicLoadError=null;updateAdminOverviewReadiness();updateCleanBlockedAdminRead();
 try{
  const runtime=await loadVerifiedPublicRuntime();if(!keep())return;
  state.publicManifest=runtime.manifest;state.conditions=runtime.conditions;state.coastalParts=runtime.zones.coastalParts;state.publicModelStartup=runtime.modelStartup;
  state.publicLoadStatus='ready';
 }catch{
  if(!keep())return;state.publicLoadStatus='failed';
  state.publicLoadError=new Error('Den offentlige vejrpakke kunne ikke verificeres. Prøv at hente den igen.');
 }
 updateAdminOverviewReadiness();
 updatePendingAdminWeather();
 updateCleanBlockedAdminRead();
}
function retryAdminPublicRuntime(){
 if(!currentAdminRead()())return;
 verifiedPublicRuntimePromise=null;
 void refreshAdminPublicRuntime();
 void loadPriorityWaterStationAdminData().catch(()=>{});
}

function updatePendingAdminCoastlineEditor(){
 if(currentAdminRead()()&&state.tab==='coastlineEditor'&&document.querySelector('#adminCoastlineWaiting'))renderAdminCoastlineEditor();
}
function adminAlarmNotice(){
 const alarm=state.health?.alerts?.shouldNotifyAdministrator;
 return alarm===true?'⚠️ DMI har været ustabilt længe nok til en administratoralarm.'
  :alarm===false?'✓ Ingen ny administratoralarm nødvendig.':'Administratoralarm er endnu ikke bekræftet.';
}
function updatePendingAdminZones(){
 if(!currentAdminRead()()||state.tab!=='zones')return;
 const waiting=document.querySelector('#adminZonesWaiting');
 if(waiting){if(waiting.dataset.registryState!==state.zoneRegistryStatus)renderZones();return;}
 const list=document.querySelector('#zoneList');
 if(list&&list.dataset.publicLoadStatus!==state.publicLoadStatus)document.querySelector('#zoneSearch')?.oninput?.();
}
async function refreshAdminCoastlineDrafts(){
 // Once an editor has a centrally read document, later bootstrap completion
 // must never replace its document or its locally secured pending changes.
 if(state.coastlineDraftsStatus==='ready')return;
 const serial=++adminCoastlineRead,current=currentAdminRead(),keep=()=>current()&&serial===adminCoastlineRead;
 if(!keep())return;
 state.coastlineDraftsStatus='pending';state.coastlineDraftsError=null;updatePendingAdminCoastlineEditor();
 try{
  const row=await readAdminDocumentNow('coastline-overrides');if(!keep())return;
  if(!row?.payload?.overrides)throw new Error('Central kystkonfiguration blev ikke bekræftet.');
  state.coastlineDrafts=row.payload;state.coastlineDrafts.partOwnership||={};state.coastlineDrafts.disabledParts||={};
  setLocalJsonSafely(COASTLINE_DRAFT_KEY,state.coastlineDrafts);state.coastlineDraftsStatus='ready';
 }catch{
  if(!keep())return;
  state.coastlineDraftsStatus='failed';state.coastlineDraftsError='Den centrale kystkonfiguration kunne ikke læses. Ingen lokale ændringer er erstattet.';
 }
 updatePendingAdminCoastlineEditor();
}

async function loadPriorityWaterStationAdminData(){
 const serial=++adminWaterRead,current=currentAdminRead(),keep=()=>current()&&serial===adminWaterRead;
 if(!keep())return;
 state.waterStationsLoading=true;state.waterStationsReady=false;state.waterStationsError=null;state.waterRoutingSource='unknown';state.waterStationsSource='unknown';
 state.zoneRegistryStatus='pending';updateAdminOverviewReadiness();
 if(state.tab==='waterStations')render();
 try{
   const registry=loadZoneRegistry({forceRefresh:true}).then(value=>{if(keep()){
    state.zoneRegistry=value;state.zones=value.active||[];state.zoneCollection=value.collection;
    state.zoneRegistryStatus='ready';updateAdminOverviewReadiness();}return value;},error=>{
     if(keep()){state.zoneRegistryStatus='failed';updateAdminOverviewReadiness();}throw error;});
   const [zoneRegistry,stationInventory,stationRouting,coastalParts]=await Promise.all([
    registry,
   loadAdminDocument('dmi-water-stations',{stations:[]},{includeSource:true}).catch(()=>({payload:{stations:[]},source:'fallback'})),
   getJson('./data/water-level-station-routing.json').then(payload=>({payload,source:'project-file'})).catch(()=>({payload:{schemaVersion:1,zones:{}},source:'empty-default'})),
   loadVerifiedPublicRuntime().then(runtime=>runtime.zones.coastalParts)
  ]);
  const centralRouting=await loadAdminDocument('water-level-station-routing',stationRouting.payload,{includeSource:true});
   if(!keep())return;
  state.zoneRegistry=zoneRegistry;state.zones=zoneRegistry.active||[];state.zoneCollection=zoneRegistry.collection||{type:'FeatureCollection',features:zoneRegistry.all||[]};
  state.waterStations=stationInventory.payload.stations||[];state.waterRouting=centralRouting.payload?.zones?centralRouting.payload:{schemaVersion:1,zones:{}};
  state.waterStationsSource=Array.isArray(stationInventory.payload?.stations)?(stationInventory.source==='fallback'?'empty-default':stationInventory.source):'unknown';
  state.waterRoutingSource=centralRouting.payload?.zones?(centralRouting.source==='fallback'?stationRouting.source:centralRouting.source):'unknown';
  state.coastalParts=coastalParts?.zones?coastalParts:{schemaVersion:2,zones:{}};
  setLocalJsonSafely(WATER_ROUTING_KEY,state.waterRouting);
  state.waterStationsReady=true;state.waterStationsLoading=false;
  if(state.tab==='waterStations')render();
  window.dispatchEvent(new CustomEvent('ravradar:water-stations-ready',{detail:{stations:state.waterStations.length,zones:state.zones.length}}));
 }catch(error){
   if(!keep())return;
  state.waterStationsLoading=false;state.waterStationsReady=false;state.waterStationsError=error;
  if(state.tab==='waterStations')render();
  throw error;
 }
}

async function loadPointStagingStatus(){
 const unavailable=readState=>({schemaVersion:null,entries:[],available:false,readState});
 if(!centralAdminStorageEnabled())return unavailable('read-unavailable');
 try{
  const row=await readAdminDocumentNow('coastal-point-staging-status');
  // An authenticated empty response can also reflect visibility restrictions.
  // It is not proof of a global absence or a verified empty candidate list.
  if(row===null)return unavailable('no-visible-row');
  if(row?.payload?.available===false)return unavailable('read-unavailable');
  return Array.isArray(row?.payload?.entries)?row.payload:unavailable('invalid-payload');
 }catch{return unavailable('read-unavailable');}
}

async function boot(){
 if(!authEnabled()||!currentSession()?.access_token){location.replace('./');return;}
 const identity=authIdentityEpoch();
 const gate=document.querySelector('.admin-auth-gate');
 const stage=text=>{if(gate)gate.innerHTML=`<div class="auth-stage"><b>${esc(text)}</b><small>Din eksisterende Supabase-opsætning ændres ikke.</small></div>`;};
 const fail=error=>{if(gate)gate.innerHTML=`<div class="auth-error"><h2>Administration kunne ikke åbnes</h2><p>${esc(error.message)}</p><div class="toolbar"><button id="retryAdminAuth" class="admin-button">Prøv igen</button><a class="admin-button secondary" href="./">Til kortet</a></div><details><summary>Teknisk kontrol</summary><p>Fejlen opstod under sikker kontrol af session, profil eller rettigheder. Ingen nøgler eller Supabase-indstillinger er ændret.</p></details></div>`;document.querySelector('#retryAdminAuth')?.addEventListener('click',()=>location.reload());};
 try{stage('Kontrollerer Supabase-session…');await requireFreshSession();stage('Henter profil og rettigheder…');const access=await myAccess();if(authIdentityEpoch()!==identity)return;state.access=access;if(!hasPermission(state.access,'admin_access'))throw new Error('Din konto har ikke adgang til administrationen.');stage('Starter administration…');document.body.classList.remove('admin-locked');document.body.classList.add('admin-unlocked');applyTabPermissions();render();
 }catch(error){console.error('Admin adgangskontrol fejlede',error);fail(error);return;}

 // Vandstandskilder og den centrale routing indlæses i deres egen prioriterede kæde.
 // Ingen diagnose-, regel- eller historikkald må forsinke eller senere overskrive denne tilstand.
 const current=currentAdminRead();
 const connections=refreshAdminOverviewConnections();
 const publicRuntime=refreshAdminPublicRuntime();
 const waterPriority=loadPriorityWaterStationAdminData().catch(()=>null);
 const coastlineDrafts=refreshAdminCoastlineDrafts();
 const diagnostics=(async()=>{
  const [health,runtime,stationRoutingAudit,oceanDiagnostics,cacheAudit,implementationAudit,pointStagingStatus]=await Promise.all([
   loadAdminDocument('weather-health',null).catch(()=>null),loadAdminDocument('runtime-diagnostics',null).catch(()=>null),loadAdminDocument('water-station-routing-audit',null).catch(()=>null),loadAdminDocument('ocean-diagnostics',null).catch(()=>null),loadAdminDocument('cache-audit',null).catch(()=>null),loadAdminDocument('implementation-audit',null).catch(()=>null),loadPointStagingStatus()]);
  const runtimeDetails=runtime?await decodeRuntimeDiagnosticsEnvelope(runtime).catch(()=>null):null;if(!current())return;
  state.health=health;state.runtime=runtime;state.runtimeDetails=runtimeDetails;state.stationRoutingAudit=stationRoutingAudit;state.oceanDiagnostics=oceanDiagnostics;state.cacheAudit=cacheAudit;state.implementationAudit=implementationAudit;state.pointStagingStatus=Array.isArray(pointStagingStatus?.entries)?pointStagingStatus:{schemaVersion:null,entries:[],available:false};updateAdminOverviewReadiness();updatePendingAdminWeather();
  const remoteReviews=await loadAdminDocument('direction-reviews',{zones:directionReviews()});if(!current())return;
  if(remoteReviews?.zones)localStorage.setItem(DIRECTION_REVIEW_KEY,JSON.stringify(remoteReviews.zones));
  updateAdminOverviewReadiness();
 })();
 await Promise.allSettled([connections,publicRuntime,waterPriority,coastlineDrafts,diagnostics]);if(!current())return;
 document.body.dataset.adminReady='true';updateCleanBlockedAdminRead();window.dispatchEvent(new CustomEvent('ravradar:admin-ready',{detail:{version:VERSION,tab:state.tab}}));
}


const TAB_PERMISSIONS={dashboard:'admin_access',operations:'full_admin',weather:'diagnostics_view',waterStations:'zones_view',zones:'zones_view',coastlineEditor:'zones_weather_edit',directionAudit:'zones_weather_edit',observations:'observations_view',history:'observations_view',visitors:'full_admin',learning:'learning_manage',users:'experts_manage',handbook:'handbook_view',documentation:'handbook_view',system:'system_manage'};
const visitorTabButton=document.createElement('button');visitorTabButton.dataset.tab='visitors';visitorTabButton.textContent='Besøg';document.querySelector('[data-tab="learning"]')?.before(visitorTabButton);
function allowed(permission){return !permission||hasPermission(state.access,permission);}
function applyTabPermissions(){document.querySelectorAll('.admin-tabs button').forEach(button=>{const permission=TAB_PERMISSIONS[button.dataset.tab];button.hidden=!allowed(permission);button.disabled=!allowed(permission);});}
function guard(permission,message='Du har ikke rettighed til denne funktion.'){
 if(allowed(permission))return true;
 if(SITE_TEST_MODE){window.dispatchEvent(new CustomEvent('ravradar:test-permission-denied',{detail:{permission,message,tab:state.tab}}));console.warn(`[RavRadar sitetest] ${message}`,{permission,tab:state.tab});return false;}
 alert(message);return false;
}
document.querySelectorAll('.admin-tabs button').forEach(button => {
  button.addEventListener('click', () => {
    const permission = TAB_PERMISSIONS[button.dataset.tab];
    if (!guard(permission)) return;
    state.tab = button.dataset.tab;
    document.querySelectorAll('.admin-tabs button').forEach(tab => tab.classList.toggle('active', tab === button));
    render();
  });
});

const MODULE_GUIDES={
  dashboard:{title:'Start her',purpose:'Her får du hurtigt at vide, om RavRadar er opdateret og fungerer.',steps:['Se først status for den offentlige prognose, vejrzonerne og databasen.','Ved tvivl skal du trykke Kør samlet sitetest. Resultatet vises på denne side.','Åbn Datakvalitet, hvis vejret mangler eller er for gammelt. Åbn System, hvis du vil hente en fejlrapport.'],result:'Grøn betyder, at kontrollen er bestået. Gul betyder, at noget skal undersøges. Rød betyder, at en kontrol er fejlet.'},
  operations:{title:'Drift og forbrug',purpose:'Her kan du se den aktuelle prognose, de seneste vejrkørsler, backupkontroller og de senest målte forbrugstal.',steps:['Kontrollér prognosens tidspunkt og den seneste faktiske vejrbearbejdning.','Tryk Opdatér status, hvis du vil læse kørsler og forbrug igen.','Brug vejledningen nederst, hvis en kørsel eller en backupkontrol har fejlet.'],result:'Forbrug kan have en anden måledato end vejret. Værdier uden bekræftet måling vises som ukendte.'},
  weather:{title:'Vejrdata og prognoser',purpose:'Her kan du se, hvor godt de seneste vejrhentninger dækker Danmark, og om kilderne har problemer.',steps:['Se først hvor mange zoner der har de fire aktuelle vejrfelter.','Se derefter DMI-tallene. DMI er den primære vejrleverandør; andre kilder kan udfylde huller.','Søg efter en bestemt zone nederst, hvis du vil se dens vejrstatus.','Hent fejlrapporten, hvis du har brug for hjælp til en konkret fejl.'],result:'Tallene i DMI-rapporten omfatter også kystdele og interne beregningspunkter. Antallet kan derfor være højere end de 210 viste zoner.'},
  waterStations:{title:'Vælg vandstandskilder',purpose:'RavRadar vælger selv en eller to DMI-vandstandskilder til hver zone. Her kan du kontrollere eller ændre det valg.',steps:['Vælg zonen og se de kilder, RavRadar automatisk har valgt.','Kontrollér på kortet, om kilderne ligger langs den relevante kyst og har en gyldig prognose.','Hvis du vil bruge andre kilder, skal du slå Administratorvalg til og vælge højst to kilder på kortet.','Ændringer gemmes automatisk. Brug Gem nu, hvis du vil sikre, at dit valg er gemt centralt.'],result:'Et administratorvalg er et valg af kilde. RavRadar bruger kun kilden i den offentlige prognose på timer, hvor der findes gyldige data.'},
  zones:{title:'Find en zone',purpose:'Her finder du alle kystzonerne, deres navn, område, kysttype og registrerede vejrkilde.',steps:['Skriv zonens navn i søgefeltet.','Brug listen til at kontrollere zonens oplysninger.','Brug Redigér kystlinjer til navn og kystforløb. Brug Retning: hav → land til målepunkterne.'],result:'Du kan bruge listen som opslagsværk. Ændringer foretages i de to redigeringsfaner.'},
  coastlineEditor:{title:'Redigér kystlinjer og zonegrænser',purpose:'Her kan du ændre, hvilke kyststrækninger der hører til en zone, og rette zonens navn eller streg.',steps:['Vælg den zone, der skal overtage et stykke kyst. Orange stykker tilhører zonen; grå stykker tilhører naboerne.','Klik på en grå nabostrækning for at flytte hele kystdelen. Brug Træk/udvid kyst eller Viskelæder til selve kyststregen.','Kontrollér ændringerne på kortet, læs eventuelle advarsler og tryk Gem kyst og zonegrænser.','Den grønne referencelinje redigeres særskilt med Præcis redigering og Gem ændringer.'],result:'Når en ændring er gemt centralt, bliver den kontrolleret før næste offentliggørelse. De aktive kystdele beholder deres tilknyttede målepunkter og data.'},
  directionAudit:{title:'Kontrollér punkter i havet og på land',purpose:'RavRadar bruger et havpunkt og et landpunkt til at beregne retningen ind mod kysten for hver kystdel.',steps:['Vælg en zone og derefter en kyststrækning. Brug Alle zoner, hvis der ikke er noget tilbage i filteret Zoner der afventer kontrol eller ændringer.','Kontrollér at det blå punkt er i havet, det grønne ved land og pilen peger mod land. Flyt kun punkter, hvis de ligger forkert.','Bekræft de tre punkter i kontrollen og gem. Ændringen afventer gyldige vejrdata og 48 timers strømhistorik.','Når ændringen står klar til aktivering, kan den godkendes særskilt.'],result:'En gemt kladde ændrer ikke den aktive prognose. Det eksisterende punkt bruges, indtil den nye placering er godkendt og klar.'},
  observations:{title:'Observationer på denne enhed',purpose:'Her vises ravture, der er registreret lokalt i denne browser, samt hvor mange der har gemt en reference til prognosen.',steps:['Se antallet af lokale observationer og fund.','Hvis du vil analysere dem, kan du hente en fil med de oplysninger, der er nødvendige for analysen.','Det samlede antal ture i RavRadars database findes på Overblik.'],result:'En lokal observation kan være gemt uden en tilknytning til prognosen. Begge dele er almindelige, og ingen fil indeholder bruger-id eller præcise GPS-punkter.'},
  history:{title:'Undersøg tidligere ture',purpose:'Her kan du gennemgå lokale ture i denne browser og sammenligne fund med det gemte vejrbillede.',steps:['Vælg dato, zone eller fundresultat for at afgrænse listen.','Tryk Ryd filtre for at vise alle lokale ture igen.','Fundandel og gennemsnit beregnes kun, når der er ture med et egnet, gemt prognosegrundlag.'],result:'Hvis der er nul ture i beregningen, vises fundandel og gennemsnit som Ingen data. Ture uden analysegrundlag er stadig bevaret i listen.'},
  visitors:{title:'Besøgsstatistik',purpose:'Se hvor meget RavRadar bliver brugt, og hvor mange konti der er oprettet.',steps:['Vælg start- og slutdato, og tryk Vis periode.','Sidevisninger tæller åbninger og genindlæsninger; browserbesøg tæller første åbning pr. fane og dag.','Konti i alt og aktive konti vises særskilt, uanset hvilken periode du har valgt.'],result:'Du ser samlede tal. Samme person kan tælle flere gange, og der vises ingen enkeltpersoner.'},
  learning:{title:'Grundlag til at forbedre RavScore',purpose:'Her ser du, om gemte ture på et senere tidspunkt kan bruges til at vurdere og forbedre RavScore.',steps:['Se antallet af egnede ture og zoner, der er repræsenteret i det lokale datagrundlag.','Se om søgetid, ture med fund og ture uden fund er registreret sammen med vejret.','Vælg Vis månedsrapport for at se de senest gemte, samlede statistiktal fra serveren.'],result:'Det kræver et tilstrækkeligt datagrundlag og faglig vurdering at ændre RavScore. Du kan ikke ændre modellen fra denne side.'},
  users:{title:'Brugerkonti og adgang',purpose:'Her kan du se, hvem der har en konto, og hvad de må gøre i RavRadar.',steps:['Vælg eventuelt en kontokategori for at indsnævre listen.','Kontrollér de afkrydsede rettigheder. Hvis du ændrer dem, skal du trykke Gem rettigheder ved den pågældende konto.','Kontosletning foregår i sin egen boks. Vælg en konto og tryk Kontrollér kategori og forbered sag. Læs derefter alle oplysninger, før du eventuelt godkender sletningen.'],result:'Et filter ændrer ingen rettigheder. Din egen ejerkonto og konti med ekstra rettigheder kan ikke slettes via den almindelige kontosletning.'},
  handbook:{title:'RavRadars tekniske håndbog og forslag',purpose:'Her kan du læse, hvordan systemet og RavScore fungerer, og behandle forslag til rettelser.',steps:['Find det relevante afsnit i håndbogen. Åbn Foreslå rettelse eller ny viden, hvis du vil indsende et forslag.','Brug Forslag øverst for at hoppe til listen over indsendte forslag.','Gem status, når du har vurderet et forslag. Åbn tekst til indarbejdelse for at indarbejde en godkendt tekst i håndbogen.','Lokale kladder er forslag, som endnu ikke er gemt i den centrale database. De kan sendes igen fra listen.'],result:'At gemme et forslag eller ændre håndbogens tekst ændrer ikke RavScore. Ændringer i selve modellen kræver en programopdatering.'},
  documentation:{title:'Dokumentation om systemet',purpose:'Her finder du dokumenter om, hvordan RavRadar er bygget, hvilke beslutninger der er taget, og hvilke opgaver der mangler.',steps:['Brug Håndbog for den samlede forklaring af systemet.','Åbn Gældende sandhed eller Aktive krav for at se gældende beslutninger.','Brug Implementeringsstatus og Kendte problemer for at se, hvad der er leveret, og hvad der mangler.'],result:'Dokumenterne kan også bruges af en anden programmør eller AI, der skal overtage arbejdet.'},
  system:{title:'System og vedligeholdelse',purpose:'Her kan du se den aktuelle version, hente en fejlrapport, rydde gamle browserfiler og afprøve mailafsenderen.',steps:['Tryk Eksportér diagnostik for at hente en fejlrapport, hvis du har brug for hjælp.','Hvis hjemmesiden viser en gammel version eller driller med indlæsning, kan du rydde RavRadars browsercache og derefter genåbne siden.','Brug Send én prøvemail for at kontrollere RavRadars mailafsender.'],result:'Cacheknappen fjerner kun RavRadars gemte browserfiler. Dine konti, ture og observationer forbliver gemt.'}
};
function moduleGuide(){const g=MODULE_GUIDES[state.tab]||MODULE_GUIDES.dashboard;return `<article class="admin-card module-guide"><div class="module-guide-head"><div><span class="eyebrow">Hjælp til modulet</span><h2>${esc(g.title)}</h2><p>${esc(g.purpose)}</p></div><button class="admin-button secondary" id="toggleModuleGuide" aria-expanded="true">Skjul guide</button></div><div id="moduleGuideBody"><ol class="guided-steps">${g.steps.map((x,i)=>`<li><span>${i+1}</span><div>${esc(x)}</div></li>`).join('')}</ol><div class="guide-result"><b>Vigtigt:</b> ${esc(g.result)}</div></div></article>`}
function ensureModuleGuide(){if(!content.querySelector('.module-guide')){content.insertAdjacentHTML('afterbegin',moduleGuide());bindModuleGuide();}}
function bindModuleGuide(){const b=document.querySelector('#toggleModuleGuide'),body=document.querySelector('#moduleGuideBody');if(!b||!body)return;b.onclick=()=>{const hidden=body.hidden=!body.hidden;b.textContent=hidden?'Vis guide':'Skjul guide';b.setAttribute('aria-expanded',String(!hidden));};}
function render(){adminViewEpoch++;pendingCleanAdminRead=null;invalidateAdminTripCount();invalidateAdminUserCategories();disposeOwnerAccountErasure?.();disposeOwnerAccountErasure=null;disposeOwnerNoticeProbe?.();if(typeof disposeAdminOperations==='function')disposeAdminOperations();if(state.tab!=='coastlineEditor')destroyCoastlineEditor();if(state.tab!=='directionAudit')destroyDirectionMap();if(state.tab!=='waterStations'&&state.stationMap){state.stationMap.remove();state.stationMap=null;}if(state.tab==='operations'){renderOperations();ensureModuleGuide();return;}({dashboard:renderDashboard,weather:renderWeather,waterStations:renderWaterStations,zones:renderZones,coastlineEditor:renderAdminCoastlineEditor,directionAudit:renderDirectionAudit,observations:renderObservations,history:renderHistory,visitors:renderVisitors,learning:renderLearning,users:renderOwnerUsers,handbook:renderHandbook,documentation:renderDocumentation,system:renderSystem}[state.tab]||renderDashboard)();ensureModuleGuide();if(state.tab==='learning')mountPrivateTripStudyCard(content,state.access);}

function scoreAvailabilityCard(){
 const active=activePublicRavScoreState();
 if(!active.ok)return activeModelUnavailableCard(active,{title:'Zonernes RavScore-status'});
 const summary=state.conditions?.coastalParts?.scoreAvailability;
 if(!summary)return `<article class="admin-card status-warning"><h2>Zonernes RavScore-status</h2><div class="metric status-warning">AFVENTER DATA</div><p class="muted">Status bliver vist, når den seneste verificerede kørsel for ${esc(active.value.labelDa)} er hentet.</p></article>`;
 const unavailable=summary.unavailableZones||[];
 const historyIncomplete=summary.historyIncompleteZones||[];
 const hasHistoryIncomplete=Number(summary.historyIncompleteModeCount)>0;
 const modeLabel=mode=>mode==='waders'?'I vandet':mode==='beach'?'På stranden':mode;
 const unavailableList=unavailable.length?`<details open><summary>Se de ${esc(unavailable.length)} utilgængelige zoner</summary><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Zone</th><th>Søgemåde</th><th>Hvorfor?</th></tr></thead><tbody>${unavailable.map(zone=>`<tr><td>${esc(zone.zoneName||zone.zoneId)}</td><td>${esc((zone.modes||[]).map(modeLabel).join(' og ')||'Begge')}</td><td>${esc((zone.reasons||[]).join(' '))}</td></tr>`).join('')}</tbody></table></div></details>`:'';
 const historyList=hasHistoryIncomplete?`<section class="display-context warning history-quality-warning" role="status"><h3>Midlertidigt ufuldstændig historik</h3><p>Der mangler historiske vejrdata. RavScore vises som et forsigtigt minimum, mens aktuel- og femdøgnsprognosen fortsat beregnes for timer med komplette direkte vejrinput. Berørte scorer er ikke kalibreringsberettigede, og meldingen forsvinder automatisk ved fuld historik.</p><details><summary>Se de ${esc(historyIncomplete.length)} berørte zoner</summary><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Zone</th><th>Søgemåde</th><th>Historik</th><th>Årsagskoder</th></tr></thead><tbody>${historyIncomplete.map(zone=>`<tr><td>${esc(zone.zoneName||zone.zoneId)}</td><td>${esc((zone.modes||[]).map(modeLabel).join(' og ')||'Begge')}</td><td>${esc(zone.historyCoverageHours)} timer</td><td>${esc((zone.historyReasonCodes||[]).join(', '))}</td></tr>`).join('')}</tbody></table></div></details></section>`:'';
 const healthy=summary.allZonesActive&&!hasHistoryIncomplete;
 const metric=!summary.allZonesActive?`${esc(summary.activeZoneCount)}/${esc(summary.totalZoneCount)} AKTIVE`:hasHistoryIncomplete?'SCORER AKTIVE · HISTORIK UFULDSTÆNDIG':'ALLE AKTIVE · FULD HISTORIK';
 const normalText=healthy?`<p>Alle zoner har den nødvendige sammenhængende state og evidens for ${esc(active.value.labelDa)}.</p>`:'';
 return `<article class="admin-card ${healthy?'status-good':'status-warning'}"><h2>Zonernes RavScore-status</h2><div class="metric ${healthy?'status-good':'status-warning'}">${metric}</div><p class="muted">Aktiv model: ${esc(active.value.labelDa)} · ${esc(active.value.binding.modelId)}. Direkte inputmangel gør kun den berørte time utilgængelig; ufuldstændig historik bevarer numeriske scorer med samme modelbundle.</p>${historyList}${unavailableList}${normalText}</article>`;
}

function renderDashboard(){invalidateAdminTripCount();const h=state.health;const storage=state.storageHealth||{};const active=activePublicRavScoreState();const scoreMotorCard=active.ok?`<article class="admin-card"><h2>Scoremotor</h2><div class="metric">20/50/30</div><p class="muted">${esc(active.value.statusDa)} Faglige ændringer gennemgår kode, tests og versionsstyring.</p></article>`:activeModelUnavailableCard(active,{title:'Scoremotor'});const view=adminOverviewReadiness();content.innerHTML=`<div class="admin-grid">
<article class="admin-card"><h2>Supabase</h2><div id="adminConnectionState" class="${view.connectionClass}">${view.connectionLabel}</div><p id="adminConnectionDetail" class="muted">${view.connectionDetail}</p><button class="admin-button secondary" id="retestSupabase">Test igen</button></article>
<article class="admin-card"><h2>Gemte administratorvalg</h2><div id="adminStorageState" class="${view.storageClass}">${view.storageLabel}</div><p class="muted">Valg af vandstandskilder, land- og havpunkter samt kystlinjer</p></article><article class="admin-card"><h2>Kontrol af siden</h2><p class="muted">Kontrollér kortet, prognosen og administratorens læseadgang til de centrale dokumenter.</p><button class="admin-button" id="runSiteFunctionTest">Kør samlet sitetest</button></article>
<article class="admin-card"><h2>Drift</h2><div id="adminHealthState" class="${weatherHealthDisplay(h?.status).css}">${esc(weatherHealthDisplay(h?.status).label)}</div><p class="muted">Seneste tekniske vejr- og kilderapport. Se Datakvalitet for den faktisk offentliggjorte dækning.</p></article>
<article class="admin-card"><h2>Vejrzoner</h2><div id="adminZoneCount" class="metric">${view.zoneLabel}</div><p id="adminZoneDetail" class="muted">${view.zoneDetail}</p></article>
<div id="adminModelStatus">${scoreMotorCard}</div>${adminTripCountCard()}
<article class="admin-card"><h2>Offentlig vejrpakke</h2><div id="adminPublicPackageState" class="metric ${state.publicLoadStatus==='ready'?'status-good':'status-warning'}">${state.publicLoadStatus==='ready'?'Bekræftet':state.publicLoadStatus==='pending'?'Kontrollerer…':'Ikke bekræftet'}</div><p>Hent den seneste offentlige vejrpakke igen og kontrollér, at den er komplet. Det starter ingen ny vejrhentning.</p><button class="admin-button secondary" id="retryAdminPublicRuntime" ${state.publicLoadStatus==='pending'?'disabled':''}>Hent og kontrollér igen</button></article>
</div>
<div id="adminScoreAvailability">${scoreAvailabilityCard()}</div>
<article class="admin-card"><div class="section-head"><div><h2>Kontrol af Supabase-lagring</h2><p class="muted">Et grønt resultat betyder, at RavRadar både kan læse den centrale post og se dens version.</p></div><button class="admin-button" id="verifyCentralStorage">Kontrollér nu</button></div><div class="table-wrap"><table><thead><tr><th>Område</th><th>Status</th><th>Senest gemt</th><th>Version</th></tr></thead><tbody id="adminDocumentStatusRows">${view.documentRows}</tbody></table></div>${storage.error?`<p class="status-banner warning">${esc(storage.error)}</p>`:''}</article>
<div class="two-col"><article class="admin-card"><h2>Faglig gennemgang</h2><p>Eksperter retter håndbogen og indsender dokumenterede ændringsforslag. Forslag ændrer aldrig RavScore direkte.</p><button class="admin-button" id="openHandbookReview">Åbn håndbogen</button></article><article class="admin-card"><h2>Det kræver opmærksomhed</h2><p id="adminAlarmStatus">${esc(adminAlarmNotice())}</p><p>Scoreændringer skal gennem den versionsstyrede samlede modelkæde.</p></article></div>`;
 mountAdminTripCount();document.querySelector('#openHandbookReview').onclick=()=>{state.tab='handbook';document.querySelectorAll('.admin-tabs button').forEach(tab=>tab.classList.toggle('active',tab.dataset.tab==='handbook'));render();};document.querySelector('#retestSupabase').onclick=()=>refreshAdminOverviewConnections();document.querySelector('#retryAdminPublicRuntime').onclick=retryAdminPublicRuntime;const verifyButton=document.querySelector('#verifyCentralStorage');if(verifyButton)verifyButton.onclick=async()=>{verifyButton.disabled=true;verifyButton.textContent='Kontrollerer…';try{await refreshAdminOverviewConnections();}finally{verifyButton.disabled=false;verifyButton.textContent='Kontrollér nu';}};const siteButton=document.querySelector('#runSiteFunctionTest');if(siteButton){
 const STORAGE_KEY='ravradar-last-site-test-report-v2';
 const ensureSiteTestBox=()=>{let box=document.querySelector('#siteFunctionTestResult');if(!box){box=document.createElement('article');box.id='siteFunctionTestResult';box.className='admin-card';siteButton.closest('.admin-grid')?.insertAdjacentElement('afterend',box);}return box;};
 const renderSiteReport=(box,report,{saved=false}={})=>{const statusText=x=>x==='passed'?'✓ Bestået':x==='warning'?'⚠ Advarsel':'✕ Fejl';const categoryRows=Object.entries(report.categories||{}).map(([name,value])=>`<tr><td>${esc(name)}</td><td>${value.failed>0?'✕ Fejl':value.warning>0?'⚠ Advarsel':'✓ Bestået'}</td><td>${value.passed}/${value.total}${value.warning?` · ${value.warning} advarsel${value.warning===1?'':'er'}`:''}</td></tr>`).join('');const resultRows=(report.results||[]).map(x=>`<tr><td>${esc(x.category||'Andet')}</td><td>${esc(x.name)}</td><td>${statusText(x.status)}</td><td>${esc(x.ms)} ms</td><td>${esc(x.detail)}</td></tr>`).join('');const warnings=report.summary?.warnings||0;box.innerHTML=`<h2>${saved?'Senest gemte testrapport':'Samlet funktionstest af hele RavRadar'}</h2><p class="${report.ok?(warnings?'status-warning':'status-good'):'status-bad'}"><b>${report.ok?(warnings?'BESTÅET MED ADVARSLER':'BESTÅET'):'FEJLEDE'}</b> · ${report.summary?.passed||0} bestået · ${warnings} advarsler · ${report.summary?.failed||0} fejl · ${esc(report.runId)}</p><h3>Overblik</h3><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Område</th><th>Status</th><th>Resultat</th></tr></thead><tbody>${categoryRows}</tbody></table></div><details ${report.ok?'':'open'}><summary>Se alle deltests og konkrete resultater</summary><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Område</th><th>Funktion</th><th>Status</th><th>Tid</th><th>Resultat</th></tr></thead><tbody>${resultRows}</tbody></table></div></details><div class="toolbar"><button class="admin-button secondary" id="downloadSiteTestReport">${saved?'Download senest gemte rapport':'Download denne testrapport'}</button></div><p class="hint">Afsluttet ${new Date(report.finishedAt||Date.now()).toLocaleString('da-DK')}. Performance-advarsler betyder ikke nødvendigvis funktionsfejl, men skal undersøges. Rapporten gemmes lokalt efter genindlæsning.</p>`;box.querySelector('#downloadSiteTestReport')?.addEventListener('click',()=>download(`ravradar-sitetest-${report.runId}.json`,report));};
 try{const previous=JSON.parse(localStorage.getItem(STORAGE_KEY)||'null');if(previous?.results)renderSiteReport(ensureSiteTestBox(),previous,{saved:true});}catch{}
 siteButton.onclick=async()=>{siteButton.disabled=true;siteButton.textContent='Tester hele sitet…';const box=ensureSiteTestBox();box.innerHTML='<h2>Samlet funktionstest</h2><p class="status-warning"><b>TESTEN KØRER</b></p><p id="siteTestProgress">Starter…</p><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Område</th><th>Deltest</th><th>Status</th><th>Resultat</th></tr></thead><tbody id="siteTestLiveRows"></tbody></table></div><p class="hint">Bliv på denne side. Testen kan tage op til fire minutter.</p>';box.scrollIntoView({behavior:'smooth',block:'start'});const liveRows=new Map();const updateProgress=step=>{const p=box.querySelector('#siteTestProgress');if(p)p.textContent=step.phase==='finished'?`Færdig med ${step.category}: ${step.name}`:`Tester ${step.category}: ${step.name}`;const key=`${step.category}::${step.name}`;let row=liveRows.get(key);if(!row){row=document.createElement('tr');row.innerHTML=`<td>${esc(step.category)}</td><td>${esc(step.name)}</td><td class="site-test-live-status">Kører…</td><td class="site-test-live-detail">—</td>`;box.querySelector('#siteTestLiveRows')?.append(row);liveRows.set(key,row);}if(step.phase==='finished'&&step.result){row.querySelector('.site-test-live-status').textContent=step.result.status==='passed'?'✓ Bestået':step.result.status==='warning'?'⚠ Advarsel':'✕ Fejl';row.querySelector('.site-test-live-detail').textContent=step.result.detail||'';}};try{const report=await runFullSiteFunctionTest({onProgress:updateProgress,globalTimeoutMs:240000});localStorage.setItem(STORAGE_KEY,JSON.stringify(report));renderSiteReport(box,report);box.scrollIntoView({behavior:'smooth',block:'start'});}catch(error){const failure={runId:`failed-${Date.now()}`,startedAt:new Date().toISOString(),finishedAt:new Date().toISOString(),ok:false,results:[],categories:{},summary:{passed:0,failed:1,total:1},fatalError:error?.message||String(error)};localStorage.setItem(STORAGE_KEY,JSON.stringify(failure));box.innerHTML=`<h2>Samlet funktionstest</h2><p class="status-bad"><b>TESTEN STOPPEDE MED FEJL</b></p><p>${esc(failure.fatalError)}</p><p class="hint">Dette betyder ikke, at sitet er godkendt. Fejlen skal løses, før testen kan betragtes som bestået.</p>`;box.scrollIntoView({behavior:'smooth',block:'start'});}finally{siteButton.disabled=false;siteButton.textContent='Kør samlet sitetest';}};
};}

function publicSourceBadge(provider,label=provider){const value=String(provider||'ukendt'),text=String(label||provider||'Ukendt');const cls=value==='dmi'?'status-good':value==='dmi-cache'?'status-warning':'';return `<span class="badge ${cls}">${esc(text)}</span>`;}

function renderWeather(){
 const record=x=>Boolean(x)&&typeof x==='object'&&!Array.isArray(x);
 const count=x=>Number.isSafeInteger(x)&&x>=0?x:null;
 const metric=x=>count(x)===null?'Ukendt':String(x);
 const number=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0?String(x):'Ukendt';
 const pair=(n,d)=>count(n)!==null&&count(d)!==null&&n<=d?`${n}/${d}`:'Ukendt';
 const date=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,6})?Z$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,19)===x.slice(0,19);
 const when=x=>date(x)?esc(new Date(x).toLocaleString('da-DK')):'Ukendt';
 const version=x=>typeof x==='string'&&/^\d+\.\d+\.\d+$/.test(x)?x:null;
 const reportMeta=x=>`<p class="hint">Rapporten er dannet ${when(x.generatedAt)} · Version: ${esc(version(x.version)||'ikke oplyst')}. Tidspunktet kan afvige fra den offentlige prognose.</p>`;
 const publicAt=state.conditions.generatedAt,publicBound=date(publicAt)&&date(state.publicManifest?.generatedAt)&&publicAt===state.publicManifest.generatedAt;
 const decoded=record(state.runtimeDetails)?state.runtimeDetails:{};
 const runtimeMatches=publicBound&&date(decoded.generatedAt)&&decoded.generatedAt===publicAt;
 const runtimeCurrent=runtimeMatches&&version(decoded.version)===VERSION;
 const runtime=runtimeCurrent?decoded:{},acq=record(runtime.acquisition)?runtime.acquisition:{};
 const health=record(state.health)?state.health:{},healthCurrent=publicBound&&date(health.generatedAt)&&health.generatedAt===publicAt;
 const cache=healthCurrent&&record(health.dmiForecastCache)?health.dmiForecastCache:{},dmiHealth=healthCurrent&&record(health.dmi)?health.dmi:{};
 const userHealth=healthCurrent&&record(health.userData)?health.userData:{};
 const quality=record(runtime.dataQuality)&&date(runtime.dataQuality.generatedAt)&&runtime.dataQuality.generatedAt===publicAt?runtime.dataQuality:{};
 const qo=record(quality.observations)?quality.observations:{},lifecycle=record(quality.stationLifecycle)?quality.stationLifecycle:{};
 const rows=[['Vind','windZones','wind'],['Bølger','waveZones','wave'],['Strøm','currentZones','current'],['Vandstand','waterLevelZones','waterLevel'],['Vandtemperatur',null,'waterTemperature']];
 const cooldownKnown=acq.persistentRateLimitedUntil===null||date(acq.persistentRateLimitedUntil),cooldownActive=date(acq.persistentRateLimitedUntil)&&Date.parse(acq.persistentRateLimitedUntil)>Date.now();
 const apiLabel=acq.stoppedByHttp429===true?'HTTP 429':cooldownActive?'DMI-ventetid aktiv':count(acq.requestsUsed)!==null?`${acq.requestsUsed} forespørgsler registreret`:'Ukendt';
 const oceanDocument=record(state.oceanDiagnostics)?state.oceanDiagnostics:{},ocean=record(oceanDocument.summary)?oceanDocument.summary:{};
 let missingReasons=null;
 if(date(oceanDocument.generatedAt)){
  if(record(oceanDocument.missingZones)&&Object.values(oceanDocument.missingZones).every(record))missingReasons=Object.entries(oceanDocument.missingZones).map(([zoneId,item])=>({...item,zoneId}));
  else if(oceanDocument.missingZones===undefined){const old=oceanDocument.missingZoneReasons??oceanDocument.zonesWithoutCompleteMarineData;if(Array.isArray(old)&&old.every(record))missingReasons=old;}
 }
 const planAudit=record(state.implementationAudit)?state.implementationAudit:{},planSummary=record(planAudit.summary)?planAudit.summary:planAudit,providerSwitches=record(planSummary.hourlyProviderSwitches)?planSummary.hourlyProviderSwitches:{};
 const cacheAudit=record(state.cacheAudit)?state.cacheAudit:{};
 const cacheBefore=cacheAudit.before===undefined?(cacheAudit.beforeBytes??cacheAudit.sizeBeforeBytes):cacheAudit.before?.bytes;
 const cacheAfter=cacheAudit.after===undefined?(cacheAudit.afterBytes??cacheAudit.sizeAfterBytes):cacheAudit.after?.bytes;
 const cacheFiles=cacheAudit.after===undefined?(cacheAudit.filesKept??(Array.isArray(cacheAudit.keptFiles)?cacheAudit.keptFiles.length:undefined)):cacheAudit.after?.files;
 const removedFiles=cacheAudit.removedFiles===undefined?cacheAudit.filesRemoved:Array.isArray(cacheAudit.removedFiles)?cacheAudit.removedFiles.length:cacheAudit.removedFiles;
 const errors=count(quality.issueCounts?.errors),warnings=count(quality.issueCounts?.warnings),issues=Array.isArray(quality.issues)&&quality.issues.every(record)?quality.issues:null;
 const qualityConsistent=errors!==null&&warnings!==null&&issues!==null&&((errors+warnings===0)===(issues.length===0))&&quality.status===(errors?'error':warnings?'warning':'ok');
 const qualityStatus=qualityConsistent?({error:'Fejl',warning:'Advarsel',ok:'I orden'})[quality.status]:'Ukendt';
 const storageSize=x=>{if(count(x)===null)return 'Ukendt';
  if(x<1e6)return x+' bytes';
  const gb=x>=1e9;return new Intl.NumberFormat('da-DK',{maximumFractionDigits:2}).format(x/(gb?1e9:1e6))+(gb?' GB':' MB');};
 const userPair=pair(userHealth.completeZones,userHealth.totalZones);
 const manifest=state.publicManifest,publicReady=publicBound&&state.publicLoadStatus==='ready'
  &&manifest?.datasetId===state.conditions.datasetId&&date(manifest.productionReferenceAt);
 const exactPublicDiagnostic=value=>publicReady&&runtimeCurrent&&record(value)
  &&value.datasetId===manifest.datasetId&&value.productionReferenceAt===manifest.productionReferenceAt
  &&value.detailsSha256===manifest.publicConditionDetailsSha256;
 const coverage=runtime.publicWeatherCoverage;
 const expected=coverage?.partCount*coverage?.expectedHours;
 const covered=exactPublicDiagnostic(coverage)&&coverage.zoneCount===manifest.zoneCount
  &&coverage.partCount===manifest.coastalPartCount&&count(expected)!==null&&expected>0
  &&[...rows.map(([, ,key])=>key),'allFive'].every(key=>{
   const row=coverage.counts?.[key];return record(row)&&row.expected===expected
    &&[row.available,row.missing,row.unknown].every(value=>count(value)!==null)
    &&row.available+row.missing+row.unknown===expected;
  })&&rows.every(([, ,key])=>coverage.counts[key].unknown===coverage.counts.allFive.unknown
    &&coverage.counts[key].available>=coverage.counts.allFive.available
    &&coverage.counts[key].missing<=coverage.counts.allFive.missing)
  &&coverage.counts.allFive.missing<=rows.reduce((sum,[, ,key])=>sum+coverage.counts[key].missing,0);
 const age=runtime.publicWeatherAgeByComponent;
 const ageAvailable=exactPublicDiagnostic(age)&&rows.slice(0,4).every(([, ,key])=>{
  const row=age.components?.[key];return record(row)&&count(row.knownCount)!==null&&count(row.unknownComparableAgeCount)!==null
   &&row.knownCount+row.unknownComparableAgeCount===manifest.coastalPartCount
   &&(row.knownCount===0?row.oldestKnownAgeHours===null:typeof row.oldestKnownAgeHours==='number'&&Number.isFinite(row.oldestKnownAgeHours)&&row.oldestKnownAgeHours>=0);
 });
 const actualCoverage=covered?coverage.counts.allFive:null;
 const coverageLabel=actualCoverage?`${metric(actualCoverage.available)} / ${metric(expected)} komplette kystdels-timer`:'Kystdelenes timedækning afventer driftsrapport';
 const coverageClass=!actualCoverage?'status-warning':actualCoverage.available===expected?'status-good':'status-warning';
 const availability=manifest?.ravScoreAvailability;
 const overallAge=publicReady?manifest.weatherSourceAge:null;
 const oldestAge=overallAge?.oldestKnownSourceReferenceAt&&date(overallAge.oldestKnownSourceReferenceAt)
  ? (Date.parse(manifest.productionReferenceAt)-Date.parse(overallAge.oldestKnownSourceReferenceAt))/3600000:null;
 const overallAgeText=oldestAge!==null&&oldestAge>=0&&count(overallAge.knownCount)!==null&&count(overallAge.unknownComparableAgeCount)!==null
  ? `<p>Ældste sammenlignelige modelalder: ${number(oldestAge)} timer. ${metric(overallAge.knownCount)} kendte · ${metric(overallAge.unknownComparableAgeCount)} ukendte aktuelle komponenter.</p>`:'';
 const actualWeatherCard=`<article class="admin-card"><h2>Den offentlige prognoses faktiske dækning</h2><p>Prognosereference: ${publicReady?when(manifest.productionReferenceAt):'Ukendt'}</p><p><b>Zoner:</b> ${publicReady?metric(manifest.zoneCount):'Ukendt'} · <b>Kystdele:</b> ${publicReady?metric(manifest.coastalPartCount):'Ukendt'} · <b>Aktuelle scorer med fuld historik:</b> ${publicReady?pair(availability?.fullHistoryModeCount,manifest.zoneCount*2):'Ukendt'}</p><p class="${coverageClass}"><b>${coverageLabel}</b></p>${overallAgeText}${covered?`<p>${metric(actualCoverage.missing)} mangler · ${metric(actualCoverage.unknown)} ikke verificeret · ${metric(coverage.expectedHours)} timer pr. kystdel.</p><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Komponent</th><th>Til stede</th><th>Mangler</th><th>Ukendt</th><th>Ældste kendte modelalder ved prognosereference</th></tr></thead><tbody>${rows.map(([label,,key])=>{const values=coverage.counts[key],source=ageAvailable?age.components[key]:null;return `<tr><td>${label}</td><td>${metric(values.available)}</td><td>${metric(values.missing)}</td><td>${metric(values.unknown)}</td><td>${source?`${source.oldestKnownAgeHours===null?'Ukendt':number(source.oldestKnownAgeHours)+' timer'} · ${metric(source.unknownComparableAgeCount)} ukendte af ${metric(manifest.coastalPartCount)}`:'Ikke opgjort'}</td></tr>`;}).join('')}</tbody></table></div>`:'<p class="hint">Det offentlige manifest viser, hvor mange zoner og kystdele der er med. Den særskilte timekontrol skal høre til samme datasæt for at kunne vise dækningstal.</p>'}<p class="hint">Vejrfelter fra godkendte reservekilder tæller med. Modelalder er tiden fra kildens modelkørsel til RavRadars prognosereference, og angives kun for kilder med sammenlignelig tidsreference. Vandtemperaturens alder er ikke opgjort i den aktuelle kildealderkontrakt.</p></article>`;
 content.innerHTML=`<article class="admin-card ${runtimeCurrent&&healthCurrent?'':'status-warning'}"><h2>Tidspunkt og version for vejrdata</h2><p>Offentlig prognose dannet: ${when(publicAt)} · Driftsrapport: ${when(decoded.generatedAt)} · Rapportens version: ${esc(version(decoded.version)||'Ukendt')} · Hjemmesidens version: ${esc(VERSION)}.</p><p>Vejrstatus: ${when(health.generatedAt)} · </p><p class="hint">${runtimeCurrent?'Driftsrapporten hører til den viste version af prognosen.':'Driftsrapporten kunne ikke knyttes til den viste prognose. De berørte tal vises som ukendte.'} ${healthCurrent?'Vejrstatus og offentlig prognose har samme tidspunkt.':'Vejrstatus kan ikke knyttes sikkert til den offentlige prognose.'} De øvrige rapporter nedenfor har deres egne tidspunkter.</p></article>
${actualWeatherCard}<div class="admin-grid"><article class="admin-card"><h2>Zoner med fire aktuelle vejrfelter</h2><div class="metric">${userPair}</div><p class="muted">Antal zoner med vind, bølger, strøm og vandstand i zonens samlede vejrdata ved seneste opdatering. Dette er en særskilt teknisk kontrol af zonernes prognosepunkter. Den offentlige kystdelsdækning fremgår af kortet ovenfor.</p></article><article class="admin-card"><h2>Zoner med gemte DMI-prognoser</h2><div class="metric">${pair(cache.completeZones,dmiHealth.totalZones)}</div><p class="muted">Antal zoner hvor DMI-lageret har mindst 96 timers vind og 24 timers bølger, strøm og vandstand.</p></article><article class="admin-card"><h2>Seneste kontakt med DMI</h2><div class="metric">${esc(apiLabel)}</div><p class="muted">${date(acq.persistentRateLimitedUntil)?`Registreret ventetid til ${when(acq.persistentRateLimitedUntil)}`:cooldownKnown?'Ingen ventetid registreret.':'Status for ventetid er ukendt.'} Tallene stammer fra den seneste rapport.</p></article><article class="admin-card"><h2>Dobbeltregistrerede tidspunkter</h2><div class="metric">${metric(cache.duplicateTimestampZones)}</div><p class="muted">Antal zoner, hvor rådata indeholder samme tidspunkt flere gange. Ukendt vises, hvis rapporten ikke oplyser tallet.</p></article></div>
<article class="admin-card"><h2>DMI-rapport for havdata</h2>${reportMeta(oceanDocument)}<div class="admin-grid compact"><div><span class="metric">${metric(ocean.freshMarineZones)}</span><p class="muted">Beregningspunkter med nye havdata</p></div><div><span class="metric">${metric(ocean.preservedMarineZones)}</span><p class="muted">Beregningspunkter med fortsat gyldige, gemte havdata</p></div><div><span class="metric">${metric(ocean.fallbackOrMissingMarineZones)}</span><p class="muted">Beregningspunkter hvor DMI-data mangler eller en reservekilde skal bruges</p></div></div><p class="hint">Rapporten tæller både hovedzoner, kystdele og interne beregningspunkter. Tallene viser DMI alene; se Overblik for den samlede offentlige prognose.</p></article>
<article class="admin-card"><h2>Teknisk kontrol af vejr og geometri</h2>${reportMeta(planAudit)}<p><b>Fejl:</b> ${metric(planAudit.issueCounts?.errors)} · <b>Advarsler:</b> ${metric(planAudit.issueCounts?.warnings)} · <b>Prognosens længde:</b> ${number(record(planSummary.forecastHorizonHours)?planSummary.forecastHorizonHours.median:planSummary.forecastHorizonHours)} timer</p><p><b>Kildeskift:</b> ${rows.map(([label,,key])=>`${label} ${metric(providerSwitches[key])}`).join(' · ')}</p><p><b>Retningsankre:</b> ${metric(planSummary.zonesWithDirectionAnchors)} zoner · <b>Geometri godkendt:</b> ${metric(planSummary.zonesWithValidGeometryDirection)}</p><p class="hint">Kontrollen viser fejl og advarsler fra den seneste tekniske gennemgang. En advarsel behøver ikke betyde, at en prognose mangler.</p></article>
<article class="admin-card"><h2>Plads brugt på gemte DMI-filer</h2>${reportMeta(cacheAudit)}<p><b>Før oprydning:</b> ${storageSize(cacheBefore)} · <b>Efter:</b> ${storageSize(cacheAfter)} · <b>Filer efter:</b> ${metric(cacheFiles)} · <b>Slettet:</b> ${metric(removedFiles)}</p><p class="hint">Tallene viser lagerforbruget ved rapportens kørsel. Nye data kan være hentet i samme omgang som gamle filer er blevet ryddet.</p></article>
<article class="admin-card"><h2>Beregningspunkter med manglende DMI-havdata</h2>${missingReasons===null?'<p>Ikke oplyst med et kendt rapporttidspunkt. Det beviser hverken mangler eller fuld dækning.</p>':missingReasons.length?`<details><summary>Vis ${Math.min(231,missingReasons.length)} af ${missingReasons.length} beregningspunkter</summary><p class="hint">Listen viser kun DMI-huller. Hent fejlrapporten nederst for hele den tekniske liste.</p><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Zone, kystdel eller beregningspunkt</th><th>Årsag</th><th>Prøvede modeller</th><th>Nærmeste gyldige punkt</th></tr></thead><tbody>${missingReasons.slice(0,231).map(x=>{const collections=x.triedCollections??x.collectionsTried??x.attempts;const distance=x.nearestValidDistanceKm??x.distanceKm;return `<tr><td>${esc(x.zoneName||x.zoneId||x.id||'Ukendt')}</td><td>${esc(x.reason||x.code||x.primaryReason||'Ukendt')}</td><td>${Array.isArray(collections)?esc(collections.map(a=>typeof a==='string'?a:a?.collection).filter(a=>typeof a==='string').join(', ')||'Ikke oplyst'):'Ikke oplyst'}</td><td>${number(distance)}${number(distance)==='Ukendt'?'':' km'}</td></tr>`;}).join('')}</tbody></table></div></details>`:'<p>Ingen manglende beregningspunkter registreret i denne rapport.</p>'}</article>
<article class="admin-card"><h2>Kildediagnose fordelt på vejrtype</h2><p class="hint">Første kolonne med tal viser zoner med mindst én gyldig DMI-time. De øvrige tal viser manglende felter og kilder for zonernes data ved seneste opdatering.</p><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Komponent</th><th>Zoner med gemt DMI-vejr</th><th>Zoner med manglende felt</th><th>Vejrkilder ved opdatering</th></tr></thead><tbody>${rows.map(([label,cacheKey,key])=>{const component=record(runtime.componentCoverage?.[key])?runtime.componentCoverage[key]:{};const providers=record(component.providers)?Object.entries(component.providers):[];const providersKnown=count(component.totalZones)!==null&&providers.length>0&&providers.every(([,n])=>count(n)!==null)&&providers.reduce((sum,[,n])=>sum+n,0)===component.totalZones;return `<tr data-component="${key}"><td>${label}</td><td>${cacheKey?metric(cache[cacheKey]):'Ikke opgjort i denne rapport'}</td><td>${pair(component.missing,component.totalZones)}</td><td>${providersKnown?providers.map(([p,n])=>`${esc(p)}: ${metric(n)}`).join(' · '):'Ukendt'}</td></tr>`;}).join('')}</tbody></table></div></article>
<article class="admin-card"><h2>Automatisk teknisk datakvalitet</h2><div class="metric">${esc(qualityStatus)}</div><p>${metric(errors)} fejl · ${metric(warnings)} advarsler</p>${issues?.length?`<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Niveau</th><th>Kode</th><th>Forklaring</th></tr></thead><tbody>${issues.map(x=>`<tr><td>${esc(x.severity)}</td><td>${esc(x.code)}</td><td>${esc(x.message)}</td></tr>`).join('')}</tbody></table></div>`:issues&&qualityConsistent&&errors===0&&warnings===0?'<p>Ingen registrerede problemer i denne generations diagnose.</p>':'<p>Problemlisten er ukendt eller kan ikke bekræftes. Det er ikke et fejlfrit resultat.</p>'}</article>
<article class="admin-card"><h2>Vandstand</h2><p><b>Stationsestimat:</b> sammenlignes særskilt med modelprognosen. <b>Observationer:</b> ${metric(qo.stationsWithFreshLevel)} friske stationer. <b>Direkte:</b> ${metric(qo.directZones)} zoner. <b>Interpoleret:</b> ${metric(qo.interpolatedZones)} zoner. <b>Uden måling:</b> ${metric(qo.zonesWithoutDmiObservation)} zoner.</p><p class="hint">Aktuel observation, interpolation og modelprognose vises som tre forskellige datatyper. Ved HTTP 429 vises årsagen i stedet for en generel stationsforklaring.</p></article>
<article class="admin-card"><h2>Status for vandstandsstationerne</h2><p><b>Register:</b> ${metric(lifecycle.total)} · <b>Leverer nu:</b> ${metric(lifecycle.delivering)} · <b>Midlertidigt uden ny måling:</b> ${metric(lifecycle.temporarilyMissing)} · <b>Gyldig gemt prognose:</b> ${metric(lifecycle.forecastCacheValid)} · <b>Kun gemt prognose kan bruges:</b> ${metric(lifecycle.cacheOnlyUsable)} · <b>Utilgængelige:</b> ${metric(lifecycle.unavailable)}</p><p class="hint">En kørsel, der bevidst springer observationer over, må ikke nulstille historikken. Observationsstatus, cachegyldighed og samlet anvendelighed vises hver for sig.</p></article>
 <article class="admin-card"><h2>Offentligt dataoverblik pr. zone</h2><div class="toolbar"><input id="weatherZoneSearch" placeholder="Søg zone"><button id="downloadRuntime" class="admin-button secondary">Hent samlet fejlrapport</button></div><p class="hint">Tabellen viser de vejroplysninger, som den offentlige side bruger ved opstart. Fejlrapporten indeholder de mere detaljerede driftsoplysninger.</p><div id="weatherZoneRows"></div></article>`;
 const draw=()=>{const q=(document.querySelector('#weatherZoneSearch').value||'').toLocaleLowerCase('da');const zoneRows=Object.entries(state.conditions.zones||{}).map(([id,z])=>({id,z,name:state.zones.find(feature=>feature.properties?.id===id)?.properties?.name||id})).filter(row=>`${row.id} ${row.name}`.toLocaleLowerCase('da').includes(q)).slice(0,250);document.querySelector('#weatherZoneRows').innerHTML=`<div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Zone</th><th>Samlet prognose</th><th>Strømkilde</th><th>Gyldig til</th><th>Offentlig status</th></tr></thead><tbody>${zoneRows.map(({id,z,name})=>`<tr><td>${esc(name)}</td><td>${publicSourceBadge(z.provider,z.providerLabel)}</td><td>${publicSourceBadge(z.currentSource)}</td><td>${z.forecast?.validUntil?esc(new Date(z.forecast.validUntil).toLocaleString('da-DK')):'Ikke oplyst'}</td><td>${z.current&&Object.keys(z.current).length?'Aktuelle vejrdata findes':'Aktuelle værdier mangler'}</td></tr>`).join('')||'<tr><td colspan="5">Ingen matchende zoner i den indlæste prognose.</td></tr>'}</tbody></table></div>`};
 document.querySelector('#weatherZoneSearch').oninput=draw;draw();
 document.querySelector('#downloadRuntime').onclick=async event=>{if(!allowed('diagnostics_download')){alert('Din konto har ikke rettighed til at downloade rå diagnostik.');return;}if(!state.runtime){alert('Der er ingen beskyttet runtime-diagnostik tilgængelig.');return;}const button=event.currentTarget,originalText=button.textContent;button.disabled=true;button.textContent='Klargør diagnostik…';try{const runtime=await decodeRuntimeDiagnosticsEnvelope(state.runtime);download('ravradar-runtime-diagnostics.json',runtime);}catch(error){console.error('Runtime-diagnostik kunne ikke verificeres og udpakkes',error);alert(`Runtime-diagnostikken kunne ikke klargøres sikkert: ${error.message}`);}finally{button.disabled=false;button.textContent=originalText;}};
}


function saveWaterRouting(){if(!guard('zones_weather_edit'))return;state.waterRouting.updatedAt=new Date().toISOString();setLocalJsonSafely(WATER_ROUTING_KEY,state.waterRouting);queueAdminDocumentSave('water-level-station-routing',state.waterRouting);}
function zoneCenter(feature){const p=feature?.properties?.dataPoint||feature?.properties?.seaPoint;if(Array.isArray(p)&&p.length===2)return p;const ring=feature?.geometry?.coordinates?.[0]||[];if(!ring.length)return[10,56];return[ring.reduce((a,x)=>a+x[0],0)/ring.length,ring.reduce((a,x)=>a+x[1],0)/ring.length];}
function haversineAdmin(a,b){const r=x=>x*Math.PI/180,dLat=r(b[1]-a[1]),dLon=r(b[0]-a[0]),q=Math.sin(dLat/2)**2+Math.cos(r(a[1]))*Math.cos(r(b[1]))*Math.sin(dLon/2)**2;return 6371*2*Math.atan2(Math.sqrt(q),Math.sqrt(1-q));}
function stationRegistryState(station){
 const status=String(station?.registryStatus??station?.properties?.status??'').toLowerCase();
 if(['retired','historical','inactive','deleted'].includes(status))return 'retired';
 if(['active','operational'].includes(status))return 'active';
 return 'unknown';
}
function stationLifecycleKnown(station){return station&&('deliveryStatus' in station||'hasEverDelivered' in station||'forecastCacheStatus' in station||'overallUsabilityStatus' in station);}
function normalizedSelectedStations(route){
 const rows=Array.isArray(route?.stations)?route.stations:[];
 const unique=[]; const seen=new Set();
 for(const entry of rows){const key=String(entry?.sourceKey??entry?.stationId??'');if(!key||seen.has(key))continue;seen.add(key);unique.push(entry);}
 rows.splice(0,rows.length,...unique);
 rows.forEach((entry,index)=>{entry.role=index===0?'primary':'secondary';if(rows.length===1)entry.weight=1;});
 return rows;
}
function inverseDistancePreview(zoneId,entries){
 const zone=state.zones.find(z=>z.properties?.id===zoneId),center=zoneCenter(zone);
 const rows=(entries||[]).map(entry=>{const station=state.waterStations.find(x=>stationSourceKey(x)===String(entry.sourceKey??entry.stationId))||state.waterStations.find(x=>String(x.stationId)===String(entry.stationId));const distanceKm=station?haversineAdmin(center,station.point):null;return {entry,station,distanceKm};});
 if(rows.length===1)return rows.map(row=>({...row,weight:1}));
 if(rows.length<2||rows.some(row=>!Number.isFinite(row.distanceKm)))return rows.map(row=>({...row,weight:null}));
 const inverse=rows.map(row=>1/Math.max(.25,row.distanceKm)),total=inverse.reduce((sum,value)=>sum+value,0)||1;
 return rows.map((row,index)=>({...row,weight:inverse[index]/total}));
}

function stationSourceKey(station){return String(station?.sourceKey??station?.stationId??'');}
function stationSourceTypeLabel(station){return station?.sourceType==='forecast-point'?'DMI-prognosepunkt':'DMI-målestation';}
function stationObservationLabel(station){
 if(station?.sourceType==='forecast-point')return station?.sourceForecastStatus==='receiving'?'Modtager prognose':'Modtager ikke prognose';
 const status=station?.deliveryStatus;
 if(status==='delivering')return 'Leverer nu';
 if(status==='temporarily-missing')return 'Midlertidigt uden ny måling';
 if(status==='not-delivering')return 'Leverer ikke nu';
 if(station?.hasEverDelivered===true)return 'Har leveret tidligere';
 if(station?.hasEverDelivered===false)return 'Har aldrig leveret';
 return 'Observationsstatus ikke dokumenteret';
}
function stationCacheLabel(station){
 if(station?.sourceForecastStatus==='receiving'&&Number.isFinite(Date.parse(station?.sourceForecastValidUntil??'')))return `5-døgnsprognose gyldig til ${new Date(station.sourceForecastValidUntil).toLocaleString('da-DK')}`;
 if(station?.sourceType==='forecast-point')return 'Ingen gyldig 5-døgnsprognose';
 if(station?.forecastCacheStatus==='valid'&&Number.isFinite(Date.parse(station?.forecastCacheValidUntil??'')))return `Cache gyldig til ${new Date(station.forecastCacheValidUntil).toLocaleString('da-DK')}`;
 if(station?.forecastCacheStatus==='expired')return 'Prognosecache udløbet';
 if(station?.forecastCacheStatus==='none')return 'Ingen prognosecache';
 return 'Cachestatus ikke dokumenteret';
}
function stationUsabilityLabel(station){
 if(station?.routingEligible||station?.overallUsabilityStatus==='forecast-series')return 'Kan bruges i 5-døgnsprognose';
 if(station?.overallUsabilityStatus==='forecast-cache-only')return 'Kan anvendes via cache';
 if(station?.overallUsabilityStatus==='live-or-recent-observation')return 'Kan anvendes';
 if(station?.overallUsabilityStatus==='unavailable')return 'Utilgængelig';
 if(stationRegistryState(station)==='retired')return 'Udfaset i DMI-registeret';
 return 'Anvendelighed ikke dokumenteret';
}
function stationStatusHtml(station){
 return `<div class="station-status-grid"><span class="station-status-pill">${esc(stationSourceTypeLabel(station))}: ${esc(stationObservationLabel(station))}</span><span class="station-status-pill">${esc(stationCacheLabel(station))}</span><span class="station-status-pill">Samlet: ${esc(stationUsabilityLabel(station))}</span></div>`;
}
function automaticStationRecommendation(zoneId){
 const zone=state.zones.find(z=>z.properties?.id===zoneId),center=zoneCenter(zone);
 // Den aktuelle, indlæste vandstandskildestatus er autoritativ. Auditdokumentet er
 // historik/diagnostik og må ikke fastholde et tomt valg efter at kilderne er blevet
 // brugbare i en senere vejr- eller Supabase-opdatering. Samme kernefunktion bruges
 // i produktionsrouting, så admin viser præcis det valg, prognosen beregner nu.
 return recommendWaterStationBracket({zoneId,zoneName:zone?.properties?.name,point:center,coastLine:zone?.properties?.coastLine,onshoreDirectionDeg:zone?.properties?.onshoreDirectionDeg,stations:state.waterStations,haversineKm:haversineAdmin});
}
function renderWaterStations(){
 if(state.waterStationsLoading||!state.waterStationsReady){
  const error=state.waterStationsError;
  content.innerHTML=`<article class="admin-card water-stations-loading"><span class="eyebrow">Prioriteret indlæsning</span><h2>${error?'Vandstandskilder kunne ikke indlæses':'Henter vandstandskilder og administratorvalg…'}</h2><p>${error?esc(error.message):'Zoneregister, DMI-kilder og den centrale Supabase-routing indlæses samlet. Fanen bliver først klikbar, når den viste routing er den endelige aktive tilstand.'}</p>${error?'<button id="retryWaterStations" class="admin-button">Prøv igen</button>':'<div class="loading-bar" aria-label="Indlæser"></div>'}</article>`;
  document.querySelector('#retryWaterStations')?.addEventListener('click',()=>loadPriorityWaterStationAdminData());
  return;
 }
 const zoneId=state.selectedRoutingZoneId||state.zones[0]?.properties?.id;state.selectedRoutingZoneId=zoneId;state.waterRouting.zones??={};const route=state.waterRouting.zones[zoneId]??={enabled:false,method:'inverse-distance',requireAll:true,stations:[]};const automatic=automaticStationRecommendation(zoneId);
 const automaticMethodLabel=({'named-topology-bracket':'To kendte kilder på hver side langs kysten','topology-bracket-opposite-coast-sides':'To kilder på hver sin side langs kysten','topology-bracket-incomplete':'Der mangler en egnet kilde på den ene side','no-coast-axis':'Zonens kystretning mangler'})[automatic.method]||'Automatisk valg';
 const stationRoleLabel=role=>({'coast-before':'Før zonen langs kysten','coast-after':'Efter zonen langs kysten','coast-side-a':'På den ene side langs kysten','coast-side-b':'På den anden side langs kysten'})[role]||'Valgt kilde';
 content.innerHTML=waterRoutingSourceNotice()+`<article class="admin-card"><div class="rule-card-head"><div><h2>Vandstandskilder på kort</h2><p class="muted">Røde markører viser dine aktive valg, grønne viser RavRadars automatiske valg. Den offentlige prognose bruger kun kilder med gyldige data på den valgte time. Ændringer gemmes automatisk.</p></div><div class="toolbar"><button id="saveWaterRoutingNow" class="admin-button">Gem nu</button><button id="exportWaterRouting" class="admin-button secondary">Eksportér backup</button><button id="resetWaterRouting" class="admin-button secondary">Fjern lokal kopi og genindlæs</button></div></div></article><div class="station-routing-layout"><article class="admin-card station-routing-panel"><label>Zone<select id="routingZone">${state.zones.map(z=>`<option value="${esc(z.properties?.id)}" ${z.properties?.id===zoneId?'selected':''}>${esc(z.properties?.name||z.properties?.id)}</option>`).join('')}</select></label><label>Søg DMI-vandstandskilde<input id="stationSearch" placeholder="Navn eller stations-ID, fx Hals"></label><div id="stationSearchResults" class="station-search-results"></div><section class="automatic-station-box"><div class="rule-card-head"><div><h3>RavRadars automatiske valg</h3><p class="hint">${esc(automaticMethodLabel)}</p>${automatic.completeBracket===false?`<p class="status-warning"><b>Advarsel:</b> ${esc(automatic.reason||'Stationerne indrammer ikke zonen korrekt.')}</p>`:''}</div><span class="badge active">Standard</span></div><div id="automaticRoutingSelection"></div><details id="automaticCalculation"><summary>Vis automatisk beregning</summary><div id="automaticCandidates"></div></details><button id="useAutomaticAsOverride" class="admin-button secondary" ${automatic.stations.length?'':'disabled'}>Kopiér valget til administratorvalg</button></section><hr><label class="switch-line"><input id="routingEnabled" type="checkbox" ${route.enabled?'checked':''}> Brug administratorvalgte stationer for denne zone</label><div class="override-status ${route.enabled?'enabled':'disabled'}">${route.enabled?'Administratorvalg er slået til i denne visning':'Automatik er valgt i denne visning'}</div><label>Metode<select id="routingMethod"><option value="inverse-distance" ${route.method!=='manual-weights'?'selected':''}>Vægt efter afstand</option><option value="manual-weights" ${route.method==='manual-weights'?'selected':''}>Vægte jeg selv angiver</option></select></label><label class="switch-line"><input id="routingRequireAll" type="checkbox" ${route.requireAll!==false?'checked':''}> Brug kun mit valg, når alle valgte kilder har data</label><div id="routingSelection"></div><p class="hint">Klik station på kortet for at tilføje. Maksimum to stationer. Manuelle valg anvendes kun, når kontakten ovenfor er aktiv.</p></article><article class="admin-card"><div id="stationRoutingMap" class="station-routing-map"></div><div class="direction-legend"><span><i class="dot sea"></i> Zone</span><span><i class="dot station"></i> Øvrig DMI-kilde</span>${route.enabled?'<span><i class="dot selected-station"></i> Aktivt administratorvalg i denne visning</span>':'<span><i class="dot automatic-station"></i> Aktivt automatisk valg i denne visning</span>'}<span><i class="dot retired-station"></i> Udfaset station</span></div></article></div>`;
 const saveControls=()=>{const r=state.waterRouting.zones[zoneId]||(state.waterRouting.zones[zoneId]={stations:[]});r.enabled=document.querySelector('#routingEnabled').checked;r.method=document.querySelector('#routingMethod').value;r.requireAll=document.querySelector('#routingRequireAll').checked;r.reviewed=true;saveWaterRouting();drawSelection();drawMap();};
 document.querySelector('#routingZone').onchange=e=>{state.selectedRoutingZoneId=e.target.value;renderWaterStations();};['routingEnabled','routingMethod','routingRequireAll'].forEach(id=>document.querySelector('#'+id).onchange=saveControls);
 document.querySelector('#saveWaterRoutingNow').onclick=async()=>{await saveAdminDocumentNow('water-level-station-routing',state.waterRouting)};document.querySelector('#exportWaterRouting').onclick=()=>download('water-level-station-routing.json',state.waterRouting);document.querySelector('#resetWaterRouting').onclick=()=>{if(confirm('Fjern kun den lokale kopi af vandstandskilderne og genindlæs de gemte valg?')){localStorage.removeItem(WATER_ROUTING_KEY);location.reload();}};
 document.querySelector('#useAutomaticAsOverride').onclick=()=>{const r=state.waterRouting.zones[zoneId]||(state.waterRouting.zones[zoneId]={stations:[]});r.stations=automatic.stations.map(st=>({sourceKey:stationSourceKey(st),stationId:String(st.stationId),sourceType:st.sourceType,role:st.role,weight:Number(st.weight.toFixed(3))}));r.enabled=true;r.method='inverse-distance';r.requireAll=true;r.reviewed=true;saveWaterRouting();renderWaterStations();};
 function drawAutomatic(){document.querySelector('#automaticRoutingSelection').innerHTML=automatic.stations.map((st,i)=>`<div class="station-choice automatic"><b>${i===0?'Primær':'Sekundær'}: ${esc(st.name||st.stationId)}</b><small>${Number(st.distanceKm).toFixed(1)} km · ${esc(stationRoleLabel(st.role))} · vægt ${(Number(st.weight)*100).toFixed(1)} %</small>${stationStatusHtml(st)}</div>`).join('')||'<div class="empty">Ingen gyldige DMI-stationer blev indlæst.</div>';document.querySelector('#automaticCandidates').innerHTML=`<ol class="station-candidate-list">${automatic.candidates.map((st,i)=>`<li><b>${esc(st.name||st.stationId)}</b><span>${Number(st.distanceKm).toFixed(1)} km · langs kyst ${Number(st.alongCoastKm??st.alongKm??0).toFixed(1)} km${automatic.stations.some(x=>String(x.stationId)===String(st.stationId))?' · valgt':''}</span></li>`).join('')}</ol><p class="hint">Rangeringen bruger zonens lokale kystlinje. Systemet kræver normalt én station på hver sin side langs kysten; luftlinjeafstand alene er ikke nok.</p>`;}
 function drawSelection(){const r=state.waterRouting.zones?.[zoneId]||{stations:[]};normalizedSelectedStations(r);const preview=inverseDistancePreview(zoneId,r.stations);document.querySelector('.override-status').className=`override-status ${r.enabled?'enabled':'disabled'}`;document.querySelector('.override-status').textContent=r.enabled?'Administratorvalg er slået til i denne visning':'Automatik er valgt i denne visning';document.querySelector('#routingSelection').innerHTML=preview.map((row,i)=>{const entry=row.entry,st=row.station,dist=row.distanceKm;const weightText=r.method==='manual-weights'?'manuel vægt':Number.isFinite(row.weight)?`afstandsvægt ${(row.weight*100).toFixed(1)} %`:'afstandsvægt kan ikke beregnes';return `<div class="station-choice admin"><b>${i===0?'Primær':'Sekundær'}: ${esc(st?.name||entry.stationId)}</b><small>${dist==null?'Ukendt afstand':dist.toFixed(1)+' km'} · ${esc(stationObservationLabel(st))} · ${esc(stationCacheLabel(st))} · ${esc(stationUsabilityLabel(st))} · ${weightText}</small>${r.method==='manual-weights'?`<input type="number" min="0" step="0.05" value="${entry.weight??(i===0?0.5:0.5)}" data-weight="${i}">`:''}<button class="admin-button danger" data-remove-station="${i}">Fjern</button></div>`}).join('')||'<div class="empty">Ingen administratorstationer valgt.</div>';document.querySelectorAll('[data-remove-station]').forEach(b=>b.onclick=()=>{r.stations.splice(Number(b.dataset.removeStation),1);normalizedSelectedStations(r);if(!r.stations.length)r.enabled=false;saveWaterRouting();drawSelection();drawMap();});document.querySelectorAll('[data-weight]').forEach(inp=>inp.onchange=()=>{r.stations[Number(inp.dataset.weight)].weight=Number(inp.value);saveWaterRouting();});}
 function drawMap(){if(state.stationMap){state.stationMap.remove();state.stationMap=null;}const zone=state.zones.find(z=>z.properties?.id===zoneId),center=zoneCenter(zone),r=state.waterRouting.zones?.[zoneId]||{stations:[]};normalizedSelectedStations(r);const overrideActive=Boolean(r.enabled);const autoIds=overrideActive?new Set():new Set(automatic.stations.map(stationSourceKey)),adminIds=overrideActive?new Set((r.stations||[]).map(x=>String(x.sourceKey??x.stationId))):new Set();const map=L.map('stationRoutingMap').setView([center[1],center[0]],8);state.stationMap=map;L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:18,attribution:'© OpenStreetMap'}).addTo(map);L.geoJSON(zone,{style:{color:'#3aa7ff',weight:4,fillOpacity:.08}}).addTo(map);L.circleMarker([center[1],center[0]],{radius:8,color:'#3aa7ff',fillOpacity:1}).bindTooltip(zone.properties?.name||zoneId).addTo(map);for(const st of state.waterStations){const sid=stationSourceKey(st),auto=autoIds.has(sid),admin=adminIds.has(sid);const retired=stationRegistryState(st)==='retired',unavailable=!st.routingEligible;const color=admin?'#ff6b6b':auto?'#38d996':retired?'#777':'#d8a232';const marker=L.circleMarker([st.point[1],st.point[0]],{radius:(auto||admin)?8:5,color,weight:(auto||admin)?4:2,fillOpacity:retired?.45:.9,dashArray:retired?'4 3':null}).bindTooltip(`${st.name} · ${haversineAdmin(center,st.point).toFixed(1)} km · ${stationUsabilityLabel(st)} · ${stationObservationLabel(st)} · ${stationCacheLabel(st)}${auto?' · aktivt automatisk valgt':''}${admin?' · aktivt administratorvalgt':''}`);marker.on('click',()=>{if((retired||unavailable)&&!admin&&!confirm(`${st.name} er markeret som ${retired?'udfaset i DMI-registeret':'uden gyldig 5-døgnsprognose'}. Vil du fortsætte med et manuelt valg?`))return;const list=r.stations||(r.stations=[]),idx=list.findIndex(x=>String(x.sourceKey??x.stationId)===sid);if(idx>=0)list.splice(idx,1);else if(list.length<2)list.push({sourceKey:sid,stationId:String(st.stationId),sourceType:st.sourceType,role:list.length?'secondary':'primary',weight:0.5});else alert('Der kan højst vælges to stationer. Fjern en først.');normalizedSelectedStations(r);r.enabled=list.length>0;r.reviewed=true;saveWaterRouting();renderWaterStations();});marker.addTo(map);}}
 function drawStationSearch(){
  const input=document.querySelector('#stationSearch');
  const box=document.querySelector('#stationSearchResults');
  if(!input||!box)return;
  const q=(input.value||'').trim().toLowerCase();
  if(!q){
    box.innerHTML='<p class="hint">'+state.waterStations.length+' vandstandskilder i registeret. Skriv et navn for at finde en bestemt kilde på kortet.</p>';
    return;
  }
  const rows=state.waterStations.filter(st=>(String(st.name||'')+' '+String(st.stationId||'')).toLowerCase().includes(q)).slice(0,20);
  box.innerHTML=rows.length?rows.map(st=>'<button class="station-search-row" data-zoom-station="'+esc(st.stationId)+'"><b>'+esc(st.name)+'</b><span>ID '+esc(st.stationId)+' · '+esc(st.registryStatus||st.properties?.status||'ukendt')+' · '+esc(stationUsabilityLabel(st))+' · '+esc(stationCacheLabel(st))+' · '+Number(st.point?.[1]).toFixed(4)+', '+Number(st.point?.[0]).toFixed(4)+'</span></button>').join(''):'<p class="status-banner warning">Ingen vandstandskilder matcher søgningen. Prøv et andet navn eller stationsnummer.</p>';
  box.querySelectorAll('[data-zoom-station]').forEach(button=>button.onclick=()=>{const st=state.waterStations.find(x=>String(x.stationId)===button.dataset.zoomStation);if(st&&state.stationMap)state.stationMap.setView([st.point[1],st.point[0]],12);});
 }
 document.querySelector('#stationSearch').oninput=drawStationSearch;
 drawAutomatic();drawSelection();drawMap();drawStationSearch();ensureModuleGuide();
}

async function saveCoastlineChanges(document,override){if(!guard('zones_weather_edit'))return{ok:false,error:'Du mangler rettighed til at redigere zoner.'};state.coastlineDrafts=document;localStorage.setItem(COASTLINE_DRAFT_KEY,JSON.stringify(document));const result=await saveAdminDocumentNow('coastline-overrides',document);if(!result.ok)return result;const verified=result.row?.payload;if(override&&!verified?.overrides?.[override.zoneId]?.published)return{ok:false,error:'Central readback indeholdt ikke den gemte zoneændring.'};if(!override&&(JSON.stringify(verified?.partOwnership||{})!==JSON.stringify(document.partOwnership||{})||JSON.stringify(verified?.disabledParts||{})!==JSON.stringify(document.disabledParts||{})))return{ok:false,error:'Central readback indeholdt ikke de gemte kyst- og zonegrænser.'};state.coastlineDrafts=verified;localStorage.setItem(COASTLINE_DRAFT_KEY,JSON.stringify(verified));if(override){const zone=state.zoneCollection.features?.find(feature=>feature.properties?.id===override.zoneId);if(zone){zone.properties.name=override.zoneName;zone.properties.coastLine=structuredClone(override.coastLine);}const active=state.zones.find(feature=>feature.properties?.id===override.zoneId);if(active){active.properties.name=override.zoneName;active.properties.coastLine=structuredClone(override.coastLine);}}return{ok:true,document:verified};}
function renderAdminCoastlineEditor(){
 if(state.coastlineDraftsStatus!=='ready'||state.zoneRegistryStatus!=='ready'||state.publicLoadStatus!=='ready'){
  const failed=state.coastlineDraftsStatus==='failed'||state.zoneRegistryStatus==='failed'||state.publicLoadStatus==='failed';
  content.innerHTML=`<article class="admin-card" id="adminCoastlineWaiting"><h2>Rediger kystlinjer</h2><p>${failed?'Kysteditoren kunne ikke klargøres.':'Indlæser kysteditorens grundlag…'}</p><p>${esc(state.coastlineDraftsError||'Zoneregister, offentlig vejrpakke og den centrale kystkonfiguration skal være indlæst, før redigering kan begynde. Ingen konfiguration er ændret.')}</p>${failed?'<button id="retryAdminCoastlineDrafts" class="admin-button" type="button">Prøv igen</button>':''}</article>`;
  const retry=document.querySelector('#retryAdminCoastlineDrafts');if(retry)retry.onclick=()=>{
   if(state.coastlineDraftsStatus==='failed')void refreshAdminCoastlineDrafts();
   if(state.zoneRegistryStatus==='failed'||state.publicLoadStatus==='failed')retryAdminPublicRuntime();
  };
  return;
 }
 renderCoastlineEditor(content,{zones:state.zones,collection:state.zoneCollection,coastalParts:state.coastalParts,document:state.coastlineDrafts,selectedZoneId:state.selectedCoastlineZoneId,onZoneSelected:id=>{state.selectedCoastlineZoneId=id;},onSave:saveCoastlineChanges});}

function renderZones(){
 if(state.zoneRegistryStatus!=='ready'){
  const failed=state.zoneRegistryStatus==='failed';
  content.innerHTML=`<article class="admin-card" id="adminZonesWaiting" data-registry-state="${esc(state.zoneRegistryStatus)}"><h2>Zoner</h2><p>${failed?'Zoneregisteret kunne ikke bekræftes.':'Zoneregisteret hentes…'}</p>${failed?'<button id="retryAdminZones" class="admin-button" type="button">Prøv igen</button>':''}</article>`;
  const retry=document.querySelector('#retryAdminZones');if(retry)retry.onclick=()=>{void loadPriorityWaterStationAdminData().catch(()=>{});};
  return;
 }
 content.innerHTML=`<article class="admin-card"><h2>Zoner</h2><div class="toolbar"><input id="zoneSearch" placeholder="Søg zone"><select id="zoneType"><option value="">Alle kysttyper</option>${[...new Set(state.zones.map(z=>z.properties?.coastType).filter(Boolean))].sort().map(x=>`<option>${esc(x)}</option>`).join('')}</select></div></article><div id="zoneList" class="admin-table-wrap"></div>`;const draw=()=>{const q=document.querySelector('#zoneSearch').value.toLowerCase(),t=document.querySelector('#zoneType').value;const rows=state.zones.filter(z=>(!t||z.properties?.coastType===t)&&JSON.stringify(z.properties).toLowerCase().includes(q));const list=document.querySelector('#zoneList');list.dataset.publicLoadStatus=state.publicLoadStatus;list.innerHTML=`<table class="admin-table"><thead><tr><th>Zone</th><th>Kysttype</th><th>Område</th><th>Vejrkilde</th></tr></thead><tbody>${rows.slice(0,250).map(z=>{const p=z.properties||{},w=state.conditions.zones?.[p.id]||{};return `<tr><td>${esc(p.name||p.id)}</td><td>${esc(p.coastType||'Ikke oplyst')}</td><td>${esc(p.region||p.area||'Ikke oplyst')}</td><td>${esc(state.publicLoadStatus==='ready'?(w.provider||'ingen data'):state.publicLoadStatus==='failed'?'Ikke bekræftet':'Afventer kontrol')}</td></tr>`}).join('')||'<tr><td colspan="4">Ingen zoner matcher søgningen. Prøv at rydde søgefeltet eller vælge Alle kysttyper.</td></tr>'}</tbody></table>`};document.querySelector('#zoneSearch').oninput=draw;document.querySelector('#zoneType').onchange=draw;draw();}



function directionReviews(){try{return JSON.parse(localStorage.getItem(DIRECTION_REVIEW_KEY)||'{}')}catch{return{}}}
function saveDirectionReviews(rows){localStorage.setItem(DIRECTION_REVIEW_KEY,JSON.stringify(rows));queueAdminDocumentSave('direction-reviews',{schemaVersion:3,zones:rows,updatedAt:new Date().toISOString()});}
async function saveDirectionReviewsNow(rows){const payload={schemaVersion:3,zones:rows,updatedAt:new Date().toISOString()};localStorage.setItem(DIRECTION_REVIEW_KEY,JSON.stringify(rows));const result=await saveAdminDocumentNow('direction-reviews',payload);if(!result.ok)throw result.error;const readback=await loadAdminDocument('direction-reviews',null);if(!readback?.zones)throw new Error('Retningsændringen kunne ikke læses tilbage fra Supabase.');return readback;}
function applyDirectionReviewToFeature(feature,review){if(!feature||!review)return;if(review.deleted){feature.properties.zoneStatus='deleted';return;}if(review.anchors?.length){const anchors=review.anchors.map(a=>({...a,onshoreDirectionDeg:Math.round(normalizeDeg(a.onshoreDirectionDeg))}));feature.properties.directionAnchors=anchors;const primary=anchors[0];feature.properties.dataPoint=primary.dataPoint;feature.properties.pinPoint=primary.pinPoint;feature.properties.onshoreDirectionDeg=primary.onshoreDirectionDeg;feature.properties.onshoreDirectionSource='central admin geographic review';feature.properties.onshoreDirectionAuditedAt=review.verifiedAt||review.updatedAt;feature.properties.onshoreDirectionReviewStatus=review.status==='verified'?'manually-verified':'manual-review-needed';}}
function normalizeDeg(v){return ((Number(v)%360)+360)%360;}
function angleDiff(a,b){const d=Math.abs(normalizeDeg(a)-normalizeDeg(b));return Math.min(d,360-d);}
function bearingDeg(from,to){const [lon1,lat1]=from.map(x=>Number(x)*Math.PI/180),[lon2,lat2]=to.map(x=>Number(x)*Math.PI/180);const y=Math.sin(lon2-lon1)*Math.cos(lat2);const x=Math.cos(lat1)*Math.sin(lat2)-Math.sin(lat1)*Math.cos(lat2)*Math.cos(lon2-lon1);return normalizeDeg(Math.atan2(y,x)*180/Math.PI);}
function destinationPoint(origin,bearing,distanceKm=4){const R=6371,[lon1,lat1]=origin.map(x=>Number(x)*Math.PI/180),br=normalizeDeg(bearing)*Math.PI/180,d=distanceKm/R;const lat2=Math.asin(Math.sin(lat1)*Math.cos(d)+Math.cos(lat1)*Math.sin(d)*Math.cos(br));const lon2=lon1+Math.atan2(Math.sin(br)*Math.sin(d)*Math.cos(lat1),Math.cos(d)-Math.sin(lat1)*Math.sin(lat2));return [lon2*180/Math.PI,lat2*180/Math.PI];}
function directionLabel(deg){const labels=['N','NØ','Ø','SØ','S','SV','V','NV'];return `${labels[Math.round(normalizeDeg(deg)/45)%8]} ${Math.round(normalizeDeg(deg))}°`;}
function pointDistanceKm(a,b){if(!a||!b)return null;const R=6371,[lon1,lat1]=a.map(x=>Number(x)*Math.PI/180),[lon2,lat2]=b.map(x=>Number(x)*Math.PI/180);const dLat=lat2-lat1,dLon=lon2-lon1,h=Math.sin(dLat/2)**2+Math.cos(lat1)*Math.cos(lat2)*Math.sin(dLon/2)**2;return 2*R*Math.asin(Math.sqrt(h));}
function directionAuditPriority(feature,reviews){const p=feature.properties||{},r=reviews[p.id];if(r?.status==='verified')return 99;if(!p.dataPoint||!p.pinPoint)return 0;const distance=pointDistanceKm(p.dataPoint,p.pinPoint),pointBearing=bearingDeg(p.dataPoint,p.pinPoint),diff=angleDiff(p.onshoreDirectionDeg,pointBearing);if(distance<.15||distance>8||diff>45)return 1;if((p.onshoreDirectionReviewStatus||'').includes('manual')||(p.placementReview&&p.placementReview!=='verified')||p.directionAnchorAuditRecommended===true)return 2;return 3;}

let directionMap=null,directionLayers=[],directionInitTimer=null,destroyPartDirectionEditor=null;
function destroyDirectionMap(){if(directionInitTimer){clearTimeout(directionInitTimer);directionInitTimer=null;}clearDirectionLayers();if(directionMap){directionMap.remove();directionMap=null;}}
function clearDirectionLayers(){if(directionMap)directionLayers.forEach(x=>directionMap.removeLayer(x));directionLayers=[];}
function addDirectionLayer(layer){layer.addTo(directionMap);directionLayers.push(layer);return layer;}
function baseAnchors(properties,review){
 const stored=Array.isArray(review?.anchors)&&review.anchors.length?review.anchors:Array.isArray(properties.directionAnchors)&&properties.directionAnchors.length?properties.directionAnchors:[{id:'primary',name:'Primær kystdel',dataPoint:properties.dataPoint,pinPoint:properties.pinPoint,onshoreDirectionDeg:properties.onshoreDirectionDeg,weight:1}];
 return stored.map((a,i)=>({id:String(a.id||`anchor-${i+1}`),name:String(a.name||`Kystdel ${i+1}`),dataPoint:Array.isArray(a.dataPoint)?a.dataPoint.map(Number):null,pinPoint:Array.isArray(a.pinPoint)?a.pinPoint.map(Number):null,onshoreDirectionDeg:normalizeDeg(a.onshoreDirectionDeg??(a.dataPoint&&a.pinPoint?bearingDeg(a.dataPoint,a.pinPoint):0)),weight:Number.isFinite(Number(a.weight))?Math.max(.1,Number(a.weight)):1,verified:Boolean(a.verified)}));
}
function arrowEnd(anchor){return anchor.dataPoint?destinationPoint(anchor.dataPoint,anchor.onshoreDirectionDeg,4):null;}
function drawDirectionZone(feature,anchors,selectedAnchorId,onPointMoved){
 if(!window.L)return;const p=feature.properties||{};clearDirectionLayers();
 const coords=[];const collect=x=>{if(Array.isArray(x)&&typeof x[0]==='number'&&typeof x[1]==='number')coords.push([x[1],x[0]]);else if(Array.isArray(x))x.forEach(collect)};collect(feature.geometry?.coordinates||[]);
 if(coords.length)addDirectionLayer(L.polygon(coords,{color:'#d8a232',weight:4,fillOpacity:.06,interactive:false}));
 if(Array.isArray(p.coastLine)&&p.coastLine.length)addDirectionLayer(L.polyline(p.coastLine.map(x=>[x[1],x[0]]),{color:'#5ee093',weight:5,interactive:false}));
 anchors.forEach((anchor,index)=>{
  const selected=anchor.id===selectedAnchorId;const suffix=anchors.length>1?` · ${anchor.name}`:'';
  if(anchor.dataPoint){const marker=addDirectionLayer(L.marker([anchor.dataPoint[1],anchor.dataPoint[0]],{draggable:true,title:`Marint datapunkt${suffix}`,icon:L.divIcon({className:'direction-point-icon',html:`<span class="direction-point sea ${selected?'selected':''}">${index+1}</span>`,iconSize:[28,28],iconAnchor:[14,14]})}).bindTooltip(`Blåt punkt: marint datapunkt${suffix}`));marker.on('dragend',e=>{const ll=e.target.getLatLng();onPointMoved(anchor.id,'dataPoint',[ll.lng,ll.lat]);});}
  if(anchor.pinPoint){const marker=addDirectionLayer(L.marker([anchor.pinPoint[1],anchor.pinPoint[0]],{draggable:true,title:`Strand-/landpunkt${suffix}`,icon:L.divIcon({className:'direction-point-icon',html:`<span class="direction-point land ${selected?'selected':''}">${index+1}</span>`,iconSize:[28,28],iconAnchor:[14,14]})}).bindTooltip(`Grønt punkt: strand-/landpunkt${suffix}`));marker.on('dragend',e=>{const ll=e.target.getLatLng();onPointMoved(anchor.id,'pinPoint',[ll.lng,ll.lat]);});}
  const end=arrowEnd(anchor);if(anchor.dataPoint&&end){addDirectionLayer(L.polyline([[anchor.dataPoint[1],anchor.dataPoint[0]],[end[1],end[0]]],{color:selected?'#ff4f4f':'#ff8d8d',weight:selected?7:4,opacity:selected?1:.7,interactive:false}));addDirectionLayer(L.circleMarker([end[1],end[0]],{radius:selected?6:4,color:'#ff4f4f',fillColor:'#ff4f4f',fillOpacity:1,interactive:false}).bindTooltip(`Retningen peger hertil: ${directionLabel(anchor.onshoreDirectionDeg)}${suffix}`));}
 });
 const bounds=directionLayers.flatMap(x=>x.getBounds?[x.getBounds()]:[]).reduce((a,b)=>a?a.extend(b):b,null);if(bounds?.isValid()&&!directionMap.__hasFit){directionMap.fitBounds(bounds.pad(.3));directionMap.__hasFit=true;}
}

function renderDirectionAudit(){
 destroyDirectionMap();if(destroyPartDirectionEditor)destroyPartDirectionEditor();destroyPartDirectionEditor=null;
 content.innerHTML='<section id="adminDirectionEditorRead" class="admin-content"></section>';
 const host=document.querySelector('#adminDirectionEditorRead');
 if(document.body.dataset.adminReady!=='true'){
  host.innerHTML='<article class="admin-card status-warning"><h2>Retningskontrol indlæses</h2><p>Zonegrundlag, kystdele og den gemte kandidatstatus hentes, før editoren åbnes.</p></article>';
  rememberCleanBlockedAdminRead('directionAudit',host);return;
 }
 mountAdminDirectionEditor(host);return;
 const reviews=directionReviews();const active=state.zones.filter(z=>z.properties?.zoneStatus==='active');const verified=active.filter(z=>reviews[z.properties?.id]?.status==='verified').length;
 content.innerHTML=`<article class="admin-card direction-intro"><div class="rule-card-head"><div><h2>Geografisk kontrol af kystdele</h2><p>Flyt punkterne direkte på kortet. <b>Blå skal ligge i havet</b>, <b>grøn ved stranden/land</b>, og den røde retning skal pege fra havet ind mod land.</p></div><span class="badge">${verified}/${active.length} zoner godkendt</span></div><ol class="direction-steps"><li>Vælg en zone og derefter den kystdel, du vil redigere.</li><li>Træk det blå og grønne punkt til de rigtige steder.</li><li>Klik <b>Beregn retning fra punkterne</b>, eller finjustér graderne.</li><li>Ved en bugtet kyst kan du tilføje flere kystdele. Hver kystdel får sit eget havpunkt, landpunkt og retning.</li><li>Godkend zonen og download til sidst en ny <code>zones.geojson</code>.</li></ol><p class="hint">Den røde cirkel er slutningen af retningen – altså den ende, retningen peger imod. Kladder gemmes lokalt og centralt. Godkendelser og sletninger synkroniseres til næste deployment, hvor zonefil, score, kort, forecast og debug bruger samme aktive geometri.</p></article>
 <div class="direction-layout"><article class="admin-card direction-queue"><div class="toolbar"><input id="directionSearch" placeholder="Søg efter zone"><select id="directionFilter"><option value="pending">Ikke godkendte først</option><option value="uncertain">Kun mistænkelige</option><option value="verified">Kun godkendte</option><option value="all">Alle zoner</option></select></div><div id="directionZoneList" class="direction-zone-list"></div></article>
 <article class="admin-card direction-work"><div id="directionEmpty" class="empty">Vælg en zone i listen.</div><div id="directionEditor" hidden><div class="rule-card-head"><div><span id="directionStatus" class="badge"></span><h2 id="directionName"></h2><p id="directionMeta" class="muted"></p></div><button id="directionOpenMain" class="admin-button secondary">Vis på hovedkortet</button></div>
 <div id="directionMap" class="direction-map"></div><div class="direction-legend"><span><i class="dot sea"></i> Flytbart havpunkt</span><span><i class="dot land"></i> Flytbart landpunkt</span><span><i class="line coast"></i> Kystlinje</span><span><i class="line arrow"></i> Retningen peger mod den røde cirkel</span></div>
 <section class="anchor-manager"><div class="rule-card-head"><div><h3>Kystdele i zonen</h3><p class="hint">En lige kyst behøver normalt én. Brug flere ved bugter, odder eller kyster der vender forskelligt.</p></div><button id="anchorAdd" type="button" class="admin-button secondary">+ Tilføj kystdel</button></div><div id="anchorTabs" class="anchor-tabs"></div></section>
 <div class="form-grid anchor-editor"><label>Navn på kystdelen<input id="anchorName" placeholder="Fx vestlige kyst"></label><label>Vægt<input id="anchorWeight" type="number" min="0.1" max="5" step="0.1"><span class="hint">Normalt 1. Højere tal bruges kun, hvis denne kystdel fysisk repræsenterer en større del af zonen.</span></label><label>Havpunkt – længdegrad<input id="anchorSeaLon" type="number" step="0.000001"></label><label>Havpunkt – breddegrad<input id="anchorSeaLat" type="number" step="0.000001"></label><label>Landpunkt – længdegrad<input id="anchorLandLon" type="number" step="0.000001"></label><label>Landpunkt – breddegrad<input id="anchorLandLat" type="number" step="0.000001"></label></div>
 <div class="direction-controls"><label>Pålandsretning <strong id="directionValue"></strong><input id="directionRange" type="range" min="0" max="359" step="1"></label><label>Præcis grad<input id="directionNumber" type="number" min="0" max="359" step="1"></label></div><div class="toolbar direction-nudge"><button id="directionMinus5" class="admin-button secondary" type="button">−5°</button><button id="directionPlus5" class="admin-button secondary" type="button">+5°</button><button id="directionUsePointBearing" class="admin-button secondary" type="button">Beregn retning fra punkterne</button><button id="anchorDelete" class="admin-button danger" type="button">Slet valgt kystdel</button><button id="zoneDelete" class="admin-button danger" type="button">Slet hele zonen</button></div><div id="directionChecks" class="direction-checks"></div>
 <fieldset class="direction-confirmations"><legend>Bekræft zonen</legend><label><input id="directionConfirmSea" type="checkbox"> Alle blå punkter ligger i havet</label><label><input id="directionConfirmLand" type="checkbox"> Alle grønne punkter ligger ved deres kyst/land</label><label><input id="directionConfirmArrow" type="checkbox"> Alle røde retninger peger fra hav mod land</label></fieldset><label>Bemærkning<textarea id="directionNote" placeholder="Fx: To kystdele fordi bugten vender både mod vest og syd."></textarea></label><div class="direction-actions"><button id="directionFlag" class="admin-button secondary">Kræver senere kontrol</button><button id="directionApprove" class="admin-button" disabled>Godkend og gå til næste</button></div></div></article></div>
 <article class="admin-card"><h2>Eksport</h2><p>Download den komplette zonefil. Primær kystdel gemmes også i de gamle felter for bagudkompatibilitet; alle kystdele gemmes i <code>directionAnchors</code>.</p><div class="toolbar"><button id="directionExport" class="admin-button">Download zones.geojson</button><button id="directionExportReview" class="admin-button secondary">Download kontrolrapport</button><button id="directionReset" class="admin-button danger">Nulstil lokale godkendelser</button></div></article>`;
 const currentAudits=active.map(f=>auditCurrentDirection(f.properties,state.conditions.zones?.[f.properties.id]?.current||{}));
 const known=currentAudits.filter(x=>x.providedDirectionDeg!==null);
 document.querySelector('.direction-intro')?.insertAdjacentHTML('beforeend',`<section class="current-audit-summary"><h3>Aktuel strøm: DMI → pil → kystretning → score</h3><p>${known.length} zoner har aktuel strømretning. Audit viser den samme bevægelsesretning som kortpilen og sammenholder den med hav→land-retningen.</p><div class="toolbar"><button id="downloadCurrentAudit" class="admin-button secondary">Download strømaudit</button></div><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Zone</th><th>Strøm</th><th>Pil</th><th>Hav→land</th><th>Forskel</th><th>Vurdering</th></tr></thead><tbody>${currentAudits.slice().sort((a,b)=>(b.differenceDeg??-1)-(a.differenceDeg??-1)).slice(0,25).map(a=>`<tr><td>${esc(a.zoneName||a.zoneId)}</td><td>${a.providedDirectionDeg==null?'–':Math.round(a.providedDirectionDeg)+'°'}</td><td>${a.displayedArrowDeg==null?'–':Math.round(a.displayedArrowDeg)+'°'}</td><td>${a.onshoreDirectionDeg==null?'–':Math.round(a.onshoreDirectionDeg)+'°'}</td><td>${a.differenceDeg==null?'–':Math.round(a.differenceDeg)+'°'}</td><td>${esc(a.classification)}</td></tr>`).join('')}</tbody></table></div></section>`);
 document.querySelector('#downloadCurrentAudit')?.addEventListener('click',()=>download(`ravradar-stroemaudit-${new Date().toISOString().slice(0,10)}.json`,{version:VERSION,generatedAt:state.conditions.generatedAt,audits:currentAudits}));
 let selectedId=null,selectedAnchorId=null,currentAnchors=[];const list=document.querySelector('#directionZoneList');
 const visibleZones=()=>{const q=document.querySelector('#directionSearch').value.trim().toLowerCase(),f=document.querySelector('#directionFilter').value;return active.filter(z=>{const p=z.properties||{},r=reviews[p.id],priority=directionAuditPriority(z,reviews);if(r?.deleted)return false;if(q&&!`${p.id} ${p.name} ${p.region}`.toLowerCase().includes(q))return false;if(f==='verified')return r?.status==='verified';if(f==='uncertain')return priority<=2&&r?.status!=='verified';if(f==='pending')return r?.status!=='verified';return true;}).sort((a,b)=>directionAuditPriority(a,reviews)-directionAuditPriority(b,reviews)||(a.properties?.name||'').localeCompare(b.properties?.name||'','da'));};
 const drawList=()=>{const rows=visibleZones();list.innerHTML=rows.length?rows.map(z=>{const p=z.properties||{},r=reviews[p.id];return `<button class="direction-zone-row ${selectedId===p.id?'selected':''}" data-zone-id="${esc(p.id)}"><span><b>${esc(p.name||p.id)}</b><small>${esc(p.id)} · ${esc(p.region||'')}</small></span><span class="badge ${r?.status==='verified'?'active':r?.status==='flagged'?'draft':''}">${r?.status==='verified'?'Godkendt':r?.status==='flagged'?'Senere kontrol':'Ikke kontrolleret'}</span></button>`}).join(''):'<div class="empty">Ingen zoner matcher.</div>';list.querySelectorAll('[data-zone-id]').forEach(b=>b.onclick=()=>selectZone(b.dataset.zoneId));};
 const persistDraft=()=>{if(!selectedId)return;reviews[selectedId]={...(reviews[selectedId]||{}),anchors:structuredClone(currentAnchors),note:document.querySelector('#directionNote')?.value.trim()||'',updatedAt:new Date().toISOString()};saveDirectionReviews(reviews);};
 const selectedAnchor=()=>currentAnchors.find(a=>a.id===selectedAnchorId)||currentAnchors[0];
 const updateChecks=()=>{const a=selectedAnchor();if(!a)return;const bearing=a.dataPoint&&a.pinPoint?bearingDeg(a.dataPoint,a.pinPoint):null;document.querySelector('#directionChecks').innerHTML=`<div class="metric-card"><span>Hav → land fra punkter</span><strong>${bearing==null?'Mangler':directionLabel(bearing)}</strong></div><div class="metric-card"><span>Valgt retning</span><strong>${directionLabel(a.onshoreDirectionDeg)}</strong></div><div class="metric-card"><span>Forskel</span><strong>${bearing==null?'–':Math.round(angleDiff(a.onshoreDirectionDeg,bearing))+'°'}</strong></div><div class="metric-card"><span>Afstand</span><strong>${a.dataPoint&&a.pinPoint?pointDistanceKm(a.dataPoint,a.pinPoint).toFixed(2)+' km':'–'}</strong></div>`;};
 const redrawMap=()=>{const feature=active.find(z=>z.properties?.id===selectedId);if(feature&&directionMap)drawDirectionZone(feature,currentAnchors,selectedAnchorId,(anchorId,key,coords)=>{const a=currentAnchors.find(x=>x.id===anchorId);a[key]=coords;if(key==='dataPoint'||key==='pinPoint'){if(a.dataPoint&&a.pinPoint)a.onshoreDirectionDeg=Math.round(bearingDeg(a.dataPoint,a.pinPoint));}persistDraft();renderAnchorEditor();redrawMap();});};
 const renderAnchorTabs=()=>{const wrap=document.querySelector('#anchorTabs');wrap.innerHTML=currentAnchors.map((a,i)=>`<button type="button" data-anchor-id="${esc(a.id)}" class="anchor-tab ${a.id===selectedAnchorId?'active':''}"><b>${i+1}. ${esc(a.name)}</b><small>${directionLabel(a.onshoreDirectionDeg)}</small></button>`).join('');wrap.querySelectorAll('[data-anchor-id]').forEach(b=>b.onclick=()=>{selectedAnchorId=b.dataset.anchorId;renderAnchorEditor();redrawMap();});};
 const renderAnchorEditor=()=>{const a=selectedAnchor();if(!a)return;renderAnchorTabs();document.querySelector('#anchorName').value=a.name;document.querySelector('#anchorWeight').value=a.weight;document.querySelector('#anchorSeaLon').value=a.dataPoint?.[0]??'';document.querySelector('#anchorSeaLat').value=a.dataPoint?.[1]??'';document.querySelector('#anchorLandLon').value=a.pinPoint?.[0]??'';document.querySelector('#anchorLandLat').value=a.pinPoint?.[1]??'';document.querySelector('#directionRange').value=a.onshoreDirectionDeg;document.querySelector('#directionNumber').value=Math.round(a.onshoreDirectionDeg);document.querySelector('#directionValue').textContent=directionLabel(a.onshoreDirectionDeg);document.querySelector('#anchorDelete').disabled=currentAnchors.length<=1;updateChecks();};
 const selectZone=id=>{selectedId=id;drawList();const feature=active.find(z=>z.properties?.id===id),p=feature.properties||{},r=reviews[id]||{};currentAnchors=baseAnchors(p,r);selectedAnchorId=currentAnchors[0]?.id;document.querySelector('#directionEmpty').hidden=true;document.querySelector('#directionEditor').hidden=false;document.querySelector('#directionName').textContent=p.name||id;document.querySelector('#directionMeta').textContent=`${id} · ${p.region||'Ukendt område'} · ${p.coastType||'ukendt kysttype'}`;document.querySelector('#directionStatus').textContent=r.status==='verified'?'Godkendt':r.status==='flagged'?'Kræver senere kontrol':'Ikke kontrolleret';document.querySelector('#directionNote').value=r.note||'';const c=r.confirmations||{};document.querySelector('#directionConfirmSea').checked=Boolean(c.seaPointInWater);document.querySelector('#directionConfirmLand').checked=Boolean(c.landPointAtCoast);document.querySelector('#directionConfirmArrow').checked=Boolean(c.arrowSeaToLand);directionInitTimer=setTimeout(()=>{directionInitTimer=null;const mapContainer=document.querySelector('#directionMap');if(state.tab!=='directionAudit'||!mapContainer||!mapContainer.isConnected)return;if(!directionMap){directionMap=L.map(mapContainer,{zoomControl:true});L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© OpenStreetMap'}).addTo(directionMap);}directionMap.__hasFit=false;directionMap.invalidateSize();renderAnchorEditor();redrawMap();},0);document.querySelector('#directionOpenMain').onclick=()=>window.open(`./?zone=${encodeURIComponent(id)}`,'_blank');updateApprove();};
 const modifyAnchor=(fn)=>{const a=selectedAnchor();if(!a)return;fn(a);persistDraft();renderAnchorEditor();redrawMap();};
 ['anchorName','anchorWeight','anchorSeaLon','anchorSeaLat','anchorLandLon','anchorLandLat'].forEach(id=>document.querySelector('#'+id).onchange=()=>modifyAnchor(a=>{a.name=document.querySelector('#anchorName').value.trim()||a.name;a.weight=Math.max(.1,Number(document.querySelector('#anchorWeight').value)||1);a.dataPoint=[Number(document.querySelector('#anchorSeaLon').value),Number(document.querySelector('#anchorSeaLat').value)];a.pinPoint=[Number(document.querySelector('#anchorLandLon').value),Number(document.querySelector('#anchorLandLat').value)];}));
 const changeDirection=v=>modifyAnchor(a=>a.onshoreDirectionDeg=normalizeDeg(v));document.querySelector('#directionRange').oninput=e=>changeDirection(e.target.value);document.querySelector('#directionNumber').onchange=e=>changeDirection(e.target.value);document.querySelector('#directionMinus5').onclick=()=>changeDirection(selectedAnchor().onshoreDirectionDeg-5);document.querySelector('#directionPlus5').onclick=()=>changeDirection(selectedAnchor().onshoreDirectionDeg+5);document.querySelector('#directionUsePointBearing').onclick=()=>modifyAnchor(a=>{if(a.dataPoint&&a.pinPoint)a.onshoreDirectionDeg=Math.round(bearingDeg(a.dataPoint,a.pinPoint));});
 document.querySelector('#anchorAdd').onclick=()=>{const source=selectedAnchor()||currentAnchors[0];const id=`anchor-${Date.now().toString(36)}`;currentAnchors.push({id,name:`Kystdel ${currentAnchors.length+1}`,dataPoint:source?.dataPoint?[source.dataPoint[0]+.01,source.dataPoint[1]]:null,pinPoint:source?.pinPoint?[source.pinPoint[0]+.01,source.pinPoint[1]]:null,onshoreDirectionDeg:source?.onshoreDirectionDeg??0,weight:1,verified:false});selectedAnchorId=id;persistDraft();renderAnchorEditor();redrawMap();};
 document.querySelector('#anchorDelete').onclick=async()=>{if(currentAnchors.length<=1){alert('Zonen skal have mindst én kystdel. Brug “Slet hele zonen”, hvis hele zonen skal fjernes.');return;}const a=selectedAnchor();if(!confirm(`Slet kystdelen “${a?.name||selectedAnchorId}” fra ${selectedId}? Zonen bevares, men retning og scoring vil fremover kun bruge de resterende kystdele.`))return;currentAnchors=currentAnchors.filter(x=>x.id!==selectedAnchorId);selectedAnchorId=currentAnchors[0].id;reviews[selectedId]={...(reviews[selectedId]||{}),status:'reviewing',anchors:structuredClone(currentAnchors),updatedAt:new Date().toISOString(),deletionNote:`Kystdel ${a?.name||selectedAnchorId} slettet af ejer`};try{await saveDirectionReviewsNow(reviews);applyDirectionReviewToFeature(active.find(z=>z.properties?.id===selectedId),reviews[selectedId]);renderAnchorEditor();redrawMap();alert('Kystdelen er slettet centralt og indgår i næste deployment.');}catch(error){alert(error.message);}};
 document.querySelector('#zoneDelete').onclick=async()=>{const feature=active.find(z=>z.properties?.id===selectedId),p=feature?.properties||{};if(!confirm(`ADVARSEL: Slet hele zonen “${p.name||selectedId}” (${selectedId})? Den fjernes fra kort, score, ranglister, forecast, debug og routing ved næste deployment.`))return;if(!confirm(`Bekræft igen: Hele zonen ${selectedId} slettes. Denne handling kan kun gendannes via versionshistorikken.`))return;reviews[selectedId]={...(reviews[selectedId]||{}),status:'deleted',deleted:true,deletedAt:new Date().toISOString(),deletedBy:'owner',anchors:[]};try{await saveDirectionReviewsNow(reviews);if(feature)feature.properties.zoneStatus='deleted';delete state.conditions.zones?.[selectedId];state.zones=state.zones.filter(z=>z.properties?.id!==selectedId);selectedId=null;currentAnchors=[];document.querySelector('#directionEditor').hidden=true;document.querySelector('#directionEmpty').hidden=false;drawList();alert('Zonen er slettet centralt og fjernes fra hele det aktive system ved næste deployment.');}catch(error){alert(error.message);}};
 const confirmationState=()=>({seaPointInWater:document.querySelector('#directionConfirmSea').checked,landPointAtCoast:document.querySelector('#directionConfirmLand').checked,arrowSeaToLand:document.querySelector('#directionConfirmArrow').checked});function updateApprove(){const c=confirmationState();document.querySelector('#directionApprove').disabled=!(c.seaPointInWater&&c.landPointAtCoast&&c.arrowSeaToLand&&currentAnchors.length);};['directionConfirmSea','directionConfirmLand','directionConfirmArrow'].forEach(id=>document.querySelector('#'+id).onchange=updateApprove);
 document.querySelector('#directionApprove').onclick=async()=>{const c=confirmationState();if(!(c.seaPointInWater&&c.landPointAtCoast&&c.arrowSeaToLand))return;const button=document.querySelector('#directionApprove');button.disabled=true;reviews[selectedId]={status:'verified',anchors:structuredClone(currentAnchors.map(a=>({...a,verified:true}))),note:document.querySelector('#directionNote').value.trim(),verifiedAt:new Date().toISOString(),confirmations:c};try{await saveDirectionReviewsNow(reviews);applyDirectionReviewToFeature(active.find(z=>z.properties?.id===selectedId),reviews[selectedId]);drawList();const next=visibleZones().find(z=>z.properties?.id!==selectedId);if(next)selectZone(next.properties.id);}catch(error){alert(error.message);updateApprove();}};document.querySelector('#directionFlag').onclick=()=>{reviews[selectedId]={status:'flagged',anchors:structuredClone(currentAnchors),note:document.querySelector('#directionNote').value.trim(),updatedAt:new Date().toISOString(),confirmations:confirmationState()};saveDirectionReviews(reviews);drawList();};
 document.querySelector('#directionSearch').oninput=drawList;document.querySelector('#directionFilter').onchange=drawList;document.querySelector('#directionExport').onclick=()=>{const output=structuredClone(state.zoneRegistry.collection||{type:'FeatureCollection',features:state.zoneRegistry.all||state.zones});output.features=(output.features||[]).filter(f=>!reviews[f.properties?.id]?.deleted);for(const f of output.features||[]){const p=f.properties||{},r=reviews[p.id];if(r?.anchors?.length){p.directionAnchors=r.anchors.map(a=>({...a,onshoreDirectionDeg:Math.round(normalizeDeg(a.onshoreDirectionDeg))}));const primary=p.directionAnchors[0];p.dataPoint=primary.dataPoint;p.pinPoint=primary.pinPoint;p.onshoreDirectionDeg=primary.onshoreDirectionDeg;p.onshoreDirectionSource='manual multi-anchor geographic review in RavRadar admin';p.onshoreDirectionAuditedAt=r.verifiedAt||r.updatedAt;p.onshoreDirectionReviewStatus=r.status==='verified'?'manually-verified':'manual-review-needed';if(r.note)p.onshoreDirectionReviewNote=r.note;}}download('zones.geojson',output);};document.querySelector('#directionExportReview').onclick=()=>download(`ravradar-geografisk-kontrol-${new Date().toISOString().slice(0,10)}.json`,{schemaVersion:'2.0',exportedAt:new Date().toISOString(),reviews});document.querySelector('#directionReset').onclick=()=>{if(confirm('Nulstil alle lokale geografiske kontroller?')){localStorage.removeItem(DIRECTION_REVIEW_KEY);renderDirectionAudit();}};
 drawList();const first=visibleZones()[0];if(first)selectZone(first.properties.id);
}

function mountAdminDirectionEditor(host){
 destroyPartDirectionEditor=createDirectionEditor(host,{zones:state.zones,coastalParts:state.coastalParts,reviews:directionReviews(),pointStagingStatus:state.pointStagingStatus,saveNow:saveDirectionReviewsNow,saveDraft:saveDirectionReviews});
 if(state.pointStagingStatus?.available===false){
  const readState=state.pointStagingStatus.readState;
  const title=readState==='no-visible-row'?'Ingen synlig kandidatstatus':readState==='invalid-payload'?'Kandidatstatus har ukendt format':'Kandidatstatus er utilgængelig';
  const detail=readState==='no-visible-row'?'Databasen svarede uden at vise en kandidatstatus for din konto.':readState==='invalid-payload'?'Formatet på kandidatstatus kunne ikke bekræftes.':'Den beskyttede valideringsstatus kunne ikke hentes.';
  host.insertAdjacentHTML('afterbegin',`<article class="admin-card status-warning"><h2>${title}</h2><p>${detail} Aktivering af en punktændring kræver en bekræftet kandidatstatus.</p></article>`);
 }
}

function renderObservations(){
 let obs;
 try{
  obs=JSON.parse(localStorage.getItem('ravradar-observations-v2')??'[]');
  if(!Array.isArray(obs)||obs.some(row=>!row||typeof row!=='object'||Array.isArray(row)))throw new Error('LOCAL_OBSERVATIONS_UNREADABLE');
 }catch{
  content.innerHTML='<article class="admin-card status-banner warning"><h2>Lokale observationer kunne ikke læses.</h2><p>Eksport kræver en læsbar observationsliste.</p></article>';
  return;
 }
 const finds=obs.filter(x=>x.found===true||['small','medium','good'].includes(x.result)).length;
 const active=activePublicRavScoreState();
 const exportCard=active.ok
  ? `<article class="admin-card"><h2>Eksport og databeskyttelse</h2><p>Filen indeholder kun de oplysninger, der må bruges til analyse. Bruger-id, GPS-positioner og ruter udelades. Hver tur mærkes med, om dens gemte prognose passer til den aktuelle model.</p><button id="exportObs" class="admin-button">Hent observationsfil (JSON)</button></article>`
  : activeModelUnavailableCard(active,{title:'Observationseksport blokeret'});
 content.innerHTML=`<p class="muted">Tallene og eksporten gælder kun observationer på denne enhed.</p><div class="admin-grid"><article class="admin-card"><h2>Observationer</h2><div class="metric">${obs.length}</div></article><article class="admin-card"><h2>Registrerede fund</h2><div class="metric">${finds}</div></article><article class="admin-card"><h2>Ture med gemt prognosereference</h2><div class="metric">${obs.filter(x=>x.forecast_snapshot_id).length}</div><p class="muted">Antal lokale ture med et link til det gemte vejrbillede</p></article></div>${exportCard}`;
 if(!active.ok){rememberCleanBlockedAdminRead('observations');return;}
 document.querySelector('#exportObs').onclick=()=>{
  const rows=obs.map(row=>activeAdminObservationDto(row,active.value));
  download('ravradar-observationer.json',{
   schemaVersion:2,
   exportedAt:new Date().toISOString(),
   privacyProfile:'trip-admin-safe-dto-v2',
   activePublicModel:{
    ...active.value.binding,
    activeModelKind:active.value.kind,
    activationState:active.value.scoreProfile.activationState,
    observationCalibrationEligible:active.value.observationCalibrationEligible,
   },
   rows,
  });
 };
}

async function renderOwnerUsers(){
 if(state.access?.profile?.role!=='owner'||state.access.profile.is_active!==true)return renderUsers();
 const epoch=adminViewEpoch,identity=authIdentityEpoch(),owner=currentSession()?.user?.id;
 const host=document.createElement('section');host.className='admin-owner-erasure';content.before(host);
 const current=()=>epoch===adminViewEpoch&&state.tab==='users'&&host.isConnected
  &&identity===authIdentityEpoch()&&owner===currentSession()?.user?.id&&Boolean(owner);
 const view=mountOwnerAccountErasure(host,{
  ownerId:owner,current,access:myAccess,categories:loadAdminAccountCategories,uuid:()=>crypto.randomUUID(),confirm:message=>window.confirm(message),
  request:(path,body)=>authorizedFetch(PUBLIC_CONFIG.supabaseUrl+(path==='find'?'/rest/v1/rpc/find_account_erasure_operation':'/functions/v1/trip-log'),{
   method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),cache:'no-store',
  },{consumeJson:true,expectedUserId:owner,retry401:false,timeoutMs:30_000}),
 });
 const unsubscribe=onAuthChange(()=>{if(!current()){view.destroy();host.remove();}});
 disposeOwnerAccountErasure=()=>{unsubscribe();view.destroy();host.remove();};
 state.profiles=[];
 content.innerHTML='<article class="admin-card"><p>Henter åbne slettesager før kontolisten…</p></article>';
 await view.hydrate();if(!current())return;
 await renderUsers();if(!current())return;
 view.setProfiles(state.profiles);content.insertAdjacentHTML('afterbegin',moduleGuide());bindModuleGuide();
}
async function renderUsers(){
 invalidateAdminUserCategories();const generation=adminUserRenderEpoch,identity=authIdentityEpoch(),owner=currentSession()?.user?.id;
 const canManageAll=state.access?.profile?.role==='owner'||state.access?.permissions?.has('full_admin');
 const manageablePermissions=canManageAll?PERMISSIONS:EXPERT_PERMISSIONS;
 content.innerHTML=`<article class="admin-card"><h2>Konti og rettigheder</h2><p class="muted">${canManageAll?'Kategorier og filtre ændrer ikke kontoens rolle eller rettigheder.':'Du kan kun tildele de tre sikre ekspertadgange: administration, håndbog og faglig gennemgang. Kontokategorier er ikke tilgængelige i denne begrænsede rettighedsvisning.'}</p><div class="toolbar">${canManageAll?'<label>Kategori <select id="accountCategoryFilter"><option value="all">Alle</option><option value="owner">Ejer</option><option value="expert">Ekspert</option><option value="ordinary">Almindelige brugere</option></select></label><button class="admin-button secondary" id="refreshAccountCategories">Opdatér kategorier</button>':''}<button class="admin-button secondary" id="previousAccountPage">Forrige konti</button><button class="admin-button secondary" id="nextAccountPage">Næste konti</button></div><p class="hint" id="accountCategoryScope">Henter den tilladte profilliste…</p><div id="profilesList" class="admin-grid"><p class="muted">Henter brugere…</p></div></article>`;
 const host=document.querySelector('#profilesList');
 const sameView=()=>generation===adminUserRenderEpoch&&state.tab==='users'&&host.isConnected
  &&document.querySelector('#profilesList')===host;
 const current=()=>sameView()&&identity===authIdentityEpoch()&&owner===currentSession()?.user?.id&&Boolean(owner);
 try{const profiles=await listProfiles();if(!current())return;state.profiles=profiles;
  const visibleProfiles=canManageAll?state.profiles:state.profiles.filter(profile=>profile.role==='expert');
  let page=0,serial=0,categories=new Map(),categoryStatus=canManageAll?'Kategorier afventer kontrol.':'';
  disposeAdminUserCategories=onAuthChange(()=>{if(identity===authIdentityEpoch()&&owner===currentSession()?.user?.id)return;serial++;categories.clear();state.profiles=[];if(sameView())host.innerHTML='<div class="empty">Kontoen blev ændret. Åbn administrationen igen.</div>';});
  const scope=document.querySelector('#accountCategoryScope'),select=document.querySelector('#accountCategoryFilter');
  const previous=document.querySelector('#previousAccountPage'),next=document.querySelector('#nextAccountPage'),refresh=document.querySelector('#refreshAccountCategories');
  const pageProfiles=()=>visibleProfiles.slice(page*64,page*64+64);
  const draw=()=>{if(!current())return;
   const shown=pageProfiles(),filter=select?.value||'all';
   const filtered=filterAdminAccountProfiles(shown,categories,filter);
   const filterCount=filter!=='all'&&shown.length>0&&categories.size===shown.length
    ? `${filtered.length} ${filtered.length===1?'konto':'konti'} vises med det valgte filter. ` : '';
   scope.textContent=`${filterCount}Side med konti ${shown.length?page*64+1:0}–${page*64+shown.length} af ${visibleProfiles.length} indlæste. Filtret gælder kun denne side. ${categoryStatus}`;
   previous.disabled=page===0;next.disabled=(page+1)*64>=visibleProfiles.length;
   const labels={owner:'Ejer',expert:'Ekspert',ordinary:'Almindelig bruger',unknown:'Ukendt kategori'};
   const issues={'ordinary-has-permissions':'Har rettigheder — afviger fra den aftalte kategori.','owner-expert-conflict':'Den udpegede ekspertprofil har også ejerrolle.','profile-unavailable':'Profilen kunne ikke klassificeres sikkert.','multiple-owners-in-batch':'Flere ejerroller i denne indlæste gruppe; kræver afklaring.'};
   host.innerHTML=filtered.map(profile=>{const active=new Set((profile.user_permissions||[]).filter(x=>x.enabled).map(x=>x.permission_key));const classification=categories.get(profile.id);return `<article class="admin-card permission-card" data-user-id="${esc(profile.id)}"><div class="rule-card-head"><div><h3>${esc(profile.display_name||profile.email)}</h3><p class="muted">${esc(profile.email||'')} · ${esc(labels[classification?.category]||labels.unknown)}</p>${(classification?.issues||[]).map(issue=>`<p class="status-warning">${esc(issues[issue])}</p>`).join('')}</div><span class="badge ${profile.is_active!==false?'active':'draft'}">${profile.is_active!==false?'Aktiv':'Deaktiveret'}</span></div><div class="permission-list">${manageablePermissions.map(p=>`<label class="permission-option"><input type="checkbox" name="${esc(p.id)}" ${active.has(p.id)||profile.role==='owner'?'checked':''} ${profile.role==='owner'?'disabled':''}><span>${esc(p.label)}</span></label>`).join('')}</div>${profile.role==='owner'?'<p class="hint">Owner har altid alle rettigheder.</p>':'<button class="admin-button save-user-permissions" type="button">Gem rettigheder</button><p class="form-status"></p>'}</article>`}).join('')||'<div class="empty">Ingen konti med bekræftet kategori i dette udsnit.</div>';
   host.querySelectorAll('.save-user-permissions').forEach(button=>button.onclick=async()=>{const card=button.closest('[data-user-id]');const status=card.querySelector('.form-status');const values={};manageablePermissions.forEach(p=>values[p.id]=card.querySelector(`[name="${p.id}"]`).checked);button.disabled=true;status.textContent='Gemmer…';try{await savePermissions(card.dataset.userId,values);status.textContent='Rettighederne er gemt og gælder med det samme.';}catch(error){status.textContent=error.message;}finally{button.disabled=false;}});
  };
  const loadCategories=async()=>{const request=++serial;categories=new Map();categoryStatus=canManageAll?'Kategorier kontrolleres…':'';draw();if(!canManageAll||!pageProfiles().length)return;
   refresh.disabled=true;try{const report=await loadAdminAccountCategories(pageProfiles().map(profile=>profile.id));if(!current()||request!==serial)return;
    categories=new Map(report.rows.map(row=>[row.id,row]));categoryStatus='Kontrolleret '+new Date(report.checkedAt).toLocaleString('da-DK')+'. Ukendte profiler er ikke almindelige brugere.';
   }catch{if(!current()||request!==serial)return;categoryStatus='Kategorier er ikke tilgængelige. Ukendte profiler vises kun under Alle.';}
   finally{if(current()&&request===serial){refresh.disabled=false;draw();}}
  };
  previous.onclick=()=>{if(page>0){page--;void loadCategories();}};next.onclick=()=>{if((page+1)*64<visibleProfiles.length){page++;void loadCategories();}};
  if(select)select.onchange=draw;if(refresh)refresh.onclick=loadCategories;draw();void loadCategories();
 }catch(error){if(sameView())host.innerHTML=`<div class="empty">${esc(identity!==authIdentityEpoch()||owner!==currentSession()?.user?.id?'Kontoen blev ændret. Åbn administrationen igen.':error.message)}</div>`;}
}

async function renderHandbook(){
 const reviewIdentity={id:currentSession()?.user?.id??null,epoch:authIdentityEpoch()};
 const request=++adminHandbookRead,current=currentAdminRead();
 const keep=()=>request===adminHandbookRead&&state.tab==='handbook'&&current();
 if(!keep())return;
 content.innerHTML='<article class="admin-card"><h2>Håndbog</h2><p>Henter håndbog, indsendte forslag og lokale kladder…</p></article>';
 try{
  const [book,reviews]=await Promise.all([loadAdminDocument('handbook',null),listHandbookReviews().catch(error=>({error:error.message,rows:[]}))]);
  if(!keep())return;
  if(!book)throw new Error('Håndbogen er ikke installeret i Supabase.');
  const canReview=allowed('handbook_review'),canManage=state.access?.profile?.role==='owner'||state.access?.permissions?.has('full_admin');
  const reviewRows=Array.isArray(reviews)?reviews:(reviews.rows||[]),reviewError=Array.isArray(reviews)?null:reviews.error;
  const localDrafts=listLocalHandbookDrafts(reviewIdentity);
  const statusLabel=x=>({new:'Ny',reviewing:'Under vurdering',accepted:'Accepteret',implemented:'Implementeret',rejected:'Afvist',archived:'Slettet'})[x]||x||'Ny';
  const reviewCards=reviewRows.length?reviewRows.map(row=>`<article class="admin-card handbook-review-card" data-review-id="${esc(row.id)}"><div class="rule-card-head"><div><span class="badge ${row.status==='new'?'draft':row.status==='implemented'?'active':''}">${esc(statusLabel(row.status))}</span><h3>${esc(row.section_title||row.section_id||'Ukendt afsnit')}</h3></div><small>${row.created_at?new Date(row.created_at).toLocaleString('da-DK'):'—'}</small></div><p><b>Problem:</b> ${esc(row.issue||'—')}</p><p><b>Forslag:</b> ${esc(row.proposal||'—')}</p><details><summary>Begrundelse, fagområde og afsender</summary><p>${esc(row.reasoning||'—')}</p><p class="hint">${esc(row.expertise||'')} · ${esc(row.expert_name||row.client_payload?.expertName||'Ukendt afsender')} ${row.organization||row.client_payload?.organization?'· '+esc(row.organization||row.client_payload?.organization):''}</p></details>${canManage?`<div class="toolbar"><select class="review-status"><option value="new" ${row.status==='new'?'selected':''}>Ny</option><option value="reviewing" ${row.status==='reviewing'?'selected':''}>Under vurdering</option><option value="accepted" ${row.status==='accepted'?'selected':''}>Accepteret</option><option value="rejected" ${row.status==='rejected'?'selected':''}>Afvist</option></select><button class="admin-button secondary save-review-status">Gem status</button><button class="admin-button implement-review">Åbn tekst til indarbejdelse</button><button class="admin-button danger archive-review">Slet fra køen</button></div><div class="review-implementation" hidden><p class="hint">Redigér hele håndbogsafsnittet. Forslaget er indsat nederst som kladde. Først når du gemmer, ændres den centrale håndbog og reviewet markeres som implementeret.</p><textarea class="implementation-body" rows="14"></textarea><label>Notat om gennemførelsen<input class="implementation-note" value="Forslaget er indarbejdet og kontrolleret af ejer."></label><div class="toolbar"><button class="admin-button save-implementation">Gem i håndbogen</button><button class="admin-button secondary cancel-implementation">Annullér</button></div><p class="form-status"></p></div>`:''}</article>`).join(''):reviewError?'<div class="empty">Reviewkøens indhold er ukendt.</div>':'<div class="empty">Reviewkøen er tom.</div>';
 const localCards=localDrafts.length?localDrafts.map(row=>`<article class="admin-card local-handbook-draft" data-local-review-id="${esc(row.id)}"><h3>${esc(row.sectionTitle||row.sectionId)}</h3><p><b>Problem:</b> ${esc(row.issue)}</p><p><b>Forslag:</b> ${esc(row.proposal)}</p><p class="status-warning">Kun gemt på denne enhed: ${esc(row.lastError||'Central lagring mislykkedes.')}</p><div class="toolbar"><button class="admin-button retry-local-review">Send igen til Supabase</button><button class="admin-button danger delete-local-review">Slet lokal kladde</button></div><p class="form-status"></p></article>`).join(''):'<div class="empty">Ingen lokale nødkladder.</div>';
  content.innerHTML=`<article class="admin-card"><span class="eyebrow">Beskyttet projektviden</span><div class="rule-card-head"><div><h2>${esc(book.title||'RavRadar-håndbogen')}</h2><p>Version ${esc(book.handbookVersion||'ukendt')} · ${esc(book.updatedAt||'')}</p></div><div class="toolbar"><button class="admin-button secondary" id="jumpReviewQueue">Forslag (${reviewError?'ukendt':reviewRows.filter(x=>x.status==='new'||x.status==='reviewing').length})</button><button class="admin-button secondary" id="jumpLocalDrafts">Lokale kladder (${localDrafts.length})</button></div></div><div class="status-banner ${canReview?'ok':'warning'}"><strong>${canReview?'Du kan indsende faglige forslag':'Kun læseadgang'}</strong><p>${canReview?'Forslag gemmes centralt og kan straks findes på listen over forslag nederst på denne fane.':'Din konto mangler rettigheden “Indsend faglige rettelser til håndbogen”.'}</p></div>${(book.sections||[]).map(x=>`<section class="handbook-admin-section" data-handbook-section="${esc(x.id)}"><h3>${esc(x.title)}</h3><p>${esc(x.summary||'')}</p><div>${sanitizeTrustedHtml(x.body||'')}</div>${canReview?`<details class="handbook-review-editor"><summary>Foreslå rettelse eller ny viden</summary><form class="inline-handbook-review"><input type="hidden" name="sectionId" value="${esc(x.id)}"><input type="hidden" name="sectionTitle" value="${esc(x.title)}"><label>Type<select name="expertise"><option>Rav og sedimenttransport</option><option>Meteorologi</option><option>Oceanografi</option><option>Kystgeografi</option><option>Data og software</option><option>Andet</option></select></label><label>Hvad er forkert, uklart eller mangler?<textarea name="issue" required rows="4"></textarea></label><label>Foreslået formulering, mekanisme eller regelændring<textarea name="proposal" required rows="6"></textarea></label><label>Faglig begrundelse, observationer og kilder<textarea name="reasoning" required rows="5"></textarea></label><div class="two-col"><label>Navn<input name="expertName"></label><label>Organisation<input name="organization"></label></div><button class="admin-button" type="submit">Gem centralt</button><p class="form-status" role="status"></p></form></details>`:''}</section>`).join('')}</article><section id="handbookReviewQueue"><article class="admin-card"><div class="rule-card-head"><div><span class="eyebrow">Synlig arbejdsproces</span><h2>Indsendte forslag</h2><p>Her findes alle indsendte rettelser. Ejer kan vurdere, afvise eller implementere dem direkte i håndbogen.</p></div><div class="toolbar"><button class="admin-button secondary" id="refreshReviewQueue">Genindlæs</button><button class="admin-button danger" id="clearSystemReviews">Ryd systemtestposter</button></div></div>${reviewError?`<p class="status-bad">Reviewkøen kunne ikke hentes: ${esc(reviewError)}</p>`:''}</article><div class="admin-grid">${reviewCards}</div></section><section id="handbookLocalDrafts"><article class="admin-card"><div class="rule-card-head"><div><span class="eyebrow">Nødmekanisme</span><h2>Lokale nødkladder</h2><p>Disse findes kun i denne browser, indtil de er sendt til Supabase.</p></div>${localDrafts.length?'<button class="admin-button secondary" id="exportLocalDrafts">Eksportér nødkladder</button>':''}</div></article><div class="admin-grid">${localCards}</div></section>`;
  content.insertAdjacentHTML('afterbegin',moduleGuide());bindModuleGuide();
  document.querySelector('#jumpReviewQueue').onclick=()=>document.querySelector('#handbookReviewQueue').scrollIntoView({behavior:'smooth'});
  document.querySelector('#jumpLocalDrafts').onclick=()=>document.querySelector('#handbookLocalDrafts').scrollIntoView({behavior:'smooth'});
  document.querySelector('#refreshReviewQueue').onclick=()=>renderHandbook();
  document.querySelector('#exportLocalDrafts')?.addEventListener('click',()=>{if(keep())exportLocalHandbookDrafts(reviewIdentity);});
  content.querySelectorAll('.inline-handbook-review').forEach(form=>form.onsubmit=async event=>{
   event.preventDefault();
   const button=form.querySelector('button'),status=form.querySelector('.form-status');
   if(!keep()||button.disabled)return;
   const fd=new FormData(form);
   button.disabled=true;status.textContent='Gemmer og læser tilbage fra Supabase…';
   try{
    const result=await submitHandbookReview({handbookVersion:book.handbookVersion,sectionId:fd.get('sectionId'),sectionTitle:fd.get('sectionTitle'),expertise:fd.get('expertise'),issue:fd.get('issue'),proposal:fd.get('proposal'),reasoning:fd.get('reasoning'),expertName:fd.get('expertName'),organization:fd.get('organization')},reviewIdentity);
    if(!keep())return;
    if(result.central){
     status.innerHTML='Gemt centralt og verificeret. <button type="button" class="link-button open-review-after-save">Åbn reviewkøen</button>';
     form.reset();
     status.querySelector('.open-review-after-save').onclick=()=>{if(keep())renderHandbook();};
    }else{
     status.textContent='Central gemning fejlede. En lokal nødkladde til din konto er gemt. '+result.error;
    }
   }catch(error){if(keep())status.textContent=error.message;}
   finally{if(keep())button.disabled=false;}
  });
  content.querySelectorAll('.archive-review').forEach(button=>button.onclick=async()=>{const card=button.closest('[data-review-id]');if(!confirm('Slet denne post fra den normale reviewkø? Auditsporet bevares som soft-delete.'))return;button.disabled=true;try{if(!keep())return;await archiveHandbookReview(card.dataset.reviewId,undefined,{expectedOwner:reviewIdentity});if(keep())await renderHandbook();}catch(error){alert(error.message);button.disabled=false;}});
  document.querySelector('#clearSystemReviews')?.addEventListener('click',async event=>{
   const button=event.currentTarget;
   if(!keep()||button.disabled)return;
   const rows=reviewRows.filter(isHandbookSystemTestReview);
   if(!rows.length){alert('Der er ingen synlige systemtestposter.');return;}
   if(!confirm(`Fjern ${rows.length} automatiske systemtestposter fra reviewkøen? Auditsporet bevares.`))return;
   button.disabled=true;
   let archived=0;
   try{
    for(const row of rows){
     if(!keep())return;
     await archiveHandbookReview(row.id,'Automatisk systemtest ryddet af ejer',{systemTestOnly:true,expectedOwner:reviewIdentity});
     archived++;
    }
   }catch(error){if(keep())alert(`${archived} af ${rows.length} systemtestposter er bekræftet arkiveret. ${error.message}`);}
   finally{if(keep())await renderHandbook();}
  });
  content.querySelectorAll('.save-review-status').forEach(button=>button.onclick=async()=>{const card=button.closest('[data-review-id]'),status=card.querySelector('.review-status').value;button.disabled=true;try{await updateHandbookReview(card.dataset.reviewId,{status,resolution_note:`Status ændret af ejer ${new Date().toISOString()}`});await renderHandbook();}catch(error){alert(error.message);}finally{button.disabled=false;}});
  content.querySelectorAll('.implement-review').forEach(button=>button.onclick=()=>{const card=button.closest('[data-review-id]'),row=reviewRows.find(x=>x.id===card.dataset.reviewId),section=(book.sections||[]).find(x=>x.id===(row?.section_id||row?.client_payload?.sectionId));const panel=card.querySelector('.review-implementation'),textarea=panel.querySelector('.implementation-body');textarea.value=`${section?.body||''}\n\n<h4>Indarbejdet ekspertforslag</h4>\n<p>${esc(row?.proposal||'')}</p>`;panel.hidden=false;button.hidden=true;});
  content.querySelectorAll('.cancel-implementation').forEach(button=>button.onclick=()=>{const panel=button.closest('.review-implementation');panel.hidden=true;panel.closest('.handbook-review-card').querySelector('.implement-review').hidden=false;});
  content.querySelectorAll('.save-implementation').forEach(button=>button.onclick=async()=>{const card=button.closest('[data-review-id]'),row=reviewRows.find(x=>x.id===card.dataset.reviewId),panel=button.closest('.review-implementation'),status=panel.querySelector('.form-status'),sectionId=row?.section_id||row?.client_payload?.sectionId,sections=structuredClone(book.sections||[]),index=sections.findIndex(x=>x.id===sectionId);if(index<0){status.textContent='Afsnittet findes ikke i den aktuelle håndbog.';return;}button.disabled=true;status.textContent='Renser indhold, gemmer central håndbog og verificerer readback…';try{sections[index].body=sanitizeTrustedHtml(panel.querySelector('.implementation-body').value);const nextVersion=`${book.handbookVersion||VERSION}-r${new Date().toISOString().slice(0,10).replaceAll('-','')}`;const updated={...book,sections,handbookVersion:nextVersion,updatedAt:new Date().toISOString(),lastReviewId:row.id};const saved=await saveAdminDocumentNow('handbook',updated);if(!saved.ok)throw saved.error;const readback=await loadAdminDocument('handbook',null);if(readback?.lastReviewId!==row.id)throw new Error('Håndbogsændringen kunne ikke verificeres efter gemning.');await updateHandbookReview(row.id,{status:'implemented',resolution_note:panel.querySelector('.implementation-note').value});await renderHandbook();}catch(error){status.textContent=error.message;}finally{button.disabled=false;}});
  content.querySelectorAll('.retry-local-review').forEach(button=>button.onclick=async()=>{
   if(!keep()||button.disabled)return;
   const card=button.closest('[data-local-review-id]'),status=card.querySelector('.form-status');
   button.disabled=true;status.textContent='Sender og verificerer…';
   try{
    await retryLocalHandbookDraft(card.dataset.localReviewId,reviewIdentity);
    if(keep())await renderHandbook();
   }catch(error){if(keep())status.textContent=error.message;}
   finally{if(keep())button.disabled=false;}
  });
  content.querySelectorAll('.delete-local-review').forEach(button=>button.onclick=()=>{
   if(!keep()||!confirm('Slet denne lokale nødkladde permanent?')||!keep())return;
   const card=button.closest('[data-local-review-id]');
   try{
    deleteLocalHandbookDraft(card.dataset.localReviewId,reviewIdentity);
    renderHandbook();
   }catch(error){card.querySelector('.form-status').textContent=error.message;}
  });
 }catch(error){if(!keep())return;content.innerHTML=`<article class="admin-card status-banner warning"><h2>Håndbogen kunne ikke hentes</h2><p>${esc(error.message)}</p></article>`;}
}
async function renderDocumentation(){
 const documents=[['Håndbog','handbook','Den læsevenlige samlede forklaring'],['Gældende sandhed','current-truth','Det aktuelle styringsgrundlag'],['Implementeringsstatus','implementation-status','Hvad der er færdigt, delvist og planlagt'],['Aktive krav','active-requirements','Bindende krav til kommende arbejde'],['Kendte problemer','known-issues','Åbne og overvågede forhold'],['Masterlog','master-log','Versions- og beslutningshistorik']];
 content.innerHTML=`<article class="admin-card"><span class="eyebrow">Beskyttet projektviden</span><h2>Dokumentationscenter</h2><p>Åbn RavRadars tekniske dokumentation. Systemet kontrollerer automatisk, at den viste tekst er den rigtige version.</p></article><div class="admin-grid">${documents.map(([title,id,description])=>`<article class="admin-card"><h3>${esc(title)}</h3><p>${esc(description)}</p><button class="admin-button open-doc" data-doc-id="${esc(id)}">Åbn</button></article>`).join('')}</div><article id="documentationViewer" class="admin-card" hidden><div class="rule-card-head"><h2 id="documentationViewerTitle"></h2><button class="admin-button secondary" id="closeDocumentationViewer">Luk</button></div><pre id="documentationViewerBody" class="documentation-pre"></pre></article>`;
 content.querySelectorAll('.open-doc').forEach(button=>button.onclick=async()=>{if(button.dataset.docId==='handbook'){state.tab='handbook';document.querySelectorAll('.admin-tabs button').forEach(b=>b.classList.toggle('active',b.dataset.tab==='handbook'));render();return;}const viewer=document.querySelector('#documentationViewer'),body=document.querySelector('#documentationViewerBody');viewer.hidden=false;document.querySelector('#documentationViewerTitle').textContent=button.closest('.admin-card').querySelector('h3').textContent;body.textContent='Henter og verificerer dokument…';try{const bundle=await loadAdminDocument('rdks-documentation-center',null);if(bundle?.schemaVersion!==1||bundle?.sourceVersion!==VERSION||!Array.isArray(bundle?.documents))throw new Error('den beskyttede dokumentpakke har forkert version eller format');const documentEntry=bundle.documents.find(entry=>entry?.id===button.dataset.docId);if(!documentEntry?.content||!documentEntry?.sha256)throw new Error('dokumentet mangler i den beskyttede pakke');if(await sha256Text(documentEntry.content)!==documentEntry.sha256)throw new Error('dokumentets kildehash matcher ikke');body.textContent=documentEntry.content;}catch(error){body.textContent=`Dokumentet kunne ikke verificeres: ${error.message}`;}viewer.scrollIntoView({behavior:'smooth'});});
 document.querySelector('#closeDocumentationViewer').onclick=()=>document.querySelector('#documentationViewer').hidden=true;
}
const OPERATIONS_REPO='jakobjorgensen82-commits/RavRadar';
const OPERATIONS_REPO_ID=1306858343;
const OPERATIONS_WEATHER_WORKFLOW='run-current-weather-once.yml';
const OPERATIONS_WEATHER_START_WORKFLOW='watch-missed-weather-schedule.yml';
const OPERATIONS_BACKUP_WORKFLOW='monitor-trip-storage.yml';
// Twelve external and six native reserve completions can start wrappers daily. Allow four more.
const OPERATIONS_BACKUP_RUN_LIMIT=22;
const OPERATIONS_GITHUB=`https://github.com/${OPERATIONS_REPO}/actions`;
const OPERATIONS_PROVIDER_LINKS=[
 ['GitHub – lager og Actions','https://github.com/settings/billing'],
 ['Cloudflare – Workers, D1 og R2','https://dash.cloudflare.com/'],
 ['Supabase – database og trafik','https://supabase.com/dashboard'],
 ['Resend – mails','https://resend.com/overview'],
 ['cron-job.org – planlagte kald','https://console.cron-job.org/'],
 ['OpenAI – AI-forbrug','https://platform.openai.com/usage'],
];
let disposeAdminOperations=null;
const operationsDate=value=>Number.isFinite(Date.parse(value))
 ? new Date(value).toLocaleString('da-DK',{timeZone:'Europe/Copenhagen',dateStyle:'short',timeStyle:'short'}) : 'Ukendt';
const operationsLink=(href,label)=>`<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
const operationsRunLink=run=>operationsLink(`${OPERATIONS_GITHUB}/runs/${run.id}`,`Kørsel #${run.run_number}`);
const operationsWorkflowLink=(workflow,label)=>operationsLink(`${OPERATIONS_GITHUB}/workflows/${workflow}`,label);

function nextOperationsStart(now,minute){
 const time=new Date(now);
 const slot=new Date(time);
 slot.setUTCHours(Math.floor(time.getUTCHours()/4)*4,minute,0,0);
 if(slot.getTime()<time.getTime())slot.setUTCHours(slot.getUTCHours()+4);
 return `${operationsDate(slot.toISOString())} dansk tid (${slot.toISOString().slice(11,16)} UTC)`;
}

// Only the admin tab calls this public repository metadata API. No GitHub
// credentials, cookies, log downloads or write methods are used.
async function readOperationsGitHub(route,signal){
 const response=await fetch(`https://api.github.com/repos/${OPERATIONS_REPO}/actions/${route}`,{
  method:'GET',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',
  headers:{Accept:'application/vnd.github+json'},signal:AbortSignal.any([signal,AbortSignal.timeout(6000)]),
 });
 if(!response.ok)throw new Error('GitHubs kørselsoplysninger kunne ikke læses.');
 return response.json();
}
async function readOperationsRuns(workflow,read,limit=8){
 const result=await read(`workflows/${workflow}/runs?branch=main&per_page=${limit}`);
 if(!Array.isArray(result?.workflow_runs)||result.workflow_runs.length>limit)throw new Error('Kørselslisten er ukendt.');
 const seen=new Set();
 return result.workflow_runs.map(run=>{
  if(!Number.isSafeInteger(run.id)||run.id<1||seen.has(run.id)||!Number.isSafeInteger(run.run_number)||run.run_number<1
   ||!Number.isSafeInteger(run.run_attempt)||run.run_attempt<1||run.path!==`.github/workflows/${workflow}`
   ||run.head_branch!=='main'||run.repository?.id!==OPERATIONS_REPO_ID||run.head_repository?.id!==OPERATIONS_REPO_ID
   ||!/^[a-f0-9]{40}$/.test(run.head_sha??'')||!Number.isFinite(Date.parse(run.created_at)))throw new Error('Kørselsidentiteten er ukendt.');
  seen.add(run.id);return run;
 }).sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at));
}
async function readOperationsJobs(run,read){
 const result=await read(`runs/${run.id}/attempts/${run.run_attempt}/jobs?per_page=100`);
 if(!Array.isArray(result?.jobs)||result.total_count!==result.jobs.length||result.jobs.length>100
  ||result.jobs.some(job=>job.run_id!==run.id||job.run_attempt!==run.run_attempt||job.head_sha!==run.head_sha))throw new Error('Joboplysningerne er ukendte.');
 return result.jobs;
}
function completedOperationsStep(jobs,jobName,stepName,{jobSucceeded=false}={}){
 const matches=jobs.filter(job=>job.name===jobName);
 if(matches.length!==1||!Array.isArray(matches[0].steps))return null;
 const job=matches[0];
 if(jobSucceeded&&(job.status!=='completed'||job.conclusion!=='success'))return null;
 const steps=job.steps.filter(step=>step.name===stepName);
 if(steps.length!==1||steps[0].status!=='completed'||steps[0].conclusion!=='success'
  ||!Number.isFinite(Date.parse(steps[0].completed_at)))return null;
 return steps[0];
}
const OPERATIONS_FAILURE_PHASES={
 'Update DMI bulk model cache':'Hentning af DMI-data',
 'Fill only exact-hour DMI gaps from Copernicus':'Supplering med Copernicus',
 'Fill only the exact remaining current gaps from Open-Meteo':'Supplering med Open-Meteo',
 'Require successful RAW rotation for this exact target':'Oprydning og kontrol af vejr-cache',
 'Require finalized RAW storage before using newly acquired DMI data':'Gemning af vejrdata',
 'Update central weather cache':'Beregning og samling af prognosen',
 'Audit runtime and collect independent cutover validation failures':'Kontrol af den beregnede prognose',
 'Validate critical production artifact after fresh weather and current provenance':'Kontrol af den færdige vejrpakke',
 'Build lean GitHub Pages artifact':'Bygning af hjemmesidens udgivelsespakke',
 'Upload GitHub Pages artifact':'Overførsel af udgivelsespakken til GitHub Pages',
 'Current-grid pre-Edge - Upload GitHub Pages artifact':'Overførsel af udgivelsespakken til GitHub Pages',
 'Deploy to GitHub Pages':'Offentlig udgivelse på GitHub Pages',
 'Seal exact verified deployment terminal':'Afsluttende kontrol af offentlig levering',
 'Summarize and require the complete normal production path':'Afsluttende kontrol af offentlig levering',
};
function operationsFailurePhases(jobs){
 const phases=new Set();
 for(const job of jobs){
  if(!['failure','timed_out','cancelled'].includes(job.conclusion)||!Array.isArray(job.steps))continue;
  for(const step of job.steps){
   if(['failure','timed_out','cancelled'].includes(step.conclusion)&&Object.hasOwn(OPERATIONS_FAILURE_PHASES,step.name))phases.add(OPERATIONS_FAILURE_PHASES[step.name]);
  }
 }
 return [...phases];
}
async function readOperationsWeather(read){
 const runs=await readOperationsRuns(OPERATIONS_WEATHER_WORKFLOW,read);
 const active=runs.filter(run=>['queued','in_progress','requested','waiting','pending'].includes(run.status));
 const failure=runs.find(run=>run.status==='completed'&&['failure','timed_out','cancelled','action_required','startup_failure','stale'].includes(run.conclusion));
 let weather=null,delivery=null,providerRun=null,failurePhases=[];
 // A green skip or a new publication of already saved weather proves no
 // fresh weather calculation. Read the actual completed job steps instead.
 for(const run of runs.filter(run=>run.status==='completed').slice(0,5)){
  const jobs=await readOperationsJobs(run,read);
  if(failure?.id===run.id)failurePhases=operationsFailurePhases(jobs);
  const productionJob='Build and prepare weather production through reusable workflow / build-and-prepare';
  const computed=completedOperationsStep(jobs,productionJob,'Update central weather cache');
  const delivered=completedOperationsStep(jobs,'Require a verified current-weather deployment',
   'Summarize and require the complete normal production path',{jobSucceeded:true});
  const providerSteps=[['DMI','Update DMI bulk model cache'],['Copernicus','Fill only exact-hour DMI gaps from Copernicus'],['Open-Meteo','Fill only the exact remaining current gaps from Open-Meteo']];
  const providers=providerSteps.flatMap(([label,name])=>{const step=completedOperationsStep(jobs,productionJob,name);return step?[{label,time:step.completed_at}]:[];});
  if(!providerRun&&providers.length)providerRun={run,time:providers.map(item=>item.time).sort().at(-1),providers:providers.map(item=>item.label)};
  if(!weather&&computed)weather={run,time:computed.completed_at,published:Boolean(delivered)};
  if(!delivery&&delivered)delivery={run,time:delivered.completed_at,computed:Boolean(computed)};
  if(weather&&delivery&&providerRun)break;
 }
 return {active,failure,failurePhases,weather,delivery,providerRun,listed:runs.length};
}
function operationsBackupOutcome(jobs,run,jobName,stepName){
 const matches=jobs.filter(job=>job.name===jobName);
 if(matches.length!==1||matches[0].status!=='completed'||!Array.isArray(matches[0].steps))return null;
 const job=matches[0],steps=job.steps.filter(step=>step.name===stepName);
 if(steps.length!==1||steps[0].status!=='completed'||!Number.isFinite(Date.parse(steps[0].completed_at)))return null;
 const step=steps[0];
 const passed=job.conclusion==='success'&&step.conclusion==='success';
 if(!passed&&!['failure','cancelled','timed_out'].includes(step.conclusion))return null;
 return {run,time:step.completed_at,passed};
}
async function readOperationsBackups(read){
 const runs=await readOperationsRuns(OPERATIONS_BACKUP_WORKFLOW,read,OPERATIONS_BACKUP_RUN_LIMIT);
 let d1=null,database=null;
 for(const run of runs.filter(run=>run.status==='completed'&&run.conclusion!=='skipped')){
  const jobs=await readOperationsJobs(run,read);
  d1??=operationsBackupOutcome(jobs,run,'Audit D1 capacity without reading trips',
   'Check D1 capacity and six-day recovery points');
  database??=operationsBackupOutcome(jobs,run,'Check recent database backup confirmation',
   'Require a recent positive backup confirmation from GitHub');
  if(d1&&database)break;
 }
 return {d1,database};
}

function updateOperationsPublicReference(){
 const host=document.querySelector('#operationsPublicReference');
 if(state.tab!=='operations'||!host||host.dataset.operationsManifestChecked==='true'||!currentAdminRead()()||!allowed('full_admin'))return;
 const manifest=state.publicManifest;
 if(state.publicLoadStatus!=='ready'||!manifest?.datasetId||!Number.isFinite(Date.parse(manifest.productionReferenceAt))){
  host.textContent=state.publicLoadStatus==='pending'?'Den offentlige prognose kontrolleres…':'Prognosens tidspunkt kunne ikke bekræftes.';return;
 }
 host.textContent=`Prognosens referencetid ${operationsDate(manifest.productionReferenceAt)} dansk tid. Data dannet ${operationsDate(manifest.generatedAt)}.`;
}
function operationsWeatherHtml(result){
 if(!result)return '<p>GitHubs status er ukendt. Åbn kørselslisten for at undersøge den.</p>';
 const {active,failure,failurePhases,weather,delivery,providerRun,listed}=result;
 return `<h3>Seneste vejrhentning</h3>${providerRun?`<p>${esc(operationsDate(providerRun.time))} · ${operationsRunLink(providerRun.run)} · ${esc(providerRun.providers.join(', '))}. Leverandørtrinnene er gennemført, men nogle værdier kan komme fra den eksisterende vejr-cache.</p>`:'<p>Ingen bekræftede gennemførte leverandørtrin i de læste kørsler.</p>'}
 <h3>Seneste vejrbearbejdning</h3>${weather?`<p>${esc(operationsDate(weather.time))} · ${operationsRunLink(weather.run)} · ${weather.published?'Offentlig levering bekræftet.':'Offentlig levering fra samme kørsel kunne ikke bekræftes.'}</p>`:'<p>Ingen bekræftet vejrbearbejdning i de seneste fem afsluttede kørsler.</p>'}
 <h3>Seneste verificerede udgivelse fra vejrjobbet</h3>${delivery?`<p>${esc(operationsDate(delivery.time))} · ${operationsRunLink(delivery.run)} · ${delivery.computed?'Med vejrbearbejdning.':'Vejrbearbejdning blev ikke bekræftet i denne kørsel.'}</p>`:'<p>Ingen verificeret udgivelse fundet i opslaget.</p>'}
 <h3>Aktive kørsler</h3>${active.length?`<ul>${active.map(run=>`<li>${operationsRunLink(run)} · ${run.status==='in_progress'?'Kører':'Afventer'} · startet/oprettet ${esc(operationsDate(run.created_at))}</li>`).join('')}</ul>`:`<p>Ingen aktive blandt de ${listed} viste kørsler.</p>`}
 <h3>Seneste fejl eller afbrudte kørsel</h3>${failure?`<p>${operationsRunLink(failure)} · ${esc(operationsDate(failure.created_at))} · ${esc(({failure:'Fejl',timed_out:'Tidsgrænse',cancelled:'Annulleret',action_required:'Handling kræves',startup_failure:'Startfejl',stale:'Forældet'})[failure.conclusion])}</p><p>${failurePhases?.length?`Registreret fejl eller afbrydelse under ${esc(failurePhases.join(', '))}. Årsagen kan ses i kørselsloggen.`:'Kørselsstatus alene oplyser ikke, hvilket trin eller hvilken årsag der stoppede kørslen. Åbn kørslen for detaljer.'}</p>`:'<p>Ingen fejl eller afbrudte kørsler blandt de læste kørsler.</p>'}`;
}
function operationsBackupHtml(result,now=Date.now()){
 const checked=record=>record?`<p>${esc(operationsDate(record.time))} · ${operationsRunLink(record.run)}. ${record.passed?'Bestået.':'<strong class="status-bad">Seneste udførte kontrol bestod ikke.</strong>'} ${Math.max(0,Math.floor((now-Date.parse(record.time))/3600000))} timer siden.${now-Date.parse(record.time)>=48*3600000?' Kontrollen er over to døgn gammel.':''}</p>`:'<p>Ukendt. Intet afsluttet kontrolresultat blev fundet blandt op til 22 nylige kørsler.</p>';
 return `<h3>Cloudflare D1</h3>${checked(result?.d1)}<p class="hint">Kontrol af lager og gendannelsespunkter seks døgn tilbage.</p>
 <h3>Supabase-database</h3>${checked(result?.database)}<p class="hint">Kontrol af en nylig positiv backupkvittering. Datoen er tidspunktet for kontrollen.</p>
 <p class="hint">Hvis kontrollen fejlede, er gammel eller står som ukendt, bør du åbne den faktiske kørselslog.</p>`;
}
function operationsUsageUrl(value){
 try{
  const url=new URL(value);
  const hosts=new Set(OPERATIONS_PROVIDER_LINKS.map(([,link])=>new URL(link).hostname));
  if(url.protocol!=='https:'||url.port||url.username||url.password||!hosts.has(url.hostname))return null;
  url.search='';url.hash='';return url.href;
 }catch{return null;}
}
const OPERATIONS_STORAGE_TREND_UNITS={
 'github-cache':'GB','github-pages':'MB','github-pages-artifacts':'MB',
 'cf-d1-storage':'MB','cf-r2-storage':'GB','supabase-database':'GB','supabase-storage':'GB',
};
function operationsStorageTrendHtml(snapshot){
 const days=snapshot.storageTrend;
 if(!Array.isArray(days)||!days.length||days.length>7)return '';
 const latest=Date.parse(snapshot.measuredAt),earliest=new Date(latest).setUTCHours(0,0,0,0)-6*86400000;
 const seen=new Set();
 for(const day of days){
  const timestamp=Date.parse(day?.measuredAt);
  if(!Number.isFinite(timestamp)||timestamp<earliest||timestamp>latest||new Date(timestamp).toISOString()!==day.measuredAt||seen.has(day.measuredAt.slice(0,10))||!Array.isArray(day.items)||day.items.length>7)return '';
  seen.add(day.measuredAt.slice(0,10));
  if(new Set(day.items.map(row=>row?.id)).size!==day.items.length||day.items.some(row=>!Object.hasOwn(OPERATIONS_STORAGE_TREND_UNITS,row?.id)||OPERATIONS_STORAGE_TREND_UNITS[row.id]!==row.unit||!((row.status==='unavailable'&&row.value===null)||(['measured','estimate'].includes(row.status)&&typeof row.value==='number'&&Number.isFinite(row.value)&&row.value>=0))))return '';
 }
 const ordered=[...days].sort((a,b)=>a.measuredAt.localeCompare(b.measuredAt));
 const metrics=snapshot.items.filter(item=>Object.hasOwn(OPERATIONS_STORAGE_TREND_UNITS,item.id)&&ordered.some(day=>day.items.some(row=>row.id===item.id&&row.status!=='unavailable')));
 if(!metrics.length)return '';
 const date=day=>new Date(day.measuredAt).toLocaleDateString('da-DK',{timeZone:'UTC',day:'numeric',month:'numeric'});
 return `<h3>Lagerudvikling – seneste syv døgn</h3><p class="hint">Én seneste måling pr. UTC-dato. Manglende måling vises som —, og skøn er markeret. Tabellen fyldes op ved de daglige målinger.</p><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Lager</th>${ordered.map(day=>`<th>${esc(date(day))}</th>`).join('')}</tr></thead><tbody>${metrics.map(item=>`<tr><td>${esc(item.label)} (${esc(OPERATIONS_STORAGE_TREND_UNITS[item.id])})</td>${ordered.map(day=>{const row=day.items.find(value=>value.id===item.id);return `<td>${!row||row.status==='unavailable'?'—':`${esc(row.value.toLocaleString('da-DK',{maximumFractionDigits:3}))}${row.status==='estimate'?' (skøn)':''}`}</td>`;}).join('')}</tr>`).join('')}</tbody></table></div>`;
}
function operationsNewThresholdsHtml(snapshot){
 const alerts=snapshot.newThresholds;
 if(!Array.isArray(alerts)||alerts.length>snapshot.items.length)return '';
 const labels={1:'80 % eller mere',2:'Grænsen nået',3:'Grænsen overskredet'};
 const items=alerts.flatMap(alert=>{
  const item=snapshot.items.find(row=>row.id===alert?.id);
  if(!item||!Object.hasOwn(labels,alert.level)||item.status==='unavailable'||typeof item.value!=='number'||typeof item.limit!=='number'||item.limit<=0)return [];
  const current=item.value>item.limit?3:item.value===item.limit?2:item.value>=0.8*item.limit?1:0;
  if(current!==alert.level||item.id==='cf-d1-count'&&current<3)return [];
  return [`<li>${esc(item.label)} – ${labels[alert.level]}${item.status==='estimate'?' (skøn)':''}</li>`];
 });
 return items.length?`<h3>Nye forbrugsvarsler ved sidste måling</h3><ul>${items.join('')}</ul><p class="hint">Sammenlignet med den seneste måling. Aktuelle grænser vises stadig i tabellen.</p>`:'';
}
function operationsUsageHtml(row,now=Date.now()){
 const snapshot=row?.payload;
 const measuredAt=Date.parse(snapshot?.measuredAt);
 const validText=value=>typeof value==='string'&&value.length<=300;
 const reading=value=>typeof value==='number'&&Number.isFinite(value)||value===null||validText(value);
 if(snapshot?.schemaVersion!==1||!Number.isFinite(measuredAt)||measuredAt>now
  ||!Array.isArray(snapshot.items)||snapshot.items.length>50||!snapshot.items.length
  ||snapshot.items.some(item=>!validText(item?.id)||!validText(item.label)||!validText(item.unit)||!validText(item.detail)
   ||!reading(item.value)||!reading(item.limit)||!['measured','estimate','unavailable'].includes(item.status))){
  return '<p>Ingen gyldig, privat forbrugsmåling er tilgængelig. Brug leverandørernes dashboards nedenfor.</p>';
 }
 const age=(now-measuredAt)/3600000;
 const statusLabel={measured:'Målt',estimate:'Skøn',unavailable:'Ukendt'};
 const value=(input,unit)=>input===null?'—':`${esc(typeof input==='number'?input.toLocaleString('da-DK',{maximumFractionDigits:3}):input)}${unit?' '+esc(unit):''}`;
 const limitStatus=item=>{
  if(item.status==='unavailable'||typeof item.value!=='number'||typeof item.limit!=='number'||item.limit<=0)return '';
  if(item.id==='cf-d1-count'&&item.value===item.limit)return '<br>Alle planlagte databaser er i brug';
  if(item.value>item.limit)return '<br><strong class="status-bad">Grænsen er overskredet</strong>';
  if(item.value===item.limit)return '<br><strong class="status-warning">Grænsen er nået</strong>';
  if(item.value>=0.8*item.limit)return '<br><strong class="status-warning">Over 80 % af grænsen</strong>';
  return '';
 };
 return `<p>Senest målt ${esc(operationsDate(snapshot.measuredAt))} · ${Math.floor(age)} timer siden.${age>=24?' Tallene er over et døgn gamle.':''}</p>${operationsNewThresholdsHtml(snapshot)}
 <div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Forbrug</th><th>Værdi</th><th>Grænse</th><th>Grundlag</th></tr></thead><tbody>${snapshot.items.map(item=>{
  const url=operationsUsageUrl(item.url);return `<tr><td>${url?operationsLink(url,item.label):esc(item.label)}</td><td>${item.status==='unavailable'?'Ukendt':value(item.value,item.unit)}</td><td>${value(item.limit,item.unit)}</td><td><strong>${statusLabel[item.status]}</strong>${limitStatus(item)}<br>${esc(item.detail)}</td></tr>`;
 }).join('')}</tbody></table></div>${operationsStorageTrendHtml(snapshot)}`;
}
function renderOperations(){
 if(!currentAdminRead()()||!allowed('full_admin'))return;
 content.innerHTML=`<article class="admin-card"><h2>Vejrprognosen</h2><p id="operationsPublicReference">Kontrollerer…</p>
 <p id="operationsSchedule"></p><div class="toolbar"><a class="admin-button" href="${OPERATIONS_GITHUB}/workflows/${OPERATIONS_WEATHER_START_WORKFLOW}" target="_blank" rel="noopener noreferrer">Start manuel vejrhentning</a><button type="button" class="admin-button secondary" id="operationsRefresh">Opdatér status</button></div>
 <p class="hint">Hvis en vejrkørsel allerede er i gang, så vent. Startknappen åbner vejrvagten på GitHub. Tryk Run workflow, behold main, sæt flueben ved Owner only. Start ordinary weather now when production is idle (owner_start_now), og tryk Run workflow. Lad de øvrige felter stå som de er.</p><p id="operationsReadStatus" role="status">Afventer opslag.</p></article>
 <div class="two-col"><article class="admin-card"><h2>Vejrkørsler</h2><div id="operationsWeather">Afventer opslag.</div><p>${operationsWorkflowLink(OPERATIONS_WEATHER_WORKFLOW,'Åbn alle vejrkørsler')} · ${operationsWorkflowLink('deploy-code-only-repair.yml','Åbn rene kodeudgivelser')}</p></article>
 <article class="admin-card"><h2>Backupkontrol</h2><div id="operationsBackups">Afventer opslag.</div><p>${operationsWorkflowLink(OPERATIONS_BACKUP_WORKFLOW,'Åbn de faktiske backupkontroller')}</p></article></div>
 <article class="admin-card"><h2>Forbrug og Free-grænser</h2><div id="operationsUsage">Afventer senest gemte måling.</div><p class="hint">Kontrollér også din abonnementstype hos leverandørerne. Forbrugsgrænser kan ændres.</p><ul>${OPERATIONS_PROVIDER_LINKS.map(([label,href])=>`<li>${operationsLink(href,label)}</li>`).join('')}</ul></article>
 <article class="admin-card"><h2>Hvis noget fejler</h2>
 <details><summary>Vejret starter ikke eller prognosen er gammel</summary><ol><li>Opdatér status på denne side. Kontrollér om en kørsel allerede er i gang.</li><li>Hvis ingen kører, åbn ${operationsWorkflowLink(OPERATIONS_WEATHER_START_WORKFLOW,'vejrvagten')} og kontrollér sidste kald. Se også cron-job.org, hvis det planlagte kald mangler.</li><li>Start én almindelig kørsel med knappen ovenfor. Følg den i GitHub, og kontrollér prognosens nye referencetid.</li></ol></details>
 <details><summary>Vejrkørsel eller udgivelse er fejlet</summary><ol><li>Åbn den fejlede kørsel ovenfor. Klik på det røde job og derefter det fejlede trin.</li><li>Hvis en genoptagelse er aktiv, lad den afslutte. Vent med at starte en ekstra kørsel.</li><li>Opdatér status og sammenlign den offentlige prognosetid. Hvis resultatet stadig mangler, brug driftsvejledningen.</li></ol></details>
 <details><summary>Backup eller forbrug kan ikke bekræftes</summary><ol><li>Åbn den tilhørende backupkørsel eller leverandørens dashboard ovenfor.</li><li>Find datoen for seneste beståede kontrol eller faktiske måling.</li><li>Brug driftsvejledningen, hvis kontrollen ikke består, eller forbruget er tæt på en Free-grænse.</li></ol></details></article>`;
 const button=content.querySelector('#operationsRefresh'),status=content.querySelector('#operationsReadStatus'),publicHost=content.querySelector('#operationsPublicReference');
 const weatherHost=content.querySelector('#operationsWeather'),backupHost=content.querySelector('#operationsBackups'),usageHost=content.querySelector('#operationsUsage'),scheduleHost=content.querySelector('#operationsSchedule');
 const sameAdmin=currentAdminRead();let controller=null;
 const visible=()=>sameAdmin()&&allowed('full_admin')&&state.tab==='operations'&&button.isConnected;
 const updateSchedule=()=>{const now=Date.now();scheduleHost.textContent=`Næste planlagte hovedkald ${nextOperationsStart(now,19)}. Reservekald ${nextOperationsStart(now,39)}. Tidspunkterne er planen. Faktiske starter ses i GitHub.`;};
 updateSchedule();updateOperationsPublicReference();
 if(SITE_TEST_MODE){button.disabled=true;status.textContent='Eksterne statusopslag foretages ved manuel åbning af fanen.';return;}
 const unsubscribe=onAuthChange(()=>{if(!sameAdmin()){controller?.abort();button.disabled=true;weatherHost.textContent='';backupHost.textContent='';usageHost.textContent='';status.textContent='Log ind igen.';}});
 disposeAdminOperations=()=>{controller?.abort();unsubscribe();disposeAdminOperations=null;};
 const refresh=async()=>{
  if(!visible()||button.disabled)return;
  controller?.abort();const request=new AbortController();controller=request;button.disabled=true;updateSchedule();
  status.textContent='Henter GitHubs kørselsstatus og den senest gemte forbrugsmåling…';
  const keep=()=>visible()&&controller===request&&!request.signal.aborted;
  weatherHost.textContent='Henter kørsler…';backupHost.textContent='Henter backupkontroller…';usageHost.textContent='Henter forbrugsmåling…';
  const read=route=>readOperationsGitHub(route,request.signal);
  const results=await Promise.allSettled([readOperationsWeather(read),readOperationsBackups(read),readAdminDocumentNow('operations-usage-status'),loadDataManifest()]);
  if(!keep())return;
  weatherHost.innerHTML=operationsWeatherHtml(results[0].status==='fulfilled'?results[0].value:null);
  backupHost.innerHTML=operationsBackupHtml(results[1].status==='fulfilled'?results[1].value:null);
  usageHost.innerHTML=operationsUsageHtml(results[2].status==='fulfilled'?results[2].value:null);
  publicHost.dataset.operationsManifestChecked='true';
  const manifest=results[3].status==='fulfilled'?results[3].value:null;
  publicHost.textContent=manifest?.datasetId&&Number.isFinite(Date.parse(manifest.productionReferenceAt))
   ? `Prognosens referencetid ${operationsDate(manifest.productionReferenceAt)} dansk tid. Data dannet ${operationsDate(manifest.generatedAt)}. Læst i det offentlige manifest.`
   : 'Det aktuelle offentlige manifest kunne ikke læses. Åbn kortet for at se prognosen.';
  status.textContent=`Opslag afsluttet ${operationsDate(new Date().toISOString())}.${results.some(item=>item.status==='rejected')?' Nogle oplysninger kunne ikke bekræftes.':''}`;
  button.disabled=false;
 };
 button.onclick=refresh;void refresh();
}

function renderSystem(){
 const active=activePublicRavScoreState();
 const modelCard=systemModelReadHtml(active);
 content.innerHTML=`<div class="admin-grid"><article class="admin-card"><h2>Version</h2><div class="metric">${VERSION}</div></article><section id="adminSystemModelRead" class="admin-content">${modelCard}</section></div><article class="admin-card"><h2>Vedligeholdelse</h2><div class="toolbar"><button id="exportDiag" class="admin-button secondary"${active.ok?'':' hidden disabled'}>Eksportér diagnostik</button><button id="clearCaches" class="admin-button danger">Ryd RavRadars browsercache</button><button id="logoutAdmin" class="admin-button secondary">Log ud</button></div><p class="hint">Cacheknappen fjerner kun RavRadars gemte browserfiler. Observationer og ture bevares. Fejlrapporten kan hentes, når den offentlige prognose er bekræftet.</p></article><article class="admin-card"><h2>Sådan ændres RavScore</h2><p>Faglige forslag indsendes under Håndbog. Hvis et forslag skal ændre RavScore, skal beregningen ændres og gennemprøves i programmet, før den bliver offentlig.</p></article>`;
 const viewCurrent=currentAdminRead(),viewEpoch=adminViewEpoch,exportButton=document.querySelector('#exportDiag');
 exportButton?.addEventListener('click',()=>{
  if(!viewCurrent()||state.tab!=='system'||viewEpoch!==adminViewEpoch||!exportButton.isConnected||document.querySelector('#exportDiag')!==exportButton)return;
  const active=activePublicRavScoreState();if(!active.ok)return;
  const publicWaterLevelZones=Object.fromEntries(Object.entries(state.conditions.zones||{}).map(([zoneId,z])=>[zoneId,{zoneName:state.zones.find(f=>f.properties?.id===zoneId)?.properties?.name||zoneId,provider:z.provider??null,currentWaterLevelCm:z.current?.waterLevelCm??null,forecastProvider:z.forecast?.provider??null,forecastValidUntil:z.forecast?.validUntil??null}]));
  download('ravradar-diagnostik.json',{version:VERSION,exportedAt:new Date().toISOString(),publicDatasetGeneratedAt:state.conditions.generatedAt??null,health:state.health,protectedRuntimeSummary:{generatedAt:state.runtime?.generatedAt??null,version:state.runtime?.version??null,componentCoverage:state.runtime?.componentCoverage??null,acquisition:state.runtimeDetails?.acquisition??null,dataQuality:state.runtimeDetails?.dataQuality??null},publicWeatherZoneCount:Object.keys(state.conditions.zones||{}).length,zoneCount:state.zoneRegistry.counts.registered,activeZoneCount:state.zoneRegistry.counts.active,legacyZoneCount:state.zoneRegistry.counts.legacy,scoreProfile:active.value.diagnosticScoreProfile,publicWaterLevelOverview:{description:'Dataminimeret overblik fra den offentlige startpakke. Beskyttede kilde- og driftsdetaljer indgår ikke som offentlige filer.',zones:publicWaterLevelZones}});
 });
 document.querySelector('#clearCaches').onclick=async()=>{if(!confirm('Ryd RavRadars app-caches?'))return;for(const name of await caches.keys())if(name.toLowerCase().startsWith('ravradar'))await caches.delete(name);alert('RavRadar-caches er ryddet.');};
 document.querySelector('#logoutAdmin').onclick=async()=>{await signOut();location.replace('./')};
 mountOwnerNoticeProbe();
 if(!active.ok)rememberCleanBlockedAdminRead('system',document.querySelector('#adminSystemModelRead'));
}

function systemModelReadHtml(active){
 return active.ok
  ? `<article class="admin-card"><h2>Offentlig RavScore-model</h2><div class="metric">20/50/30</div><p class="muted">${esc(active.value.labelDa)} · ${esc(active.value.binding.modelId)} · state ${esc(active.value.binding.stateSchemaVersion)}</p><p class="hint">${esc(active.value.statusDa)} Dette er den beregning, som bruges på den offentlige side.</p></article>`
  : activeModelUnavailableCard(active);
}


let ownerNoticeProbeAttempted=false;
let disposeOwnerNoticeProbe=null;
function mountOwnerNoticeProbe(){
 const project='https://afqhhdrkjfjtpadntdzo.supabase.co';
 const currentOwner=currentAdminRead();
 const sameOwner=()=>currentOwner()&&state.access.profile.role==='owner';
 if(SITE_TEST_MODE||location.origin!=='https://ravradar.dk'||location.pathname!=='/admin.html'
   ||PUBLIC_CONFIG.supabaseUrl!==project||!PUBLIC_CONFIG.supabasePublishableKey||!sameOwner())return;

 content.insertAdjacentHTML('beforeend','<article class="admin-card"><h2>Prøvemail</h2><p>Send en teknisk testmail til den valgte testadresse. Brug knappen, hvis du vil kontrollere, at RavRadars mailafsender tager imod mails.</p><button type="button" class="admin-button secondary" id="sendOwnerNoticeProbe">Send én prøvemail</button><p id="ownerNoticeProbeStatus" role="status">Ingen prøvemail sendt i denne fane endnu.</p></article>');
 const button=content.querySelector('#sendOwnerNoticeProbe');
 const status=content.querySelector('#ownerNoticeProbeStatus');
 const currentView=()=>state.tab==='system'&&button.isConnected&&sameOwner();
 button.disabled=ownerNoticeProbeAttempted;
 if(ownerNoticeProbeAttempted)status.textContent='Prøvemailen er allerede forsøgt i denne fane.';
 const clear=()=>{button.disabled=true;status.textContent='';};
 const unsubscribe=onAuthChange(()=>{if(!sameOwner())clear();});
 disposeOwnerNoticeProbe=()=>{clear();unsubscribe();disposeOwnerNoticeProbe=null;};

 button.onclick=async()=>{
  if(ownerNoticeProbeAttempted||!currentView())return;
  ownerNoticeProbeAttempted=true;
  button.disabled=true;
  status.textContent='Prøvemailen sendes…';
  const unconfirmed='Afsendelsen kunne ikke bekræftes.';
  try{
   const session=await requireFreshSession();
   if(!currentView())return;
   if(!session?.access_token||session.user?.id!==currentSession()?.user?.id){
    status.textContent=unconfirmed;
    return;
   }
   const response=await fetch(project+'/functions/v1/inactivity-notice-owner-probe',{
    method:'POST',redirect:'error',credentials:'omit',cache:'no-store',
    referrerPolicy:'no-referrer',signal:AbortSignal.timeout(25_000),
    headers:{apikey:PUBLIC_CONFIG.supabasePublishableKey,authorization:'Bearer '+session.access_token},
   });
   if(response.status!==200||!currentView()){
    void response.body?.cancel().catch(()=>{});
    if(currentView())status.textContent=unconfirmed;
    return;
   }
   const receipt=await response.json();
   if(!currentView())return;
   const accepted=receipt?.state==='accepted'&&typeof receipt.providerId==='string'
    &&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(receipt.providerId)
    &&Object.keys(receipt).sort().join(',')==='providerId,state';
   status.textContent=accepted
    ? 'Prøvemailen er accepteret til afsendelse. Kvittering '+receipt.providerId+'.'
    : unconfirmed;
  }catch{if(currentView())status.textContent=unconfirmed;}
 };
}

function defaultVisitorPeriod(){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Copenhagen',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
 const part=type=>parts.find(value=>value.type===type).value;
 const to=part('year')+'-'+part('month')+'-'+part('day'),from=new Date(to+'T00:00:00.000Z');
 from.setUTCDate(from.getUTCDate()-29);
 return{from:from.toISOString().slice(0,10),to};
}
function renderVisitors(){
 const period=defaultVisitorPeriod();
 content.innerHTML=`<article class="admin-card"><div class="section-head"><div><h2>Privat besøgsstatistik</h2><p class="muted">Kun samlede dagstal. Ingen IP-adresser, præcis placering, browserfingeraftryk eller personprofiler.</p></div></div><form id="visitorPeriod" class="toolbar"><label>Fra <input type="date" name="from" value="${period.from}" required></label><label>Til <input type="date" name="to" value="${period.to}" required></label><button class="admin-button">Vis periode</button></form></article><div id="visitorReport"><article class="admin-card"><p>Henter besøgstal…</p></article></div>`;
 const form=document.querySelector('#visitorPeriod');
 const box=document.querySelector('#visitorReport');
 let requestNumber=0;
 const formatCount=value=>value.toLocaleString('da-DK');
 const load=async()=>{
  const request=++requestNumber;
  box.innerHTML='<article class="admin-card"><p>Henter besøgstal…</p></article>';
  try{
   const report=await loadVisitorReport(form.elements.from.value,form.elements.to.value);
   if(request!==requestNumber)return;
   const rows=report.days.map(row=>`<tr><td>${new Date(`${row.day}T12:00:00`).toLocaleDateString('da-DK')}</td><td>${formatCount(row.pageViews)}</td><td>${formatCount(row.browserVisits)}</td></tr>`).join('');
   box.innerHTML=`<h2>Besøg i den valgte periode</h2><div class="admin-grid">
    <article class="admin-card"><h3>Sidevisninger</h3><div class="metric">${formatCount(report.pageViews)}</div><p class="muted">Alle indlæsninger i perioden</p></article>
    <article class="admin-card"><h3>Browserbesøg</h3><div class="metric">${formatCount(report.browserVisits)}</div><p class="muted">Første åbning pr. browserfane og dag. Samme person kan tælle flere gange.</p></article>
   </div><article class="admin-card"><h3>Dag for dag</h3><div class="admin-table-wrap"><table class="admin-table"><thead><tr><th>Dato</th><th>Sidevisninger</th><th>Browserbesøg</th></tr></thead><tbody>${rows||'<tr><td colspan="3">Ingen registrerede besøg i perioden.</td></tr>'}</tbody></table></div></article>
   <article class="admin-card"><h2>Konti på RavRadar</h2><div class="metric">${formatCount(report.registeredAccounts)}</div><p class="muted">Registrerede konti i alt. ${formatCount(report.activeAccounts)} er aktive. Datofilteret gælder besøgstallene.</p></article>`;
  }catch(error){
   if(request!==requestNumber)return;
   box.innerHTML=`<article class="admin-card"><p class="status-bad"><b>Besøgstallene kunne ikke hentes.</b></p><p>${esc(error.message)}</p></article>`;
  }
 };
 form.addEventListener('submit',event=>{event.preventDefault();load();});load();
}

function renderHistory(){
 const active=activePublicRavScoreState();
 if(!active.ok){content.innerHTML=activeModelUnavailableCard(active,{title:'Historisk analyse afventer vejrdata'});rememberCleanBlockedAdminRead('history');return;}
 const zones=state.zones.map(z=>z.properties).sort((a,b)=>(a.name||'').localeCompare(b.name||'','da'));
 const eligibilityText=active.value.observationCalibrationEligible
  ? `Ture med en gemt, egnet prognose fra ${esc(active.value.labelDa)} kan indgå i fundandel og gennemsnit.`
  : `Den aktuelle modelkontrol tillader endnu ikke, at turene bruges til at beregne fundandel og gennemsnit. Ture vises stadig i listen.`;
 content.innerHTML=`<article class="admin-card"><h2>Historisk analyse</h2><p class="muted">Visningen omfatter kun ture gemt i denne browser. ${eligibilityText} Den fulde liste viser også tidligere og manuelle ture.</p><div class="toolbar"><label>Dato <input id="historyDate" type="date"></label><select id="historyZone"><option value="">Alle zoner</option>${zones.map(z=>`<option value="${esc(z.id)}">${esc(z.name)}</option>`).join('')}</select><select id="historyResult"><option value="">Alle resultater</option><option value="none">Intet fund</option><option value="small">Små stykker</option><option value="medium">Noget rav</option><option value="good">Godt fund</option></select><button id="clearHistory" class="admin-button secondary">Ryd filtre</button></div></article><div id="historyOutput"></div>`;
 const draw=()=>{const summary=historicalSummary({date:document.querySelector('#historyDate').value||null,zoneId:document.querySelector('#historyZone').value||null,result:document.querySelector('#historyResult').value||null},active.value.binding,{allowCalibration:active.value.observationCalibrationEligible}),visibleRows=summary.allRows.map(row=>activeAdminObservationDto(row,active.value)),bindingLabel=status=>({'current-eligible':'Egnet til analyse','current-ineligible':'Gemt prognose · ikke egnet til analyse','historical-model-bound':'Tidligere model · historik',unbound:'Ingen gemt modelprognose'})[status]||'Kun historik';document.querySelector('#historyOutput').innerHTML=`<div class="admin-grid"><article class="admin-card"><h3>Ture med egnet prognose</h3><div class="metric">${summary.count}</div><p class="muted">${summary.excludedCount} øvrige ture er bevaret uden for beregningen</p></article><article class="admin-card"><h3>Fund</h3><div class="metric">${summary.finds}</div></article><article class="admin-card"><h3>Andel ture med fund</h3><div class="metric">${summary.successRate==null?'Ingen data':Math.round(summary.successRate*100)+'%'}</div></article><article class="admin-card"><h3>Gns. RavScore</h3><div class="metric">${summary.averages.ravScore??'Ingen data'}</div></article></div><article class="admin-card admin-table-wrap"><table class="admin-table"><thead><tr><th>Dato</th><th>Zone</th><th>Resultat</th><th>RavScore</th><th>Vandstand</th><th>Vind</th><th>Bølger</th><th>Modelbinding</th></tr></thead><tbody>${visibleRows.map(r=>`<tr><td>${esc(String(r.observed_at||'').slice(0,10))}</td><td>${esc(r.zone_name||r.actual_zone_id||'–')}</td><td>${esc(r.result||'–')}</td><td>${esc(r.rav_score??'–')}</td><td>${esc(r.water_level_cm??'–')} cm</td><td>${esc(r.wind_speed_mps??'–')} m/s</td><td>${esc(r.wave_height_m??'–')} m</td><td>${esc(bindingLabel(r.calibration_binding_status))}</td></tr>`).join('')||'<tr><td colspan="8">Ingen ture matcher filtrene.</td></tr>'}</tbody></table></article>`};
 ['historyDate','historyZone','historyResult'].forEach(id=>document.querySelector('#'+id).onchange=draw);document.querySelector('#clearHistory').onclick=()=>{document.querySelector('#historyDate').value='';document.querySelector('#historyZone').value='';document.querySelector('#historyResult').value='';draw()};draw();
}
function renderLearning(){
 const active=activePublicRavScoreState();
 content.innerHTML='<section id="adminLearningModelRead" class="admin-content">'+learningModelReadHtml(active)+'</section>';
 if(!active.ok)rememberCleanBlockedAdminRead('learning',document.querySelector('#adminLearningModelRead'));
}

function learningModelReadHtml(active){
 const analysis=analyzeObservations();
 if(!active.ok)return activeModelUnavailableCard(active,{title:'Kalibreringsgrundlag blokeret'});
 const effortShare=analysis.sampleSize?Math.round((analysis.effortCount/analysis.sampleSize)*100):0;
 const snapshotShare=analysis.sampleSize?Math.round((analysis.snapshotLinkCount/analysis.sampleSize)*100):0;
 const calibrationNotice=active.value.observationCalibrationEligible
  ? 'Datagrundlaget skal være stort og varieret nok, før det kan bruges til at vurdere modellen.'
  : 'Den aktuelle modelkontrol tillader endnu ikke brug af turene til kalibrering.';
 return `<div class="admin-grid"><article class="admin-card"><h2>Ture i lokalt datagrundlag</h2><div class="metric">${analysis.sampleSize||0}</div><p class="muted">Kun ture i denne browser med de nødvendige oplysninger og en egnet gemt prognose. Samlet turtal findes i Overblik.</p></article><article class="admin-card"><h2>Dækkede zoner</h2><div class="metric">${analysis.zoneCount||0}</div><p class="muted">Antal forskellige zoner med egnede ture.</p></article><article class="admin-card"><h2>Reelle nul-fund</h2><div class="metric">${analysis.noFindCount||0}</div><p class="muted">Ture uden fund med registreret søgeindsats.</p></article></div><article class="admin-card"><h2>Kan data bruges til scorekalibrering?</h2><p><strong>Ikke endnu.</strong> Aktiv offentlig model: ${esc(active.value.labelDa)}. Siden ændrer aldrig den aktive model eller den offentlige RavScore. ${esc(calibrationNotice)}</p>${analysis.sampleSize?`<ul><li>${effortShare}% af turene har registreret søgetid.</li><li>${snapshotShare}% har en reference til det gemte vejrbillede.</li><li>${analysis.modes?.beach||0} strandture og ${analysis.modes?.waders||0} wadersture indgår.</li></ul>`:'<p>Ingen ture i denne browser opfylder analysekravene endnu. Derfor er der ingen procentsatser at beregne. Se den private månedsrapport nedenfor for de samlede egnede indberetninger.</p>'}<p class="hint">En senere scoreændring kræver mange ture fra forskellige steder og forhold, en faglig vurdering og kontrol af den nye beregning på andre ture. Det kræver en programopdatering.</p></article>`;
}

const saveBadge=document.createElement('div');
saveBadge.className='admin-save-status';
saveBadge.textContent=centralAdminStorageEnabled()?'Supabase tilsluttet · central lagring klar':'Kun lokal kladde – Supabase-login mangler';
document.body.appendChild(saveBadge);
onAdminSaveStatus(status=>{
  saveBadge.className=`admin-save-status ${status.state}`;
  saveBadge.textContent=status.state==='saving'?'Gemmer…':status.state==='saved'?`Gemt centralt ${status.at?new Date(status.at).toLocaleTimeString('da-DK',{hour:'2-digit',minute:'2-digit'}):''}`:`Kun lokal kladde${status.error?' · '+status.error:''}`;
});
window.addEventListener('beforeunload',e=>{if(saveBadge.classList.contains('saving')){e.preventDefault();e.returnValue='';}});

const adminSessionIdentity = authIdentityEpoch();
onAuthChange(() => {
  if (authIdentityEpoch() === adminSessionIdentity) return;
  state.access = null;
  content.replaceChildren();
  document.body.classList.remove('admin-unlocked');
  document.body.classList.add('admin-locked');
  location.replace('./');
});
boot();
