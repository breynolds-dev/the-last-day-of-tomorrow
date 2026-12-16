import assert from 'node:assert/strict';
import * as g from './spatial-combat-screen.mjs';
import {opening} from './spatial-party-opening.mjs';
const p=(id,pos,extra={})=>({id,pos,...extra});
{
 const s=g.create("kevin",{anchor:[45,25],pcs:[p("front",[25,35]),p("side",[45,45]),p("behind",[65,30]),p("covered",[15,35])],solid:[[20,35]],halter:false});
 const cone={origin:[45,35],direction:[-1,0],length:150};
 assert.deepEqual(g.coneContents(s,cone).targets,["front"]);
 assert(g.coneContents(s,cone).objects.includes("westBeacon"));
 assert.throws(()=>g.coneContents(s,{...cone,origin:[60,35]}),/leading square/);
 s.devices.westCabinet.prepared=true;g.issueSeal(s,"front","westCabinet",{preissue:true});
 g.beginRound(s);g.startTurn(s,"boss");
 assert.throws(()=>g.bossCone(s,cone,{},60),/all actual cone saves/);assert(s.turn.action);
 g.bossCone(s,cone,{front:27},60);
 assert.equal(s.actors.front.hp,100);assert.equal(s.actors.front.temp,45);assert.equal(s.actors.front.sealUntil,60);assert.equal(s.actors.behind.hp,100);
 assert.equal(s.devices.westBeacon.hp,0);assert.equal(s.devices.westCabinet.hp,0);
 assert.equal(s.bellowReady,false);assert.equal(s.turn.action,false);
 g.endTurn(s);g.beginRound(s);g.startTurn(s,"boss",{recharge:4});
 assert.throws(()=>g.bossCone(s,cone,{front:27},60),/bellow unavailable/);
}
{
 const s=g.create("aurelius",{anchor:[40,25],pcs:[p("x",[60,35]),p("y",[75,35]),p("z",[35,35])]});
 const cone={origin:[55,35],direction:[1,0],length:90};
 assert.deepEqual(g.coneContents(s,cone).targets,["x","y"]);
 g.beginRound(s);g.startTurn(s,"boss");g.bossCone(s,cone,{x:24,y:23},70);
 assert.equal(s.actors.x.hp,65);assert.equal(s.actors.y.hp,30);assert.equal(s.actors.z.hp,100);
 assert.equal(s.fireReady,false);assert.equal(s.devices.eastCabinet.hp,30);
 g.endTurn(s);g.beginRound(s);g.startTurn(s,"boss",{recharge:5});assert(s.fireReady);
}
{
 const s=g.create("kevin",{pcs:[p("x",[45,50])],fore:true,hind:true});
 s.harnessFitted=true;s.exposureUntil=60;
 g.beginRound(s);g.startTurn(s,"boss");assert(!g.shakeReady(s));g.removeBootPair(s,"hind");
 assert.equal(g.bossSpeed(s),60);assert.equal(s.turn.move,60);assert(g.shakeReady(s));
 assert.throws(()=>g.removeHarness(s),/no action/);g.endTurn(s);
 g.startTurn(s,"x");g.endTurn(s);g.worldShake(s,[[60,50]]);assert(s.actors.x.conditions.includes("prone"));assert.equal(s.legendary,2);
 g.beginRound(s);g.startTurn(s,"boss");g.removeHarness(s);assert(!s.harnessFitted);assert(g.liveExposure(s));
}
{
 const s=g.create("aurelius",{pcs:[p("x",[25,45]),p("y",[20,45]),p("z",[20,40])]});
 g.beginRound(s);g.startTurn(s,"boss");g.endTurn(s);g.auditTick(s);g.startTurn(s,"x");g.endTurn(s);
 g.legendaryBanish(s,"y",10,20,[20,45]);assert(s.actors.y.banished);
 // A later creature can occupy the original square; select an actually free return.
 g.startTurn(s,"z");g.move(s,"z",[[20,45]]);g.endTurn(s);g.beginRound(s);s.actors.y.returnPos=g.returnBanishSquare(s,"y");
 assert.notDeepEqual(s.actors.y.returnPos,[20,45]);g.startTurn(s,"boss");assert(!s.actors.y.banished);
}
let n=0;const summary={};
for(const [boss,clearPrism,label] of [["kevin",false,"Kevin"],["aurelius",false,"Aurelius default"],["aurelius","south","Aurelius south"]])
for(const party of ["balanced","martial","caster"])for(const mask of [0,7])for(const pressure of ["baseline","abilities","counterplay"])for(const seed of [1,2,3]){
 const {s,stats,bossDamage}=opening({boss,clearPrism,party,mask,prior:!!mask,pressure,seed,strategy:"adaptive"});
 assert(stats.activation<=2&&stats.issued<=4);assert(stats.breaths<=3&&stats.shakes<=3&&stats.banishes<=3);
 assert(stats.legendary<=3*(boss==="kevin"||mask?3:4));assert(stats.mobileLegendaryFeet<=stats.legendary*g.mapSpecs[boss].bounds[0]);
 assert.equal(stats.devicesDestroyed,Object.values(s.devices).filter(d=>d.hp===0).length);
 assert(stats.deviceActions+stats.breaths<=3);assert(stats.coverage<=2);assert.equal(s.turn,null);
 for(const a of Object.values(s.actors))assert(a.hp>=0&&a.hp<=a.max);
 if(pressure==="baseline")assert.equal(stats.breaths+stats.shakes+stats.banishes+stats.deviceActions,0);
 if(boss==="kevin")assert.equal(stats.banishes,0);else assert.equal(stats.shakes,0);
 const key=[label,mask,pressure].join("/"),v=summary[key]??={n:0,both:0,coverage:0,damage:0,down:0,breaths:0,shakes:0,banishes:0,mobile:0,deviceActions:0,destroyed:0,removed:0};
 v.n++;v.both+=Number(stats.activation===2);v.coverage+=stats.coverage;v.damage+=bossDamage;v.down+=stats.downed;v.breaths+=stats.breaths;v.shakes+=stats.shakes;v.banishes+=stats.banishes;v.mobile+=stats.mobileLegendaryFeet;v.deviceActions+=stats.deviceActions;v.destroyed+=stats.devicesDestroyed;v.removed+=stats.removed;
 n++;
}
assert(Object.values(summary).some(x=>x.shakes>0));assert(Object.values(summary).some(x=>x.banishes>0));assert(Object.values(summary).some(x=>x.mobile>0));assert(Object.values(summary).some(x=>x.deviceActions>0));
console.log(JSON.stringify(summary));console.log(n+" expanded boss pressure openings; directed cones, recharge, equipment, movement and Banish checks passed");
