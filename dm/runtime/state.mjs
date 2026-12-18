import {freshContainment,fillContainment,containmentUnsafe,validateContainment,reduceContainment,changeContainment} from "./containment.mjs";
import {inTransit,advanceTravel,reconcileTravel,recordTravel,contactPending} from "./travel.mjs";
import {npcActionUsed,recordNpcCombatAction} from "./npc-combat.mjs";
import {recordKevinFeed,reconcileKevinFeed,kevinSetupAvailable,selectKevinFeed,consumeKevinCredit,recordKevinSample,emptyKevinSample,closeKevinWindow} from "./kevin-feed.mjs";
import {recordNpcSupport} from "./support.mjs";
import {freeze, expireEffects,applyWorldTransaction} from "./world.mjs";
import {emptyControlWork,controlAction,ableOperator,availableOperator,cancelUnavailableWork,describeWork,incrementalOperatorAvailable} from "./control-work.mjs";

export function seconds(hhmm){if(!/^\d\d:\d\d$/.test(hhmm))throw Error("Invalid time");const [h,m]=hhmm.split(":").map(Number);if(h>23||m>59)throw Error("Invalid time");return h*3600+m*60}

function copy(x){return JSON.parse(JSON.stringify(x))}

function check(ok,message){if(!ok)throw Error(message)}

export function createRuntime({config,events,allowedFlags,baseline,persistent={}}){
 check(Array.isArray(allowedFlags)&&Array.isArray(events),"Missing campaign configuration");
 check(baseline&&Array.isArray(baseline.pcs)&&baseline.pcs.length>=3&&baseline.pcs.length<=6,"Provide 3–6 actual PC records");
 check(new Set(baseline.pcs.map(p=>p.id)).size===baseline.pcs.length&&baseline.pcs.every(p=>typeof p.id==="string"&&p.id&&Number.isInteger(p.hp)&&Number.isInteger(p.maxHp)&&p.hp>=0&&p.hp<=p.maxHp&&typeof p.dead==="boolean"&&(!p.dead||p.hp===0)),"Invalid PC baseline");
 const initialFlags=baseline.flags??["seal-intact"];
 check(initialFlags.every(f=>allowedFlags.includes(f)&&!["victory","deadline-extended","ritual-stopped","energy-safe"].includes(f)),"Invalid morning flags");
 check(!Object.values(baseline.npcs??{}).some(n=>Object.hasOwn(n,"support")||Object.hasOwn(n,"combat")),"Support and combat snapshots must be recorded in actual loop, not morning baseline");
 const morning=copy({...baseline,flags:[...new Set(initialFlags)]});
 const durable=copy({facts:[],notes:[],mastery:{},gifts:{},permanentLevels:{},recipes:[],...persistent});
 const s={version:1,loop:1,clock:seconds(config.clock.start),deadline:seconds(config.clock.deadline),baseline:freeze(morning),world:copy(morning),persistent:durable,energy:copy(config.initial),sinkCapacity:Object.fromEntries(config.sinks.map(x=>[x.id,x.capacity*10])),sinkEnabled:Object.fromEntries(config.sinks.map(x=>[x.id,true])),durable:true,baysOpen:true,eventsDone:[],pending:[],travel:{},controlWork:emptyControlWork(),kevinFeed:null,kevinSample:emptyKevinSample(),decisions:[],log:[],history:[],status:"active",revision:0};
 s.energy.transfer=null;s.containment=freshContainment();
 processBoundary(s,{config,events,allowedFlags});
 return s
}

function flag(s,name,value){const f=new Set(s.world.flags);value?f.add(name):f.delete(name);s.world.flags=[...f].sort()}

function log(s,type,details={}){s.log.push({clock:s.clock,type,...copy(details)})}

export function safe(s){return !s.energy.sourceConnected&&s.energy.stored===0&&s.durable&&!containmentUnsafe(s)}

function synchronize(s){flag(s,"ritual-stopped",!s.energy.sourceConnected);flag(s,"energy-safe",safe(s));flag(s,"victory",s.status==="victory")}

export function assertEnergy(s){
 const e=s.energy;for(const k of ["drawn","stored","returned","contained","consumed","dispersed"])check(Number.isInteger(e[k])&&e[k]>=0,"Invalid energy "+k);
 check(e.drawn===e.stored+e.returned+e.contained+e.consumed+e.dispersed,"Energy conservation violated");validateContainment(s)
}

