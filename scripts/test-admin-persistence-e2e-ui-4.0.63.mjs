import assert from 'node:assert/strict';
import fs from 'node:fs';
import {runInNewContext} from 'node:vm';

const store=fs.readFileSync('js/services/admin-document-store.js','utf8');
const isolatedPersistence=fs.readFileSync('js/services/persistence-test-service.js','utf8');
const dashboard=fs.readFileSync('js/ui/admin-dashboard.js','utf8');
const site=fs.readFileSync('js/services/site-function-test-service.js','utf8');
const adminHtml=fs.readFileSync('admin.html','utf8');
const worker=fs.readFileSync('service-worker.js','utf8');

for(const marker of ['readAdminDocumentNow','saveAdminDocumentNow(key,payload,{writeLocal:shouldWriteLocal=true}','serverAt'])if(!store.includes(marker))throw new Error(`Admin store mangler ${marker}`);
for(const marker of ['runFullPersistenceTest','__ravradarPersistenceProbe','Originalen kunne ikke gendannes','listProfiles','listHandbookReviews'])if(!isolatedPersistence.includes(marker))throw new Error(`Isoleret persistenstest mangler ${marker}`);
for(const source of [dashboard,site])assert.doesNotMatch(source,/persistence-test-service|runFullPersistenceTest|createHandbookReviewProbe|__ravradarPersistenceProbe/);

const assets=runInNewContext(worker.slice(0,worker.indexOf("self.addEventListener('install'"))+';STATIC');
const dashboardAsset=adminHtml.match(/src="(js\/ui\/admin-dashboard\.js\?[^"]+)"/)?.[1];
const siteAsset=dashboard.match(/from '\.\.\/services\/(site-function-test-service\.js\?[^']+)'/)?.[1];
assert(assets.includes('./'+dashboardAsset));
assert(assets.includes('./js/services/'+siteAsset));

// Run both dashboard callbacks. The site callback follows the actual public
// site-test entry and executes its central-data callbacks against fake reads.
const calls=[], writes=[], observed=[];
let missing=false;
const unavailableMutation=()=>{writes.push('unexpected mutation');throw Error('Live mutation is unavailable to the test');};
const siteContext={
  Date,Math,Error,String,Object,Number,Array,Promise,
  runFullPersistenceTest:unavailableMutation,createHandbookReviewProbe:unavailableMutation,fetch:unavailableMutation,
  timeout:promise=>promise,
  async adminStorageHealth(keys){
    calls.push(...keys);
    return {ok:true,documents:Object.fromEntries(keys.map(key=>[key,{ok:true,
      exists:!missing||key!=='direction-reviews',version:7}]))};
  },
  async executeStep(category,name,callback){
    const result={category,name,status:'passed',ms:0};
    if(category==='Supabase-lagring'){
      observed.push(name);
      try{result.detail=await callback();}catch(error){result.status='failed';result.detail=error.message;}
    }
    return result;
  },
};
const from=site.indexOf('async function runFullSiteFunctionTestInternal(');
assert(from>=0);
const readSite=runInNewContext(site.slice(from).replace('export async function runFullSiteFunctionTest','async function runFullSiteFunctionTest')
  +'\nrunFullSiteFunctionTest;',siteContext);
const nodes=new Map();
const box={querySelector:()=>null,scrollIntoView:()=>{}};
const local=new Map();
const dashboardContext={
  state:{},content:{},
  document:{querySelector:selector=>selector==='#siteFunctionTestResult'?box:nodes.get(selector)??null},
  localStorage:{getItem:key=>local.get(key),setItem:(key,value)=>local.set(key,value)},
  invalidateAdminTripCount:()=>{},mountAdminTripCount:()=>{},adminTripCountCard:()=>'',adminAlarmNotice:()=>'',scoreAvailabilityCard:()=>'',esc:String,
  activePublicRavScoreState:()=>({ok:false}),activeModelUnavailableCard:()=>'',adminOverviewReadiness:()=>({}),
  retryAdminPublicRuntime:()=>{},async refreshAdminOverviewConnections(){await siteContext.adminStorageHealth(['water-level-station-routing','direction-reviews','coastline-overrides']);},
  runFullSiteFunctionTest:readSite,
  runFullPersistenceTest:unavailableMutation,saveAdminDocumentNow:unavailableMutation,
  confirm:()=>{throw Error('A read-only check must not request write permission');},
};
Object.defineProperty(dashboardContext.content,'innerHTML',{set(html){
  for(const [,id] of html.matchAll(/id="([^"]+)"/g))nodes.set('#'+id,{});
}});
const dashboardStart=dashboard.indexOf('function renderDashboard(){');
const dashboardEnd=dashboard.indexOf('\nfunction publicSourceBadge(',dashboardStart);
assert(dashboardStart>=0&&dashboardEnd>dashboardStart);
const healthStart=dashboard.indexOf('function weatherHealthDisplay(');
const healthEnd=dashboard.indexOf('function adminOverviewReadiness()',healthStart);
assert(healthStart>=0&&healthEnd>healthStart);
runInNewContext(dashboard.slice(healthStart,healthEnd)+dashboard.slice(dashboardStart,dashboardEnd)+'\nrenderDashboard();',dashboardContext);
assert(!nodes.has('#runPersistenceTest'));
await nodes.get('#verifyCentralStorage').onclick();
await nodes.get('#runSiteFunctionTest').onclick();
assert.deepEqual(calls,['water-level-station-routing','direction-reviews','coastline-overrides',
  'water-level-station-routing','direction-reviews','coastline-overrides']);
assert.deepEqual(observed,['Central lageroversigt']);
assert.deepEqual(writes,[]);
const reportKey='ravradar-last-site-test-report-v2';
assert.equal(JSON.parse(local.get(reportKey)).ok,true);
missing=true;
await nodes.get('#runSiteFunctionTest').onclick();
const rejected=JSON.parse(local.get(reportKey));
assert.equal(rejected.ok,false);
assert.match(rejected.results.find(result=>result.status==='failed').detail,/direction-reviews/);
assert.deepEqual(writes,[]);
console.log('Adminens normale kontrolknapper læser de tre centrale poster uden produktionsskrivning. Den isolerede skriveprøve findes fortsat.');
