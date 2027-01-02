import { requireExactZone, visibleZonePreview } from './js/services/zone-hour-preview.js?v=4.0.606&map=plain-map-v3-20261104';
import { sameRavScoreModelBinding } from './js/core/ravscore-public-runtime-contract.js?v=4.0.606';
import { exceptionalScoreMark, scoreRating } from "./js/core/score-presentation.js?v=4.0.606";
import { loadConditions, loadConditionDetails, mergeConditionDetails, loadZones, loadInitialDataManifest, mapForecastTimeline, loadMapForecastHour, loadPublicLandingView, publicLandingTimeline, loadPublicLandingForecastHour, refreshPublicLandingRuntime, publicTripHourEvidence } from "./js/services/data-service.js?v=4.0.606&ui=forecast-share-20261024&share=custom-domain-20261102&transport=public-json-bridge-20261103&map=plain-map-v3-20261104&trip-hour=20261129&landing=parallel-20261214&first-read=20261215";
import { createMapForecastController, exactMapZoneScore, mapCoastalPartsForDisplay } from './js/services/map-forecast-view.js?v=4.0.606';
import { bindMapTimeline, mapTimelineDate } from './js/ui/map-timeline.js?v=4.0.606&ui=timeline-days-20261018';
import { readForecastShare } from './js/services/forecast-share-contract.js?v=4.0.606&ui=forecast-share-20261024&share=custom-domain-20261102';
import { mountForecastShareControl, openForecastShareSelection } from './js/ui/forecast-share.js?v=4.0.606&ui=forecast-share-20261024&share=custom-domain-20261102&linked-days=20261220';
import { submitTripEvidenceObservation, syncPendingObservations } from "./js/services/observation-service.js?v=4.0.606&trip-owner=20261129&trip-forecast=20261129&own-trip-export=20261203&trip-midpoint=20270101";
import { authIdentityEpoch, consumeAuthCallback, currentSession, onAuthChange } from "./js/services/auth-service.js?v=4.0.606&auth-tabs=20261129";
import { createMap, installFlowArrows, refreshZoneStyles, renderZones } from "./js/map/map-view.js?v=4.0.606&arrow-boundary=20261215-coast";
import { projectPublicCoastlines } from "./js/map/public-coast-projection.js?v=4.0.606";
import { bindZoneInfoInteractions, showZoneInfo, showZoneMapPreview } from "./js/ui/info-panel.js?v=4.0.606&ui=zone-panels-20261027&map=plain-map-v3-20261104&water-level-card=20261128&top20-zone-day=20261201&linked-days=20261220&water-zone-scope=20270102";
import { openAccountDialog } from "./js/ui/account-panel.js?v=4.0.606&ui=account-20261006&trip-test=20261125&trip-hour=20261129&trip-owner=20261129&trip-forecast=20261129&trip-statistics-confirmation=20261201&own-trip-export=20261203&account-auth-submit=20261203&account-privacy=20261218&trip-midpoint=20270101";
import { openDeveloperDialog } from "./js/ui/developer-panel.js?v=4.0.606&trip-owner=20261129&trip-forecast=20261129&own-trip-export=20261203&trip-midpoint=20270101";
import { askRavRadar, quickQuestions, ravQuestionNeedsConditionDetails, classifyRavQuestion, assistantTopicForQuestion, assistantLocalFollowupAnswer, assistantPublicFollowupQuestion } from "./js/services/rav-assistant.js?v=4.0.606&locale=topic-tab-raman-20261127";
import { publicRavAssistantHelp, publicRavAssistantFindTopic, publicRavAssistantFindFollowup, publicRavAssistantDaylightFollowup, publicRavAssistantEquipmentFollowup } from "./js/services/rav-assistant-public-help.js?v=4.0.606&ui=public-help-20261127-beach-signs&followup=daylight-20261122&locale=topic-tab-raman-20261127";
import { formatDateTime, formatNumber, getLanguage, getLocale, t, setLanguage, applyDocumentTranslations, registerI18nMessages } from "./js/i18n.js?v=4.0.606";
import { buildLocalZoneScore, isCurrentForecastHour, selectLocalBestForDay } from "./js/core/local-zone-score.js?v=4.0.606";
import { addNationalRanking, compareNationalRankingRows } from "./js/core/zone-ranking.js?v=4.0.606";
import { createPublicTripEvidenceRuntime } from './js/services/trip-evidence-runtime.js?v=4.0.606&trip-test=20261125&trip-hour=20261129&trip-owner=20261129&trip-forecast=20261129&own-trip-export=20261203&trip-feedback=20261204&trip-draft=20261216&trip-midpoint=20270101';
import { createPublicPageResumeHandler } from './js/core/public-page-resume.js?v=4.0.606';
import { forecastDateKeyInTimeZone, visibleForecastDays } from './js/core/forecast-calendar.js?v=4.0.606';
import { assertRavScoreModelBinding } from './js/core/ravscore-model-contract.js?v=4.0.606';

registerI18nMessages({
  da: {
    'trip.status.submitted': 'Tak. RavRadar har modtaget turen.',
    'trip.status.anonymous-draft': 'Der er en uafsluttet ravtur, som blev startet uden login. Log ud for at færdiggøre eller kassere den.',
    'trip.status.other-account-draft': 'Der er en uafsluttet ravtur i denne browser. Skift tilbage til den konto, der startede den, eller indberet din nye tur manuelt under Konto.',
    'trip.status.unknown-owner-draft': 'Der er en gammel turkladde med ukendt ejer i denne browser. Du kan indberette din nye tur manuelt under Konto.'
  },
  de: {
    'trip.status.submitted': 'Danke. RavRadar hat die Tour erhalten.',
    'trip.status.anonymous-draft': 'Eine Bernsteintour wurde ohne Anmeldung begonnen. Melde dich ab, um sie abzuschließen oder zu verwerfen.',
    'trip.status.other-account-draft': 'In diesem Browser gibt es eine offene Bernsteintour. Wechsle zurück zu dem Konto, mit dem sie begonnen wurde, oder trage deine neue Tour manuell unter „Konto“ ein.',
    'trip.status.unknown-owner-draft': 'In diesem Browser gibt es einen älteren Tourentwurf, der keinem Konto zugeordnet ist. Du kannst deine neue Tour manuell unter „Konto“ eintragen.'
  },
  en: {
    'trip.status.submitted': 'Thank you. RavRadar has received your trip.',
    'trip.status.anonymous-draft': 'A trip was started while signed out. Sign out to finish or discard it.',
    'trip.status.other-account-draft': 'There is an unfinished trip in this browser. Switch back to the account that started it, or report your new trip manually under Account.',
    'trip.status.unknown-owner-draft': 'There is an older trip draft with no known owner in this browser. You can report your new trip manually under Account.'
  }
});

const incomingForecastShare=readForecastShare(location.href);
if(incomingForecastShare.status==='valid'){
  setLanguage(incomingForecastShare.selection.language);applyDocumentTranslations();
}
const state = { mode:"waders", selectedZone:null, selectedZoneForecastDate:null, zoneLayer:null, zones:null, conditions:{ available:false,zones:{} }, flowArrows:null, currentScores:new Map(), forecastGroups:new Map(), forecastRenderId:0 };
const RUNTIME_SNAPSHOT_TEXT = Object.freeze({
  da:Object.freeze({
    ageUnknown:'Prognose for {time}.',
    mapForecast:'Kortet viser {time}. Prognosen blev lavet {created}.',
    ranking:'Viser senest verificerede scorer fra {time}. Det er ikke den aktuelle time.',
    forecast:'Viser kun fremtidige prognoser fra den senest verificerede pakke.',
    data:'Midlertidig begrænset visning: Vi viser senest kontrollerede score og vejr fra {time}. Detaljer for de enkelte kyststrækninger vises igen efter næste vejr-opdatering.',
    trip:'En ravtur kan ikke startes fra den ældre nødvisning. Vent på næste vejr-opdatering.',
  }),
  de:Object.freeze({
    ageUnknown:'Prognose für {time}.',
    mapForecast:'Kartenzeit: {time}. Vorhersage erstellt am {created}.',
    ranking:'Zuletzt verifizierte RavScores von {time}. Dies ist nicht die aktuelle Stunde.',
    forecast:'Es werden nur zukünftige Prognosen aus dem zuletzt verifizierten Paket angezeigt.',
    data:'Vorübergehend eingeschränkte Ansicht: Wir zeigen den zuletzt geprüften Score und das Wetter von {time}. Details zu einzelnen Küstenabschnitten erscheinen nach der nächsten Wetteraktualisierung wieder.',
    trip:'Eine Bernsteintour kann nicht aus der älteren Notansicht gestartet werden. Warte auf die nächste Wetteraktualisierung.',
  }),
  en:Object.freeze({
    ageUnknown:'Forecast for {time}.',
    mapForecast:'Map forecast for {time}. Forecast generated on {created}.',
    ranking:'Showing the latest verified RavScores from {time}. This is not the current hour.',
    forecast:'Only future forecasts from the latest verified package are shown.',
    data:'Temporarily limited view: We are showing the latest checked score and weather from {time}. Details for individual stretches of coast will return after the next weather update.',
    trip:'An amber trip cannot start from the older emergency view. Wait for the next weather update.',
  }),
});
function runtimeSnapshotText(key,values={}){
  const template=(RUNTIME_SNAPSHOT_TEXT[getLanguage()]||RUNTIME_SNAPSHOT_TEXT.da)[key]||'';
  return template.replace(/\{(\w+)\}/g,(_,name)=>values[name]??`{${name}}`);
}
const hasNumber = value => value !== null
  && value !== undefined
  && value !== ''
  && typeof value !== 'boolean'
  && Number.isFinite(Number(value));