function flow(s,config){
 const e=s.energy;if(s.status!=="active")return;
 reconcileKevinFeed(s);
 const sampleCredit=consumeKevinCredit(s);
 const band=config.flow.find(b=>s.clock>=seconds(b.from)&&s.clock<seconds(b.until));
 const incoming=e.sourceConnected?(band?.perMinute??0):0;e.stored+=incoming;e.drawn+=incoming;
 if(e.transfer&&s.sinkEnabled[e.transfer]){
 const spec=config.sinks.find(x=>x.id===e.transfer),key={return:"returned",contain:"contained",kevin:"consumed",disperse:"dispersed"}[spec.id];
 const n=Math.min(e.stored,spec.perMinute-(spec.id==="kevin"?sampleCredit:0),Math.max(0,s.sinkCapacity[spec.id]-e[key]));if(spec.id==="contain")fillContainment(s,n);e[key]+=n;e.stored-=n;
 if(e[key]>=s.sinkCapacity[spec.id])e.transfer=null;
 }
 assertEnergy(s)
}

function requestReset(s,reason){s.status="reset-required";s.resetReason=reason;log(s,"reset-required",{reason});s.pending=[];s.controlWork=emptyControlWork();closeKevinWindow(s,reason)}

function applyCompletion(s,a,ctx){
 const {config,allowedFlags}=ctx;
 const pc=s.world.pcs.find(p=>p.id===a.actor);
 if(a.type!=="control-work"&&(!pc||pc.dead)){log(s,"action-invalidated",{id:a.id,reason:"actor unavailable"});return}
 if(a.type==="control-work"){
  const d=describeWork(s,a,ctx);
  if(!incrementalOperatorAvailable(s,a,a.location)||d.done!==a.expectedDone){log(s,"control-interrupted",{id:a.id,reason:"work invalidated"});return}
  s.controlWork??=emptyControlWork();
  const done=d.done+1;
  if(a.operation==="source-off"){
   if(done===d.required){s.energy.sourceConnected=false;s.controlWork.primary=s.controlWork.fallback=0}
   else s.controlWork[a.control]=done;
  }else{
   if(done===d.required){if(a.sink==="kevin")selectKevinFeed(s,a);else s.energy.transfer=a.sink;s.controlWork.outlet=null}
   else s.controlWork.outlet={sink:a.sink,done};
  }
  log(s,"control-work-complete",{id:a.id,actor:a.actor,operation:a.operation,control:a.control,sink:a.sink,done,required:d.required});synchronize(s);return;
 }
 if(a.type==="source-off"){s.energy.sourceConnected=false;s.controlWork??=emptyControlWork();s.controlWork.primary=s.controlWork.fallback=0;}
 else if(a.type==="source-on"){s.energy.sourceConnected=true;s.controlWork??=emptyControlWork();s.controlWork.primary=s.controlWork.fallback=0;}
 else if(a.type==="outlet"){if(!s.sinkEnabled[a.sink]){log(s,"action-invalidated",{id:a.id,reason:"outlet unavailable"});return}if(a.sink==="kevin")selectKevinFeed(s,a);else s.energy.transfer=a.sink;s.controlWork??=emptyControlWork();s.controlWork.outlet=null;}
 else if(a.type==="stop-outlet"){s.energy.transfer=null;}
 else if(a.type==="extension"){if(s.world.flags.includes("deadline-extended")||s.clock>=s.deadline){log(s,"action-invalidated",{id:a.id,reason:"extension unavailable"});return}flag(s,"deadline-extended",true);s.deadline=seconds(config.clock.extendedDeadline);}
 else if(a.type==="release"){if(!safe(s)){log(s,"action-invalidated",{id:a.id,reason:"unsafe ledger"});return}s.status="victory";s.energy.safeguardDisengaged=true;s.pending=[];s.controlWork=emptyControlWork();log(s,"victory");}
 else if(a.type==="flags"){for(const f of a.set??[])flag(s,f,true);for(const f of a.clear??[])flag(s,f,false);}
 else if(a.type==="note"){/* completed externally adjudicated task; log only */}
 synchronize(s);log(s,"action-complete",{id:a.id,action:a.type,evidence:a.evidence})
}

