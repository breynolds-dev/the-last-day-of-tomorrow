import {inTransit} from "./travel.mjs";
import {npcCombatAble} from "./npc-combat.mjs";
// Existing K-G and Phase6 physical feed route. This API records actual DM facts;
// it never recruits, transports, calms, trains or infers the residue test.
const APRON='LOC-CI-01', CONSOLE='LOC-CI-05', KEVIN='NPC-kevin';
const fields=['calm','willing','connected','communication','access','trained','ready'];
const check=(v,m)=>{if(!v)throw Error(m)};
const disables=new Set(['incapacitated','unconscious','paralyzed','petrified','stunned']);
const support=(s,id,role)=>{
 const n=s.world.npcs?.[id],w=n?.support;
 return !inTransit(s,id)&&npcCombatAble(n)&&n.location===APRON&&w?.location===APRON&&w.ref==='K-G'&&w.role===role&&['access','authority','consent','coverage','ready'].every(k=>w[k]===true);
};
function factsAvailable(s,f){
 if(!f||!fields.every(k=>f[k]===true)||s.clock<16*3600||!s.world.flags.includes('citadel-open')||!s.sinkEnabled.kevin||!support(s,KEVIN,'participant'))return false;
 if(f.handlerKind==='npc')return f.handler==='NPC-margaret'&&support(s,f.handler,'handler');
 const p=s.world.pcs.find(p=>p.id===f.handler);
 return f.handlerKind==='pc'&&!inTransit(s,f.handler)&&!!p&&!p.dead&&p.hp>0&&p.location===APRON&&!(p.conditions??[]).some(c=>disables.has(c.toLowerCase()));
}
const proof=(s,f)=>f?.compatibility==='prior-demo'||f?.compatibility==='metered-sample'&&Number.isInteger(s.kevinSample?.testedAt);
export const kevinFeedAvailable=s=>factsAvailable(s,s.kevinFeed)&&proof(s,s.kevinFeed);
export const kevinSetupAvailable=s=>factsAvailable(s,s.kevinFeed)&&(proof(s,s.kevinFeed)||s.kevinFeed.compatibility==='sample-pending'&&s.kevinSample?.testedAt==null);
export const emptyKevinSample=()=>({window:null,testedAt:null,creditAt:null});
export function closeKevinWindow(s,reason){
 if(s.kevinSample?.window){s.kevinSample.window=null;s.log.push({clock:s.clock,type:'kevin-sample-closed',reason})}
}
// Setup selects the manifold; an untested feed remains closed until actual sample adjudication.
export function selectKevinFeed(s,a){
 if(s.kevinFeed?.compatibility!=='sample-pending'){s.energy.transfer='kevin';return}
 s.energy.transfer=null;s.kevinSample??=emptyKevinSample();
 s.kevinSample.window={clock:s.clock,actor:a.actor,action:a.id};
 s.log.push({clock:s.clock,type:'kevin-sample-awaiting',actor:a.actor,id:a.id});
}
export function consumeKevinCredit(s){
 // The trusted advance API pauses at unresolved sample windows.
 if(s.kevinSample?.creditAt===s.clock){s.kevinSample.creditAt=null;return 10}
 return 0;
}
export function recordKevinSample(s,a){
 const window=s.kevinSample?.window;
 check(s.status==='active'&&a?.dmApproved===true&&a.expectedRevision===s.revision&&typeof a.evidence==='string'&&a.evidence.trim()&&typeof a.accepted==='boolean','Current DM sample outcome required');
 check(window?.clock===s.clock&&s.kevinFeed?.compatibility==='sample-pending'&&kevinSetupAvailable(s)&&s.kevinSample.testedAt===null&&s.energy.transfer===null,'No current completed setup awaiting sample');
 if(a.accepted){
  check(s.energy.stored>=10&&s.sinkCapacity.kevin-s.energy.consumed>=10,'Actual 1 DEU sample requires stored energy and unspent capacity');
  s.energy.stored-=10;s.energy.consumed+=10;
  s.kevinSample.testedAt=s.clock;s.kevinSample.creditAt=s.clock;
  s.kevinFeed.compatibility='metered-sample';
  if(s.energy.consumed<s.sinkCapacity.kevin)s.energy.transfer='kevin';
 }
 s.kevinSample.window=null;
 s.log.push({clock:s.clock,type:'kevin-sample-resolved',actor:window.actor,id:window.action,accepted:a.accepted,consumed:a.accepted?10:0,evidence:a.evidence});
 s.revision++;return s;
}
export const kevinSetup=a=>a.sink==='kevin'&&(a.type==='outlet'||a.type==='control-work'&&a.operation==='outlet');
function validateRecord(s,f){
 check(f&&Object.keys(f).sort().join(',')===[...fields,'compatibility','handler','handlerKind','evidence'].sort().join(',')&&fields.every(k=>typeof f[k]==='boolean')&&['prior-demo','sample-pending','metered-sample',null].includes(f.compatibility)&&typeof f.evidence==='string'&&f.evidence.trim(),'Invalid Kevin feed record');
 check(f.handlerKind==='npc'?f.handler==='NPC-margaret':f.handlerKind==='pc'&&s.world.pcs.some(p=>p.id===f.handler),'Invalid Kevin handler');
 check(f.compatibility!=='metered-sample'||proof(s,f),'Metered proof requires actual recorded sample');
 check(f.compatibility!=='sample-pending'||s.kevinSample?.testedAt==null,'Sample already completed this loop');
 check(!f.ready||factsAvailable(s,f)&&(proof(s,f)||f.compatibility==='sample-pending'),'Ready Kevin feed requires actual willing calm participant, handler, access, connected line and compatibility procedure');
}
export function reconcileKevinFeed(s){
 if(s.kevinSample?.window&&(!kevinSetupAvailable(s)||s.kevinFeed.compatibility!=='sample-pending'))closeKevinWindow(s,'sample prerequisites unavailable');
 if(!kevinSetupAvailable(s)){
 if(s.kevinFeed?.ready){s.kevinFeed.ready=false;s.log.push({clock:s.clock,type:'kevin-feed-unready',reason:'actual feed prerequisite unavailable'})}
 const interrupted=s.pending.filter(kevinSetup);
 if(interrupted.length){s.pending=s.pending.filter(a=>!interrupted.includes(a));for(const a of interrupted)s.log.push({clock:s.clock,type:'control-interrupted',id:a.id,actor:a.actor,reason:'Kevin feed unavailable'})}
 }
 if(s.energy.transfer==='kevin'&&!kevinFeedAvailable(s)){s.energy.transfer=null;s.log.push({clock:s.clock,type:'kevin-feed-stopped',reason:'actual feed prerequisite unavailable'})}
}
export function recordKevinFeed(s,a){
 check(s.status==='active'&&a?.dmApproved===true&&a.expectedRevision===s.revision,'Current DM feed approval required');
 const f={...Object.fromEntries(fields.map(k=>[k,a[k]])),compatibility:a.compatibility,handler:a.handler,handlerKind:a.handlerKind,evidence:a.evidence};
 validateRecord(s,f);
 // An actual cut/disconnected line is a changed component, unlike a pause for consent.
 if(!f.connected&&(s.kevinFeed?.connected||s.controlWork?.outlet?.sink==='kevin'||s.pending.some(kevinSetup))){
  if(s.controlWork?.outlet?.sink==='kevin')s.controlWork.outlet=null;
  s.log.push({clock:s.clock,type:'control-work-invalidated',component:'outlet',sink:'kevin',evidence:f.evidence});
 }
 s.kevinFeed=f;reconcileKevinFeed(s);s.log.push({clock:s.clock,type:'kevin-feed-recorded',feed:structuredClone(f)});s.revision++;return s;
}
export function validateKevinFeed(s){
 if(s.kevinFeed!==undefined&&s.kevinFeed!==null)validateRecord(s,s.kevinFeed);
 const k=s.kevinSample,accepted=s.log.filter(l=>l.type==='kevin-sample-resolved'&&l.accepted===true);
 check(accepted.length===0?k?.testedAt==null:accepted.length===1&&Number.isInteger(k?.testedAt),'Missing or duplicate metered sample evidence');
 if(k!==undefined&&k!==null){
  const validClock=t=>t===null||Number.isInteger(t)&&t%6===0&&t>=16*3600&&t<=s.clock;
  check(Object.keys(k).sort().join(',')==='creditAt,testedAt,window'&&validClock(k.testedAt)&&validClock(k.creditAt)&&(k.testedAt===null||s.energy.consumed>=10)&&(k.creditAt===(k.testedAt===s.clock?s.clock:null)),'Invalid Kevin sample accounting');
  if(k.testedAt!==null)check(accepted.length===1&&accepted[0].consumed===10&&accepted[0].clock===k.testedAt,'Missing or duplicate metered sample evidence');
  if(k.window!==null)check(s.status==='active'&&k.testedAt===null&&k.creditAt===null&&k.window?.clock===s.clock&&typeof k.window.actor==='string'&&typeof k.window.action==='string'&&s.energy.transfer===null&&s.kevinFeed?.compatibility==='sample-pending'&&kevinSetupAvailable(s)&&s.log.some(l=>l.type==='kevin-sample-awaiting'&&l.clock===s.clock&&l.actor===k.window.actor&&l.id===k.window.action),'Invalid pending sample window');
 }
 if(s.status==='active'&&s.energy.transfer==='kevin')check(kevinFeedAvailable(s),'Active Kevin transfer requires verified compatibility');
 if(s.status==='active'&&s.pending.some(kevinSetup))check(kevinSetupAvailable(s),'Pending Kevin setup requires current prerequisites');
 for(const a of s.pending.filter(kevinSetup))if(a.type==='outlet')check(a.locationAtStart===CONSOLE,'Kevin setup requires actual console operator');
}