const map = createMap("map");
performance.mark?.('ravradar:map-shell-ready');
const infoPanel = document.querySelector("#infoPanel"), dataStatus = document.querySelector("#dataStatus"), ranking = document.querySelector("#ranking");
const nationalForecast = document.querySelector("#nationalForecastContent");
const tripButton = document.querySelector("#tripButton");
const tripStatus = document.querySelector("#tripStatus");
let conditionDetailsPromise=null,conditionRuntimePromise=null,conditionRuntimeTimer=null,activeManifest;
let runtimeGeneration=0;
let activeLandingView=null,fullEvidencePending=null;
const pendingZoneDetails=new Map();
let compactZoneDetail=null,compactZoneFailure=null;
let coreViewReady=false,conditionDetailsReady=false;
let completeInitialDataReady;
const initialDataReady=new Promise(resolve=>{completeInitialDataReady=resolve;});
let selectedZonePartsVisible=false;
const mapScores=new Map();
const mapForecast=createMapForecastController({
  loadHour:time=>activeLandingView
    ?loadPublicLandingForecastHour({manifest:activeManifest,view:activeLandingView,time})
    :loadMapForecastHour({manifest:activeManifest,conditions:state.conditions,time}),
  onCommit:handleMapForecastCommit,
});
let forecastShareControlCleanup=()=>{},forecastShareUserIntent=0;
function noteForecastShareUserIntent(){forecastShareUserIntent++;}
const mapTimelineHost=document.querySelector('#mapTimeline');
for(const event of ['click','input','change'])mapTimelineHost?.addEventListener(event,noteForecastShareUserIntent,true);
const mapTimelineUi=bindMapTimeline(mapTimelineHost,mapForecast);
function showForecastShareNotice(message){
  let notice=document.querySelector('#forecastShareNotice');
  if(!notice&&message){
    notice=document.createElement('p');notice.id='forecastShareNotice';notice.className='notice';
    notice.setAttribute('role','status');document.querySelector('#mapTimeline')?.insertAdjacentElement('afterend',notice);
  }
  if(notice){notice.textContent=message;notice.hidden=!message;}
}
function handleMapForecastCommit(frame){
  mapScores.clear();
  if(!coreViewReady)return;
  refreshMapDisplay();
  updatePublicDataStatus(state.conditions);
  if(frame&&state.selectedZone)void ensureConditionDetails().catch(error=>console.warn('Zonens prognose kunne ikke hentes',error));
}
function mapFrame(){const frame=mapForecast.committed;return frame?.isNow===false?frame:null;}
function panelFrame(){return mapFrame()||(activeLandingView?{time:activeLandingView.time,compact:activeLandingView.compact}:null);}
function mapConditions(){return mapFrame()?.conditions||(activeLandingView?{zones:activeLandingView.arrowZones}:state.conditions);}
const liveCoastalPartsForMap=()=>activeLandingView?.arrows||state.conditions.coastalParts||null;
function coastalPartsForMap(){return mapCoastalPartsForDisplay(mapFrame(),liveCoastalPartsForMap());}
const currentArrowCoastForMap = () => activeLandingView ? activeManifest?.detailDelivery?.currentArrowCoast : null;
function mapScoreFor(zone){
  const frame=panelFrame();if(!frame)return currentScoreFor(zone);
  if(frame.compact)return frame.compact.zones[zone.id]?.[state.mode]??{available:false,score:null,level:"unavailable",time:frame.time};
  const key=state.mode+':'+zone.id;
  if(!mapScores.has(key))mapScores.set(key,exactMapZoneScore({conditions:frame.conditions,time:frame.time,zoneId:zone.id,mode:state.mode})
    ||{available:false,score:null,level:'unavailable',time:frame.time});
  return mapScores.get(key);
}
function compactZoneFor(frame,zoneId){
  if(!frame?.compact||compactZoneDetail?.runtimeGeneration!==runtimeGeneration
    ||compactZoneDetail.zoneId!==zoneId)return null;
  const details=compactZoneDetail.details;
  try{requireExactZone({frame:frame.compact,zoneId},details,sameRavScoreModelBinding);}
  catch{return null;}
  return details;
}
function mapDisplayFor(zone){
  const frame=panelFrame();if(!frame)return currentDisplayFor(zone);
  const details=frame.compact?compactZoneFor(frame,zone.id):null;
  if(frame.compact&&!details){
    const preview=visibleZonePreview(frame.compact,{zoneId:zone.id,mode:state.mode});
    return{result:preview.result,weather:preview.weather,context:preview.displayContext,pending:true};
  }
  const result=details
    ?exactMapZoneScore({conditions:{mapForecastTime:frame.time,coastalParts:details.coastalParts},time:frame.time,zoneId:zone.id,mode:state.mode})
    :mapScoreFor(zone);
  const weather=result.localWeather||{time:frame.time};
  return{result,weather,context:{scope:result.available?(result.localWeather?'local':'local-weather-missing'):'local-unavailable',
    partId:result.localPartId,partName:result.localPartName,time:frame.time}};
}
function flowForecastForMap(){
  const frame=mapFrame();
  if(frame)return {time:frame.time,mode:state.mode};
  const landingTime=activeLandingView?.time;
  if(!landingTime||landingTime===activeManifest?.productionReferenceAt)return null;
  return {time:landingTime,mode:state.mode};
}
function activeMapTimeline(){
  return activeLandingView
    ?publicLandingTimeline({manifest:activeManifest,view:activeLandingView})
    :mapForecastTimeline({manifest:activeManifest,conditions:state.conditions});
}
function configureMapTimeline(){
  try{
    const timeline=activeMapTimeline();
    const liveTime=activeLandingView?.time||state.conditions.publicRuntimeAvailability?.selectedReferenceAt;
    mapForecast.configure({...timeline,live:liveTime===timeline.liveTime
      ?(activeLandingView?{time:liveTime}:{time:liveTime,conditions:state.conditions}):null});
  }catch{mapForecast.configure();}
}
function refreshMapDisplay(){
  if(!state.zoneLayer||!state.zones)return;
  mapScores.clear();
  refreshZoneStyles(state.zoneLayer,id=>mapScoreFor(state.zones.features.find(item=>item.properties.id===id).properties));
  state.flowArrows?.refresh?.();
  renderSelectedZone();
  if(selectedZonePartsVisible)showSelectedZoneParts({preserveView:true,scroll:false});
}
let publicTripEvidenceRuntime=null;
let tripFeedback = null;
let tripActionPending = false;
const assistantDialog=document.querySelector("#assistantDialog"), accountDialog=document.querySelector("#accountDialog"), developerDialog=document.querySelector("#developerDialog"), pinDialog=document.querySelector("#pinDialog");

function emergencySnapshotReferenceAt(){
  return state.conditions?.emergencyDetailsDeferred
    ? state.conditions.productionReferenceAt||state.conditions.generatedAt||null
    : null;
}
function zoneCondition(zone) { return state.conditions.zones?.[zone?.id] || {}; }
function localZoneScore(zone,time=null){
  const zoneReferenceAt=state.conditions.coastalParts?.zones?.[zone?.id]?.currentReferenceAt;
  const referenceAt=time||zoneReferenceAt||state.conditions.productionReferenceAt||state.conditions.generatedAt;
  return buildLocalZoneScore({coastalParts:state.conditions.coastalParts,zoneId:zone?.id,mode:state.mode,time:referenceAt});
}
function currentDisplayFor(zone){
  const condition=zoneCondition(zone),base=currentScoreFor(zone);
  if(base?.localPart){
    const hasWeather=Boolean(base.localWeather);
    const weather=hasWeather?{...base.localWeather,time:base.time}:{time:base.time};
    return {result:base,weather,context:{scope:hasWeather?'local':'local-weather-missing',partId:base.localPartId,partName:base.localPartName,time:base.time}};
  }
  if(!base?.available){
    return {result:base,weather:{time:base?.time||null},context:{scope:'local-unavailable',time:base?.time||null}};
  }
  const weather=condition.current||{};
  return {result:base,weather,context:{scope:'local-weather-missing',time:weather.time||null}};
}
function resultFor(zone) { return currentDisplayFor(zone).result; }
function scoreQualityMarker(result) {
  const bounds=result?.scoreBounds;
  const range=result?.scoreQuality==='HISTORY_INCOMPLETE'
    && Number.isFinite(bounds?.lower)&&Number.isFinite(bounds?.upper)
    && Number.isFinite(bounds?.modelUncertaintyPoints)
    && bounds.upper>bounds.lower
    ? ' · '+t('score.historyIncomplete.compactRange',{
      lower:bounds.lower,upper:bounds.upper,
    })
    : '';
  return result?.scoreQuality === 'HISTORY_INCOMPLETE'
    ? '<small class="score-quality-inline" title="' + t('score.historyIncomplete.body') + '">'
      + t('score.historyIncomplete.short') + range + '</small>'
    : '';
}
function currentScoreFor(zone){const key=`${state.mode}:${zone.id}`;if(!state.currentScores.has(key)){const local=localZoneScore(zone,emergencySnapshotReferenceAt());const result=local||{available:false,score:null,level:'unavailable',label:'RavScore midlertidigt utilgængelig',reasons:['RavScore-data mangler for zonen lige nu.']};state.currentScores.set(key,result);}return state.currentScores.get(key);}
function nationalRankingRow(row){return addNationalRanking(row,state.zones?.coastalParts?.zones?.[row.zone?.id]);}
function selectedFeature() { return state.zones?.features.find(item=>item.properties.id===state.selectedZone?.id); }
function showSelectedZoneParts({preserveView=false,scroll=true}={}) {
  if(!state.selectedZone)return;
  const frame=panelFrame();
  const display=frame?.compact?mapDisplayFor(state.selectedZone):null;
  if(display?.pending){state.zoneLayer?.clearLocalParts?.();return;}
  const result=display?.result??mapScoreFor(state.selectedZone);
  const parts=state.zones?.coastalParts?.zones?.[state.selectedZone.id] || [];
  const highlighted=result?.winningPartUncertain===true
    ?(result.possibleWinningParts||[]).map(part=>part.partId)
    :(result?.localCoverageSummary?.parts || []).map(part=>part.partId);
  if(result?.localCoverage?.status !== 'whole-zone' && result?.localCoverage?.winningPartId && !highlighted.length) highlighted.push(result.localCoverage.winningPartId);
  state.zoneLayer?.showLocalParts?.(state.selectedZone.id,parts,highlighted,{fitBounds:!preserveView});
  selectedZonePartsVisible=true;
  if(scroll)document.querySelector('#map')?.scrollIntoView({behavior:'smooth',block:'center'});
}

