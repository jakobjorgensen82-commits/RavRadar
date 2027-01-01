// Separate existing-D1 statistics delivery. No assistant/Supabase migration grant.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {DatabaseSync} from 'node:sqlite';
import {pathToFileURL} from 'node:url';
import {isPrivateStudyMonthlyExport} from './lib/private-trip-study-cadence.mjs';
import {ravScoreModelBinding} from '../js/core/ravscore-model-contract.js';
import {isDeepStrictEqual} from 'node:util';
import {schemaTokens,tripObservationSchemaVariant} from './prepare-cloudflare-trip-storage.mjs';
import {verifyExistingWorkerBindings,waitForWorkerHealth} from './verify-cloudflare-trip-gateway.mjs';
import {normalizeCloudflareGatewayUrl} from '../supabase/functions/_shared/trip-storage.js';
import {deployTripWorker} from './lib/trip-worker-deploy-process.mjs';
import {readTripForecastWitnessState,waitForTripStorageEdgeReadiness} from './lib/trip-storage-edge-readiness.mjs';
import {boundedFetch} from './lib/bounded-fetch.mjs';
import {verifyCloudflarePortableTripReplay} from './lib/reconcile-held-trip-erasures.mjs';
import {PORTABLE_TRIP_R2_PROBE_BUCKET,capturePortableTripR2Snapshot,roundTripPortableTripSnapshot,verifyPortableTripR2ProbeAccess} from './lib/portable-trip-r2-probe.mjs';
import {exactRelativeModuleSpecifiers} from './lib/static-module-closure.mjs';

const CONFIG='/tmp/ravradar-private-trip-study-wrangler.json';
const PLAN='/tmp/ravradar-private-trip-study-plan.json';
const INTENT='/tmp/ravradar-private-trip-study-apply-intent.json';
const JOBS_INTENT='/tmp/ravradar-private-trip-study-jobs-apply-intent.json';
const BINDING_INTENT='/tmp/ravradar-private-trip-study-job-binding-apply-intent.json';
const CATEGORICAL_INTENT='/tmp/ravradar-private-trip-study-categorical-apply-intent.json';
const INITIAL_MIGRATION='cloudflare/trip-gateway/migrations/001_trip_observations.sql';
const INITIAL_MIGRATION_SHAS=['c076a6163f9dfeb869397f354ebe955efa03cd4fb5498d10c6dfc61715ae1368',
  '24aa703cc987bf21d3a0bcadd406917cc594807a79a3ea460c0bf1092c2c7165']; // exact Git-LF/Windows bytes
const MIGRATION='cloudflare/trip-gateway/migrations/004_trip_weather_aggregate_releases.sql';
const MIGRATION_SHA='89ce282ac7ab7ced40162a6fec09032def9256a69e740bd1ecc5d1d344733332';
const JOBS_MIGRATION='cloudflare/trip-gateway/migrations/005_trip_weather_aggregate_jobs.sql';
const JOBS_MIGRATION_SHA='4a9a109cf9f7660d1852af246c1b1208c0ff3e4eba1e3acb55848ee03f827216';
const BINDING_MIGRATION='cloudflare/trip-gateway/migrations/006_trip_weather_aggregate_job_binding.sql';
const BINDING_MIGRATION_SHA='cd3cb6862e811bb01ab1279e28e8fb30f894db8c9516ef50314cd10d7cfc9d7b';
const CATEGORICAL_MIGRATION='cloudflare/trip-gateway/migrations/007_trip_weather_aggregate_categorical_policy.sql';
const CATEGORICAL_MIGRATION_SHA='02af90118f981854da39edfde264480b89966fa9f336c0e6163de361569eb67e';
const FORECAST_WITNESS_MIGRATION='cloudflare/trip-gateway/migrations/008_trip_forecast_witness.sql';
const TRIP_TABLE_SQL="select sql from sqlite_master where type = 'table' and name = 'trip_observations'";
const UUID=/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i;
const VARS=Object.freeze({TRIP_AGGREGATE_ENABLED:'false'});
// Ordinary repair #76 deployed this version without an aggregate variable. Its
// published source enables aggregation only for the exact text value 'true'.
const LEGACY_AGGREGATE_OFF_VERSION='c423bc7f-b868-4e6a-80dc-3e2e6f7a2174';
const ENABLE_VARS=Object.freeze({TRIP_AGGREGATE_ENABLED:'true'});
const ENABLE_CONFIRMATION='ENABLE_PRIVATE_UNISSUED_STUDY_ONLY';
const REFRESH_CONFIRMATION='REFRESH_PRIVATE_UNISSUED_STUDY_ONLY';
const FAILURE='PRIVATE_TRIP_STUDY_DELIVERY_FAILED';
const STATS_TABLES=['trip_weather_aggregate_categorical_policy_anchor','trip_weather_aggregate_policy_anchor','trip_weather_aggregate_releases','trip_weather_aggregate_account_charges',
  'trip_weather_aggregate_job_control','trip_weather_aggregate_jobs','trip_weather_aggregate_job_seen','trip_weather_aggregate_job_winners'];
const META_SQL="select type,name,tbl_name,sql from sqlite_master where name like 'trip_weather_aggregate_%' or tbl_name in ("
  +STATS_TABLES.map(name=>"'"+name+"'").join(',')+") order by type,name";
