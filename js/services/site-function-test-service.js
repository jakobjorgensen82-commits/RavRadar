import { currentSession, requireFreshSession, testConnection } from './auth-service.js?v=4.0.603&auth-tabs=20261129';
import { adminStorageHealth } from './admin-document-store.js?v=4.0.603&auth-tabs=20261129';
import { askRavRadar, classifyRavQuestion } from './rav-assistant.js?v=4.0.603';
import { t } from '../i18n.js?v=4.0.603';
import {
 loadConditionDetails,
 loadConditions,
 loadDataManifest,
 loadZones,
 mergeConditionDetails,
} from './data-service.js?v=4.0.603&ui=admin-model-startup-20261101';

const TIMEOUT_MS=20000;
const now=()=>performance.now();
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const timeout=(promise,ms,label)=>Promise.race([promise,new Promise((_,reject)=>setTimeout(()=>reject(new Error(`${label} svarede ikke inden ${Math.round(ms/1000)} sekunder.`)),ms))]);
const fetchOk=async url=>{const started=now();let response;try{response=await timeout(fetch(url,{cache:'no-store',headers:{'Cache-Control':'no-cache'}}),TIMEOUT_MS,`Hentning af ${url}`);}catch(error){error.fetchFailureType=/svarede ikke inden/i.test(error.message)?'timeout':'network';error.url=url;throw error;}if(!response.ok){const error=new Error(`${url} svarede HTTP ${response.status}`);error.fetchFailureType=response.status===404?'missing':'http';error.status=response.status;error.url=url;throw error;}return{response,ms:Math.round(now()-started)};};
const waitFor=async(fn,{ms=TIMEOUT_MS,label='Betingelsen'}={})=>{const started=Date.now();while(Date.now()-started<ms){const value=await fn();if(value)return value;await sleep(120);}throw new Error(`${label} blev ikke opfyldt inden ${Math.round(ms/1000)} sekunder.`);};

function normalizeDetail(value){
 if(typeof value==='string')return{detail:value,metrics:null,status:'passed'};
 if(value&&typeof value==='object')return{detail:value.detail||'Bestået',metrics:value.metrics||null,status:value.status||'passed'};
 return{detail:'Bestået',metrics:null,status:'passed'};
}
async function executeStep(category,name,fn,onProgress){
 const started=now();onProgress({phase:'started',category,name});let result;
 try{const normalized=normalizeDetail(await fn());result={category,name,status:normalized.status,detail:normalized.detail,metrics:normalized.metrics,ms:Math.round(now()-started)};}
 catch(error){result={category,name,status:'failed',detail:error?.message||String(error),metrics:error?.metrics||null,ms:Math.round(now()-started)};}
 onProgress({phase:'finished',category,name,result});return result;
}
function createFrame(){const frame=document.createElement('iframe');frame.title='RavRadar automatisk funktionstest';frame.setAttribute('aria-hidden','true');Object.assign(frame.style,{position:'fixed',left:'-10000px',top:'0',width:'1280px',height:'900px',border:'0',visibility:'hidden'});document.body.append(frame);return frame;}
async function loadPublicFrame(runId){
 const frame=createFrame(),errors=[],rejections=[];let loaded=false;
 frame.addEventListener('load',()=>{loaded=true;try{frame.contentWindow.addEventListener('error',event=>errors.push(event.message||'Ukendt JavaScript-fejl'));frame.contentWindow.addEventListener('unhandledrejection',event=>rejections.push(event.reason?.message||String(event.reason)));}catch{}},{once:true});
 frame.src=`./index.html?ravradarSiteTest=${encodeURIComponent(runId)}&t=${Date.now()}`;
 await waitFor(()=>loaded&&frame.contentDocument?.readyState!=='loading',{label:'Den offentlige testside'});return{frame,errors,rejections};
}

