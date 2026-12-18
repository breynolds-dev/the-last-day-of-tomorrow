import {validateTravel} from "./travel.mjs";
import {validateKevinFeed} from "./kevin-feed.mjs";
import {createHash} from 'node:crypto';
import {readFileSync,writeFileSync,renameSync,unlinkSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {freeze,validateWorld} from './world.mjs';
import {validateControlWork} from "./control-work.mjs";
import {assertEnergy,seconds} from './state.mjs';
const hash=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
export function validateSave(s,ctx,reg){
 if(s.version!==1||!Number.isSafeInteger(s.revision)||s.revision<0||!Number.isSafeInteger(s.loop)||s.loop<1)throw Error('Invalid state header');
 if(!['active','reset-required','victory'].includes(s.status)||!Number.isInteger(s.clock)||s.clock%6||s.clock<seconds(ctx.config.clock.start)||![seconds(ctx.config.clock.deadline),seconds(ctx.config.clock.extendedDeadline)].includes(s.deadline)||s.clock>s.deadline)throw Error('Invalid clock/status');
 validateWorld(s.baseline,reg);validateWorld(s.world,reg);assertEnergy(s);
 if(Object.values(s.baseline.npcs).some(n=>Object.hasOwn(n,"support")||Object.hasOwn(n,"combat")))throw Error("Support or combat snapshot cannot be granted in morning baseline");
 if(s.world.pcs.map(p=>p.id).join('|')!==s.baseline.pcs.map(p=>p.id).join('|'))throw Error('Changed PC roster');
 if(!Array.isArray(s.world.flags)||s.world.flags.some(f=>!ctx.allowedFlags.includes(f)))throw Error('Invalid flags');
 if(!Array.isArray(s.persistent?.facts)||s.persistent.facts.some(f=>!reg.facts.includes(f)))throw Error('Unknown fact');
 if(!Array.isArray(s.pending)||new Set(s.pending.map(a=>a.actor)).size!==s.pending.length||s.pending.some(a=>a.end<=s.clock||a.end%6||!(a.type==="control-work"&&a.operatorKind==="npc"?a.npcAction===true&&Object.hasOwn(s.world.npcs,a.actor)&&!s.world.npcs[a.actor].dead&&!s.world.pcs.some(p=>p.id===a.actor):s.world.pcs.some(p=>p.id===a.actor&&!p.dead))))throw Error('Invalid pending queue');
 validateTravel(s);
 validateControlWork(s,ctx);
 validateKevinFeed(s);
 if(!Array.isArray(s.eventsDone)||new Set(s.eventsDone).size!==s.eventsDone.length||s.eventsDone.some(id=>!ctx.events.some(e=>e.id===id&&seconds(e.time)<=s.clock)))throw Error('Invalid event history');
 if(!Array.isArray(s.decisions)||s.decisions.some(d=>!s.eventsDone.includes(d.id)||d.clock!==s.clock))throw Error('Invalid event decisions');
 if(!Array.isArray(s.log)||!Array.isArray(s.history))throw Error('Missing logs');
 for(const spec of ctx.config.sinks){const key={return:'returned',contain:'contained',kevin:'consumed',disperse:'dispersed'}[spec.id],cap=s.sinkCapacity[spec.id];if(!Number.isInteger(cap)||cap< s.energy[key]||cap>spec.capacity*10||typeof s.sinkEnabled[spec.id]!=='boolean')throw Error('Invalid sink capacity');}
 if(s.energy.transfer!==null&&!ctx.config.sinks.some(x=>x.id===s.energy.transfer))throw Error('Invalid outlet');
 if(s.status==='victory'&&(!s.energy.safeguardDisengaged||s.energy.sourceConnected||s.energy.stored!==0||!s.durable))throw Error('Invalid victory');
 if(s.status!=='victory'&&s.energy.safeguardDisengaged)throw Error('Invalid release');
 if(s.status==='active'&&(s.clock>=s.deadline||s.world.pcs.every(p=>p.dead)||s.energy.stored>ctx.config.thresholds.hardCapacity*10))throw Error('Invalid active state');
 return true;
}
export function encodeSave(s,ctx,reg){validateSave(s,ctx,reg);const state=JSON.parse(JSON.stringify(s));return JSON.stringify({format:'everwick-save-v1',campaignHash:hash({ctx,reg}),baselineHash:hash(state.baseline),stateHash:hash(state),state},null,2)+'\n'}
export function decodeSave(raw,ctx,reg){const e=JSON.parse(raw);if(e.format!=='everwick-save-v1'||e.campaignHash!==hash({ctx,reg})||e.baselineHash!==hash(e.state.baseline)||e.stateHash!==hash(e.state))throw Error('Save integrity or campaign version mismatch');validateSave(e.state,ctx,reg);freeze(e.state.baseline);return e.state}
export function saveFile(path,s,ctx,reg){const content=encodeSave(s,ctx,reg),temp=path+'.'+randomUUID()+'.tmp';try{writeFileSync(temp,content,{flag:'wx',mode:0o600});renameSync(temp,path)}finally{try{unlinkSync(temp)}catch{}}}
export function loadFile(path,ctx,reg){return decodeSave(readFileSync(path,'utf8'),ctx,reg)}
