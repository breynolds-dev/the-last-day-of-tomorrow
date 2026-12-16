import assert from 'node:assert/strict';
import * as g from './spatial-combat-screen.mjs';
import {opening} from './spatial-party-opening.mjs';
const p=(id,pos,extra={})=>({id,pos,...extra});
const dragon=pcs=>g.create("aurelius",{anchor:[40,25],pcs});
const open=s=>{g.beginRound(s);g.startTurn(s,"boss")};
const cone={origin:[55,35],direction:[1,0],length:90};
{
 const s=dragon([p("x",[60,35],{hp:150,attackLimit:2}),p("y",[75,35])]);
 open(s);
 const weak={name:"weakeningBreath",cone,rolls:{x:23,y:24}};
 assert.throws(()=>g.dragonMultiattack(s,()=>weak),/only one multiattack replacement/);
 assert(s.turn.action);assert(!g.weakened(s,"x"));
 g.dragonMultiattack(s,i=>i===0?weak:null);
 assert(g.weakened(s,"x"));assert(!g.weakened(s,"y"));assert.equal(s.actors.x.weakenUntil,60);
 assert.deepEqual(g.weakTargets(s,cone),["y"]);
 g.endTurn(s);g.auditTick(s);g.startTurn(s,"x");
 assert.throws(()=>g.pcMultiattack(s,"x",[{target:"boss",roll:20,damage:20}]),/weakening damage roll/);
 assert(s.turn.action);
 g.pcMultiattack(s,"x",[{target:"boss",roll:20,damage:20,components:[["slashing",14],["radiant",6]],weakenPenalty:7},{target:"boss",roll:20,damage:10,weakenPenalty:10}]);
 assert.equal(s.actors.boss.hp,533);
 assert.throws(()=>g.endTurn(s),/weakening repeat save/);
 g.endTurn(s,{weakenTotal:24});assert(!g.weakened(s,"x"));
}
{
 const s=dragon([p("x",[60,35],{hp:150})]);
 open(s);g.dragonMultiattack(s,i=>i===0?{name:"weakeningBreath",cone,rolls:{x:1}}:null);
 g.endTurn(s);g.auditTick(s);
 g.startTurn(s,"x");g.selectedSaveSpell(s,"x",{name:"sacredFlame",amount:20,total:10,weakenPenalty:8});assert.equal(s.actors.boss.hp,534);
 g.endTurn(s,{weakenTotal:10});
 for(let i=0;i<9;i++){open(s);g.endTurn(s);g.auditTick(s)}
 assert(g.weakened(s,"x"));open(s);assert(!g.weakened(s,"x"));
}
{
 const s=dragon([p("x",[60,35],{hp:150}),p("y",[75,35],{hp:150})]);
 open(s);
 const bolt={name:"guidingBolt",target:"x",roll:20,amount:42};
 assert.throws(()=>g.dragonMultiattack(s,()=>bolt),/only one multiattack replacement/);
 assert.equal(s.actors.x.hp,150);assert(s.turn.action);
 g.dragonMultiattack(s,i=>i===0?bolt:i===1?{name:"rend",target:"x",roll:1,damage:4,components:[["slashing",2],["fire",2]]}:null);
 assert.equal(s.actors.x.hp,108);assert(!g.guided(s,"x")); // even a miss consumes the marker
 g.endTurn(s);g.auditTick(s);g.startTurn(s,"x");g.endTurn(s);
 g.legendaryGuidingLight(s,"y",{roll:15,amount:21});assert(g.guided(s,"y"));assert.equal(s.legendary,3);
 assert.throws(()=>g.legendaryGuidingLight(s,"y",{roll:15,amount:21}),/unavailable/);
 open(s);assert(g.guided(s,"y"));g.endTurn(s);assert(!g.guided(s,"y"));
}
{
 const s=dragon([p("x",[45,10]),p("y",[60,35])]);
 open(s);g.endTurn(s);g.auditTick(s);g.startTurn(s,"x");g.activateDevice(s,"x","interlock");g.endTurn(s);
 assert.throws(()=>g.legendaryGuidingLight(s,"y",{roll:15,amount:21}),/unavailable/);
 open(s);g.dragonMultiattack(s,i=>i===0?{name:"guidingBolt",target:"y",roll:15,amount:21}:null);
 assert.equal(s.actors.y.hp,79); // interlock does not suppress main casting
}
{
 const s=dragon([p("x",[65,35]),p("y",[70,35]),p("z",[90,35])]);
 open(s);
 assert.deepEqual(g.flameStrikeTargets(s,[65,35]).sort(),["boss","x","y"]);
 assert.throws(()=>g.flameStrike(s,[65,35],{x:24,y:23},24,24),/all cylinder saves/);
 assert(s.turn.action);assert(!s.flameStrikeUsed);
 g.flameStrike(s,[65,35],{boss:23,x:24,y:23},24,24);
 assert.equal(s.actors.boss.hp,522);assert.equal(s.actors.x.hp,76);assert.equal(s.actors.y.hp,52);assert.equal(s.actors.z.hp,100);
 assert(s.flameStrikeUsed);g.endTurn(s);g.auditTick(s);open(s);
 assert.throws(()=>g.flameStrike(s,[65,35],{boss:23,x:24,y:23},24,24),/unavailable/);
}
let count=0;const summary={};
for(const clearPrism of [false,"south"])for(const party of ["balanced","martial","caster"])for(const mask of [0,7])for(const pressure of ["abilities","counterplay"])for(const dragonMagic of [false,true])for(const seed of [1,2,3]){
 const {s,stats,bossDamage}=opening({boss:"aurelius",clearPrism,party,mask,prior:!!mask,pressure,dragonMagic,seed,strategy:"adaptive"});
 assert(stats.flameStrikes<=1&&stats.weakening+stats.guiding+stats.flameStrikes+stats.breaths+stats.deviceActions<=3);
 assert(stats.guidingLight+stats.banishes<=stats.legendary);assert.equal(s.flameStrikeUsed,stats.flameStrikes===1);
 if(!dragonMagic)assert.equal(stats.weakening+stats.guiding+stats.guidingLight+stats.flameStrikes,0);
 const key=[clearPrism?"south":"default",mask,pressure,dragonMagic?"magic":"control"].join("/"),v=summary[key]??={n:0,both:0,coverage:0,damage:0,down:0,weak:0,repeat:0,bolt:0,light:0,flame:0};
 v.n++;v.both+=Number(stats.activation===2);v.coverage+=stats.coverage;v.damage+=bossDamage;v.down+=stats.downed;v.weak+=stats.weakening;v.repeat+=stats.weakRepeats;v.bolt+=stats.guiding;v.light+=stats.guidingLight;v.flame+=stats.flameStrikes;
 count++;
}
assert(Object.values(summary).some(v=>v.weak>0&&v.repeat>0));assert(Object.values(summary).some(v=>v.light>0));assert(Object.values(summary).some(v=>v.bolt>0));assert(Object.values(summary).some(v=>v.flame>0));
console.log(JSON.stringify(summary));console.log(count+" dragon magic opening trials; directed weakening, advantage, multiattack, legendary, and daily spell checks passed");
