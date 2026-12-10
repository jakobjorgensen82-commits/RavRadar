import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync,spawn} from 'node:child_process';
import {isDeepStrictEqual} from 'node:util';
import {qualifySourceImpactFullBaseline,SOURCE_IMPACT_FULL_BASELINE_KIND} from './source-impact-full-baseline.mjs';
import {buildCurrentChangeSourceReceipt,readCurrentChangeReview,readCurrentChangeReviewBaselineHint,assertCurrentChangeReceiptCapacity,
  OWNED_CACHE_DEPENDENCY_COMMAND,OWNED_CACHE_NATIVE_COMMAND}
  from './source-current-contract-receipt.mjs';
import {discoverTargetedSourceGate,decideTargetedPrFrontier,verifiedMainSourceFrontier}
  from './source-targeted-consumer.mjs';
import {assistantPublic591Reader,sourceImpactEvidenceAccess,sourceImpactEvidenceBudget,ORIGIN} from './native-postgres-evidence.mjs';
import {discoverPullRequestSourceGate,finishLaterMainSourceInspection,
  PULL_REQUEST_SOURCE_JOB,PULL_REQUEST_SOURCE_WORKFLOW}
  from './lib/weather-source-gate.mjs';
import {sourceTreeContentSha256,sourceTreeProofArtifactName} from './lib/source-tree-content.mjs';
import {copernicusOfflineEnvironment} from './lib/copernicus-offline-environment.mjs';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const LOCAL_RESTORE_SELF_TEST='node scripts/test-supabase-cli-local-restore.mjs --self-test';
const LOCAL_RESTORE_ENVIRONMENT=['PATH','Path','SystemRoot','WINDIR','HOME','USERPROFILE','TMPDIR','TEMP','TMP','COMSPEC','PATHEXT'];
const RECEIPT='.cache/source-targeted-impact-proof.json',LIMIT=65536;
const sha=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const oid=value=>typeof value==='string'&&/^[a-f0-9]{40}$/.test(value);
const positive=value=>Number.isSafeInteger(value)&&value>0;
const one=rows=>{assert.equal(rows.length,1);return rows[0];};
const gitEnv=()=>({...Object.fromEntries(['PATH','Path','SystemRoot','WINDIR','TEMP','TMP']
  .filter(key=>typeof process.env[key]==='string').map(key=>[key,process.env[key]])),
  LANG:'C',LC_ALL:'C',GIT_NO_LAZY_FETCH:'1',GIT_NO_REPLACE_OBJECTS:'1',GIT_OPTIONAL_LOCKS:'0',
  GIT_TERMINAL_PROMPT:'0',GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_GLOBAL:process.platform==='win32'?'NUL':'/dev/null',
  GIT_CONFIG_COUNT:'1',GIT_CONFIG_KEY_0:'protocol.allow',GIT_CONFIG_VALUE_0:'never'});
const git=(args,options={})=>execFileSync('git',['-C',ROOT,...args],{maxBuffer:512*1024*1024,
  timeout:10000,env:gitEnv(),stdio:['pipe','pipe','pipe'],...options});
const text=args=>git(args).toString('utf8').trim();
function clean(head){
  assert.equal(text(['rev-parse','HEAD']),head);
  assert.equal(text(['status','--porcelain','--untracked-files=no']),'');
  assert.equal(text(['for-each-ref','refs/replace']),'');
  assert.equal(text(['rev-parse','--is-shallow-repository']),'false');
}
const frontierRefused=(reason,frontierReason)=>Object.assign(new Error('SOURCE_TARGETED_FRONTIER_'+reason),
  {code:'SOURCE_TARGETED_FRONTIER_REFUSED',frontierReason});
const full=(reasonCode,changeBase)=>({schemaVersion:1,selection:'FULL',reasonCode,targetedCommandsExecuted:0,
  receiptWritten:false,deliveryAuthority:false,...(changeBase?{changeBaseParent:changeBase.pullBaseCommit}:{})});
