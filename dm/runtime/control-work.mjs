import {inTransit,reconcileTravel} from "./travel.mjs";
import {reconcileKevinFeed,kevinSetupAvailable} from "./kevin-feed.mjs";
import {npcWorkAvailable} from "./support.mjs";
// Shared control-work guards. Only the trusted state API creates work intervals.
const check=(ok,msg)=>{if(!ok)throw Error(msg)};
export const emptyControlWork=()=>({primary:0,fallback:0,outlet:null});
export const controlAction=a=>['source-off','source-on','outlet','stop-outlet','release','control-work'].includes(a.type);
export const workLocation=(a,config)=>config.controls[a.control]?.location;
const disables=new Set(['incapacitated','unconscious','paralyzed','petrified','stunned']);
export const ableOperator=p=>!!p&&!p.dead&&p.hp>0&&!(p.conditions??[]).some(c=>disables.has(c.toLowerCase()));
export const availableOperator=(p,location)=>ableOperator(p)&&p.location===location;
export const incrementalOperatorAvailable=(s,a,location)=>!inTransit(s,a.actor)&&(a.operatorKind==="npc"?npcWorkAvailable(s,a,location):availableOperator(s.world.pcs.find(p=>p.id===a.actor),location));
export function cancelUnavailableWork(s){
 reconcileTravel(s);
 reconcileKevinFeed(s);
 const removed=s.pending.filter(a=>{if(!controlAction(a))return false;const p=s.world.pcs.find(p=>p.id===a.actor);return a.type==='control-work'?!incrementalOperatorAvailable(s,a,a.location):!ableOperator(p)||(a.locationAtStart!==undefined&&p.location!==a.locationAtStart)});
 if(removed.length){s.pending=s.pending.filter(a=>!removed.includes(a));for(const a of removed)s.log.push({clock:s.clock,type:'control-interrupted',id:a.id,reason:'operator unavailable',actor:a.actor})}
}
export function describeWork(s,a,ctx){
 const {config}=ctx,progress=s.controlWork??emptyControlWork();
 check(a.operation==='source-off'||a.operation==='outlet','Unsupported incremental control operation');
 const location=workLocation(a,config);check(location&&['primary','fallback'].includes(a.control),'Unknown control');
 if(a.operation==='source-off'){
  check(s.energy.sourceConnected&&a.sink===undefined,'Source already isolated or invalid sink');
  return {location,required:config.controls[a.control].actions,done:progress[a.control]};
 }
 check(a.control==='fallback','Outlet setup at energy console required');
 const sink=config.sinks.find(x=>x.id===a.sink);check(sink&&s.sinkEnabled[a.sink],'Outlet unavailable');
 if(a.sink==='kevin')check(kevinSetupAvailable(s),'Verified Kevin feed required');
 check(!progress.outlet||progress.outlet.sink===a.sink,'Different outlet setup unfinished; actual component change must be adjudicated');
 return {location,required:sink.setupMinutes*10,done:progress.outlet?.done??0};
}
export function validateControlWork(s,ctx){
 const w=Object.hasOwn(s,'controlWork')?s.controlWork:emptyControlWork();
 check(w&&Object.keys(w).sort().join(',')==='fallback,outlet,primary','Invalid control work state');
 for(const k of ['primary','fallback'])check(Number.isInteger(w[k])&&w[k]>=0&&w[k]<ctx.config.controls[k].actions&&(s.energy.sourceConnected||w[k]===0),'Invalid isolation progress');
 if(w.outlet!==null){const spec=ctx.config.sinks.find(x=>x.id===w.outlet.sink);check(Object.keys(w.outlet).sort().join(',')==='done,sink'&&spec&&Number.isInteger(w.outlet.done)&&w.outlet.done>0&&w.outlet.done<spec.setupMinutes*10,'Invalid outlet progress')}
 const pending=s.pending.filter(controlAction);check(pending.length<=1,'Multiple pending control actions');
 for(const a of pending){const p=s.world.pcs.find(p=>p.id===a.actor);check(a.type==='control-work'&&a.operatorKind==='npc'?npcWorkAvailable(s,a,a.location):ableOperator(p)&&(a.locationAtStart===undefined||p.location===a.locationAtStart),'Ineligible pending control operator')}
 for(const a of pending.filter(a=>a.type==='control-work')){
  const d=describeWork(s,a,ctx);
  check(a.start===s.clock&&a.end===s.clock+6&&a.location===d.location&&a.expectedDone===d.done&&a.dmApproved===true&&typeof a.evidence==='string'&&a.evidence.trim()&&[undefined,'pc','npc'].includes(a.operatorKind)&&(a.operatorKind!=='npc'||a.npcAction===true)&&incrementalOperatorAvailable(s,a,a.location),'Invalid incremental work interval');
 }
 check(s.status==='active'||(w.primary===0&&w.fallback===0&&w.outlet===null&&!pending.length),'Inactive loop has control work');
}
