import {inTransit,contactPending} from "./travel.mjs";
function check(ok,msg){if(!ok)throw Error(msg)}

function clone(x){return JSON.parse(JSON.stringify(x))}

function same(a,b){return JSON.stringify(a)===JSON.stringify(b)}

export function validateRecipe(r,reg){
 check(r&&typeof r.id==="string"&&/^CP-[A-Z0-9-]+$/.test(r.id)&&Number.isSafeInteger(r.version)&&r.version>0,"Invalid recipe ID/version");
 check(typeof r.name==="string"&&r.name.trim()&&typeof r.baselineVersion==="string"&&r.baselineVersion.trim(),"Name and baseline version required");
 check(r.demonstration&&Number.isSafeInteger(r.demonstration.loop)&&r.demonstration.loop>0&&typeof r.demonstration.evidence==="string"&&r.demonstration.evidence.trim()&&r.demonstration.dmApproved===true,"Actual demonstration or established deterministic method required");
 check(Array.isArray(r.batches)&&r.batches.length>0,"Missing batches");
 const ids=new Set();
 for(const b of r.batches){
 check(Array.isArray(b.steps)&&b.steps.length>0,"Empty batch");
 const actors=new Set(),locks=new Set();
 for(const a of b.steps){
 check(typeof a.id==="string"&&a.id&&!ids.has(a.id),"Duplicate step");ids.add(a.id);
 check(typeof a.actor==="string"&&!actors.has(a.actor),"Actor overlaps within batch");actors.add(a.actor);
 check(typeof a.ref==="string"&&a.ref.trim()&&typeof a.description==="string"&&a.description.trim(),"Canonical reference and description required");
 check(["deterministic","manual"].includes(a.mode),"Unknown replay mode");
 check(Number.isSafeInteger(a.seconds)&&a.seconds>0&&a.seconds%6===0,"Invalid duration");
 check(reg.locations.includes(a.location),"Invalid starting location");
 check(Array.isArray(a.requires)&&Array.isArray(a.operations)&&Array.isArray(a.locks),"Explicit prerequisites, operations and locks required");
 for(const l of a.locks){check(typeof l==="string"&&l&&!locks.has(l),"Shared resource conflict "+l);locks.add(l)}
 for(const p of a.requires){
 check(["fact","flag","npc","item","resource","condition-absent","effect","time-window","event-done"].includes(p.type),"Unknown prerequisite");
 if(p.type==="fact")check(reg.facts.includes(p.id),"Unknown fact");
 if(p.type==="npc")check(reg.npcs.some(n=>n.id===p.id)&&reg.locations.includes(p.location),"Unknown NPC/location");
 if(p.type==="item")check(reg.items.some(i=>i.id===p.id)&&["held","available"].includes(p.status),"Unknown item/status");
 if(p.type==="resource")check(typeof p.key==="string"&&Number.isSafeInteger(p.minimum)&&p.minimum>=0,"Invalid resource minimum");
 if(p.type==="time-window")check(Number.isInteger(p.from)&&Number.isInteger(p.until)&&p.from<=p.until,"Invalid window");
 }
 for(const o of a.operations){
 // Only deterministic, explicit costs and transfers. No healing, resurrection, recharge, verification, arbitrary flags or knowledge grants.
 check(["resource","item-charge","item-transfer","item-retire","pc-move"].includes(o.type),"Operation requires manual adjudication");
 if(o.type==="resource"){check(o.id===a.actor&&Number.isSafeInteger(o.delta)&&o.delta<0&&a.locks.includes("resource:"+o.id+":"+o.key),"Invalid resource cost or missing lock")}
 if(o.type==="pc-move"){check(o.id===a.actor&&reg.locations.includes(o.location),"Invalid movement")}
 if(o.type.startsWith("item-")){check(reg.items.some(i=>i.id===o.id)&&a.locks.includes("item:"+o.id),"Missing item lock");if(o.type==="item-charge")check(o.holder===a.actor&&Number.isSafeInteger(o.delta)&&o.delta<0,"Invalid item cost");}
 }
 if(a.mode==="manual")check(a.operations.length===0,"Manual step cannot preapply result");
 }
 }
 return true
}

function unmet(s,a){
 const pc=s.world.pcs.find(p=>p.id===a.actor);
 if(!pc||inTransit(s,pc.id)||pc.dead||pc.hp===0||pc.location!==a.location)return "Actor unavailable or wrong location";
 if(s.pending.some(p=>p.actor===a.actor))return "Actor occupied";
 for(const p of a.requires){
 let ok=false;
 switch(p.type){
 case "fact":ok=s.persistent.facts.includes(p.id);break;
 case "flag":ok=s.world.flags.includes(p.id)===(p.present!==false);break;
 case "npc":{const n=s.world.npcs[p.id];ok=!!n&&!inTransit(s,p.id)&&!n.dead&&n.location===p.location;break}
 case "item":{const i=s.world.items[p.id];ok=!!i&&i.status===p.status&&i.holder===(p.holder??null)&&i.location===(p.location??null)&&(p.minimumCharges===undefined||i.charges!==null&&i.charges>=p.minimumCharges);break}
 case "resource":ok=(pc.resources[p.key]?.current??-1)>=p.minimum;break;
 case "condition-absent":ok=!pc.conditions.includes(p.id);break;
 case "effect":ok=pc.effects.some(e=>e.id===p.id&&(e.expiresAt===null||e.expiresAt>=s.clock+a.seconds));break;
 case "time-window":ok=s.clock>=p.from&&s.clock+a.seconds<=p.until;break;
 case "event-done":ok=s.eventsDone.includes(p.id);break;
 }
 if(!ok)return "Unmet "+p.type+" "+(p.id??p.key??"window");
 }
 return null
}

