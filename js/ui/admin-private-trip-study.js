import {readPrivateTripStudyForOwner,assertPrivateTripStudyDisplayReport} from '../services/private-trip-study.js?v=4.0.606&auth-tabs=20261129';
import {myAccess,hasPermission} from '../services/permissions-service.js?v=4.0.606&auth-tabs=20261129';
import {requireFreshSession,authIdentityEpoch,currentSession,onAuthChange} from '../services/auth-service.js?v=4.0.606&auth-tabs=20261129';

const allowed=access=>access?.profile?.is_active===true&&hasPermission(access,'full_admin');
const unavailable='Månedsrapporten er ikke tilgængelig, eller din adgang kunne ikke bekræftes. Intet er eksporteret.';
const mounted=new WeakMap();
// Samme intervaller som den normale producent; ingen ny estimator eller sum.
const groups=[
 ['windSpeedMs','Vind (m/s)',['0–under 4','4–under 8','8–under 12','12–under 20','20 eller mere']],
 ['waveHeightM','Bølger (m)',['0–under 0,3','0,3–under 0,75','0,75–under 1,5','1,5–under 3','3 eller mere']],
 ['currentSpeedMs','Strøm (m/s)',['0–under 0,1','0,1–under 0,25','0,25–under 0,5','0,5–under 1','1 eller mere']],
 ['waterLevelTrendM3h','Vandstandsændring (m/3 timer)',['Under −0,1','−0,1–under −0,02','−0,02–under 0,02','0,02–under 0,1','0,1 eller mere']],
];
function reportTable(report){
 const categorical=report.schemaVersion===3;
 const table=document.createElement('table'),caption=document.createElement('caption');
 caption.textContent=categorical?'Omtrentlige gruppetal efter jagtform og fund':'Omtrentlige gruppetal efter fund og intet fund';table.append(caption);
 const head=document.createElement('thead'),headRow=document.createElement('tr');
 for(const label of categorical?['Vejrforhold','Jagtform','Interval','Intet fund (ca.)','Lidt (ca.)','Middel (ca.)','Meget (ca.)']
  :['Vejrforhold','Interval','Fund (ca.)','Intet fund (ca.)']){
  const th=document.createElement('th');th.scope='col';th.textContent=label;headRow.append(th);
 }
 head.append(headRow);table.append(head);const body=document.createElement('tbody');
 const cells=new Map(report.cells.map(row=>[row.cell,row.noisyCount]));
 for(const [metric,label,bins] of groups)for(const mode of categorical?['beach','waders']:[''])for(let i=0;i<bins.length;i++){
  const row=document.createElement('tr');
  const values=categorical?[label,mode==='beach'?'På stranden':'I waders',bins[i],
    ...['none','small','medium','good'].map(result=>cells.get(metric+':'+i+':'+mode+':'+result))]
    :[label,bins[i],cells.get(metric+':'+i+':find'),cells.get(metric+':'+i+':no-find')];
  for(const value of values){
   const cell=document.createElement('td');cell.textContent=String(value);row.append(cell);
  }
  body.append(row);
 }
 table.append(body);return table;
}
export function mountPrivateTripStudyCard(host,access){
 mounted.get(host)?.();host.querySelector('[data-private-trip-study]')?.remove();
 if(!allowed(access))return null;
 const card=document.createElement('article');card.className='admin-card';card.dataset.privateTripStudy='';
 const title=document.createElement('h2');title.textContent='Samlet statistik om ture og vejr (privat)';
 const explanation=document.createElement('p');explanation.className='muted';
 explanation.textContent='Rapporten viser omtrentlige tal for ture med og uden fund under forskellige vejrforhold. Tallene er bevidst gjort upræcise for at beskytte brugernes oplysninger. Derfor kan en gruppe have et positivt tal, selv om ingen ture er indberettet i gruppen. Du kan ikke lægge grupperne sammen eller bruge dem som præcise turantal. Rapporten er kun til din private gennemgang.';
 const month=document.createElement('p');month.textContent='Tryk Vis månedsrapport for at se den senest gemte rapport og dens måned.';
 const button=document.createElement('button');button.type='button';button.className='admin-button';button.textContent='Vis månedsrapport';
 const download=document.createElement('button');download.type='button';download.className='admin-button';download.textContent='Hent rapport som JSON';
 const output=document.createElement('div');
 const status=document.createElement('p');status.className='form-status';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
 card.append(title,explanation,month,button,download,output,status);host.append(card);
 let busy=false;const epoch=authIdentityEpoch(),initialOwner=currentSession()?.user?.id;
 const clear=()=>{output.replaceChildren();month.textContent='Ingen rapport vises.';};
 const unsubscribe=onAuthChange(()=>{
  if(!card.isConnected||authIdentityEpoch()!==epoch||currentSession()?.user?.id!==initialOwner){clear();card.remove();unsubscribe();}
 });
 mounted.set(host,()=>{clear();unsubscribe();});
 const read=async(exportJson)=>{
  if(busy)return;busy=true;button.disabled=true;download.disabled=true;clear();status.textContent='Kontrollerer adgang og henter månedsrapport…';
  const identity=authIdentityEpoch(),owner=currentSession()?.user?.id;
  const current=()=>{
   if(!owner||identity!==epoch||owner!==initialOwner||authIdentityEpoch()!==identity||currentSession()?.user?.id!==owner||!card.isConnected||card.parentNode!==host)
    throw Error('PRIVATE_STUDY_VIEW_CHANGED');
  };
  const permitted=async()=>{const fresh=await myAccess();current();
   if(!allowed(fresh)||fresh.profile.id!==owner)throw Error('PRIVATE_STUDY_ACCESS_CHANGED');};
  try{
   await requireFreshSession();current();await permitted();
   const report=await readPrivateTripStudyForOwner();current();await permitted();
   assertPrivateTripStudyDisplayReport(report,report.period);current();
   // Ingen await mellem sidste adgangskontrol og visning/eksport.
   if(report.schemaVersion===3)explanation.textContent='Rapporten viser fire fundkategorier fra de gemte ture, adskilt mellem strand og waders. Ved ny dansk turregistrering vælges fund eller intet fund; derfor kan nye ture med fund være placeret i kategorien Middel, uden at det siger noget om mængden af rav. Højst én egnet tur pr. konto og måned indgår. Søgetid og grundighed er gemt, men der korrigeres ikke for forskelle i søgeindsats. Tallene er bevidst gjort upræcise for at beskytte brugerne. En gruppe kan derfor have et positivt tal uden indberettede ture. Tallene kan bruges til at undersøge mulige mønstre, men kan ikke lægges sammen som præcise turantal. Ingen enkeltpersoner vises, og rapporten ændrer ikke RavScore.';
   const table=reportTable(report);output.replaceChildren(table);
   month.textContent='Senest gemte rapportmåned: '+new Intl.DateTimeFormat('da-DK',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(report.period.start))+' (UTC).';
   if(exportJson){
    const blob=new Blob([JSON.stringify(report,null,2)],{type:'application/json'}),href=URL.createObjectURL(blob);
    const anchor=document.createElement('a');anchor.hidden=true;anchor.href=href;anchor.download='ravradar-tur-vejrstatistik-'+report.period.start.slice(0,7)+'.json';
    try{document.body.append(anchor);anchor.click();}finally{anchor.remove();setTimeout(()=>URL.revokeObjectURL(href),0);}
   }
   status.textContent=exportJson?'Den beskyttede månedsrapport er hentet.':'Den beskyttede månedsrapport vises.';
  }catch{clear();if(card.isConnected&&card.parentNode===host)status.textContent=unavailable;}
  finally{busy=false;if(card.isConnected&&card.parentNode===host){button.disabled=false;download.disabled=false;}}
 };
 button.onclick=()=>read(false);download.onclick=()=>read(true);return card;
}
