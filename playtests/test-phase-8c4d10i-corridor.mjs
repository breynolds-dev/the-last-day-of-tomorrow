import assert from 'node:assert/strict';
import {createCitadel,citadelStep,measure,pathTo,passages,G,T,E} from './malachar-citadel-screen.mjs';
import {safe,assertEnergy,seconds} from '../dm/runtime/state.mjs';
const party=[
 {id:'a',hp:103,ac:19,role:'fighter',attackLimit:3,wind:4,scene:G,pos:passages[G][E]},
 {id:'b',hp:103,ac:20,role:'paladin',attackLimit:2,lay:55,scene:G,pos:[40,55,0]},
 {id:'c',hp:91,ac:18,role:'cleric',slots:[0,4,3,3,3,2,1],scene:E,pos:[30,25,0]},
 {id:'d',hp:68,ac:15,role:'wizard',slots:[0,4,3,3,3,2,1],scene:E,pos:[25,30,0]}];
const make=(options={})=>createCitadel({party,scene:E,bossPos:passages[E][G],verified:true,incremental:true,travelEnabled:true,corridorEnabled:true,verifiedRoutes:[[G,E],[E,G],[G,T],[T,G],[T,E],[E,T]],...options});
const go=(s,type,e={})=>citadelStep(s,{type,...e}),start=(s,id)=>go(s,'start',{id,recharge:1}),end=(s,id)=>go(s,'end',{id});
const reject=(s,f)=>{const n=structuredClone(s);assert.throws(f);assert.deepEqual(s,n)};
const actor=(s,id)=>id==='boss'?s.combat.boss:s.combat.pcs[id];
const round=(s,fn=()=>{})=>{for(const id of s.combat.order){start(s,id);if(actor(s,id).hp&&!actor(s,id).dead)fn(id);else if(id!=='boss'&&!actor(s,id).dead&&!actor(s,id).stable)go(s,'deathSave',{id,roll:15});end(s,id)}go(s,'roundBoundary')};
const depart=(s,id,scene)=>go(s,'depart',{id,scene,verified:true});
const resume=(s,id,scene)=>go(s,'resumeCorridor',{id,scene,verified:true});
const op=(s,id,operation,extra={})=>go(s,'control',{id,operation,...extra});
const toRound=(s,n,fn=()=>{})=>{while(s.completed<n)round(s,fn)};
const control=(s,id)=>{if(id==='c'&&s.completed<2)op(s,id,'source-off');else if(id==='c'&&s.completed<102)op(s,id,'outlet',{sink:'contain'})};
const startOpposite=s=>round(s,id=>{if(id==='boss')depart(s,id,G);if(id==='a')depart(s,id,E);control(s,id)});
const checkClock=s=>assert.equal(s.runtime.clock,s.start+s.completed*6);
{
 const s=make({cut:['life','form'],swordHolder:'a'});startOpposite(s);
 toRound(s,74,id=>control(s,id));
 assert.equal(s.transit.a.progress,148);assert.equal(s.transit.boss.progress,148);
 assert.equal(measure(s,'boss','a').distance,Infinity);
 round(s,id=>control(s,id));
 assert.equal(s.runtime.clock,s.start+450);assert.equal(s.transit.a.mode,'contact');assert.equal(s.transit.boss.mode,'contact');assert.equal(s.transit.a.progress,150);
 assert.equal(measure(s,'boss','a').distance,10);assert.equal(measure(s,'boss','c').distance,Infinity);
 round(s,id=>{
  if(id==='boss'){reject(s,()=>go(s,'pwk',{target:'c'}));go(s,'scepter',{target:'a',rolls:[15,15],damage:40})}
  if(id==='a'){reject(s,()=>resume(s,id,E));reject(s,()=>op(s,id,'source-off'));go(s,'heal',{id,target:id,kind:'wind',amount:15});go(s,'move',{id,path:[[30,10,0]]});go(s,'attack',{id,range:5,attuned:true,hits:[{rolls:[20,20],bonus:9,damage:0,execute:true}]})}
  control(s,id);
 });
 assert(s.combat.boss.dead);assert.equal(s.transit.a.progress,150);assert.equal(s.combat.pcs.a.hp,78);assert.equal(s.combat.pcs.a.wind,3);
 round(s,id=>{if(id==='a')resume(s,id,E);control(s,id)});
 toRound(s,150,id=>control(s,id));assert(s.transit.a);round(s);assert(!s.transit.a);assert.equal(s.runtime.world.pcs.find(p=>p.id==='a').location,E);
 assert.equal(s.journeys.find(j=>j.type==='arrive'&&j.id==='a').clock,s.start+906);
 assert(s.transit.boss&&s.combat.boss.dead);assert.equal(s.runtime.energy.contained>0,true);
 while(!safe(s.runtime))round(s);round(s,id=>{if(id==='d')op(s,id,'release',{consent:true,warned:true})});
 assert.equal(s.runtime.status,'victory');assert.equal(s.runtime.clock,seconds('17:32')+54);assert.equal(s.runtime.energy.contained,9008);assertEnergy(s.runtime);checkClock(s);
 console.log('Head-on 17:07:30 encounter, actual hit and finite healing, 6s travel delay, 900.8 DEU safe release 17:32:54');
}
{
 // Odd-separation crossing: second traveler departs one tick later. Exact
 // half-tick contact credit, then explicit cease and resumed legal passage.
 const s=make();round(s,id=>{if(id==='boss')depart(s,id,G);control(s,id)});
 round(s,id=>{if(id==='a')depart(s,id,E);control(s,id)});
 toRound(s,75,id=>control(s,id));assert.equal(s.transit.a.mode,'travel');
 round(s,id=>control(s,id));assert.equal(s.transit.a.mode,'contact');
 assert.equal(s.transit.a.progress,149);assert.equal(s.transit.boss.progress,151);
 const t=s.runtime.clock;toRound(s,79,id=>control(s,id));assert.equal(s.transit.a.progress,149);assert.equal(s.transit.boss.progress,151);
 go(s,'cease',{verified:true,allParticipants:true});round(s,id=>{if(id==='a')resume(s,id,E);if(id==='boss')resume(s,id,G);control(s,id)});
 toRound(s,154,id=>control(s,id));assert(s.transit.a);round(s);assert(!s.transit.a);assert(!s.transit.boss);
 assert.equal(s.runtime.world.pcs.find(p=>p.id==='a').location,E);assert.equal(s.combat.boss.scene,G);
 assert.equal(s.combat.boss.hp,450);assert.equal(s.combat.pcs.a.hp,103);assert.equal(s.runtime.clock,s.start+930);
 assert.equal(t,s.start+456);assertEnergy(s.runtime);checkClock(s);
 console.log('Half-tick crossing, three paused rounds and cease: actual peaceful arrivals, no free movement');
}
{
 // A living boss with intact Life returns at the actual gallery location,
 // not the transit marker. Resources used before body death remain spent.
 const s=make({cut:['form'],swordHolder:'a',party:party.map(p=>p.id==='a'?{...p,hp:150}:p)});startOpposite(s);toRound(s,75,id=>control(s,id));
 round(s,id=>{if(id==='boss')go(s,'pwk',{target:'a',damage:30});if(id==='a'){go(s,'move',{id,path:[[30,10,0]]});go(s,'attack',{id,range:5,attuned:true,hits:[{rolls:[20,20],bonus:9,damage:0,execute:true}]})}control(s,id)});
 assert(s.combat.boss.dead&&s.combat.boss.pending&&s.transit.boss);
 round(s,id=>{if(id==='boss'){assert(!s.transit.boss);assert.equal(s.combat.boss.scene,G);assert.equal(s.combat.boss.spells.pwk,0)}if(id==='a')resume(s,id,E);control(s,id)});
 assert.equal(s.combat.boss.body,2);assert.equal(s.combat.pcs.a.hp,120);
 assert.equal(s.journeys.filter(j=>j.type==='restored').length,1);assertEnergy(s.runtime);
}
{
 // Same-direction delayed pursuit does not magically overtake a traveler
 // at equal abstract speed. Different corridor edges cannot intersect.
 const s=make({scene:G,bossPos:[70,30,0],hostile:false});
 round(s,id=>{if(id==='a')depart(s,id,E);control(s,id)});
 round(s,id=>{if(id==='boss'){go(s,'move',{id,path:[[75,30,0]]});depart(s,id,E)}control(s,id)});
 toRound(s,150,id=>control(s,id));assert(!s.transit.a);assert(s.transit.boss);round(s,id=>{if(id==='a')go(s,'move',{id,path:[[10,25,0]]})});assert(!s.transit.boss);assert(!s.journeys.some(j=>j.type==='intercept'));
}
{
 const s=make();startOpposite(s);toRound(s,75,id=>control(s,id));
 round(s,id=>{
  if(id==='a'){
   reject(s,()=>resume(s,id,E));reject(s,()=>go(s,'move',{id,path:[[40,15,0]]}));
   go(s,'disengage',{id});go(s,'move',{id,path:[[40,15,0],[45,15,0],[50,15,0],[55,15,0]]});resume(s,id,E);
  }
  control(s,id);
 });
 assert.equal(s.transit.a.mode,'travel');assert.equal(s.transit.a.progress,152);assert.equal(s.transit.boss.mode,'contact');
 round(s,id=>control(s,id));assert.equal(s.transit.a.progress,154);assert.equal(s.journeys.filter(j=>j.type==='intercept'&&j.id==='a').length,1);
}
{
 const s=make({party:party.map(p=>p.id==='a'?{...p,hp:90}:p)});startOpposite(s);toRound(s,75,id=>control(s,id));
 round(s,id=>{if(id==='boss')go(s,'pwk',{target:'a'});control(s,id)});
 assert(s.combat.pcs.a.dead&&s.runtime.world.pcs.find(p=>p.id==='a').dead);
 round(s,id=>{if(id==='boss')resume(s,id,G);control(s,id)});
 toRound(s,152,id=>control(s,id));assert(!s.transit.boss);assert(s.transit.a&&s.transit.a.mode==='contact');
 assert.equal(s.transit.a.progress,150);assert.equal(s.runtime.world.pcs.find(p=>p.id==='a').location,G);assert(!s.journeys.some(j=>j.id==='a'&&j.type==='arrive'));assertEnergy(s.runtime);
}
{
 const s=make({bossPos:passages[E][T]});round(s,id=>{if(id==='boss')depart(s,id,T);if(id==='a')depart(s,id,E);control(s,id)});
 toRound(s,76,id=>control(s,id));assert.equal(s.transit.a.progress,152);assert.equal(s.transit.boss.progress,152);assert(!s.journeys.some(j=>j.type==='intercept'));
}
console.log('Corridor contact, partial elapsed credit, physical local combat, voluntary cease, life return and actual route arrival passed');
