// Reuse the exact selected successful morning preparation in adversarial tests.
import assert from 'node:assert/strict';
import {schedule,seconds,adjudicateKevinFeed,adjudicateNpcSupport} from '../dm/runtime/state.mjs';
import {ctx,ids,A,B,E,route,reject,at,approval,init,to,walk,note,clue,roundtrip} from './full-day-runtime-fixture.mjs';
const flags=(d,loc,set,duration,evidence)=>{at(d,ids,loc);schedule(d.s,approval(d,evidence,{id:'flags-'+d.serial++,actor:ids[0],type:'flags',seconds:duration,set}),ctx);to(d,d.s.clock+duration);assert(set.every(f=>d.s.world.flags.includes(f)))};
export function prepareKevin(){
 const d=init(),r=route('03'),K='NPC-kevin',C='NPC-margaret',enclosure='LOC-SA-02',field='LOC-SA-04';
 walk(d,r.steps[0].path);to(d,seconds('07:30'));clue(d,'CL-13');
 at(d,['NPC-mechanic'],'LOC-AC-07');note(d,ids,'LOC-AC-07',300,'Actual repaired ordinary toy requested and handed to PC1 after EVT-24');
 const toy={holder:ids[0]}; // Ordinary prop, not an invented unique magic item.
 walk(d,r.steps[4].path);at(d,[K,C],enclosure);assert.equal(toy.holder,ids[0]);
 flags(d,enclosure,['toy-returned','kevin-calm'],300,'Actual toy handed to caretaker, Kevin settles and accepts calm cue');toy.holder=C;
 note(d,ids,enclosure,600,'K-G actual willing caretaker and Kevin agree to escort and practice stop signal');
 at(d,[K,C],enclosure);note(d,ids,enclosure,600,'Phase6A verified actual compatible exposed residue demonstration, accepted safely, separate from finale ledger');
 const priorDemo={accepted:true,clock:d.s.clock};
 walk(d,r.steps[8].path);clue(d,'CL-44');to(d,seconds('10:30'));at(d,[C,'NPC-fireworks'],field);
 flags(d,field,['fireworks-cancelled'],600,'Actual permit and documented caretaker objection accepted, actual fireworks cancelled');
 walk(d,r.steps[12].path);at(d,[K,C],enclosure);note(d,ids,enclosure,300,'Actual escort fit, willing Kevin and caretaker confirm training and safe travel');
 for(const id of ['EVT-07','EVT-28'])assert.equal(d.s.log.find(l=>l.type==='event'&&l.id===id)?.guardPassed,false);
 assert.equal(toy.holder,C);walk(d,r.steps[14].path,[...ids,K,C],'Actual escorted passage with willing Kevin and caretaker');
 to(d,seconds('16:00'));at(d,[...ids,K,C],B);
 note(d,ids,B,60,'SC-09 verified full width opening for Kevin');walk(d,[B,A],[...ids,K,C],'Actual full-width gate passage');
 const feed={handler:C,handlerKind:'npc',compatibility:'prior-demo',calm:true,willing:true,connected:true,communication:true,access:true,trained:true,ready:true};
 reject(d.s,()=>adjudicateKevinFeed(d.s,approval(d,'Unverified premature feed',feed)));
 note(d,ids,A,60,'Actual apron line and trained caretaker communication established; independently willing Kevin');
 for(const [actor,role] of [[K,'participant'],[C,'handler']])adjudicateNpcSupport(d.s,approval(d,'K-G actual continuing consent, access and role at apron',{actor,role,ref:'K-G',location:A,access:true,authority:true,consent:true,coverage:true,ready:true}));
 assert(priorDemo.accepted);adjudicateKevinFeed(d.s,approval(d,'Actual prior compatible residue accepted; continuing consent and connected feed',feed));
 walk(d,[A,E]);at(d,[K,C],A);note(d,ids,E,300,'Actual console feed identification and communication check');roundtrip(d);
 return {d,r,K,C,feed};
}
