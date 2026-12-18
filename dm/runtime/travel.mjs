import {readFileSync} from 'node:fs';
// Canonical travel time is independent of actual passage/access and transport permission.
const read=p=>JSON.parse(readFileSync(new URL('../../'+p,import.meta.url),'utf8'));
const locations=new Map(read('world/locations.json').map(l=>[l.id,l]));
const edges=new Map();
for(const e of read('world/travel.json').edges){
 edges.set(e.from+'|'+e.to,e);
 if(e.bidirectional)edges.set(e.to+'|'+e.from,e);
}
const check=(v,m)=>{if(!v)throw Error(m)};
const stops=new Set(['incapacitated','unconscious','paralyzed','petrified','stunned','restrained','grappled']);
export const inTransit=(s,id)=>Object.hasOwn(s.travel??{},id);
export function directLeg(from,to){
 if(from===to||!locations.has(from)||!locations.has(to))return null;
 const e=edges.get(from+'|'+to);
 if(e)return {seconds:e.minutes*60,requires:[...e.requires]};
 if(locations.get(from).district===locations.get(to).district)return {seconds:(from.endsWith('-01')||to.endsWith('-01')?10:15)*60,requires:[]};
 return null;
}
const actor=(s,id,kind)=>kind==='pc'?s.world.pcs.find(p=>p.id===id):kind==='npc'&&!s.world.pcs.some(p=>p.id===id)&&Object.hasOwn(s.world.npcs??{},id)?s.world.npcs[id]:null;
const mobile=(p,kind)=>!!p&&!p.dead&&(kind==='npc'?!p.combat||p.combat.hp>0:p.hp>0)&&!(kind==='npc'?p.combat?.conditions??[]:p.conditions??[]).some(c=>stops.has(c.toLowerCase()));
const permitted=(s,leg)=>leg&&leg.requires.every(f=>s.world.flags.includes(f));
const log=(s,type,id,details={})=>s.log.push({clock:s.clock,type,actor:id,...details});
const dir=j=>j.direction??1;
const end=j=>dir(j)===1?j.total:0;
const destination=j=>dir(j)===1?j.to:j.from;
const currentLeg=j=>dir(j)===1?directLeg(j.from,j.to):directLeg(j.to,j.from);
const validPassage=(s,j)=>{const leg=currentLeg(j);return leg?.seconds===j.total&&permitted(s,leg)};
const sameEdge=(a,b)=>!!a&&!!b&&a.total===b.total&&(a.from===b.from&&a.to===b.to||a.from===b.to&&a.to===b.from);
const aligned=(a,b)=>a.from===b.from;
const position=(a,b)=>aligned(a,b)?b.elapsed:b.total-b.elapsed;
const close=(a,b)=>Math.abs(a-b)<1e-8;
const carried=(s,id)=>Object.entries(s.travel??{}).find(([,j])=>j.carriedBy===id);
const watchFor=(s,id)=>(s.travelWatches??[]).find(w=>w.actors.includes(id));
const locked=(s,id)=>{const w=watchFor(s,id);return w&&w.phase!=='watching'};
export const contactPending=s=>(s.travelWatches??[]).some(w=>w.phase==='pending');
const pause=(s,id,j,reason)=>{j.phase='paused';j.reason=reason;log(s,'travel-paused',id,{reason,elapsed:j.elapsed})};
function syncPassenger(s,id){
 const pair=carried(s,id);if(!pair)return;
 const [,p]=pair,j=s.travel[id];p.elapsed=position(p,j);p.direction=aligned(p,j)?dir(j):-dir(j);
}
export function reconcileTravel(s){
 for(const [id,j] of Object.entries(s.travel??{})){
  if(j.phase==='paused'||j.phase==='carried')continue;
  const reason=!mobile(actor(s,id,j.kind),j.kind)?'actor unavailable':!validPassage(s,j)?'route guard unavailable':null;
  if(reason)pause(s,id,j,reason);
 }
}
// An opted-in pair uses equal canonical walking pace. Check the continuous
// positions during the six-second interval, not just end-of-tick overlap.
const at=(j,t)=>j.phase==='moving'?Math.max(0,Math.min(j.total,j.elapsed+dir(j)*t)):j.elapsed;
function crossing(a,b){
 const points=[0,6,...[a,b].filter(j=>j.phase==='moving').map(j=>Math.abs(end(j)-j.elapsed)).filter(t=>t>0&&t<6)].sort((x,y)=>x-y);
 const diff=t=>at(a,t)-(aligned(a,b)?at(b,t):b.total-at(b,t));
 for(let i=0;i<points.length-1;i++){
  const l=points[i],r=points[i+1],dl=diff(l),dr=diff(r);
  if(close(dl,0))return l;
  if(dl*dr<=0)return l+(r-l)*dl/(dl-dr);
 }
 return null;
}
function contact(s,w,t){
 const [id,other]=w.actors,a=s.travel[id],b=s.travel[other];
 a.elapsed=at(a,t);b.elapsed=aligned(a,b)?a.elapsed:b.total-a.elapsed;
 pause(s,id,a,'corridor contact pending');pause(s,other,b,'corridor contact pending');
 // Mark the exact meeting within the prior clock interval. Other actors still
 // receive their full completed interval; the pair spends its remainder stopped.
 w.phase='pending';w.clock=s.clock;w.offset=t;w.position=a.elapsed;
 syncPassenger(s,id);syncPassenger(s,other);log(s,'travel-contact-pending',id,{other,offset:t,position:a.elapsed});
}
export function advanceTravel(s){
 reconcileTravel(s);
 for(const w of s.travelWatches??[]){
  if(w.phase!=='watching')continue;
  const [a,b]=w.actors.map(id=>s.travel[id]);
  const t=crossing(a,b);if(t!==null)contact(s,w,t);
 }
 for(const [id,j] of Object.entries(s.travel??{})){
  if(j.phase!=='moving')continue;
  j.elapsed=at(j,6);
  if(j.elapsed===end(j)){j.phase='awaiting-arrival';log(s,'travel-arrival-pending',id,{to:destination(j)})}
  syncPassenger(s,id);
 }
}
const newJourney=(kind,from,to,total)=>({kind,from,to,total,elapsed:0,phase:'moving',reason:null});
const put=(s,id,j)=>{s.travel??={};Object.defineProperty(s.travel,id,{value:j,enumerable:true,configurable:true,writable:true})};
function clearWatch(s,id){if(s.travelWatches)s.travelWatches=s.travelWatches.filter(w=>!w.actors.includes(id))}
function finish(s,id,j){
 const p=actor(s,id,j.kind);p.location=destination(j);if(j.kind==='npc')p.override=true;
 clearWatch(s,id);delete s.travel[id];
}
export function recordTravel(s,a){
 check(s.status==='active'&&a?.dmApproved===true&&a.expectedRevision===s.revision&&typeof a.evidence==='string'&&a.evidence.trim(),'Current DM travel approval required');
 const id=a.actor,p=actor(s,id,a.kind),j=inTransit(s,id)?s.travel[id]:null;
 check(p&&typeof id==='string'&&id&&!s.world.pcs.some(x=>x.id===id&&a.kind!=='pc'),'Actual named traveler required');
 const free=()=>!s.decisions.length&&!contactPending(s);
 const verified=()=>a.access===true&&a.passageVerified===true;
 if(a.operation==='depart'){
  check(free()&&!j&&mobile(p,a.kind)&&!s.pending.some(x=>x.actor===id),'Traveler unavailable or occupied');
  const leg=directLeg(p.location,a.to);
  check(a.from===p.location&&permitted(s,leg)&&verified(),'Verified direct leg, route guard and actual passage required');
  const next=newJourney(a.kind,p.location,a.to,leg.seconds);
  if(a.passenger!==undefined){
   const q=a.passenger,body=actor(s,q?.id,q?.kind);
   check(body&&q.id!==id&&!inTransit(s,q.id)&&body.location===p.location&&!mobile(body,q.kind)&&!s.pending.some(x=>x.actor===q.id)&&a.transportVerified===true,'Actual co-located unavailable passenger and verified transport required');
   put(s,q.id,{...newJourney(q.kind,p.location,a.to,leg.seconds),phase:'carried',carriedBy:id});
   if(q.kind==='npc'&&body.support)body.support.ready=false;
  }
  put(s,id,next);
  if(a.kind==='npc'&&p.support)p.support.ready=false;
 }else{
  check(j&&j.kind===a.kind&&p.location===j.from,'No matching actual journey');
  const w=watchFor(s,id);
  if(a.operation==='watch'){
   const other=a.other,k=inTransit(s,other)?s.travel[other]:null;
   check(free()&&other!==id&&sameEdge(j,k)&&!w&&!watchFor(s,other)&&j.phase!=='carried'&&k.phase!=='carried'&&a.pursuitVerified===true,'Actual selected same-edge pursuit/contact monitoring required');
   s.travelWatches??=[];const watch={actors:[id,other],phase:'watching'};s.travelWatches.push(watch);
   if(close(j.elapsed,position(j,k)))contact(s,watch,0);
  }else if(a.operation==='cancel-watch'){
   check(w?.phase==='watching','Only uncontacted watch may be cancelled');clearWatch(s,id);
  }else if(a.operation==='confirm-contact'){
   check(w?.phase==='pending'&&a.contactVerified===true,'Actual contact verification required');w.phase='engaged';
  }else if(a.operation==='contact-outcome'){
   check(w?.phase==='engaged'&&Array.isArray(a.operations)&&a.operations.length>0,'Confirmed contact and actual outcomes required');
  }else if(a.operation==='resolve-contact'){
   check(w&&['pending','engaged'].includes(w.phase)&&a.resolutionVerified===true&&['peaceful','hostile','withdrawal','no-contact'].includes(a.outcome)&&(w.phase==='engaged'||a.outcome==='no-contact'),'Actual contact outcome required');
   clearWatch(s,id);
  }else{
   check(free()&&!locked(s,id)&&j.phase!=='carried','Resolve contact or transport before independent movement');
   if(a.operation==='pause'){
    check(j.phase!=='paused','Journey already paused');pause(s,id,j,a.evidence);
   }else if(a.operation==='resume'){
    check(j.phase==='paused'&&mobile(p,a.kind)&&validPassage(s,j)&&verified()&&(!carried(s,id)||a.transportVerified===true),'Verified actual resumption required');
    j.phase=j.elapsed===end(j)?'awaiting-arrival':'moving';j.reason=null;
   }else if(a.operation==='reverse'){
    check(mobile(p,a.kind)&&verified()&&(!carried(s,id)||a.transportVerified===true),'Verified actual reversal required');
    const next={...j,direction:-dir(j)};
    check(validPassage(s,next),'Verified symmetric reverse leg required');
    j.direction=next.direction;j.phase=j.elapsed===end(j)?'awaiting-arrival':'moving';j.reason=null;syncPassenger(s,id);
   }else if(a.operation==='attach'){
    const q=a.passenger,k=inTransit(s,q?.id)?s.travel[q.id]:null,body=actor(s,q?.id,q?.kind);
    check(q?.id!==id&&body&&k?.kind===q.kind&&k.phase==='paused'&&!mobile(body,q.kind)&&mobile(p,a.kind)&&j.phase!=='moving'&&!carried(s,id)&&!carried(s,q.id)&&!watchFor(s,q.id)&&!w&&sameEdge(j,k)&&close(j.elapsed,position(j,k))&&a.transportVerified===true,'Actual co-located unavailable passenger and verified transport required');
    k.phase='carried';k.reason=null;k.carriedBy=id;syncPassenger(s,id);
   }else if(a.operation==='detach'){
    const pair=carried(s,id);check(pair&&j.phase!=='moving'&&a.transportVerified===true,'Verified stopped transport required');
    const [other,k]=pair;delete k.carriedBy;pause(s,other,k,a.evidence);
   }else if(a.operation==='arrive'||a.operation==='abandon'){
    const pair=carried(s,id);
    const abandon=a.operation==='abandon';
    check((abandon?j.elapsed===0&&!pair&&a.to===j.from:j.phase==='awaiting-arrival'&&j.elapsed===end(j)&&validPassage(s,j)&&a.to===destination(j))&&mobile(p,a.kind)&&a.access===true&&a.arrivalVerified===true&&(!pair||a.passengerArrivalVerified===true),'Actual completed leg or verified return to origin required');
    if(abandon)j.direction=-1;
    if(pair)finish(s,pair[0],pair[1]);
    finish(s,id,j);
   }else throw Error('Unsupported travel operation');
  }
 }
 log(s,'travel-'+a.operation,id,{kind:a.kind,evidence:a.evidence,...(a.operation==='depart'?{from:a.from,to:a.to,passenger:a.passenger?.id??null}:['arrive','abandon'].includes(a.operation)?{to:a.to}:a.operation==='resolve-contact'?{outcome:a.outcome}:a.operation==='watch'?{other:a.other}:{})});s.revision++;return s;
}
export function validateTravel(s){
 const journeys=Object.hasOwn(s,'travel')?s.travel:{};
 check(journeys&&typeof journeys==='object'&&!Array.isArray(journeys),'Invalid travel ledger');
 for(const [id,j] of Object.entries(journeys)){
  check(j&&['elapsed','from','kind','phase','reason','to','total'].every(k=>Object.hasOwn(j,k))&&Object.keys(j).every(k=>['elapsed','from','kind','phase','reason','to','total','direction','carriedBy'].includes(k)),'Invalid journey record');
  const p=actor(s,id,j.kind),leg=directLeg(j.from,j.to);
  check(p&&p.location===j.from&&leg&&j.total===leg.seconds&&Number.isFinite(j.elapsed)&&j.elapsed>=0&&j.elapsed<=j.total&&(!Object.hasOwn(j,'direction')||[1,-1].includes(j.direction)),'Invalid travel actor, edge or progress');
  check(['moving','paused','awaiting-arrival','carried'].includes(j.phase),'Invalid travel phase');
  if(j.phase==='carried'){
   const k=journeys[j.carriedBy];
   check(typeof j.carriedBy==='string'&&Object.hasOwn(journeys,j.carriedBy)&&j.carriedBy!==id&&k.phase!=='carried'&&sameEdge(j,k)&&close(j.elapsed,position(j,k))&&destination(j)===destination(k)&&j.reason===null&&!carried(s,id)&&Object.values(journeys).filter(x=>x.carriedBy===j.carriedBy).length===1,'Invalid transport linkage');
  }else{
   check(!Object.hasOwn(j,'carriedBy')&&(j.phase==='paused'?typeof j.reason==='string'&&j.reason.trim():j.reason===null&&mobile(p,j.kind)&&validPassage(s,j)&&(j.phase==='moving'?j.elapsed!==end(j):j.elapsed===end(j))),'Invalid travel phase');
  }
  check(!s.pending.some(a=>a.actor===id)&&(j.kind!=='npc'||!p.support?.ready),'Travel actor cannot perform room work');
 }
 const watches=Object.hasOwn(s,'travelWatches')?s.travelWatches:[];
 check(Array.isArray(watches),'Invalid corridor watches');
 const used=new Set();
 for(const w of watches){
  check(w&&Array.isArray(w.actors)&&w.actors.length===2&&w.actors.every(id=>typeof id==='string'&&Object.hasOwn(journeys,id)&&!used.has(id))&&w.actors[0]!==w.actors[1]&&['watching','pending','engaged'].includes(w.phase),'Invalid corridor watch');
  const [a,b]=w.actors.map(id=>journeys[id]);w.actors.forEach(id=>used.add(id));
  check(sameEdge(a,b)&&a.phase!=='carried'&&b.phase!=='carried','Invalid watched edge');
  check(w.phase==='watching'?Object.keys(w).sort().join(',')==='actors,phase':Object.keys(w).sort().join(',')==='actors,clock,offset,phase,position'&&a.phase==='paused'&&b.phase==='paused'&&close(a.elapsed,position(a,b))&&w.position===a.elapsed&&Number.isInteger(w.clock)&&w.clock<=s.clock&&w.clock%6===0&&Number.isFinite(w.offset)&&w.offset>=0&&w.offset<=6,'Invalid corridor contact');
 }
}
