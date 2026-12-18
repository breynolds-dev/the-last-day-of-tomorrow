import assert from 'node:assert/strict';
import {seconds,schedule,adjudicate,adjudicateNpcSupport,adjudicateKevinFeed,queueControlWork,safe,reset,assertEnergy} from '../dm/runtime/state.mjs';
import {directLeg} from '../dm/runtime/travel.mjs';
import {evaluateEnergy} from '../finale/routes/route-engine.mjs';
import {createMalachar,malacharStep,anchorActive} from './malachar-turn-screen.mjs';
import {ctx,ids,H,A,B,E,G,T,M,route,hh,reject,now,at,approval,tx,travel,depart,arrive,scheduledNpc,init,to,walk,note,clue,work,isolate,outlet,release,classification,roundtrip,pathFor} from './full-day-runtime-fixture.mjs';
import {prepareKevin} from './full-day-kevin-fixture.mjs';

const gate=d=>{to(d,seconds('16:00'));walk(d,[B,A,E]);note(d,ids,E,300,'Actual reachable fallback and selected outlet inspection')};
const publicPlan=d=>{const r=route('02');walk(d,r.steps[0].path);clue(d,'CL-28');walk(d,r.steps[2].path);clue(d,'CL-99');walk(d,r.steps[4].path)};
const queue=(d,actor,operation,control,sink)=>queueControlWork(d.s,approval(d,'Verified actual attempted control work',{id:'adversarial-'+d.serial++,actor,operation,control,...(sink?{sink}:{}),...(actor===M?{operatorKind:'npc',npcAction:true}:{})}),ctx);
const sinkChange=(d,id,enabled,capacity,evidence)=>adjudicate(d.s,approval(d,evidence,{sink:{id,enabled,capacity}}),ctx);
const used=s=>Object.fromEntries(Object.entries({return:s.energy.returned,contain:s.energy.contained,kevin:s.energy.consumed,disperse:s.energy.dispersed}).filter(([,n])=>n));
const report=(d,name,expected,ending,model=null)=>{
 assert.equal(d.s.status,'victory');assert(safe(d.s));assertEnergy(d.s);assert.deepEqual(used(d.s),expected);
 assert.equal(classification(d).primary,ending);assert(!Object.keys(d.s.travel).length);
 assert.equal(d.s.log.filter(l=>l.type==='world-transaction').flatMap(l=>l.operations).filter(o=>o.type==='pc-move').length,0);
 if(model){const result=evaluateEnergy(ctx.config,model);assert(result.victory);assert.equal(result.at,d.s.clock);assert.equal(result.drawn,d.s.energy.drawn);assert.deepEqual(result.used,expected);assert.equal(result.overload,d.s.energy.overloadReleased)}
 roundtrip(d);console.log(name+': '+hh(d.s.clock)+' '+JSON.stringify(expected)+' '+ending);
};
const attemptUnsafe=(d,id='unsafe')=>{assert(!safe(d.s));schedule(d.s,approval(d,'Actual attempted safeguard release before safe disposition',{id,actor:ids[0],type:'release',seconds:60,consent:true,warned:true}),ctx);to(d,d.s.clock+60);assert(!d.s.energy.safeguardDisengaged);assert.equal(classification(d).primary,null)};

// A real delay in an actual leg misses CL-34; recover the same fact independently.
{
 const d=init(),lab='LOC-AC-02',quad='LOC-AC-01';walk(d,pathFor(H,quad));const leg=directLeg(quad,lab);
 for(const id of ids)depart(d,id,quad,lab,'Actual lab approach');
 to(d,d.s.clock+300);const pausedAt=d.s.clock;
 for(const id of ids)travel(d,id,'pause',{},'Actual cordon and safety delay on approach');
 reject(d.s,()=>arrive(d,ids[0],lab,'No completed journey'));
 roundtrip(d);to(d,pausedAt+1500);for(const id of ids){assert.equal(d.s.travel[id].elapsed,300);reject(d.s,()=>travel(d,id,'resume',{access:false,passageVerified:true},'Cordon still closed'));travel(d,id,'resume',{access:true,passageVerified:true},'Actual cordon cleared')}
 to(d,d.s.clock+leg.seconds-300);for(const id of ids)arrive(d,id,lab,'Actual late arrival');
 assert.equal(d.s.clock,seconds('07:20'));assert.equal(d.s.world.items['ART-03'].status,'destroyed');
 reject(d.s,()=>clue(d,'CL-34'));assert(!d.s.persistent.facts.includes('K17'));
 walk(d,[lab,quad]);clue(d,'CL-33');assert(d.s.persistent.facts.includes('K17'));
 walk(d,pathFor(quad,'LOC-TE-04'));clue(d,'CL-28');walk(d,pathFor('LOC-TE-04',B));
 reject(d.s,()=>depart(d,ids[0],B,A,'Premature gateway attempt'));gate(d);isolate(d,ids[0],'fallback');const stop=d.s.clock;outlet(d,ids[1],'contain');const setup=d.s.clock;release(d,ids[0]);
 report(d,'Late clue and independent recovery',{contain:8220},'END-05',{stop:stop/60,setup:setup/60,sink:'contain'});
}

