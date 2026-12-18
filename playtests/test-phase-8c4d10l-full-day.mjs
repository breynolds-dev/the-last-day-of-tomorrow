import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRuntime,advance,acknowledge,seconds,adjudicateTravel,adjudicateNpcSupport,queueControlWork,schedule,safe,assertEnergy,reset} from '../dm/runtime/state.mjs';
import {registry,initializeWorld,applyWorldTransaction} from '../dm/runtime/world.mjs';
import {encodeSave,decodeSave} from '../dm/runtime/persistence.mjs';
import {directLeg,inTransit} from '../dm/runtime/travel.mjs';
import {shortest} from '../finale/routes/route-engine.mjs';
import {classifyEnding} from '../finale/endings/select-ending.mjs';
import {createMalachar,malacharStep,anchorActive} from './malachar-turn-screen.mjs';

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
function init(){
 const d={s:createRuntime({...ctx,baseline}),jobs:[],serial:0,notices:[],clues:[],stops:[]};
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
function clue(d,ref,group=ids){
 const c=scenes.find(c=>c.id===ref);assert(c);at(d,group,c.location);const start=d.s.clock;
 assert(start>=seconds(c.window.start)&&start+c.minutes*60<=seconds(c.window.end));
 assert(c.requiresFacts.every(f=>d.s.persistent.facts.includes(f))&&c.requiresFlags.every(f=>d.s.world.flags.includes(f))&&c.events.every(e=>d.s.eventsDone.includes(e)));
 at(d,c.actors,c.location);
 note(d,group,c.location,c.minutes*60,'Actual meaningful interaction '+ref+'; public physical record, no successful check required');
 at(d,c.actors,c.location);
 tx(d,'Actual completed '+ref+' canonical grants',c.reveals.map(id=>({type:'fact',id})));d.clues.push({ref,start,end:d.s.clock});
}
function work(d,actor,operation,control,sink){
 const loc=ctx.config.controls[control].location;at(d,[actor],loc);
 queueControlWork(d.s,approval(d,'Actual verified control interval '+operation,{id:'work-'+d.serial++,actor,operation,control,...(sink?{sink}:{}),...(actor.startsWith('NPC-')?{operatorKind:'npc',npcAction:true}:{})}),ctx);to(d,d.s.clock+6);
}
function isolate(d,actor,control){
 // Exploration minute includes 48 seconds of positioning/inspection then two Utilize intervals.
 to(d,d.s.clock+48);work(d,actor,'source-off',control);work(d,actor,'source-off',control);
 assert(!d.s.energy.sourceConnected);d.stops.push(d.s.clock);
}
function outlet(d,actor,sink){for(let i=0;i<100;i++)work(d,actor,'outlet','fallback',sink);assert.equal(d.s.energy.transfer,sink)}
function release(d,actor){
 while(!safe(d.s))to(d,d.s.clock+6);
 at(d,[actor],E);schedule(d.s,approval(d,'Actual Tock warning, party informed consent and safeguard press',{id:'release-'+d.serial++,actor,type:'release',seconds:60,consent:true,warned:true}),ctx);to(d,d.s.clock+60);
 assert.equal(d.s.status,'victory');assertEnergy(d.s);
}
function classification(d,extra={}){
 const s=d.s;return classifyEnding({victory:s.status==='victory',...s.energy,durable:s.durable,malacharStatus:s.world.npcs[M].dead?'dead':'alive',...extra});
}
function roundtrip(d){const s=decodeSave(encodeSave(d.s,ctx,reg),ctx,reg);assert.deepEqual(s,d.s);d.s=s}
function compare(d,r,ending,extra={}){
 assert.equal(d.s.clock,r.energy.result.at);assert.equal(d.s.energy.drawn,r.energy.result.drawn);
 for(const [sink,value] of Object.entries(r.energy.result.used))assert.equal(d.s.energy[{contain:'contained',return:'returned'}[sink]],value);
 assert.equal(classification(d,extra).primary,ending);roundtrip(d);
 assert(d.s.world.npcs['NPC-ambassador'].dead);assert.equal(d.s.world.npcs['NPC-kevin'].location,'LOC-MK-01');assert.equal(d.s.world.npcs['NPC-executioner'].location,'LOC-MK-08');
 assert.equal(d.s.world.items['ART-03'].status,'destroyed');assert.equal(d.s.world.items['ART-10'].status,'consumed');
 assert.equal(d.s.log.filter(l=>l.type==='world-transaction').flatMap(l=>l.operations).filter(o=>o.type==='pc-move').length,0);
 assert(!Object.keys(d.s.travel).length);
 const arrivals=d.s.log.filter(l=>l.type==='travel-arrive'&&ids.includes(l.actor)).length;
 console.log(r.id+' actual runtime release '+hh(d.s.clock)+' drawn '+d.s.energy.drawn+' tenths; '+arrivals+' PC leg arrivals; '+d.clues.length+' clue interactions; '+d.notices.length+' notices; '+JSON.stringify(classification(d,extra)));
}
const pathFor=(from,to,flags=[])=>shortest(graph,locations,from,to,flags).path;
// Route 01 actual movement and public CL-28, exact comparison to arithmetic.
function minimal(failure=false){
 const d=init(),r=route('01');
 walk(d,r.steps[0].path);clue(d,'CL-28');walk(d,r.steps[2].path);
 // Attempting entry before 16:00 must fail even with fabricated access evidence.
 reject(d.s,()=>depart(d,ids[0],B,A,'Early access attempt'));to(d,seconds('16:00'));
 walk(d,[B,A,E]);note(d,ids,E,300,'Actual accessible console inspection and intact three cold-store cells');
 if(failure){
  schedule(d.s,approval(d,'Attempted release with unsafe actual ledger',{id:'unsafe-attempt',actor:ids[0],type:'release',seconds:60,consent:true,warned:true}),ctx);to(d,d.s.clock+60);
  assert.equal(d.s.status,'active');assert(!d.s.energy.safeguardDisengaged);assert.deepEqual(classification(d),{eligible:[],primary:null});
  to(d,seconds('18:00'));assert.equal(d.s.status,'reset-required');assert.equal(d.s.resetReason,'deadline');
  roundtrip(d);reset(d.s,ctx);assert.equal(d.s.clock,seconds('06:00'));assert(d.s.persistent.facts.includes('K26'));assert.equal(d.s.world.items['ART-03'].status,'available');assert.equal(d.s.world.items['ART-03'].charges,1);assert(!d.s.world.npcs['NPC-ambassador'].dead);assert.equal(d.s.world.pcs[0].location,H);roundtrip(d);
  console.log('Unsafe release rejected, real deadline reset, actual physical morning state restored and knowledge retained');return;
 }
 isolate(d,ids[0],'fallback');outlet(d,ids[1],'contain');release(d,ids[0]);compare(d,r,'END-05');
 assert.deepEqual(classification(d).eligible,['END-05','END-08']);
}
minimal();minimal(true);
// Route 06: no mandatory boss fight; actual independently acquired proof and NPC consent.
{
 const d=init(),r=route('06');walk(d,r.steps[0].path);to(d,seconds('07:00'));clue(d,'CL-22');
 walk(d,r.steps[3].path);clue(d,'CL-28');walk(d,r.steps[5].path);clue(d,'CL-99');walk(d,r.steps[7].path);
 to(d,seconds('16:00'));walk(d,[B,A,T]);at(d,[M],T);
 assert(d.clues.some(c=>c.ref==='CL-22')&&d.clues.some(c=>c.ref==='CL-99')&&d.clues.some(c=>c.ref==='CL-28'));
 // Credible outlet using actual stored/drawn rates and conservative planned timing.
 const spec=ctx.config.sinks.find(x=>x.id==='return');const projectedDrawn=d.s.energy.drawn+11*10*2;
 assert(projectedDrawn<=spec.capacity*10&&d.s.clock+31*60+Math.ceil(projectedDrawn/spec.perMinute)*6+60<d.s.deadline);
 note(d,ids,T,600,'ENC-08:F4 actual independent manuscript, failsafe card, public diagram and timed RETURN plan; actual willing discussion, no active attack');
 adjudicateNpcSupport(d.s,approval(d,'F4 actual consent to stop accumulation, authority and primary access',{actor:M,ref:'F4',role:'operator',location:T,access:true,authority:true,consent:true,coverage:true,ready:true}));
 assert(d.s.energy.sourceConnected);isolate(d,M,'primary');
 assert(d.s.log.filter(l=>l.type==='control-work-complete'&&l.actor===M&&l.operation==='source-off').length===2);
 walk(d,[T,E]);note(d,ids,E,300,'Actual intact RETURN channel identity and controls');outlet(d,ids[1],'return');release(d,ids[0]);
 compare(d,r,'END-01',{voluntaryCompliance:true});assert.deepEqual(classification(d,{voluntaryCompliance:true}).eligible,['END-01','END-06','END-08']);assert(!d.s.world.npcs[M].dead);
}
// Route 05: actual Sword custody, prior optional encounter and selected tactical execution.
{
 const d=init(),r=route('05');walk(d,r.steps[0].path);clue(d,'CL-51');at(d,['NPC-gerald'],'LOC-OL-02');
 note(d,ids,'LOC-OL-02',600,'ART-04 genuine need and actual safe handling loan agreed');note(d,[ids[0]],'LOC-OL-02',60,'Actual fireplace retrieval');
 tx(d,'ART-04 one instance physically acquired',[{type:'item-transfer',id:'ART-04',fromLocation:'LOC-OL-02',status:'held',holder:ids[0]}]);
 note(d,[ids[0]],'LOC-OL-02',3600,'Actual uninterrupted qualifying Short Rest with one free attunement slot');
 tx(d,'Actual completed attunement marker',[{type:'effect-add',id:ids[0],effect:{id:'attuned:ART-04',expiresAt:null}}]);
 walk(d,r.steps[5].path);clue(d,'CL-28');walk(d,r.steps[7].path);
 // Deliberate optional detour within route's waiting allowance, not free elapsed time.
 walk(d,pathFor(B,'LOC-TR-05'));to(d,seconds('11:10'));
 // Actual external DM outcome of the selected local encounter, not simulated ooze initiative.
 // Party withdraws after protecting staff; actual finite resource use and damage persist.
 note(d,ids,'LOC-TR-05',300,'ENC-10 actual sample encounter and staff evacuation; external DM resolves local acid hit and safe withdrawal, no unearned kill or reward');
 tx(d,'ENC-10 actual 24 HP acid damage to PC1, cleric spends one slot for verified 11 HP Healing Word',[{type:'pc-health',id:ids[0],hp:79,dead:false},{type:'resource',id:ids[2],key:'slot1',delta:-1},{type:'pc-health',id:ids[0],hp:90,dead:false}]);
 assert.equal(now(d,ids[2]).resources.slot1.current,3);walk(d,pathFor('LOC-TR-05',B));roundtrip(d);to(d,seconds('16:00'));
 walk(d,[B,A,G]);at(d,[M],T);assert(now(d,ids[0]).effects.some(e=>e.id==='attuned:ART-04'));assert.equal(d.s.world.items['ART-04'].holder,ids[0]);assert.equal(d.s.world.items['ART-04'].charges,1);
 const roles=['fighter','paladin','cleric','wizard'];
 const party=ids.map((id,i)=>({id,role:roles[i],hp:now(d,id).hp,ac:[19,20,18,15][i],scene:G,attackLimit:i===0?3:1,...(i===2?{slots:[0,now(d,id).resources.slot1.current,3,3,now(d,id).resources.slot4.current,2,1]}:{})}));
 const combat=createMalachar({party,scene:T,verified:true,swordHolder:ids[0],sourceConnected:d.s.energy.sourceConnected});
 const go=(type,e={})=>malacharStep(combat,{type,...e}),start=id=>go('start',{id,recharge:1}),end=id=>go('end',{id});
 // Actual access and range fixture: the party spends 10 minutes identifying housings;
 // the last six seconds include four separate Utilize actions at the accessible controls.
 note(d,ids,G,594,'ENC-08:F1 identify Life and Form labels, actual available housing access; Malachar remains in throne room');
 start('boss');end('boss');
 for(let i=0;i<4;i++){start(ids[i]);go('disconnect',{id:ids[i],key:i<2?'life':'form',access:true,distance:5});end(ids[i])}
 to(d,d.s.clock+6);assert(!anchorActive(combat,'life')&&!anchorActive(combat,'form'));assert(d.s.energy.sourceConnected);
 walk(d,[G,T]);for(const id of ids)go('travel',{id,verified:true,actualTravel:true,scene:T});
 // Selected actual encounter rolls, not victory probability or optimal hostile policy.
 start('boss');go('scepter',{id:'boss',target:ids[0],visible:true,distance:5,rolls:[15,15],damage:30});go('scepter',{id:'boss',target:ids[1],visible:true,distance:5,rolls:[15,15],damage:35});end('boss');
 start(ids[0]);go('attack',{id:ids[0],visible:true,distance:5,range:5,attuned:true,hits:[{rolls:[20,20],bonus:12,damage:0,execute:true}]});end(ids[0]);
 for(const id of ids.slice(1)){start(id);end(id)}to(d,d.s.clock+6);
 assert(combat.boss.dead&&!combat.boss.pending&&!anchorActive(combat,'life')&&combat.sword.spent);assert(d.s.energy.sourceConnected);
 tx(d,'Actual ENC-08 selected turn results: spent execution after hit, verified inactive Life/Form, no pending return; actual wounds',[
  {type:'item-charge',id:'ART-04',holder:ids[0],delta:-1},
  {type:'npc-state',id:M,location:T,dead:true,override:true},
  ...ids.map(id=>({type:'pc-health',id,hp:combat.pcs[id].hp,dead:combat.pcs[id].dead}))
 ]);
 assert.equal(now(d,ids[0]).hp,60);assert.equal(now(d,ids[1]).hp,68);assert.equal(now(d,ids[2]).resources.slot1.current,3);
 assert.equal(d.s.world.items['ART-04'].charges,0);assert(!safe(d.s));assert.deepEqual(classification(d),{eligible:[],primary:null});roundtrip(d);
 // Preserve 5 min allowance with actual post-combat safety inspection, no forced wait beyond selected route.
 note(d,ids,T,294,'Actual check of fallen body, safe withdrawal and no observed active repair or restoration');walk(d,[T,E]);
 note(d,ids,E,300,'Actual intact cold-storage cells and fallback control');isolate(d,ids[2],'fallback');outlet(d,ids[1],'contain');release(d,ids[2]);
 const outcome={pendingRestoration:combat.boss.pending,effectiveLifeLink:anchorActive(combat,'life')};
 compare(d,r,'END-05',outcome);assert.deepEqual(classification(d,outcome).eligible,['END-05','END-07','END-08']);assert(!classification(d).eligible.includes('END-07'));assert.equal(d.s.world.items['ART-04'].charges,0);
}
console.log('Full-day conditional production-runtime route integration and actual ending classification passed');