function renderSelectedZone() {
  forecastShareControlCleanup();forecastShareControlCleanup=()=>{};
  if(!state.selectedZone)return;
  infoPanel.hidden=false;
  // The header follows the map hour; the two full forecasts keep the normal
  // zone detail envelope and calendar, not the single-hour map projection.
  const frame=mapFrame(),condition=displayZoneCondition(state.selectedZone),display=mapDisplayFor(state.selectedZone);
  if(display.pending){
    const failed=compactZoneFailure?.runtimeGeneration===runtimeGeneration&&compactZoneFailure.zoneId===state.selectedZone.id;
    showZoneMapPreview(infoPanel,state.selectedZone,display.result,display.weather,state.mode,{displayContext:display.context,failed});
    if(frame){const label=document.createElement('p');label.className='map-timeline-zone-time';label.textContent=t('map.timeline.shown',{time:mapTimelineDate(frame.time)});infoPanel.prepend(label);}
    infoPanel.querySelector("[data-close-zone]")?.addEventListener("click",()=>{noteForecastShareUserIntent();closeZone();});
    return;
  }
  const bestByDate=Object.fromEntries(groupHoursForZone(state.selectedZone).map(day=>[day.date,bestForDay(state.selectedZone,day.date)]));
  const history=condition.history||{};
  showZoneInfo(infoPanel,state.selectedZone,display.result,display.weather,state.mode,{ forecast:condition.forecast,history,bestByDate,displayContext:display.context,mapForecastTime:frame?.time??null });
  if(frame){const label=document.createElement('p');label.className='map-timeline-zone-time';label.textContent=t('map.timeline.shown',{time:mapTimelineDate(frame.time)});infoPanel.prepend(label);}
  const shareGeneration=mapForecast.snapshot().generation;
  forecastShareControlCleanup=mountForecastShareControl(infoPanel,{selection:{zoneId:state.selectedZone.id,time:mapForecast.committed?.time,
    mode:state.mode,language:getLanguage()},zoneName:state.selectedZone.name,result:display.result,
    pageUrl:new URL('./',document.baseURI).href,isSelectionCurrent:selection=>{
      try{
        const current=mapForecast.snapshot(),timeline=activeMapTimeline();
        return current.generation===shareGeneration&&timeline.generation===shareGeneration&&current.committedTime===selection.time
          &&state.selectedZone?.id===selection.zoneId&&state.mode===selection.mode&&getLanguage()===selection.language
          &&timeline.times.includes(selection.time);
      }catch{return false;}
    }});
  bindZoneInfoInteractions(infoPanel,state.selectedZone,state.mode,history,{
    onShowLocalParts:showSelectedZoneParts,
    forecastDate:state.selectedZoneForecastDate,
    onForecastDayChange:state.selectedZoneForecastDate
      ? date=>{state.selectedZoneForecastDate=date;}
      : undefined,
  });
  infoPanel.querySelector("[data-close-zone]")?.addEventListener("click",()=>{noteForecastShareUserIntent();closeZone();});
}

function openZone(zone,{scroll=true,forecastDate=null}={}) {
  resetAssistantTopic();
  state.selectedZone=zone;
  state.selectedZoneForecastDate=forecastDate;
  selectedZonePartsVisible=false;
  state.zoneLayer?.selectZone?.(zone.id);
  document.body.classList.add("zone-focus");
  const point=zone.pinPoint||zone.dataPoint;
  if(point) map.setView([point[1],point[0]],Math.max(map.getZoom(),10));
  renderSelectedZone();
  void ensureConditionDetails().catch(error=>console.error('Zonedetaljer kunne ikke hentes',error));
  requestAnimationFrame(()=>map.invalidateSize());
  if(scroll) infoPanel.scrollIntoView({behavior:"smooth",block:"start"});
}

function closeZone() {
  forecastShareControlCleanup();forecastShareControlCleanup=()=>{};
  resetAssistantTopic();
  state.selectedZone=null;
  state.selectedZoneForecastDate=null;
  compactZoneDetail=null;compactZoneFailure=null;
  selectedZonePartsVisible=false;
  state.zoneLayer?.selectZone?.(null);
  document.body.classList.remove("zone-focus");
  infoPanel.replaceChildren();
  infoPanel.hidden=true;
  requestAnimationFrame(()=>{map.invalidateSize();state.zoneLayer?.showOverview?.();});
  document.querySelector("#map")?.scrollIntoView({behavior:"smooth",block:"start"});
}

function renderRanking() {
  if(!state.zones)return;
  const rows=activeLandingView
    ?activeLandingView.currentRankings[state.mode].flatMap(row=>{
      const zone=state.zones.features.find(feature=>feature.properties.id===row.zoneId)?.properties;
      return zone?[{zone,result:row,rankingDisplayScore:row.rankingDisplayScore}]:[];
    })
    :state.zones.features.map(feature=>nationalRankingRow({zone:feature.properties,result:currentScoreFor(feature.properties)})).filter(item=>item.result.available).sort(compareNationalRankingRows).slice(0,5);
  ranking.innerHTML=rows.length?rows.map((item,index)=>`<button class="ranking-item" type="button" data-zone-id="${item.zone.id}"><span class="rank">${index+1}</span><span><strong>${item.zone.name}</strong><small>${item.zone.region}</small><small class="ranking-best-place">${t('ranking.bestPlace')}: ${item.result.score}</small>${scoreQualityMarker(item.result)}</span><b class="rank-score ${scoreRating(item.rankingDisplayScore).level}" title="${t('ranking.areaScore')}">${item.rankingDisplayScore}${exceptionalScoreMark(item.rankingDisplayScore)}</b></button>`).join(""):`<p class="ranking-empty">${t('ranking.waiting')}</p>`;
  const snapshotReference=emergencySnapshotReferenceAt();
  if(snapshotReference)ranking.insertAdjacentHTML('afterbegin',`<p class='ranking-empty runtime-snapshot-note'>${runtimeSnapshotText('ranking',{time:formatDateTime(snapshotReference)})}</p>`);
  ranking.querySelectorAll("button").forEach(button=>button.addEventListener("click",()=>{noteForecastShareUserIntent();openZone(state.zones.features.find(item=>item.properties.id===button.dataset.zoneId).properties);}));
}

function groupHoursForZone(zone) {
  const cacheKey=`${zone.id}:${forecastDateKeyInTimeZone()}`;
  if(state.forecastGroups.has(cacheKey))return state.forecastGroups.get(cacheKey);
  const groups=new Map(); for(const hour of displayZoneCondition(zone).forecast?.hourly||[]){let date;try{date=forecastDateKeyInTimeZone(hour?.time);}catch{continue;}if(!groups.has(date))groups.set(date,[]);groups.get(date).push(hour);}
  const days=visibleForecastDays([...groups.entries()].map(([date,hours])=>({date,hours})));state.forecastGroups.set(cacheKey,days);return days;
}
function bestForDay(zone,date) {
  const coastalParts=activeLandingView?compactZoneFor(panelFrame(),zone.id)?.coastalParts:state.conditions.coastalParts;
  return selectLocalBestForDay({coastalParts,zoneId:zone.id,mode:state.mode,date});
}

const yieldToBrowser=()=>new Promise(resolve=>requestAnimationFrame(()=>resolve()));

