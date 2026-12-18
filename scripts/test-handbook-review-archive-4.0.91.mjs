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
const validDraft={handbookVersion:'test',sectionId:'chapter',sectionTitle:'Testafsnit',expertise:'Test',issue:'Kun A',
 proposal:'Forslag',reasoning:'Begrundelse',expertName:'Testforfatter',organization:'Testgruppe'};
const rows=body=>({response:{ok:true},body});
const methodsSince=start=>calls.slice(start).map(call=>call.method);
const api=vm.runInNewContext(src.replace(/^import .+$/gm,'').replace(/^export /gm,'')+
 '\n({submitHandbookReview,listLocalHandbookDrafts,deleteLocalHandbookDraft,retryLocalHandbookDraft,exportLocalHandbookDrafts,isHandbookSystemTestReview,archiveHandbookReview})',{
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
const saved=await api.submitHandbookReview(validDraft);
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

request=async()=>rows([{id:firstId,created_by:'b'}]);
await assert.rejects(api.retryLocalHandbookDraft(firstId),/rigtige ejer/);
assert.ok(reviewIds().includes(firstId));
request=async(url,options)=>{
 if(options.method!=='POST')return rows([]);
 signIn('b');
 return rows([]);
};
await assert.rejects(api.retryLocalHandbookDraft(firstId),/Kontoen blev ændret/);
assert.equal(calls.at(-1).method,'POST');
assert.deepEqual(reviewIds(),[]);
signIn('a');
assert.ok(reviewIds().includes(firstId));
let committed=null;
request=async(url,options,payload)=>{
 if(options.method==='POST'){
  assert.equal(payload.created_by,'a');
  assert.equal(payload.client_payload.localOnly,undefined);
  assert.equal(payload.client_payload.lastError,undefined);
  committed=payload;
 }
 return rows(committed?[committed]:[]);
};
const normalRetryStart=calls.length;
await api.retryLocalHandbookDraft(firstId);
assert.deepEqual(methodsSince(normalRetryStart),['GET','POST','GET']);
assert.deepEqual(reviewIds(),[interrupted.review.id]);
assert.equal(storage.get(oldKey),oldBytes);
console.log('Nødkladder kan kun læses, eksporteres og sendes fra den oprindelige konto.');

request=async(url,options,payload)=>{
 assert.equal(options.method,'POST');
 committed=payload;
 throw new Error('Afbrudt efter gemning');
};
const lostReceipt=await api.submitHandbookReview(validDraft);
assert.equal(lostReceipt.central,false);
const retryId=lostReceipt.review.id;
for(const row of [{...committed,issue:'Andet indhold'},{...committed,organization:'Anden forening'}]){
 request=async()=>rows([row]);
 const start=calls.length;
 await assert.rejects(api.retryLocalHandbookDraft(retryId),/afviger fra nødkladden/);
 assert.deepEqual(methodsSince(start),['GET']);
 assert.ok(reviewIds().includes(retryId));
}
request=async()=>({response:{ok:false,status:503},errorText:'Afbrudt genlæsning'});
const unknownReadStart=calls.length;
await assert.rejects(api.retryLocalHandbookDraft(retryId),/ikke genlæses/);
assert.deepEqual(methodsSince(unknownReadStart),['GET']);
assert.ok(reviewIds().includes(retryId));
request=async()=>rows([{...committed,status:'reviewing'}]);
const confirmedStart=calls.length;
assert.equal((await api.retryLocalHandbookDraft(retryId)).status,'reviewing');
assert.deepEqual(methodsSince(confirmedStart),['GET']);
assert.match(calls.at(-1).url,/created_by=eq\.a(?:&|$)/);
assert.ok(!reviewIds().includes(retryId));

request=async()=>{throw new Error('Før gemning');};
const concurrent=await api.submitHandbookReview(validDraft);
let otherAttempt=null;
request=async(url,options,payload)=>{
 if(options.method!=='POST')return rows(otherAttempt?[otherAttempt]:[]);
 otherAttempt=payload;
 return {response:{ok:false,status:409},errorText:'{"code":"23505","message":"duplicate key"}'};
};
const concurrentStart=calls.length;
await api.retryLocalHandbookDraft(concurrent.review.id);
assert.deepEqual(methodsSince(concurrentStart),['GET','POST','GET']);
assert.ok(!reviewIds().includes(concurrent.review.id));

request=async()=>{throw new Error('Før gemning');};
const legacy=await api.submitHandbookReview(validDraft);
let savedLegacy=null;
request=async(url,options,payload)=>{
 if(options.method!=='POST')return rows(savedLegacy?[savedLegacy]:[]);
 if(Object.hasOwn(payload,'client_payload')){
  return {response:{ok:false,status:400},errorText:JSON.stringify({
   code:'PGRST204',message:"Could not find the 'client_payload' column of 'handbook_reviews' in the schema cache"
  })};
 }
 assert.equal(payload.expert_name,validDraft.expertName);
 assert.equal(payload.organization,validDraft.organization);
 savedLegacy=payload;
 return rows([payload]);
};
const legacyStart=calls.length;
await api.retryLocalHandbookDraft(legacy.review.id);
assert.deepEqual(methodsSince(legacyStart),['GET','POST','POST','GET']);
assert.ok(!reviewIds().includes(legacy.review.id));
console.log('Genforsøg genlæser tidligere gemte rettelser og bevarer kladder ved ukendt eller afvigende resultat.');

const genuineTest={id:'system-test-1',handbook_version:'systemtest',section_id:'system-test',section_title:'Automatisk systemtest'};
assert.equal(api.isHandbookSystemTestReview(genuineTest),true);
assert.equal(api.isHandbookSystemTestReview({...genuineTest,handbook_version:'4.0.606'}),false);
assert.equal(api.isHandbookSystemTestReview({...genuineTest,section_id:'regular-section'}),false);
assert.equal(api.isHandbookSystemTestReview({...genuineTest,section_title:'Et fagligt forslag'}),false);
signIn('a');
const expectedOwner={id:'a',epoch};
request=async(url,options,payload)=>{
 const params=new URL(url).searchParams;
 assert.equal(params.get('id'),'eq.system-test-1');
 assert.equal(params.get('handbook_version'),'eq.systemtest');
 assert.equal(params.get('section_id'),'eq.system-test');
 assert.equal(params.get('section_title'),'eq.Automatisk systemtest');
 return rows([{...genuineTest,...payload}]);
};
assert.equal((await api.archiveHandbookReview(genuineTest.id,'Test',{systemTestOnly:true,expectedOwner})).status,'rejected');
request=async()=>rows([]);
await assert.rejects(api.archiveHandbookReview(genuineTest.id,'Test',{systemTestOnly:true,expectedOwner}),/kunne ikke bekræftes/);
signIn('b');
const beforeArchive=calls.length;
await assert.rejects(api.archiveHandbookReview(genuineTest.id,'Test',{systemTestOnly:true,expectedOwner}),/Kontoen blev ændret/);
assert.equal(calls.length,beforeArchive);
signIn('a');
console.log('Kun systemtestposter kan massearkiveres, og hver kvittering kontrolleres.');

// The rendered form and the store must agree on the account even if local
// session storage changes after the form has read its fields.
const controls=new Map(), formFields={sectionId:{value:''},sectionTitle:{value:''},issue:{value:''}};
const control=()=>({handlers:{},addEventListener(name,handler){this.handlers[name]=handler;}});
const form=Object.assign(control(),{elements:formFields,reset(){
 for(const field of Object.values(this.elements))field.value='';
}});
const dialog=Object.assign(control(),{open:false,showModal(){this.open=true;},close(){
 this.open=false;this.handlers.close();
}});
controls.set('#reviewForm',form);
controls.set('#reviewDialog',dialog);
function element(selector){
 if(!controls.has(selector))controls.set(selector,{...control(),textContent:'',disabled:false,querySelector:()=>null});
 return controls.get(selector);
}
const uiSource=fs.readFileSync('js/ui/handbook.js','utf8').replace(/^import .+$/gm,'').replace(/^boot\(\).*$/m,'');
let notifyAuth, switchWhenReading=false;
const ui={
 document:{querySelector:element,querySelectorAll:()=>[]},
 currentSession:()=>account?{access_token:'synthetic',user:{id:account}}:null,
 authIdentityEpoch:()=>epoch,
 getCurrentRole:async()=>account?'expert':null,
 centralReviewStorageEnabled:()=>Boolean(account),
 sanitizeTrustedHtml:value=>value,
 onAuthChange:handler=>{notifyAuth=handler;},
 submitHandbookReview:api.submitHandbookReview,
 FormData:class{
  constructor(){if(switchWhenReading)signIn('b');}
  get(key){return formFields[key]?.value??'';}
 },
};
vm.runInNewContext(uiSource+
 "\nbook={handbookVersion:'test',sections:[{id:'one',title:'One',body:'',summary:''}]}; this.ui={refreshView,openReview};",ui);
await ui.ui.refreshView();
ui.ui.openReview('one');
formFields.issue.value='En privat kladde på konto A';
switchWhenReading=true;
const beforeStaleSubmit=calls.length;
const ownerDraftBefore=storage.get('ravradar-handbook-review-drafts-v2:a');
await form.handlers.submit({preventDefault(){}});
assert.equal(calls.length,beforeStaleSubmit,'A stale editor must not send as B');
assert.equal(storage.get('ravradar-handbook-review-drafts-v2:a'),ownerDraftBefore);
assert.equal(storage.has('ravradar-handbook-review-drafts-v2:b'),false);
notifyAuth();
assert.equal(dialog.open,false);
assert.equal(formFields.issue.value,'');
console.log('Håndbogens åbne formular kan ikke afsende den tidligere kontos indhold ved et faneskift.');