async function loadAdminFrame(runId){
 const frame=createFrame(),errors=[],rejections=[],dialogs=[],permissionDenials=[];let loaded=false;
 frame.addEventListener('load',()=>{loaded=true;try{
  const win=frame.contentWindow;
  win.addEventListener('error',event=>errors.push(event.message||'Ukendt admin-JavaScript-fejl'));
  win.addEventListener('unhandledrejection',event=>rejections.push(event.reason?.message||String(event.reason)));
  win.addEventListener('ravradar:test-permission-denied',event=>permissionDenials.push(event.detail||{}));
  // Browserdialoger fra en isoleret test må aldrig blokere den synlige adminside.
  win.alert=message=>dialogs.push({type:'alert',message:String(message)});
  win.confirm=message=>{dialogs.push({type:'confirm',message:String(message)});return false;};
  win.prompt=message=>{dialogs.push({type:'prompt',message:String(message)});return null;};
 }catch{}},{once:true});
 frame.src=`./admin.html?ravradarAdminSiteTest=${encodeURIComponent(runId)}&t=${Date.now()}`;
 const started=Date.now();
 await waitFor(()=>loaded&&frame.contentDocument?.body?.classList.contains('admin-unlocked'),{ms:15000,label:'Den isolerede admin-testside blev låst op'});
 const waterTab=frame.contentDocument.querySelector('[data-tab="waterStations"]');
 if(!waterTab)throw new Error('Vandstandskildefanen mangler i admin.');
 waterTab.click();
 await waitFor(()=>frame.contentDocument.querySelector('#routingZone')&&frame.contentDocument.querySelector('#stationRoutingMap'),{ms:15000,label:'Vandstandskilder og central administratorrouting'});
 const waterReadyMs=Date.now()-started;
 const waterText=frame.contentDocument.querySelector('#adminContent')?.textContent||'';
 if(!/Brug administratorvalgte stationer for denne zone/.test(waterText))throw new Error('Administratoroverride var ikke klar, da vandstandsfanen blev aktiveret.');
 await waitFor(()=>loaded&&frame.contentDocument?.body?.dataset?.adminReady==='true',{ms:45000,label:'Den isolerede admin-testside blev færdiginitialiseret'});
 return{frame,errors,rejections,dialogs,permissionDenials,waterReadyMs};
}
function publicSnapshot(frame){const doc=frame.contentDocument;return{hasMap:Boolean(doc?.querySelector('#map')),mapRendered:Boolean(doc?.querySelector('#map .leaflet-map-pane, #map .leaflet-container, #map .leaflet-pane')),rankingText:doc?.querySelector('#ranking')?.textContent?.trim()||'',forecastText:doc?.querySelector('#nationalForecastContent')?.textContent?.trim()||'',dataStatus:doc?.querySelector('#dataStatus')?.textContent?.trim()||'',version:doc?.querySelector('#appVersion')?.textContent?.trim()||'',assistant:Boolean(doc?.querySelector('#assistantButton')),modeButtons:doc?.querySelectorAll('.mode-button').length||0};}
function resourceSummary(frame){
 try{
  const entries=frame.contentWindow.performance.getEntriesByType('resource');
  const rows=entries.map(entry=>({url:entry.name,name:new URL(entry.name,location.href).pathname.split('/').slice(-2).join('/'),ms:Math.round(entry.duration||0),bytes:Number(entry.transferSize||0),decodedBytes:Number(entry.decodedBodySize||0),responseEnd:Math.round(entry.responseEnd||0),initiatorType:entry.initiatorType||'unknown',fromCache:Number(entry.transferSize||0)===0&&Number(entry.decodedBodySize||0)>0}));
  const incomplete=rows.filter(x=>x.responseEnd<=0&&x.ms<=0&&!/leaflet|tile\.openstreetmap/i.test(x.url));
  const slow=[...rows].sort((a,b)=>b.ms-a.ms).slice(0,10);
  return{count:rows.length,incomplete,slow,rows};
 }catch{return{count:0,incomplete:[],slow:[],rows:[]};}
}
function marks(frame){
 try{const perf=frame.contentWindow.performance;const origin=perf.timeOrigin;return Object.fromEntries(perf.getEntriesByType('mark').filter(x=>x.name.startsWith('ravradar:')).map(x=>[x.name.replace('ravradar:',''),Math.round(x.startTime)]));}catch{return{};}
}
function syntheticAssistantContext(zones,conditions){return{mode:'waders',zones,conditions,zone:null,weather:{windSpeedMps:4.2,waveHeightM:0.4,currentSpeedMps:0.18,waterLevelCm:-8},history:{},result:null};}
async function assetClosure(){
 const htmlFiles=['./index.html','./admin.html'];const discovered=new Set();
 for(const page of htmlFiles){const text=await (await fetchOk(page)).response.text();for(const match of text.matchAll(/(?:src|href)=["']([^"'#?]+)(?:\?[^"']*)?["']/g)){const ref=match[1];if(ref.startsWith('http')||ref.startsWith('mailto:')||ref==='/'||ref.startsWith('data:'))continue;discovered.add(new URL(ref,new URL(page,location.href)).pathname.replace(/^.*\/RavRadar\//,'./').replace(/^\//,'./'));}}
 const moduleQueue=['./bootstrap.js','./js/ui/admin-dashboard.js'],seen=new Set();
 while(moduleQueue.length){const url=moduleQueue.shift();if(seen.has(url))continue;seen.add(url);const {response}=await fetchOk(url);const source=await response.text();discovered.add(url);for(const match of source.matchAll(/(?:from\s*|import\s*\()["']([^"']+)["']/g)){const spec=match[1];if(!spec.startsWith('.'))continue;const child=new URL(spec,new URL(url,location.href)),base=location.pathname.replace(/admin\.html.*$/,'');const relative='.'+child.pathname.slice(Math.max(0,base.length-1));if(!seen.has(relative))moduleQueue.push(relative);}}
 const failures=[];for(const url of discovered){try{await fetchOk(url);}catch(error){failures.push({url,type:error.fetchFailureType||'network',status:error.status||null,message:error.message});}}
 if(failures.length){const counts=failures.reduce((a,x)=>(a[x.type]=(a[x.type]||0)+1,a),{}),labels={missing:'Manglende fil (404)',timeout:'Timeout',network:'Netværksfejl',http:'HTTP-fejl'};const detail=failures.slice(0,8).map(x=>`${labels[x.type]||x.type}: ${x.url}${x.status?` (HTTP ${x.status})`:''}`).join(' | ');const error=new Error(`Deploykontrol fejlede: ${detail}`);error.metrics={failureCounts:counts,failures};throw error;}
 return`${discovered.size} HTML-, CSS-, script- og modulreferencer kunne hentes. Ingen 404, timeout eller netværksfejl.`;
}
async function verifyCriticalResources(){
 const manifest=await loadDataManifest();
 const archive=manifest?.publicConditionDetailsArchive;
 let detail='./data/live/public-condition-details.json';
 if(archive!==undefined){
  if(!archive||archive.kind!=='gzip-single-v1'||!/^[a-f0-9]{64}$/.test(archive.sha256)
    ||archive.path!=='./public-condition-details-'+archive.sha256+'.json.gz')throw new Error('Det offentlige vejrarkiv har en ugyldig adresse.');
  detail='./data/live/'+archive.path.slice(2);
 }
 const critical=['./bootstrap.js','./app.js','./style.css','./data/live/manifest.json','./data/live/public-conditions.json',detail,'./data/live/coastal-parts-v2.json','./data/zones.geojson'];const timings=[];
 for(const url of critical){const {ms}=await fetchOk(url);timings.push({url,ms});}
 return timings;
}
async function exerciseAdminTabs(frame){
 const doc=frame.contentDocument,tabs=[...doc.querySelectorAll('[data-tab]')].filter(x=>!x.hidden&&!x.disabled);const checked=[];
 for(const tab of tabs){
  tab.click();
  await waitFor(()=>{const active=tab.classList.contains('active');const text=(doc.querySelector('#adminContent')?.textContent||'').trim();return active&&text.length>=10;},{ms:5000,label:`Adminfanen ${tab.dataset.tab}`});
  checked.push(tab.dataset.tab);
 }
 return checked;
}

async function runFullSiteFunctionTestInternal({onProgress=()=>{}}={}){
 const runId=`site-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,startedAt=new Date().toISOString(),results=[];let publicFrame=null,adminFrame=null,publicErrors=[],publicRejections=[],adminErrors=[],adminRejections=[],zonesData=null,conditionsData=null,manifestData=null,verifiedZoneBundle=null;
 const run=async(category,name,fn)=>{const result=await executeStep(category,name,fn,onProgress);results.push(result);return result;};
 try{
  await run('Adgang og admin','Aktiv Supabase-session',async()=>{await requireFreshSession();const session=currentSession();if(!session?.user?.id)throw new Error('Sessionen mangler bruger-id.');return`Logget ind som ${session.user.email||session.user.id}.`;});
  await run('Adgang og admin','Forbindelse til Supabase',async()=>{const result=await testConnection();if(!result.ok)throw new Error(result.error||'Forbindelsestesten fejlede.');return'Supabase svarer med den eksisterende opsætning.';});
  await run('Offentlig side','Åbn offentlig side i browser',async()=>{const loaded=await loadPublicFrame(runId);publicFrame=loaded.frame;publicErrors=loaded.errors;publicRejections=loaded.rejections;const snapshot=publicSnapshot(publicFrame);if(!snapshot.hasMap)throw new Error('Kortets HTML-element mangler.');return{detail:'Den offentlige side blev åbnet i en rigtig, isoleret browserramme.',metrics:snapshot};});
  await run('Offentlig side','Kort og zonefarver renderes',async()=>{await waitFor(()=>{const s=publicSnapshot(publicFrame);return s.mapRendered&&s.rankingText&&!/indlæser/i.test(s.rankingText);},{label:'Kort og rangliste'});const s=publicSnapshot(publicFrame);if(/ingen data|kunne ikke/i.test(s.dataStatus))throw new Error(`Datastatus: ${s.dataStatus}`);return{detail:'Kortet blev renderet, og ranglisten blev udfyldt.',metrics:{...s,marks:marks(publicFrame)}};});
  // The first static coast read is bounded at 30 s; allow its real terminal
  // event plus compilation, while retaining actual wind/current DOM checks.
  await run('Offentlig side','Vind- og strømpile renderes',async()=>{await waitFor(()=>{const profile=marks(publicFrame);return profile['flow-arrows-ready']||profile['flow-arrows-failed'];},{ms:35000,label:'Pilelagets slutstatus'});const profile=marks(publicFrame);if(profile['flow-arrows-failed'])throw new Error('Pilelaget meldte fejl under installationen.');const doc=publicFrame.contentDocument,wind=doc.querySelectorAll('.flow-arrow.wind').length,current=doc.querySelectorAll('.flow-arrow.current').length;if(wind<1)throw new Error('Ingen vindpile blev fundet på kortet.');if(current<1)throw new Error('Ingen verificerede strømpile blev fundet på kortet.');return{detail:`Kortet viser ${wind} vindpile og ${current} verificerede strømpile.`,metrics:{wind,current,readyAt:profile['flow-arrows-ready']}};});
  await run('Offentlig side','Jagtform kan skiftes',async()=>{const buttons=[...publicFrame.contentDocument.querySelectorAll('.mode-button')];if(buttons.length<2)throw new Error('Begge jagtformer findes ikke.');buttons[1].click();await sleep(150);if(buttons[1].getAttribute('aria-pressed')!=='true')throw new Error('Skift til strandjagt blev ikke registreret.');buttons[0].click();return'Waders og strand kan vælges, og den aktive tilstand ændres.';});
  await run('Offentlig side','5-dages prognose renderes',async()=>{await waitFor(()=>{const text=publicSnapshot(publicFrame).forecastText;return text&&!/indlæser/i.test(text);},{label:'5-dages prognosen'});if(publicSnapshot(publicFrame).forecastText.length<20)throw new Error('5-dages prognosen indeholder for lidt indhold.');return'5-dages prognosen blev udfyldt.';});
  await run('Data og prognoser','Manifest og offentlig prognose er samme verificerede datasæt',async()=>{const started=now();manifestData=await loadDataManifest();if(!manifestData)throw new Error('Manifestets bindings- eller integritetskontrakt kunne ikke verificeres.');conditionsData=await loadConditions({manifest:manifestData});if(conditionsData?.available!==true)throw new Error('Startpakken kunne ikke verificeres mod manifestets hash, byteantal og modelbinding.');const elapsed=Math.round(now()-started),availability=conditionsData.publicRuntimeAvailability,ageHours=availability?.ageHours,ageReferenceAt=availability?.ageReferenceAt,runtimeMode=availability?.mode,sourceAge=availability?.weatherSourceAge;if(!Number.isFinite(ageHours)||!Number.isFinite(Date.parse(ageReferenceAt||'')))throw new Error('Datasættet mangler en gyldig konservativ vejrreference.');if(runtimeMode!=='FRESH'&&runtimeMode!=='EMERGENCY_LAST_COMPLETE')throw new Error('Startpakken mangler en verificeret offentlig runtime-tilstand.');const warning=runtimeMode==='EMERGENCY_LAST_COMPLETE';return{status:warning?'warning':'passed',detail:`Datasæt ${manifestData.datasetId} er hash-, byte- og modelbundet; den konservative vejrreference er ${ageHours.toFixed(1)} timer gammel (${sourceAge.knownCount}/${sourceAge.totalCount} sammenlignelige kildealdre, ${sourceAge.unknownComparableAgeCount} ukendte)${warning?' i verificeret nøddrift':''}.`,metrics:{verifiedStartupMs:elapsed,ageHours:Number(ageHours.toFixed(2)),ageReferenceAt,datasetId:manifestData.datasetId,runtimeMode,knownSourceAgeCount:sourceAge.knownCount,unknownComparableAgeCount:sourceAge.unknownComparableAgeCount,totalSourceAgeCount:sourceAge.totalCount}};});
  await run('Data og prognoser','Zoneregister, kystdele og prognosedækning',async()=>{
    verifiedZoneBundle=await loadZones({manifest:manifestData});
    zonesData=verifiedZoneBundle;
    const count=zonesData.features.length;
    const partCount=verifiedZoneBundle.coastalParts.partCount;
    if(count!==210)throw new Error(`Zoneregisteret har ${count} aktive zoner i stedet for 210.`);
    if(partCount!==673)throw new Error(`Kystdelspakken har ${partCount} dele i stedet for 673.`);
    const missing=zonesData.features.filter(({properties})=>!Object.hasOwn(conditionsData?.zones??{},properties.id));
    if(missing.length)throw new Error(`${missing.length} zoner mangler i startpakken.`);
    return `${count} aktive zoner og ${partCount} kystdele er bundet til det aktuelle landsdatasæt.`;
  });
  await run('Data og prognoser','Progressiv detaljepakke',async()=>{
    const started=now();
    const partitioned=Boolean(manifestData?.detailDelivery);
    const zoneId=zonesData?.features?.[0]?.properties?.id;
    if(partitioned&&!zoneId)throw new Error('Zoneregisteret gav ingen aktiv zone at afprøve.');
    const details=partitioned
      ? await loadConditionDetails({manifest:manifestData,zoneId})
      : await loadConditionDetails({manifest:manifestData,conditions:conditionsData});
    const verified=mergeConditionDetails(conditionsData,details);
    const reference=verified.publicRuntimeAvailability.selectedReferenceAt;
    const testedZones=partitioned?[verified.zones[zoneId]]:Object.values(verified.zones);
    const futureRows=testedZones.flatMap(zone=>zone?.forecast?.hourly??[]).filter(row=>row.time>reference);
    if(futureRows.length<1)throw new Error('Detaljepakken indeholder ingen verificeret fremtidig prognosetime.');
    if(!partitioned)conditionsData=verified;
    return{
      detail:partitioned
        ? `Zonen ${zoneId} har ${futureRows.length} verificerede fremtidige timer i den offentlige detaljepakke.`
        : 'Femdøgnsprognose og kystdelsdetaljer bestod samme hash-, byte-, body-hash-, model- og referencebinding.',
      metrics:{detailsMs:Math.round(now()-started),futureRows:futureRows.length,...(partitioned?{zoneId}:{})}
    };
  });
  await run('Spørg RavRadar','Hensigtsforståelse',async()=>{const cases=[['Hvilket udstyr skal jeg bruge?','equipment'],['Hvor er det bedste sted i morgen?','best-place'],['Bedste tidspunkt i dag?','best-time'],['Hvorfor er scoren lav?','score'],['Er det sikkert?','safety'],['Hvordan vender strømmen?','current']];const wrong=cases.filter(([q,intent])=>classifyRavQuestion(q)!==intent);if(wrong.length)throw new Error(`Forkert forståelse af: ${wrong.map(x=>x[0]).join(' | ')}`);return`${cases.length} almindelige spørgsmål blev forstået korrekt.`;});
  await run('Spørg RavRadar','Svar om udstyr og ukendte spørgsmål',async()=>{
    const context=syntheticAssistantContext(zonesData,conditionsData);
    const options={localOnly:true,language:'da'};
    const equipment=await askRavRadar('Hvilket udstyr skal jeg bruge?',context,options);
    const unknown=await askRavRadar('Hvad er meningen med lilla elefanter?',context,options);
    if(!/lygte|briller|waders|handsker/i.test(equipment))throw new Error('Udstyrssvaret indeholder ikke konkret udstyr.');
    if(unknown!==t('assistant.refusal',{},'da'))throw new Error('Et spørgsmål uden for ravjagt fik ikke den aftalte afgrænsning.');
    return'Udstyr giver konkret vejledning, og spørgsmål uden for ravjagt afgrænses ærligt.';
  });
  await run('Spørg RavRadar','Landsdækkende prognosesvar',async()=>{
    const context=syntheticAssistantContext(zonesData,conditionsData);
    const answer=await askRavRadar('Bedste sted i morgen?',context,{localOnly:true,language:'da'});
    if(!/^1\. .+områdescore [0-9]+.+[0-9]{2}\.[0-9]{2}/m.test(answer))throw new Error('Svaret rangerer ikke konkrete steder og tidspunkter.');
    return'Spørgsmålet om bedste sted bruger hele landsprognosen.';
  });
  await run('Adgang og admin','Adminfaner åbner aktivt',async()=>{const loaded=await loadAdminFrame(runId);adminFrame=loaded.frame;adminErrors=loaded.errors;adminRejections=loaded.rejections;const required=['dashboard','weather','waterStations','zones','coastlineEditor','directionAudit','observations','history','learning','users','handbook','documentation','system'],available=new Set([...adminFrame.contentDocument.querySelectorAll('[data-tab]')].map(x=>x.dataset.tab)),missing=required.filter(x=>!available.has(x));if(missing.length)throw new Error(`Mangler adminfaner: ${missing.join(', ')}.`);const dashboardTab=adminFrame.contentDocument.querySelector('[data-tab="dashboard"]');if(!dashboardTab)throw new Error('Dashboardfanen mangler i admin.');dashboardTab.click();const siteTestButton=await waitFor(()=>{const button=adminFrame.contentDocument.querySelector('#runSiteFunctionTest');return button&&!button.disabled&&button.offsetParent!==null?button:null;},{ms:10000,label:'Dashboardets klikbare knap til samlet funktionstest'});if(!siteTestButton)throw new Error('Knappen til samlet funktionstest mangler på overblikket.');const checked=await exerciseAdminTabs(adminFrame);const doc=adminFrame.contentDocument;const reachability=[];const clickTab=name=>doc.querySelector(`[data-tab="${name}"]`)?.click();clickTab('handbook');await waitFor(()=>doc.querySelector('#handbookReviewQueue')&&doc.querySelector('#handbookLocalDrafts'),{ms:10000,label:'Håndbogens reviewkø og nødkladder'});reachability.push('håndbogsreview');clickTab('documentation');await waitFor(()=>doc.querySelectorAll('.open-doc').length>=5,{ms:5000,label:'Dokumentationscenterets dokumentindgange'});reachability.push('dokumentationscenter');clickTab('learning');await waitFor(()=>/ændrer ikke den offentlige RavScore|scoreændring kræver/i.test(doc.querySelector('#adminContent')?.textContent||''),{ms:5000,label:'Tydelig skrivebeskyttet kalibreringsstatus'});reachability.push('skrivebeskyttet kalibreringsgrundlag');const issues=[...adminErrors,...adminRejections].filter(Boolean);if(issues.length)throw new Error(issues.slice(0,5).join(' | '));const denied=loaded.permissionDenials||[];const dialogs=loaded.dialogs||[];if(denied.length||dialogs.length)throw new Error(`Admin-testen udløste ${denied.length} rettighedsafvisninger og ${dialogs.length} browserdialoger: ${[...denied.map(x=>x.message),...dialogs.map(x=>x.message)].slice(0,3).join(' | ')}`);return{detail:`${checked.length} synlige adminfaner blev åbnet. Vandstandskilder og administratorvalg var klar efter ${loaded.waterReadyMs} ms, før resten af admin var færdig.`,metrics:{checkedTabs:checked,reachability,waterStationsReadyMs:loaded.waterReadyMs}};});
  await run('Adgang og admin','Centrale adminmoduler i deploy',async()=>assetClosure());
  await run('Supabase-lagring','Central lageroversigt',async()=>{
    const keys=['water-level-station-routing','direction-reviews','coastline-overrides'];
    const health=await adminStorageHealth(keys);
    if(!health.ok)throw new Error(health.error||'Mindst ét aktivt centraldokument kunne ikke læses.');
    const missing=keys.filter(key=>{const row=health.documents?.[key];return !row?.ok||!row.exists||!Number.isSafeInteger(row.version)||row.version<1;});
    if(missing.length)throw new Error('Central post eller version kunne ikke bekræftes: '+missing.join(', '));
    return 'Alle tre centrale dokumenter kunne læses med deres versionsnummer.';
  });
  await run('Deploy og opdatering','Service worker og versionssammenhæng',async()=>{const stamp=Date.now();const [{response:swRes},{response:vRes}]=await Promise.all([fetchOk(`./service-worker.js?audit=${stamp}`),fetchOk(`./version.json?audit=${stamp}`)]);const [sw,version]=await Promise.all([swRes.text(),vRes.json()]),current=String(version.version||'');if(!current)throw new Error('version.json mangler version.');const publicVersion=publicSnapshot(publicFrame).version;const adminVersion=adminFrame?.contentDocument?.querySelector('.admin-version')?.textContent?.trim()||'';const swVersion=sw.match(/APP_VERSION\s*=\s*["']([^"']+)/)?.[1]||'';const mismatches=[['offentlig side',publicVersion],['admin',adminVersion],['service worker',swVersion]].filter(([,value])=>value!==current);if(mismatches.length)throw new Error(`Versionsuoverensstemmelse: version.json=${current}; ${mismatches.map(([name,value])=>`${name}=${value||'mangler'}`).join('; ')}`);if(!/network|fetch/i.test(sw))throw new Error('Service workeren mangler synlig netværksstrategi.');return`Offentlig side, admin, service worker og version.json bruger alle ${current}.`;});
  await run('Deploy og opdatering','Browserfejl og afviste promises',async()=>{await sleep(250);const issues=[...publicErrors,...publicRejections,...adminErrors,...adminRejections].filter(Boolean);if(issues.length)throw new Error(issues.slice(0,5).join(' | '));return'Den offentlige testside og den isolerede adminside registrerede ingen JavaScript-fejl eller ubehandlede promises.';});
  await run('Performance','Kritiske ressourcer og opstartsprofil',async()=>{const critical=await verifyCriticalResources(),summary=resourceSummary(publicFrame),navigation=publicFrame.contentWindow.performance.getEntriesByType('navigation')[0],profile=marks(publicFrame),domReady=Math.round(navigation?.domContentLoadedEventEnd||0),load=Math.round(navigation?.loadEventEnd||0);if(summary.incomplete.length)throw new Error(`Ufuldstændige resource-timings: ${summary.incomplete.map(x=>x.name).join(', ')}. Kritiske filer blev dog kontrolleret særskilt.`);const ready=profile.ready??load,slow=summary.slow.filter(x=>x.ms>2500);const fullConditionsUsed=summary.rows.some(x=>/\/data\/live\/conditions\.json(?:[?]|$)/.test(x.url));if(fullConditionsUsed)throw new Error('Den offentlige side hentede den fulde conditions.json i stedet for public-conditions.json.');const conditionsReady=profile['conditions-loaded']??ready,zoneReady=profile['zone-colors-ready']??conditionsReady,rankingReady=profile['ranking-ready']??zoneReady,bootstrap=profile['bootstrap-start']??0,mapShell=profile['map-shell-ready']??bootstrap;const phases={browserAndShellMs:Math.max(0,mapShell-bootstrap),networkAndDataMs:Math.max(0,conditionsReady-mapShell),calculationMs:Math.max(0,rankingReady-conditionsReady),renderingMs:Math.max(0,zoneReady-conditionsReady),totalStartupMs:ready};const bottleneck=Object.entries(phases).filter(([k])=>k!=='totalStartupMs').sort((a,b)=>b[1]-a[1])[0]||['ukendt',0];const labels={browserAndShellMs:'browser og grundside',networkAndDataMs:'netværk og data',calculationMs:'beregning/rangliste',renderingMs:'rendering/zonefarver'};const detail=`Samlet opstart ${ready} ms. Netværk/data ${phases.networkAndDataMs} ms, beregning ${phases.calculationMs} ms og rendering ${phases.renderingMs} ms. Største målte del: ${labels[bottleneck[0]]||bottleneck[0]} (${bottleneck[1]} ms).`;return{status:ready>5000||slow.length?'warning':'passed',detail,metrics:{domReadyMs:domReady,loadMs:load,readyMs:ready,phases,marks:profile,criticalResources:critical,resourceCount:summary.count,slowest:summary.slow}};});
 }finally{if(publicFrame?.isConnected)publicFrame.remove();if(adminFrame?.isConnected)adminFrame.remove();}
 const categories={};for(const result of results){categories[result.category]??={passed:0,warning:0,failed:0,total:0};categories[result.category].total++;categories[result.category][result.status]=(categories[result.category][result.status]||0)+1;}
 return{runId,startedAt,finishedAt:new Date().toISOString(),ok:results.every(x=>x.status!=='failed'),results,categories,summary:{passed:results.filter(x=>x.status==='passed').length,warnings:results.filter(x=>x.status==='warning').length,failed:results.filter(x=>x.status==='failed').length,total:results.length}};
}

export async function runFullSiteFunctionTest(options={}){const onProgress=typeof options.onProgress==='function'?options.onProgress:()=>{},globalTimeoutMs=Number(options.globalTimeoutMs)||240000;return timeout(runFullSiteFunctionTestInternal({...options,onProgress}),globalTimeoutMs,'Den samlede sitetest');}