async function renderNationalForecast() {
  if(!state.zones)return false;
  const eyebrow=document.querySelector('#nationalForecastEyebrow');
  if(eyebrow)eyebrow.textContent=({da:'Top 20 zoner dag for dag',de:'Top 20 Zonen Tag für Tag',en:'Top 20 zones day by day'})[getLanguage()]||'Top 20 zoner dag for dag';
  const renderId=++state.forecastRenderId;
  const prepared=(activeLandingView?.nationalForecast||state.conditions?.nationalForecast)?.modes?.[state.mode];
  if(!Array.isArray(prepared)&&!conditionDetailsReady){
    nationalForecast.innerHTML=`<p class="ranking-empty">${t('forecast.fetching')}</p>`;
    try{await ensureConditionDetails();}catch(error){console.error('5-dages prognose og kystdelsdetaljer kunne ikke hentes',error);nationalForecast.innerHTML=`<p class="ranking-empty">${t('forecast.loadFailed')}</p>`;return false;}
  }
  const preparedAfterLoad=(activeLandingView?.nationalForecast||state.conditions?.nationalForecast)?.modes?.[state.mode];
  let visiblePrepared=Array.isArray(preparedAfterLoad)?visibleForecastDays(preparedAfterLoad):null;
  const snapshotReference=emergencySnapshotReferenceAt();
  if(snapshotReference&&Array.isArray(visiblePrepared)){
    const currentHourMs=Math.floor(Date.now()/3600000)*3600000;
    visiblePrepared=visiblePrepared.map(day=>({
      ...day,
      rows:(day.rows||[]).filter(row=>Number.isFinite(Date.parse(row?.time))&&Date.parse(row.time)>=currentHourMs),
    })).filter(day=>day.rows.length>0);
  }
  const dates=Array.isArray(visiblePrepared)
    ?visiblePrepared.map(day=>day.date)
    :[...new Set(state.zones.features.flatMap(f=>groupHoursForZone(f.properties).map(day=>day.date)))].sort().slice(0,5);
  if(!dates.length){nationalForecast.innerHTML=`<p class="ranking-empty">${t('forecast.expired')}</p>`;return true;}

  // Vis strukturen straks og giv browseren en reel mulighed for at tegne dagens rangliste.
  const data=Array.isArray(visiblePrepared)?visiblePrepared.map(day=>({
    date:day.date,
    rows:(day.rows||[]).flatMap(row=>{
      const zone=state.zones.features.find(feature=>feature.properties.id===row.zoneId)?.properties;
      if(!zone||!hasNumber(row.score)||!hasNumber(row.rankingDisplayScore))return [];
      return [{
        zone,
        result:{
          available:true,
          score:Number(row.score),
          scoreQuality:row.scoreQuality,
          scoreBounds:row.scoreBounds?{...row.scoreBounds}:null,
          calibrationEligible:row.calibrationEligible,
          scoreSemantics:row.scoreSemantics,
          conservativeTailResetApplied:row.conservativeTailResetApplied,
          historyCoverageHours:row.historyCoverageHours,
          historyReasonCodes:Array.isArray(row.historyReasonCodes)?row.historyReasonCodes:[],
        },
        hour:{time:row.time},
        recommended:true,
        isNow:isCurrentForecastHour(row.time),
        rankingScore:Number(row.rankingScore),
        rankingDisplayScore:Number(row.rankingDisplayScore),
      }];
    }),
  })):dates.map(date=>({date,rows:[]}));
  nationalForecast.innerHTML=`<div class="day-tabs national-day-tabs" role="tablist">${data.map((day,index)=>`<button type="button" class="national-day-tab ${index===0?"active":""}" data-day-index="${index}"><span>${new Intl.DateTimeFormat(getLocale(),{weekday:"short"}).format(new Date(`${day.date}T12:00:00`)).replace(".","")}</span><small>${new Intl.DateTimeFormat(getLocale(),{day:"numeric",month:"short"}).format(new Date(`${day.date}T12:00:00`)).replace(".","")}</small></button>`).join("")}</div><div class="national-forecast-list"><p class="ranking-empty">${t('forecast.calculating',{progress:0})}</p></div>`;
  if(snapshotReference)nationalForecast.insertAdjacentHTML('afterbegin',`<p class='ranking-empty runtime-snapshot-note'>${runtimeSnapshotText('forecast')}</p>`);
  await yieldToBrowser();
  if(renderId!==state.forecastRenderId)return false;

  // Beregn i små bidder. Den gamle synkrone løkke kunne blokere mobilbrowseren så
  // længe, at hverken dagens rangliste eller prognosen nogensinde blev malet.
  if(!Array.isArray(visiblePrepared)){
    const features=state.zones.features;
    for(let index=0;index<features.length;index++){
      const zone=features[index].properties;
      for(let dayIndex=0;dayIndex<dates.length;dayIndex++){
        const best=bestForDay(zone,dates[dayIndex]);
        if(best){
          const rows=data[dayIndex].rows;
          rows.push(nationalRankingRow({zone,...best}));
          rows.sort(compareNationalRankingRows);
          if(rows.length>20)rows.length=20;
        }
      }
      if(index%2===1||index===features.length-1){
        if(renderId!==state.forecastRenderId)return false;
        const progress=Math.round(((index+1)/features.length)*100);
        const list=nationalForecast.querySelector(".national-forecast-list");
        if(list)list.innerHTML=`<p class="ranking-empty">${t('forecast.calculating',{progress})}</p>`;
        await yieldToBrowser();
      }
    }
  }
  if(renderId!==state.forecastRenderId)return false;

  const list=nationalForecast.querySelector(".national-forecast-list");
  const render=index=>{nationalForecast.querySelectorAll(".national-day-tab").forEach((button,i)=>button.classList.toggle("active",i===index)); const {date,rows}=data[index]; list.style.setProperty("--national-column-rows",String(Math.max(1,Math.min(10,rows.length)))); list.innerHTML=rows.length?rows.map((item,i)=>`<button type="button" class="national-zone-row" data-zone-id="${item.zone.id}"><span class="rank">${i+1}</span><span><strong>${item.zone.name}</strong><small>${item.recommended?(item.isNow?t('forecast.bestNow'):t('forecast.bestAt',{time:formatDateTime(item.hour.time,{hour:'2-digit',minute:'2-digit'})})):t('forecast.seeHourly')}</small><small class="ranking-best-place">${t('ranking.bestPlace')}: ${item.result.score}</small>${scoreQualityMarker(item.result)}</span><b class="rank-score ${scoreRating(item.rankingDisplayScore).level}" title="${t('ranking.areaScore')}">${item.rankingDisplayScore}${exceptionalScoreMark(item.rankingDisplayScore)}</b></button>`).join(""):`<p class="ranking-empty">${t('forecast.noData')}</p>`; list.querySelectorAll("button").forEach(button=>button.addEventListener("click",()=>{noteForecastShareUserIntent();mapForecast.now();openZone(state.zones.features.find(f=>f.properties.id===button.dataset.zoneId).properties,{forecastDate:date});}));};
  nationalForecast.querySelectorAll(".national-day-tab").forEach((button,index)=>button.addEventListener("click",()=>render(index))); render(0);
  return true;
}

function displayZoneCondition(zone){
  if(!activeLandingView)return zoneCondition(zone);
  const forecast=compactZoneFor(panelFrame(),zone?.id)?.zones?.[zone.id]?.forecast;
  if(!forecast)return {};
  return {history:activeLandingView.zoneHistory[zone.id],forecast:{
    ...forecast,hourly:forecast.hourly.filter(row=>row.time>=activeLandingView.time)
  }};
}
function ensureLandingZoneDetails(zoneId){
  if(!zoneId||zoneId!==state.selectedZone?.id)return Promise.resolve(null);
  const ready=compactZoneFor(panelFrame(),zoneId);
  if(ready)return Promise.resolve(ready);
  if(pendingZoneDetails.has(zoneId))return pendingZoneDetails.get(zoneId);
  const generation=runtimeGeneration,manifest=activeManifest;
  compactZoneFailure=null;
  const pending=loadConditionDetails({manifest,zoneId}).then(details=>{
    if(generation!==runtimeGeneration||zoneId!==state.selectedZone?.id)return;
    requireExactZone({frame:panelFrame().compact,zoneId},details,sameRavScoreModelBinding);
    compactZoneDetail={runtimeGeneration:generation,zoneId,details};
    state.forecastGroups.clear();
    renderSelectedZone();
    if(selectedZonePartsVisible)showSelectedZoneParts({preserveView:true,scroll:false});
    return details;
  }).catch(error=>{
    if(generation===runtimeGeneration&&zoneId===state.selectedZone?.id){
      compactZoneFailure={runtimeGeneration:generation,zoneId};
      renderSelectedZone();
    }
    throw error;
  }).finally(()=>{
    if(pendingZoneDetails.get(zoneId)===pending)pendingZoneDetails.delete(zoneId);
  });
  pendingZoneDetails.set(zoneId,pending);
  return pending;
}
function ensureFullEvidence(){
  if(activeManifest?.detailDelivery?.mapHoursLandingSchema!==1)return ensureConditionDetails();
  const view=activeLandingView;
  if(!view)return Promise.reject(new Error(t('data.loadError')));
  if(state.conditions.available&&state.conditions.deliveryManifestIdentity===view.generation
    &&state.conditions.publicRuntimeAvailability?.selectedReferenceAt===view.time)return Promise.resolve(state.conditions);
  if(fullEvidencePending?.generation===view.generation&&fullEvidencePending?.time===view.time)return fullEvidencePending.promise;
  const manifest=activeManifest;
  const promise=loadConditions({manifest}).then(conditions=>{
    if(activeLandingView?.generation!==view.generation||activeLandingView?.time!==view.time
      ||!conditions.available||conditions.deliveryManifestIdentity!==view.generation
      ||conditions.publicRuntimeAvailability?.selectedReferenceAt!==view.time)throw new Error(t('data.loadError'));
    state.conditions=conditions;
    state.currentScores.clear();
    return conditions;
  }).finally(()=>{if(fullEvidencePending?.promise===promise)fullEvidencePending=null;});
  fullEvidencePending={generation:view.generation,time:view.time,promise};
  return promise;
}
function ensureConditionDetails(zoneId=state.selectedZone?.id??null){
  if(activeManifest?.detailDelivery?.mapHoursLandingSchema===1){
    return activeLandingView?ensureLandingZoneDetails(zoneId):Promise.resolve();
  }
  const partitioned=Boolean(activeManifest?.detailDelivery);
  const compact=mapFrame()?.compact;
  const selectedCompact=compact&&zoneId===state.selectedZone?.id;
  if(partitioned&&(!zoneId||(state.conditions.loadedDetailZones?.includes(zoneId)
    &&(!selectedCompact||compactZoneFor(mapFrame(),zoneId)))))return Promise.resolve(state.conditions);
  if(!partitioned&&conditionDetailsReady)return Promise.resolve(state.conditions);
  if(state.conditions?.emergencyDetailsDeferred)return Promise.resolve(state.conditions);
  const requestKey=partitioned?zoneId:'legacy';
  if(pendingZoneDetails.has(requestKey))return pendingZoneDetails.get(requestKey);
  if(activeManifest===undefined)return Promise.reject(new Error('Datamanifestet er ikke klar endnu.'));
  let pending=null;
  const generation=runtimeGeneration;
  if(selectedCompact)compactZoneFailure=null;
  const selectedReferenceAt=state.conditions.publicRuntimeAvailability?.selectedReferenceAt;
  pending=loadConditionDetails({manifest:activeManifest,conditions:state.conditions,zoneId:partitioned?zoneId:null}).then(details=>{
    if(generation!==runtimeGeneration||selectedReferenceAt!==state.conditions.publicRuntimeAvailability?.selectedReferenceAt)return state.conditions;
    const currentFrame=mapFrame();
    if(currentFrame?.compact&&zoneId===state.selectedZone?.id){
      requireExactZone({frame:currentFrame.compact,zoneId},details,sameRavScoreModelBinding);
      compactZoneDetail={runtimeGeneration:generation,zoneId,details};
      compactZoneFailure=null;
    }
    state.conditions=mergeConditionDetails(state.conditions,details);
    conditionDetailsReady=partitioned?false:true;
    performance.mark?.('ravradar:condition-details-loaded');
    state.flowArrows?.refresh?.();
    state.currentScores.clear();state.forecastGroups.clear();
    refreshZoneStyles(state.zoneLayer,id=>mapScoreFor(state.zones.features.find(item=>item.properties.id===id).properties));
    renderRanking();renderSelectedZone();
    if(currentFrame?.compact&&selectedZonePartsVisible)showSelectedZoneParts({preserveView:true,scroll:false});
    return state.conditions;
  }).catch(error=>{
    if(generation===runtimeGeneration&&selectedReferenceAt===state.conditions.publicRuntimeAvailability?.selectedReferenceAt
      &&mapFrame()?.compact&&zoneId===state.selectedZone?.id){
      compactZoneFailure={runtimeGeneration:generation,zoneId};
      renderSelectedZone();
    }
    if(conditionDetailsPromise===pending)conditionDetailsPromise=null;
    throw error;
  }).finally(()=>{
    if(pendingZoneDetails.get(requestKey)===pending)pendingZoneDetails.delete(requestKey);
    if(conditionDetailsPromise===pending)conditionDetailsPromise=null;
  });
  pendingZoneDetails.set(requestKey,pending);
  conditionDetailsPromise=pending;
  return pending;
}