function processBoundary(s,ctx){
 if(s.status!=="active")return;
 if(s.energy.stored>ctx.config.thresholds.hardCapacity*10){requestReset(s,"hard-capacity");return}
 cancelUnavailableWork(s);
 const due=s.pending.filter(a=>a.end===s.clock);s.pending=s.pending.filter(a=>a.end!==s.clock);
 for(const a of due){if(s.status!=="active")break;applyCompletion(s,a,ctx)}
 if(s.status!=="active")return;
 for(const e of ctx.events.filter(e=>seconds(e.time)===s.clock&&!s.eventsDone.includes(e.id))){
 const pass=e.guard.all.every(f=>s.world.flags.includes(f))&&e.guard.none.every(f=>!s.world.flags.includes(f));
 const outcome=pass?e.onTrue:e.onFalse;
 s.eventsDone.push(e.id);
 if(pass){for(const f of outcome.set??[])flag(s,f,true);for(const f of outcome.clear??[])flag(s,f,false)}
 if(e.id==="EVT-63"&&pass&&s.energy.sourceConnected&&s.energy.stored>=ctx.config.thresholds.overloadAt1715*10&&s.baysOpen)s.energy.overloadReleased=true;
 // Text outcomes are notices for the DM, never automatic damage, movement, or inventory edits.
 log(s,"event",{id:e.id,guardPassed:pass,outcome:outcome.outcome});
 if(pass&&!["EVT-12","EVT-13","EVT-15","EVT-67"].includes(e.id))s.decisions.push({id:e.id,clock:s.clock,outcome:outcome.outcome});
 }
 synchronize(s);reconcileTravel(s);
 if(s.clock>=s.deadline)requestReset(s,"deadline");
}

export function schedule(s,action,ctx){
 check(s.status==="active","Loop is not active");
 check(!s.decisions.length,"Resolve outstanding event notices first");
 const a=copy(action);check(typeof a.id==="string"&&a.id&&!s.pending.some(p=>p.id===a.id)&&!s.log.some(l=>l.id===a.id&&l.type==="action-scheduled"),"Unique action ID required");
 check(s.world.pcs.some(p=>p.id===a.actor&&!p.dead),"Living actor required");
 check(!inTransit(s,a.actor)&&!s.pending.some(p=>p.actor===a.actor),"Actor already occupied or in transit");
 check(typeof a.evidence==="string"&&a.evidence.trim()&&a.dmApproved===true,"DM-approved actual access and prerequisites required");
 check(Number.isInteger(a.seconds)&&a.seconds>0&&a.seconds%6===0,"Duration must be positive multiple of six seconds");
 check(a.operatorKind===undefined&&a.npcAction===undefined,"NPC actions require dedicated trusted support API");
 const supported=["source-off","source-on","outlet","stop-outlet","extension","release","flags","note"];check(supported.includes(a.type),"Unknown action");
 if(a.type==="source-off")check(a.seconds>=12,"Two Utilize actions required; outside combat use 60 seconds");
 if(a.type==="source-on")check(a.seconds>=24,"Four Utilize actions required");
 if(a.type==="outlet"){const spec=ctx.config.sinks.find(x=>x.id===a.sink);check(spec&&s.sinkEnabled[a.sink]&&a.seconds>=spec.setupMinutes*60,"Available outlet and full setup required");if(a.sink==="kevin")check(kevinSetupAvailable(s)&&s.world.pcs.find(p=>p.id===a.actor).location===spec.location,"Verified Kevin feed and actual console operator required");}
 if(a.type==="release")check(a.consent===true&&a.warned===true,"Consent and Tock warning required");
 if(a.type==="extension")check(a.itemVerified===true,"Actual charged Hourglass required");
 if(controlAction(a)){check(!s.pending.some(controlAction),"Only one pending control operation in this foundation");const p=s.world.pcs.find(p=>p.id===a.actor);check(ableOperator(p),"Eligible living conscious control operator required");delete a.locationAtStart;if(p.location!==undefined)a.locationAtStart=p.location;}
 if(a.type==="outlet")check(!s.controlWork?.outlet,"Incremental outlet work unfinished; resume or adjudicate actual component change");
 if(a.type==="flags"){for(const f of [...(a.set??[]),...(a.clear??[])])check(ctx.allowedFlags.includes(f)&&!["victory","ritual-stopped","energy-safe","deadline-extended","citadel-open"].includes(f),"Protected or unknown flag "+f)}
 a.start=s.clock;a.end=s.clock+a.seconds;s.pending.push(a);log(s,"action-scheduled",{id:a.id,action:a.type,actor:a.actor,end:a.end});s.revision++;return s
}

