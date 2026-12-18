import {inTransit} from "./travel.mjs";
import {npcCombatAble} from "./npc-combat.mjs";
// Conditional, DM-recorded F-P13/F4 support; no recruitment or arrival is inferred.
const check=(v,m)=>{if(!v)throw Error(m)};
const assignments={
 'NPC-reginald':{ref:'R9',roles:['operator','protect']},
 'NPC-mortimer':{ref:'M-G',roles:['operator','advise']},
 'NPC-malachar':{ref:'F4',roles:['operator']},
 'NPC-aurelius':{ref:'A8',roles:['advise','protect']},
 'NPC-executioner':{ref:'E8',roles:['escort','protect']},
 'NPC-archivist':{ref:'C9',roles:['advise','protect']},
 'NPC-margaret':{ref:'K-G',roles:['handler']},
 'NPC-kevin':{ref:'K-G',roles:['participant']}
};
const keys=['access','authority','consent','coverage','ready'];
export function validateSupportRecord(id,w,locations){
 const spec=Object.hasOwn(assignments,id)?assignments[id]:null;
 check(w&&spec&&w.ref===spec.ref&&spec.roles.includes(w.role)&&keys.every(k=>typeof w[k]==='boolean')&&typeof w.evidence==='string'&&w.evidence.trim()&&typeof w.location==='string'&&(!locations||locations.includes(w.location)),'Invalid NPC support record');
 check(!w.ready||keys.every(k=>w[k]),'Ready NPC requires actual consent, authority, coverage and access');
}
export const npcWorkAvailable=(s,a,location)=>{
 const n=Object.hasOwn(s.world.npcs??{},a.actor)?s.world.npcs[a.actor]:null,w=n?.support;
 if(inTransit(s,a.actor)||!npcCombatAble(n)||!w||n.location!==location||w.location!==location||w.role!=='operator'||!keys.every(k=>w[k]))return false;
 const spec=Object.hasOwn(assignments,a.actor)?assignments[a.actor]:null;
 // Kevin setup additionally requires separate physical feed guards in describeWork.
 return !!spec&&spec.roles.includes('operator')&&w.ref===spec.ref&&(a.operation==='source-off'||a.operation==='outlet'&&['return','contain','disperse','kevin'].includes(a.sink));
};
export function recordNpcSupport(s,a,cancelUnavailableWork){
 check(s.status==='active'&&a?.dmApproved===true&&a.expectedRevision===s.revision,'Current DM support approval required');
 const n=Object.hasOwn(s.world.npcs??{},a.actor)?s.world.npcs[a.actor]:null;
 check(n&&!n.dead&&a.location===n.location,'Actual living NPC at recorded location required');
 const support={ref:a.ref,role:a.role,location:a.location,...Object.fromEntries(keys.map(k=>[k,a[k]])),evidence:a.evidence};
 validateSupportRecord(a.actor,support);
 check(!support.ready||!inTransit(s,a.actor)&&npcCombatAble(n),"Incapacitated NPC cannot be ready");
 n.support=support;cancelUnavailableWork(s);s.log.push({clock:s.clock,type:'npc-support-recorded',actor:a.actor,support:JSON.parse(JSON.stringify(support))});s.revision++;return s;
}
