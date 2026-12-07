// Private inactive proposal. Real final source discovery/issuance is a separate reviewed act.
// No SAME_H0 projection, metadata event, arbitrary family, tuple or root override.
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {FROZEN590_CODE_SOURCE_PROVENANCE,assertFrozen590CodeSourceSelected,
  FROZEN591_CODE_SOURCE_PROVENANCE,assertFrozen591CodeSourceSelected,assertSource597CodeSourceSelected,assertSource598CodeSourceSelected,assertSource599CodeSourceSelected,
  SOURCE601_ORIGINAL_DATA_PROFILE,SOURCE603_ORIGINAL_DATA_PROFILE,SOURCE604_ORIGINAL_DATA_PROFILE}
  from '../check-assistant-later-h0-predecessor-source.mjs';
import {NATIVE_ORIGINAL_CONTINUITY_BINDING,NATIVE_ORIGINAL_CONTINUITY_OUTPUT,
  readNativeOriginalContinuityCanonicalSource,nativeOriginalContinuityDefinition}
  from './native-original-continuity-successor-source.mjs';
export const ASSISTANT_LATER_H0_BINDING=Object.freeze({
  "version": "20261022181403",
  "C": "5c0b6a2c6ceb4ba9c5f224cb5d3fda693f300a8902da3f7561167f72cbab78b4",
  "I": "5584d8e59f8d21785fd08b32f9beb22cf879cdb4892a11ede24eb862d9a0dca2",
  "T": "cd3a3648ad5093662871559aa39d77671eda27edf1f9edc82a104c5430a43a21"
});
export const ASSISTANT_LATER_H0_OUTPUT=Object.freeze({
  "migrationSha256": "b14ec45f920a86b9b055f4c30c716695fee767e25564249ac22ca448e1776fa7",
  "canonicalSha256": "b14e0f9905bed1a4a2be13870bd2af54f82ebdcf4703847548b227ad2051ad04",
  "checkpointContractSha256": "207733bbbea2aa2f7747685a1a626b63d740aee3b607cfb920fabe50619e6596",
  "tripBindingPolicySha256": "831d5472a32eb22339253e2b0734bd9cc9b478e48ec6caf078e2fd42de646d67"
});
export const ASSISTANT_LATER_H0_RELEASE='4.0.587'; // Local source issuance, not installation or public delivery.
export const ASSISTANT_LATER_H0_BEFORE=Object.freeze({
  sourceHead:'7df56f36f705db641b3f9476ee8ca1b4c4cfed0c',
  sourceTree:'57192d6d5cfbd8709f3558ad8afaaf10dd6cafe0',
  version:'20261021150500',
  C:'eb042ae79b64df21537421283a0d62d39af22c2d1a38707e530970af6bc7c8dd',
  I:'6d8f7cca203b5f7ee5155f3c0cdb39403a02fd0eb30fecaca5070ef9f814a805',
  T:'d2d93920aacc4be877da22c7b9e31e21426e647227a2c5018ee14b3a267500c7',
  canonicalSha256:'d2ecf4414b020478789ed9007b3fe466c16ecc8e01b1053445397d241159065b'});
const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const sha=v=>crypto.createHash('sha256').update(v).digest('hex');
export const assistantLaterH0Definition=nativeOriginalContinuityDefinition;
export const ASSISTANT_LATER_H0_ALIASES=Object.freeze([
  Object.freeze({name:'ravradar_ravscore_checkpoint_ask586_state_valid',signature:'(jsonb,text)'}),
  Object.freeze({name:'ravradar_ravscore_checkpoint_ask586_payload_valid',signature:'(jsonb,timestamptz)'})]);
