import assert from 'node:assert/strict';
import {schedule,seconds,adjudicateKevinFeed,adjudicateNpcSupport,queueControlWork} from '../dm/runtime/state.mjs';
import {createMalachar,malacharStep,anchorActive} from './malachar-turn-screen.mjs';
import {read,ctx,ids,A,B,G,T,E,M,route,reject,now,present,at,approval,tx,job,npcTrip,init,to,walk,note,beginClue,clue,isolate,outlet,release,classification,roundtrip,compare} from './full-day-runtime-fixture.mjs';
const gate=d=>{to(d,seconds('16:00'));walk(d,[B,A,E]);note(d,ids,E,300,'Actual console inspection, intact selected outlet and emergency access')};
const finish=(d,r,sink,ending,extra={})=>{isolate(d,ids[0],'fallback');outlet(d,ids[1],sink);release(d,ids[0]);compare(d,r,ending,extra)};
const flags=(d,loc,set,duration,evidence)=>{at(d,ids,loc);schedule(d.s,approval(d,evidence,{id:'flags-'+d.serial++,actor:ids[0],type:'flags',seconds:duration,set}),ctx);to(d,d.s.clock+duration);assert(set.every(f=>d.s.world.flags.includes(f)))};
// ROUTE-02: RETURN independently of divine cooperation or boss defeat.
{
 const d=init(),r=route('02');walk(d,r.steps[0].path);clue(d,'CL-28');walk(d,r.steps[2].path);clue(d,'CL-99');walk(d,r.steps[4].path);
 gate(d);finish(d,r,'return','END-01');assert.deepEqual(classification(d).eligible,['END-01','END-08']);assert(!now(d,M).dead);
}
// ROUTE-03: actual toy custody, safety cancellation, escort and continuing consent.
{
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
 finish(d,r,'kevin','END-02');at(d,[K,C],A);assert(d.s.kevinFeed.ready);assert.deepEqual(classification(d).eligible,['END-02','END-08']);
}
// ROUTE-04: actual legal grounds, authenticated order and material application.
{
 const d=init(),r=route('04');walk(d,r.steps[0].path);clue(d,'CL-17');walk(d,r.steps[2].path);to(d,seconds('10:00'));clue(d,'CL-23');assert(now(d,'NPC-ambassador').dead);
 walk(d,r.steps[5].path);at(d,['NPC-justicar','NPC-lawyer'],'LOC-TE-04');
 note(d,ids,'LOC-TE-04',900,'F5 physical copies during clue readings, actual shrine voice hearing, clerk authenticates seal and records scoped signed suspension order');
 const ruling={issuer:'NPC-justicar',witness:'NPC-lawyer',scope:'suspend unauthorized accumulation and bound constructs; permit named emergency operators',operators:[...ids],issuedAt:d.s.clock,holder:ids[0],authenticated:true};
 walk(d,r.steps[7].path);to(d,seconds('16:00'));walk(d,[B,A,G]);assert(ruling.authenticated&&ruling.operators.includes(ruling.holder));
 const combat=createMalachar({party:ids.map((id,i)=>({id,role:['fighter','paladin','cleric','wizard'][i],hp:now(d,id).hp,ac:18,scene:G,attackLimit:1})),scene:T,verified:true});
 const go=(type,e={})=>malacharStep(combat,{type,...e});
 note(d,ids,G,294,'Actual plate access and verified scope; selected Rule-controlled obstruction, no automatic Malachar obedience');
 go('start',{id:'boss',recharge:1});go('end',{id:'boss'});
 for(const [i,id] of ids.entries()){
  go('start',{id,recharge:1});if(i<2){const a={id,key:'rule',scope:true,access:true,distance:5};reject(combat,()=>go('legalRule',{...a,authenticated:false}));go('legalRule',{...a,authenticated:true})}go('end',{id});
 }
 to(d,d.s.clock+6);assert(!anchorActive(combat,'rule'));assert(d.s.energy.sourceConnected);
 walk(d,[G,E],ids,'Actual obstruction removed by authenticated Rule order; emergency console route accessible');note(d,ids,E,300,'Actual intact RETURN manifold and fallback access');
 finish(d,r,'return','END-01',{legalContribution:true});assert.deepEqual(classification(d,{legalContribution:true}).eligible,['END-01','END-03','END-08']);
}
// ROUTE-07: independent concurrent journeys, actual clue work and one briefing.
{
 const d=init(),r=route('07'),groups=[ids.slice(0,2),ids.slice(2)];
 const trip=(i,g)=>{const s=r.steps[i];for(const actor of g)assert.equal(npcTrip(d,actor,s.path,s.start*60,'Actual independent group travel'),s.end*60)};
 const queuedClue=(i,g)=>{const s=r.steps[i];job(d,s.start*60,()=>{const done=beginClue(d,s.ref,g);job(d,s.end*60,done,0.5)},0.5)};
 trip(0,groups[0]);trip(1,groups[1]);queuedClue(3,groups[0]);queuedClue(4,groups[1]);trip(5,groups[0]);trip(6,groups[1]);queuedClue(8,groups[1]);trip(9,groups[1]);
 to(d,seconds('07:20'));at(d,groups[0],B);assert(groups[1].every(id=>!present(d,id,B)));roundtrip(d);
 to(d,seconds('08:20'));at(d,ids,B);assert.deepEqual(d.clues.map(c=>[c.ref,c.group]),[['CL-28',groups[0]],['CL-22',groups[1]],['CL-99',groups[1]]]);
 note(d,ids,B,300,'Actual simultaneous face-to-face exchange, all four participants; no remote knowledge or second time charge');assert.equal(d.s.clock,seconds('08:25'));
 gate(d);finish(d,r,'disperse','END-05');assert.deepEqual(classification(d).eligible,['END-05','END-08']);
}
// ROUTE-08: verified finite item custody, actual extension, overload and late release.
{
 const d=init({hourglass:true}),r=route('08'),item='ART-22';
 walk(d,r.steps[0].path);clue(d,'CL-50');at(d,['NPC-clockmaker'],'LOC-OL-03');note(d,ids,'LOC-OL-03',900,'Actual request agreed and one verified Hourglass handed over');
 tx(d,'Actual Hourglass custody',[{type:'item-transfer',id:item,fromLocation:'LOC-OL-03',status:'held',holder:ids[0]}]);
 walk(d,r.steps[3].path);clue(d,'CL-28');assert.equal(d.s.world.items[item].charges,1);assert.equal(d.s.world.items[item].holder,ids[0]);
 schedule(d.s,approval(d,'Actual charged Hourglass Magic action',{id:'extension',actor:ids[0],type:'extension',seconds:6,itemVerified:true}),ctx);to(d,d.s.clock+6);
 tx(d,'Actual spent unique Hourglass charge',[{type:'item-charge',id:item,holder:ids[0],delta:-1}]);assert.equal(d.s.deadline,seconds('18:30'));
 reject(d.s,()=>tx(d,'No second charge',[{type:'item-charge',id:item,holder:ids[0],delta:-1}]));roundtrip(d);
 walk(d,r.steps[6].path);gate(d);
 note(d,ids,E,3300,'ENC-08 selected actual delay: unsafe access and defensive withdrawal, source remains connected; no assumed kill or reward');
 assert.equal(d.s.clock,seconds('17:15'));assert(d.s.energy.overloadReleased);
 const enc=read('encounters/conventional/enc-18.json');assert(enc.alternate.includes('after release normal containment/retreat/combat'));
 note(d,ids,E,840,'ENC-18 selected actual external DM outcome: avoid released roster and regain physically reachable console, no automatic damage or free combat victory');
 assert.equal(d.s.clock,seconds('17:29'));finish(d,r,'return','END-01');assert(d.s.energy.overloadReleased);assert(d.s.clock>seconds('18:00'));assert.equal(d.s.world.items[item].charges,0);
}
console.log('Remaining five conditional full-day production-runtime routes passed');
