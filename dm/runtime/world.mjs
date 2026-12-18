import {initializeNpcCombat,validateNpcCombat,invalidateCombatReadiness,npcCombatAble} from "./npc-combat.mjs";
import {closeKevinWindow} from "./kevin-feed.mjs";
import {validateSupportRecord} from "./support.mjs";
import {inTransit} from "./travel.mjs";
import {cancelUnavailableWork,emptyControlWork} from "./control-work.mjs";
function clone(x){return JSON.parse(JSON.stringify(x))}

function requireThat(ok,msg){if(!ok)throw Error(msg)}

export function freeze(x){if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.freeze(x);for(const v of Object.values(x))freeze(v)}return x}

export function registry({placements,npcs,locations,facts}){return {items:placements.map(p=>({id:p.itemId||p.artifactId||p.id,location:p.location})),npcs:npcs.map(n=>({id:n.id,location:n.initial})),locations:locations.map(l=>l.id),facts:facts.map(f=>f.id)}}

export function initializeWorld(pcs,reg,{itemStates={},npcStates={}}={}){
 const world={pcs:clone(pcs),flags:["seal-intact"],npcs:{},items:{}};
 for(const n of reg.npcs)world.npcs[n.id]={location:n.location,dead:false,override:false,...clone(npcStates[n.id]||{})};
 // Placement is not proof of current existence, charges or availability.
 for(const i of reg.items)world.items[i.id]={status:"unverified",holder:null,location:i.location,charges:null,maxCharges:null,...clone(itemStates[i.id]||{})};
 for(const p of world.pcs){p.location??="LOC-IN-02";p.resources??={};p.conditions??=[];p.effects??=[]}
 validateWorld(world,reg);return world
}

export function validateWorld(w,reg){
 requireThat(w&&Array.isArray(w.pcs)&&w.pcs.length>=3&&w.pcs.length<=6,"Expected 3–6 PCs");
 const ids=w.pcs.map(p=>p.id);requireThat(ids.every(i=>typeof i==="string"&&i.length>0)&&new Set(ids).size===ids.length,"Duplicate or invalid PC ID");
 const loc=x=>reg.locations.includes(x),int=x=>Number.isSafeInteger(x);
 for(const p of w.pcs){requireThat(loc(p.location)&&int(p.hp)&&int(p.maxHp)&&p.maxHp>0&&p.hp>=0&&p.hp<=p.maxHp&&typeof p.dead==="boolean"&&(!p.dead||p.hp===0),"Invalid PC "+p.id);requireThat(p.resources&&typeof p.resources==="object"&&!Array.isArray(p.resources),"Missing resources");for(const [k,v] of Object.entries(p.resources))requireThat(v&&int(v.current)&&int(v.max)&&v.current>=0&&v.current<=v.max,"Invalid resource "+k);requireThat(Array.isArray(p.conditions)&&p.conditions.every(c=>typeof c==="string")&&new Set(p.conditions).size===p.conditions.length,"Invalid conditions");requireThat(Array.isArray(p.effects)&&p.effects.every(e=>e&&typeof e.id==="string"&&(e.expiresAt===null||int(e.expiresAt)&&e.expiresAt>=0))&&new Set(p.effects.map(e=>e.id)).size===p.effects.length,"Invalid effects")}
 requireThat(w.npcs&&Object.keys(w.npcs).length===reg.npcs.length&&w.items&&Object.keys(w.items).length===reg.items.length,"Incomplete registries");
 for(const n of reg.npcs){const v=w.npcs[n.id];requireThat(v&&loc(v.location)&&typeof v.dead==="boolean"&&typeof v.override==="boolean","Invalid NPC "+n.id);if(Object.hasOwn(v,"support"))validateSupportRecord(n.id,v.support,reg.locations);if(Object.hasOwn(v,"combat")){validateNpcCombat(n.id,v);requireThat(!v.support?.ready||npcCombatAble(v),"Unavailable NPC cannot be ready")}}
 for(const i of reg.items){const v=w.items[i.id];requireThat(v&&["unverified","available","held","consumed","destroyed"].includes(v.status),"Invalid item "+i.id);requireThat(v.status==="held"?[...ids,...reg.npcs.map(n=>n.id)].includes(v.holder)&&v.location===null:v.holder===null&&(v.status==="available"||v.status==="unverified"?loc(v.location):v.location===null),"Invalid custody "+i.id);requireThat(v.charges===null?v.maxCharges===null:int(v.charges)&&int(v.maxCharges)&&v.charges>=0&&v.charges<=v.maxCharges,"Invalid charges "+i.id)}
 return true
}

