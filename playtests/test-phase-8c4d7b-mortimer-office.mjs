import assert from "node:assert/strict";
import {createOffice,officeStep,measure,toObject,approach,areaTargets,battle,pursuitBounds,portfolios} from "./mortimer-office-screen.mjs";
const office="LOC-AC-04";
const pc=(id,pos,role="fighter")=>({id,pos,location:office,hp:103,ac:19,role,attackLimit:3,slots:[0,4,3,3,3,2,1],wind:4,lay:55,fails:0,success:0,dead:false,stable:false});
const step=(s,type,data={})=>officeStep(s,{type,...data});
const reject=(s,e,pattern)=>{const before=structuredClone(s);assert.throws(()=>officeStep(s,e),pattern);assert.deepEqual(s,before)};
{
 const s=createOffice({party:[pc("a",[20,20]),pc("b",[25,20])]});
 assert.equal(measure(s,"a","boss").cover,2);assert.equal(measure(s,"a","boss").distance,10);
 step(s,"start",{id:"boss"});step(s,"end",{id:"boss"});step(s,"start",{id:"a"});
 reject(s,{type:"move",id:"a",path:[[20,25]]},/illegal movement/);
 reject(s,{type:"move",id:"a",path:[[25,20]]},/illegal movement/);
 reject(s,{type:"pcAttack",id:"a",range:5,roll:20,bonus:9,damage:200,lethal:true,distance:5,visible:true},/reachable/);
 const path=approach(s,"a",[20,30],5);assert(path&&path.length>0);step(s,"move",{id:"a",path});assert(measure(s,"a","boss").distance<=5);
 const pos=s.office.pos.a,away=[15,20];if(Math.max(...pos.map((v,i)=>Math.abs(v-away[i])))===5)reject(s,{type:"move",id:"a",path:[away]},/opportunity/);
 step(s,"pcMulti",{id:"a",attacks:Array.from({length:3},()=>({range:5,roll:20,bonus:9,damage:10,lethal:true}))});assert.equal(s.boss.temp,0);assert.equal(s.boss.hp,170);assert(!s.turn.action);
 reject(s,{type:"pcAttack",id:"a",range:5,roll:20,bonus:9,damage:20,lethal:true},/spent/);
}
{
 const s=createOffice({party:[pc("a",[20,35]),pc("b",[25,35])]});
 step(s,"start",{id:"boss"});
 reject(s,{type:"move",id:"boss",path:[[15,25]]},/opportunity/);
 step(s,"misty",{id:"boss",pos:[15,20]});assert.equal(s.boss.uses.misty,2);assert.deepEqual(s.office.pos.boss,[15,20]);
 reject(s,{type:"misty",id:"boss",pos:[15,25]},/spent/);
 const direction=[5,15],hit=areaTargets(s,"cone",direction);assert(hit.length);
 reject(s,{type:"areaSpell",spell:"cone",direction,saves:{},damage:40},/mismatch/);
 step(s,"areaSpell",{spell:"cone",direction,saves:Object.fromEntries(hit.map(id=>[id,18])),damage:40});
 assert.equal(s.boss.uses.cone,0);for(const id of hit)assert.equal(s.pcs[id].hp,83);
}
{
 const s=createOffice({party:[pc("a",[35,25]),pc("b",[30,25])]});
 step(s,"start",{id:"boss"});step(s,"end",{id:"boss"});step(s,"start",{id:"a"});
 reject(s,{type:"cut",id:"a",key:"rack",distance:5,access:true},/physically/);
 assert.equal(toObject(s,"a","M2").distance,5);step(s,"cut",{id:"a",key:"M2",access:true,known:true});assert(!s.devices.M2.connected);
}
{
 const s=createOffice({party:[pc("a",[25,30],"wizard"),pc("b",[25,35],"cleric")]});
 step(s,"start",{id:"boss"});step(s,"end",{id:"boss"});step(s,"start",{id:"a"});
 step(s,"pcSpell",{id:"a",range:150,slot:6,damage:70,lethal:true,counter:true,perceptible:true,conTotal:16});assert.equal(s.pcs.a.slots[6],1);assert.equal(s.boss.uses.protective,2);
 step(s,"end",{id:"a"});step(s,"start",{id:"b"});s.pcs.a.hp=0;s.pcs.a.prone=true;
 step(s,"heal",{id:"b",target:"a",kind:"word",slot:1,amount:10});assert.equal(s.pcs.a.hp,10);assert.equal(s.pcs.b.slots[1],3);assert(s.pcs.a.prone);
}
{
 const s=createOffice({party:[pc("a",[25,25]),pc("b",[10,25])]});
 step(s,"calibration",{verified:true,elapsed:300,consent:true});
 const pass=(id,fn=()=>{})=>{step(s,"start",{id});fn();step(s,"end",{id})};
 for(let r=0;r<2;r++){
  pass("boss");pass("a",()=>step(s,"cut",{id:"a",key:"capacitor",access:true,calibration:true,authorized:true}));
  pass("b",()=>step(s,"cut",{id:"b",key:"rack",access:true,calibration:true,authorized:true}));
 }
 assert.equal(s.office.calibration.until,606);assert.equal(s.boss.temp,0);
 pass("boss",()=>reject(s,{type:"reconnect",id:"boss",key:"capacitor"},/unavailable/));pass("a");pass("b");
 while(s.clock<600){pass("boss");pass("a");pass("b")}
 assert(!s.fixtures.capacitor.connected);
 pass("boss",()=>step(s,"reconnect",{id:"boss",key:"capacitor"}));pass("a");pass("b");
 pass("boss",()=>step(s,"reconnect",{id:"boss",key:"capacitor"}));assert(s.fixtures.capacitor.connected);assert.equal(s.boss.temp,0);pass("a");pass("b");
 pass("boss",()=>assert.equal(s.boss.temp,30));
}
{
 const s=createOffice({party:[pc("a",[25,25])],fixturesOff:["capacitor"]});
 reject(s,{type:"repair",key:"capacitor",verified:true,elapsed:899,tools:true},/not established/);
 step(s,"repair",{key:"capacitor",verified:true,elapsed:900,tools:true});
 assert(s.fixtures.capacitor.connected);assert.equal(s.boss.temp,0);
 step(s,"start",{id:"boss"});assert.equal(s.boss.temp,30);
}
const paths=pursuitBounds();
assert.equal(paths.M2.minutes,0);
for(const k of ["M1","M3","M4","M5","M6"])assert(paths[k].minutes*60>6);
const totals={};let n=0;
for(const portfolio of Object.keys(portfolios))for(const composition of ["balanced","martial","caster"])for(const fresh of [true,false])for(const seed of [1,2,3,4,5,6]){
 const r=battle({portfolio,composition,fresh,seed});const s=r.s;
 assert.equal(s.turn,null);assert(s.round<=20);assert(r.deaths<=4&&r.standing<=4);
 for(const p of Object.values(s.pcs)){assert(p.hp>=0&&p.hp<=p.max&&p.slots.every(x=>x>=0));if(p.dead)assert.equal(p.hp,0)}
 assert(s.boss.uses.misty>=0&&s.boss.uses.protective>=0&&s.boss.uses.cone>=0&&s.boss.uses.lightning>=0);
 if(r.outcome==="offsite-return"){assert.notEqual(s.boss.location,office);assert.equal(s.boss.status,"alive");assert(Object.values(s.pcs).every(p=>p.location===office));assert(r.firstBody)}
 if(r.outcome==="network-exhausted"){assert.equal(s.boss.status,"dead");assert.equal(s.pending,null);assert(r.standing>0)}
 const k=portfolio+"/"+(fresh?"fresh":"depleted"),v=totals[k]??={n:0,first:0,offsite:0,exhausted:0,incapacitated:0,limit:0,noStanding:0,standing:0,deaths:0,walk:0,cut:0,revived:0};
 v.n++;v.first+=Number(r.firstBody);v.offsite+=Number(r.outcome==="offsite-return");v.exhausted+=Number(r.outcome==="network-exhausted");v.incapacitated+=Number(r.outcome==="party-incapacitated");v.limit+=Number(r.outcome==="round-limit");v.noStanding+=Number(r.outcome==="no-standing");v.standing+=r.standing;v.deaths+=r.deaths;v.walk+=r.walk;v.cut+=s.log.filter(e=>e.type==="cut").length;v.revived+=s.log.filter(e=>e.type==="revived").length;n++;
}
assert(Object.entries(totals).some(([k,v])=>k.startsWith("none")&&v.offsite>0));assert(Object.entries(totals).some(([k,v])=>k.startsWith("isolated")&&v.exhausted>0));
console.log(JSON.stringify(totals));console.log(n+" four-PC office battles; directed spatial, finite spell, healing and pursuit bound checks passed");