// Hele det normale cache-native-mål; ingen fri Python-/SDK-kommando.
function prepareSelectedOwnedCacheNativeSourceTarget(commands){
  const dependency=commands.includes(OWNED_CACHE_DEPENDENCY_COMMAND),native=commands.includes(OWNED_CACHE_NATIVE_COMMAND);
  if(!dependency&&!native)return null;
  assert(dependency&&native&&commands.indexOf(OWNED_CACHE_DEPENDENCY_COMMAND)<commands.indexOf(OWNED_CACHE_NATIVE_COMMAND),
    'SOURCE_OWNED_CACHE_NATIVE_PLAN_REFUSED');
  assert.equal(process.platform,'linux','SOURCE_OWNED_CACHE_NATIVE_LINUX_REQUIRED');
  const node24=process.env.RAVRADAR_SOURCE_NODE24;
  assert(typeof node24==='string'&&path.isAbsolute(node24)&&path.basename(node24)==='node'
    &&!/[\r\n]/.test(node24),'SOURCE_OWNED_CACHE_NODE24_REFUSED');
  const executable=fs.lstatSync(node24);
  assert(executable.isFile()&&!executable.isSymbolicLink()&&fs.realpathSync(node24)===node24,
    'SOURCE_OWNED_CACHE_NODE24_REFUSED');
  const environment=Object.fromEntries(['PATH','LD_LIBRARY_PATH','LIBRARY_PATH','LANG','LC_ALL','LC_CTYPE','RUNNER_TRACKING_ID']
    .filter(key=>typeof process.env[key]==='string').map(key=>[key,process.env[key]]));
  environment.PATH=path.dirname(node24)+path.delimiter+(environment.PATH??'');
  assert.match(execFileSync(node24,['--version'],{env:environment,encoding:'utf8',timeout:5000,
    stdio:['ignore','pipe','pipe']}),/^v24\.\d+\.\d+\n$/,'SOURCE_OWNED_CACHE_NODE24_REFUSED');
  const runtimePrefix=fs.realpathSync(path.resolve(path.dirname(node24),'..'));
  const npmCli=fs.realpathSync(path.join(path.dirname(node24),'npm'));
  const npmRelative=path.relative(runtimePrefix,npmCli);
  assert(!npmRelative.startsWith('..')&&!path.isAbsolute(npmRelative)&&path.basename(npmCli)==='npm-cli.js'
    &&JSON.parse(fs.readFileSync(path.join(path.dirname(npmCli),'../package.json'),'utf8')).name==='npm',
    'SOURCE_OWNED_CACHE_NPM_REFUSED');
  const action=path.join(ROOT,'.github/actions/save-owned-dmi-grib');
  assert.equal(fs.realpathSync(action),action,'SOURCE_OWNED_CACHE_ROOT_REFUSED');
  try{fs.lstatSync(path.join(action,'.npmrc'));throw new Error('SOURCE_OWNED_CACHE_CONFIG_REFUSED');}
  catch(error){if(error?.code!=='ENOENT')throw error;}
  const cache=path.join(action,'.npm-cache');
  fs.mkdirSync(cache,{recursive:true});
  const cacheStat=fs.lstatSync(cache);
  assert(cacheStat.isDirectory()&&!cacheStat.isSymbolicLink()&&fs.realpathSync(cache)===cache,
    'SOURCE_OWNED_CACHE_PATH_REFUSED');
  // To forskellige tomme, egne konfigurationer; ingen bruger-/registrycredentials.
  for(const [key,name]of [['npm_config_userconfig','.native-source-user.npmrc'],
    ['npm_config_globalconfig','.native-source-global.npmrc']]){
    const file=path.join(cache,name);
    try{const fd=fs.openSync(file,fs.constants.O_WRONLY|fs.constants.O_CREAT|fs.constants.O_EXCL|fs.constants.O_NOFOLLOW,0o600);
      fs.closeSync(fd);}catch(error){if(error?.code!=='EEXIST')throw error;}
    const stat=fs.lstatSync(file);
    assert(stat.isFile()&&!stat.isSymbolicLink()&&stat.nlink===1&&stat.size===0,
      'SOURCE_OWNED_CACHE_CONFIG_REFUSED');
    environment[key]=file;
  }
  environment.npm_config_cache=cache;
  try{
    execFileSync(node24,[npmCli,'ci','--ignore-scripts','--no-audit','--no-fund'],
      {cwd:action,env:environment,timeout:300000,stdio:['ignore','inherit','inherit']});
  }catch{throw new Error('SOURCE_OWNED_CACHE_PREREQUISITE_FAILED');}
  return {node24,environment};
}
function ownedCacheNativeInvocation(command,runtime){
  assert(runtime&&typeof runtime.node24==='string','SOURCE_OWNED_CACHE_RUNTIME_REQUIRED');
  if(command===OWNED_CACHE_DEPENDENCY_COMMAND)return {program:runtime.node24,
    args:['scripts/test-owned-dmi-cache-dependency.mjs'],env:runtime.environment};
  assert.equal(command,OWNED_CACHE_NATIVE_COMMAND,'SOURCE_OWNED_CACHE_COMMAND_REFUSED');
  const runnerMetadata=Object.fromEntries(['RUNNER_ENVIRONMENT','ImageOS']
    .filter(key=>typeof process.env[key]==='string').map(key=>[key,process.env[key]]));
  return {program:'python',args:['-B','scripts/test-owned-dmi-grib-save-native.py','--node24-path',runtime.node24],
    env:{...runtime.environment,...runnerMetadata}};
}