// One actual six-second Utilize interval, not a timer for the whole project.
// Trusted DM verifies range, component state, action and (Kevin) continuing consent.
function workApproval(s,a,queue=false){
 check(s.status==="active"&&a?.dmApproved===true&&a.expectedRevision===s.revision&&typeof a.evidence==="string"&&a.evidence.trim(),"Current DM work approval required");
 if(queue)check(!s.decisions.length,"Resolve outstanding event notices first");
}
export function queueControlWork(s,a,ctx){
 workApproval(s,a,true);
 check(typeof a.id==="string"&&a.id&&!s.pending.some(x=>x.id===a.id)&&!s.log.some(x=>x.type==="action-scheduled"&&x.id===a.id),"Unique action ID required");
 check(!s.pending.some(x=>x.actor===a.actor||controlAction(x)),"Actor or control occupied");
 check([undefined,"pc","npc"].includes(a.operatorKind),"Unknown operator kind");
 check(a.operatorKind!=="npc"||a.npcAction===true&&!s.world.pcs.some(p=>p.id===a.actor)&&!npcActionUsed(s,a.actor),"Actual unspent NPC Utilize action required");
 const d=describeWork(s,a,ctx);
 check(incrementalOperatorAvailable(s,a,d.location),"Eligible operator at actual control required");
 const pending={id:a.id,actor:a.actor,type:"control-work",...(a.operatorKind==="npc"?{operatorKind:"npc",npcAction:true}:{}),operation:a.operation,control:a.control,...(a.sink===undefined?{}:{sink:a.sink}),location:d.location,expectedDone:d.done,start:s.clock,end:s.clock+6,dmApproved:true,evidence:a.evidence};
 s.controlWork??=emptyControlWork();s.pending.push(pending);log(s,"action-scheduled",{id:a.id,actor:a.actor,action:"control-work",end:pending.end});s.revision++;return s;
}
export function adjudicateKevinSample(s,a){recordKevinSample(s,a);synchronize(s);assertEnergy(s);return s}
export function adjudicateKevinFeed(s,a){return recordKevinFeed(s,a)}
export function adjudicateNpcCombatAction(s,a,reg){
 // Optional actual outcomes are committed with the spend, never derived from the ability name.
 if(a?.operations===undefined)return recordNpcCombatAction(s,a);
 check(reg&&Array.isArray(a.operations)&&a.operations.length>0&&a.operations.every(o=>['pc-health','conditions','effect-add','effect-remove','npc-health','npc-conditions','pc-move','npc-state'].includes(o.type)),"Actual supported combat outcomes required");
 const next=copy(s);recordNpcCombatAction(next,a);
 applyWorldTransaction(next,{dmApproved:true,expectedRevision:next.revision,evidence:a.evidence,operations:a.operations},reg);
 next.baseline=s.baseline;Object.assign(s,next);return s;
}
export function adjudicateTravel(s,a,reg){
 if(a?.operation!=="contact-outcome"){check(a?.operations===undefined,"Actual contact outcomes require dedicated operation");recordTravel(s,a);cancelUnavailableWork(s);return s}
 const w=(s.travelWatches??[]).find(w=>w.phase==="engaged"&&w.actors.includes(a.actor));
 const allowed=new Set(w?.actors??[]);
 for(const [id,j] of Object.entries(s.travel??{}))if(allowed.has(j.carriedBy))allowed.add(id);
 const types=['pc-health','npc-health','conditions','npc-conditions','resource','npc-resource-spent','effect-add','effect-remove'];
 check(reg&&w&&Array.isArray(a.operations)&&a.operations.length>0&&a.operations.every(o=>o&&allowed.has(o.id)&&types.includes(o.type)),"Actual contact outcomes limited to involved actors and supported operations");
 const next=copy(s);recordTravel(next,a);
 applyWorldTransaction(next,{dmApproved:true,expectedRevision:next.revision,evidence:a.evidence,operations:a.operations},reg);
 next.baseline=s.baseline;Object.assign(s,next);return s;
}
export function adjudicateNpcSupport(s,a){return recordNpcSupport(s,a,cancelUnavailableWork)}
export function interruptControlWork(s,a){
 workApproval(s,a);const p=s.pending.find(x=>x.id===a.id&&x.type==="control-work");
 check(p,"No pending work interval");s.pending=s.pending.filter(x=>x!==p);
 log(s,"control-interrupted",{id:p.id,actor:p.actor,reason:a.evidence});s.revision++;return s;
}
export function invalidateControlWork(s,a){
 workApproval(s,a);check(a.componentChanged===true&&["primary","fallback","outlet"].includes(a.component),"Actual changed component required");
 const w=s.controlWork??emptyControlWork(),match=x=>x.type==="control-work"&&(a.component==="outlet"?x.operation==="outlet":x.operation==="source-off"&&x.control===a.component);
 check(w[a.component]||s.pending.some(match)||a.component==="outlet"&&s.kevinSample?.window,"No work to invalidate");
 if(a.component==="outlet")closeKevinWindow(s,"actual outlet component changed");
 s.controlWork=w;s.pending=s.pending.filter(x=>!match(x));w[a.component]=a.component==="outlet"?null:0;log(s,"control-work-invalidated",{component:a.component,evidence:a.evidence});s.revision++;return s;
}