function nextConditionRuntimeGateAt(conditions){
  const availability=activeLandingView?.availability||conditions?.publicRuntimeAvailability;
  if((!activeLandingView&&!conditions?.available)||!availability)return null;
  if(availability.mode==='FRESH')return Math.min(
    Date.parse(availability.ageReferenceAt)+3600000+1,
    Date.parse(availability.selectedReferenceAt)+3600000
  );
  if(availability.mode==='EMERGENCY_LAST_COMPLETE')return Math.min(
    Date.parse(availability.validUntil)+1,
    Date.parse(availability.selectedReferenceAt)+3600000
  );
  return null;
}
function updatePublicDataStatus(conditions){
  if(activeLandingView)conditions={available:true,publicRuntimeAvailability:activeLandingView.availability};
  const availability=conditions?.publicRuntimeAvailability;
  const mapTime=mapForecast.committed?.time;
  const created=availability?.generatedAt ?? activeManifest?.generatedAt;
  const formatMapTime=value=>formatDateTime(value,{dateStyle:'medium',timeStyle:'short',timeZone:'Europe/Copenhagen'});
  const forecastTimeText=()=>{
    const time=formatMapTime(mapTime || availability.selectedReferenceAt);
    return Number.isFinite(Date.parse(created))
      ? runtimeSnapshotText('mapForecast',{time,created:formatMapTime(created)})
      : runtimeSnapshotText('ageUnknown',{time});
  };
  if(conditions?.available&&conditions?.emergencyDetailsDeferred){
    const snapshotReference=conditions.productionReferenceAt||conditions.generatedAt;
    dataStatus.textContent=runtimeSnapshotText('data',{
      time:formatDateTime(snapshotReference),
      source:formatDateTime(availability?.ageReferenceAt),
      age:formatNumber(availability?.ageHours,{minimumFractionDigits:1,maximumFractionDigits:1}),
      known:availability?.weatherSourceAge?.knownCount??0,
      unknown:availability?.weatherSourceAge?.unknownComparableAgeCount??0,
      total:availability?.weatherSourceAge?.totalCount??0,
    });
  }else if(conditions?.available&&availability?.weatherSourceAge?.unknownComparableAgeCount>0){
    dataStatus.textContent=forecastTimeText();
  }else if(conditions?.available&&availability?.mode==='EMERGENCY_LAST_COMPLETE'){
    dataStatus.textContent=t('data.emergency',{
      time:formatMapTime(mapTime || availability.selectedReferenceAt),
      source:formatMapTime(availability.ageReferenceAt),
      age:formatNumber(availability.ageHours,{minimumFractionDigits:1,maximumFractionDigits:1}),
      known:availability.weatherSourceAge.knownCount,
      unknown:availability.weatherSourceAge.unknownComparableAgeCount,
      total:availability.weatherSourceAge.totalCount,
    });
  }else if(conditions?.available&&availability?.selectedReferenceAt&&Number.isFinite(Date.parse(created))){
    dataStatus.textContent=forecastTimeText();
  }else if(conditions?.available&&availability?.ageReferenceAt){
    dataStatus.textContent=t('data.updated',{time:formatDateTime(availability.ageReferenceAt)});
  }else{
    dataStatus.textContent=t('data.failed');
  }
}
function scheduleConditionRuntimeGate(){
  clearTimeout(conditionRuntimeTimer);conditionRuntimeTimer=null;
  const target=nextConditionRuntimeGateAt(state.conditions);
  const delay=Number.isFinite(target)?Math.min(5*60000,Math.max(1000,target-Date.now())):60000;
  conditionRuntimeTimer=setTimeout(()=>{void reevaluateConditionRuntime();},delay);
}
async function reevaluateConditionRuntime(){
  if(conditionRuntimePromise)return conditionRuntimePromise;
  if(!activeManifest)return state.conditions;
  const previous=state.conditions,previousLanding=activeLandingView;
  const request=refreshPublicLandingRuntime({manifest:activeManifest,view:previousLanding,conditions:previous});
  conditionRuntimePromise=request.then(async update=>{
      const nextLanding=update.landing||null;
      const landingChanged=previousLanding?.generation!==nextLanding?.generation||previousLanding?.time!==nextLanding?.time;
      const next=update.conditions||(landingChanged?{available:false,zones:{}}:state.conditions);
      // Prepare the complete replacement before mutating the active runtime.
      const replacementZones=update.zones?projectPublicCoastlines(update.zones):null;
      const replacementLayer=replacementZones
        ?renderZones(map,replacementZones,()=>({available:false,level:'unavailable'}),zone=>{noteForecastShareUserIntent();openZone(zone,{scroll:false});},{fitBounds:false})
        :null;
      const selectionChanged=update.changed||landingChanged||previous.available!==next.available
        || previous.publicRuntimeAvailability?.selectedReferenceAt!==next.publicRuntimeAvailability?.selectedReferenceAt;
      if(selectionChanged){runtimeGeneration+=1;pendingZoneDetails.clear();conditionDetailsPromise=null;state.currentScores.clear();state.forecastGroups.clear();state.forecastRenderId+=1;}
      if(update.zones){
        state.zoneLayer?.destroy?.();
        state.zones=replacementZones;
        state.zoneLayer=replacementLayer;
        state.flowArrows?.destroy?.();
        state.flowArrows=null;
        if(state.selectedZone)state.selectedZone=state.zones.features.find(feature=>feature.properties.id===state.selectedZone.id)?.properties??null;
        state.zoneLayer?.selectZone?.(state.selectedZone?.id);
      }
      activeManifest=update.manifest;
      activeLandingView=nextLanding;
      // A same-hour manifest refresh may finish after a zone request. Keep
      // those newly loaded details instead of reinstalling its earlier snapshot.
      if(selectionChanged)state.conditions=next;
      else if(!nextLanding)state.conditions={...state.conditions,publicRuntimeAvailability:next.publicRuntimeAvailability};
      configureMapTimeline();
      if((activeLandingView||next.available)&&!next.emergencyDetailsDeferred&&!state.flowArrows)state.flowArrows=installFlowArrows(map,state.zones,id=>mapConditions().zones?.[id]||{},coastalPartsForMap,{forecastForMap:flowForecastForMap,currentArrowCoastForMap});
      conditionDetailsReady=state.conditions.detailsAvailable===true;
      updatePublicDataStatus(next);
      updateTripUi();
      const previousAvailability=previousLanding?.availability||previous.publicRuntimeAvailability;
      const nextAvailability=nextLanding?.availability||next.publicRuntimeAvailability;
      const changed=update.changed||landingChanged||previous.available!==next.available
        || previousAvailability?.mode!==nextAvailability?.mode
        || previousAvailability?.selectedReferenceAt!==nextAvailability?.selectedReferenceAt;
      if(changed&&coreViewReady)await resumePublicView();
      if(state.selectedZone)void ensureConditionDetails().catch(error=>console.warn('Zonens prognose kunne ikke opdateres',error));
      scheduleConditionRuntimeGate();
      return state.conditions;
    })
    .catch(error=>{console.warn('Opdateringen kunne ikke hentes; den verificerede visning bevares',error);return state.conditions;})
    .finally(()=>{conditionRuntimePromise=null;scheduleConditionRuntimeGate();});
  return conditionRuntimePromise;
}