// Refused negotiation doesn't grant NPC labor or an ending tag.
{
 const d=init(),r=route('06');walk(d,r.steps[0].path);to(d,seconds('07:00'));clue(d,'CL-22');walk(d,r.steps[3].path);clue(d,'CL-28');walk(d,r.steps[5].path);clue(d,'CL-99');walk(d,r.steps[7].path);
 to(d,seconds('16:00'));walk(d,[B,A,T]);at(d,[M],T);
 note(d,ids,T,600,'F4 selected external adverse outcome: hostile posture prevents safe full evidence/plan presentation; attempted approach and wait for ten minutes, no completed offer, ceasefire or compliance; actual safe withdrawal');
 const refusal={actor:M,ref:'F4',role:'operator',location:T,access:true,authority:true,consent:false,coverage:true,ready:false};
 reject(d.s,()=>adjudicateNpcSupport(d.s,approval(d,'No consent cannot grant ready support',{...refusal,ready:true})));
 adjudicateNpcSupport(d.s,approval(d,'Actual refusal',refusal));reject(d.s,()=>queue(d,M,'source-off','primary'));assert(d.s.energy.sourceConnected);
 walk(d,[T,E],ids,'Actual selected safe withdrawal and verified emergency access');note(d,ids,E,300,'Actual independent CONTAIN inspection');isolate(d,ids[0],'fallback');const stop=d.s.clock;outlet(d,ids[1],'contain');const setup=d.s.clock;release(d,ids[0]);
 assert(!classification(d).eligible.includes('END-06'));assert(!now(d,M).dead);
 report(d,'Refused F4, emergency fallback',{contain:8720},'END-05',{stop:stop/60,setup:setup/60,sink:'contain'});
}

// An order cannot be manufactured from a charter without evidence of current misuse.
{
 const d=init(),r=route('04');walk(d,r.steps[0].path);clue(d,'CL-17');to(d,seconds('10:30'));at(d,['NPC-justicar','NPC-lawyer'],'LOC-TE-04');
 note(d,ids,'LOC-TE-04',900,'F5 actual hearing: no current dossier or other authenticated evidence of misuse, request denied; no signed order');
 assert(!d.s.persistent.facts.includes('K10'));clue(d,'CL-28');walk(d,pathFor('LOC-TE-04',B));
 to(d,seconds('16:00'));walk(d,[B,A,G]);
 const c=createMalachar({party:ids.map((id,i)=>({id,role:['fighter','paladin','cleric','wizard'][i],hp:now(d,id).hp,ac:18,scene:G,attackLimit:1})),scene:T,verified:true});
 const go=(type,e={})=>malacharStep(c,{type,...e});
 note(d,ids,G,294,'Actual inspection verifies no authenticated order; no Rule-controlled passage granted');
 go('start',{id:'boss',recharge:1});go('end',{id:'boss'});go('start',{id:ids[0]});
 reject(c,()=>go('legalRule',{id:ids[0],key:'rule',scope:true,access:true,distance:5,authenticated:false}));go('end',{id:ids[0]});
 for(const id of ids.slice(1)){go('start',{id});go('end',{id})}to(d,d.s.clock+6);assert(anchorActive(c,'rule'));
 reject(d.s,()=>travel(d,ids[0],'depart',{from:G,to:E,access:false,passageVerified:true},'Rule obstruction still blocks this passage'));
 walk(d,[G,A,E],ids,'Actual retreat to hub, independently verified existing emergency access; no bypass invented');note(d,ids,E,300,'Actual RETURN channel verification');
 isolate(d,ids[0],'fallback');const stop=d.s.clock;outlet(d,ids[1],'return');const setup=d.s.clock;release(d,ids[0]);
 assert(!classification(d).eligible.includes('END-03'));report(d,'Denied order, Rule still active',{return:8720},'END-01',{stop:stop/60,setup:setup/60,sink:'return'});
}

// Actual withdrawal after five minutes of feeding; no refund or forced continued participation.
{
 const {d,K,C,feed}=prepareKevin();isolate(d,ids[0],'fallback');const stop=d.s.clock;outlet(d,ids[1],'kevin');const setup=d.s.clock;
 to(d,d.s.clock+300);assert.equal(d.s.energy.consumed,2500);
 adjudicateKevinFeed(d.s,approval(d,'Actual Kevin withdraws consent; handler stops nozzle',{...feed,willing:false,ready:false}));
 assert.equal(d.s.energy.transfer,null);assert(!d.s.kevinFeed.ready);reject(d.s,()=>queue(d,ids[1],'outlet','fallback','kevin'));
 roundtrip(d);to(d,d.s.clock+60);assert.equal(d.s.energy.consumed,2500);at(d,[K,C],A);
 outlet(d,ids[2],'return');assert.equal(d.s.energy.consumed,2500);release(d,ids[0]);
 report(d,'Kevin withdraws, mixed safe disposition',{kevin:2500,return:5760},'END-08');
 assert.deepEqual(classification(d).eligible,['END-02','END-08']); // mixed is not full RETURN
 assert.equal(d.s.clock,seconds('17:04')+12);assert.equal(stop,seconds('16:23'));assert.equal(setup,seconds('16:28'));
}