function prepareSelectedScalarSourceTarget(commands){
  if(!commands.includes('node --test scripts/test-weather-component-normal-wireup.mjs')
    &&!commands.includes('node scripts/test-copernicus-component-index.mjs --baltic-temperature')
    &&!commands.includes('node --test scripts/test-weather-component-progress-cache.mjs scripts/test-weather-component-progress-workflow.mjs scripts/test-dmi-progress-inputs.mjs'))return;
  // Same declared CP runtime as ordinary weather. Prepare it only for its actual
  // consumer target, outside the test and without the producer's credentials.
  const environment={...Object.fromEntries(LOCAL_RESTORE_ENVIRONMENT
    .filter(key=>typeof process.env[key]==='string').map(key=>[key,process.env[key]])),
    ...copernicusOfflineEnvironment(process.env),
    PIP_CONFIG_FILE:process.platform==='win32'?'NUL':'/dev/null'};
  try{
    execFileSync(process.env.PYTHON??'python',['-m','pip','install','--disable-pip-version-check','--no-input',
      '-r','requirements-copernicus.txt'],
    {cwd:ROOT,env:environment,timeout:120000,maxBuffer:2*1024*1024,stdio:['ignore','inherit','inherit']});
  }catch{throw new Error('SOURCE_TARGETED_SCALAR_PREREQUISITE_FAILED');}
}
function finalProofHash(zip){
  assert(Buffer.isBuffer(zip)&&zip.length>0&&zip.length<=LIMIT);
  const raw=execFileSync('python',['-c',[
    'import io,sys,zipfile','z=zipfile.ZipFile(io.BytesIO(sys.stdin.buffer.read()))',
    'assert z.namelist()==["source-tree-content-proof.json"]','i=z.infolist()[0]',
    'assert not i.is_dir() and 0<i.file_size<=32768 and not (i.flag_bits & 1)',
    'sys.stdout.buffer.write(z.read(i))',
  ].join(';')],{input:zip,maxBuffer:32768,timeout:10000,stdio:['pipe','pipe','pipe']});
  assert(raw.length>0&&raw.length<=32768);return sha(raw);
}
export function formatSourcePlanFallback(scope,plan){
  assert(scope==='change'||scope==='cumulative','SOURCE_TARGETED_REFUSAL_SCOPE');
  const [reason]=plan.reasonCodes;
  const category=plan.reasonCodes.length===1&&typeof reason==='string'&&/^CURRENT_[A-Z_]{1,65}$/.test(reason)
    ?reason:'CURRENT_PLAN_REFUSED';
  return 'SOURCE_PLAN_FALLBACK '+JSON.stringify({scope,reason:category});
}

async function selectImpactPlan(baselineCommit,head,refusalScope){
  const {planSourceCurrentContractsFromGit}=await import('./source-current-contract-plan.mjs');
  const plan=planSourceCurrentContractsFromGit({baselineCommit,candidateCommit:head,expectedHead:head});
  if(plan.status==='PLANNED'&&plan.selection==='CURRENT_CONTRACTS')
    return {mode:'CURRENT_V3',plan,commands:plan.commands};
  // Keep the existing workflow decision. Expose only the planner's bounded category.
  if(refusalScope)console.log(formatSourcePlanFallback(refusalScope,plan));
  return null;
}
function currentJob(result,current){
  assert(result&&Array.isArray(result.jobs)&&result.total_count===result.jobs.length&&result.jobs.length<=100);
  const job=one(result.jobs.filter(row=>row.name===PULL_REQUEST_SOURCE_JOB));
  assert(positive(job.id));assert.equal(job.run_id,current.runId);assert.equal(job.run_attempt,current.runAttempt);
  assert.equal(job.head_sha,current.head);assert.equal(job.status,'in_progress');return job.id;
}
function freshPostTargetReader(){
  let category='REQUEST_NOT_STARTED',httpStatus=0;
  const fetchImpl=globalThis.fetch;
  const get=assistantPublic591Reader({fetchImpl:async(url,options)=>{
    try{
      const response=await fetchImpl(url,options);
      httpStatus=Number.isInteger(response.status)&&response.status>=100&&response.status<=599?response.status:0;
      category=response.ok?'HTTP_OK_BODY_OR_JSON_FAILED':'HTTP_STATUS_FAILED';return response;
    }catch(error){
      category=error?.name==='TimeoutError'?'FETCH_TIMEOUT':error?.name==='AbortError'?'FETCH_ABORT'
        :['UND_ERR_SOCKET','UND_ERR_CONNECT_TIMEOUT','UND_ERR_HEADERS_TIMEOUT','UND_ERR_BODY_TIMEOUT',
          'ECONNRESET','ECONNREFUSED','ENOTFOUND','EAI_AGAIN','ETIMEDOUT'].includes(error?.cause?.code)
          ?'FETCH_NETWORK':'FETCH_OTHER';
      throw error;
    }
  }});
  return async(phase,route)=>{
    category='REQUEST_NOT_STARTED';httpStatus=0;
    try{return await get(route);}catch(error){
      // Only closed categories and a bounded status; never raw transport data.
      try{console.error('SOURCE_TARGETED_POSTCHECK '+JSON.stringify({phase,category,httpStatus}));}
      catch{ /* A failed diagnostic must preserve the original rejection. */ }
      throw error;
    }
  };
}