const hash=x=>crypto.createHash('sha256').update(x).digest('hex');
const fail=stage=>Object.assign(new Error(FAILURE),{stage});
const canonical=value=>JSON.stringify(value);
function workerSources(){
  const root=path.resolve('.'),pending=['cloudflare/trip-gateway/worker.js'],seen=new Set(),result=[];let total=0;
  while(pending.length){
    const file=pending.shift();if(seen.has(file))continue;seen.add(file);
    if(seen.size>128)throw fail('WORKER_SOURCE_BOUND');
    const absolute=path.resolve(root,file),relative=path.relative(root,absolute);
    if(relative.startsWith('..')||path.isAbsolute(relative))throw fail('WORKER_SOURCE_PATH');
    let at=root;for(const component of relative.split(path.sep)){
      at=path.join(at,component);if(fs.lstatSync(at).isSymbolicLink())throw fail('WORKER_SOURCE_PATH');
    }
    const stat=fs.lstatSync(absolute);if(!stat.isFile()||stat.size<1||stat.size>4*1024*1024)throw fail('WORKER_SOURCE_BOUND');
    const bytes=fs.readFileSync(absolute);total+=bytes.length;if(bytes.length!==stat.size||total>8*1024*1024)throw fail('WORKER_SOURCE_BOUND');
    result.push({file:file.replaceAll('\\','/'),bytes:bytes.length,sha256:hash(bytes)});
    for(const specifier of exactRelativeModuleSpecifiers(bytes.toString('utf8'),file)){
      if(/[?#]/.test(specifier))throw fail('WORKER_SOURCE_SPECIFIER');
      pending.push(path.relative(root,path.resolve(path.dirname(absolute),specifier)).replaceAll('\\','/'));
    }
  }
  return result.sort((a,b)=>a.file<b.file?-1:1);
}
function normalized(rows){
  if(!Array.isArray(rows)||rows.length>46
    ||new Set(rows.map(row=>row?.name)).size!==rows.length)throw fail('SCHEMA_METADATA');
  return rows.map(row=>{
    if(!row||Object.keys(row).sort().join(',')!=='name,sql,tbl_name,type'
      ||!['table','index','trigger'].includes(row.type)||typeof row.name!=='string'||typeof row.tbl_name!=='string'
      ||!(row.sql===null||typeof row.sql==='string'))throw fail('SCHEMA_METADATA');
    return{type:row.type,name:row.name,tbl_name:row.tbl_name,sql:row.sql===null?null:schemaTokens(row.sql)};
  });
}
export function privateTripStudySchemaModel(){
  const bytes=fs.readFileSync(MIGRATION);if(hash(bytes)!==MIGRATION_SHA)throw fail('MIGRATION_SOURCE');
  const initial=fs.readFileSync(INITIAL_MIGRATION),jobs=fs.readFileSync(JOBS_MIGRATION),binding=fs.readFileSync(BINDING_MIGRATION),
    categorical=fs.readFileSync(CATEGORICAL_MIGRATION);
  if(!INITIAL_MIGRATION_SHAS.includes(hash(initial))||hash(jobs)!==JOBS_MIGRATION_SHA
    ||hash(binding)!==BINDING_MIGRATION_SHA||hash(categorical)!==CATEGORICAL_MIGRATION_SHA)throw fail('MIGRATION_SOURCE');
  const database=new DatabaseSync(':memory:');
  try{database.exec(initial.toString('utf8'));database.exec(bytes.toString('utf8'));
    const metadata=normalized(database.prepare(META_SQL).all().map(row=>({...row}))),
      anchor=database.prepare('select * from trip_weather_aggregate_policy_anchor').all().map(row=>({...row}));
    database.exec(jobs.toString('utf8'));
    const jobsMetadata=normalized(database.prepare(META_SQL).all().map(row=>({...row})));
    database.exec(binding.toString('utf8'));
    const bindingMetadata=normalized(database.prepare(META_SQL).all().map(row=>({...row})));
    database.exec(categorical.toString('utf8'));
    return{migration:bytes.toString('utf8'),metadata,anchor,jobsMigration:jobs.toString('utf8'),jobsMetadata,
      bindingMigration:binding.toString('utf8'),bindingMetadata,categoricalMigration:categorical.toString('utf8'),
      categoricalMetadata:normalized(database.prepare(META_SQL).all().map(row=>({...row}))),
      categoricalAnchor:database.prepare('select * from trip_weather_aggregate_categorical_policy_anchor').all().map(row=>({...row}))};
  }finally{database.close();}
}
export function classifyPrivateTripStudySchema(model,snapshots){
  if(!Array.isArray(snapshots)||snapshots.length!==10)throw fail('SHARD_COUNT');
  const normalizedSets=snapshots.map(normalized);
  if(normalizedSets.slice(1).some(rows=>rows.length))throw fail('NON_CONTROL_STATISTICS_SCHEMA');
  const current=normalizedSets[0],state=current.length===0?'ABSENT':isDeepStrictEqual(current,model.metadata)?'EXACT'
    :isDeepStrictEqual(current,model.jobsMetadata)?'EXACT_004_005'
    :isDeepStrictEqual(current,model.bindingMetadata)?'EXACT_004_005_006'
    :isDeepStrictEqual(current,model.categoricalMetadata)?'EXACT_004_005_006_007':'UNKNOWN';
  if(state==='UNKNOWN')throw fail('PARTIAL_OR_CHANGED_STATISTICS_SCHEMA');
  return{state,beforeSchemaSha256:hash(canonical(normalizedSets)),expectedControlSchemaSha256:hash(canonical(model.metadata)),
    expectedJobsControlSchemaSha256:hash(canonical(model.jobsMetadata)),
    expectedBindingControlSchemaSha256:hash(canonical(model.bindingMetadata)),
    expectedCategoricalControlSchemaSha256:hash(canonical(model.categoricalMetadata))};
}
// Fast rækkefølge. Hver tidligere tilladelse er fortsat kun til sin migration.
export function privateTripStudyMigrationSteps(state,{allow004=false,allow005=false,allow006=false,allow007=false}={}){
  if(!['ABSENT','EXACT','EXACT_004_005','EXACT_004_005_006','EXACT_004_005_006_007'].includes(state)
    ||typeof allow004!=='boolean'||typeof allow005!=='boolean'||typeof allow006!=='boolean'||typeof allow007!=='boolean')throw fail('AUTHORITY');
  //007 er kun en efterfølger til faktisk genlæst006, aldrig samlet bootstrap.
  if(allow007&&!['EXACT_004_005_006','EXACT_004_005_006_007'].includes(state))throw fail('006_REQUIRED_BEFORE_007');
  if(state==='ABSENT'&&!allow004)throw fail('004_APPLY_NOT_ALLOWED');
  const jobsInstalled=['EXACT_004_005','EXACT_004_005_006','EXACT_004_005_006_007'].includes(state),
    bindingInstalled=['EXACT_004_005_006','EXACT_004_005_006_007'].includes(state);
  if(allow006&&!jobsInstalled&&!allow005)throw fail('005_APPLY_NOT_ALLOWED');
  return Object.freeze([...(state==='ABSENT'?['004']:[]),...(!jobsInstalled&&allow005?['005']:[]),
    ...(!bindingInstalled&&allow006?['006']:[]),...(state!=='EXACT_004_005_006_007'&&allow007?['007']:[])]);
}
function readOwnedJson(filename,maximum=65536){
  const stat=fs.lstatSync(filename);if(!stat.isFile()||stat.isSymbolicLink()||stat.size<1||stat.size>maximum)throw fail('LOCAL_FILE');
  return JSON.parse(fs.readFileSync(filename,'utf8'));
}
function assertConfiguration(config,expectedVars=VARS){
  if(!config||Object.keys(config).sort().join(',')!==['compatibility_date','d1_databases','main','name','observability','preview_urls','vars','workers_dev'].sort().join(',')
    ||config.name!=='ravradar-trip-gateway'||config.main!==path.resolve('cloudflare/trip-gateway/worker.js').replaceAll('\\','/')
    ||config.compatibility_date!=='2026-08-26'||config.workers_dev!==true||config.preview_urls!==false
    ||!isDeepStrictEqual(config.observability,{enabled:true})
    ||![VARS,ENABLE_VARS].includes(expectedVars)||!isDeepStrictEqual(config.vars,expectedVars)
    ||!Array.isArray(config.d1_databases)||config.d1_databases.length!==10
    ||config.d1_databases.some((row,i)=>Object.keys(row).sort().join(',')!=='binding,database_id,database_name'
      ||row.binding!=='TRIP_DB_'+i||row.database_name!=='ravradar-trips-'+i||!UUID.test(row.database_id||''))
    ||new Set(config.d1_databases.map(row=>row.database_id.toLowerCase())).size!==10)throw fail('CONFIGURATION');
  return config;
}
export async function deployPrivateTripStudy(){
  // These are existing secrets. Never put service-role/DB-password in Wrangler children.
  const env={...process.env,TRIP_WRANGLER_CONFIG_PATH:CONFIG,TRIP_STORAGE_OWNER_ERASURE_GUARD:'1',
    TRIP_STORAGE_OWNER_EXPORT_UPGRADE:'0',TRIP_STORAGE_UPGRADE_PREFLIGHT:'0'};
  env.TRIP_PRIVATE_STUDY_JOBS_APPLY_ALLOWED??='false';
  env.TRIP_PRIVATE_STUDY_JOB_BINDING_APPLY_ALLOWED??='false';
  env.TRIP_PRIVATE_STUDY_CATEGORICAL_APPLY_ALLOWED??='false';
  env.TRIP_PRIVATE_STUDY_ENABLE_CONFIRMATION??='';
  const enableMode=env.TRIP_PRIVATE_STUDY_MODE==='enable';
  const refreshMode=env.TRIP_PRIVATE_STUDY_MODE==='refresh';
  const activationMode=enableMode||refreshMode;
  const priorAggregationVars=refreshMode?ENABLE_VARS:VARS;
  const modelBundleSha256=ravScoreModelBinding().modelBundleSha256;
  const witnessToggle=['witness-on','witness-off'].includes(env.TRIP_PRIVATE_STUDY_MODE);
  const witnessEnabled=env.TRIP_PRIVATE_STUDY_MODE==='witness-on';
  const witnessBaseUrl=env.SUPABASE_URL?.replace(/\/$/,'');
  const witnessRequested=env.TRIP_PRIVATE_STUDY_FORECAST_WITNESS_APPLY_ALLOWED??'false';
  const installWitness=witnessRequested==='true';
  const portableReplay=env.TRIP_PRIVATE_STUDY_VERIFY_PORTABLE_RECOVERY??'false';
  const portableR2Replay=env.TRIP_PRIVATE_STUDY_VERIFY_R2_RECOVERY??'false';
  const portableR2Access=env.TRIP_PRIVATE_STUDY_VERIFY_R2_PROBE_ACCESS??'false';
  const portableR2Capture=env.TRIP_PRIVATE_STUDY_VERIFY_R2_CAPTURE??'false';
  const r2Operations=[portableR2Replay,portableR2Access,portableR2Capture];
  const usesR2=r2Operations.includes('true');
  const archiveKeyHex=env.TRIP_PORTABLE_R2_ARCHIVE_KEY;
  const d1ReadToken=env.CLOUDFLARE_AUDIT_API_TOKEN;
  const archiveCredentials={
    accountId:env.CLOUDFLARE_ACCOUNT_ID,
    accessKeyId:env.TRIP_PORTABLE_R2_ACCESS_KEY_ID,
    secretAccessKey:env.TRIP_PORTABLE_R2_SECRET_ACCESS_KEY,
  };
  delete env.CLOUDFLARE_AUDIT_API_TOKEN;
  delete env.TRIP_PORTABLE_R2_ACCESS_KEY_ID;
  delete env.TRIP_PORTABLE_R2_SECRET_ACCESS_KEY;
  delete env.TRIP_PORTABLE_R2_ARCHIVE_KEY;
  const scheduledPlan=isPrivateStudyMonthlyExport(env)
    &&env.TRIP_PRIVATE_STUDY_MODE==='plan'&&env.TRIP_PRIVATE_STUDY_ENABLE_CONFIRMATION===''
    &&[env.TRIP_PRIVATE_STUDY_APPLY_ALLOWED,env.TRIP_PRIVATE_STUDY_JOBS_APPLY_ALLOWED,
      env.TRIP_PRIVATE_STUDY_JOB_BINDING_APPLY_ALLOWED,env.TRIP_PRIVATE_STUDY_CATEGORICAL_APPLY_ALLOWED].every(value=>value==='false');
  const edgeSharedSecret=env.TRIP_GATEWAY_SHARED_SECRET;
  if(scheduledPlan)delete env.TRIP_GATEWAY_SHARED_SECRET;
  let expectedVars=VARS;
  delete env.SUPABASE_SERVICE_ROLE_KEY;delete env.SUPABASE_DB_PASSWORD;delete env.TRIP_PSEUDONYM_SECRET_V1;
  delete env.EXPECTED_TRIP_WORKER_VERSION;
  let stage='AUTHORITY',deadline=0,interrupted=false,schemaVerified=false,stopKnown=true,workerIntent=false,recoveryAttempted=false,
    desiredSchemaState='EXACT',jobsDdlApplied=false,bindingDdlApplied=false,categoricalDdlApplied=false;
  const onSignal=()=>{interrupted=true;};
  const run=(command,args,extra={})=>{
    try{return execFileSync(command,args,{env:{...env,...extra},encoding:'utf8',stdio:['ignore','pipe','pipe'],timeout:240000,maxBuffer:2*1024*1024});}
    catch{throw fail(stage);}
  };
  const exactMain=()=>{
    if(interrupted||process.platform!=='linux'||(!scheduledPlan&&!(env.GITHUB_EVENT_NAME==='workflow_dispatch'&&!env.PRIVATE_STUDY_EVENT_SCHEDULE))
      ||env.GITHUB_WORKFLOW!=='Private RavRadar trip weather study'||env.GITHUB_REF!=='refs/heads/main'
      ||env.GITHUB_RUN_ATTEMPT!=='1'||!/^\d+$/.test(env.GITHUB_RUN_ID||'')||!/^[a-f0-9]{40}$/.test(env.GITHUB_SHA||'')
      ||env.SUPABASE_PROJECT_ID!=='afqhhdrkjfjtpadntdzo'||env.TRIP_STORAGE_OPERATION!=='existing-private-study-upgrade'
      ||env.TRIP_STORAGE_PRIVATE_STUDY!=='1'||(!witnessToggle&&!['plan','deliver','enable','refresh'].includes(env.TRIP_PRIVATE_STUDY_MODE))
      ||!['true','false'].includes(env.TRIP_PRIVATE_STUDY_APPLY_ALLOWED)
      ||!['true','false'].includes(env.TRIP_PRIVATE_STUDY_JOBS_APPLY_ALLOWED)
      ||!['true','false'].includes(env.TRIP_PRIVATE_STUDY_JOB_BINDING_APPLY_ALLOWED)
      ||!['true','false'].includes(env.TRIP_PRIVATE_STUDY_CATEGORICAL_APPLY_ALLOWED)
      ||(activationMode&&(env.TRIP_PRIVATE_STUDY_ENABLE_CONFIRMATION!==(refreshMode?REFRESH_CONFIRMATION:ENABLE_CONFIRMATION)
        ||[env.TRIP_PRIVATE_STUDY_APPLY_ALLOWED,env.TRIP_PRIVATE_STUDY_JOBS_APPLY_ALLOWED,
          env.TRIP_PRIVATE_STUDY_JOB_BINDING_APPLY_ALLOWED,env.TRIP_PRIVATE_STUDY_CATEGORICAL_APPLY_ALLOWED].some(value=>value!=='false')))
      ||(witnessToggle&&(env.TRIP_PRIVATE_STUDY_ENABLE_CONFIRMATION!==(witnessEnabled?'SET_PRIVATE_FORECAST_WITNESS_ON':'SET_PRIVATE_FORECAST_WITNESS_OFF')
        ||[env.TRIP_PRIVATE_STUDY_APPLY_ALLOWED,env.TRIP_PRIVATE_STUDY_JOBS_APPLY_ALLOWED,
          env.TRIP_PRIVATE_STUDY_JOB_BINDING_APPLY_ALLOWED,env.TRIP_PRIVATE_STUDY_CATEGORICAL_APPLY_ALLOWED].some(value=>value!=='false')))
      ||(!activationMode&&!witnessToggle&&env.TRIP_PRIVATE_STUDY_ENABLE_CONFIRMATION!=='')
      ||!['true','false'].includes(witnessRequested)
      ||(installWitness&&(env.TRIP_PRIVATE_STUDY_MODE!=='deliver'
        ||[env.TRIP_PRIVATE_STUDY_APPLY_ALLOWED,env.TRIP_PRIVATE_STUDY_JOBS_APPLY_ALLOWED,
          env.TRIP_PRIVATE_STUDY_JOB_BINDING_APPLY_ALLOWED,env.TRIP_PRIVATE_STUDY_CATEGORICAL_APPLY_ALLOWED]
          .some(value=>value!=='false')))
      ||!['true','false'].includes(portableReplay)
      ||r2Operations.some(value=>!['true','false'].includes(value))
      ||r2Operations.filter(value=>value==='true').length>1
      ||(portableR2Capture==='true'&&(!/^[a-f0-9]{64}$/.test(archiveKeyHex??'')||!env.GITHUB_OUTPUT))
      ||(usesR2&&(portableReplay!=='true'||!d1ReadToken
        ||!archiveCredentials.accessKeyId||!archiveCredentials.secretAccessKey))
      ||(portableReplay==='true'&&(env.GITHUB_EVENT_NAME!=='workflow_dispatch'||env.TRIP_PRIVATE_STUDY_MODE!=='plan'
        ||[env.TRIP_PRIVATE_STUDY_APPLY_ALLOWED,env.TRIP_PRIVATE_STUDY_JOBS_APPLY_ALLOWED,
          env.TRIP_PRIVATE_STUDY_JOB_BINDING_APPLY_ALLOWED,env.TRIP_PRIVATE_STUDY_CATEGORICAL_APPLY_ALLOWED]
          .some(value=>value!=='false'))))throw fail('AUTHORITY');
    if((witnessToggle||installWitness)&&(witnessBaseUrl!=='https://'+env.SUPABASE_PROJECT_ID+'.supabase.co'
      ||!env.SUPABASE_ACCESS_TOKEN||!env.SUPABASE_PUBLISHABLE_KEY))throw fail('FORECAST_WITNESS_EDGE_PROJECT');
    if(!/^[a-f0-9]{32}$/.test(env.CLOUDFLARE_ACCOUNT_ID||'')||typeof env.CLOUDFLARE_API_TOKEN!=='string'
      ||env.CLOUDFLARE_API_TOKEN.length<1)throw fail('CONFIGURATION');
    run('git',['fetch','--no-tags','origin','+refs/heads/main:refs/remotes/origin/main']);
    for(const ref of ['HEAD^{commit}','origin/main^{commit}'])if(run('git',['rev-parse',ref]).trim()!==env.GITHUB_SHA)throw fail('MAIN_CHANGED');
  };
  const lease=seconds=>{if(interrupted||deadline-Date.now()<seconds*1000||deadline-Date.now()>20*60000)throw fail('LEASE');};
  const edge=mode=>run('node',['scripts/verify-trip-storage-edge.mjs'],{EXPECTED_TRIP_STORAGE_MODE:mode,
    ...(scheduledPlan ? {TRIP_GATEWAY_SHARED_SECRET:edgeSharedSecret} : {})});
  const oldFence=()=>{
    const row=JSON.parse(run('node',['scripts/prepare-cloudflare-trip-storage.mjs','--existing-owner-erasure-guard-plan']));
    if(row.kind!=='TRIP_OWNER_ERASURE_INSERT_FENCE_SCHEMA_PLAN'||row.sourceSha!==env.GITHUB_SHA
      ||!UUID.test(row.workerVersionId||'')||!Array.isArray(row.missingShards)||row.missingShards.length
      ||!Array.isArray(row.shardIdentities)||row.shardIdentities.length!==10||new Set(row.shardIdentities).size!==10
      ||row.shardIdentities.some(x=>!/^[a-f0-9]{64}$/.test(x))
      ||row.migrationSha256!=='40c4590dd2c10e4ce8384cb98ef4be5b399bf7ba5fe6bcc270430c1e6093d83e')throw fail('EXISTING_SCHEMA');
    return row;
  };
  let config,model,originalFence,plan,witnessInstallationComplete=false;
  const cf=async(pathname,body)=>{
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),15000);let reader;
    try{
      return await Promise.race([(async()=>{
        const response=await boundedFetch('https://api.cloudflare.com/client/v4/accounts/'+env.CLOUDFLARE_ACCOUNT_ID+pathname,
          {method:body?'POST':'GET',redirect:'error',cache:'no-store',signal:controller.signal,
            headers:{Authorization:'Bearer '+env.CLOUDFLARE_API_TOKEN,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
        if(response.status!==200||response.redirected)throw fail(stage);
        reader=response.body?.getReader();if(!reader)throw fail(stage);let total=0;const chunks=[];
        for(;;){const item=await reader.read();if(item.done)break;if((total+=item.value.byteLength)>1024*1024)throw fail(stage);chunks.push(item.value);}
        const result=JSON.parse(Buffer.concat(chunks).toString('utf8'));if(result?.success!==true||!Array.isArray(result.result))throw fail(stage);
        return result.result;
      })(),new Promise((_,reject)=>controller.signal.addEventListener('abort',()=>reject(fail(stage)),{once:true}))]);
    }finally{clearTimeout(timer);controller.abort();try{void reader?.cancel().catch(()=>{});}catch{}}
  };
  const query=async(index,sql)=>{
    const result=await cf('/d1/database/'+config.d1_databases[index].database_id+'/query',{sql});
    if(result.length!==1||result[0]?.success!==true||!Array.isArray(result[0].results))throw fail(stage);
    return result[0].results;
  };
  const readWitnessState=async index=>{
    const rows=await query(index,TRIP_TABLE_SQL);
    const variant=rows.length===1&&tripObservationSchemaVariant(rows[0]?.sql);
    if(!variant)throw fail('TRIP_WITNESS_SCHEMA_UNKNOWN');
    return variant;
  };
  const readWitnessShards=()=>Promise.all(config.d1_databases.map((_,index)=>readWitnessState(index)));
  const inspect=async()=>{
    const snapshots=[];for(let i=0;i<10;i++)snapshots.push(await query(i,META_SQL));
    const classification=classifyPrivateTripStudySchema(model,snapshots);
    if(['EXACT','EXACT_004_005','EXACT_004_005_006','EXACT_004_005_006_007'].includes(classification.state)){
      const anchor=await query(0,'select * from trip_weather_aggregate_policy_anchor');
      if(!isDeepStrictEqual(anchor,model.anchor))throw fail('POLICY_ANCHOR_CHANGED');
    }
    if(classification.state==='EXACT_004_005_006_007'){
      const anchor=await query(0,'select * from trip_weather_aggregate_categorical_policy_anchor');
      if(!isDeepStrictEqual(anchor,model.categoricalAnchor))throw fail('CATEGORICAL_POLICY_ANCHOR_CHANGED');
    }
    return classification;
  };
  const attest=async(version,enabled=false,plainVars=expectedVars,allowUnsetAggregateOff=false)=>{
    if(!isDeepStrictEqual(assertConfiguration(readOwnedJson(CONFIG),expectedVars),config))throw fail('CONFIGURATION_CHANGED');
    if(plan&&!isDeepStrictEqual(workerSources(),plan.workerSourceFiles))throw fail('WORKER_SOURCE_CHANGED');
    const observed=await verifyExistingWorkerBindings({accountId:env.CLOUDFLARE_ACCOUNT_ID,apiToken:env.CLOUDFLARE_API_TOKEN,
      workerName:config.name,expectedBindings:config.d1_databases,expectedVersion:version,
      ...(enabled?{expectedPlainTextBindings:plainVars,allowUnsetAggregateOff}:{})});
    return observed.versionId;
  };
  const verifySchema=async(expectedState=desiredSchemaState)=>{
    stage='SCHEMA_READBACK';const result=await inspect();if(result.state!==expectedState)throw fail(stage);
    const fence=oldFence();if(!isDeepStrictEqual({...fence,workerVersionId:null},{...originalFence,workerVersionId:null}))throw fail('OLD_SCHEMA_CHANGED');
    if(witnessInstallationComplete&&(await readWitnessShards()).some(state=>state!=='forecast-witness'))throw fail('TRIP_WITNESS_SCHEMA_INCOMPLETE');
    schemaVerified=true;return result;
  };
  const requireOpenWorker=async(expectedModelBundleSha256)=>{
    const gatewayUrl=normalizeCloudflareGatewayUrl(env.CLOUDFLARE_TRIP_GATEWAY_URL);
    const health=await waitForWorkerHealth({gatewayUrl,expectedModelBundleSha256,
      retryDelaysMs:expectedModelBundleSha256?[0,1000,2000,3000,5000]:[0]});
    if(!health.verified)throw fail(expectedModelBundleSha256?'WORKER_MODEL_BINDING_READBACK':'WORKER_RESTORE_HOLD_OR_UNKNOWN');
    return health.body;
  };
  const quiesce=async()=>{
    stage='QUIESCE';await requireOpenWorker();exactMain();deadline=Date.now()+20*60000;
    run('supabase',['secrets','set','--project-ref',env.SUPABASE_PROJECT_ID,'TRIP_STORAGE_MODE=maintenance:'+new Date(deadline).toISOString()]);
    edge('maintenance');run('sleep',['20']);
  };
  const replace=async expectedBeforeVersion=>{
    stage='WORKER_REPLACE';if(!schemaVerified)throw fail(stage);await verifySchema();
    await attest(expectedBeforeVersion,activationMode,priorAggregationVars);
    await requireOpenWorker();exactMain();lease(600);
    stage='WORKER_REPLACE';
    workerIntent=true;stopKnown=false;let deployed;
    try{deployed=await deployTripWorker({configPath:CONFIG,env});stopKnown=deployed?.terminationConfirmed===true;if(!stopKnown)throw fail(stage);}
    catch(error){if(error?.terminationConfirmed===true)stopKnown=true;throw fail(stage);}
    const versions=[...deployed.stdout.matchAll(/^Current Version ID:\s*([a-f0-9-]+)\s*$/gim)];
    if(versions.length!==1||!UUID.test(versions[0][1]))throw fail('WORKER_VERSION');
    await attest(versions[0][1],true);return versions[0][1];
  };
  const restore=async version=>{
    stage='RESTORE';await verifySchema();await attest(version,true);
    await requireOpenWorker(activationMode?modelBundleSha256:undefined);
    exactMain();lease(1);
    stage='RESTORE';
    run('supabase',['secrets','set','--project-ref',env.SUPABASE_PROJECT_ID,'TRIP_STORAGE_MODE=d1']);edge('d1');await attest(version,true);
  };
  process.on('SIGINT',onSignal);process.on('SIGTERM',onSignal);
  try{
    exactMain();stage='SOURCE_PROOF';
    const sourceProof=run('node',['scripts/weather-source-gate.mjs','check']);
    if(!/^Source gate: required=false; reason=[^\r\n]+$/m.test(sourceProof))throw fail(stage);
    stage='READ_ONLY_PLAN_EXISTING_STORAGE';run('node',['scripts/prepare-cloudflare-trip-storage.mjs','--existing-worker-repair']);
    stage='READ_ONLY_PLAN_CONFIGURATION';
    const base=readOwnedJson(CONFIG);if(Object.hasOwn(base,'vars'))throw fail('UNEXPECTED_CONFIG');
    if(portableReplay==='true'){
      stage=usesR2?'PORTABLE_R2_CAPTURE_CONFIGURATION':'PORTABLE_CURRENT_ROWS_REPLAY';
      const recoveryConfig=assertConfiguration({...base,vars:{...VARS}});
      if(usesR2)stage='PORTABLE_R2_WORKER_FENCE';
      const fence=oldFence();
      const archiveScope={credentials:archiveCredentials,context:{
        runId:env.GITHUB_RUN_ID,attempt:1,sourceSha:env.GITHUB_SHA,bucketId:PORTABLE_TRIP_R2_PROBE_BUCKET,
      }};
      if(usesR2)stage=portableR2Access==='true'?'PORTABLE_R2_ACCESS_PROBE':'PORTABLE_R2_ROWS_REPLAY';
      return await verifyCloudflarePortableTripReplay({
        accountId:env.CLOUDFLARE_ACCOUNT_ID,cloudflareToken:env.CLOUDFLARE_API_TOKEN,
        archiveRoundTrip:portableR2Replay==='true'?snapshot=>roundTripPortableTripSnapshot({...archiveScope,snapshot}):undefined,
        archiveAccessCheck:portableR2Access==='true'?()=>verifyPortableTripR2ProbeAccess(archiveScope):undefined,
        archiveCapture:portableR2Capture==='true'?async snapshot=>{
          const archiveKey=Buffer.from(archiveKeyHex,'hex');
          try{return await capturePortableTripR2Snapshot({...archiveScope,snapshot,archiveKey});}
          finally{archiveKey.fill(0);}
        }:undefined,
        d1ReadToken:usesR2?d1ReadToken:undefined,
        expectedBindings:recoveryConfig.d1_databases,expectedVersion:fence.workerVersionId,
        verifyRecoveryLock:async()=>{exactMain();await requireOpenWorker();return true;},
      });
    }
    config=assertConfiguration({...base,vars:{...VARS}});fs.writeFileSync(CONFIG,JSON.stringify(config)+'\n',{mode:0o600});
    stage='READ_ONLY_PLAN_ORIGINAL_FENCE';originalFence=oldFence();
    stage='READ_ONLY_PLAN_SCHEMA_MODEL';model=privateTripStudySchemaModel();
    stage='READ_ONLY_PLAN_STATISTICS_SCHEMA';const before=await inspect();
    if(installWitness&&before.state!=='EXACT_004_005_006_007')throw fail('TRIP_WITNESS_REQUIRES_EXACT_007');
    stage='READ_ONLY_PLAN_WORKER_BINDINGS';const currentVersion=await attest(originalFence.workerVersionId);
    stage='READ_ONLY_PLAN_EDGE_CONTRACT';edge('d1');
    stage='READ_ONLY_PLAN_RECEIPT';
    const witnessBefore=installWitness?await readWitnessShards():null;
    plan={kind:'PRIVATE_TRIP_STUDY_CONTROL0_PLAN',sourceSha:env.GITHUB_SHA,runId:env.GITHUB_RUN_ID,
      workerVersionId:currentVersion,migrationSha256:MIGRATION_SHA,configurationSha256:hash(canonical(config)),
      jobsMigrationSha256:JOBS_MIGRATION_SHA,bindingMigrationSha256:BINDING_MIGRATION_SHA,
      originalJobBindingReady:['EXACT_004_005_006','EXACT_004_005_006_007'].includes(before.state),
      categoricalMigrationSha256:CATEGORICAL_MIGRATION_SHA,categoricalPolicyReady:before.state==='EXACT_004_005_006_007',
      bindingsSha256:hash(canonical(config.d1_databases)),workerSourceFiles:workerSources(),oldSchema:originalFence,...before,
      ...(installWitness?{forecastWitnessShardsBefore:witnessBefore}: {})};
    fs.writeFileSync(PLAN,JSON.stringify(plan)+'\n',{flag:'wx',mode:0o600});
    if(env.TRIP_PRIVATE_STUDY_MODE==='plan'){
      stage='READ_ONLY_PLAN_WORKER_OFF';
      if(scheduledPlan){
        let privateAggregationEnabled=false;
        try{await attest(currentVersion,true,VARS);}
        catch(error){
          if(error?.message!=='TRIP_STORAGE_WORKER_BINDINGS_UNVERIFIED')throw error;
          await attest(currentVersion,true,ENABLE_VARS);privateAggregationEnabled=true;
        }
        if(privateAggregationEnabled&&before.state!=='EXACT_004_005_006_007')throw fail('MONTHLY_REQUIRES_EXACT_007');
        await attest(currentVersion,true,privateAggregationEnabled?ENABLE_VARS:VARS);
        return{...plan,operation:'READ_ONLY_PLAN',schemaApplied:false,workerUpdated:false,
          aggregateOffAttested:!privateAggregationEnabled,privateAggregationEnabled};
      }
      let aggregateOffAttested=false;
      try{await attest(currentVersion,true);aggregateOffAttested=true;}
      catch(error){
        if(error?.message!=='TRIP_STORAGE_WORKER_BINDINGS_UNVERIFIED')throw error;
        await attest(currentVersion);
      }
      return{...plan,operation:'READ_ONLY_PLAN',schemaApplied:false,workerUpdated:false,aggregateOffAttested};
    }
    if(witnessToggle){
      deadline=Date.now()+20*60000;
      desiredSchemaState='EXACT_004_005_006_007';
      witnessInstallationComplete=true;
      await verifySchema();
      const target=witnessEnabled?'v1-enabled':'v1-off';
      const opposite=witnessEnabled?'v1-off':'v1-enabled';
      const readback=(expectedForecastWitness,retryDelaysMs)=>waitForTripStorageEdgeReadiness({
        baseUrl:witnessBaseUrl,publishableKey:env.SUPABASE_PUBLISHABLE_KEY,expectedStorageMode:'d1',expectedForecastWitness,retryDelaysMs,
      });
      stage='FORECAST_WITNESS_EDGE_PRECHECK';
      const already=(await readback(target,[0,0])).ok;
      if(!already&&!(await readback(opposite,[0,0])).ok)throw fail(stage);
      stage='FORECAST_WITNESS_WORKER_OFF';
      await attest(currentVersion,true,VARS);await requireOpenWorker();exactMain();lease(600);
      if(!already){
        stage='FORECAST_WITNESS_WRITE_OUTCOME_UNKNOWN';
        run('supabase',['secrets','set','--project-ref',env.SUPABASE_PROJECT_ID,
          'TRIP_FORECAST_WITNESS_ENABLED='+String(witnessEnabled)]);
      }
      stage='FORECAST_WITNESS_EDGE_READBACK';
      if(!(await readback(target)).ok)throw fail(stage);
      await verifySchema();await attest(currentVersion,true,VARS);await requireOpenWorker();exactMain();lease(1);
      return{kind:'PRIVATE_TRIP_FORECAST_WITNESS_ATTESTED',sourceSha:env.GITHUB_SHA,workerVersionId:currentVersion,
        storageMode:'d1',forecastWitnessEdgeState:target,featureVariableUpdated:!already,
        forecastWitnessShards:10,aggregateOffAttested:true,reportExported:false,publicStatisticsActivated:false};
    }
    if(activationMode){
      // Refresh requires an already enabled Worker. Both paths preserve the reviewed private policy.
      // No DDL, aggregate request, preparation, export or charge runs here.
      if(before.state!=='EXACT_004_005_006_007')throw fail('ENABLE_REQUIRES_EXACT_007');
      desiredSchemaState=before.state;
      stage=refreshMode?'PRE_REFRESH_WORKER_ON':'PRE_ENABLE_WORKER_OFF';
      await attest(currentVersion,true,priorAggregationVars);
      stage='ENABLE_REQUIRES_EXACT_008';
      if((await readWitnessShards()).some(state=>state!=='forecast-witness'))throw fail(stage);
      witnessInstallationComplete=true;
      if(refreshMode){
        const health=await requireOpenWorker();
        if(health?.model_bundle_sha256===modelBundleSha256){
          await attest(currentVersion,true,ENABLE_VARS);
          return{kind:'PRIVATE_TRIP_STUDY_WORKER_ALREADY_CURRENT',sourceSha:env.GITHUB_SHA,workerVersionId:currentVersion,
            modelBundleSha256,storageMode:'d1',privateAggregationEnabled:true,ddlApplied:false,workerUpdated:false,
            reportExported:false,publicStatisticsActivated:false};
        }
      }
      await quiesce();stage='PRE_ENABLE_REVALIDATION';lease(600);exactMain();
      if(!isDeepStrictEqual(readOwnedJson(PLAN),plan)||!isDeepStrictEqual(await inspect(),before))throw fail(stage);
      await attest(currentVersion,true,priorAggregationVars);
      expectedVars=ENABLE_VARS;
      config=assertConfiguration({...config,vars:{...ENABLE_VARS}},expectedVars);
      fs.writeFileSync(CONFIG,JSON.stringify(config)+'\n',{mode:0o600});
      await verifySchema();
      // This separate activation/refresh path has no automatic Worker retry or export.
      const version=await replace(currentVersion);await restore(version);
      return{kind:refreshMode?'PRIVATE_TRIP_STUDY_WORKER_REFRESHED':'PRIVATE_TRIP_STUDY_EXISTING_WORKER_ATTESTED',sourceSha:env.GITHUB_SHA,workerVersionId:version,
        ...(refreshMode?{previousWorkerVersionId:currentVersion,modelBundleSha256,workerUpdated:true}:{}),
        migrationSha256:MIGRATION_SHA,ddlApplied:false,controlShard:0,shards:10,
        jobsMigrationSha256:JOBS_MIGRATION_SHA,jobsDdlApplied:false,
        bindingMigrationSha256:BINDING_MIGRATION_SHA,bindingDdlApplied:false,originalJobBindingReady:true,
        categoricalMigrationSha256:CATEGORICAL_MIGRATION_SHA,categoricalDdlApplied:false,categoricalPolicyReady:true,
        forecastWitnessSchemaReady:true,forecastWitnessShards:10,
        configAttested:true,storageMode:'d1',privateAggregationEnabled:true,
        reportExported:false,publicStatisticsActivated:false,qualificationExecuted:false};
    }
    const migrationSteps=privateTripStudyMigrationSteps(before.state,{
      allow004:env.TRIP_PRIVATE_STUDY_APPLY_ALLOWED==='true',allow005:env.TRIP_PRIVATE_STUDY_JOBS_APPLY_ALLOWED==='true',
      allow006:env.TRIP_PRIVATE_STUDY_JOB_BINDING_APPLY_ALLOWED==='true',
      allow007:env.TRIP_PRIVATE_STUDY_CATEGORICAL_APPLY_ALLOWED==='true'});
    desiredSchemaState=before.state==='EXACT_004_005_006_007'||migrationSteps.includes('007')?'EXACT_004_005_006_007'
      :before.state==='EXACT_004_005_006'||migrationSteps.includes('006')?'EXACT_004_005_006'
      :before.state==='EXACT_004_005'||migrationSteps.includes('005')?'EXACT_004_005':'EXACT';
    // Ingen006 mens statistik kan starte. Dette er faktisk aktiv versions-
    // og plain-text-readback, ikke lokal config eller en rapportboolean.
    if(migrationSteps.includes('006')){stage='PRE_BINDING_WORKER_OFF';await attest(currentVersion,true);}
    if(migrationSteps.includes('007')){stage='PRE_CATEGORICAL_WORKER_OFF';await attest(currentVersion,true);}
    const allowLegacyAggregateOff=installWitness&&currentVersion===LEGACY_AGGREGATE_OFF_VERSION;
    if(installWitness){
      stage='TRIP_WITNESS_WORKER_OFF';await attest(currentVersion,true,VARS,allowLegacyAggregateOff);
      await requireOpenWorker();exactMain();
      stage='FORECAST_WITNESS_EDGE_PRECHECK';
      const state=await readTripForecastWitnessState({
        baseUrl:witnessBaseUrl,publishableKey:env.SUPABASE_PUBLISHABLE_KEY,
      });
      if(state==='v1-enabled')throw fail('FORECAST_WITNESS_EDGE_ALREADY_ENABLED');
      if(state==='legacy'){
        exactMain();
        stage='FORECAST_WITNESS_INITIAL_OFF_WRITE_OUTCOME_UNKNOWN';
        // Only the known legacy route cannot attest the effective variable.
        // Initialize OFF before any schema change or executable replacement.
        run('supabase',['secrets','set','--project-ref',env.SUPABASE_PROJECT_ID,'TRIP_FORECAST_WITNESS_ENABLED=false']);
      }else if(state!=='v1-off')throw fail(stage);
    }
    await quiesce();stage='PRE_APPLY_REVALIDATION';lease(600);exactMain();
    if(!isDeepStrictEqual(readOwnedJson(PLAN),plan)||!isDeepStrictEqual(await inspect(),before))throw fail(stage);
    await attest(currentVersion);
    for(const migration of migrationSteps){
      if(migration==='005'){
        // The exact001/002/003 fence and004 anchor must still exist immediately
        // before the only005 write. No shard1..9 or old schema is changed.
        await verifySchema('EXACT');await attest(currentVersion);exactMain();lease(600);
      }
      if(migration==='006'){
        await verifySchema('EXACT_004_005');await attest(currentVersion,true);exactMain();lease(600);
      }
      if(migration==='007'){
        await verifySchema('EXACT_004_005_006');await attest(currentVersion,true);exactMain();lease(600);
      }
      await requireOpenWorker();exactMain();lease(600);
      const jobs=migration==='005',binding=migration==='006',categorical=migration==='007';
      stage=migration+'_APPLY_INTENT';fs.writeFileSync(categorical?CATEGORICAL_INTENT:binding?BINDING_INTENT:jobs?JOBS_INTENT:INTENT,JSON.stringify(plan)+'\n',{flag:'wx',mode:0o600});
      stage=migration+'_APPLY_OUTCOME_UNKNOWN';
      // Each separately authorized DDL can be sent ONCE, control binding0 only.
      // Neither an unknown reply nor later Worker recovery can replay this loop.
      const result=await cf('/d1/database/'+config.d1_databases[0].database_id+'/query',{sql:categorical?model.categoricalMigration:binding?model.bindingMigration:jobs?model.jobsMigration:model.migration});
      if(!result.length||result.length>64||result.some(row=>row?.success!==true))throw fail(stage);
      await verifySchema(categorical?'EXACT_004_005_006_007':binding?'EXACT_004_005_006':jobs?'EXACT_004_005':'EXACT');
      if(jobs)jobsDdlApplied=true;if(binding)bindingDdlApplied=true;if(categorical)categoricalDdlApplied=true;
    }
    if(installWitness){
      stage='TRIP_WITNESS_PRE_APPLY';
      await attest(currentVersion,true,VARS,allowLegacyAggregateOff);
      if(!isDeepStrictEqual(await readWitnessShards(),witnessBefore))throw fail(stage);
      const migration=fs.readFileSync(FORECAST_WITNESS_MIGRATION,'utf8');
      for(const [index,state] of witnessBefore.entries()){
        if(state==='forecast-witness')continue;
        stage='TRIP_WITNESS_PRE_APPLY';
        await requireOpenWorker();exactMain();lease(600);
        if(await readWitnessState(index)!=='original')throw fail(stage);
        stage='TRIP_WITNESS_APPLY_OUTCOME_UNKNOWN';
        // Reclassify the real table before a later run skips a completed
        // shard. Never retry a write after an unknown response here.
        const result=await cf('/d1/database/'+config.d1_databases[index].database_id+'/query',{sql:migration});
        if(result.length!==1||result[0]?.success!==true)throw fail(stage);
        stage='TRIP_WITNESS_READBACK';
        if(await readWitnessState(index)!=='forecast-witness')throw fail(stage);
      }
      witnessInstallationComplete=true;
    }
    await verifySchema();await attest(currentVersion);
    let version;
    try{version=await replace();await restore(version);}
    catch(first){
      // DDL is outside this block and can NEVER be retried by Worker recovery.
      if(schemaVerified&&workerIntent&&stopKnown&&!interrupted){
        recoveryAttempted=true;try{
          const options={baseUrl:env.SUPABASE_URL,publishableKey:env.SUPABASE_PUBLISHABLE_KEY,preUpgrade:false};
          const maintained=await waitForTripStorageEdgeReadiness({...options,expectedStorageMode:'maintenance'});
          const normal=maintained.ok?null:await waitForTripStorageEdgeReadiness({...options,expectedStorageMode:'d1'});
          if(!maintained.ok&&!normal?.ok)throw fail('RECOVERY_READBACK');
          await verifySchema();await quiesce();const recovered=await replace();await restore(recovered);
        }catch{}
      }
      throw first;
    }
    if(installWitness){
      // The existing user routes are already back in D1 mode. This Edge deployment
      // has its own readback and must never enter the Worker retry procedure.
      stage='FORECAST_WITNESS_EDGE_DEPLOY';exactMain();
      run('supabase',['functions','deploy','trip-log','--project-ref',env.SUPABASE_PROJECT_ID]);
      stage='FORECAST_WITNESS_EDGE_OFF_READBACK';
      const readiness=await waitForTripStorageEdgeReadiness({
        baseUrl:env.SUPABASE_URL,publishableKey:env.SUPABASE_PUBLISHABLE_KEY,
        expectedStorageMode:'d1',expectedForecastWitness:'v1-off',
      });
      if(!readiness.ok) throw fail(stage);
    }
    return{kind:'PRIVATE_TRIP_STUDY_EXISTING_WORKER_ATTESTED',sourceSha:env.GITHUB_SHA,workerVersionId:version,
      migrationSha256:MIGRATION_SHA,ddlApplied:before.state==='ABSENT',controlShard:0,shards:10,
      jobsMigrationSha256:JOBS_MIGRATION_SHA,jobsDdlApplied,
      bindingMigrationSha256:BINDING_MIGRATION_SHA,bindingDdlApplied,
      originalJobBindingReady:['EXACT_004_005_006','EXACT_004_005_006_007'].includes(desiredSchemaState),
      categoricalMigrationSha256:CATEGORICAL_MIGRATION_SHA,categoricalDdlApplied,
      categoricalPolicyReady:desiredSchemaState==='EXACT_004_005_006_007',
      ...(installWitness?{forecastWitnessSchemaReady:true,forecastWitnessShards:10,forecastWitnessEdgeOff:true}: {}),
      configAttested:true,storageMode:'d1',reportExported:false,publicStatisticsActivated:false};
  }catch(error){throw Object.assign(fail(error?.stage||stage),{recoveryAttempted,terminationConfirmed:stopKnown});}
  finally{process.off('SIGINT',onSignal);process.off('SIGTERM',onSignal);}
}
if(process.argv[1]&&pathToFileURL(path.resolve(process.argv[1])).href===import.meta.url){
  if(process.argv.length!==2)throw fail('ARGUMENTS');
  deployPrivateTripStudy().then(value=>{
    if(value.kind==='TRIP_R2_ARCHIVE_CAPTURED'){
      const {captureRunId,sourceSha,ciphertextSha256,ciphertextBytes}=value.selector;
      if(captureRunId!==process.env.GITHUB_RUN_ID||sourceSha!==process.env.GITHUB_SHA
        ||!/^[a-f0-9]{64}$/.test(ciphertextSha256)
        ||!Number.isSafeInteger(ciphertextBytes)||ciphertextBytes<1||ciphertextBytes>16_000_000)throw fail('CAPTURE_BINDING');
      fs.appendFileSync(process.env.GITHUB_OUTPUT,'ciphertext_sha256='+ciphertextSha256+'\n'
        +'ciphertext_bytes='+ciphertextBytes+'\n');
    }
    console.log(JSON.stringify(value));
  }).catch(error=>{
    console.error(JSON.stringify({kind:FAILURE,stage:error.stage,recoveryAttempted:error.recoveryAttempted===true,
      terminationConfirmed:error.terminationConfirmed===true}));process.exitCode=1;
  });
}