export function applyWorldTransaction(s,tx,reg){
 requireThat(s.status==="active","Loop not active");
 requireThat(tx&&tx.dmApproved===true&&typeof tx.evidence==="string"&&tx.evidence.trim(),"DM approval and evidence required");
 requireThat(tx.expectedRevision===s.revision,"Stale revision");
 requireThat(Array.isArray(tx.operations)&&tx.operations.length>0,"Operations required");
 const next=clone(s),w=next.world,pc=id=>{const p=w.pcs.find(p=>p.id===id);requireThat(p,"Unknown PC "+id);return p},npc=id=>{requireThat(Object.hasOwn(w.npcs,id),"Unknown NPC "+id);return w.npcs[id]},item=id=>{requireThat(Object.hasOwn(w.items,id),"Unknown item "+id);return w.items[id]},location=id=>requireThat(reg.locations.includes(id),"Unknown location "+id);
 for(const o of tx.operations){
 switch(o.type){
 case "pc-health":{const p=pc(o.id);p.hp=o.hp;p.dead=o.dead;break}
 case "pc-move":{const p=pc(o.id);requireThat(!p.dead&&!inTransit(next,o.id),"Dead PC or active traveler cannot move directly");location(o.location);p.location=o.location;break}
 case "npc-state":{const n=npc(o.id);requireThat(!inTransit(next,o.id)||n.location===o.location,"Active traveler cannot move directly");location(o.location);requireThat(typeof o.dead==="boolean"&&typeof o.override==="boolean","NPC state must be explicit");if(n.support&&(n.location!==o.location||n.dead!==o.dead))n.support.ready=false;if(n.combat){requireThat(!n.dead||o.dead,"Tracked NPC restoration requires explicit health outcome");if(o.dead)n.combat.hp=0}Object.assign(n,{location:o.location,dead:o.dead,override:o.override});invalidateCombatReadiness(n);break}
 case "npc-combat-init":{const n=npc(o.id);initializeNpcCombat(o.id,n,o);invalidateCombatReadiness(n);break}
 case "npc-health":{const n=npc(o.id);requireThat(n.combat&&typeof o.dead==="boolean","Tracked NPC health and death required");if(n.support&&n.dead!==o.dead)n.support.ready=false;n.combat.hp=o.hp;n.dead=o.dead;invalidateCombatReadiness(n);break}
 case "npc-resource-spent":{const n=npc(o.id);requireThat(n.combat&&Object.hasOwn(n.combat.resources,o.key)&&Number.isInteger(o.count)&&o.count>0,"Recorded actual finite NPC expenditure required");n.combat.resources[o.key]-=o.count;break}
 case "npc-conditions":{const n=npc(o.id);requireThat(n.combat&&Array.isArray(o.values),"Tracked NPC conditions required");n.combat.conditions=clone(o.values);invalidateCombatReadiness(n);break}
 case "resource":{const p=pc(o.id);requireThat(Object.hasOwn(p.resources,o.key)&&Number.isSafeInteger(o.delta),"Unknown resource or invalid delta");p.resources[o.key].current+=o.delta;break}
 case "conditions":{pc(o.id).conditions=clone(o.values);break}
 case "effect-add":{const p=pc(o.id);requireThat(!p.effects.some(e=>e.id===o.effect.id),"Duplicate effect");requireThat(o.effect.expiresAt===null||o.effect.expiresAt>next.clock,"Already expired");p.effects.push(clone(o.effect));break}
 case "effect-remove":{const p=pc(o.id);requireThat(p.effects.some(e=>e.id===o.effectId),"Unknown effect");p.effects=p.effects.filter(e=>e.id!==o.effectId);break}
 case "item-verify":{const v=item(o.id);requireThat(v.status==="unverified","Item already verified");requireThat(["available","held","consumed","destroyed"].includes(o.status),"Invalid verified status");Object.assign(v,{status:o.status,holder:o.holder??null,location:o.location??null,charges:o.charges??null,maxCharges:o.maxCharges??null});break}
 case "item-transfer":{const v=item(o.id);requireThat(["available","held"].includes(v.status)&&v.holder===(o.fromHolder??null)&&v.location===(o.fromLocation??null),"Custody changed or item unavailable");requireThat(["held","available"].includes(o.status),"Invalid transfer");Object.assign(v,{status:o.status,holder:o.holder??null,location:o.location??null});break}
 case "item-charge":{const v=item(o.id);requireThat(v.status==="held"&&v.holder===o.holder&&v.charges!==null&&Number.isSafeInteger(o.delta),"Invalid charge operation");v.charges+=o.delta;break}
 case "item-retire":{const v=item(o.id);requireThat(["available","held"].includes(v.status)&&v.holder===(o.fromHolder??null)&&v.location===(o.fromLocation??null)&&["consumed","destroyed"].includes(o.status),"Invalid retirement");Object.assign(v,{status:o.status,holder:null,location:null});break}
 case "fact":{requireThat(reg.facts.includes(o.id),"Unknown fact");if(!next.persistent.facts.includes(o.id))next.persistent.facts.push(o.id);break}
 default:throw Error("Unsupported operation "+o.type);
 }
 }
 validateWorld(w,reg);
 cancelUnavailableWork(next);next.pending=next.pending.filter(a=>!w.pcs.find(p=>p.id===a.actor)?.dead);
 if(w.pcs.every(p=>p.dead)){next.status="reset-required";next.resetReason="total-party-death";next.pending=[];next.controlWork=emptyControlWork();closeKevinWindow(next,"total-party-death")}
 next.log.push({clock:next.clock,type:"world-transaction",evidence:tx.evidence,operations:clone(tx.operations)});
 next.revision++;
 // Baseline remains the original frozen object; replace only after full validation.
 next.baseline=freeze(s.baseline);Object.assign(s,next);return s
}

export function expireEffects(s){for(const p of s.world.pcs){const expired=p.effects.filter(e=>e.expiresAt!==null&&e.expiresAt<=s.clock);if(expired.length){p.effects=p.effects.filter(e=>!expired.includes(e));s.log.push({clock:s.clock,type:"effects-expired",actor:p.id,effects:expired.map(e=>e.id)})}}return s}
