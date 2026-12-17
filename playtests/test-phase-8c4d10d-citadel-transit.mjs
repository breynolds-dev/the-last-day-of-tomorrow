import assert from 'node:assert/strict';
import {createCitadel,citadelStep,measure,pathTo,passages,G,T,E} from './malachar-citadel-screen.mjs';
import {safe,assertEnergy,seconds} from '../dm/runtime/state.mjs';
const party=[
 {id:'a',hp:103,ac:19,role:'fighter',attackLimit:3,wind:4,scene:G,pos:[75,30,0]},
 {id:'b',hp:103,ac:20,role:'paladin',attackLimit:2,lay:55,scene:G,pos:[40,55,0]},
 {id:'c',hp:91,ac:18,role:'cleric',slots:[0,4,3,3,3,2,1],scene:E,pos:[30,25,0]},
 {id:'d',hp:68,ac:15,role:'wizard',slots:[0,4,3,3,3,2,1],scene:E,pos:[25,30,0]}];
const make=(options={})=>createCitadel({party,scene:T,bossPos:passages[T][E],verified:true,incremental:true,travelEnabled:true,verifiedRoutes:[[G,E],[T,E],[E,G],[G,T],[T,G],[E,T]],...options});
const go=(s,type,e={})=>citadelStep(s,{type,...e}),start=(s,id)=>go(s,'start',{id,recharge:1}),end=(s,id)=>go(s,'end',{id});
const reject=(s,f)=>{const n=structuredClone(s);assert.throws(f);assert.deepEqual(s,n)};
const actor=(s,id)=>id==='boss'?s.combat.boss:s.combat.pcs[id];
const round=(s,fn=()=>{})=>{for(const id of s.combat.order){start(s,id);if(actor(s,id).hp&&!actor(s,id).dead)fn(id);else if(id!=='boss'&&!actor(s,id).dead&&!actor(s,id).stable)go(s,'deathSave',{id,roll:20});end(s,id)}go(s,'roundBoundary')};
const depart=(s,id,scene)=>go(s,'depart',{id,scene,verified:true});
const op=(s,id,operation,extra={})=>go(s,'control',{id,operation,...extra});
const stepToward=(s,id,goal)=>{const path=pathTo(s,id,goal,0);if(path.length)go(s,'move',{id,path})};
const toRound=(s,n,fn=()=>{})=>{while(s.completed<n)round(s,fn)};
const ticks=(s)=>assert.equal(s.runtime.clock,s.start+s.completed*6);
{
 const s=make({cut:['life','form'],swordHolder:'a'});
 // Backup travels on round one; operator starts isolation concurrently.
 round(s,id=>{if(id==='a'){reject(s,()=>go(s,'depart',{id,scene:E,verified:false}));reject(s,()=>depart(s,id,T));depart(s,id,E)}
 if(id==='c')op(s,id,'source-off')});
 assert(s.transit.a);assert.equal(s.transit.a.arrive,s.start+900);assert.equal(s.runtime.world.pcs.find(x=>x.id==='a').location,G);assert(s.runtime.pending.some(x=>x.actor==='a'&&x.type==='note'));
 round(s,id=>{if(id==='a'){reject(s,()=>op(s,id,'source-off'));reject(s,()=>go(s,'move',{id,path:[[70,30,0]]}));reject(s,()=>depart(s,id,T));}if(id==='c')op(s,id,'source-off')});
 assert(!s.runtime.energy.sourceConnected&&s.runtime.energy.stored===9008);
 // Boss takes direct pursuit after five rounds. No attack into transit or cross-scene teleport.
 toRound(s,5,id=>{if(id==='c')op(s,id,'outlet',{sink:'contain'})});
 round(s,id=>{if(id==='boss'){depart(s,id,E);reject(s,()=>go(s,'pwk',{target:'c'}));reject(s,()=>go(s,'teleport',{destination:[30,30,0],scene:E}))}if(id==='c')op(s,id,'outlet',{sink:'contain'})});
 assert.equal(s.transit.boss.arrive,s.start+930);assert.equal(measure(s,'boss','c').distance,Infinity);
 toRound(s,102,id=>{if(id==='c')op(s,id,'outlet',{sink:'contain'})});
 assert.equal(s.runtime.energy.transfer,'contain');assert.equal(s.runtime.energy.stored,9008);assert(s.transit.a&&s.transit.boss);
 toRound(s,149);assert(s.transit.a&&s.transit.boss);assert.equal(s.runtime.world.pcs.find(x=>x.id==='a').location,G);
 round(s);assert(!s.transit.a&&s.transit.boss);assert.equal(s.runtime.world.pcs.find(x=>x.id==='a').location,E);assert.deepEqual(s.pos.a,passages[E][G]);
 toRound(s,154,id=>{if(id==='a')stepToward(s,id,[30,10,0])});
 assert(s.transit.boss);round(s);assert(!s.transit.boss);assert.equal(s.combat.boss.scene,E);assert.deepEqual(s.pos.boss,passages[E][T]);
 // Now the boss can hit the local operator. Prepared backup executes a legal hit.
 round(s,id=>{if(id==='boss')go(s,'pwk',{target:'c'});if(id==='a')go(s,'attack',{id,range:5,attuned:true,hits:[{rolls:[20,20],bonus:9,damage:0,execute:true}]})});
 assert(s.combat.pcs.c.dead&&s.runtime.world.pcs.find(x=>x.id==='c').dead);assert(s.combat.boss.dead&&!s.combat.boss.pending);
 while(!safe(s.runtime))round(s);
 assert.equal(s.runtime.energy.contained,9008);round(s,id=>{if(id==='d')op(s,id,'release',{consent:true,warned:true})});
 assert.equal(s.runtime.status,'victory');assert.equal(s.runtime.clock,seconds('17:32')+54);assertEnergy(s.runtime);ticks(s);
 console.log('Early pursuit: backup arrival 17:15, boss arrival 17:15:30, actual operator death and prepared Sword defeat, release 17:32:54');
}
{
 // Late pursuit, same ledger, no boss kill. Delay is selected behavior, not a guaranteed tactic.
 const s=make();
 round(s,id=>{if(id==='c')op(s,id,'source-off')});round(s,id=>{if(id==='d')op(s,id,'source-off')});
 toRound(s,102,id=>{if(id==='c')op(s,id,'outlet',{sink:'contain'})});
 toRound(s,200);round(s,id=>{if(id==='boss')depart(s,id,E)});
 assert.equal(s.transit.boss.arrive,s.start+2100);
 while(!safe(s.runtime))round(s);
 round(s,id=>{if(id==='d')op(s,id,'release',{consent:true,warned:true})});
 assert.equal(s.runtime.status,'victory');assert(!s.combat.boss.dead&&s.transit.boss);assert.equal(s.runtime.clock,seconds('17:32')+54);assertEnergy(s.runtime);ticks(s);
 console.log('Late pursuit: victory before boss arrival; all PCs living and no anchor destroyed');
}
{
 // Arrival obstruction: no relocation into occupied square. Actor must wait, then arrives after movement.
 const ps=party.map(p=>p.id==='d'?{...p,pos:passages[E][G]}:p);
 const s=make({party:ps,verifiedRoutes:[[G,E]]});
 round(s,id=>{if(id==='boss')reject(s,()=>depart(s,id,E));if(id==='a')depart(s,id,E)});
 toRound(s,150);assert(s.transit.a);assert.equal(s.runtime.world.pcs.find(p=>p.id==='a').location,G);
 round(s,id=>{if(id==='d')go(s,'move',{id,path:[[10,25,0]]})});
 assert(!s.transit.a);assert.equal(s.journeys.find(j=>j.id==='a'&&j.type==='arrive').clock,s.start+906);ticks(s);
 assert.equal(s.runtime.energy.stored,9000+151*4);console.log('Arrival obstruction: one-round delay, no free repositioning or skipped inflow');
}
{
 // Retreat at threatened departure: explicit disengagement, no free opportunity bypass.
 const ps=party.map(p=>p.id==='a'?{...p,pos:passages[G][E]}:p);
 const s=make({party:ps,scene:G,bossPos:[70,30,0]});
 start(s,'boss');end(s,'boss');start(s,'a');reject(s,()=>depart(s,'a',E));
 go(s,'disengage',{id:'a'});depart(s,'a',E);assert(s.transit.a&&!s.combat.turn.action);
 reject(s,()=>go(s,'attack',{id:'a',range:5,hits:[{rolls:[20,20],bonus:9,damage:10}]}));end(s,'a');
 reject(s,()=>go(s,'legendScepter',{target:'a',rolls:[20,20],damage:17}));assert(!measure(s,'boss','a').visible);
}
console.log('Citadel travel/pursuit, actual arrival, simultaneous control work, threatened retreat and two safe releases passed');