function verifiedMergeTreeAndParents(commit,sha){
  assert(commit?.sha===sha&&oid(commit.tree?.sha)&&Array.isArray(commit.parents)&&commit.parents.length===2,
    'SOURCE_TARGETED_EVENT_MERGE_REF_UNVERIFIED');
  const parents=commit.parents.map(parent=>parent?.sha);
  assert(parents.every(oid)&&parents[0]!==parents[1],'SOURCE_TARGETED_EVENT_MERGE_REF_UNVERIFIED');
  return [commit.tree.sha,...parents];
}

export async function assertTargetedEventMergeBinding({pullMergeSha,expectedRef,eventMergeSha,readMergeRef,readMergeCommit,finalRead=false}){
  assert(oid(eventMergeSha),'SOURCE_TARGETED_EVENT_MERGE_SHA_INVALID');
  if(pullMergeSha===eventMergeSha&&!finalRead)return;
  // The PR projection can lag the event. At the final check, require the
  // current ref even when the projection still echoes the event SHA.
  const actual=await readMergeRef();
  const currentMergeSha=actual?.object?.sha;
  assert(actual?.ref===expectedRef&&actual.object?.type==='commit'&&oid(currentMergeSha),
    'SOURCE_TARGETED_EVENT_MERGE_REF_UNVERIFIED');
  if(currentMergeSha!==eventMergeSha){
    // GitHub can regenerate a test merge with new commit metadata. A change
    // in the actual tree or either ordered parent still requires new proof.
    assert(typeof readMergeCommit==='function','SOURCE_TARGETED_EVENT_MERGE_REF_UNVERIFIED');
    try{
      const [event,current]=await Promise.all([readMergeCommit(eventMergeSha),readMergeCommit(currentMergeSha)]);
      assert.deepEqual(verifiedMergeTreeAndParents(current,currentMergeSha),verifiedMergeTreeAndParents(event,eventMergeSha));
    }catch{throw new Error('SOURCE_TARGETED_EVENT_MERGE_REF_UNVERIFIED');}
  }
  if(finalRead)assert(pullMergeSha===null||pullMergeSha===eventMergeSha||pullMergeSha===currentMergeSha,
    'SOURCE_TARGETED_EVENT_MERGE_PROJECTION_CONFLICT');
}

async function requireClearMainSourceHistory(context,access){
  let history;
  try{
    const {remaining}=sourceImpactEvidenceBudget(access.getJson,access.getArtifactZip);
    history=await finishLaterMainSourceInspection({env:context,proofTime:0,
      record:{runId:String(context.GITHUB_RUN_ID)},getJson:access.getJson,remaining});
  }catch{
    throw frontierRefused('LATER_NEGATIVE_OR_UNKNOWN','later-source-history-read-unavailable');
  }
  if(history)throw frontierRefused('LATER_NEGATIVE_OR_UNKNOWN',history.reason);
}

