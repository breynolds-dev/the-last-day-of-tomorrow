import {readFileSync} from 'node:fs';
// Canonical walking legs; time and access are independent requirements.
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
export function reconcileTravel(s){
 for(const [id,j] of Object.entries(s.travel??{})){
  if(j.phase==='paused')continue;
  const reason=!mobile(actor(s,id,j.kind),j.kind)?'actor unavailable':!permitted(s,directLeg(j.from,j.to))?'route guard unavailable':null;
  if(reason){j.phase='paused';j.reason=reason;log(s,'travel-paused',id,{reason,elapsed:j.elapsed})}
 }
}
export function advanceTravel(s){
 reconcileTravel(s);
 for(const [id,j] of Object.entries(s.travel??{})){
  if(j.phase!=='moving')continue;
  j.elapsed+=6;
  if(j.elapsed===j.total){j.phase='awaiting-arrival';log(s,'travel-arrival-pending',id,{to:j.to})}
 }
}
export function recordTravel(s,a){
 check(s.status==='active'&&a?.dmApproved===true&&a.expectedRevision===s.revision&&typeof a.evidence==='string'&&a.evidence.trim(),'Current DM travel approval required');
 const id=a.actor,p=actor(s,id,a.kind),j=inTransit(s,id)?s.travel[id]:null;
 check(p&&typeof id==='string'&&id&&!s.world.pcs.some(x=>x.id===id&&a.kind!=='pc'),'Actual named traveler required');
 if(a.operation==='depart'){
  check(!s.decisions.length&&!j&&mobile(p,a.kind)&&!s.pending.some(x=>x.actor===id),'Traveler unavailable or occupied');
  const leg=directLeg(p.location,a.to);
  check(a.from===p.location&&permitted(s,leg)&&a.access===true&&a.passageVerified===true,'Verified direct leg, route guard and actual passage required');
  s.travel??={};
  Object.defineProperty(s.travel,id,{value:{kind:a.kind,from:p.location,to:a.to,total:leg.seconds,elapsed:0,phase:'moving',reason:null},enumerable:true,configurable:true,writable:true});
  if(a.kind==='npc'&&p.support)p.support.ready=false;
 }else{
  check(j&&j.kind===a.kind&&p.location===j.from,'No matching actual journey');
  if(a.operation==='pause'){
   check(j.phase!=='paused','Journey already paused');j.phase='paused';j.reason=a.evidence;
  }else if(a.operation==='resume'){
   check(!s.decisions.length&&j.phase==='paused'&&mobile(p,a.kind)&&permitted(s,directLeg(j.from,j.to))&&a.access===true&&a.passageVerified===true,'Verified actual resumption required');
   j.phase=j.elapsed===j.total?'awaiting-arrival':'moving';j.reason=null;
  }else if(a.operation==='arrive'){
   check(!s.decisions.length&&j.phase==='awaiting-arrival'&&j.elapsed===j.total&&mobile(p,a.kind)&&permitted(s,directLeg(j.from,j.to))&&a.access===true&&a.arrivalVerified===true&&a.to===j.to,'Actual completed leg and verified arrival required');
   p.location=j.to;if(a.kind==='npc')p.override=true;delete s.travel[id];
  }else throw Error('Unsupported travel operation');
 }
 log(s,'travel-'+a.operation,id,{kind:a.kind,evidence:a.evidence,...(a.operation==='depart'?{from:a.from,to:a.to}:a.operation==='arrive'?{to:a.to}:{})});s.revision++;return s;
}
export function validateTravel(s){
 const journeys=Object.hasOwn(s,'travel')?s.travel:{};
 check(journeys&&typeof journeys==='object'&&!Array.isArray(journeys),'Invalid travel ledger');
 for(const [id,j] of Object.entries(journeys)){
  check(j&&Object.keys(j).sort().join(',')==='elapsed,from,kind,phase,reason,to,total','Invalid journey record');
  const p=actor(s,id,j.kind),leg=directLeg(j.from,j.to);
  check(p&&p.location===j.from&&leg&&j.total===leg.seconds&&Number.isInteger(j.elapsed)&&j.elapsed>=0&&j.elapsed<=j.total&&j.elapsed%6===0,'Invalid travel actor, edge or progress');
  check(['moving','paused','awaiting-arrival'].includes(j.phase)&&(j.phase==='paused'?typeof j.reason==='string'&&j.reason.trim():j.reason===null&&mobile(p,j.kind)&&permitted(s,leg)&&(j.phase==='moving'?j.elapsed<j.total:j.elapsed===j.total)),'Invalid travel phase');
  check(!s.pending.some(a=>a.actor===id)&&(j.kind!=='npc'||!p.support?.ready),'Travel actor cannot perform room work');
 }
}