// Applying the stored mode during initial map loading is not a user action.
function setMode(mode,{render=true,initial=false}={}){if(!initial)resetAssistantTopic();state.mode=mode;state.currentScores.clear();mapScores.clear();localStorage.setItem("ravradar-mode",mode);document.querySelectorAll(".mode-button").forEach(button=>{const active=button.dataset.mode===mode;button.classList.toggle("active",active);button.setAttribute("aria-pressed",String(active));});if(!render)return;refreshMapDisplay();renderRanking();performance.mark?.('ravradar:ranking-ready');renderNationalForecast().then(completed=>{if(completed)performance.mark?.('ravradar:forecast-ready');}).catch(error=>{console.error('5-dages prognosen kunne ikke beregnes',error);nationalForecast.innerHTML=`<p class="ranking-empty">${t('forecast.loadFailed')}</p>`;});renderSelectedZone();}

async function resumePublicView() {
  await yieldToBrowser();
  map.invalidateSize({pan:false});
  state.currentScores.clear();state.forecastGroups.clear();
  refreshZoneStyles(state.zoneLayer,id=>mapScoreFor(state.zones.features.find(item=>item.properties.id===id).properties));
  renderRanking();renderSelectedZone();
  const completed=await renderNationalForecast();
  state.flowArrows?.refresh?.();
  await yieldToBrowser();
  map.invalidateSize({pan:false});
  if(completed)performance.mark?.('ravradar:forecast-ready');
}

const handlePublicPageShow=createPublicPageResumeHandler({
  isCoreReady:()=>coreViewReady&&Boolean(state.zoneLayer&&state.zones),
  // Optional zone shards must never turn a healthy bfcache return into a full
  // reload. The selected zone is retried independently after runtime refresh.
  detailsRequired:()=>!activeManifest?.detailDelivery&&conditionDetailsPromise!==null,
  isDetailsReady:()=>conditionDetailsReady,
  waitForDetails:()=>conditionDetailsPromise,
  resume:async()=>{await reevaluateConditionRuntime();await resumePublicView();},
  reload:()=>location.reload()
});
addEventListener('pageshow',event=>{if(event.persisted)void handlePublicPageShow(event);});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&coreViewReady)void reevaluateConditionRuntime();});

function tripFeedbackIdentity() {
  return { epoch: authIdentityEpoch(), ownerId: currentSession()?.user?.id ?? null };
}

function isCurrentTripFeedbackIdentity({ epoch, ownerId }) {
  return epoch === authIdentityEpoch() && ownerId === (currentSession()?.user?.id ?? null);
}

function updateTripUi() {
  const trip = publicTripEvidenceRuntime?.active();
  const stopped = Boolean(trip?.stoppedAt);
  const snapshotOnly = Boolean(state.conditions?.emergencyDetailsDeferred);
  if (tripFeedback && !isCurrentTripFeedbackIdentity(tripFeedback.identity)) tripFeedback = null;
  tripButton.disabled = snapshotOnly || tripActionPending;
  tripButton.title = snapshotOnly ? runtimeSnapshotText('trip') : '';
  tripButton.textContent = t(stopped ? 'header.trip.complete' : trip ? 'header.trip.finish' : 'header.trip.start');
  tripButton.classList.toggle('trip-active', Boolean(trip));
  tripButton.setAttribute('aria-pressed', String(Boolean(trip)));
  const message = tripFeedback ? t(tripFeedback.key)
    : snapshotOnly ? runtimeSnapshotText('trip')
    : stopped ? t('trip.status.stopped') : trip ? t('trip.status.active') : '';
  if (tripStatus.textContent !== message) tripStatus.textContent = message;
  tripStatus.classList.toggle('visually-hidden', !message);
}
function enableDialogClose(dialog){dialog.querySelector(".dialog-close")?.addEventListener("click",()=>dialog.close());dialog.addEventListener("click",event=>{if(event.target===dialog)dialog.close();});}
[assistantDialog,accountDialog,developerDialog,pinDialog].forEach(enableDialogClose);

let assistantTopicState = null;
let assistantTurn = 0;

// Only a complete, bounded day question can retain this dialog-owned intent.
// Everything else keeps its whole raw text and the normal service guards.
function assistantForecastQuestion(question, topic) {
  const raw=String(question||'').trim();
  if(raw.length>600)return null;
  const text=raw.normalize('NFKC').replace(/\s+/gu,' ');
  const forms=[
    ['(?:(?:på )?(?:søndag|mandag|tirsdag|onsdag|torsdag|fredag|lørdag)|i dag|idag|i morgen|imorgen|i overmorgen)',
      'hvor er (?:det )?bedst|bedste (?:sted|steder|område|områder)',
      'bedste tidspunkt|hvornår er (?:det )?bedste tidspunkt|hvilket tidspunkt',
      'og|hvad med','Bedste sted','Bedste tidspunkt'],
    ['(?:(?:am )?(?:sonntag|montag|dienstag|mittwoch|donnerstag|freitag|samstag)|heute|morgen|übermorgen)',
      'wo ist es am besten|bester ort|bestes gebiet','beste zeit|wann ist die beste zeit|zu welcher zeit',
      'und|was ist mit','Bester Ort','Beste Zeit'],
    ['(?:(?:on )?(?:sunday|monday|tuesday|wednesday|thursday|friday|saturday)|today|tomorrow|day after tomorrow)',
      'where is (?:it )?best|best (?:place|area)','best time|when is the best time|what time',
      'and|what about','Best place','Best time'],
  ];
  for(const [day,place,time,lead,fullPlace,fullTime]of forms){
    for(const [kind,request]of [['place',place],['time',time]]){
      if(new RegExp('^(?:'+request+') '+day+'[?!.]{0,3}$','iu').test(text))
        return {question:raw,topic:'forecast-best-'+kind};
    }
    if(topic!=='forecast-best-place'&&topic!=='forecast-best-time')continue;
    const match=text.match(new RegExp('^(?:'+lead+') ('+day+')[?!.]{0,3}$','iu'));
    if(match)return {question:(topic==='forecast-best-place'?fullPlace:fullTime)+' '+match[1],topic};
  }
  return null;
}
function resetAssistantTopic(){assistantTopicState=null;assistantTurn++;}
function assistantLanguage(){
  // A preference written by another tab applies when this page is reloaded.
  return document.documentElement?.lang || getLanguage();
}
function assistantTopicFrame(){
  const context=assistantContext();
  return {language:assistantLanguage(),mode:state.mode,zoneId:state.selectedZone?.id??null,
    zone:state.selectedZone,conditions:state.conditions,zones:state.zones,
    weatherTime:context.weather?.time??null,modelBinding:context.modelBinding};
}
function sameAssistantTopicFrame(left,right){
  return left&&right&&Object.keys(left).every(key=>left[key]===right[key]);
}
assistantDialog.addEventListener('close',resetAssistantTopic);
assistantDialog.addEventListener('cancel',resetAssistantTopic);
document.querySelector('#assistantForm').addEventListener('reset',resetAssistantTopic);
function assistantContext(){const zone=state.selectedZone,condition=zoneCondition(zone),display=zone?currentDisplayFor(zone):null;return {locale:assistantLanguage(),modelBinding:state.conditions?.ravScoreRuntime?.modelBinding??null,zone,weather:display?.weather||{},history:condition.history||{},result:display?.result||null,mode:state.mode,zones:state.zones,conditions:state.conditions};}
function addAssistantMessage(text,who="assistant",loading=false){const box=document.querySelector("#assistantMessages");const div=document.createElement("div");div.className=`assistant-message ${who}${loading?" loading":""}`;const p=document.createElement("p");p.textContent=text;div.appendChild(p);box.appendChild(div);box.scrollTop=box.scrollHeight;return div;}
async function submitAssistantQuestion(question){
  const clean=String(question||"").trim();if(!clean)return;
  let frame=assistantTopicFrame();const turn=++assistantTurn;
  const previous=sameAssistantTopicFrame(assistantTopicState?.frame,frame)?assistantTopicState.topic:null;
  assistantTopicState=null;
  addAssistantMessage(clean,"user");
  const pending=addAssistantMessage(t('assistant.working',{},frame.language),"assistant",true);
  try{
    const publicHelp=publicRavAssistantHelp(clean,frame.language,previous);
    if(publicHelp){
      pending.querySelector("p").textContent=publicHelp.answer;
      pending.classList.remove("loading");
      if(publicHelp.topic)assistantTopicState={topic:publicHelp.topic,frame:{language:frame.language}};
      return;
    }
    const forecast=assistantForecastQuestion(clean,previous);
    const publicFollowup=forecast?null:(publicRavAssistantDaylightFollowup(clean,previous,frame.language)
      ??publicRavAssistantEquipmentFollowup(clean,previous,frame.language));
    const knowledgeQuestion=forecast||publicFollowup!==null?null:assistantPublicFollowupQuestion(clean,previous,frame.language);
    const routedQuestion=forecast?.question??knowledgeQuestion??clean;
    const findFollowup=forecast||knowledgeQuestion?null:publicRavAssistantFindFollowup(clean,previous,frame.language);
    const followup=forecast||knowledgeQuestion?null:
      (publicFollowup??findFollowup??assistantLocalFollowupAnswer(clean,previous,frame.language));
    const assistantIntent=classifyRavQuestion(routedQuestion);
    const needsDetails=ravQuestionNeedsConditionDetails(routedQuestion,assistantContext());
    const zoneDataIntent=['current','waves','water','model','limitations'].includes(assistantIntent);
    if(followup===null&&!coreViewReady&&(forecast||needsDetails||(state.selectedZone&&zoneDataIntent))){
      const ready=await initialDataReady;
      if(!ready||turn!==assistantTurn||frame.language!==assistantLanguage())throw new Error(t('data.loadError',{},frame.language));
      frame=assistantTopicFrame();
    }
    const usesCurrentZone=activeLandingView&&state.selectedZone
      &&zoneDataIntent;
    if(followup===null&&(needsDetails||usesCurrentZone)){
      const requestZone=state.selectedZone,requestMode=state.mode,requestGeneration=runtimeGeneration;
      const needsZone=activeLandingView&&requestZone&&needsDetails&&assistantIntent!=='best-place';
      const [conditions,details]=await Promise.all([
        ensureFullEvidence(),needsZone?ensureLandingZoneDetails(requestZone.id):null
      ]);
      if(requestZone!==state.selectedZone||requestMode!==state.mode||requestGeneration!==runtimeGeneration)throw new Error(t('data.loadError'));
      if(details&&!conditions.loadedDetailZones?.includes(requestZone.id)){
        state.conditions=mergeConditionDetails(state.conditions,details);
        state.currentScores.clear();
      }
      frame=assistantTopicFrame();
    }
    const answer=followup??await askRavRadar(routedQuestion,assistantContext());
    pending.querySelector("p").textContent=answer;pending.classList.remove("loading");
    const findTopic=forecast||knowledgeQuestion||followup!==null?null:publicRavAssistantFindTopic(clean,frame.language);
    let topic=forecast?.topic??(knowledgeQuestion||followup!==null?previous:
      (findTopic??assistantTopicForQuestion(clean,frame.language)));
    if((knowledgeQuestion||findTopic)&&[t('assistant.refusal',{},frame.language),t('assistant.remoteUnavailable',{},frame.language)].includes(answer))topic=null;
    if(!topic&&followup===null&&frame.language==='en'&&assistantIntent==='wind'&&clean.length<=600){
      // Keep the original first answer. The service still owns whole-question topic admission.
      const topicQuestion=clean.replace(/^(?:what|which)\s+wind\s+direction\s+is\s+(?:good|best)(?=\s|[?!.]|$)/iu,'which wind is best');
      if(topicQuestion!==clean&&assistantTopicForQuestion(topicQuestion,frame.language)==='public-search:wind')topic='public-search:wind';
    }
    // Identifying a find depends on the conversation language, not on live map data.
    let nextFrame=frame;
    if(findTopic||findFollowup!==null)nextFrame={language:frame.language};
    else if(topic==='public-knowledge:identification.uv-clue-not-proof'){
      // Prognoseindlæsningen kan skifte dataobjekterne midt i en samtale om ravlygten.
      nextFrame={language:frame.language,mode:frame.mode,zoneId:frame.zoneId};
    }
    if(topic&&turn===assistantTurn&&sameAssistantTopicFrame(nextFrame,assistantTopicFrame())){
      assistantTopicState={topic,frame:nextFrame};
    }
  }catch{
    pending.querySelector("p").textContent=t('data.loadError',{},frame.language);pending.classList.remove("loading");
  }
}
const quickBox=document.querySelector("#assistantQuickQuestions");quickBox.innerHTML=quickQuestions(assistantLanguage()).map(q=>`<button type="button">${q}</button>`).join("");quickBox.querySelectorAll("button").forEach(button=>button.addEventListener("click",()=>submitAssistantQuestion(button.textContent)));
const assistantButton = document.querySelector("#assistantButton");
assistantButton.addEventListener("click",()=>{resetAssistantTopic();assistantDialog.showModal();});
assistantButton.disabled = false;
document.querySelector("#assistantForm").addEventListener("submit",async event=>{event.preventDefault();const field=event.currentTarget.elements.question;const q=field.value;field.value="";await submitAssistantQuestion(q);});