// No caller-selected baseline, root, paths, commands, modes or dependency skips.
// FULL is a handoff to the existing digest/deep workflow, not a green receipt.
export async function coordinateTargetedSourceProducer(){
  assert.equal(arguments.length,0,'SOURCE_TARGETED_PRODUCER_NO_OVERRIDES');
  const env=process.env,head=env.SOURCE_GATE_HEAD_SHA;
  let current,content,impactPlan,cumulativeImpactPlan,changeBase,baseline,get,jobRoute,pullRoute,pull,
    eventMergeSha,eventMerge,eventMergeRef,eventMergeRefRoute,frontierDiscovery,frontierAccess;
  let preflightStage='LOCAL_CONTEXT';
  try{
    assert.equal(env.GITHUB_EVENT_NAME,'pull_request');assert.equal(env.GITHUB_REPOSITORY,ORIGIN.repository);
    assert(oid(head));clean(head);
    const pullRequest=Number(env.PULL_REQUEST_NUMBER),runId=Number(env.GITHUB_RUN_ID),runAttempt=Number(env.GITHUB_RUN_ATTEMPT);
    for(const id of [pullRequest,runId,runAttempt])assert(positive(id));
    assert.equal(runAttempt,1);assert.equal(env.GITHUB_JOB,'validate');
    get=assistantPublic591Reader();const repo='/repos/'+env.GITHUB_REPOSITORY;
    preflightStage='PULL_REQUEST_READ';
    pullRoute=repo+'/pulls/'+pullRequest;pull=await get(pullRoute);
    preflightStage='PULL_REQUEST_BINDING';
    assert.equal(pull.number,pullRequest);assert.equal(pull.state,'open');
    assert.equal(pull.head?.sha,head);assert.equal(pull.head?.repo?.full_name,env.GITHUB_REPOSITORY);
    assert.equal(pull.base?.ref,'main');assert.equal(pull.base?.repo?.full_name,env.GITHUB_REPOSITORY);
    // This is the immutable merge commit supplied to the pull_request job.
    // The PR API can still project the base from when the PR was opened.
    preflightStage='EVENT_MERGE_REF';
    eventMergeSha=env.GITHUB_SHA;
    eventMergeRef=`refs/pull/${pullRequest}/merge`;
    eventMergeRefRoute=repo+`/git/ref/pull/${pullRequest}/merge`;
    assert.equal(env.GITHUB_REF,eventMergeRef);
    preflightStage='EVENT_MERGE_SHA';
    assert(oid(eventMergeSha));
    const readMergeCommit=async sha=>{
      const result=await get(repo+'/git/commits/'+sha);
      if(sha===eventMergeSha)eventMerge=result;
      return result;
    };
    preflightStage='EVENT_MERGE_BINDING';
    await assertTargetedEventMergeBinding({pullMergeSha:pull.merge_commit_sha,expectedRef:eventMergeRef,eventMergeSha,
      readMergeRef:()=>get(eventMergeRefRoute),readMergeCommit});
    preflightStage='EVENT_MERGE_READ';
    eventMerge??=await readMergeCommit(eventMergeSha);
    preflightStage='EVENT_MERGE_PARENTS';
    assert.equal(eventMerge.sha,eventMergeSha);
    assert(Array.isArray(eventMerge.parents)&&eventMerge.parents.length===2);
    const [pullBaseCommit,eventHead]=eventMerge.parents.map(parent=>parent.sha);
    assert(oid(pullBaseCommit)&&pullBaseCommit!==head);
    assert.equal(eventHead,head);
    preflightStage='CURRENT_SOURCE_PLAN';
    const mergeBase=text(['merge-base','--all',pullBaseCommit,head]);assert(oid(mergeBase));
    changeBase={commit:mergeBase,gitTree:text(['rev-parse',mergeBase+'^{tree}']),pullBaseCommit};
    impactPlan=await selectImpactPlan(mergeBase,head,'change');
    if(!impactPlan)return full('COMPLETE_DIFF_REQUIRES_FULL',changeBase);
    let baselineHint=null;
    try{
      const hint=readCurrentChangeReviewBaselineHint(pull,head);
      if(hint){git(['merge-base','--is-ancestor',hint,mergeBase]);baselineHint=hint;}
    }catch{
      // An unusable locator supplies no authority and does not replace the
      // legacy fallback or its later complete CONTROL review/refusal.
    }
    content=sourceTreeContentSha256(head,{git});current={repository:env.GITHUB_REPOSITORY,head,
      sourceTreeSha256:content,pullRequest,runId,runAttempt,jobId:0};
    preflightStage='RUN_IDENTITY';
    const runRoute=repo+'/actions/runs/'+runId,run=await get(runRoute);
    assert.equal(run.id,runId);assert.equal(run.run_attempt,runAttempt);assert.equal(run.head_sha,head);
    assert.equal(run.event,'pull_request');assert.equal(run.path,PULL_REQUEST_SOURCE_WORKFLOW);
    assert.equal(run.status,'in_progress');assert.equal(run.repository?.full_name,current.repository);
    assert.equal(run.head_repository?.full_name,current.repository);
    preflightStage='JOB_IDENTITY';
    jobRoute=runRoute+'/attempts/'+runAttempt+'/jobs?per_page=100';current.jobId=currentJob(await get(jobRoute),current);
    // At most one untrusted ROOT-marker locator precedes the unchanged bounded
    // first-parent fallback. Both use the same cumulative plan and normal FULL
    // discovery/qualification; a TARGETED namespace never becomes FULL.
    preflightStage='BASELINE_EVIDENCE';
    const fallback=text(['rev-list','--first-parent','--max-count=6',mergeBase]).split('\n');
    assert(fallback.length>0&&fallback.length<=6&&fallback.every(oid));
    // The latest source receipt supplies an untrusted FULL locator, never test
    // authority. The existing FULL reader still authenticates it independently.
    let originReference=null;
    if(!baselineHint){
      const access=sourceImpactEvidenceAccess();frontierAccess=access;
      const baseContext={GITHUB_REPOSITORY:current.repository,GITHUB_REF:'refs/heads/main',
        GITHUB_SHA:mergeBase,GITHUB_RUN_ID:String(current.runId)};
      const found=await discoverTargetedSourceGate(baseContext,sourceTreeContentSha256(mergeBase,{git}),
        {...access,readGit:git});
      if(found.frontierAvailability==='INCOMPLETE_JOB_PROJECTION'){
        await requireClearMainSourceHistory(baseContext,access);
        return full('TARGETED_BASE_STEP_PROJECTION_INCOMPLETE',changeBase);
      }
      frontierDiscovery=found;
      if(['CONTRADICTION','UNPROVED'].includes(found.frontierAvailability))throw frontierRefused('CONTRADICTION',found.reason);
      if(found.requiresVerification===true&&found.baselineReferenceLocator){
        const hint=found.baselineReferenceLocator;
        if(oid(hint.mergeCommit)){
          git(['merge-base','--is-ancestor',hint.mergeCommit,mergeBase]);originReference=hint;
        }
      }
    }
    const candidates=[...new Set([...(baselineHint?[baselineHint]:[]),
      ...(originReference?[originReference.mergeCommit]:[]),...fallback])];
    for(const candidate of candidates){
      const plan=await selectImpactPlan(candidate,head,'cumulative');
      // Older ancestry can only add paths. Unknown/shared cumulative impact
      // needs the existing full workflow, without downloading private blobs.
      if(!plan)return full('CUMULATIVE_DIFF_REQUIRES_FULL',changeBase);
      let reference;
      if(originReference?.mergeCommit===candidate)reference=originReference;
      else {
      const sourceTreeSha256=sourceTreeContentSha256(candidate,{git});
      const located=await discoverPullRequestSourceGate({GITHUB_REPOSITORY:current.repository,GITHUB_REF:'refs/heads/main',
        GITHUB_SHA:candidate},sourceTreeSha256,route=>get(route));
      if(located.required)continue;
      const record=located.record;assert.equal(record.proofKind,'pull-request');assert.equal(record.runAttempt,1);
      const listing=await get(repo+'/actions/runs/'+record.runId+'/artifacts?per_page=100');
      assert(Array.isArray(listing.artifacts)&&listing.total_count===listing.artifacts.length&&listing.total_count<=100);
      const artifactName=sourceTreeProofArtifactName({pullRequestNumber:record.pullRequestNumber,
        headSha:record.producerHeadSha,sourceTreeSha256});
      const final=one(listing.artifacts.filter(row=>row.name===artifactName&&row.expired===false));
      const native=one(listing.artifacts.filter(row=>row.name==='native586-phase-'+record.runId+'-1-'+record.producerHeadSha
        &&row.expired===false));
      for(const artifact of [final,native]){
        assert(positive(artifact.id)&&positive(artifact.size_in_bytes)&&artifact.size_in_bytes<=LIMIT);
        assert.equal(artifact.workflow_run?.id,Number(record.runId));assert.equal(artifact.workflow_run?.head_sha,record.producerHeadSha);
        assert.match(artifact.digest,/^sha256:[a-f0-9]{64}$/);
      }
      const zipRoute=repo+'/actions/artifacts/'+final.id+'/zip',zip=await get(zipRoute,{zip:true});
      assert.equal(zip.length,final.size_in_bytes);assert.equal('sha256:'+sha(zip),final.digest);
      const jobs=await get(repo+'/actions/runs/'+record.runId+'/attempts/1/jobs?per_page=100');
      assert(jobs.total_count===jobs.jobs.length&&jobs.jobs.length<=100);
      reference={repository:current.repository,mergeCommit:candidate,producerHead:record.producerHeadSha,
        sourceTreeSha256,pullRequest:record.pullRequestNumber,runId:Number(record.runId),runAttempt:1,
        jobId:one(jobs.jobs.filter(row=>row.name===PULL_REQUEST_SOURCE_JOB)).id,
        finalArtifactId:final.id,finalArtifactDigest:final.digest,finalProofSha256:finalProofHash(zip),
        nativeArtifactId:native.id,nativeArtifactDigest:native.digest};
      }
      // One closed source phase covers the complete FULL qualification and
      // signed ZIP redirects. The native/discovery default remains 24/60.
      const qualification=sourceImpactEvidenceAccess();
      const qualified=await qualifySourceImpactFullBaseline({reference,candidateCommit:head},
        {...qualification,readGit:git});
      if(qualified.kind!==SOURCE_IMPACT_FULL_BASELINE_KIND){
        try{console.error('SOURCE_FULL_BASELINE_DIAGNOSTIC '+JSON.stringify({stage:qualified.diagnosticStage}));}
        catch{ /* A failed diagnostic must preserve the original fallback. */ }
        return full('FULL_BASELINE_NOT_QUALIFIED',changeBase);
      }
      baseline=qualified;cumulativeImpactPlan=plan;break;
    }
    if(!baseline)return full('NO_QUALIFIED_FULL_ANCESTOR',changeBase);
    preflightStage='CANDIDATE_READBACK';
    clean(head);assert.equal(sourceTreeContentSha256(head,{git}),content);
  }catch(error){
    if(error?.code==='SOURCE_TARGETED_FRONTIER_REFUSED')throw error;
    try{console.error('SOURCE_TARGETED_PREFLIGHT '+JSON.stringify({stage:preflightStage}));}
    catch{ /* A failed diagnostic must preserve the original fallback. */ }
    return full('TARGETED_PRECONDITION_UNAVAILABLE');
  }

  // Candidate verifier modules and the shared native path were loaded above.
  // Only actual Git HEAD=base can enter the unchanged complete merged consumer.
  const baseContext={GITHUB_REPOSITORY:current.repository,GITHUB_REF:'refs/heads/main',
    GITHUB_SHA:changeBase.commit,GITHUB_RUN_ID:String(current.runId)};
  const access=frontierAccess??sourceImpactEvidenceAccess();
  const found=frontierDiscovery??await discoverTargetedSourceGate(baseContext,
    sourceTreeContentSha256(changeBase.commit,{git}),{...access,readGit:git});
  let frontier;
  if(found.requiresVerification!==true){
    if(!['MISSING','EXPIRED','INCOMPLETE_JOB_PROJECTION'].includes(found.frontierAvailability))
      throw frontierRefused('UNPROVED',found.reason);
    // No typed frontier supplies a temporal exemption: inspect all bounded
    // exact-base source history before choosing fresh cumulative targets.
    await requireClearMainSourceHistory(baseContext,access);
    if(found.frontierAvailability==='INCOMPLETE_JOB_PROJECTION')
      return full('TARGETED_BASE_STEP_PROJECTION_INCOMPLETE',changeBase);
    frontier={schemaVersion:1,kind:'QUALIFIED_CHANGE_FRONTIER',mode:'FULL',repository:current.repository,
      commit:baseline.mergeCommit,gitTree:baseline.gitTree,sourceTreeSha256:baseline.sourceTreeSha256,
      sourceRecord:null,sourceProofTime:null,missingReason:found.frontierAvailability};
  }else{
    if(!['weather-source-current-contracts-v3','weather-source-current-change-v4'].includes(found.locator.contractId))
      throw frontierRefused('UNSUPPORTED_TYPE');
    await import('./source-current-contract-plan.mjs');
    await import('./source-current-contract-receipt.mjs');
    let decision;
    try{
      clean(current.head);git(['checkout','--detach',changeBase.commit]);clean(changeBase.commit);
      decision=await decideTargetedPrFrontier(found.locator,baseContext,{...access,readGit:git});
    }finally{
      git(['checkout','--detach',current.head]);clean(current.head);
      assert.equal(sourceTreeContentSha256(current.head,{git}),content,'SOURCE_TARGETED_FRONTIER_RESTORE');
    }
    if(decision?.required!==false)throw frontierRefused('CONTRADICTION',decision?.reason);
    frontier=verifiedMainSourceFrontier(decision);
    if(!frontier||frontier.commit!==changeBase.commit||frontier.gitTree!==changeBase.gitTree)
      throw frontierRefused('UNBRANDED_RESULT');
  }
  const executionPlan=frontier.mode==='MAIN'?impactPlan:cumulativeImpactPlan;

  // From the first selected command onward, a failure or source drift is RED.
  // It must never become a successful FULL handoff or partial TARGETED proof.
  // A missing ROOT review is a precise CONTROL refusal, never an expensive
  // automatic FULL rerun or an unreviewed short qualification.
  const reviewInput=()=>({current,fullBaseline:baseline,changeBase,currentPlan:impactPlan.plan,cumulativePlan:cumulativeImpactPlan.plan});
  const controlReview=readCurrentChangeReview(pull,reviewInput(),changeBase.pullBaseCommit);
  assertCurrentChangeReceiptCapacity({...reviewInput(),frontier});
  clean(head);prepareSelectedScalarSourceTarget(executionPlan.commands);
  const ownedCacheNative=prepareSelectedOwnedCacheNativeSourceTarget(executionPlan.commands);
  const commandResults=[];
  for(const command of executionPlan.commands){
    assert(command===OWNED_CACHE_NATIVE_COMMAND||/^node(?: [A-Za-z0-9_./:-]+)+$/.test(command));
    clean(head);
    const start=performance.now(),result=await new Promise(resolve=>{
      let error=null;
      // The whole planner test can exceed the usual five-minute limit.
      const timeout=command==='node --test scripts/test-source-current-contracts.mjs'?480_000:300_000;
      const localRestoreEnvironment=command===LOCAL_RESTORE_SELF_TEST
        ?Object.fromEntries(LOCAL_RESTORE_ENVIRONMENT.filter(key=>typeof env[key]==='string').map(key=>[key,env[key]]))
        :undefined;
      const invocation=command===OWNED_CACHE_NATIVE_COMMAND||command===OWNED_CACHE_DEPENDENCY_COMMAND
        ?ownedCacheNativeInvocation(command,ownedCacheNative)
        :{program:process.execPath,args:command.split(' ').slice(1),env:localRestoreEnvironment};
      const child=spawn(invocation.program,invocation.args,
        {cwd:ROOT,stdio:'inherit',shell:false,timeout,env:invocation.env});
      child.once('error',value=>{error=value;});
      child.once('close',(status,signal)=>resolve({status,signal,error}));
    });
    const row={phase:'targeted',command,elapsedMs:Math.max(0,Math.round(performance.now()-start)),
      outcome:result.status===0&&!result.error&&!result.signal?'PASS':'FAIL'};
    console.log('SOURCE_TIME '+JSON.stringify(row));commandResults.push(row);
    assert.equal(row.outcome,'PASS','SOURCE_TARGETED_PRODUCER_COMMAND_FAILED');
  }
  clean(head);assert.equal(sourceTreeContentSha256(head,{git}),content);
  const finalPlan=await selectImpactPlan(changeBase.commit,head);
  const finalContinuity=await selectImpactPlan(baseline.mergeCommit,head);
  assert(isDeepStrictEqual(finalPlan,impactPlan)&&isDeepStrictEqual(finalContinuity,cumulativeImpactPlan),
    'SOURCE_TARGETED_PRODUCER_DIFF_MOVED');
  const frontierFresh=sourceImpactEvidenceAccess();
  const {remaining:remainingFresh}=sourceImpactEvidenceBudget(frontierFresh.getJson,frontierFresh.getArtifactZip);
  const negative=await finishLaterMainSourceInspection({env:baseContext,
    proofTime:frontier.mode==='MAIN'?frontier.sourceProofTime:0,
    record:frontier.sourceRecord??{runId:String(current.runId)},getJson:frontierFresh.getJson,remaining:remainingFresh});
  if(negative)throw frontierRefused('LATER_NEGATIVE_OR_UNKNOWN',negative.reason);
  // Check the Git ref after the targets, independently of the PR projection.
  const finalGet=freshPostTargetReader(),freshPull=await finalGet('PULL',pullRoute);
  assert.equal(freshPull.number,current.pullRequest);assert.equal(freshPull.state,'open');
  assert.equal(freshPull.head?.sha,head);
  assert.equal(freshPull.head?.repo?.full_name,current.repository);
  assert.equal(freshPull.base?.repo?.full_name,current.repository);assert.equal(freshPull.base?.ref,'main');
  assert.equal(currentJob(await finalGet('JOB',jobRoute),current),current.jobId);
  // Explicit revalidation also works with the earlier authenticated transport.
  const readFreshRef=assistantPublic591Reader({fetchImpl:async(url,options)=>{
    const response=await globalThis.fetch(url,{
      ...options,headers:{...options.headers,'Cache-Control':'no-cache'},
    });
    if(response.status!==200){
      response.body?.cancel().catch(()=>{});
      throw new Error('SOURCE_TARGETED_REF_REVALIDATION_FAILED');
    }
    return response;
  }});
  await assertTargetedEventMergeBinding({pullMergeSha:freshPull.merge_commit_sha,expectedRef:eventMergeRef,eventMergeSha,
    readMergeRef:()=>readFreshRef(eventMergeRefRoute),
    readMergeCommit:async sha=>sha===eventMergeSha?eventMerge:finalGet('MERGE_COMMIT',
      `/repos/${current.repository}/git/commits/${sha}`),finalRead:true});
  // Both PR projections can still represent an older base during regeneration.
  const mainRef=await readFreshRef(`/repos/${current.repository}/git/ref/heads/main`);
  assert(mainRef?.ref==='refs/heads/main'&&mainRef.object?.type==='commit'
    &&mainRef.object.sha===changeBase.pullBaseCommit,'SOURCE_TARGETED_EVENT_MERGE_BASE_MOVED');
  assert(isDeepStrictEqual(controlReview,
    readCurrentChangeReview(freshPull,reviewInput(),changeBase.pullBaseCommit)),
    'SOURCE_TARGETED_CONTROL_REVIEW_MOVED');
  const receipt=await buildCurrentChangeSourceReceipt({...reviewInput(),frontier,commandResults});
  clean(head);assert.equal(sourceTreeContentSha256(head,{git}),content);
  return {schemaVersion:1,selection:'TARGETED',reasonCode:'QUALIFIED_FULL_ANCESTOR_AND_SELECTED_COMMANDS_PASS',
    sourceTreeSha256:content,artifactName:receipt.artifactName,receiptPath:RECEIPT,receipt,
    targetedCommandsExecuted:commandResults.length,deliveryAuthority:false};
}

if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{
    assert.equal(process.argv.length,2,'SOURCE_TARGETED_PRODUCER_NO_OPTIONS');
    const result=await coordinateTargetedSourceProducer();
    if(result.selection==='TARGETED'){
      const cache=path.join(ROOT,'.cache');if(!fs.existsSync(cache))fs.mkdirSync(cache);
      assert(fs.lstatSync(cache).isDirectory()&&!fs.lstatSync(cache).isSymbolicLink());
      fs.writeFileSync(path.join(ROOT,RECEIPT),JSON.stringify(result.receipt)+'\n',{flag:'wx'});
    }
    const fields={selection:result.selection,reason_code:result.reasonCode};
    if(result.selection==='TARGETED')Object.assign(fields,{artifact_name:result.artifactName,
      receipt_path:result.receiptPath,source_tree_sha256:result.sourceTreeSha256});
    fs.appendFileSync(process.env.GITHUB_OUTPUT,Object.entries(fields).map(([key,value])=>key+'='+value+'\n').join(''));
    console.log('SOURCE_IMPACT '+JSON.stringify({...fields,targetedCommandsExecuted:result.targetedCommandsExecuted}));
  }catch{console.error('SOURCE_TARGETED_PRODUCER_FAILED');process.exitCode=1;}
}
