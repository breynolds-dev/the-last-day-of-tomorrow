import assert from 'node:assert/strict';
import {seconds,schedule,reset,adjudicateNpcSupport,safe} from '../dm/runtime/state.mjs';
import {createMalachar,malacharStep,anchorActive} from './malachar-turn-screen.mjs';
import {ctx,ids,H,A,G,T,E,B,M,route,reject,now,at,approval,tx,depart,init,to,walk,note,clue,isolate,outlet,release,classification,roundtrip,compare,pathFor} from './full-day-runtime-fixture.mjs';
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