document.querySelectorAll(".mode-button").forEach(button=>button.addEventListener("click",()=>{noteForecastShareUserIntent();setMode(button.dataset.mode);}));
document.querySelector("#accountButton").addEventListener("click",async()=>{if(!activeLandingView)await ensureConditionDetails().catch(()=>{});openAccountDialog(accountDialog,userDataContext());});
tripButton.addEventListener('click',async()=>{
  if (!publicTripEvidenceRuntime || tripActionPending) return;
  const identity = tripFeedbackIdentity();
  tripActionPending = true;
  tripButton.disabled = true;
  try {
    const active = publicTripEvidenceRuntime.active();
    const conflict = active ? null : publicTripEvidenceRuntime.startConflict();
    if (conflict) {
      tripFeedback = { identity, key: 'trip.status.' + conflict };
      return;
    }
    if (!active || activeManifest?.detailDelivery?.mapHoursLandingSchema !== 1) await ensureFullEvidence();
    if (!isCurrentTripFeedbackIdentity(identity)) return;
    const result = active?.stoppedAt ? await publicTripEvidenceRuntime.resume()
      : active ? await publicTripEvidenceRuntime.stop()
      : await publicTripEvidenceRuntime.startWithPrompt({ observationOrigin: 'self-reported' });
    if (!isCurrentTripFeedbackIdentity(identity)) return;
    if (['started', 'submitted', 'queued', 'discarded', 'anonymous-draft', 'other-account-draft', 'unknown-owner-draft'].includes(result?.status)) {
      tripFeedback = { identity, key: 'trip.status.' + result.status, tripId: result.tripId };
    } else if (active) {
      tripFeedback = null;
    }
  } catch {
    if (isCurrentTripFeedbackIdentity(identity)) tripFeedback = { identity, key: 'trip.status.failed' };
  } finally {
    tripActionPending = false;
    updateTripUi();
  }
});
let logoTaps=0,tapTimer=null;document.querySelector("#logoButton").addEventListener("click",()=>{logoTaps+=1;clearTimeout(tapTimer);tapTimer=setTimeout(()=>{logoTaps=0;},5000);if(logoTaps>=10){logoTaps=0;pinDialog.showModal();pinDialog.querySelector("input").focus();}});
document.querySelector("#pinForm").addEventListener("submit",event=>{event.preventDefault();const pin=new FormData(event.currentTarget).get("pin");if(pin!=="1931"){document.querySelector("#pinStatus").textContent="Forkert PIN.";return;}pinDialog.close();event.currentTarget.reset();document.querySelector("#pinStatus").textContent="";openDeveloperDialog(developerDialog,state);});

try {
  await consumeAuthCallback();
  // 1: manifestet er autoriteten for alle offentlige runtimefiler, også
  // kystdelene. Ingen fil må derfor hentes eller caches før schema-4-
  // kontrakten, datasættet og modelbundlen er valideret.
  const manifest=await loadInitialDataManifest();activeManifest=manifest;
  performance.mark?.('ravradar:manifest-loaded');
  const manifestSourceAge=manifest?.weatherSourceAge;
  if(manifestSourceAge?.unknownComparableAgeCount===0&&manifestSourceAge.oldestKnownSourceReferenceAt){
    dataStatus.textContent=t('data.updatedFetching',{time:formatDateTime(manifestSourceAge.oldestKnownSourceReferenceAt)});
  }
  // 2: zonegrundlag og kystdele indlæses som ét manifestbundet datasæt.
  const compactLanding=manifest.detailDelivery?.mapHoursLandingSchema===1;
  if(compactLanding){
    activeLandingView=await loadPublicLandingView({manifest}).catch(error=>{
      console.warn('Aktuelle forhold kunne ikke indlæses',error);
      return null;
    });
  }
  const zones=projectPublicCoastlines(activeLandingView?.zones||await loadZones({manifest}));state.zones=zones;
  performance.mark?.('ravradar:zones-loaded');
  // De lokale kystdele leverer den præcise synlige geometri, men samles under
  // hovedzonen som ét klikmål, én scorefarve og kun to ydre zonemarkeringer.
  state.zoneLayer=renderZones(map,zones,()=>({available:false,level:'unavailable'}),zone=>{noteForecastShareUserIntent();openZone(zone,{scroll:false});});
  dataStatus.textContent=t('data.checking');
  // 3: samlet landsdatasæt hentes; dataset-id forhindrer blanding.
  const conditions=compactLanding?{available:false,zones:{}}:await loadConditions({manifest});state.conditions=conditions;
  conditionDetailsReady=conditions.detailsAvailable===true;
  scheduleConditionRuntimeGate();
  performance.mark?.('ravradar:conditions-loaded');
  // 4: vælg jagtform før den første scoreberegning, så cachen ikke bygges to gange.
  setMode(localStorage.getItem('ravradar-mode')==='beach'?'beach':'waders',{render:false,initial:true});
  configureMapTimeline();
  refreshZoneStyles(state.zoneLayer,id=>mapScoreFor(zones.features.find(item=>item.properties.id===id).properties));
  performance.mark?.('ravradar:zone-colors-ready');
  // 5: kort, dagens rangliste og de fem nationale top-5-lister bruger kun
  // startpakken. Den store detaljepakke hentes først ved en funktion, der
  // faktisk behøver zone-, konto-, tur-, assistent- eller zoomdetaljer.
  renderRanking();performance.mark?.('ravradar:ranking-ready');
  await yieldToBrowser();
  performance.mark?.('ravradar:ready');
  coreViewReady=true;
  completeInitialDataReady(true);
  const linkedZoneParams = new URLSearchParams(location.search);
  const linkedZoneId = [...linkedZoneParams.keys()].length === 1 ? linkedZoneParams.get('zone') : null;
  if (linkedZoneId && forecastShareUserIntent === 0 && !state.selectedZone) {
    const linkedZone = zones.features.find(({ properties }) => properties.id === linkedZoneId && properties.zoneStatus === 'active');
    if (linkedZone) openZone(linkedZone.properties);
  }
  openForecastShareSelection({incoming:incomingForecastShare,controller:mapForecast,zones:state.zones,
    setMode,openZone,notice:showForecastShareNotice,language:getLanguage(),
    isStillRequested:()=>forecastShareUserIntent===0&&!state.selectedZone});
  window.dispatchEvent(new CustomEvent('ravradar:ready',{detail:{generatedAt:activeLandingView?.generatedAt||conditions.generatedAt||null,datasetId:activeLandingView?.datasetId||conditions.datasetId||null}}));
  const forecastCompleted=await renderNationalForecast();
  if(forecastCompleted)performance.mark?.('ravradar:forecast-ready');
  // Vind- og strømpile kommer fortsat efter de centrale prognosevisninger,
  // men installationen må ikke afhænge af browserens vurdering af "ledig tid".
  // requestIdleCallback kan blive udskudt kraftigt i baggrundsfaner og på pressede
  // enheder. En almindelig timer gør arbejdet deterministisk uden at flytte det
  // tilbage foran rangliste, første paint eller 5-dagesprognosen.
  let flowArrowAttempts=0;
  const installArrows=()=>{
    if(state.flowArrows)return;
    if(state.conditions?.emergencyDetailsDeferred)return;
    flowArrowAttempts+=1;
    performance.mark?.('ravradar:flow-arrows-started');
    try{
      const arrows=installFlowArrows(map,state.zones,id=>mapConditions().zones?.[id]||{},coastalPartsForMap,{forecastForMap:flowForecastForMap,currentArrowCoastForMap});
      state.flowArrows=arrows;
      // The visible viewport can legitimately contain no admitted arrows.
      // Current admission is reported by the layer after its coast check.
      arrows.ready.then(verified=>{
        if(state.flowArrows!==arrows)return;
        if(!verified){
          performance.mark?.('ravradar:flow-arrows-failed');
          window.dispatchEvent(new CustomEvent('ravradar:flow-arrows-failed',{detail:{message:'Strømpilenes kystgrundlag kunne ikke verificeres.'}}));
          return;
        }
        performance.mark?.('ravradar:flow-arrows-ready');
        window.dispatchEvent(new CustomEvent('ravradar:flow-arrows-ready',{detail:arrows.counts()}));
      });
    }catch(error){
      performance.mark?.('ravradar:flow-arrows-failed');
      console.error('Vind- og strømpile kunne ikke vises',error);
      window.dispatchEvent(new CustomEvent('ravradar:flow-arrows-failed',{detail:{message:error?.message||String(error),attempt:flowArrowAttempts}}));
      if(flowArrowAttempts<2)setTimeout(installArrows,750);
    }
  };
  setTimeout(installArrows,0);
  map.on('zoomend',()=>{if(!activeLandingView&&map.getZoom()>=9&&!mapFrame())void ensureConditionDetails().catch(error=>console.error('Lokale kortdetaljer kunne ikke hentes',error));});
  updatePublicDataStatus(conditions);
  syncPendingObservations().catch(()=>{});updateTripUi();
} catch(error){console.error(error);infoPanel.hidden=false;infoPanel.innerHTML=`<div class="notice">${t('data.couldNotLoad')}</div>`;dataStatus.textContent=t('data.loadError');}
finally{completeInitialDataReady(coreViewReady);}