// Lost cold-store cell destroys partial setup, finite remaining bank saturates, then switch.
{
 const d=init();publicPlan(d);gate(d);isolate(d,ids[0],'fallback');const stop=d.s.clock;
 for(let i=0;i<10;i++)work(d,ids[1],'outlet','fallback','contain');
 assert.equal(d.s.controlWork.outlet.done,10);
 // Actual empty 250 DEU cell destroyed; not a filled-sink breach or retroactive loss.
 sinkChange(d,'contain',true,7500,'Actual empty 250-DEU cell destroyed; surviving 400/350 cells verified intact; changed manifold');
 assert.equal(d.s.controlWork.outlet,null);roundtrip(d);
 outlet(d,ids[2],'contain');const setup=d.s.clock;
 to(d,d.s.clock+Math.ceil(7500/40)*6);assert.equal(d.s.energy.contained,7500);assert.equal(d.s.energy.stored,720);assert.equal(d.s.energy.transfer,null);
 reject(d.s,()=>sinkChange(d,'contain',true,7000,'Unsupported filled-cell breach cannot delete energy'));attemptUnsafe(d);
 outlet(d,ids[1],'return');const second=d.s.clock;release(d,ids[0]);
 report(d,'Damaged empty cell, saturation and fallback',{contain:7500,return:720},'END-08',{stop:stop/60,setup:setup/60,sink:'contain',cap:750,second:{setup:second/60,sink:'return'}});
}

// Broken RETURN identity channel during passive flow; previously returned energy stays returned.
{
 const d=init();publicPlan(d);gate(d);isolate(d,ids[0],'fallback');outlet(d,ids[1],'return');to(d,d.s.clock+300);
 assert.equal(d.s.energy.returned,1500);
 sinkChange(d,'return',false,12000,'Actual broken identity channel; conservatively stop RETURN, no reassignment of recipients');
 assert.equal(d.s.energy.transfer,null);reject(d.s,()=>queue(d,ids[1],'outlet','fallback','return'));
 roundtrip(d);outlet(d,ids[2],'contain');release(d,ids[0]);report(d,'Broken RETURN channel, intact containment fallback',{return:1500,contain:6720},'END-08');assert.equal(d.s.clock,seconds('17:03')+48);
}

// No charged Hourglass: late route fails for real, then a second loop preserves knowledge only.
{
 const d=init();publicPlan(d);gate(d);
 assert.notEqual(d.s.world.items['ART-22'].status,'held');
 reject(d.s,()=>schedule(d.s,approval(d,'No verified charged Hourglass',{id:'invalid-extension',actor:ids[0],type:'extension',seconds:6,itemVerified:false}),ctx));
 note(d,ids,E,3300,'Actual selected delayed access to disconnect; no automatic combat defeat');assert(d.s.energy.overloadReleased);
 note(d,ids,E,840,'Actual selected conditional withdrawal/return to physically reachable console after overload');
 isolate(d,ids[0],'fallback');outlet(d,ids[1],'return');to(d,seconds('18:00'));
 assert.equal(d.s.status,'reset-required');assert.equal(d.s.resetReason,'deadline');assert.equal(d.s.energy.drawn,10200);assert.equal(d.s.energy.returned,6000);assert.equal(d.s.energy.stored,4200);assert.equal(classification(d).primary,null);
 roundtrip(d);const learned=[...d.s.persistent.facts];reset(d.s,ctx);assert.equal(d.s.loop,2);assert.equal(d.s.clock,seconds('06:00'));assert.deepEqual(d.s.persistent.facts,learned);assert.equal(d.s.history[0].reason,'deadline');
 assert.deepEqual(d.s.world,d.s.baseline);assert.equal(d.s.energy.drawn,0);assert(!d.s.energy.overloadReleased);assert.equal(d.s.world.items['ART-03'].status,'available');assert(!now(d,'NPC-ambassador').dead);
 d.jobs=[];d.notices=[];d.clues=[];d.stops=[];for(const id of ['NPC-bernard','NPC-ambassador','NPC-reginald','NPC-deputy','NPC-mortimer','NPC-margaret'])scheduledNpc(d,id);to(d,d.s.clock);roundtrip(d);
 // Already mastered facts guide a shorter route; no automatic checkpoint or physical redo.
 walk(d,pathFor(H,B));assert.equal(d.clues.length,0);gate(d);isolate(d,ids[0],'fallback');outlet(d,ids[1],'contain');release(d,ids[0]);
 assert.equal(d.s.loop,2);assert.deepEqual(d.s.persistent.facts,learned);assert.equal(d.s.history.length,1);report(d,'Deadline failure then actual second-loop recovery',{contain:8220},'END-05');assert.equal(d.s.clock,seconds('16:52')+36);
}
console.log('Seven adversarial full-day scenarios and actual second-loop recovery passed');
