import {inTransit} from "./travel.mjs";
// Selected verified ENC-01/03–08 health and finite spell-use ledger.
// No attack, spell effect, restoration, recruitment or actual turn is inferred.
const check=(v,m)=>{if(!v)throw Error(m)};
const profiles={
 'NPC-reginald':{hp:285,pools:{},actions:{guard:['action'],readOpening:['reaction']}},
 'NPC-kevin':{hp:697,pools:{},actions:{}},
 'NPC-aurelius':{hp:546,pools:{flameStrike:1,wordOfRecall:1},actions:{guard:['action'],flameStrike:['action','flameStrike'],wordOfRecall:['action','wordOfRecall']}},
 'NPC-mortimer':{hp:170,pools:{fly:2,teleport:1,mistyStep:3,protectiveMagic:3},actions:{fly:['action','fly'],teleport:['action','teleport'],mistyStep:['bonus','mistyStep'],shield:['reaction','protectiveMagic'],counterspell:['reaction','protectiveMagic']}},
 'NPC-executioner':{hp:297,pools:{divineAid:3,dispelEvilAndGood:1},actions:{guard:['action'],cureWounds:['bonus','divineAid'],lesserRestoration:['bonus','divineAid'],removeCurse:['bonus','divineAid'],dispelEvilAndGood:['action','dispelEvilAndGood']}},
 'NPC-archivist':{hp:199,pools:{dispelMagic:1,greaterRestoration:1,counterspell:3},actions:{guard:['action'],dispelMagic:['action','dispelMagic'],greaterRestoration:['action','greaterRestoration'],counterspell:['reaction','counterspell']}},
 'NPC-malachar':{hp:450,pools:{dispelMagic:3,counterspell:3},actions:{dispelMagic:['action','dispelMagic'],counterspell:['reaction','counterspell']}}
};
const disables=new Set(['incapacitated','unconscious','paralyzed','petrified','stunned']);
const profile=id=>Object.hasOwn(profiles,id)?profiles[id]:null;
export const npcCombatAble=n=>!!n&&!n.dead&&(!n.combat||n.combat.hp>0&&!n.combat.conditions.some(c=>disables.has(c.toLowerCase())));
export function validateNpcCombat(id,n){
 const spec=profile(id),c=n.combat;
 check(spec&&c&&Object.keys(c).sort().join(',')==='conditions,hp,maxHp,resources'&&c.maxHp===spec.hp&&Number.isInteger(c.hp)&&c.hp>=0&&c.hp<=c.maxHp&&(!n.dead||c.hp===0),'Invalid NPC combat health');
 check(Array.isArray(c.conditions)&&c.conditions.every(x=>typeof x==='string'&&x.trim())&&new Set(c.conditions).size===c.conditions.length,'Invalid NPC combat conditions');
 check(c.resources&&Object.keys(c.resources).sort().join(',')===Object.keys(spec.pools).sort().join(',')&&Object.entries(spec.pools).every(([key,max])=>Number.isInteger(c.resources[key])&&c.resources[key]>=0&&c.resources[key]<=max),'Invalid NPC finite resources');
}
export function initializeNpcCombat(id,n,o){
 const spec=profile(id);
 check(spec&&!Object.hasOwn(n,'combat'),'Known NPC may be initialized only once per loop');
 n.combat={hp:o.hp,maxHp:spec.hp,conditions:structuredClone(o.conditions),resources:structuredClone(o.resources)};
 validateNpcCombat(id,n);
}
export function invalidateCombatReadiness(n){if(n.support&&!npcCombatAble(n))n.support.ready=false}
export function npcActionUsed(s,id,kind='action'){
 for(let i=s.log.length-1;i>=0&&s.log[i].clock===s.clock;i--){
  const l=s.log[i];
  if(l.actor===id&&(l.type==='npc-combat-action'&&l.kind===kind||kind==='action'&&l.type==='action-scheduled'&&l.action==='control-work'))return true;
 }
 return false;
}
export function recordNpcCombatAction(s,a){
 check(s.status==='active'&&a?.dmApproved===true&&a.expectedRevision===s.revision&&!s.decisions.length&&typeof a.evidence==='string'&&a.evidence.trim()&&a.npcAction===true,'Current DM approval of actual NPC action required');
 const n=Object.hasOwn(s.world.npcs??{},a.actor)?s.world.npcs[a.actor]:null,w=n?.support,spec=profile(a.actor);
 check(!inTransit(s,a.actor)&&n?.combat&&!s.world.pcs.some(p=>p.id===a.actor)&&npcCombatAble(n)&&w&&w.location===n.location&&a.location===n.location&&['access','authority','consent','coverage','ready'].every(k=>w[k]===true),'Actual ready qualified NPC at assigned location required');
 check(['protect','escort','operator','advise'].includes(w.role),'NPC role does not authorize this support action');
 const ability=spec&&Object.hasOwn(spec.actions,a.ability)?spec.actions[a.ability]:null;
 check(ability,'Unsupported selected NPC ability');
 const [kind,pool]=ability;
 // Ordinary protective actions and offensive spell use require protective scope.
 if(['guard','readOpening','flameStrike'].includes(a.ability))check(['protect','escort'].includes(w.role),'Protective assignment required');
 check(!npcActionUsed(s,a.actor,kind)&&(kind!=='action'||!s.pending.some(p=>p.actor===a.actor)),'NPC already spent this action category in the current interval');
 if(pool)check(n.combat.resources[pool]>0,'NPC finite resource exhausted');
 if(pool)n.combat.resources[pool]--;
 s.log.push({clock:s.clock,type:'npc-combat-action',actor:a.actor,ability:a.ability,kind,pool:pool??null,location:a.location,evidence:a.evidence});
 s.revision++;return s;
}
