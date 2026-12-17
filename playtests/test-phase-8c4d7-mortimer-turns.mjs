import assert from 'node:assert/strict';
import {createMortimer,step,endpoints} from './mortimer-turn-screen.mjs';
const office=endpoints.M2,keys=Object.keys(endpoints);
const pc=(id,location=office)=>({id,location,hp:103,ac:18});
const create=(options={})=>createMortimer({party:[pc("a"),pc("b")],...options});
const ev=(s,type,params={})=>step(s,{type,...params});
const turn=(s,id,fn=()=>{})=>{ev(s,"start",{id});fn();ev(s,"end",{id})};
const attack=(s,id="a",extra={})=>ev(s,"pcAttack",{id,roll:20,bonus:9,damage:200,range:5,distance:5,visible:true,lethal:true,...extra});
const cut=(s,id,key,extra={})=>ev(s,"cut",{id,key,access:true,distance:5,known:true,...extra});
const reject=(s,e,pattern)=>{const old=structuredClone(s);assert.throws(()=>step(s,e),pattern);assert.deepEqual(s,old)};
{
 const s=create({party:[pc("a"),pc("b",endpoints.M1)]});
 turn(s,"boss",()=>{assert.equal(s.boss.temp,30);ev(s,"areaSpell",{spell:"lightning",damage:42,targets:[{id:"a",distance:30,visible:true,inArea:true,total:18}]})});
 turn(s,"a",()=>attack(s));assert.equal(s.boss.status,"dead");assert.equal(s.pending.key,"M1");assert.equal(s.devices.M1.spent,false);assert.deepEqual(s.corpses[0].gear,["wand"]);
 turn(s,"b",()=>cut(s,"b","M1"));
 turn(s,"boss",()=>{assert.equal(s.boss.status,"dead");assert.equal(s.pending.key,"M2");assert.equal(s.boss.uses.lightning,1);assert(!s.turn.action)});
 turn(s,"a");turn(s,"b");
 turn(s,"boss",()=>{assert.equal(s.boss.body,2);assert.equal(s.boss.location,office);assert.equal(s.boss.temp,30);assert.equal(s.boss.uses.lightning,1);assert.deepEqual(s.boss.gear,[]);assert(!s.devices.M1.spent&&s.devices.M2.spent)});
}
{
 const s=create({party:[pc("a"),pc("b",endpoints.M1)]});
 turn(s,"boss");turn(s,"a",()=>attack(s));turn(s,"b");turn(s,"boss",()=>{assert.equal(s.boss.location,endpoints.M1);assert.equal(s.boss.temp,0)});
 turn(s,"a",()=>reject(s,{type:"pcAttack",id:"a",roll:20,bonus:9,damage:200,range:150,distance:10,visible:true,lethal:true},/locally/));
 turn(s,"b",()=>attack(s,"b"));assert.equal(s.pending.key,"M2");assert.equal(s.corpses.length,2);assert.deepEqual(s.corpses[1].gear,[]);
}
{
 const s=create({agreedChallenge:true});
 turn(s,"boss");turn(s,"a",()=>attack(s,"a",{lethal:false}));assert.equal(s.boss.status,"unconscious");assert.equal(s.pending,null);assert(s.challengeWon);
 turn(s,"b");turn(s,"boss");assert.equal(s.boss.body,1);assert.equal(s.boss.status,"unconscious");
 ev(s,"actualDeath",{verified:true});assert.equal(s.pending.key,"M1");ev(s,"revive",{verified:true,body:1,location:office,hp:1});
 assert.equal(s.pending,null);assert(!s.devices.M1.spent);assert.equal(s.boss.status,"alive");assert.deepEqual(s.boss.gear,["wand"]);
}
{
 const s=create({studyKnown:["a"]});
 turn(s,"boss",()=>{assert.equal(s.boss.temp,30)});
 turn(s,"a",()=>{cut(s,"a","capacitor");assert(s.fixtures.capacitor.connected);reject(s,{type:"cut",id:"a",key:"capacitor",access:true,distance:5},/already spent/)});
 turn(s,"b",()=>cut(s,"b","capacitor"));assert.equal(s.boss.temp,0);
 turn(s,"boss");turn(s,"a",()=>ev(s,"study",{id:"a",visible:true,distance:20,ally:"b",hears:true,allyDistance:15}));turn(s,"b");
 turn(s,"boss",()=>{
  ev(s,"burst",{target:"a",visible:true,distance:20,roll:10,damage:27,rack:5});assert.equal(s.pcs.a.hp,103);assert(!s.warnings.a&&s.warnings.b);
  ev(s,"burst",{target:"a",visible:true,distance:20,roll:10,damage:27,rack:5});assert.equal(s.pcs.a.hp,71);
  ev(s,"burst",{target:"b",visible:true,distance:10,roll:1,damage:27,rack:5});assert(!s.warnings.b);
  ev(s,"burst",{target:"b",visible:true,distance:10,roll:1,damage:27,rack:5});
  reject(s,{type:"burst",target:"b",visible:true,distance:10,roll:20,damage:35,rack:5},/unavailable/);
 });
}
{
 const s=create();
 turn(s,"boss");turn(s,"a",()=>attack(s,"a",{roll:10,damage:50}));assert(s.switchSpent&&s.boss.shield);assert.equal(s.boss.uses.protective,3);assert.equal(s.boss.temp,30);
 turn(s,"b",()=>attack(s,"b",{roll:10,damage:50}));assert.equal(s.boss.temp,30);
 turn(s,"boss");turn(s,"a",()=>ev(s,"pcSpell",{id:"a",visible:true,distance:20,damage:90,lethal:true,counter:true,perceptible:true,conTotal:16}));assert.equal(s.boss.uses.protective,2);assert.equal(s.boss.hp,170);
 turn(s,"b",()=>reject(s,{type:"pcSpell",id:"b",visible:true,distance:20,damage:90,lethal:true,counter:true,perceptible:true,conTotal:16},/counterspell/));
 turn(s,"boss");turn(s,"a",()=>attack(s,"a",{roll:10,damage:50}));assert.equal(s.boss.uses.protective,1);turn(s,"b");
 turn(s,"boss");turn(s,"a",()=>attack(s));turn(s,"b");turn(s,"boss",()=>assert.equal(s.boss.uses.protective,1));assert(s.switchSpent);
}
{
 const s=create({disabled:["M1"],party:[pc("a"),pc("b",endpoints.M3)]});
 turn(s,"boss");turn(s,"a",()=>attack(s));assert.equal(s.pending.key,"M2");
 turn(s,"b",()=>{cut(s,"b","M3");assert(s.devices.M3.connected)});
 reject(s,{type:"suppress",key:"M5",verified:true,on:true},/unsupported/);
 ev(s,"suppress",{key:"M2",verified:true,on:true});
 turn(s,"boss");assert.equal(s.pending.key,"M3");assert.equal(s.pending.due,3);
 turn(s,"a");turn(s,"b",()=>cut(s,"b","M3"));assert(!s.devices.M3.connected);
 turn(s,"boss");assert.equal(s.pending.key,"M4");assert.equal(s.boss.status,"dead");
}
{
 const s=create();
 turn(s,"boss",()=>{ev(s,"suppress",{key:"capacitor",verified:true,on:true});assert.equal(s.boss.temp,0);ev(s,"suppress",{key:"capacitor",verified:true,on:false});assert.equal(s.boss.temp,0)});
 turn(s,"a",()=>reject(s,{type:"cut",id:"a",key:"M1",access:true,distance:5},/physically/));turn(s,"b");turn(s,"boss");assert.equal(s.boss.temp,30);ev(s,"depart",{verified:true,location:"LOC-AC-03"});assert.equal(s.boss.temp,0);
}
{
 const s=create({disabled:["M1","M2","M3","M4"]});
 turn(s,"boss");turn(s,"a",()=>attack(s));turn(s,"b");
 assert.equal(s.pending.key,"M5");
 reject(s,{type:"cancelContract",verified:true,authority:"Mortis",location:endpoints.M5,elapsed:599,basis:"consent"},/not established/);
 ev(s,"cancelContract",{verified:true,authority:"Mortis",location:endpoints.M5,elapsed:600,basis:"consent"});
 turn(s,"boss");assert.equal(s.pending.key,"M6");assert(!s.devices.M5.spent);
}
{
 const s=create();
 turn(s,"boss",()=>ev(s,"areaSpell",{spell:"cone",damage:54,targets:[{id:"a",distance:20,visible:true,inArea:true,total:16}]}));
 turn(s,"a",()=>cut(s,"a","M2",{known:false,arcana:15}));assert(s.devices.M2.connected);
 turn(s,"b",()=>ev(s,"destroy",{id:"b",key:"rack",access:true,distance:5,roll:20,bonus:9,damage:25,damageType:"psychic"}));assert.equal(s.fixtures.rack.hp,25);
 turn(s,"boss",()=>reject(s,{type:"areaSpell",spell:"cone",damage:54,targets:[{id:"a",distance:20,visible:true,inArea:true,total:16}]},/resource/));
 turn(s,"a",()=>cut(s,"a","M2",{known:false,arcana:16}));assert(!s.devices.M2.connected);
 turn(s,"b",()=>ev(s,"destroy",{id:"b",key:"rack",access:true,distance:5,roll:20,bonus:9,damage:25,damageType:"slashing"}));assert(!s.fixtures.rack.connected&&s.fixtures.rack.hp===0);
}
// Exhaust all independent active/spent combinations at actual death, not extra HP.
let profiles=0,chains=0,returns=0;
for(let mask=0;mask<64;mask++)for(let spent=0;spent<64;spent++){
 const s=create({disabled:keys.filter((k,i)=>!(mask&(1<<i))),spent:keys.filter((k,i)=>spent&(1<<i)),fixturesOff:["capacitor","rack","switchboard"]});
 turn(s,"boss");turn(s,"a",()=>attack(s));turn(s,"b");
 const expected=keys.find((k,i)=>(mask&(1<<i))&&!(spent&(1<<i)));
 assert.equal(s.pending?.key,expected);turn(s,"boss");
 assert.equal(s.boss.body,expected?2:1);assert.equal(s.boss.status,expected?"alive":"dead");
 if(expected){assert.equal(s.boss.location,endpoints[expected]);assert(s.devices[expected].spent);assert.equal(s.boss.hp,170)}
 assert.equal(Object.values(s.devices).filter(d=>d.spent).length,keys.filter((k,i)=>spent&(1<<i)).length+Number(!!expected));profiles++;
}
// Synthetic six endpoint observers (not a proposed legal party route), each attacks only in own scene.
for(let mask=0;mask<64;mask++){
 const party=keys.map(k=>pc(k,endpoints[k]));
 const s=createMortimer({party,disabled:keys.filter((k,i)=>!(mask&(1<<i))),fixturesOff:["capacitor","rack","switchboard"]});
 for(let r=0;r<8;r++){
  turn(s,"boss");
  for(const {id,location} of party)turn(s,id,()=>{if(s.boss.status==="alive"&&location===s.boss.location)attack(s,id)});
  if(!s.pending)break;
 }
 const count=keys.filter((k,i)=>mask&(1<<i)).length;
 assert.equal(s.boss.body,1+count);assert.equal(s.corpses.length,1+count);assert.equal(s.boss.status,"dead");assert.equal(s.pending,null);assert.equal(s.log.filter(e=>e.type==="restored").length,count);
 assert.equal(s.corpses.flatMap(c=>c.gear).length,1);assert(!s.challengeWon);chains++;returns+=count;
}
console.log(profiles+" restoration priority profiles; "+chains+" full endpoint chains; "+returns+" actual returns; directed lifecycle, resources, warning, cutoffs and local presence passed");