export function requireAssistantLaterH0Binding(){
  assert.equal(arguments.length,0);
  const b=ASSISTANT_LATER_H0_BINDING;
  assert(b&&Object.isFrozen(b),'ASSISTANT_LATER_H0_UNISSUED');
  assert.deepEqual(Object.keys(b).sort(),['C','I','T','version']);
  assert.match(b.version,/^[0-9]{14}$/);assert(b.version>ASSISTANT_LATER_H0_BEFORE.version);
  for(const key of ['C','I','T'])assert.match(b[key],/^[a-f0-9]{64}$/);
  assert.equal(new Set(['C','I','T'].flatMap(k=>[b[k],ASSISTANT_LATER_H0_BEFORE[k]])).size,6);
  return b;
}
export function requireAssistantLaterH0Output(){
  assert.equal(arguments.length,0);requireAssistantLaterH0Binding();const p=ASSISTANT_LATER_H0_OUTPUT;
  assert(p&&Object.isFrozen(p),'ASSISTANT_LATER_H0_SQL_UNISSUED');
  assert.deepEqual(Object.keys(p).sort(),['canonicalSha256','checkpointContractSha256','migrationSha256','tripBindingPolicySha256']);
  for(const value of Object.values(p))assert.match(value,/^[a-f0-9]{64}$/);return p;
}
export function requireAssistantLaterH0Release(){
  assert.equal(arguments.length,0);requireAssistantLaterH0Output();
  const release=ASSISTANT_LATER_H0_RELEASE;
  assert.equal(typeof release,'string','ASSISTANT_LATER_H0_RELEASE_UNISSUED');
  assert.match(release,/^4\.0\.[1-9][0-9]*$/);
  assert(Number(release.split('.').at(-1))>586,'Fixed assistant successor release must follow genuine586');
  return release; // Fixed source metadata, never caller-selected admission.
}
export function assistantLaterH0Migration(){
  const {version}=requireAssistantLaterH0Binding();
  const id=version+'_assistant_later_h0_original_bound_successor';return Object.freeze({version,id,filename:id+'.sql'});
}
export function assertAssistantLaterH0Target(descriptor,targetReferenceAt){
  assert.equal(arguments.length,2);
  assert.equal(descriptor?.modelBinding?.modelBundleSha256,ASSISTANT_LATER_H0_BEFORE.I);
  assert.equal(descriptor?.contractHashes?.continuationStateContractSha256,ASSISTANT_LATER_H0_BEFORE.T);
  for(const value of [descriptor.productionReferenceAt,targetReferenceAt]){
    assert.equal(typeof value,'string');assert.match(value,/^\d{4}-\d{2}-\d{2}T\d{2}:00:00\.000Z$/);
    assert.equal(new Date(value).toISOString(),value);
  }
  assert(Date.parse(targetReferenceAt)>Date.parse(descriptor.productionReferenceAt),'ASSISTANT_LATER_H0_STRICTLY_LATER');
  return true; // Pure shape/time assertion: NOT authentication or a handle.
}
export function assertAssistantLaterH0Caller(env){
  assert.equal(arguments.length,1);assert.equal(env.GITHUB_WORKFLOW,'Update weather and deploy RavRadar');
  assert.equal(env.GITHUB_REF,'refs/heads/main');
  assert(['workflow_dispatch','schedule'].includes(env.GITHUB_EVENT_NAME));
  assert.match(env.GITHUB_RUN_ATTEMPT??'',/^[1-9][0-9]{0,5}$/);assert.match(env.GITHUB_SHA??'',/^[a-f0-9]{40}$/);
  assert(['integrated','integrated-historical-maintenance'].includes(env.OPERATIONAL_ACTION));
  for(const key of ['CHECKPOINT_ONLY','QUICK_CONFIRMATION','COMPLETED_PRIVATE_RUNTIME',
    'NATIVE_IDENTITY_RECOVERY','RAVRADAR_WEATHER_STATE_EPOCH_BOOTSTRAP',
    'RAVRADAR_WEATHER_STATE_EPOCH_CHECKPOINT_REENTRY','RESTART_ARCHIVED_WEATHER',
    'PUBLISH_NEWEST_SAVED_WEATHER'])assert.notEqual(env[key],'true','ASSISTANT_LATER_H0_ORDINARY_ONLY');
}
export async function readAssistantLaterH0PredecessorCanonicalSource(){
  assert.equal(arguments.length,0);
  assert.deepEqual({version:NATIVE_ORIGINAL_CONTINUITY_BINDING.version,
    C:NATIVE_ORIGINAL_CONTINUITY_BINDING.C,I:NATIVE_ORIGINAL_CONTINUITY_BINDING.I,
    T:NATIVE_ORIGINAL_CONTINUITY_BINDING.T,canonicalSha256:NATIVE_ORIGINAL_CONTINUITY_OUTPUT.canonicalSha256},
    Object.fromEntries(['version','C','I','T','canonicalSha256'].map(k=>[k,ASSISTANT_LATER_H0_BEFORE[k]])));
  const source=await readNativeOriginalContinuityCanonicalSource();
  assert.equal(sha(source.canonicalSource),ASSISTANT_LATER_H0_BEFORE.canonicalSha256);
  assert.equal(source.admission,'NO_ADMISSION');return source;
}
export function assistantLaterH0CheckpointContractFromBase(source,base){
  assert.equal(sha(base.definition),base.sha256);let text=base.definition;
  for(let i=0;i<ASSISTANT_LATER_H0_ALIASES.length;i++){
    const whole=nativeOriginalContinuityDefinition(source,ASSISTANT_LATER_H0_ALIASES[i].name);
    text+='\n-- assistant-later-h0-original586-'+(i===0?'state':'payload')+'-validator --\n'
      +whole.slice(whole.indexOf('as $$')+5,whole.lastIndexOf('$$;')).replace(/\r\n?/g,'\n').trim();
  }return Object.freeze({id:base.id,definition:text,sha256:sha(text)});
}
export async function readAssistantLaterH0CanonicalSource(options){
  const pins=requireAssistantLaterH0Output(),migration=assistantLaterH0Migration();
  assert(arguments.length<=1);
  return readFixedCanonicalSource(ISSUED587_SOURCE,options,pins,migration);
}
async function readFixedCanonicalSource(profile,options,pins,migration){
  assert(profile===ISSUED587_SOURCE||profile===PUBLIC587_SUCCESSOR_SOURCE||profile===PUBLIC588_SUCCESSOR_SOURCE||profile===PUBLIC590_SUCCESSOR_SOURCE||profile===PUBLIC591_SUCCESSOR_SOURCE||profile===INSTALLED593_ORIGINAL591_SOURCE||profile===SCALAR597_LATER_H0_SOURCE||profile===ASSISTANT_AFTER597_SOURCE||profile===ASSISTANT_AFTER598_SOURCE||profile===ASSISTANT_AFTER599_SOURCE||profile===ASSISTANT_AFTER601_SOURCE||profile===BALTIC_TEMPERATURE_SOURCE||profile===BALTIC_CURRENT_SOURCE,'ASSISTANT_SUCCESSOR_UNKNOWN_SOURCE_PROFILE');
  let migrationsDirectory=path.join(ROOT,'supabase/migrations');
  if(options!==undefined){assert(options&&Object.getPrototypeOf(options)===Object.prototype);
    assert.deepEqual(Object.keys(options),['migrationsDirectory']);assert(path.isAbsolute(options.migrationsDirectory));
    migrationsDirectory=path.resolve(options.migrationsDirectory);}
  const prior=await profile.readPredecessor();
  const file=path.join(migrationsDirectory,migration.filename),stat=await fs.lstat(file);
  assert(stat.isFile()&&!stat.isSymbolicLink());const bytes=await fs.readFile(file);
  assert.equal(sha(bytes),pins.migrationSha256);
  const sql=bytes.toString('utf8'),def=nativeOriginalContinuityDefinition;
  const replacements=['integrated_state_valid','payload_valid','integrated_state_reason','payload_reason',
    'cas','contract'].map(s=>'ravradar_ravscore_checkpoint_'+s);
  replacements.splice(4,0,'ravradar_trip_v3_binding_allowed');
  assert.deepEqual([...sql.matchAll(/^create or replace function public\.([a-z0-9_]+)\(/gm)].map(m=>m[1]),
    [...profile.aliases.map(row=>row.name),...replacements]);
  let canonicalSource=prior.canonicalSource;
  for(const name of replacements){const before=def(canonicalSource,name);
    assert.equal(canonicalSource.split(before).length,2);canonicalSource=canonicalSource.replace(before,()=>def(sql,name));}
  const addition=profile.aliases.map(row=>def(sql,row.name)
    +'\nrevoke all on function public.'+row.name+row.signature+' from public, anon, authenticated;\n\n').join('');
  const anchor=def(canonicalSource,replacements[0]);canonicalSource=canonicalSource.replace(anchor,()=>addition+anchor);
  assert.equal(sha(canonicalSource),pins.canonicalSha256);
  let inverse=canonicalSource.replace(addition,'');
  for(const name of [...replacements].reverse())inverse=inverse.replace(def(inverse,name),()=>def(prior.canonicalSource,name));
  assert.equal(inverse,prior.canonicalSource,'Whole genuine'+profile.previousRelease+' canonical inverse');
  for(const original of prior.originalDefinitions)assert.equal(def(canonicalSource,original.name),original.definition);
  assert.deepEqual(await fs.readFile(file),bytes);
  return Object.freeze({...prior,canonicalSource,migration,admission:'NO_ADMISSION'});
}

// Fast profil for den faktisk offentlige 587. Disse kildepins er DATA,
// ikke en snapshotkapabilitet eller tilladelse til at lÃ¦se en anden familie.
export const ASSISTANT_PUBLIC587_SUCCESSOR_BEFORE=Object.freeze({
  sourceHead:'aab72babd27175a4276c2a2f1965c74bb021b4af',
  sourceTree:'959f63d40c3980e804caa750da227cbd96e34a49',
  version:'20261022181403',
  C:'5c0b6a2c6ceb4ba9c5f224cb5d3fda693f300a8902da3f7561167f72cbab78b4',
  I:'5584d8e59f8d21785fd08b32f9beb22cf879cdb4892a11ede24eb862d9a0dca2',
  T:'cd3a3648ad5093662871559aa39d77671eda27edf1f9edc82a104c5430a43a21',
  canonicalSha256:'b14e0f9905bed1a4a2be13870bd2af54f82ebdcf4703847548b227ad2051ad04'});
export const ASSISTANT_PUBLIC587_SUCCESSOR_BINDING=Object.freeze({
  version:'20261025110000',
  C:'00905533cd243ffce8e507beedbc39c8dba26e635b59fa154e6f9ab20575780c',
  I:'5348f3ae7401d3a09dd180d45690f56b3cfec4a30af5a4928bdd9581f9d8ebac',
  T:'d98559d56d7bfe9b141cf1ddab73cddffb688a3b6766f5f9f3779b226f573701'});
export const ASSISTANT_PUBLIC587_SUCCESSOR_OUTPUT=Object.freeze({
  migrationSha256:'363d3f304150e8abd61e0217848839bd7babb4e5687f3e61a1a6e84b948f589f',
  canonicalSha256:'cc97ffdf3533dc16e2325205ad75a3d5bfaadca44fa45b7bbadaaa6e8580b38a',
  checkpointContractSha256:'899a3b770fd0e987fb3a578d221f7f903a9e6dbd09c89817e06252db3cdbc0fe',
  tripBindingPolicySha256:'78cea33888241950c77b7db287627ae34626580d52ca35b9d4c90ddc10842984'});
export const ASSISTANT_PUBLIC587_SUCCESSOR_RELEASE='4.0.588'; // Lokal kildeudstedelse, ikke installation eller offentlig levering.
export const ASSISTANT_PUBLIC587_SUCCESSOR_ALIASES=Object.freeze([
  Object.freeze({name:'ravradar_ravscore_checkpoint_ask587_state_valid',signature:'(jsonb,text)'}),
  Object.freeze({name:'ravradar_ravscore_checkpoint_ask587_payload_valid',signature:'(jsonb,timestamptz)'})]);
export function requireAssistantPublic587SuccessorBinding(){
  assert.equal(arguments.length,0);
  const b=ASSISTANT_PUBLIC587_SUCCESSOR_BINDING;
  assert(b&&Object.isFrozen(b),'ASSISTANT_PUBLIC587_SUCCESSOR_UNISSUED');
  assert.deepEqual(Object.keys(b).sort(),['C','I','T','version']);
  assert.match(b.version,/^[0-9]{14}$/);assert(b.version>ASSISTANT_PUBLIC587_SUCCESSOR_BEFORE.version);
  for(const key of ['C','I','T'])assert.match(b[key],/^[a-f0-9]{64}$/);
  assert.equal(new Set(['C','I','T'].flatMap(k=>[b[k],ASSISTANT_PUBLIC587_SUCCESSOR_BEFORE[k]])).size,6);
  return b;
}
export function requireAssistantPublic587SuccessorOutput(){
  assert.equal(arguments.length,0);requireAssistantPublic587SuccessorBinding();
  const p=ASSISTANT_PUBLIC587_SUCCESSOR_OUTPUT;
  assert(p&&Object.isFrozen(p),'ASSISTANT_PUBLIC587_SUCCESSOR_SQL_UNISSUED');
  assert.deepEqual(Object.keys(p).sort(),['canonicalSha256','checkpointContractSha256','migrationSha256','tripBindingPolicySha256']);
  for(const value of Object.values(p))assert.match(value,/^[a-f0-9]{64}$/);return p;
}
export function requireAssistantPublic587SuccessorRelease(){
  assert.equal(arguments.length,0);requireAssistantPublic587SuccessorOutput();
  assert.equal(ASSISTANT_PUBLIC587_SUCCESSOR_RELEASE,'4.0.588','ASSISTANT_PUBLIC587_SUCCESSOR_RELEASE_UNISSUED');
  return ASSISTANT_PUBLIC587_SUCCESSOR_RELEASE;
}
export function assistantPublic587SuccessorMigration(){
  assert.equal(arguments.length,0);
  const {version}=requireAssistantPublic587SuccessorBinding();
  const id=version+'_assistant_public587_later_h0_original_bound_successor';
  return Object.freeze({version,id,filename:id+'.sql'});
}
export async function readAssistantPublic587PredecessorCanonicalSource(){
  assert.equal(arguments.length,0);
  const binding=requireAssistantLaterH0Binding(),output=requireAssistantLaterH0Output();
  assert.equal(requireAssistantLaterH0Release(),'4.0.587');
  assert.deepEqual({...binding,canonicalSha256:output.canonicalSha256},
    Object.fromEntries(['version','C','I','T','canonicalSha256'].map(k=>[k,ASSISTANT_PUBLIC587_SUCCESSOR_BEFORE[k]])));
  assert.equal(output.migrationSha256,'b14ec45f920a86b9b055f4c30c716695fee767e25564249ac22ca448e1776fa7');
  assert.equal(output.checkpointContractSha256,'207733bbbea2aa2f7747685a1a626b63d740aee3b607cfb920fabe50619e6596');
  assert.equal(output.tripBindingPolicySha256,'831d5472a32eb22339253e2b0734bd9cc9b478e48ec6caf078e2fd42de646d67');
  const prior=await readAssistantLaterH0CanonicalSource();
  assert.equal(sha(prior.canonicalSource),ASSISTANT_PUBLIC587_SUCCESSOR_BEFORE.canonicalSha256);
  assert.equal(prior.admission,'NO_ADMISSION');
  return prior; // Kun eksakt udstedt SQL-kilde; ingen B/S- eller installeret DB-autoritet.
}
export function assistantPublic587SuccessorCheckpointContractFromBase(source,base){
  assert.equal(arguments.length,2);
  const preserved=assistantLaterH0CheckpointContractFromBase(source,base);
  let text=preserved.definition;
  for(let i=0;i<ASSISTANT_PUBLIC587_SUCCESSOR_ALIASES.length;i++){
    const whole=nativeOriginalContinuityDefinition(source,ASSISTANT_PUBLIC587_SUCCESSOR_ALIASES[i].name);
    text+='\n-- assistant-later-h0-original587-'+(i===0?'state':'payload')+'-validator --\n'
      +whole.slice(whole.indexOf('as $$')+5,whole.lastIndexOf('$$;')).replace(/\r\n?/g,'\n').trim();
  }
  return Object.freeze({id:base.id,definition:text,sha256:sha(text)});
}

const ISSUED587_SOURCE=Object.freeze({
  readPredecessor:readAssistantLaterH0PredecessorCanonicalSource,
  aliases:ASSISTANT_LATER_H0_ALIASES,previousRelease:586});
const PUBLIC587_SUCCESSOR_SOURCE=Object.freeze({
  readPredecessor:readAssistantPublic587PredecessorCanonicalSource,
  aliases:ASSISTANT_PUBLIC587_SUCCESSOR_ALIASES,previousRelease:587});
export async function readAssistantPublic587SuccessorCanonicalSource(options){
  const pins=requireAssistantPublic587SuccessorOutput(),migration=assistantPublic587SuccessorMigration();
  assert(arguments.length<=1);
  return readFixedCanonicalSource(PUBLIC587_SUCCESSOR_SOURCE,options,pins,migration);
}


// Kalender-only efter den Ã¦gte588-familie. Udstedt kildebinding, ikke installeret; ingen SOURCE-aktivering.
// Disse nye kildeejede felter kan ikke sÃ¦ttes af miljÃ¸, tuple eller caller.
export const ASSISTANT_PUBLIC588_SUCCESSOR_BEFORE=Object.freeze({
  sourceHead:'b57480082fb16f31ed4e4aa2bc308fff9abfe2d0',sourceTree:'fe3b9bf6270c2a506aac003d57e1e4d2a7d491de',
  version:'20261025110000',
  C:'00905533cd243ffce8e507beedbc39c8dba26e635b59fa154e6f9ab20575780c',
  I:'5348f3ae7401d3a09dd180d45690f56b3cfec4a30af5a4928bdd9581f9d8ebac',
  T:'d98559d56d7bfe9b141cf1ddab73cddffb688a3b6766f5f9f3779b226f573701',
  canonicalSha256:'cc97ffdf3533dc16e2325205ad75a3d5bfaadca44fa45b7bbadaaa6e8580b38a',
});
export const ASSISTANT_PUBLIC588_SUCCESSOR_BINDING=Object.freeze({
  version:'20261027124633',
  C:'bca59cb435cb3f35041c665d2954f0ef04b189b572219771fc5628e4f7ccb551',
  I:'4c94c24e7d14d66c20cc3c2c3d0389cadb0c3e9e76fcfe692943c6087df56819',
  T:'d444e6141038f56dd04b97a55eefe07bbd98f122fb3b76a43bdddacff2d88c8a',
});
export const ASSISTANT_PUBLIC588_SUCCESSOR_OUTPUT=Object.freeze({
  migrationSha256:'eb0262716b66d29d52bf0ac4412c475ab5e9ea69e1cad15eabc9a31b48bcf821',
  canonicalSha256:'4c853a74379abb6983d6d06c353f0b51cf9b004859aa571fc4d5b668274d36df',
  checkpointContractSha256:'27f2c947268693a0d545ba8f1066c16cae789efe440f12b4295dca46c62ec8c9',
  tripBindingPolicySha256:'822f0052836a5b6acf40aa905374a29cb512d10c04ee0d4b6fccdc06f752f14d',
});
export const ASSISTANT_PUBLIC588_SUCCESSOR_RELEASE='4.0.590';
export const ASSISTANT_PUBLIC588_SUCCESSOR_ALIASES=Object.freeze([
  Object.freeze({name:'ravradar_ravscore_checkpoint_ask588_state_valid',signature:'(jsonb,text)'}),
  Object.freeze({name:'ravradar_ravscore_checkpoint_ask588_payload_valid',signature:'(jsonb,timestamptz)'})]);
export function requireAssistantPublic588SuccessorBinding(){
  assert.equal(arguments.length,0);
  const b=ASSISTANT_PUBLIC588_SUCCESSOR_BINDING;
  assert(b&&Object.isFrozen(b),'ASSISTANT_PUBLIC588_SUCCESSOR_UNISSUED');
  assert.deepEqual(Object.keys(b).sort(),['C','I','T','version']);
  assert.match(b.version,/^[0-9]{14}$/);assert(b.version>ASSISTANT_PUBLIC588_SUCCESSOR_BEFORE.version);
  for(const key of ['C','I','T'])assert.match(b[key],/^[a-f0-9]{64}$/);
  assert.equal(new Set(['C','I','T'].flatMap(k=>[b[k],ASSISTANT_PUBLIC588_SUCCESSOR_BEFORE[k]])).size,6);
  for(const key of ['sourceHead','sourceTree'])assert.match(ASSISTANT_PUBLIC588_SUCCESSOR_BEFORE[key],/^[a-f0-9]{40}$/);
  return b;
}
export function requireAssistantPublic588SuccessorOutput(){
  assert.equal(arguments.length,0);requireAssistantPublic588SuccessorBinding();
  const p=ASSISTANT_PUBLIC588_SUCCESSOR_OUTPUT;
  assert(p&&Object.isFrozen(p),'ASSISTANT_PUBLIC588_SUCCESSOR_SQL_UNISSUED');
  assert.deepEqual(Object.keys(p).sort(),['canonicalSha256','checkpointContractSha256','migrationSha256','tripBindingPolicySha256']);
  for(const value of Object.values(p))assert.match(value,/^[a-f0-9]{64}$/);return p;
}
export function requireAssistantPublic588SuccessorRelease(){
  assert.equal(arguments.length,0);requireAssistantPublic588SuccessorOutput();
  const release=ASSISTANT_PUBLIC588_SUCCESSOR_RELEASE;
  assert.equal(typeof release,'string','ASSISTANT_PUBLIC588_SUCCESSOR_RELEASE_UNISSUED');
  assert.match(release,/^4\.0\.[1-9][0-9]*$/);
  assert(Number(release.split('.').at(-1))>588,'Fixed calendar successor release must follow genuine588');
  return release;
}
export function assistantPublic588SuccessorMigration(){
  assert.equal(arguments.length,0);
  const {version}=requireAssistantPublic588SuccessorBinding();
  const id=version+'_assistant_public588_later_h0_original_bound_successor';
  return Object.freeze({version,id,filename:id+'.sql'});
}
export async function readAssistantPublic588PredecessorCanonicalSource(){
  assert.equal(arguments.length,0);
  const binding=requireAssistantPublic587SuccessorBinding(),output=requireAssistantPublic587SuccessorOutput();
  assert.equal(requireAssistantPublic587SuccessorRelease(),'4.0.588');
  assert.deepEqual({...binding,canonicalSha256:output.canonicalSha256},
    Object.fromEntries(['version','C','I','T','canonicalSha256'].map(k=>[k,ASSISTANT_PUBLIC588_SUCCESSOR_BEFORE[k]])));
  const prior=await readAssistantPublic587SuccessorCanonicalSource();
  assert.equal(sha(prior.canonicalSource),ASSISTANT_PUBLIC588_SUCCESSOR_BEFORE.canonicalSha256);
  assert.equal(prior.admission,'NO_ADMISSION');return prior;
}
export function assistantPublic588SuccessorCheckpointContractFromBase(source,base){
  assert.equal(arguments.length,2);
  let text=assistantPublic587SuccessorCheckpointContractFromBase(source,base).definition;
  for(let i=0;i<ASSISTANT_PUBLIC588_SUCCESSOR_ALIASES.length;i++){
    const whole=nativeOriginalContinuityDefinition(source,ASSISTANT_PUBLIC588_SUCCESSOR_ALIASES[i].name);
    text+='\n-- assistant-later-h0-original588-'+(i===0?'state':'payload')+'-validator --\n'
      +whole.slice(whole.indexOf('as $$')+5,whole.lastIndexOf('$$;')).replace(/\r\n?/g,'\n').trim();
  }
  return Object.freeze({id:base.id,definition:text,sha256:sha(text)});
}
const PUBLIC588_SUCCESSOR_SOURCE=Object.freeze({
  readPredecessor:readAssistantPublic588PredecessorCanonicalSource,
  aliases:ASSISTANT_PUBLIC588_SUCCESSOR_ALIASES,previousRelease:588});
export async function readAssistantPublic588SuccessorCanonicalSource(options){
  const pins=requireAssistantPublic588SuccessorOutput(),migration=assistantPublic588SuccessorMigration();
  assert(arguments.length<=1);
  return readFixedCanonicalSource(PUBLIC588_SUCCESSOR_SOURCE,options,pins,migration);
}

// UNISSUED next family: immutable590 data, no selected qualified CODE parent.
export const ASSISTANT_PUBLIC590_SUCCESSOR_PARENT=Object.freeze({
  selected:FROZEN590_CODE_SOURCE_PROVENANCE.selected,
  sourceHead:FROZEN590_CODE_SOURCE_PROVENANCE.head,sourceTree:FROZEN590_CODE_SOURCE_PROVENANCE.tree,
});
export const ASSISTANT_PUBLIC590_SUCCESSOR_BEFORE=Object.freeze({
  sourceHead:ASSISTANT_PUBLIC590_SUCCESSOR_PARENT.sourceHead,
  sourceTree:ASSISTANT_PUBLIC590_SUCCESSOR_PARENT.sourceTree,
  ...ASSISTANT_PUBLIC588_SUCCESSOR_BINDING,
  canonicalSha256:ASSISTANT_PUBLIC588_SUCCESSOR_OUTPUT.canonicalSha256,
});
export function requireAssistantPublic590SuccessorParent(){
  assert.equal(arguments.length,0);
  const parent=ASSISTANT_PUBLIC590_SUCCESSOR_PARENT;
  assert(parent&&Object.isFrozen(parent),'ASSISTANT_PUBLIC590_PARENT_UNSELECTED');
  assert.deepEqual(Object.keys(parent).sort(),['selected','sourceHead','sourceTree']);
  assert.equal(parent.selected,true,'ASSISTANT_PUBLIC590_PARENT_UNSELECTED');
  assertFrozen590CodeSourceSelected(); // Same single source-owned parent; no caller override.
  for(const key of ['sourceHead','sourceTree'])assert.match(parent[key],/^[a-f0-9]{40}$/);
  assert.equal(requireAssistantPublic588SuccessorRelease(),'4.0.590');
  assert.deepEqual({...requireAssistantPublic588SuccessorBinding(),canonicalSha256:requireAssistantPublic588SuccessorOutput().canonicalSha256},
    Object.fromEntries(['version','C','I','T','canonicalSha256'].map(key=>[key,ASSISTANT_PUBLIC590_SUCCESSOR_BEFORE[key]])));
  return ASSISTANT_PUBLIC590_SUCCESSOR_BEFORE; // DATA only; not a qualification receipt or runtime authority.
}
export const ASSISTANT_PUBLIC590_SUCCESSOR_BINDING=Object.freeze({"version":"20261028223717","C":"38738b7d7d3bfd74958ab2453422f2416338e99dac53d12f7098ad8c3539ec64","I":"ebd5ac3dac09b7afb51e46d18920f6932b478b7ef15bdd31190c128273cb6a54","T":"b490f11d14cfe607839d7848bbcdb8e9df7abdfe62c82983e5247fb4ca3dcc0d"});
export const ASSISTANT_PUBLIC590_SUCCESSOR_OUTPUT=Object.freeze({"migrationSha256":"72b53fb08ea0e5cebcda7e1cbf3bc49a8a3f2417975daeb6daf530c9029c6835","canonicalSha256":"3c289bcd54c9286c1dbbcce82f401305df021a48a1408b146f7bc96f09f754b9","checkpointContractSha256":"e674f6b149042c24f1ffa7cb82cd0623f004d827f89b5a0c3a3b700b7386b7fb","tripBindingPolicySha256":"9319d189f1b09f32ffd357589d0a2c44f46438b7550c6bca96b20430f8db83e1"});
export const ASSISTANT_PUBLIC590_SUCCESSOR_RELEASE="4.0.591";
export const ASSISTANT_PUBLIC590_SUCCESSOR_ALIASES=Object.freeze([
  Object.freeze({name:'ravradar_ravscore_checkpoint_ask590_state_valid',signature:'(jsonb,text)'}),
  Object.freeze({name:'ravradar_ravscore_checkpoint_ask590_payload_valid',signature:'(jsonb,timestamptz)'})]);
export function requireAssistantPublic590SuccessorBinding(){
  assert.equal(arguments.length,0);
  requireAssistantPublic590SuccessorParent(); // FIRST: no parent, no successor.
  const b=ASSISTANT_PUBLIC590_SUCCESSOR_BINDING;
  assert(b&&Object.isFrozen(b),'ASSISTANT_PUBLIC590_SUCCESSOR_UNISSUED');
  assert.deepEqual(Object.keys(b).sort(),['C','I','T','version']);
  assert.match(b.version,/^[0-9]{14}$/);assert(b.version>ASSISTANT_PUBLIC590_SUCCESSOR_BEFORE.version);
  for(const key of ['C','I','T'])assert.match(b[key],/^[a-f0-9]{64}$/);
  assert.equal(new Set(['C','I','T'].flatMap(k=>[b[k],ASSISTANT_PUBLIC590_SUCCESSOR_BEFORE[k]])).size,6);
  for(const key of ['sourceHead','sourceTree'])assert.match(ASSISTANT_PUBLIC590_SUCCESSOR_BEFORE[key],/^[a-f0-9]{40}$/);
  return b;
}
export function requireAssistantPublic590SuccessorOutput(){
  assert.equal(arguments.length,0);requireAssistantPublic590SuccessorBinding();
  const p=ASSISTANT_PUBLIC590_SUCCESSOR_OUTPUT;
  assert(p&&Object.isFrozen(p),'ASSISTANT_PUBLIC590_SUCCESSOR_SQL_UNISSUED');
  assert.deepEqual(Object.keys(p).sort(),['canonicalSha256','checkpointContractSha256','migrationSha256','tripBindingPolicySha256']);
  for(const value of Object.values(p))assert.match(value,/^[a-f0-9]{64}$/);return p;
}
export function requireAssistantPublic590SuccessorRelease(){
  assert.equal(arguments.length,0);requireAssistantPublic590SuccessorOutput();
  const release=ASSISTANT_PUBLIC590_SUCCESSOR_RELEASE;
  assert.equal(typeof release,'string','ASSISTANT_PUBLIC590_SUCCESSOR_RELEASE_UNISSUED');
  assert.match(release,/^4\.0\.[1-9][0-9]*$/);
  assert(Number(release.split('.').at(-1))>590,'Fixed assistant successor release must follow genuine590');
  return release;
}
export function assistantPublic590SuccessorMigration(){
  assert.equal(arguments.length,0);
  const {version}=requireAssistantPublic590SuccessorBinding();
  const id=version+'_assistant_public590_later_h0_original_bound_successor';
  return Object.freeze({version,id,filename:id+'.sql'});
}
export async function readAssistantPublic590PredecessorCanonicalSource(){
  assert.equal(arguments.length,0);requireAssistantPublic590SuccessorParent();
  const prior=await readAssistantPublic588SuccessorCanonicalSource();
  assert.equal(sha(prior.canonicalSource),ASSISTANT_PUBLIC590_SUCCESSOR_BEFORE.canonicalSha256);
  assert.equal(prior.admission,'NO_ADMISSION');return prior;
}
export function assistantPublic590SuccessorCheckpointContractFromBase(source,base){
  assert.equal(arguments.length,2);
  let text=assistantPublic588SuccessorCheckpointContractFromBase(source,base).definition;
  for(let i=0;i<ASSISTANT_PUBLIC590_SUCCESSOR_ALIASES.length;i++){
    const whole=nativeOriginalContinuityDefinition(source,ASSISTANT_PUBLIC590_SUCCESSOR_ALIASES[i].name);
    text+='\n-- assistant-later-h0-original590-'+(i===0?'state':'payload')+'-validator --\n'
      +whole.slice(whole.indexOf('as $$')+5,whole.lastIndexOf('$$;')).replace(/\r\n?/g,'\n').trim();
  }
  return Object.freeze({id:base.id,definition:text,sha256:sha(text)});
}
const PUBLIC590_SUCCESSOR_SOURCE=Object.freeze({
  readPredecessor:readAssistantPublic590PredecessorCanonicalSource,
  aliases:ASSISTANT_PUBLIC590_SUCCESSOR_ALIASES,previousRelease:590});
export async function readAssistantPublic590SuccessorCanonicalSource(options){
  const pins=requireAssistantPublic590SuccessorOutput(),migration=assistantPublic590SuccessorMigration();
  assert(arguments.length<=1);
  return readFixedCanonicalSource(PUBLIC590_SUCCESSOR_SOURCE,options,pins,migration);
}


export function assertAssistantPublic590SuccessorTarget(descriptor,targetReferenceAt){
  assert.equal(arguments.length,2);
  assert.equal(descriptor?.modelBinding?.modelBundleSha256,ASSISTANT_PUBLIC590_SUCCESSOR_BEFORE.I);
  assert.equal(descriptor?.contractHashes?.continuationStateContractSha256,ASSISTANT_PUBLIC590_SUCCESSOR_BEFORE.T);
  for(const value of [descriptor.productionReferenceAt,targetReferenceAt]){
    assert.equal(typeof value,'string');assert.match(value,/^\d{4}-\d{2}-\d{2}T\d{2}:00:00\.000Z$/);
    assert.equal(new Date(value).toISOString(),value);
  }
  assert(Date.parse(targetReferenceAt)>Date.parse(descriptor.productionReferenceAt),'ASSISTANT_PUBLIC590_SUCCESSOR_STRICTLY_LATER');
  return true; // Ren data-/tidskontrol, ingen autentificering eller kapabilitet.
}
export function assertAssistantPublic590SuccessorCaller(env){
  assert.equal(arguments.length,1);
  // GitHub retains the top-level caller identity inside reusable workflows.
  // These are the two existing ordinary entrances, not caller-selected aliases.
  assert(['Update weather and deploy RavRadar','Run current RavRadar weather once'].includes(env.GITHUB_WORKFLOW));
  assert.equal(env.GITHUB_REF,'refs/heads/main');
  assert(['workflow_dispatch','schedule'].includes(env.GITHUB_EVENT_NAME));
  assert.match(env.GITHUB_RUN_ATTEMPT??'',/^[1-9][0-9]{0,5}$/);assert.match(env.GITHUB_SHA??'',/^[a-f0-9]{40}$/);
  assert(['integrated','integrated-historical-maintenance'].includes(env.OPERATIONAL_ACTION));
  for(const key of ['CHECKPOINT_ONLY','QUICK_CONFIRMATION','COMPLETED_PRIVATE_RUNTIME',
    'NATIVE_IDENTITY_RECOVERY','RAVRADAR_WEATHER_STATE_EPOCH_BOOTSTRAP',
    'RAVRADAR_WEATHER_STATE_EPOCH_CHECKPOINT_REENTRY','RESTART_ARCHIVED_WEATHER',
    'PUBLISH_NEWEST_SAVED_WEATHER'])assert.notEqual(env[key],'true','ASSISTANT_LATER_H0_ORDINARY_ONLY');
}

export const INACTIVE_ASSISTANT_PUBLIC590_SUCCESSOR=Object.freeze({
  sourcePhase:'assistant-public590-successor',before:ASSISTANT_PUBLIC590_SUCCESSOR_BEFORE,
  binding:ASSISTANT_PUBLIC590_SUCCESSOR_BINDING,output:ASSISTANT_PUBLIC590_SUCCESSOR_OUTPUT,
  requireBinding:requireAssistantPublic590SuccessorBinding,requireOutput:requireAssistantPublic590SuccessorOutput,
  requireRelease:requireAssistantPublic590SuccessorRelease,migration:assistantPublic590SuccessorMigration,
  readCanonicalSource:readAssistantPublic590SuccessorCanonicalSource,
  assertTarget:assertAssistantPublic590SuccessorTarget,assertCaller:assertAssistantPublic590SuccessorCaller,
});


// Aktiv operativ familie vÃ¦lges KUN af denne gennemgÃ¥ede kilde. De gamle
// navngivne586â†’587-eksporter ovenfor forbliver historiske; NULL falder aldrig tilbage.
export function assertAssistantPublic587SuccessorTarget(descriptor,targetReferenceAt){
  assert.equal(arguments.length,2);
  assert.equal(descriptor?.modelBinding?.modelBundleSha256,ASSISTANT_PUBLIC587_SUCCESSOR_BEFORE.I);
  assert.equal(descriptor?.contractHashes?.continuationStateContractSha256,ASSISTANT_PUBLIC587_SUCCESSOR_BEFORE.T);
  for(const value of [descriptor.productionReferenceAt,targetReferenceAt]){
    assert.equal(typeof value,'string');assert.match(value,/^\d{4}-\d{2}-\d{2}T\d{2}:00:00\.000Z$/);
    assert.equal(new Date(value).toISOString(),value);
  }
  assert(Date.parse(targetReferenceAt)>Date.parse(descriptor.productionReferenceAt),'ASSISTANT_PUBLIC587_SUCCESSOR_STRICTLY_LATER');
  return true; // Ren data-/tidskontrol, ingen autentificering eller kapabilitet.
}
export function assertAssistantPublic587SuccessorCaller(env){
  assert.equal(arguments.length,1);
  // GitHub retains the top-level caller identity inside reusable workflows.
  // These are the two existing ordinary entrances, not caller-selected aliases.
  assert(['Update weather and deploy RavRadar','Run current RavRadar weather once'].includes(env.GITHUB_WORKFLOW));
  assert.equal(env.GITHUB_REF,'refs/heads/main');
  assert(['workflow_dispatch','schedule'].includes(env.GITHUB_EVENT_NAME));
  assert.match(env.GITHUB_RUN_ATTEMPT??'',/^[1-9][0-9]{0,5}$/);assert.match(env.GITHUB_SHA??'',/^[a-f0-9]{40}$/);
  assert(['integrated','integrated-historical-maintenance'].includes(env.OPERATIONAL_ACTION));
  for(const key of ['CHECKPOINT_ONLY','QUICK_CONFIRMATION','COMPLETED_PRIVATE_RUNTIME',
    'NATIVE_IDENTITY_RECOVERY','RAVRADAR_WEATHER_STATE_EPOCH_BOOTSTRAP',
    'RAVRADAR_WEATHER_STATE_EPOCH_CHECKPOINT_REENTRY','RESTART_ARCHIVED_WEATHER',
    'PUBLISH_NEWEST_SAVED_WEATHER'])assert.notEqual(env[key],'true','ASSISTANT_LATER_H0_ORDINARY_ONLY');
}
export function assertAssistantPublic588SuccessorTarget(descriptor,targetReferenceAt){
  assert.equal(arguments.length,2);
  assert.equal(descriptor?.modelBinding?.modelBundleSha256,ASSISTANT_PUBLIC588_SUCCESSOR_BEFORE.I);
  assert.equal(descriptor?.contractHashes?.continuationStateContractSha256,ASSISTANT_PUBLIC588_SUCCESSOR_BEFORE.T);
  for(const value of [descriptor.productionReferenceAt,targetReferenceAt]){
    assert.equal(typeof value,'string');assert.match(value,/^\d{4}-\d{2}-\d{2}T\d{2}:00:00\.000Z$/);
    assert.equal(new Date(value).toISOString(),value);
  }
  assert(Date.parse(targetReferenceAt)>Date.parse(descriptor.productionReferenceAt),'ASSISTANT_PUBLIC588_SUCCESSOR_STRICTLY_LATER');
  return true; // Ren data-/tidskontrol, ingen autentificering eller kapabilitet.
}
export function assertAssistantPublic588SuccessorCaller(env){
  assert.equal(arguments.length,1);
  // GitHub retains the top-level caller identity inside reusable workflows.
  // These are the two existing ordinary entrances, not caller-selected aliases.
  assert(['Update weather and deploy RavRadar','Run current RavRadar weather once'].includes(env.GITHUB_WORKFLOW));
  assert.equal(env.GITHUB_REF,'refs/heads/main');
  assert(['workflow_dispatch','schedule'].includes(env.GITHUB_EVENT_NAME));
  assert.match(env.GITHUB_RUN_ATTEMPT??'',/^[1-9][0-9]{0,5}$/);assert.match(env.GITHUB_SHA??'',/^[a-f0-9]{40}$/);
  assert(['integrated','integrated-historical-maintenance'].includes(env.OPERATIONAL_ACTION));
  for(const key of ['CHECKPOINT_ONLY','QUICK_CONFIRMATION','COMPLETED_PRIVATE_RUNTIME',
    'NATIVE_IDENTITY_RECOVERY','RAVRADAR_WEATHER_STATE_EPOCH_BOOTSTRAP',
    'RAVRADAR_WEATHER_STATE_EPOCH_CHECKPOINT_REENTRY','RESTART_ARCHIVED_WEATHER',
    'PUBLISH_NEWEST_SAVED_WEATHER'])assert.notEqual(env[key],'true','ASSISTANT_LATER_H0_ORDINARY_ONLY');
}
// Kun det eksplicitte kildevalg nedenfor aktiverer denne lukkede profil.
// Den tidligere udstedte588-profil og dens navngivne indgange bevares.
export const INACTIVE_ASSISTANT_PUBLIC588_SUCCESSOR=Object.freeze({
  sourcePhase:'assistant-public588-successor',before:ASSISTANT_PUBLIC588_SUCCESSOR_BEFORE,
  binding:ASSISTANT_PUBLIC588_SUCCESSOR_BINDING,output:ASSISTANT_PUBLIC588_SUCCESSOR_OUTPUT,
  requireBinding:requireAssistantPublic588SuccessorBinding,requireOutput:requireAssistantPublic588SuccessorOutput,
  requireRelease:requireAssistantPublic588SuccessorRelease,migration:assistantPublic588SuccessorMigration,
  readCanonicalSource:readAssistantPublic588SuccessorCanonicalSource,
  assertTarget:assertAssistantPublic588SuccessorTarget,assertCaller:assertAssistantPublic588SuccessorCaller,
});

export const ISSUED_ASSISTANT_PUBLIC588_PROFILE=Object.freeze({
  sourcePhase:'assistant-public587-successor',before:ASSISTANT_PUBLIC587_SUCCESSOR_BEFORE,
  binding:ASSISTANT_PUBLIC587_SUCCESSOR_BINDING,output:ASSISTANT_PUBLIC587_SUCCESSOR_OUTPUT,
  requireBinding:requireAssistantPublic587SuccessorBinding,requireOutput:requireAssistantPublic587SuccessorOutput,
  requireRelease:requireAssistantPublic587SuccessorRelease,migration:assistantPublic587SuccessorMigration,
  readCanonicalSource:readAssistantPublic587SuccessorCanonicalSource,
  assertTarget:assertAssistantPublic587SuccessorTarget,assertCaller:assertAssistantPublic587SuccessorCaller,
});
// Additive assistant592 candidate from the exact selected, issued public591 family.
export const ASSISTANT_PUBLIC591_SUCCESSOR_PARENT=Object.freeze({
  selected:FROZEN591_CODE_SOURCE_PROVENANCE.selected,
  sourceHead:FROZEN591_CODE_SOURCE_PROVENANCE.head,sourceTree:FROZEN591_CODE_SOURCE_PROVENANCE.tree,
});
export const ASSISTANT_PUBLIC591_SUCCESSOR_BEFORE=Object.freeze({
  sourceHead:ASSISTANT_PUBLIC591_SUCCESSOR_PARENT.sourceHead,
  sourceTree:ASSISTANT_PUBLIC591_SUCCESSOR_PARENT.sourceTree,
  ...ASSISTANT_PUBLIC590_SUCCESSOR_BINDING,
  canonicalSha256:ASSISTANT_PUBLIC590_SUCCESSOR_OUTPUT.canonicalSha256,
});
export function requireAssistantPublic591SuccessorParent(){
  assert.equal(arguments.length,0);
  const parent=ASSISTANT_PUBLIC591_SUCCESSOR_PARENT;
  assert(parent&&Object.isFrozen(parent),'ASSISTANT_PUBLIC591_PARENT_UNSELECTED');
  assert.deepEqual(Object.keys(parent).sort(),['selected','sourceHead','sourceTree']);
  assert.equal(parent.selected,true,'ASSISTANT_PUBLIC591_PARENT_UNSELECTED');
  assertFrozen590CodeSourceSelected(); // Same single source-owned parent; no caller override.
  for(const key of ['sourceHead','sourceTree'])assert.match(parent[key],/^[a-f0-9]{40}$/);
  assert.equal(requireAssistantPublic590SuccessorRelease(),'4.0.591');
  assert.deepEqual({...requireAssistantPublic590SuccessorBinding(),canonicalSha256:requireAssistantPublic590SuccessorOutput().canonicalSha256},
    Object.fromEntries(['version','C','I','T','canonicalSha256'].map(key=>[key,ASSISTANT_PUBLIC591_SUCCESSOR_BEFORE[key]])));
  return ASSISTANT_PUBLIC591_SUCCESSOR_BEFORE; // DATA only; not a qualification receipt or runtime authority.
}
export const ASSISTANT_PUBLIC591_SUCCESSOR_BINDING=Object.freeze({"version":"20261030105202","C":"12f78005304316a680716a1d437e06a582815c1645a2eb567028bcc18ff99ffa","I":"69bf81c3cc5e256deee2c116a52462597f4cfc47cb6c855c6dba969c1dcf4643","T":"e894dd096d03f71cc334d97f85931c2b3969e9b140cb5403a4787cf4b81fbc2e"});
export const ASSISTANT_PUBLIC591_SUCCESSOR_OUTPUT=Object.freeze({"migrationSha256":"47c51886a58aa1cfbbc244a5469ace67521774499135666c26fccd8c7f291bfd","canonicalSha256":"5f0a0cbf5b867c60e580c95f5de332b51ac6fa9e6a4d7e78101fc99aaf15b164","checkpointContractSha256":"fa0310dd89a87c5a094304d86c1cc32ff02ec334e0377d43a0a32f160d417da0","tripBindingPolicySha256":"9fcf2a0f204688df77d23624de97e7c44955f03b5441ab002abc723d5a5180f9"});
export const ASSISTANT_PUBLIC591_SUCCESSOR_RELEASE="4.0.593";
export const ASSISTANT_PUBLIC591_SUCCESSOR_ALIASES=Object.freeze([
  Object.freeze({name:'ravradar_ravscore_checkpoint_ask591_state_valid',signature:'(jsonb,text)'}),
  Object.freeze({name:'ravradar_ravscore_checkpoint_ask591_payload_valid',signature:'(jsonb,timestamptz)'})]);
export function requireAssistantPublic591SuccessorBinding(){
  assert.equal(arguments.length,0);
  requireAssistantPublic591SuccessorParent(); // FIRST: no parent, no successor.
  const b=ASSISTANT_PUBLIC591_SUCCESSOR_BINDING;
  assert(b&&Object.isFrozen(b),'ASSISTANT_PUBLIC591_SUCCESSOR_UNISSUED');
  assert.deepEqual(Object.keys(b).sort(),['C','I','T','version']);
  assert.match(b.version,/^[0-9]{14}$/);assert(b.version>ASSISTANT_PUBLIC591_SUCCESSOR_BEFORE.version);
  for(const key of ['C','I','T'])assert.match(b[key],/^[a-f0-9]{64}$/);
  assert.equal(new Set(['C','I','T'].flatMap(k=>[b[k],ASSISTANT_PUBLIC591_SUCCESSOR_BEFORE[k]])).size,6);
  for(const key of ['sourceHead','sourceTree'])assert.match(ASSISTANT_PUBLIC591_SUCCESSOR_BEFORE[key],/^[a-f0-9]{40}$/);
  return b;
}
export function requireAssistantPublic591SuccessorOutput(){
  assert.equal(arguments.length,0);requireAssistantPublic591SuccessorBinding();
  const p=ASSISTANT_PUBLIC591_SUCCESSOR_OUTPUT;
  assert(p&&Object.isFrozen(p),'ASSISTANT_PUBLIC591_SUCCESSOR_SQL_UNISSUED');
  assert.deepEqual(Object.keys(p).sort(),['canonicalSha256','checkpointContractSha256','migrationSha256','tripBindingPolicySha256']);
  for(const value of Object.values(p))assert.match(value,/^[a-f0-9]{64}$/);return p;
}
export function requireAssistantPublic591SuccessorRelease(){
  assert.equal(arguments.length,0);requireAssistantPublic591SuccessorOutput();
  const release=ASSISTANT_PUBLIC591_SUCCESSOR_RELEASE;
  assert.equal(typeof release,'string','ASSISTANT_PUBLIC591_SUCCESSOR_RELEASE_UNISSUED');
  assert.match(release,/^4\.0\.[1-9][0-9]*$/);
  assert(Number(release.split('.').at(-1))>591,'Fixed assistant successor release must follow genuine591');
  return release;
}
export function assistantPublic591SuccessorMigration(){
  assert.equal(arguments.length,0);
  const {version}=requireAssistantPublic591SuccessorBinding();
  const id=version+'_assistant_public591_later_h0_original_bound_successor';
  return Object.freeze({version,id,filename:id+'.sql'});
}
export async function readAssistantPublic591PredecessorCanonicalSource(){
  assert.equal(arguments.length,0);requireAssistantPublic591SuccessorParent();
  const prior=await readAssistantPublic590SuccessorCanonicalSource();
  assert.equal(sha(prior.canonicalSource),ASSISTANT_PUBLIC591_SUCCESSOR_BEFORE.canonicalSha256);
  assert.equal(prior.admission,'NO_ADMISSION');return prior;
}
export function assistantPublic591SuccessorCheckpointContractFromBase(source,base){
  assert.equal(arguments.length,2);
  let text=assistantPublic590SuccessorCheckpointContractFromBase(source,base).definition;
  for(let i=0;i<ASSISTANT_PUBLIC591_SUCCESSOR_ALIASES.length;i++){
    const whole=nativeOriginalContinuityDefinition(source,ASSISTANT_PUBLIC591_SUCCESSOR_ALIASES[i].name);
    text+='\n-- assistant-later-h0-original591-'+(i===0?'state':'payload')+'-validator --\n'
      +whole.slice(whole.indexOf('as $$')+5,whole.lastIndexOf('$$;')).replace(/\r\n?/g,'\n').trim();
  }
  return Object.freeze({id:base.id,definition:text,sha256:sha(text)});
}
const PUBLIC591_SUCCESSOR_SOURCE=Object.freeze({
  readPredecessor:readAssistantPublic591PredecessorCanonicalSource,
  aliases:ASSISTANT_PUBLIC591_SUCCESSOR_ALIASES,previousRelease:591});
export async function readAssistantPublic591SuccessorCanonicalSource(options){
  const pins=requireAssistantPublic591SuccessorOutput(),migration=assistantPublic591SuccessorMigration();
  assert(arguments.length<=1);
  return readFixedCanonicalSource(PUBLIC591_SUCCESSOR_SOURCE,options,pins,migration);
}


export function assertAssistantPublic591SuccessorTarget(descriptor,targetReferenceAt){
  assert.equal(arguments.length,2);
  assert.equal(descriptor?.modelBinding?.modelBundleSha256,ASSISTANT_PUBLIC591_SUCCESSOR_BEFORE.I);
  assert.equal(descriptor?.contractHashes?.continuationStateContractSha256,ASSISTANT_PUBLIC591_SUCCESSOR_BEFORE.T);
  for(const value of [descriptor.productionReferenceAt,targetReferenceAt]){
    assert.equal(typeof value,'string');assert.match(value,/^\d{4}-\d{2}-\d{2}T\d{2}:00:00\.000Z$/);
    assert.equal(new Date(value).toISOString(),value);
  }
  assert(Date.parse(targetReferenceAt)>Date.parse(descriptor.productionReferenceAt),'ASSISTANT_PUBLIC591_SUCCESSOR_STRICTLY_LATER');
  return true; // Ren data-/tidskontrol, ingen autentificering eller kapabilitet.
}
export function assertAssistantPublic591SuccessorCaller(env){
  assert.equal(arguments.length,1);
  // GitHub retains the top-level caller identity inside reusable workflows.
  // These are the two existing ordinary entrances, not caller-selected aliases.
  assert(['Update weather and deploy RavRadar','Run current RavRadar weather once'].includes(env.GITHUB_WORKFLOW));
  assert.equal(env.GITHUB_REF,'refs/heads/main');
  assert(['workflow_dispatch','schedule'].includes(env.GITHUB_EVENT_NAME));
  assert.match(env.GITHUB_RUN_ATTEMPT??'',/^[1-9][0-9]{0,5}$/);assert.match(env.GITHUB_SHA??'',/^[a-f0-9]{40}$/);
  assert(['integrated','integrated-historical-maintenance'].includes(env.OPERATIONAL_ACTION));
  for(const key of ['CHECKPOINT_ONLY','QUICK_CONFIRMATION','COMPLETED_PRIVATE_RUNTIME',
    'NATIVE_IDENTITY_RECOVERY','RAVRADAR_WEATHER_STATE_EPOCH_BOOTSTRAP',
    'RAVRADAR_WEATHER_STATE_EPOCH_CHECKPOINT_REENTRY','RESTART_ARCHIVED_WEATHER',
    'PUBLISH_NEWEST_SAVED_WEATHER'])assert.notEqual(env[key],'true','ASSISTANT_LATER_H0_ORDINARY_ONLY');
}

export const INACTIVE_ASSISTANT_PUBLIC591_SUCCESSOR=Object.freeze({
  sourcePhase:'assistant-public591-successor',before:ASSISTANT_PUBLIC591_SUCCESSOR_BEFORE,
  binding:ASSISTANT_PUBLIC591_SUCCESSOR_BINDING,output:ASSISTANT_PUBLIC591_SUCCESSOR_OUTPUT,
  requireBinding:requireAssistantPublic591SuccessorBinding,requireOutput:requireAssistantPublic591SuccessorOutput,
  requireRelease:requireAssistantPublic591SuccessorRelease,migration:assistantPublic591SuccessorMigration,
  readCanonicalSource:readAssistantPublic591SuccessorCanonicalSource,
  assertTarget:assertAssistantPublic591SuccessorTarget,assertCaller:assertAssistantPublic591SuccessorCaller,
});


// Aktiv operativ familie vÃ¦lges KUN af denne gennemgÃ¥ede kilde. De gamle
// navngivne586â†’587-eksporter ovenfor forbliver historiske; NULL falder aldrig tilbage.

// Database593 er installeret, men den autentiske originale vejr-/statefamilie
// er fortsat591. Ingen593-original eller ny originalvalidator konstrueres.
export const INSTALLED593_ORIGINAL591_DATABASE_BEFORE=Object.freeze({
  ...ASSISTANT_PUBLIC591_SUCCESSOR_BINDING,
  canonicalSha256:ASSISTANT_PUBLIC591_SUCCESSOR_OUTPUT.canonicalSha256,
});
export const INSTALLED593_ORIGINAL591_BINDING=Object.freeze({"version":"20261031070755","C":"2d5cde5418270a02396e24a249f0b6bb09527366c1c110d8742a44cfe2ab459b","I":"08750e3667e5a221374762fccadccf08abf5e9f1ae8814ccc97bfc11880bf36c","T":"a6c0408f76b5de70a90959e254df78317f8282cb93c0edc85a71d36b9ef8dafa"});
export const INSTALLED593_ORIGINAL591_OUTPUT=Object.freeze({"migrationSha256":"0d50a857aebf838c072ee7ccfc846fecd9744f9bb093eb6943b0484eee99c777","canonicalSha256":"e4964280ee54c95633454dfaa62d1507294ea2a85fb2a26cbedf9faa6c392184","checkpointContractSha256":"0061cb6d5ef09e4b7d8136909bcbaaabe21af383323c75cd59761115372abd16","tripBindingPolicySha256":"1e437449a6ee32e8778799e0be3284c39ec5aec89154fc9e7e1ea5ad4eda77a7"});
export const INSTALLED593_ORIGINAL591_RELEASE="4.0.594";
export function requireInstalled593Original591Binding(){
  assert.equal(arguments.length,0);requireAssistantPublic591SuccessorOutput();
  const binding=INSTALLED593_ORIGINAL591_BINDING;
  assert(binding&&Object.isFrozen(binding),'INSTALLED593_ORIGINAL591_BINDING_UNISSUED');
  assert.deepEqual(Object.keys(binding).sort(),['C','I','T','version']);
  assert.match(binding.version,/^[0-9]{14}$/);assert(binding.version>INSTALLED593_ORIGINAL591_DATABASE_BEFORE.version);
  for(const key of ['C','I','T'])assert.match(binding[key],/^[a-f0-9]{64}$/);
  assert.equal(new Set(['C','I','T'].flatMap(key=>[binding[key],INSTALLED593_ORIGINAL591_DATABASE_BEFORE[key]])).size,6);
  return binding;
}
export function requireInstalled593Original591Output(){
  assert.equal(arguments.length,0);requireInstalled593Original591Binding();
  const output=INSTALLED593_ORIGINAL591_OUTPUT;
  assert(output&&Object.isFrozen(output),'INSTALLED593_ORIGINAL591_OUTPUT_UNISSUED');
  assert.deepEqual(Object.keys(output).sort(),['canonicalSha256','checkpointContractSha256','migrationSha256','tripBindingPolicySha256']);
  for(const value of Object.values(output))assert.match(value,/^[a-f0-9]{64}$/);
  return output;
}
export function requireInstalled593Original591Release(){
  assert.equal(arguments.length,0);requireInstalled593Original591Output();
  assert.match(INSTALLED593_ORIGINAL591_RELEASE??'',/^4\.0\.[1-9][0-9]*$/);
  assert(Number(INSTALLED593_ORIGINAL591_RELEASE.split('.').at(-1))>593);
  return INSTALLED593_ORIGINAL591_RELEASE;
}
export function installed593Original591Migration(){
  assert.equal(arguments.length,0);const {version}=requireInstalled593Original591Binding();
  const id=version+'_installed593_original591_later_h0_bound_successor';
  return Object.freeze({version,id,filename:id+'.sql'});
}
const INSTALLED593_ORIGINAL591_SOURCE=Object.freeze({
  readPredecessor:readAssistantPublic591SuccessorCanonicalSource,aliases:Object.freeze([]),previousRelease:593,
});
export async function readInstalled593Original591CanonicalSource(options){
  assert(arguments.length<=1);
  return readFixedCanonicalSource(INSTALLED593_ORIGINAL591_SOURCE,options,
    requireInstalled593Original591Output(),installed593Original591Migration());
}
export const INACTIVE_INSTALLED593_ORIGINAL591_SUCCESSOR=Object.freeze({
  sourcePhase:'assistant-installed593-origin591-successor',
  before:ASSISTANT_PUBLIC591_SUCCESSOR_BEFORE,databaseBefore:INSTALLED593_ORIGINAL591_DATABASE_BEFORE,
  originalStateFamily:'591',binding:INSTALLED593_ORIGINAL591_BINDING,output:INSTALLED593_ORIGINAL591_OUTPUT,
  requireBinding:requireInstalled593Original591Binding,requireOutput:requireInstalled593Original591Output,
  requireRelease:requireInstalled593Original591Release,migration:installed593Original591Migration,
  readCanonicalSource:readInstalled593Original591CanonicalSource,
  assertTarget:assertAssistantPublic591SuccessorTarget,assertCaller:assertAssistantPublic591SuccessorCaller,
});

// The installed 594 code, database and authentic ordinary B/S are the parent.
// This profile remains inactive until the fixed tuple and migration are issued.
export const SCALAR597_LATER_H0_BEFORE=Object.freeze({
  ...INSTALLED593_ORIGINAL591_BINDING,canonicalSha256:INSTALLED593_ORIGINAL591_OUTPUT.canonicalSha256,
});
export const SCALAR597_LATER_H0_ALIASES=Object.freeze([
  Object.freeze({name:'ravradar_ravscore_checkpoint_ask594_state_valid',signature:'(jsonb,text)'}),
  Object.freeze({name:'ravradar_ravscore_checkpoint_ask594_payload_valid',signature:'(jsonb,timestamptz)'}),
]);
export const SCALAR597_LATER_H0_BINDING=Object.freeze({
  version:'20261104004400',
  C:'23d97454ec9578e441a0482cf028ae347b2da5ee2ed97560246b486ee46364c5',
  I:'68f118fbb07b252fab89f12ed0bf82816cd74b04afc306b00c2b3a8ccfe25c81',
  T:'67665c10d2bd134fb598af1c36a41c2d53bb2820344c577ada30bcfbd6afe8e1',
});
export const SCALAR597_LATER_H0_OUTPUT=Object.freeze({
  migrationSha256:'bc8735d450ed547d2c0116704a319ab8854a47e34bac86974541050260e2174e',
  canonicalSha256:'ce3ecfa6578abbc8340940cb53365bfc3e576b2d0cf9e831cd1a915e89d03349',
  checkpointContractSha256:'15421ae45004347dcce0c8f43c03a1067e50759e3f18045709cef8a2e2fd3ae0',
  tripBindingPolicySha256:'eaed8a03ab5b6e5036cad1afdfcc15eba151d159264cd3c31a58bcccb6b9a897',
});
export const SCALAR597_LATER_H0_RELEASE='4.0.597';
export function requireScalar597LaterH0Binding(){
  assert.equal(arguments.length,0);
  const binding=SCALAR597_LATER_H0_BINDING;
  assert(binding&&Object.isFrozen(binding),'SCALAR597_LATER_H0_UNISSUED');
  assert.deepEqual(Object.keys(binding).sort(),['C','I','T','version']);
  assert.match(binding.version,/^[0-9]{14}$/);
  assert(binding.version>'20261103012633','Scalar migration must follow reserved SOURCE alternatives');
  for(const key of ['C','I','T'])assert.match(binding[key],/^[a-f0-9]{64}$/);
  assert.equal(new Set(['C','I','T'].flatMap(key=>[binding[key],SCALAR597_LATER_H0_BEFORE[key]])).size,6);
  return binding;
}
export function requireScalar597LaterH0Output(){
  assert.equal(arguments.length,0);requireScalar597LaterH0Binding();
  const output=SCALAR597_LATER_H0_OUTPUT;
  assert(output&&Object.isFrozen(output),'SCALAR597_LATER_H0_SQL_UNISSUED');
  assert.deepEqual(Object.keys(output).sort(),['canonicalSha256','checkpointContractSha256','migrationSha256','tripBindingPolicySha256']);
  for(const value of Object.values(output))assert.match(value,/^[a-f0-9]{64}$/);
  return output;
}
export function requireScalar597LaterH0Release(){
  assert.equal(arguments.length,0);requireScalar597LaterH0Output();
  return SCALAR597_LATER_H0_RELEASE;
}
export function scalar597LaterH0Migration(){
  assert.equal(arguments.length,0);
  const {version}=requireScalar597LaterH0Binding();
  const id=version+'_scalar597_later_h0_original594_bound_successor';
  return Object.freeze({version,id,filename:id+'.sql'});
}
export function scalar597LaterH0CheckpointContractFromBase(source,base){
  assert.equal(arguments.length,2);
  let text=assistantPublic591SuccessorCheckpointContractFromBase(source,base).definition;
  for(const [index,alias] of SCALAR597_LATER_H0_ALIASES.entries()){
    const whole=nativeOriginalContinuityDefinition(source,alias.name);
    text+='\n-- assistant-later-h0-original594-'+(index===0?'state':'payload')+'-validator --\n'
      +whole.slice(whole.indexOf('as $$')+5,whole.lastIndexOf('$$;')).replace(/\r\n?/g,'\n').trim();
  }
  return Object.freeze({id:base.id,definition:text,sha256:sha(text)});
}
const SCALAR597_LATER_H0_SOURCE=Object.freeze({
  readPredecessor:readInstalled593Original591CanonicalSource,aliases:SCALAR597_LATER_H0_ALIASES,previousRelease:594,
});
export async function readScalar597LaterH0CanonicalSource(options){
  assert(arguments.length<=1);
  return readFixedCanonicalSource(SCALAR597_LATER_H0_SOURCE,options,requireScalar597LaterH0Output(),scalar597LaterH0Migration());
}
export function assertScalar597LaterH0Target(descriptor,targetReferenceAt){
  assert.equal(arguments.length,2);
  assert.equal(descriptor?.modelBinding?.modelBundleSha256,SCALAR597_LATER_H0_BEFORE.I);
  assert.equal(descriptor?.contractHashes?.continuationStateContractSha256,SCALAR597_LATER_H0_BEFORE.T);
  for(const value of [descriptor.productionReferenceAt,targetReferenceAt]){
    assert.equal(typeof value,'string');assert.match(value,/^\d{4}-\d{2}-\d{2}T\d{2}:00:00\.000Z$/);
    assert.equal(new Date(value).toISOString(),value);
  }
  assert(Date.parse(targetReferenceAt)>Date.parse(descriptor.productionReferenceAt),'SCALAR597_STRICTLY_LATER');
  return true; // Pure input check. No authenticated handle is issued here.
}

export function assertScalar597LaterH0CheckpointInverse(old,incoming,next){
  assert.equal(arguments.length,3);
  const before=SCALAR597_LATER_H0_BEFORE;
  assert.equal(old?.modelBinding?.modelBundleSha256,before.I);
  assert.equal(old?.candidateGRollbackCompanion?.modelBinding?.modelBundleSha256,before.C);
  assert.equal(old?.continuationStateContractSha256,before.T);
  for(const key of ['I','C','T']){
    assert.match(next[key],/^[a-f0-9]{64}$/);assert.notEqual(next[key],before[key]);
  }
  assert.equal(incoming?.modelBinding?.modelBundleSha256,next.I);
  assert.equal(incoming?.candidateGRollbackCompanion?.modelBinding?.modelBundleSha256,next.C);
  assert.equal(incoming?.continuationStateContractSha256,next.T);
  const ids=Object.keys(old.states).sort();
  assert.equal(ids.length,673);
  assert.deepEqual(Object.keys(old.candidateGRollbackCompanion.states).sort(),ids);
  assert.deepEqual(Object.keys(incoming.states).sort(),ids);
  assert.deepEqual(Object.keys(incoming.candidateGRollbackCompanion.states).sort(),ids);
  const inverse=structuredClone(incoming);
  inverse.modelBinding.modelBundleSha256=before.I;
  inverse.candidateGRollbackCompanion.modelBinding.modelBundleSha256=before.C;
  inverse.continuationStateContractSha256=before.T;
  for(const id of ids){
    assert.equal(inverse.states[id].modelBundleSha256,next.I);
    inverse.states[id].modelBundleSha256=old.states[id].modelBundleSha256;
    const candidate=inverse.candidateGRollbackCompanion.states[id];
    if(Object.hasOwn(candidate,'modelBundleSha256')){
      assert.equal(candidate.modelBundleSha256,next.C);
      assert(Object.hasOwn(old.candidateGRollbackCompanion.states[id],'modelBundleSha256'));
      candidate.modelBundleSha256=old.candidateGRollbackCompanion.states[id].modelBundleSha256;
    }
  }
  for(const key of ['generationSha256','stateSha256']){
    inverse[key]=old[key];
    if(Object.hasOwn(old.candidateGRollbackCompanion,key))
      inverse.candidateGRollbackCompanion[key]=old.candidateGRollbackCompanion[key];
  }
  assert.deepEqual(inverse,old,'Whole original594 checkpoint inverse');
  return true;
}

export const INACTIVE_SCALAR597_LATER_H0_SUCCESSOR=Object.freeze({
  sourcePhase:'scalar597-later-h0-original594-successor',
  before:SCALAR597_LATER_H0_BEFORE,databaseBefore:SCALAR597_LATER_H0_BEFORE,originalStateFamily:'594',
  binding:SCALAR597_LATER_H0_BINDING,output:SCALAR597_LATER_H0_OUTPUT,
  requireBinding:requireScalar597LaterH0Binding,requireOutput:requireScalar597LaterH0Output,
  requireRelease:requireScalar597LaterH0Release,migration:scalar597LaterH0Migration,
  readCanonicalSource:readScalar597LaterH0CanonicalSource,
  assertTarget:assertScalar597LaterH0Target,assertCaller:assertAssistantPublic591SuccessorCaller,
});

// Normal generator-emitted local4.0.598 metadata over genuine597.
// Installation and original-data admission remain separate normal gates.
export const ASSISTANT_AFTER597_BEFORE=Object.freeze({...SCALAR597_LATER_H0_BINDING,
  canonicalSha256:SCALAR597_LATER_H0_OUTPUT.canonicalSha256});
export const ASSISTANT_AFTER597_BINDING=Object.freeze({
  "version": "20261105064515",
  "C": "239ac83f1df6050438243068bba5d942c4e88a921d0b70d611a12f0c798d3f5a",
  "I": "f8d8befa7ecda82f8194c0ca04142bd89f5c39e92ed37cda70afca8dded108d1",
  "T": "035008731e6fac3fca396110b3d0ff3486e4854baa99bd691e2a7ea541191579"
});
export const ASSISTANT_AFTER597_OUTPUT=Object.freeze({
  "migrationSha256": "8d566a81056b26a969cdf19107f8a39d97d799f20594141f94529f6d2a2fe98f",
  "canonicalSha256": "c86196bb125fbeadad4f3860fbb4e7a72c800d40d39e3d8456e0551e501ef5b7",
  "checkpointContractSha256": "f1366e9b0b83baf9b7ee69ddc15d00e2223c67a1d625f04b8e983259cef7fcf0",
  "tripBindingPolicySha256": "6cfa755e26a3b9443797e89eb973a9273f5970ec09e336c3f7ac20def5061524"
});
export const ASSISTANT_AFTER597_RELEASE="4.0.598";
export const ASSISTANT_AFTER597_ALIASES=Object.freeze([
  Object.freeze({name:'ravradar_ravscore_checkpoint_ask597_state_valid',signature:'(jsonb,text)'}),
  Object.freeze({name:'ravradar_ravscore_checkpoint_ask597_payload_valid',signature:'(jsonb,timestamptz)'}),
]);
export function requireAssistantAfter597Binding(){
  assert.equal(arguments.length,0,'No caller-selected assistant binding');
  assert(ASSISTANT_AFTER597_BINDING&&Object.isFrozen(ASSISTANT_AFTER597_BINDING),'ASSISTANT_AFTER597_UNISSUED');
  const binding=ASSISTANT_AFTER597_BINDING;
  assert.deepEqual(Object.keys(binding).sort(),['C','I','T','version']);
  assert.match(binding.version,/^[0-9]{14}$/);assert(binding.version>ASSISTANT_AFTER597_BEFORE.version);
  for(const key of ['C','I','T'])assert.match(binding[key],/^[a-f0-9]{64}$/);
  assert.equal(new Set(['C','I','T'].flatMap(key=>[binding[key],ASSISTANT_AFTER597_BEFORE[key]])).size,6);
  assertSource597CodeSourceSelected();
  return binding;
}
export function requireAssistantAfter597Output(){
  assert.equal(arguments.length,0);requireAssistantAfter597Binding();
  assert(ASSISTANT_AFTER597_OUTPUT&&Object.isFrozen(ASSISTANT_AFTER597_OUTPUT),'ASSISTANT_AFTER597_SQL_UNISSUED');
  const output=ASSISTANT_AFTER597_OUTPUT;
  assert.deepEqual(Object.keys(output).sort(),['canonicalSha256','checkpointContractSha256','migrationSha256','tripBindingPolicySha256']);
  for(const value of Object.values(output))assert.match(value,/^[a-f0-9]{64}$/);
  return output;
}
export function requireAssistantAfter597Release(){
  assert.equal(arguments.length,0);requireAssistantAfter597Output();
  assert.equal(typeof ASSISTANT_AFTER597_RELEASE,'string');
  assert.match(ASSISTANT_AFTER597_RELEASE,/^4\.0\.[0-9]+$/);
  assert(Number(ASSISTANT_AFTER597_RELEASE.split('.').at(-1))>597);
  return ASSISTANT_AFTER597_RELEASE;
}
export function assistantAfter597Migration(){
  assert.equal(arguments.length,0);const{version}=requireAssistantAfter597Binding();
  const id=version+'_assistant_after597_original597_bound_successor';
  return Object.freeze({version,id,filename:id+'.sql'});
}
export function assistantAfter597CheckpointContractFromBase(source,base){
  assert.equal(arguments.length,2);
  let text=scalar597LaterH0CheckpointContractFromBase(source,base).definition;
  for(const[index,alias]of ASSISTANT_AFTER597_ALIASES.entries()){
    const whole=nativeOriginalContinuityDefinition(source,alias.name);
    text+='\n-- assistant-later-h0-original597-'+(index===0?'state':'payload')+'-validator --\n'
      +whole.slice(whole.indexOf('as $$')+5,whole.lastIndexOf('$$;')).replace(/\r\n?/g,'\n').trim();
  }
  return Object.freeze({id:base.id,definition:text,sha256:sha(text)});
}
const ASSISTANT_AFTER597_SOURCE=Object.freeze({
  readPredecessor:readScalar597LaterH0CanonicalSource,aliases:ASSISTANT_AFTER597_ALIASES,previousRelease:597,
});
export async function readAssistantAfter597CanonicalSource(options){
  assert(arguments.length<=1);const output=requireAssistantAfter597Output();
  return readFixedCanonicalSource(ASSISTANT_AFTER597_SOURCE,options,output,assistantAfter597Migration());
}
// Hele den Ã¦gte597-S skal kunne genskabes; kun udstedte metadata mÃ¥ Ã¦ndres.
// VÃ¦rdisammenligning alene giver ingen original-, SQL- eller runtimeautoritet.
export function assertAssistantAfter597CheckpointInverse(old,incoming,next){
  assert.equal(arguments.length,3);requireAssistantAfter597Output();
  assert.deepEqual(next,requireAssistantAfter597Binding());
  const before=ASSISTANT_AFTER597_BEFORE;
  assert.equal(old?.modelBinding?.modelBundleSha256,before.I);
  assert.equal(old?.candidateGRollbackCompanion?.modelBinding?.modelBundleSha256,before.C);
  assert.equal(old?.continuationStateContractSha256,before.T);
  assert.equal(incoming?.modelBinding?.modelBundleSha256,next.I);
  assert.equal(incoming?.candidateGRollbackCompanion?.modelBinding?.modelBundleSha256,next.C);
  assert.equal(incoming?.continuationStateContractSha256,next.T);
  const ids=Object.keys(old.states).sort();assert.equal(ids.length,673);
  assert.deepEqual(Object.keys(old.candidateGRollbackCompanion.states).sort(),ids);
  assert.deepEqual(Object.keys(incoming.states).sort(),ids);
  assert.deepEqual(Object.keys(incoming.candidateGRollbackCompanion.states).sort(),ids);
  const inverse=structuredClone(incoming);
  inverse.modelBinding.modelBundleSha256=before.I;
  inverse.candidateGRollbackCompanion.modelBinding.modelBundleSha256=before.C;
  inverse.continuationStateContractSha256=before.T;
  for(const id of ids){
    assert.equal(inverse.states[id].modelBundleSha256,next.I);
    inverse.states[id].modelBundleSha256=old.states[id].modelBundleSha256;
    const candidate=inverse.candidateGRollbackCompanion.states[id];
    if(Object.hasOwn(candidate,'modelBundleSha256')){
      assert.equal(candidate.modelBundleSha256,next.C);
      assert(Object.hasOwn(old.candidateGRollbackCompanion.states[id],'modelBundleSha256'));
      candidate.modelBundleSha256=old.candidateGRollbackCompanion.states[id].modelBundleSha256;
    }
  }
  for(const key of ['generationSha256','stateSha256']){
    inverse[key]=old[key];
    if(Object.hasOwn(old.candidateGRollbackCompanion,key))inverse.candidateGRollbackCompanion[key]=old.candidateGRollbackCompanion[key];
  }
  assert.deepEqual(inverse,old,'Hele den originale597-checkpoint skal genskabes');return true;
}
export function assertAssistantAfter597Target(descriptor,targetReferenceAt){
  assert.equal(arguments.length,2);
  assert.equal(descriptor?.modelBinding?.modelBundleSha256,ASSISTANT_AFTER597_BEFORE.I);
  assert.equal(descriptor?.contractHashes?.continuationStateContractSha256,ASSISTANT_AFTER597_BEFORE.T);
  for(const value of [descriptor.productionReferenceAt,targetReferenceAt]){
    assert.equal(typeof value,'string');assert.match(value,/^\d{4}-\d{2}-\d{2}T\d{2}:00:00\.000Z$/);
    assert.equal(new Date(value).toISOString(),value);
  }
  assert(Date.parse(targetReferenceAt)>Date.parse(descriptor.productionReferenceAt),'ASSISTANT_AFTER597_STRICTLY_LATER');
  return true; // Input constraint only, no original authentication or SQL authority.
}
export const UNISSUED_ASSISTANT_AFTER597_SUCCESSOR=Object.freeze({
  sourcePhase:'assistant-mixed-after597-successor',
  before:ASSISTANT_AFTER597_BEFORE,databaseBefore:ASSISTANT_AFTER597_BEFORE,originalStateFamily:'597',
  binding:ASSISTANT_AFTER597_BINDING,output:ASSISTANT_AFTER597_OUTPUT,
  requireBinding:requireAssistantAfter597Binding,requireOutput:requireAssistantAfter597Output,
  requireRelease:requireAssistantAfter597Release,migration:assistantAfter597Migration,
  readCanonicalSource:readAssistantAfter597CanonicalSource,
  readPredecessorCanonicalSource:readScalar597LaterH0CanonicalSource,
  assertTarget:assertAssistantAfter597Target,assertCaller:assertAssistantPublic591SuccessorCaller,
});

// Locally issued599 metadata successor; source qualification and installation remain required.
// The genuine issued598 canonical remains the immutable predecessor.
export const ASSISTANT_AFTER598_BEFORE=Object.freeze({...ASSISTANT_AFTER597_BINDING,
  canonicalSha256:ASSISTANT_AFTER597_OUTPUT.canonicalSha256});
export const ASSISTANT_AFTER598_BINDING=Object.freeze({
  "version": "20261115174259",
  "C": "faa049cb86e733e451211f50c155ff90fd3462230310298cf5696757ef5c9f5d",
  "I": "d8319503e040139ab739d589fa80c97cb683dfad7a2fc6f79eeeec6a9afe44e9",
  "T": "23577d15b555acb50ee73f0fb4117282701f4d97e933932f30ac54df2c679645"
});
export const ASSISTANT_AFTER598_OUTPUT=Object.freeze({
  "migrationSha256": "3b8270ee8d0e9302cf642a72b888c34255859b16ebc44084a6556e5f7bf0f699",
  "canonicalSha256": "007afada3fb652aab03a7f057b1b62290e2040cff78fce7b53ab8ba9a45cbe4f",
  "checkpointContractSha256": "ab775efbf30712a37e9c7a4b1d02b665e766d05ef15124c54efc57dcdeb0eac1",
  "tripBindingPolicySha256": "95681130a1c5ec9219e5535a9b8f0a9d6007f3a7273ebf1359cedc3f582c6adb"
});
export const ASSISTANT_AFTER598_RELEASE="4.0.599";
export const ASSISTANT_AFTER598_ALIASES=Object.freeze([
  Object.freeze({name:'ravradar_ravscore_checkpoint_ask598_state_valid',signature:'(jsonb,text)'}),
  Object.freeze({name:'ravradar_ravscore_checkpoint_ask598_payload_valid',signature:'(jsonb,timestamptz)'}),
]);
export function requireAssistantAfter598Binding(){
  assert.equal(arguments.length,0,'No caller-selected assistant binding');
  assert(ASSISTANT_AFTER598_BINDING&&Object.isFrozen(ASSISTANT_AFTER598_BINDING),'ASSISTANT_AFTER598_UNISSUED');
  const binding=ASSISTANT_AFTER598_BINDING;
  assert.deepEqual(Object.keys(binding).sort(),['C','I','T','version']);
  assert.match(binding.version,/^[0-9]{14}$/);assert(binding.version>ASSISTANT_AFTER598_BEFORE.version);
  for(const key of ['C','I','T'])assert.match(binding[key],/^[a-f0-9]{64}$/);
  assert.equal(new Set(['C','I','T'].flatMap(key=>[binding[key],ASSISTANT_AFTER598_BEFORE[key]])).size,6);
  assertSource598CodeSourceSelected();
  return binding;
}
export function requireAssistantAfter598Output(){
  assert.equal(arguments.length,0);requireAssistantAfter598Binding();
  assert(ASSISTANT_AFTER598_OUTPUT&&Object.isFrozen(ASSISTANT_AFTER598_OUTPUT),'ASSISTANT_AFTER598_SQL_UNISSUED');
  const output=ASSISTANT_AFTER598_OUTPUT;
  assert.deepEqual(Object.keys(output).sort(),['canonicalSha256','checkpointContractSha256','migrationSha256','tripBindingPolicySha256']);
  for(const value of Object.values(output))assert.match(value,/^[a-f0-9]{64}$/);
  return output;
}
export function requireAssistantAfter598Release(){
  assert.equal(arguments.length,0);requireAssistantAfter598Output();
  assert.equal(typeof ASSISTANT_AFTER598_RELEASE,'string');
  assert.match(ASSISTANT_AFTER598_RELEASE,/^4\.0\.[0-9]+$/);
  assert(Number(ASSISTANT_AFTER598_RELEASE.split('.').at(-1))>598);
  return ASSISTANT_AFTER598_RELEASE;
}
export function assistantAfter598Migration(){
  assert.equal(arguments.length,0);const{version}=requireAssistantAfter598Binding();
  const id=version+'_assistant_after598_original598_bound_successor';
  return Object.freeze({version,id,filename:id+'.sql'});
}
export function assistantAfter598CheckpointContractFromBase(source,base){
  assert.equal(arguments.length,2);
  let text=assistantAfter597CheckpointContractFromBase(source,base).definition;
  for(const[index,alias]of ASSISTANT_AFTER598_ALIASES.entries()){
    const whole=nativeOriginalContinuityDefinition(source,alias.name);
    text+='\n-- assistant-later-h0-original598-'+(index===0?'state':'payload')+'-validator --\n'
      +whole.slice(whole.indexOf('as $$')+5,whole.lastIndexOf('$$;')).replace(/\r\n?/g,'\n').trim();
  }
  return Object.freeze({id:base.id,definition:text,sha256:sha(text)});
}
const ASSISTANT_AFTER598_SOURCE=Object.freeze({
  readPredecessor:readAssistantAfter597CanonicalSource,aliases:ASSISTANT_AFTER598_ALIASES,previousRelease:598,
});
export async function readAssistantAfter598CanonicalSource(options){
  assert(arguments.length<=1);const output=requireAssistantAfter598Output();
  return readFixedCanonicalSource(ASSISTANT_AFTER598_SOURCE,options,output,assistantAfter598Migration());
}
// Hele den Ã¦gte598-S skal kunne genskabes; kun udstedte metadata mÃ¥ Ã¦ndres.
// VÃ¦rdisammenligning alene giver ingen original-, SQL- eller runtimeautoritet.
export function assertAssistantAfter598CheckpointInverse(old,incoming,next){
  assert.equal(arguments.length,3);requireAssistantAfter598Output();
  assert.deepEqual(next,requireAssistantAfter598Binding());
  const before=ASSISTANT_AFTER598_BEFORE;
  assert.equal(old?.modelBinding?.modelBundleSha256,before.I);
  assert.equal(old?.candidateGRollbackCompanion?.modelBinding?.modelBundleSha256,before.C);
  assert.equal(old?.continuationStateContractSha256,before.T);
  assert.equal(incoming?.modelBinding?.modelBundleSha256,next.I);
  assert.equal(incoming?.candidateGRollbackCompanion?.modelBinding?.modelBundleSha256,next.C);
  assert.equal(incoming?.continuationStateContractSha256,next.T);
  const ids=Object.keys(old.states).sort();assert.equal(ids.length,673);
  assert.deepEqual(Object.keys(old.candidateGRollbackCompanion.states).sort(),ids);
  assert.deepEqual(Object.keys(incoming.states).sort(),ids);
  assert.deepEqual(Object.keys(incoming.candidateGRollbackCompanion.states).sort(),ids);
  const inverse=structuredClone(incoming);
  inverse.modelBinding.modelBundleSha256=before.I;
  inverse.candidateGRollbackCompanion.modelBinding.modelBundleSha256=before.C;
  inverse.continuationStateContractSha256=before.T;
  for(const id of ids){
    assert.equal(inverse.states[id].modelBundleSha256,next.I);
    inverse.states[id].modelBundleSha256=old.states[id].modelBundleSha256;
    const candidate=inverse.candidateGRollbackCompanion.states[id];
    if(Object.hasOwn(candidate,'modelBundleSha256')){
      assert.equal(candidate.modelBundleSha256,next.C);
      assert(Object.hasOwn(old.candidateGRollbackCompanion.states[id],'modelBundleSha256'));
      candidate.modelBundleSha256=old.candidateGRollbackCompanion.states[id].modelBundleSha256;
    }
  }
  for(const key of ['generationSha256','stateSha256']){
    inverse[key]=old[key];
    if(Object.hasOwn(old.candidateGRollbackCompanion,key))inverse.candidateGRollbackCompanion[key]=old.candidateGRollbackCompanion[key];
  }
  assert.deepEqual(inverse,old,'Hele den originale598-checkpoint skal genskabes');return true;
}
export function assertAssistantAfter598Target(descriptor,targetReferenceAt){
  assert.equal(arguments.length,2);
  assert.equal(descriptor?.modelBinding?.modelBundleSha256,ASSISTANT_AFTER598_BEFORE.I);
  assert.equal(descriptor?.contractHashes?.continuationStateContractSha256,ASSISTANT_AFTER598_BEFORE.T);
  for(const value of [descriptor.productionReferenceAt,targetReferenceAt]){
    assert.equal(typeof value,'string');assert.match(value,/^\d{4}-\d{2}-\d{2}T\d{2}:00:00\.000Z$/);
    assert.equal(new Date(value).toISOString(),value);
  }
  assert(Date.parse(targetReferenceAt)>Date.parse(descriptor.productionReferenceAt),'ASSISTANT_AFTER598_STRICTLY_LATER');
  return true; // Input constraint only, no original authentication or SQL authority.
}
export const INACTIVE_ASSISTANT_AFTER598_SUCCESSOR=Object.freeze({
  sourcePhase:'assistant-after598-successor',
  before:ASSISTANT_AFTER598_BEFORE,databaseBefore:ASSISTANT_AFTER598_BEFORE,originalStateFamily:'598',
  binding:ASSISTANT_AFTER598_BINDING,output:ASSISTANT_AFTER598_OUTPUT,
  requireBinding:requireAssistantAfter598Binding,requireOutput:requireAssistantAfter598Output,
  requireRelease:requireAssistantAfter598Release,migration:assistantAfter598Migration,
  readCanonicalSource:readAssistantAfter598CanonicalSource,
  readPredecessorCanonicalSource:readAssistantAfter597CanonicalSource,
  assertTarget:assertAssistantAfter598Target,assertCaller:assertAssistantPublic591SuccessorCaller,
});

// Inactive/unissued601 preparation over the genuine qualified599 canonical.
// No SQL, original-data or runtime authority until normal reviewed issuance.
export const ASSISTANT_AFTER599_BEFORE=Object.freeze({...ASSISTANT_AFTER598_BINDING,
  canonicalSha256:ASSISTANT_AFTER598_OUTPUT.canonicalSha256});
export const ASSISTANT_AFTER599_DATABASE_LEDGER=Object.freeze({
  modelVersion:ASSISTANT_AFTER599_BEFORE.version,
  maximumVersion:'20261116181500',
  appMigrationFilename:'20261116181500_account_erasure_outbox_off.sql',
  appMigrationSha256:'80fad3aa7232443558973d9ee9adc1a0e590c30cecf66eb4bb8c85fade7aa499',
});
export const ASSISTANT_AFTER599_BINDING=Object.freeze({
  "version": "20261117052301",
  "C": "2c323c2bdcf73c6449b2cd105300836ea4a8f88e014156d2c18b2dde408ba076",
  "I": "8eb4a77c96c86d1357209b23afca39c79862cc74b61383d60071837bd14d1313",
  "T": "e1eb1f8e40b33ec3ab6c7459a7fb43d0eb369a1f0dd6aa8a867c65da7f0a5b34"
});
export const ASSISTANT_AFTER599_OUTPUT=Object.freeze({
  "migrationSha256": "0823bf663c6658bb40f6b4c5e35df88b7d13eb212b7d2ec2f9c4a54f37982b15",
  "canonicalSha256": "288d36b8ced9ced39f67796600a1957c4e1973cdcc59d7fba6ded9d79d7d6c6d",
  "checkpointContractSha256": "0e4fa461d750caed9991709d4ef8a46be6337afa2e9501a36471415f8f44a6c2",
  "tripBindingPolicySha256": "5cd6cb2a3745ff5d7b79b80dea2f6c0721d2b7b3d240dea834ced0b2b76a1129"
});
export const ASSISTANT_AFTER599_RELEASE="4.0.601";
export const ASSISTANT_AFTER599_ALIASES=Object.freeze([
  Object.freeze({name:'ravradar_ravscore_checkpoint_ask599_state_valid',signature:'(jsonb,text)'}),
  Object.freeze({name:'ravradar_ravscore_checkpoint_ask599_payload_valid',signature:'(jsonb,timestamptz)'}),
]);
export function requireAssistantAfter599Binding(){
  assert.equal(arguments.length,0,'No caller-selected assistant binding');
  assert(ASSISTANT_AFTER599_BINDING&&Object.isFrozen(ASSISTANT_AFTER599_BINDING),'ASSISTANT_AFTER599_UNISSUED');
  const binding=ASSISTANT_AFTER599_BINDING;
  assert.deepEqual(Object.keys(binding).sort(),['C','I','T','version']);
  assert.match(binding.version,/^[0-9]{14}$/);assert(binding.version>ASSISTANT_AFTER599_BEFORE.version);
  for(const key of ['C','I','T'])assert.match(binding[key],/^[a-f0-9]{64}$/);
  assert.equal(new Set(['C','I','T'].flatMap(key=>[binding[key],ASSISTANT_AFTER599_BEFORE[key]])).size,6);
  assertSource599CodeSourceSelected();
  return binding;
}
export function requireAssistantAfter599Output(){
  assert.equal(arguments.length,0);requireAssistantAfter599Binding();
  assert(ASSISTANT_AFTER599_OUTPUT&&Object.isFrozen(ASSISTANT_AFTER599_OUTPUT),'ASSISTANT_AFTER599_SQL_UNISSUED');
  const output=ASSISTANT_AFTER599_OUTPUT;
  assert.deepEqual(Object.keys(output).sort(),['canonicalSha256','checkpointContractSha256','migrationSha256','tripBindingPolicySha256']);
  for(const value of Object.values(output))assert.match(value,/^[a-f0-9]{64}$/);
  return output;
}
export function requireAssistantAfter599Release(){
  assert.equal(arguments.length,0);requireAssistantAfter599Output();
  assert.equal(typeof ASSISTANT_AFTER599_RELEASE,'string');
  assert.match(ASSISTANT_AFTER599_RELEASE,/^4\.0\.[0-9]+$/);
  assert(Number(ASSISTANT_AFTER599_RELEASE.split('.').at(-1))>599);
  return ASSISTANT_AFTER599_RELEASE;
}
export function assistantAfter599Migration(){
  assert.equal(arguments.length,0);const{version}=requireAssistantAfter599Binding();
  const id=version+'_assistant_after599_original599_bound_successor';
  return Object.freeze({version,id,filename:id+'.sql'});
}
export function assistantAfter599CheckpointContractFromBase(source,base){
  assert.equal(arguments.length,2);
  let text=assistantAfter598CheckpointContractFromBase(source,base).definition;
  for(const[index,alias]of ASSISTANT_AFTER599_ALIASES.entries()){
    const whole=nativeOriginalContinuityDefinition(source,alias.name);
    text+='\n-- assistant-later-h0-original599-'+(index===0?'state':'payload')+'-validator --\n'
      +whole.slice(whole.indexOf('as $$')+5,whole.lastIndexOf('$$;')).replace(/\r\n?/g,'\n').trim();
  }
  return Object.freeze({id:base.id,definition:text,sha256:sha(text)});
}
const ASSISTANT_AFTER599_SOURCE=Object.freeze({
  readPredecessor:readAssistantAfter598CanonicalSource,aliases:ASSISTANT_AFTER599_ALIASES,previousRelease:599,
});
export async function readAssistantAfter599CanonicalSource(options){
  assert(arguments.length<=1);const output=requireAssistantAfter599Output();
  return readFixedCanonicalSource(ASSISTANT_AFTER599_SOURCE,options,output,assistantAfter599Migration());
}
// Hele den Ã¦gte598-S skal kunne genskabes; kun udstedte metadata mÃ¥ Ã¦ndres.
// VÃ¦rdisammenligning alene giver ingen original-, SQL- eller runtimeautoritet.
function assertAssistantCheckpointInverse(old,incoming,next,before,originalFamily){
  assert.equal(old?.modelBinding?.modelBundleSha256,before.I);
  assert.equal(old?.candidateGRollbackCompanion?.modelBinding?.modelBundleSha256,before.C);
  assert.equal(old?.continuationStateContractSha256,before.T);
  assert.equal(incoming?.modelBinding?.modelBundleSha256,next.I);
  assert.equal(incoming?.candidateGRollbackCompanion?.modelBinding?.modelBundleSha256,next.C);
  assert.equal(incoming?.continuationStateContractSha256,next.T);
  const ids=Object.keys(old.states).sort();assert.equal(ids.length,673);
  assert.deepEqual(Object.keys(old.candidateGRollbackCompanion.states).sort(),ids);
  assert.deepEqual(Object.keys(incoming.states).sort(),ids);
  assert.deepEqual(Object.keys(incoming.candidateGRollbackCompanion.states).sort(),ids);
  const inverse=structuredClone(incoming);
  inverse.modelBinding.modelBundleSha256=before.I;
  inverse.candidateGRollbackCompanion.modelBinding.modelBundleSha256=before.C;
  inverse.continuationStateContractSha256=before.T;
  for(const id of ids){
    assert.equal(inverse.states[id].modelBundleSha256,next.I);
    inverse.states[id].modelBundleSha256=old.states[id].modelBundleSha256;
    const candidate=inverse.candidateGRollbackCompanion.states[id];
    if(Object.hasOwn(candidate,'modelBundleSha256')){
      assert.equal(candidate.modelBundleSha256,next.C);
      assert(Object.hasOwn(old.candidateGRollbackCompanion.states[id],'modelBundleSha256'));
      candidate.modelBundleSha256=old.candidateGRollbackCompanion.states[id].modelBundleSha256;
    }
  }
  for(const key of ['generationSha256','stateSha256']){
    inverse[key]=old[key];
    if(Object.hasOwn(old.candidateGRollbackCompanion,key))inverse.candidateGRollbackCompanion[key]=old.candidateGRollbackCompanion[key];
  }
  assert.deepEqual(inverse,old,'Hele den originale'+originalFamily+'-checkpoint skal genskabes');return true;
}
export function assertAssistantAfter599CheckpointInverse(old,incoming,next){
  assert.equal(arguments.length,3);requireAssistantAfter599Output();
  assert.deepEqual(next,requireAssistantAfter599Binding());
  return assertAssistantCheckpointInverse(old,incoming,next,ASSISTANT_AFTER599_BEFORE,'598');
}
function assertAssistantSuccessorTarget(descriptor,targetReferenceAt,before,label){
  assert.equal(descriptor?.modelBinding?.modelBundleSha256,before.I);
  assert.equal(descriptor?.contractHashes?.continuationStateContractSha256,before.T);
  for(const value of [descriptor.productionReferenceAt,targetReferenceAt]){
    assert.equal(typeof value,'string');assert.match(value,/^\d{4}-\d{2}-\d{2}T\d{2}:00:00\.000Z$/);
    assert.equal(new Date(value).toISOString(),value);
  }
  assert(Date.parse(targetReferenceAt)>Date.parse(descriptor.productionReferenceAt),label+'_STRICTLY_LATER');
  return true; // Input constraint only, no original authentication or SQL authority.
}
export function assertAssistantAfter599Target(descriptor,targetReferenceAt){
  assert.equal(arguments.length,2);
  return assertAssistantSuccessorTarget(descriptor,targetReferenceAt,ASSISTANT_AFTER599_BEFORE,'ASSISTANT_AFTER599');
}
export const INACTIVE_ASSISTANT_AFTER599_SUCCESSOR=Object.freeze({
  sourcePhase:'assistant-after599-successor',
  before:ASSISTANT_AFTER599_BEFORE,databaseBefore:ASSISTANT_AFTER599_BEFORE,originalStateFamily:'599',
  binding:ASSISTANT_AFTER599_BINDING,output:ASSISTANT_AFTER599_OUTPUT,databaseLedger:ASSISTANT_AFTER599_DATABASE_LEDGER,
  requireBinding:requireAssistantAfter599Binding,requireOutput:requireAssistantAfter599Output,
  requireRelease:requireAssistantAfter599Release,migration:assistantAfter599Migration,
  readCanonicalSource:readAssistantAfter599CanonicalSource,
  readPredecessorCanonicalSource:readAssistantAfter598CanonicalSource,
  assertTarget:assertAssistantAfter599Target,assertCaller:assertAssistantPublic591SuccessorCaller,
});


// Source-only successor of the issued 601 model. Production selection remains independent.
export const ASSISTANT_AFTER601_BEFORE=Object.freeze({...ASSISTANT_AFTER599_BINDING,
  canonicalSha256:ASSISTANT_AFTER599_OUTPUT.canonicalSha256});
const ASSISTANT_AFTER601_APPLIED_APP=Object.freeze([
  Object.freeze({version:ASSISTANT_AFTER599_DATABASE_LEDGER.maximumVersion,sha256:ASSISTANT_AFTER599_DATABASE_LEDGER.appMigrationSha256}),
  Object.freeze({version:'20261117180000',sha256:'37a8d38041b9d04ebb1f72ed4dfb95df8d72ada071fff2a88d8a04a0fc782bd3'}),
  Object.freeze({version:'20261117180100',sha256:'1612acb8b50e4bad1532f0543df0fd148d417bb4e58816761f62944594ebe0b4'}),
  Object.freeze({version:'20261122200000',sha256:'5b8197f95afd8a2896cba7f0d8cfacb0b4db85d0d847bd129e748a342453c6b6'}),
]);
export const ASSISTANT_AFTER601_ALIASES=Object.freeze([
  Object.freeze({name:'ravradar_ravscore_checkpoint_ask601_state_valid',signature:'(jsonb,text)'}),
  Object.freeze({name:'ravradar_ravscore_checkpoint_ask601_payload_valid',signature:'(jsonb,timestamptz)'}),
]);

export function assistantAfter601CheckpointContractFromBase(source,base){
  assert.equal(arguments.length,2);
  let text=assistantAfter599CheckpointContractFromBase(source,base).definition;
  for(const [index,alias] of ASSISTANT_AFTER601_ALIASES.entries()){
    const whole=nativeOriginalContinuityDefinition(source,alias.name);
    text+='\n-- assistant-later-h0-original601-'+(index===0?'state':'payload')+'-validator --\n'
      +whole.slice(whole.indexOf('as $$')+5,whole.lastIndexOf('$$;')).replace(/\r\n?/g,'\n').trim();
  }
  return Object.freeze({id:base.id,definition:text,sha256:sha(text)});
}

export const ASSISTANT_AFTER601_BINDING=Object.freeze({
  "version": "20261125045214",
  "C": "d9a31d8fd49c4e6455894756354a7dbcd0be2ae3f4f176fbcfcf6246e6b45c7e",
  "I": "256a750c1b04207d2d494afe3657bf3eb2d611e142a00ab6d125b79bc44b040f",
  "T": "5727f060e28abce3a95082a4f969422e147d9804b909b764df892b9d36ea0fb9"
});
export const ASSISTANT_AFTER601_OUTPUT=Object.freeze({
  "migrationSha256": "51d1a6f90be2d0ba969bd248f3026891e78bacee56e6d1d20b2110114d967427",
  "canonicalSha256": "d7a4d88cd9a013e2f8301fcb5cd5ea35438cc52223208304a3e500410a2bf0b3",
  "checkpointContractSha256": "6866020b2f8805013d8f7f4deab8cda6f806faa8a9c7fe439926cb5fb3328026",
  "tripBindingPolicySha256": "66da0c085db886cbd9a6643c344456604c5f73994ccda74a5242946f40f8239a"
});
export function requireAssistantAfter601Binding(){
  assert.equal(arguments.length,0,'No caller-selected assistant binding');
  const binding=ASSISTANT_AFTER601_BINDING;
  assert(binding&&Object.isFrozen(binding),'ASSISTANT_AFTER601_UNISSUED');
  assert.deepEqual(Object.keys(binding).sort(),['C','I','T','version']);
  assert.match(binding.version,/^[0-9]{14}$/);
  assert(binding.version>ASSISTANT_AFTER601_BEFORE.version);
  for(const key of ['C','I','T'])assert.match(binding[key],/^[a-f0-9]{64}$/);
  assert.equal(new Set(['C','I','T'].flatMap(key=>[binding[key],ASSISTANT_AFTER601_BEFORE[key]])).size,6);
  assert.equal(SOURCE601_ORIGINAL_DATA_PROFILE.integrated,ASSISTANT_AFTER601_BEFORE.I);
  assert.equal(SOURCE601_ORIGINAL_DATA_PROFILE.candidate,ASSISTANT_AFTER601_BEFORE.C);
  return binding;
}
export function requireAssistantAfter601Output(){
  assert.equal(arguments.length,0);requireAssistantAfter601Binding();
  const output=ASSISTANT_AFTER601_OUTPUT;
  assert(output&&Object.isFrozen(output),'ASSISTANT_AFTER601_SQL_UNISSUED');
  assert.deepEqual(Object.keys(output).sort(),['canonicalSha256','checkpointContractSha256','migrationSha256','tripBindingPolicySha256']);
  for(const value of Object.values(output))assert.match(value,/^[a-f0-9]{64}$/);
  return output;
}
const ASSISTANT_AFTER601_RELEASE='4.0.603';
function requireAssistantAfter601Release(){
  assert.equal(arguments.length,0);
  requireAssistantAfter601Output();
  return ASSISTANT_AFTER601_RELEASE;
}
export function assistantAfter601Migration(){
  assert.equal(arguments.length,0);
  const {version}=requireAssistantAfter601Binding();
  const id=version+'_assistant_after601_original601_bound_successor';
  return Object.freeze({version,id,filename:id+'.sql'});
}

const ASSISTANT_AFTER601_SOURCE=Object.freeze({
  readPredecessor:readAssistantAfter599CanonicalSource,aliases:ASSISTANT_AFTER601_ALIASES,previousRelease:601,
});
export async function readAssistantAfter601CanonicalSource(options){
  assert(arguments.length<=1);
  return readFixedCanonicalSource(ASSISTANT_AFTER601_SOURCE,options,requireAssistantAfter601Output(),assistantAfter601Migration());
}

export const INACTIVE_ASSISTANT_AFTER601_SUCCESSOR=Object.freeze({
  sourcePhase:'assistant-after601-successor',
  before:ASSISTANT_AFTER601_BEFORE,
  databaseBefore:Object.freeze({...ASSISTANT_AFTER601_BEFORE,version:ASSISTANT_AFTER601_APPLIED_APP.at(-1).version}),
  installedAppMigrations:ASSISTANT_AFTER601_APPLIED_APP,originalStateFamily:'601',
  binding:ASSISTANT_AFTER601_BINDING,output:ASSISTANT_AFTER601_OUTPUT,
  requireBinding:requireAssistantAfter601Binding,requireOutput:requireAssistantAfter601Output,
  requireRelease:requireAssistantAfter601Release,migration:assistantAfter601Migration,
  readCanonicalSource:readAssistantAfter601CanonicalSource,
  readPredecessorCanonicalSource:readAssistantAfter599CanonicalSource,
  assertTarget(descriptor,targetReferenceAt){
    assert.equal(arguments.length,2);
    return assertAssistantSuccessorTarget(descriptor,targetReferenceAt,ASSISTANT_AFTER601_BEFORE,'ASSISTANT_AFTER601');
  },
  assertCaller:assertAssistantPublic591SuccessorCaller,
  assertCheckpointInverse(old,incoming,next){
    assert.equal(arguments.length,3);requireAssistantAfter601Output();
    assert.deepEqual(next,requireAssistantAfter601Binding());
    return assertAssistantCheckpointInverse(old,incoming,next,ASSISTANT_AFTER601_BEFORE,'601');
  },
});

export const BALTIC_TEMPERATURE_BEFORE=Object.freeze({...ASSISTANT_AFTER601_BINDING,
  canonicalSha256:'ad4565ec913b67a176795617e60c2fe0207ee18019859acc5c236232b76bf20e'});
export const BALTIC_TEMPERATURE_ALIASES=Object.freeze([
  Object.freeze({name:'ravradar_ravscore_checkpoint_ask603_state_valid',signature:'(jsonb,text)'}),
  Object.freeze({name:'ravradar_ravscore_checkpoint_ask603_payload_valid',signature:'(jsonb,timestamptz)'}),
]);

export function balticTemperatureCheckpointContractFromBase(source,base){
  assert.equal(arguments.length,2);
  let text=assistantAfter601CheckpointContractFromBase(source,base).definition;
  for(const [index,alias] of BALTIC_TEMPERATURE_ALIASES.entries()){
    const whole=nativeOriginalContinuityDefinition(source,alias.name);
    text+='\n-- assistant-later-h0-original603-'+(index===0?'state':'payload')+'-validator --\n'
      +whole.slice(whole.indexOf('as $$')+5,whole.lastIndexOf('$$;')).replace(/\r\n?/g,'\n').trim();
  }
  return Object.freeze({id:base.id,definition:text,sha256:sha(text)});
}

const BALTIC_TEMPERATURE_BINDING=Object.freeze({
  version:'20261206173700',
  C:'0791208ef050f39474b0d1fe1134db1dd0781873855bca08c3e626ebddd09279',
  I:'44f1d7b74f8315b951f1a596eb7f65daa19f2f3156dd0156d05ba6f8621e91f5',
  T:'1bf039cc70f5aee16e1091756a5367d3af32ef2bbd3ae965a65c3305d533f2b5',
});
const BALTIC_TEMPERATURE_OUTPUT=Object.freeze({
  migrationSha256:'c8b2f2cbd9bd5c1a2448c5df13b6c3edacb115bdb7c28fc1c04e6bd58bc66dc1',
  canonicalSha256:'388e30ad8b276d2f4166c01a7e1901ea15cccd88bd35f5a8de2c2638c8865973',
  checkpointContractSha256:'be3f873c98dd1b3bf86079faa08000a499906133d6d091fe23d897b00ee21f4b',
  tripBindingPolicySha256:'bf1bef19850d098bbc26f4911f14a6cc93ff3a411252629a5b08eb596a18bf4a',
});
function requireBalticTemperatureBinding(){
  assert.equal(arguments.length,0);
  const binding=BALTIC_TEMPERATURE_BINDING;
  assert.match(binding.version,/^[0-9]{14}$/);
  assert(binding.version>BALTIC_TEMPERATURE_BEFORE.version);
  for(const key of ['C','I','T'])assert.match(binding[key],/^[a-f0-9]{64}$/);
  assert.equal(new Set(['C','I','T'].flatMap(key=>[binding[key],BALTIC_TEMPERATURE_BEFORE[key]])).size,6);
  assert.equal(SOURCE603_ORIGINAL_DATA_PROFILE.integrated,BALTIC_TEMPERATURE_BEFORE.I);
  assert.equal(SOURCE603_ORIGINAL_DATA_PROFILE.candidate,BALTIC_TEMPERATURE_BEFORE.C);
  assert.equal(SOURCE603_ORIGINAL_DATA_PROFILE.runtimeContracts.continuationStateContractSha256,BALTIC_TEMPERATURE_BEFORE.T);
  return binding;
}
function requireBalticTemperatureOutput(){
  assert.equal(arguments.length,0);
  requireBalticTemperatureBinding();
  for(const value of Object.values(BALTIC_TEMPERATURE_OUTPUT))assert.match(value,/^[a-f0-9]{64}$/);
  return BALTIC_TEMPERATURE_OUTPUT;
}
function balticTemperatureMigration(){
  assert.equal(arguments.length,0);
  const {version}=requireBalticTemperatureBinding();
  const id=version+'_baltic_temperature_bound_successor';
  return Object.freeze({version,id,filename:id+'.sql'});
}
async function readBalticTemperaturePredecessor(){
  const {readBounded603CanonicalSource}=await import('../integrated-cutover-readiness.mjs');
  return readBounded603CanonicalSource();
}
const BALTIC_TEMPERATURE_SOURCE=Object.freeze({
  readPredecessor:readBalticTemperaturePredecessor,aliases:BALTIC_TEMPERATURE_ALIASES,previousRelease:603,
});
async function readBalticTemperatureCanonicalSource(options){
  assert(arguments.length<=1);
  return readFixedCanonicalSource(BALTIC_TEMPERATURE_SOURCE,options,requireBalticTemperatureOutput(),balticTemperatureMigration());
}

export const INACTIVE_BALTIC_TEMPERATURE_SUCCESSOR=Object.freeze({
  sourcePhase:'baltic-temperature-successor',before:BALTIC_TEMPERATURE_BEFORE,
  databaseBefore:Object.freeze({...BALTIC_TEMPERATURE_BEFORE,version:'20261204203000'}),originalStateFamily:'603',
  binding:BALTIC_TEMPERATURE_BINDING,output:BALTIC_TEMPERATURE_OUTPUT,
  requireBinding:requireBalticTemperatureBinding,requireOutput:requireBalticTemperatureOutput,
  requireRelease(){assert.equal(arguments.length,0);requireBalticTemperatureOutput();return '4.0.604';},
  migration:balticTemperatureMigration,readCanonicalSource:readBalticTemperatureCanonicalSource,
  readPredecessorCanonicalSource:readBalticTemperaturePredecessor,
  assertTarget(descriptor,targetReferenceAt){
    assert.equal(arguments.length,2);
    return assertAssistantSuccessorTarget(descriptor,targetReferenceAt,BALTIC_TEMPERATURE_BEFORE,'BALTIC_TEMPERATURE');
  },
  assertCaller:assertAssistantPublic591SuccessorCaller,
  assertCheckpointInverse(old,incoming,next){
    assert.equal(arguments.length,3);requireBalticTemperatureOutput();
    assert.deepEqual(next,requireBalticTemperatureBinding());
    return assertAssistantCheckpointInverse(old,incoming,next,BALTIC_TEMPERATURE_BEFORE,'603');
  },
});

export const BALTIC_CURRENT_ALIASES=Object.freeze([
  Object.freeze({name:'ravradar_ravscore_checkpoint_ask604_state_valid',signature:'(jsonb,text)'}),
  Object.freeze({name:'ravradar_ravscore_checkpoint_ask604_payload_valid',signature:'(jsonb,timestamptz)'}),
]);

export function balticCurrentCheckpointContractFromBase(source,base){
  const predecessor=balticTemperatureCheckpointContractFromBase(source,base);
  const appended=BALTIC_CURRENT_ALIASES.map(({name},index)=>{
    const whole=nativeOriginalContinuityDefinition(source,name);
    const role=['state','payload'][index];
    const body=whole.slice(whole.indexOf('as $$')+5,whole.lastIndexOf('$$;')).trim();
    return `\n-- assistant-later-h0-original604-${role}-validator --\n${body}`;
  }).join('');
  const text=predecessor.definition+appended;
  return Object.freeze({id:predecessor.id,definition:text,sha256:sha(text)});
}


export const BALTIC_CURRENT_BEFORE=Object.freeze({...BALTIC_TEMPERATURE_BINDING,
  canonicalSha256:BALTIC_TEMPERATURE_OUTPUT.canonicalSha256});
const BALTIC_CURRENT_BINDING=Object.freeze({"version":"20261207020212","C":"098fcdd38da8351da5a978d622ca15bf2ec169eb4382825b3f7e6330e6c8b93a","I":"9526f95fdd939130743a299ff0c3b67be3ee0de2395825bf5fd52e67c36d0962","T":"e718449d8dc4ee9941780ef669080b66d27d648e94fa6dc5022056723a7e057e"});
const BALTIC_CURRENT_OUTPUT=Object.freeze({"migrationSha256":"156baab5b0fb89c5256ecd861ec6d942ac953499ce8e67e52a40ce83b9283bdf","canonicalSha256":"de82334a3d1d474a8a002ea51ec13f1d558db71893bc938d9e3e3aa073a27d50","checkpointContractSha256":"5671c5a6f9327097632175171eeff38acce7147605d238d211df2086aab4724d","tripBindingPolicySha256":"f23bccca5ab2d0f071a2f358f3a276d0b2d94ea17c577c4b8065e1b2e463838c"});

function requireBalticCurrentBinding(){
  assert.equal(arguments.length,0);
  const binding=BALTIC_CURRENT_BINDING;
  assert(binding&&Object.isFrozen(binding),'BALTIC_CURRENT_BINDING_UNISSUED');
  assert.match(binding.version,/^[0-9]{14}$/);
  assert(binding.version>BALTIC_CURRENT_BEFORE.version);
  for(const key of ['C','I','T'])assert.match(binding[key],/^[a-f0-9]{64}$/);
  assert.equal(new Set(['C','I','T'].flatMap(key=>[binding[key],BALTIC_CURRENT_BEFORE[key]])).size,6);
  assert.equal(SOURCE604_ORIGINAL_DATA_PROFILE.candidate,BALTIC_CURRENT_BEFORE.C);
  assert.equal(SOURCE604_ORIGINAL_DATA_PROFILE.integrated,BALTIC_CURRENT_BEFORE.I);
  assert.equal(SOURCE604_ORIGINAL_DATA_PROFILE.runtimeContracts.continuationStateContractSha256,BALTIC_CURRENT_BEFORE.T);
  return binding;
}

function requireBalticCurrentOutput(){
  assert.equal(arguments.length,0);
  requireBalticCurrentBinding();
  const output=BALTIC_CURRENT_OUTPUT;
  assert(output&&Object.isFrozen(output),'BALTIC_CURRENT_SQL_UNISSUED');
  assert.deepEqual(Object.keys(output).sort(),['canonicalSha256','checkpointContractSha256','migrationSha256','tripBindingPolicySha256']);
  for(const value of Object.values(output))assert.match(value,/^[a-f0-9]{64}$/);
  return output;
}

function balticCurrentMigration(){
  assert.equal(arguments.length,0);
  const {version}=requireBalticCurrentBinding();
  const id=version+'_baltic_current_bound_successor';
  return Object.freeze({version,id,filename:id+'.sql'});
}

const BALTIC_CURRENT_SOURCE=Object.freeze({
  readPredecessor:readBalticTemperatureCanonicalSource,aliases:BALTIC_CURRENT_ALIASES,previousRelease:604,
});
async function readBalticCurrentCanonicalSource(options){
  assert(arguments.length<=1);
  return readFixedCanonicalSource(BALTIC_CURRENT_SOURCE,options,requireBalticCurrentOutput(),balticCurrentMigration());
}

export const INACTIVE_BALTIC_CURRENT_SUCCESSOR=Object.freeze({
  sourcePhase:'baltic-current-successor',before:BALTIC_TEMPERATURE_BEFORE,
  databaseBefore:BALTIC_CURRENT_BEFORE,originalStateFamily:'603',
  binding:BALTIC_CURRENT_BINDING,output:BALTIC_CURRENT_OUTPUT,
  requireBinding:requireBalticCurrentBinding,requireOutput:requireBalticCurrentOutput,
  requireRelease(){assert.equal(arguments.length,0);requireBalticCurrentOutput();return '4.0.605';},
  migration:balticCurrentMigration,readCanonicalSource:readBalticCurrentCanonicalSource,
  readPredecessorCanonicalSource:readBalticTemperatureCanonicalSource,
  assertTarget(descriptor,targetReferenceAt){
    assert.equal(arguments.length,2);
    return assertAssistantSuccessorTarget(descriptor,targetReferenceAt,BALTIC_TEMPERATURE_BEFORE,'BALTIC_CURRENT');
  },
  assertCaller:assertAssistantPublic591SuccessorCaller,
  assertCheckpointInverse(old,incoming,next){
    assert.equal(arguments.length,3);requireBalticCurrentOutput();
    assert.deepEqual(next,requireBalticCurrentBinding());
    return assertAssistantCheckpointInverse(old,incoming,next,BALTIC_TEMPERATURE_BEFORE,'603');
  },
});

export const ACTIVE_ASSISTANT_SUCCESSOR=INACTIVE_BALTIC_CURRENT_SUCCESSOR;