// Actual abandonment is not a free setup and does not stop an unrelated active transfer.
const outletAction=(a,sink)=>(a.type==="outlet"||a.type==="control-work"&&a.operation==="outlet")&&a.sink===sink;
function clearOutletWork(s,sink,evidence){
 const matches=a=>outletAction(a,sink);
 const has=s.controlWork?.outlet?.sink===sink||s.pending.some(matches)||sink==="kevin"&&s.kevinSample?.window;
 if(!has)return false;
 if(s.controlWork?.outlet?.sink===sink)s.controlWork.outlet=null;
 s.pending=s.pending.filter(a=>!matches(a));
 if(sink==="kevin")closeKevinWindow(s,evidence);
 log(s,"control-work-invalidated",{component:"outlet",sink,evidence});return true;
}
export function abandonOutletWork(s,a,ctx){
 workApproval(s,a);check(a.abandoned===true&&ctx.config.sinks.some(x=>x.id===a.sink),"Actual named abandoned outlet required");
 check(clearOutletWork(s,a.sink,a.evidence),"No matching unfinished outlet work");
 s.revision++;return s;
}
export function adjudicateContainment(s,a,ctx){
 workApproval(s,a);
 const next=copy(s),result=changeContainment(next,a);
 if(result.changed){
  clearOutletWork(next,"contain",a.evidence);
  if(next.energy.transfer==="contain")next.energy.transfer=null;
 }
 synchronize(next);assertEnergy(next);
 log(next,"containment-adjudicated",{operation:a.operation,cell:a.cell??null,returned:result.returned,evidence:a.evidence});
 if(result.reset)requestReset(next,"unsafe-containment-release");
 else if(next.energy.stored>ctx.config.thresholds.hardCapacity*10)requestReset(next,"hard-capacity");
 next.revision++;next.baseline=s.baseline;Object.assign(s,next);return s;
}

export function advance(s,target,ctx){
 check(s.status==="active","Loop is not active");check(!s.decisions.length,"Resolve outstanding event notices first");check(Number.isInteger(target)&&target>=s.clock&&(target-s.clock)%6===0,"Target must be on six-second grid");
 check(!contactPending(s)||target===s.clock,"Resolve pending corridor contact first");
 check(!s.kevinSample?.window||target===s.clock,"Resolve the Kevin sample at the completed setup boundary first");
 while(s.clock<target&&s.status==="active"&&!s.decisions.length&&!s.kevinSample?.window&&!contactPending(s)){flow(s,ctx.config);s.clock+=6;advanceTravel(s);if(s.world.pcs.every(p=>Array.isArray(p.effects)))expireEffects(s);processBoundary(s,ctx);assertEnergy(s)}
 s.revision++;return s
}

export function acknowledge(s,id,note){check(s.decisions.some(d=>d.id===id),"No such pending event");check(typeof note==="string"&&note.trim(),"Actual adjudication note required");s.decisions=s.decisions.filter(d=>d.id!==id);log(s,"event-adjudicated",{id,note});s.revision++;return s}