export function recordRecipe(s,r,reg,baselineVersion){
 validateRecipe(r,reg);check(r.baselineVersion===baselineVersion,"Baseline version mismatch");
 check(s.status==="active"&&r.demonstration.loop<=s.loop,"Invalid demonstration loop");
 check(!s.persistent.recipes.some(x=>x.id===r.id&&x.version===r.version),"Recipe version exists");
 if(r.parent){check(s.persistent.recipes.some(x=>x.id===r.parent.id&&x.version===r.parent.version),"Unknown parent")}
 s.persistent.recipes.push(clone(r));s.revision++;return s
}

export function beginReplay(s,r,reg,baselineVersion,morning){
 validateRecipe(r,reg);check(s.persistent.recipes.some(x=>same(x,r)),"Recipe not recorded");
 check(r.baselineVersion===baselineVersion,"Baseline version mismatch");check(s.status==="active"&&s.clock===morning&&!s.pending.length,"Replay begins at actual morning only");
 check(!s.log.some(l=>l.type==="checkpoint-start"),"Only one checkpoint replay per loop");
 const cursor={id:r.id,version:r.version,loop:s.loop,batch:0,status:"ready",expectedRevision:s.revision+1,baselineVersion};
 s.log.push({clock:s.clock,type:"checkpoint-start",recipe:r.id,version:r.version});s.revision++;return cursor
}

export function planBatch(s,r,c,reg){
 validateRecipe(r,reg);
 if(c.status!=="ready"||s.loop!==c.loop||r.id!==c.id||r.version!==c.version||s.revision!==c.expectedRevision)return {status:"stopped",reason:"Cursor or revision mismatch"};
 if(s.status!=="active")return {status:"stopped",reason:"Loop inactive"};
 if(s.decisions.length||contactPending(s))return {status:"paused",reason:"Resolve actual event or corridor notices"};
 if(c.batch>=r.batches.length)return {status:"complete"};
 const b=r.batches[c.batch];
 for(const a of b.steps){const reason=unmet(s,a);if(reason)return {status:"stopped",step:a.id,reason};if(a.mode==="manual")return {status:"manual",step:a.id,reason:"Resolve actual check or contextual action"}}
 return {status:"planned",batch:c.batch,start:s.clock,end:s.clock+Math.max(...b.steps.map(a=>a.seconds)),steps:clone(b.steps)};
}

export function replayBatch(s,r,c,ctx,reg,api,approval){
 const plan=planBatch(s,r,c,reg);if(plan.status!=="planned")return plan;
 if(approval?.dmApproved!==true||approval.expectedRevision!==s.revision||approval.batch!==c.batch||typeof approval.evidence!=="string"||!approval.evidence.trim())return {status:"manual",reason:"Current DM approval of actual access, timing and deterministic method required"};
 const boundary=ctx.events.some(e=>{const t=api.seconds(e.time);return t>s.clock&&t<=plan.end&&!s.eventsDone.includes(e.id)})||plan.end>=s.deadline||s.world.pcs.some(p=>p.effects.some(e=>e.expiresAt!==null&&e.expiresAt<=plan.end));
 if(boundary||s.pending.length)return {status:"manual",reason:"Event, expiry, deadline or pending action intersects batch; resolve manually"};
 const scratch=clone(s);
 try{
 // Preflight all operations on a scratch state with actual completion times.
 for(const end of [...new Set(plan.steps.map(a=>plan.start+a.seconds))].sort((a,b)=>a-b)){
 api.advance(scratch,end,ctx);
 check(scratch.status==="active"&&scratch.clock===end&&!scratch.decisions.length&&!contactPending(scratch),"Runtime stopped before completion");
 const due=plan.steps.filter(a=>plan.start+a.seconds===end);
 const ops=due.flatMap(a=>a.operations);
 if(ops.length)api.applyWorldTransaction(scratch,{expectedRevision:scratch.revision,dmApproved:true,evidence:approval.evidence,operations:ops},reg);
 scratch.log.push({clock:end,type:"checkpoint-completion",recipe:r.id,steps:due.map(a=>a.id),refs:due.map(a=>a.ref)});
 }
 check(scratch.clock===plan.end,"Wrong completion time");
 }catch(e){return {status:"stopped",reason:String(e.message||e)}}
 scratch.baseline=s.baseline;scratch.revision++;Object.assign(s,scratch);c.batch++;c.expectedRevision=s.revision;if(c.batch===r.batches.length)c.status="complete";
 return {status:c.status==="complete"?"complete":"advanced",batch:c.batch,clock:s.clock};
}

export function resumeAfterManual(s,r,c,reg,confirmation){
 validateRecipe(r,reg);
 check(c.status==="ready"&&s.status==="active"&&s.loop===c.loop&&r.id===c.id&&r.version===c.version&&c.batch<r.batches.length,"Invalid cursor");
 check(confirmation?.dmApproved===true&&confirmation.expectedRevision===s.revision&&confirmation.batch===c.batch&&typeof confirmation.evidence==="string"&&confirmation.evidence.trim(),"Actual manual resolution required");
 // Manual completion only advances cursor; it never applies recorded results.
 check(confirmation.completed===true&&s.revision>c.expectedRevision,"Record actual action(s) and outcomes first");
 check(!s.pending.length&&!s.decisions.length&&!contactPending(s),"Outstanding actions, events or corridor contacts");
 s.log.push({clock:s.clock,type:"checkpoint-manual-completion",recipe:r.id,batch:c.batch,evidence:confirmation.evidence});s.revision++;c.batch++;c.expectedRevision=s.revision;if(c.batch===r.batches.length)c.status="complete";return c
}

export function stopReplay(c,reason){c.status="stopped";c.reason=String(reason);return c}
