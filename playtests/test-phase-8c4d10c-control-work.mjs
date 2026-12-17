import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRuntime,adjudicateNpcSupport,adjudicateKevinFeed,queueControlWork,interruptControlWork,invalidateControlWork,schedule,advance,acknowledge,adjudicate,seconds,safe,assertEnergy,reset,voluntaryReset} from '../dm/runtime/state.mjs';
import {registry,initializeWorld,applyWorldTransaction} from '../dm/runtime/world.mjs';
import {encodeSave,decodeSave,validateSave} from '../dm/runtime/persistence.mjs';
import {compactState,prepareProposal} from '../dm/ai/interface.mjs';
import {shortest} from '../finale/routes/route-engine.mjs';
import {createCitadel,citadelStep,G,T,E} from './malachar-citadel-screen.mjs';
const read=x=>JSON.parse(readFileSync(new URL('../'+x,import.meta.url),'utf8'));
const travel=read('world/travel.json'),locations=read('world/locations.json');
const ctx={config:read('finale/energy-config.json'),events:read('timeline/events.json'),allowedFlags:travel.flags},reg=registry({placements:read('artifacts/placements.json'),npcs:read('npcs/schedules.json'),locations,facts:read('knowledge/facts.json')});
const baseline=initializeWorld(['a','b','c','d'].map((id,i)=>({id,hp:100,maxHp:100,dead:false,location:[G,T,E,E][i],resources:{slot3:{current:2,max:2}}})),reg);
const reject=(s,fn)=>{const old=structuredClone(s);assert.throws(fn);assert.deepEqual(s,old)};
const ack=s=>{for(const d of [...s.decisions])acknowledge(s,d.id,'fixture actual notice resolved; no additional changes')};
const until=(s,t)=>{while(s.status==='active'&&s.clock<t){ack(s);advance(s,t,ctx)}ack(s)};
const make=(time='17:00')=>{const s=createRuntime({...ctx,baseline});until(s,seconds(time));return s};
const approval=(s,extra={})=>({dmApproved:true,expectedRevision:s.revision,evidence:'conditional actual accessible unchanged control and Utilize action',...extra});
let serial=0;
const queue=(s,actor,operation,control='fallback',sink,extra={})=>queueControlWork(s,approval(s,{id:'work-'+(++serial),actor,operation,control,...(sink?{sink}:{}),...extra}),ctx);
const tick=s=>until(s,s.clock+6);
const work=(s,...args)=>{queue(s,...args);tick(s)};
const tx=(s,operations)=>applyWorldTransaction(s,{...approval(s),operations},reg);
const prepareKevin=s=>{
 const location='LOC-CI-01';
 tx(s,['NPC-kevin','NPC-margaret'].map(id=>({type:'npc-state',id,location,dead:false,override:true})));
 for(const [actor,role] of [['NPC-kevin','participant'],['NPC-margaret','handler']])adjudicateNpcSupport(s,approval(s,{actor,role,ref:'K-G',location,access:true,authority:true,consent:true,coverage:true,ready:true}));
 adjudicateKevinFeed(s,approval(s,{handler:'NPC-margaret',handlerKind:'npc',compatibility:'prior-demo',calm:true,willing:true,connected:true,communication:true,access:true,trained:true,ready:true,evidence:'conditional actual ten-minute prior compatible residue demonstration and gateway passage, caretaker at apron'}));
};
const change=(s,patch)=>adjudicate(s,{...approval(s),...patch},ctx);
const timed=(s,actor,type,duration,extra={})=>schedule(s,{id:'timed-'+(++serial),actor,type,seconds:duration,dmApproved:true,evidence:'fixture actual uninterrupted approved duration',...extra},ctx);
const roundtrip=s=>{const n=decodeSave(encodeSave(s,ctx,reg),ctx,reg);assert.deepEqual(s,n);return n};
{
 let s=make();const t=s.clock;
 reject(s,()=>queue(s,'a','source-off'));reject(s,()=>queue(s,'b','source-off','fallback'));
 reject(s,()=>queue(s,'c','source-off','fallback',undefined,{expectedRevision:s.revision-1}));
 reject(s,()=>queue(s,'c','source-off','fallback',undefined,{dmApproved:false}));
 queue(s,'c','source-off');const id=s.pending[0].id;
 reject(s,()=>queue(s,'d','source-off'));reject(s,()=>timed(s,'d','release',6,{consent:true,warned:true}));
 assert.equal(s.controlWork.fallback,0);s=roundtrip(s);tick(s);assert.equal(s.controlWork.fallback,1);
 until(s,t+60);assert(s.energy.sourceConnected);assert.equal(s.controlWork.fallback,1);assert.equal(s.energy.stored,9040);
 reject(s,()=>queue(s,'c','source-off','fallback',undefined,{id}));
 work(s,'b','source-off','primary');assert(s.energy.sourceConnected);assert.equal(s.controlWork.primary,1);
 work(s,'d','source-off');assert(!s.energy.sourceConnected);assert.deepEqual(s.controlWork,{primary:0,fallback:0,outlet:null});assert.equal(s.energy.stored,9048);
 assertEnergy(s);assert.equal(s.clock,t+72);
}
{
 let s=make();work(s,'c','source-off');work(s,'d','source-off');
 for(let i=0;i<37;i++)work(s,'c','outlet','fallback','contain');
 assert.equal(s.controlWork.outlet.done,37);assert.equal(s.energy.transfer,null);
 queue(s,'c','outlet','fallback','contain');change(s,{pc:{id:'c',hp:0,dead:false}});assert(!s.pending.length);
 tick(s);assert.equal(s.controlWork.outlet.done,37);reject(s,()=>queue(s,'c','outlet','fallback','contain'));
 s=roundtrip(s);until(s,s.clock+120);assert.equal(s.controlWork.outlet.done,37);
 queue(s,'d','outlet','fallback','contain');const id=s.pending[0].id;
 interruptControlWork(s,approval(s,{id}));tick(s);assert.equal(s.controlWork.outlet.done,37);
 reject(s,()=>queue(s,'d','outlet','fallback','return'));reject(s,()=>timed(s,'d','outlet',600,{sink:'contain'}));
 for(let i=0;i<62;i++)work(s,'d','outlet','fallback','contain');
 assert.equal(s.controlWork.outlet.done,99);assert.equal(s.energy.transfer,null);
 queue(s,'d','outlet','fallback','contain');tx(s,[{type:'conditions',id:'d',values:['Stunned']}]);assert(!s.pending.length);tick(s);assert.equal(s.controlWork.outlet.done,99);
 tx(s,[{type:'conditions',id:'d',values:[]}]);
 queue(s,'d','outlet','fallback','contain');tx(s,[{type:'pc-health',id:'d',hp:0,dead:true}]);assert(!s.pending.length);tick(s);assert.equal(s.controlWork.outlet.done,99);
 tx(s,[{type:'pc-health',id:'c',hp:20,dead:false},{type:'resource',id:'c',key:'slot3',delta:-1}]);
 work(s,'c','outlet','fallback','contain');
 assert.equal(s.controlWork.outlet,null);assert.equal(s.energy.transfer,'contain');assert.equal(s.energy.stored,9008);
 assert.equal(s.log.filter(x=>x.type==='control-work-complete'&&x.operation==='outlet').length,100);
 assert.equal(s.world.pcs.find(p=>p.id==='c').resources.slot3.current,1);
 const activate=s.clock;until(s,s.clock+6);assert.equal(s.energy.stored,8968);
 while(!safe(s))tick(s);
 assert.equal(s.clock,activate+226*6);assert.equal(s.energy.contained,9008);assertEnergy(s);
 timed(s,'c','release',6,{consent:true,warned:true});change(s,{pc:{id:'c',hp:0,dead:false}});tick(s);assert.equal(s.status,'active');reject(s,()=>timed(s,'c','release',6,{consent:true,warned:true}));change(s,{pc:{id:'c',hp:20,dead:false}});timed(s,'c','release',6,{consent:true,warned:true});tick(s);assert.equal(s.status,'victory');roundtrip(s);
 assert.equal(s.world.pcs.find(p=>p.id==='d').dead,true);assert.equal(s.world.pcs.find(p=>p.id==='c').hp,20);
 console.log('Interrupted 37/100 setup, preserved 99/100 after stun and death, 100 actual intervals to completion; actual safe release at '+s.clock);
}
{
 const s=make();work(s,'c','outlet','fallback','return');queue(s,'d','outlet','fallback','return');
 tx(s,[{type:'pc-move',id:'d',location:T}]);assert(!s.pending.length);tick(s);assert.equal(s.controlWork.outlet.done,1);
 reject(s,()=>queue(s,'d','outlet','fallback','return'));
 reject(s,()=>invalidateControlWork(s,approval(s,{component:'outlet',componentChanged:false})));
 change(s,{sink:{id:'return',enabled:false,capacity:12000}});assert.equal(s.controlWork.outlet.done,1);roundtrip(s);
 reject(s,()=>queue(s,'c','outlet','fallback','return'));
 change(s,{sink:{id:'return',enabled:true,capacity:12000}});work(s,'c','outlet','fallback','return');assert.equal(s.controlWork.outlet.done,2);
 invalidateControlWork(s,approval(s,{component:'outlet',componentChanged:true,evidence:'actual selector component changed'}));assert.equal(s.controlWork.outlet,null);
 work(s,'c','outlet','fallback','contain');queue(s,'c','outlet','fallback','contain');
 change(s,{sink:{id:'contain',enabled:true,capacity:6500}});assert.equal(s.controlWork.outlet,null);assert(!s.pending.length);tick(s);
 work(s,'c','outlet','fallback','contain');assert.equal(s.controlWork.outlet.done,1);
 const bad=structuredClone(s);bad.controlWork.outlet.done=100;assert.throws(()=>validateSave(bad,ctx,reg));
 const forged=structuredClone(s);forged.controlWork.primary=2;assert.throws(()=>validateSave(forged,ctx,reg));
 const legacy=structuredClone(s);delete legacy.controlWork;validateSave(legacy,ctx,reg);
 assert.equal(compactState(s).controlWork.outlet.done,1);
 assert.throws(()=>prepareProposal(s,{id:'x',loop:s.loop,expectedRevision:s.revision,kind:'work',reason:'test',refs:['F-P1'],payload:{}}));
 voluntaryReset(s,baseline.pcs.map(p=>p.id));assert.equal(s.controlWork.outlet,null);reset(s,ctx);assert.deepEqual(s.controlWork,{primary:0,fallback:0,outlet:null});
}
{
 const s=make('16:30');work(s,'c','source-off');work(s,'c','source-off');timed(s,'c','outlet',600,{sink:'return'});until(s,s.clock+600);
 assert.equal(s.energy.transfer,'return');
 prepareKevin(s);work(s,'c','outlet','fallback','kevin');const stored=s.energy.stored;
 until(s,s.clock+60);assert.equal(s.energy.stored,stored-300);assert.equal(s.controlWork.outlet.done,1);
 for(let i=0;i<49;i++)work(s,'d','outlet','fallback','kevin');assert.equal(s.energy.transfer,'kevin');assert.equal(s.energy.consumed,0);
 tick(s);assert.equal(s.energy.consumed,50);assertEnergy(s);
}
{
 const s=make('17:59');work(s,'c','outlet','fallback','contain');until(s,seconds('18:00'));assert.equal(s.status,'reset-required');assert.equal(s.controlWork.outlet,null);assertEnergy(s);
}
{
 // Travel fixture: actual conditional unobstructed passage; schedule occupies traveler,
 // then DM commits arrival only upon real note completion. No power or slot refresh.
 const s=make();const route=shortest(travel,locations,G,E,s.world.flags);assert.equal(route.minutes,15);assert.deepEqual(route.path,[G,E]);
 const depart=s.clock,arrive=depart+route.minutes*60;
 timed(s,'a','note',route.minutes*60);const travelId=s.pending.find(x=>x.actor==='a').id;
 const finish=()=>{assert(s.clock>=arrive&&s.log.some(x=>x.type==='action-complete'&&x.id===travelId));tx(s,[{type:'pc-move',id:'a',location:E},{type:'resource',id:'a',key:'slot3',delta:-1}])};
 reject(s,finish);work(s,'c','source-off');
 change(s,{pc:{id:'c',hp:0,dead:true}});work(s,'d','source-off');
 for(let i=0;i<40;i++)work(s,'d','outlet','fallback','contain');
 tx(s,[{type:'conditions',id:'d',values:['Incapacitated']}]);until(s,arrive-6);reject(s,finish);assert.equal(s.controlWork.outlet.done,40);
 reject(s,()=>queue(s,'a','outlet','fallback','contain'));tick(s);finish();
 for(let i=0;i<60;i++)work(s,'a','outlet','fallback','contain');
 assert.equal(s.clock,arrive+360);assert.equal(s.energy.transfer,'contain');assert.equal(s.energy.stored,9008);
 while(!safe(s))tick(s);
 timed(s,'a','release',6,{warned:true,consent:true});tick(s);assert.equal(s.status,'victory');assert.equal(s.clock,seconds('17:43')+42);
 assert.equal(s.world.pcs.find(p=>p.id==='a').resources.slot3.current,1);assert(s.world.pcs.find(p=>p.id==='c').dead);assertEnergy(s);
 console.log('Conditional 15-minute gallery-to-energy backup arrival; 40/100 paused, resumed by actual present operator, release at 17:43:42');
}
// Spatial real-turn integration: primary partial work pauses while operator moves;
// energy fallback partial work survives death of original operator, without teleport.
{
 const party=[{id:'a',hp:103,ac:19,role:'fighter',attackLimit:3,wind:4,scene:T,pos:[50,30,0]},{id:'b',hp:103,ac:20,role:'paladin',attackLimit:2,lay:55,scene:G,pos:[65,10,0]},{id:'c',hp:91,ac:18,role:'cleric',slots:[0,4,3,3,3,2,1],scene:E,pos:[30,25,0]},{id:'d',hp:68,ac:15,role:'wizard',slots:[0,4,3,3,3,2,1],scene:E,pos:[25,30,0]}];
 const s=createCitadel({party,scene:E,bossPos:[30,35,0],verified:true,incremental:true});
 const go=(type,e={})=>citadelStep(s,{type,...e}),start=id=>go('start',{id,recharge:1}),end=id=>go('end',{id}),op=(id,operation,sink)=>go('control',{id,operation,sink}),round=fn=>{for(const id of s.combat.order){start(id);fn(id);end(id)}go('roundBoundary')};
 round(id=>{if(id==='a')op(id,'source-off')});assert.equal(s.runtime.controlWork.primary,1);
 round(id=>{if(id==='a')go('move',{id,path:[[50,25,0],[50,20,0]]});if(id==='c')op(id,'source-off')});assert.equal(s.runtime.controlWork.primary,1);assert.equal(s.runtime.controlWork.fallback,1);
 round(id=>{if(id==='boss')go('pwk',{target:'c'});if(id==='d')op(id,'source-off')});
 assert(!s.runtime.energy.sourceConnected);assert(!s.combat.sourceConnected);assert.equal(s.runtime.energy.stored,9012);assert(s.runtime.world.pcs.find(p=>p.id==='c').dead);
 round(id=>{if(id==='d')op(id,'outlet','contain')});assert.equal(s.runtime.controlWork.outlet.done,1);
 // Boss uses supernatural explanation after an actual preceding turn, after the
 // operator spends an action: cancelled pending interval receives no work.
 start('boss');end('boss');start('a');end('a');start('b');end('b');start('c');end('c');start('d');op('d','outlet','contain');end('d');
 go('explain',{target:'d',rolls:[1,1],mod:0});go('roundBoundary');assert.equal(s.runtime.controlWork.outlet.done,1);
 round(()=>{});assert.equal(s.runtime.controlWork.outlet.done,1);
 round(id=>{if(id==='d')op(id,'outlet','contain')});assert.equal(s.runtime.controlWork.outlet.done,2);
}
// Deterministic handoff/pause coverage for each canonical outlet and blocking condition.
const blocks=['Incapacitated','Unconscious','Paralyzed','Petrified','Stunned'];
let profiles=0;
for(const sink of ctx.config.sinks)for(const condition of blocks){
 const s=make('16:00');if(sink.id==='kevin')prepareKevin(s);const steps=sink.setupMinutes*10,cut=1+((profiles*17)%(steps-1));
 for(let i=0;i<cut;i++)work(s,'c','outlet','fallback',sink.id);
 queue(s,'c','outlet','fallback',sink.id);tx(s,[{type:'conditions',id:'c',values:[condition]}]);tick(s);
 assert.equal(s.controlWork.outlet.done,cut);reject(s,()=>queue(s,'c','outlet','fallback',sink.id));
 until(s,s.clock+30);assert.equal(s.controlWork.outlet.done,cut);assert.equal(s.energy.transfer,null);
 for(let i=cut;i<steps;i++)work(s,'d','outlet','fallback',sink.id);
 assert.equal(s.energy.transfer,sink.id);assert.equal(s.controlWork.outlet,null);
 assert.equal(s.log.filter(x=>x.type==='control-work-complete'&&x.operation==='outlet').length,steps);assertEnergy(s);profiles++;
}
{
 const s=make('17:00');work(s,'c','source-off');
 invalidateControlWork(s,approval(s,{component:'fallback',componentChanged:true,evidence:'actual emergency disconnect cover was closed again'}));
 assert.equal(s.controlWork.fallback,0);work(s,'d','source-off');assert(s.energy.sourceConnected);work(s,'d','source-off');assert(!s.energy.sourceConnected);
 reject(s,()=>queue(s,'d','source-off'));reject(s,()=>timed(s,'c','control-work',6));
}
console.log(profiles+' outlet/condition interruption profiles passed');
console.log('Incremental control work, availability, component change, concurrency, persistence, AI boundary, actual travel and spatial interruption checks passed');