export function adjudicate(s,change,ctx){
 check(s.status==="active","Loop is not active");check(change.dmApproved===true&&typeof change.evidence==="string"&&change.evidence.trim(),"Explicit DM adjudication required");
 // Transactional edits only to explicitly supported state fields.
 const next=copy(s);
 if(change.pc){const p=next.world.pcs.find(p=>p.id===change.pc.id);check(p,"Unknown PC");const {hp,dead}=change.pc;check(Number.isInteger(hp)&&hp>=0&&hp<=p.maxHp&&typeof dead==="boolean"&&(!dead||hp===0),"Invalid HP/death");p.hp=hp;p.dead=dead;cancelUnavailableWork(next);if(dead)next.pending=next.pending.filter(a=>a.actor!==p.id)}
 if(change.sink){const {id,enabled,capacity,componentChanged}=change.sink;const spec=ctx.config.sinks.find(x=>x.id===id);check(spec&&typeof enabled==="boolean"&&Number.isInteger(capacity)&&capacity>=0&&capacity<=spec.capacity*10&&[undefined,true,false].includes(componentChanged),"Invalid outlet edit");if(componentChanged===true)workApproval(s,change);
 const key={return:"returned",contain:"contained",kevin:"consumed",disperse:"dispersed"}[id];
 check(capacity>=next.energy[key],"Filled sink breach requires explicit separate adjudication");
 if(id==="contain")reduceContainment(next,capacity);
 if(capacity!==next.sinkCapacity[id]||componentChanged===true){
  if(id==="kevin")closeKevinWindow(next,"outlet component changed");
  clearOutletWork(next,id,change.evidence);
  if(componentChanged===true||id==="contain")if(next.energy.transfer===id)next.energy.transfer=null;
 }
 if(!enabled){const removed=next.pending.filter(a=>outletAction(a,id));next.pending=next.pending.filter(a=>!removed.includes(a));for(const a of removed)log(next,"control-interrupted",{id:a.id,reason:"outlet unavailable"})}
 next.sinkEnabled[id]=enabled;next.sinkCapacity[id]=capacity;if(!enabled&&next.energy.transfer===id)next.energy.transfer=null;
 validateContainment(next);}

 if(change.baysOpen!==undefined){check(typeof change.baysOpen==="boolean","Invalid bay state");next.baysOpen=change.baysOpen}
 if(change.durable!==undefined){check(typeof change.durable==="boolean","Invalid durability");next.durable=change.durable}
 if(change.fact!==undefined){check(typeof change.fact==="string"&&/^[KO]\d\d$/.test(change.fact),"Invalid fact ID syntax");if(!next.persistent.facts.includes(change.fact))next.persistent.facts.push(change.fact)}
 cancelUnavailableWork(next);synchronize(next);assertEnergy(next);if(next.world.pcs.every(p=>p.dead))requestReset(next,"total-party-death");log(next,"dm-adjudication",{change});next.revision++;next.baseline=freeze(s.baseline);Object.assign(s,next);return s
}

export function voluntaryReset(s,consentingIds,{combatTurnComplete=false,inCombat=false}={}){check(s.status==="active","Loop is not active");check(s.world.pcs.every(p=>consentingIds.includes(p.id)),"Unanimous consent required, including Echo players");check(!inCombat||combatTurnComplete,"Wait for end of current turn");requestReset(s,"voluntary");s.revision++;return s}

export function reset(s,ctx){check(s.status==="reset-required","Reset not authorized");const archive={loop:s.loop,clock:s.clock,reason:s.resetReason,log:copy(s.log),facts:copy(s.persistent.facts)};s.history.push(archive);s.loop++;s.clock=seconds(ctx.config.clock.start);s.deadline=seconds(ctx.config.clock.deadline);s.world=copy(s.baseline);s.energy=copy(ctx.config.initial);s.containment=freshContainment();s.sinkCapacity=Object.fromEntries(ctx.config.sinks.map(x=>[x.id,x.capacity*10]));s.sinkEnabled=Object.fromEntries(ctx.config.sinks.map(x=>[x.id,true]));s.durable=true;s.baysOpen=true;s.eventsDone=[];s.pending=[];s.travel={};s.travelWatches=[];s.controlWork=emptyControlWork();s.kevinFeed=null;s.kevinSample=emptyKevinSample();s.decisions=[];s.log=[];s.status="active";delete s.resetReason;s.revision++;processBoundary(s,ctx);return s}
