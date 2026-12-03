import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
const src=fs.readFileSync('js/services/handbook-review-store.js','utf8');
assert.ok(!/status:'archived'/.test(src),'Supabase-skemaet tillader ikke status archived');
assert.match(src,/status:'rejected'/);
assert.match(src,/\[ARKIVERET\]/);
assert.match(src,/filter\(row=>!String\(row\.resolution_note/);
console.log('Review-arkivering bruger gyldig Supabase-status og skjules i normal kø.');

const oldKey='ravradar-handbook-review-drafts-v1';
const oldBytes=' [ {"id":"legacy","issue":"Ukendt ejer"} ] ';
const storage=new Map([[oldKey,oldBytes]]);
let account=null,epoch=0,request=async()=>{throw new Error('Afbrudt forbindelse');};
let refresh=async()=>{}, serial=0, exported=null;
function signIn(id){account=id;epoch++;}
const calls=[];
const api=vm.runInNewContext(src.replace(/^import .+$/gm,'').replace(/^export /gm,'')+
 '\n({submitHandbookReview,listLocalHandbookDrafts,deleteLocalHandbookDraft,retryLocalHandbookDraft,exportLocalHandbookDrafts})',{
  PUBLIC_CONFIG:{supabaseUrl:'https://synthetic.invalid',supabasePublishableKey:'synthetic'},
  currentSession:()=>account?{access_token:'synthetic',user:{id:account}}:null,
  assertAuthIdentitySettled(){},
  authIdentityEpoch:()=>epoch,
  requireFreshSession:()=>refresh(),
  authorizedFetch(url,options,auth){
   assert.equal(auth.expectedUserId,account);
   const payload=options.body?JSON.parse(options.body):null;
   calls.push({url,method:options.method??'GET',payload});
   return request(url,options,payload);
  },
  localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,value)=>storage.set(key,value)},
  crypto:{randomUUID:()=>String(++serial)},
  Blob:class {constructor(parts){exported=JSON.parse(parts.join(''));}},
  document:{createElement:()=>({click(){}})},URL:{createObjectURL:()=>'',revokeObjectURL(){}},
  setTimeout:call=>call(),
 });
function reviewIds(){return Array.from(api.listLocalHandbookDrafts(),review=>review.id);}
assert.deepEqual(reviewIds(),[]);
await assert.rejects(api.submitHandbookReview({issue:'Uden konto'}),/logget ind/);
signIn('a');
const saved=await api.submitHandbookReview({issue:'Kun A'});
assert.equal(saved.central,false);
const firstId=saved.review.id;
assert.deepEqual(reviewIds(),[firstId]);
const oldEditor={id:'a',epoch};
signIn('b');
assert.deepEqual(reviewIds(),[]);
await assert.rejects(api.submitHandbookReview({issue:'Forsinket formular fra A'},oldEditor),/Kontoen blev ændret/);
api.exportLocalHandbookDrafts(oldEditor);
assert.equal(exported,null);
assert.throws(()=>api.deleteLocalHandbookDraft(firstId,oldEditor),/Kontoen blev ændret/);
await assert.rejects(api.retryLocalHandbookDraft(firstId,oldEditor),/Kontoen blev ændret/);
api.exportLocalHandbookDrafts();
assert.deepEqual(exported.reviews,[]);
api.deleteLocalHandbookDraft(firstId);
const requestsBefore=calls.length;
await assert.rejects(api.retryLocalHandbookDraft(firstId),/findes ikke længere/);
assert.equal(calls.length,requestsBefore);
assert.equal(storage.has('ravradar-handbook-review-drafts-v2:b'),false);

signIn('a');
api.exportLocalHandbookDrafts();
assert.deepEqual(exported.reviews.map(review=>review.id),[firstId]);
refresh=async()=>signIn('b');
const interrupted=await api.submitHandbookReview({issue:'Kontoskift under gemning'});
assert.equal(interrupted.central,false);
assert.equal(calls.length,requestsBefore);
assert.deepEqual(reviewIds(),[]);
signIn('a');
refresh=async()=>{};
assert.deepEqual(reviewIds(),[interrupted.review.id,firstId]);

request=async(url,options,payload)=>{
 if(options.method==='POST'){
  assert.equal(payload.created_by,'a');
  assert.equal(payload.client_payload.localOnly,undefined);
  assert.equal(payload.client_payload.lastError,undefined);
  return {response:{ok:true},body:[{id:firstId,created_by:'a'}]};
 }
 return {response:{ok:true},body:[{id:firstId,created_by:'b'}]};
};
await assert.rejects(api.retryLocalHandbookDraft(firstId),/rigtige ejer/);
assert.ok(reviewIds().includes(firstId));
const uninterruptedRequest=request;
request=async (...args)=>{
 const response=await uninterruptedRequest(...args);
 if(args[1].method==='POST')signIn('b');
 return response;
};
await assert.rejects(api.retryLocalHandbookDraft(firstId),/Kontoen blev ændret/);
assert.equal(calls.at(-1).method,'POST');
assert.deepEqual(reviewIds(),[]);
signIn('a');
assert.ok(reviewIds().includes(firstId));
request=async (...args)=>args[1].method==='POST'?uninterruptedRequest(...args)
 :{response:{ok:true},body:[{id:firstId,created_by:'a'}]};
await api.retryLocalHandbookDraft(firstId);
assert.deepEqual(reviewIds(),[interrupted.review.id]);
assert.equal(storage.get(oldKey),oldBytes);
console.log('Nødkladder kan kun læses, eksporteres og sendes fra den oprindelige konto.');
