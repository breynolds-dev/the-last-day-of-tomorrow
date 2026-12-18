import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRuntime,advance,acknowledge,seconds,adjudicateTravel,adjudicateNpcSupport,queueControlWork,schedule,safe,assertEnergy,reset} from '../dm/runtime/state.mjs';
import {registry,initializeWorld,applyWorldTransaction} from '../dm/runtime/world.mjs';
import {encodeSave,decodeSave} from '../dm/runtime/persistence.mjs';
import {directLeg,inTransit} from '../dm/runtime/travel.mjs';
import {shortest} from '../finale/routes/route-engine.mjs';
import {classifyEnding} from '../finale/endings/select-ending.mjs';

const read=p=>JSON.parse(readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const graph=read('world/travel.json'),locations=read('world/locations.json'),npcs=read('npcs/schedules.json'),scenes=read('knowledge/scenes.json'),placements=read('artifacts/placements.json');
const ctx={config:read('finale/energy-config.json'),events:read('timeline/events.json'),allowedFlags:graph.flags},reg=registry({placements,npcs,locations,facts:read('knowledge/facts.json')});
const ids=['PC1','PC2','PC3','PC4'],H='LOC-IN-02',A='LOC-CI-01',G='LOC-CI-03',T='LOC-CI-04',E='LOC-CI-05',B='LOC-TE-07',M='NPC-malachar';
const pool=n=>({current:n,max:n});
const baseline=initializeWorld(ids.map((id,i)=>({id,location:H,hp:[103,103,91,68][i],maxHp:[103,103,91,68][i],dead:false,resources:i===2?{slot1:pool(4),slot4:pool(3)}:i===0?{wind:pool(4)}:{}})),reg,{itemStates:{'ART-03':{status:'available',charges:1,maxCharges:1},'ART-04':{status:'available',charges:1,maxCharges:1}}});
const route=id=>read('finale/routes/route-'+id+'.json');
const hh=t=>new Date(t*1000).toISOString().slice(11,19);
const reject=(s,f)=>{const before=structuredClone(s);assert.throws(f);assert.deepEqual(s,before)};
const now=(day,id)=>ids.includes(id)?day.s.world.pcs.find(p=>p.id===id):day.s.world.npcs[id];
const present=(day,id,loc)=>{const p=now(day,id);return !!p&&!p.dead&&!inTransit(day.s,id)&&p.location===loc};
const at=(day,group,loc)=>assert(group.every(id=>present(day,id,loc)),`Actual presence required at ${loc}`);
const approval=(d,evidence,extra={})=>({dmApproved:true,expectedRevision:d.s.revision,evidence,...extra});
const tx=(d,evidence,operations)=>applyWorldTransaction(d.s,approval(d,evidence,{operations}),reg);
const travel=(d,id,operation,extra,evidence)=>adjudicateTravel(d.s,approval(d,evidence,{actor:id,kind:ids.includes(id)?'pc':'npc',operation,...extra}),reg);
const depart=(d,id,from,to,evidence)=>travel(d,id,'depart',{from,to,access:true,passageVerified:true},evidence);
const arrive=(d,id,to,evidence)=>travel(d,id,'arrive',{to,access:true,arrivalVerified:true},evidence);
const job=(d,t,f,priority=1)=>{assert(t>=d.s.clock);d.jobs.push({t,f,priority,serial:d.serial++})};
function npcTrip(d,id,path,start,ref){
 let t=start;
 for(let i=1;i<path.length;i++){
  const from=path[i-1],to=path[i],leg=directLeg(from,to);assert(leg);
  job(d,t,()=>{at(d,[id],from);
   if(id==='NPC-reginald'&&from==='LOC-CR-02')at(d,['NPC-deputy'],from);
   if(id==='NPC-deputy'&&from==='LOC-CR-02')at(d,['NPC-reginald'],from);
   depart(d,id,from,to,ref+' actual authorized passage')});
  t+=leg.seconds;job(d,t,()=>arrive(d,id,to,ref+' actual arrival'),0);
 }
 return t;
}
function scheduledNpc(d,id){
 const spec=npcs.find(n=>n.id===id);let from=spec.initial;
 for(const move of spec.moves){
  const p=shortest(graph,locations,from,move.to,[]);assert(p);
  const target=seconds(move.arrive);assert.equal(npcTrip(d,id,p.path,target-p.minutes*60,'Canonical NPC schedule '+id),target);from=move.to;
 }
}
function init(options={}){
 const d={s:createRuntime({...ctx,baseline:options.hourglass?initializeWorld(baseline.pcs,reg,{itemStates:{'ART-03':{status:'available',charges:1,maxCharges:1},'ART-04':{status:'available',charges:1,maxCharges:1},'ART-22':{status:'available',charges:1,maxCharges:1}}}):baseline}),jobs:[],serial:0,notices:[],clues:[],stops:[]};
 // Only material NPCs and selected baseline logistics, not every town resident.
 for(const id of ['NPC-bernard','NPC-ambassador','NPC-reginald','NPC-deputy','NPC-mortimer','NPC-margaret'])scheduledNpc(d,id);
 to(d,d.s.clock);return d;
}
function event(d,decision){
 const id=decision.id,s=d.s;let note;
 switch(id){
 case 'EVT-03':{
  const i=s.world.items['ART-03'];assert.equal(i.status,'available');assert.equal(i.location,'LOC-AC-02');
  tx(d,'EVT-03 actual unclaimed bench bottle destroyed; party elsewhere',[{type:'item-retire',id:'ART-03',fromLocation:i.location,status:'destroyed'}]);note='Unclaimed elixir destroyed; no PC in blast area.';break;
 }
 case 'EVT-22': at(d,['NPC-cook'],'LOC-MK-05');tx(d,'EVT-22 actual prepared sandwich',[{type:'item-verify',id:'ART-10',status:'available',location:'LOC-MK-05',charges:1,maxCharges:1}]);note='Nana prepared one actual sandwich.';break;
 case 'EVT-06': at(d,['NPC-ambassador'],B);tx(d,'EVT-06 actual separate assailant kills ambassador',[{type:'npc-state',id:'NPC-ambassador',location:B,dead:true,override:true}]);note='Death recorded; public evidence remains. Party did not intercept attack.';break;
 case 'EVT-07': note='Actual fireworks occurred, cancellation not obtained; no PC at enclosure.';break;
 case 'EVT-28': at(d,['NPC-kevin'],'LOC-SA-02');npcTrip(d,'NPC-kevin',['LOC-SA-02','LOC-SA-01','LOC-MK-01'],s.clock,'EVT-28 actual panic escape; no pursuit or PC damage inferred');note='Kevin alive and panicked, actual escape legs scheduled; no automatic arrival.';break;
 case 'EVT-08': at(d,['NPC-executioner'],B);assert(!s.world.flags.includes('hero-title'));npcTrip(d,'NPC-executioner',shortest(graph,locations,B,'LOC-MK-08',[]).path,s.clock,'EVT-08 actual activation and unchanged mandate');note='Activated; party accepted no titles, no eligible PC target. Actual stage journey scheduled.';break;
 case 'EVT-47': note='Deputy arriving at noon; actual handover recorded at same clock after notices, separate from Reginald arrival.';break;
 case 'EVT-49': note='Reginald returning at 12:45; actual handover after arrivals, deputy returns to forecourt.';break;
 case 'EVT-48': at(d,['NPC-cook'],'LOC-MK-05');assert.equal(s.world.items['ART-10'].status,'available');tx(d,'EVT-48 Nana eats actual unclaimed prepared sandwich',[{type:'item-retire',id:'ART-10',fromLocation:'LOC-MK-05',status:'consumed'}]);note='Unclaimed sandwich consumed, no duplicate.';break;
 case 'EVT-60': note='Actual optional sentinel activates in CI-02; verified route avoids its chamber (no invented shortcut or mandatory combat).';break;
 case 'EVT-63': note=s.energy.overloadReleased?'Actual overload flag recorded; local roster requires separate adjudication.':'Source already isolated or threshold not met; no automatic roster.';break;
 default: note='Canonical notice reviewed; no selected world transaction or PC interaction in this fixture. Unmodeled local consequences not certified.';
 }
 d.notices.push({id,clock:s.clock,note});acknowledge(s,id,note);
}
function to(d,target){
 const s=d.s;assert(target>=s.clock);
 while(true){
  for(const e of [...s.decisions])event(d,e);
  if(s.status!=='active')break;
  d.jobs.sort((a,b)=>a.t-b.t||a.priority-b.priority||a.serial-b.serial);
  while(d.jobs[0]?.t===s.clock){d.jobs.shift().f();d.jobs.sort((a,b)=>a.t-b.t||a.priority-b.priority||a.serial-b.serial)}
  if(s.clock===target)break;
  const next=Math.min(target,d.jobs[0]?.t??Infinity);assert(next>s.clock,'Stale background job');
  advance(s,next,ctx);assertEnergy(s);
 }
}
function walk(d,path,group=ids,ref='Selected public or DM-verified direct route'){
 for(let i=1;i<path.length;i++){
  const from=path[i-1],dest=path[i],leg=directLeg(from,dest);assert(leg);
  at(d,group,from);assert(leg.requires.every(f=>d.s.world.flags.includes(f)));
  for(const id of group)depart(d,id,from,dest,ref);
  to(d,d.s.clock+leg.seconds);
  for(const id of group)arrive(d,id,dest,ref+' actual arrival');
  at(d,group,dest);
 }
}
function note(d,group,loc,duration,evidence){
 at(d,group,loc);assert(group.filter(id=>ids.includes(id)).every(id=>now(d,id).hp>0));
 for(const actor of group.filter(id=>ids.includes(id)))schedule(d.s,approval(d,evidence,{id:'note-'+d.serial++,actor,type:'note',seconds:duration}),ctx);
 to(d,d.s.clock+duration);at(d,group,loc);
}
function beginClue(d,ref,group=ids){
 const c=scenes.find(c=>c.id===ref);assert(c);at(d,group,c.location);const start=d.s.clock;
 assert(start>=seconds(c.window.start)&&start+c.minutes*60<=seconds(c.window.end));
 assert(c.requiresFacts.every(f=>d.s.persistent.facts.includes(f))&&c.requiresFlags.every(f=>d.s.world.flags.includes(f))&&c.events.every(e=>d.s.eventsDone.includes(e)));
 at(d,c.actors,c.location);
 for(const actor of group)schedule(d.s,approval(d,'Actual meaningful interaction '+ref+'; no successful check required',{id:'note-'+d.serial++,actor,type:'note',seconds:c.minutes*60}),ctx);
 return ()=>{at(d,group,c.location);at(d,c.actors,c.location);assert.equal(d.s.clock,start+c.minutes*60);tx(d,'Actual completed '+ref+' canonical grants',c.reveals.map(id=>({type:'fact',id})));d.clues.push({ref,start,end:d.s.clock,group:[...group]});};
}
function clue(d,ref,group=ids){const finish=beginClue(d,ref,group);to(d,d.s.clock+scenes.find(c=>c.id===ref).minutes*60);finish()}
function work(d,actor,operation,control,sink){
 const loc=ctx.config.controls[control].location;at(d,[actor],loc);
 queueControlWork(d.s,approval(d,'Actual verified control interval '+operation,{id:'work-'+d.serial++,actor,operation,control,...(sink?{sink}:{}),...(actor.startsWith('NPC-')?{operatorKind:'npc',npcAction:true}:{})}),ctx);to(d,d.s.clock+6);
}
function isolate(d,actor,control){
 // Exploration minute includes 48 seconds of positioning/inspection then two Utilize intervals.
 to(d,d.s.clock+48);work(d,actor,'source-off',control);work(d,actor,'source-off',control);
 assert(!d.s.energy.sourceConnected);d.stops.push(d.s.clock);
}
function outlet(d,actor,sink){for(let i=0;i<ctx.config.sinks.find(x=>x.id===sink).setupMinutes*10;i++)work(d,actor,'outlet','fallback',sink);assert.equal(d.s.energy.transfer,sink)}
function release(d,actor){
 while(d.s.status==='active'&&!safe(d.s))to(d,d.s.clock+6);
 assert(d.s.status==='active'&&safe(d.s),'No safe release before actual loop failure');
 at(d,[actor],E);schedule(d.s,approval(d,'Actual Tock warning, party informed consent and safeguard press',{id:'release-'+d.serial++,actor,type:'release',seconds:60,consent:true,warned:true}),ctx);to(d,d.s.clock+60);
 assert.equal(d.s.status,'victory');assertEnergy(d.s);
}
function classification(d,extra={}){
 const s=d.s;return classifyEnding({victory:s.status==='victory',...s.energy,durable:s.durable,malacharStatus:s.world.npcs[M].dead?'dead':'alive',...extra});
}
function roundtrip(d){const s=decodeSave(encodeSave(d.s,ctx,reg),ctx,reg);assert.deepEqual(s,d.s);d.s=s}
function compare(d,r,ending,extra={}){
 assert.equal(d.s.clock,r.energy.result.at);assert.equal(d.s.energy.drawn,r.energy.result.drawn);assert.equal(d.s.energy.stored,r.energy.result.stored);assert.equal(d.s.energy.overloadReleased,r.energy.result.overload);
 for(const [sink,value] of Object.entries(r.energy.result.used))assert.equal(d.s.energy[{contain:'contained',return:'returned',kevin:'consumed',disperse:'dispersed'}[sink]],value);
 assert.equal(classification(d,extra).primary,ending);roundtrip(d);
 assert(d.s.world.npcs['NPC-ambassador'].dead);assert.equal(d.s.world.npcs['NPC-kevin'].location,r.id==='ROUTE-03'?A:'LOC-MK-01');assert.equal(d.s.world.npcs['NPC-executioner'].location,'LOC-MK-08');
 assert.equal(d.s.world.items['ART-03'].status,'destroyed');assert.equal(d.s.world.items['ART-10'].status,'consumed');
 assert.equal(d.s.log.filter(l=>l.type==='world-transaction').flatMap(l=>l.operations).filter(o=>o.type==='pc-move').length,0);
 assert(!Object.keys(d.s.travel).length);
 const arrivals=d.s.log.filter(l=>l.type==='travel-arrive'&&ids.includes(l.actor)).length;
 console.log(r.id+' actual runtime release '+hh(d.s.clock)+' drawn '+d.s.energy.drawn+' tenths; '+arrivals+' PC leg arrivals; '+d.clues.length+' clue interactions; '+d.notices.length+' notices; '+JSON.stringify(classification(d,extra)));
}
const pathFor=(from,to,flags=[])=>shortest(graph,locations,from,to,flags).path;

export {read,graph,locations,npcs,scenes,placements,ctx,reg,ids,H,A,G,T,E,B,M,pool,baseline,route,hh,reject,now,present,at,approval,tx,travel,depart,arrive,job,npcTrip,scheduledNpc,init,event,to,walk,note,beginClue,clue,work,isolate,outlet,release,classification,roundtrip,compare,pathFor};