// Versionsmanifest + sikker service-worker-opdatering.
function currentAppVersion() {
  const versionText=String(globalThis.RAVRADAR_VERSION||document.querySelector('#appVersion')?.textContent||'').trim();
  if(!/^\d+\.\d+\.\d+$/.test(versionText))throw new Error('RavRadars appversion mangler eller er ugyldig.');
  return versionText;
}
const TRIP_EVIDENCE_INTEGRATION_V3 = true;

function staticPublicCoastalParts(){
  return Object.fromEntries(Object.entries(state.zones?.coastalParts?.zones||{}).flatMap(([zoneId,parts])=>
    parts.map(part=>[part.partId,{zoneId,name:part.name||part.partId}])));
}
async function preparePublicTripStart() {
  const hourMs = 3600000;
  const visibleTime = activeLandingView?.time ?? state.conditions?.publicRuntimeAvailability?.selectedReferenceAt;
  if (Date.parse(visibleTime) !== Math.floor(Date.now() / hourMs) * hourMs) {
    await reevaluateConditionRuntime();
  }
  await ensureFullEvidence();
  const startedAt = Date.now();
  if (!state.conditions.available || Date.parse(state.conditions.publicRuntimeAvailability?.selectedReferenceAt)
    !== Math.floor(startedAt / hourMs) * hourMs) throw new Error(t('data.loadError'));
  return new Date(startedAt).toISOString();
}

function publicTripEvidenceContext(selection = null) {
  const continuing=activeManifest?.detailDelivery?.mapHoursLandingSchema===1
    &&publicTripEvidenceRuntime?.active()&&!state.conditions.available;
  const partsById = continuing?staticPublicCoastalParts():state.conditions?.coastalParts?.parts||{};
  const coastalParts = Object.entries(partsById)
    .filter(([, part]) => part?.zoneId)
    .map(([id, part]) => ({ id, zoneId: part.zoneId, name: part.name || id }));
  const zonesWithParts = new Set(coastalParts.map(part => part.zoneId));
  const zones = (state.zones?.features || [])
    .map(feature => feature?.properties)
    .filter(zone => zone?.id && zonesWithParts.has(zone.id))
    .map(zone => ({ id: zone.id, name: zone.name || zone.id }))
    .sort((left, right) => left.name.localeCompare(right.name, getLocale()));
  if (!zones.length || !coastalParts.length) throw new Error('Kystdelene er ikke klar endnu.');
  if(continuing)return {zones,coastalParts};

  const selectedZoneId = state.selectedZone?.id;
  const zoneId = selection?.zoneId || (zones.some(zone => zone.id === selectedZoneId) ? selectedZoneId : zones[0].id);
  const recommendedPartId = state.selectedZone?.id === zoneId ? localZoneScore(state.selectedZone)?.localPartId : null;
  const coastalPartId = selection?.coastalPartId
    || (coastalParts.some(part => part.id === recommendedPartId && part.zoneId === zoneId) ? recommendedPartId : null)
    || coastalParts.find(part => part.zoneId === zoneId)?.id;
  const coastalPart = partsById[coastalPartId];
  if (!coastalPart) throw new Error('Den valgte kyststrækning findes ikke længere. Vælg område og kyststrækning igen.');

  const appVersion = currentAppVersion();
  const modelBinding = state.conditions?.ravScoreRuntime?.modelBinding;
  try {
    assertRavScoreModelBinding(modelBinding, 'Turens aktive RavScore-modelbinding');
  } catch {
    throw new Error('RavScore-modelbindingen er ikke klar endnu.');
  }
  const mode = selection?.mode || state.mode;
  const evidence = selection
    ? publicTripHourEvidence({ manifest: activeManifest, conditions: state.conditions, coastalPartId, mode })
    : { conditions: state.conditions, coastalPart };
  return {
    mode,
    zoneId,
    coastalPartId,
    // Turgrundlaget skal bindes til hele det aktive, hashbærende manifest.
    // En lokal delprojektion her ville miste evidenstillid og nødvisningsbinding.
    manifest: activeManifest,
    ...evidence,
    zones,
    coastalParts,
    appVersion,
    modelVersion: modelBinding.modelId,
    modelBinding
  };
}

function userDataContext() {
  const zones = (state.zones?.features || []).map(feature => feature?.properties).filter(zone => zone?.id);
  const coastalParts = Object.entries(state.conditions?.coastalParts?.parts||(activeLandingView?staticPublicCoastalParts():{})).map(([id, part]) => ({ id, zoneId:part?.zoneId, name:part?.name || id }));
  const selectedPart = state.selectedZone ? buildLocalZoneScore({ coastalParts:state.conditions?.coastalParts, zoneId:state.selectedZone.id, mode:state.mode }) : null;
  const selectedPartId=selectedPart?.localPartId||activeLandingView?.compact.zones[state.selectedZone?.id]?.[state.mode]?.winningPartId||null;
  return { mode:state.mode, zoneId:state.selectedZone?.id || zones[0]?.id || null, coastalPartId:selectedPartId, zones, coastalParts };
}

publicTripEvidenceRuntime = createPublicTripEvidenceRuntime({
  getContext: publicTripEvidenceContext,
  prepareStart: preparePublicTripStart,
  persist: submitTripEvidenceObservation
});
async function recoverTripEvidence() {
  if (navigator.onLine === false) return;
  const identity = tripFeedbackIdentity();
  const feedback = tripFeedback;
  let result;
  try {
    result = await publicTripEvidenceRuntime.flush();
  } catch {
    return;
  }
  if (!isCurrentTripFeedbackIdentity(identity) || tripFeedback !== feedback) return;
  const confirmed = result.confirmedTripIds;
  const received = feedback?.key === 'trip.status.queued'
    ? confirmed.includes(feedback.tripId)
    : !feedback && !tripActionPending && !publicTripEvidenceRuntime.active() && confirmed.length === 1 && result.failed === 0;
  if (received) {
    tripFeedback = { identity, key: 'trip.status.submitted' };
    updateTripUi();
  }
}
window.addEventListener('online', recoverTripEvidence);
let tripDialogIdentity = authIdentityEpoch();
onAuthChange(() => {
  const identity = authIdentityEpoch();
  if (identity !== tripDialogIdentity) {
    tripDialogIdentity = identity;
    for (const dialog of document.querySelectorAll('dialog.trip-evidence-dialog[open]')) {
      dialog.close('account-changed');
    }
  }
  queueMicrotask(() => {
    updateTripUi();
    recoverTripEvidence();
  });
});
updateTripUi();
recoverTripEvidence();
void TRIP_EVIDENCE_INTEGRATION_V3;
