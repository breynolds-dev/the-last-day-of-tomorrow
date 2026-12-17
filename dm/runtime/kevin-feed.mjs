// Existing K-G and Phase6 physical feed route. This API records actual DM facts;
// it never recruits, transports, calms, trains or performs the residue test.
const APRON='LOC-CI-01', CONSOLE='LOC-CI-05', KEVIN='NPC-kevin';
const fields=['calm','willing','connected','communication','access','trained','ready'];
const check=(v,m)=>{if(!v)throw Error(m)};
const disables=new Set(['incapacitated','unconscious','paralyzed','petrified','stunned']);
const support=(s,id,role)=>{
 const n=s.world.npcs?.[id],w=n?.support;
 return !!n&&!n.dead&&n.location===APRON&&w?.location===APRON&&w.ref==='K-G'&&w.role===role&&['access','authority','consent','coverage','ready'].every(k=>w[k]===true);
};
function factsAvailable(s,f){
 if(!f||!fields.every(k=>f[k]===true)||f.compatibility!=='prior-demo'||s.clock<16*3600||!s.world.flags.includes('citadel-open')||!s.sinkEnabled.kevin||!support(s,KEVIN,'participant'))return false;
 if(f.handlerKind==='npc')return f.handler==='NPC-margaret'&&support(s,f.handler,'handler');
 const p=s.world.pcs.find(p=>p.id===f.handler);
 return f.handlerKind==='pc'&&!!p&&!p.dead&&p.hp>0&&p.location===APRON&&!(p.conditions??[]).some(c=>disables.has(c.toLowerCase()));
}
export const kevinFeedAvailable=s=>factsAvailable(s,s.kevinFeed);
export const kevinSetup=a=>a.sink==='kevin'&&(a.type==='outlet'||a.type==='control-work'&&a.operation==='outlet');
function validateRecord(s,f){
 check(f&&Object.keys(f).sort().join(',')===[...fields,'compatibility','handler','handlerKind','evidence'].sort().join(',')&&fields.every(k=>typeof f[k]==='boolean')&&['prior-demo',null].includes(f.compatibility)&&typeof f.evidence==='string'&&f.evidence.trim(),'Invalid Kevin feed record');
 check(f.handlerKind==='npc'?f.handler==='NPC-margaret':f.handlerKind==='pc'&&s.world.pcs.some(p=>p.id===f.handler),'Invalid Kevin handler');
 check(!f.ready||factsAvailable(s,f),'Ready Kevin feed requires actual compatible willing calm participant, handler, access and connected line');
}
export function reconcileKevinFeed(s){
 if(kevinFeedAvailable(s))return;
 if(s.kevinFeed?.ready){s.kevinFeed.ready=false;s.log.push({clock:s.clock,type:'kevin-feed-unready',reason:'actual feed prerequisite unavailable'})}
 const interrupted=s.pending.filter(kevinSetup);
 if(interrupted.length){s.pending=s.pending.filter(a=>!interrupted.includes(a));for(const a of interrupted)s.log.push({clock:s.clock,type:'control-interrupted',id:a.id,actor:a.actor,reason:'Kevin feed unavailable'})}
 if(s.energy.transfer==='kevin'){s.energy.transfer=null;s.log.push({clock:s.clock,type:'kevin-feed-stopped',reason:'actual feed prerequisite unavailable'})}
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
 if(s.status==='active'&&(s.energy.transfer==='kevin'||s.pending.some(kevinSetup)))check(kevinFeedAvailable(s),'Active or pending Kevin feed requires current verified prerequisites');
 for(const a of s.pending.filter(kevinSetup))if(a.type==='outlet')check(a.locationAtStart===CONSOLE,'Kevin setup requires actual console operator');
}
