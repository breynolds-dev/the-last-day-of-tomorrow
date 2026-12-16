import assert from 'node:assert/strict';
import * as g from './spatial-combat-screen.mjs';
import {opening} from './spatial-party-opening.mjs';
const p=(id,pos,extra={})=>({id,pos,...extra});
const k=pcs=>g.create("kevin",{pcs,lifeCycle:true});
const boss=s=>{g.beginRound(s);g.startTurn(s,"boss")};
{
 const s=k([p("x",[60,55]),p("y",[55,55])]);s.actors.x.hp=10;
 boss(s);g.bossMultiattack(s,[{target:"x",name:"bite",roll:15,damage:14},{target:"x",name:"claw",roll:20,damage:18}]);
 assert.equal(s.actors.x.hp,0);assert.equal(s.actors.x.deathFails,2);assert(s.actors.x.conditions.includes("unconscious"));
 g.endTurn(s);g.startTurn(s,"x");assert.throws(()=>g.endTurn(s),/death save required/);g.deathSave(s,"x",1);assert(s.actors.x.dead);g.endTurn(s);
 g.startTurn(s,"y");assert.throws(()=>g.selectedHeal(s,"y","x",{amount:10,slot:1}),/unavailable/);assert(s.turn.action);assert.equal(s.actors.y.slots[1],4);
}
{
 const s=k([p("x",[60,55]),p("y",[55,55])]);s.actors.x.hp=10;
 boss(s);g.bossMultiattack(s,[{target:"x",name:"bite",roll:15,damage:14}]);g.endTurn(s);
 for(let i=0;i<3;i++){if(i){boss(s);g.endTurn(s)}g.startTurn(s,"x");g.deathSave(s,"x",10);g.endTurn(s)}
 assert(s.actors.x.stable);assert.equal(s.actors.x.deathFails+s.actors.x.deathSuccess,0);
 g.startTurn(s,"y");assert.throws(()=>g.move(s,"y",[[60,55]]),/illegal move/);
 g.selectedHeal(s,"y","x",{amount:10,slot:1});assert.equal(s.actors.x.hp,10);assert(!s.actors.x.stable&&!s.actors.x.conditions.includes("incapacitated"));assert(s.actors.x.conditions.includes("prone"));
}
{
 const s=k([p("x",[60,55])]);s.actors.x.hp=10;
 boss(s);g.bossMultiattack(s,[{target:"x",name:"bite",roll:15,damage:14}]);g.endTurn(s);
 g.startTurn(s,"x");g.deathSave(s,"x",20);assert.equal(s.actors.x.hp,1);assert(s.turn.action&&s.turn.bonus);assert.equal(s.turn.move,30);
}
{
 const s=k([p("x",[60,55],{hp:20})]);s.actors.x.hp=10;
 boss(s);g.bossMultiattack(s,[{target:"x",name:"bite",roll:15,damage:30}]);assert(s.actors.x.dead);
}
{
 const s=k([p("x",[60,55],{slots:[0,1,0,0],attackLimit:2})]);s.actors.x.role="paladin";s.actors.x.lay=55;s.actors.x.freeSmite=true;s.exposureUntil=60;
 boss(s);g.endTurn(s);g.startTurn(s,"x");
 const attack={target:"boss",roll:15,damage:20,components:[["slashing",14],["radiant",6]],smite:{slot:1,amount:10}};
 g.pcMultiattack(s,"x",[structuredClone(attack),structuredClone(attack)]);
 assert.equal(s.actors.boss.hp,647);assert.equal(s.actors.x.slots[1],0);assert(!s.turn.bonus);assert(s.actors.x.freeSmite);
}
{
 const s=k([p("x",[20,55]),p("y",[35,55])]);assert(!g.lightningLine(s,"x",[1,0]));
 const t=k([p("x",[20,55]),p("y",[35,65])]);assert(g.lightningLine(t,"x",[1,0]));
 boss(t);g.endTurn(t);g.startTurn(t,"x");g.selectedSaveSpell(t,"x",{name:"lightningBolt",slot:3,amount:28,total:12,point:[1,0]});assert.equal(t.actors.boss.hp,669);assert.equal(t.actors.x.slots[3],2);
}
{
 const s=k([p("x",[20,55])]);s.actors.boss.hp=600;boss(s);g.endTurn(s);g.startTurn(s,"x");g.missile(s,"x",{slot:1,amount:9});assert.equal(s.actors.boss.hp,610);
}
let n=0;const summary={};
const boards=[["kevin",false,"Kevin"],["aurelius",false,"Aurelius default"],["aurelius","south","Aurelius south"]];
function trial(boss,clearPrism,label,party,mask,fresh,pressure,seed){
 const {s,stats,bossDamage}=opening({boss,clearPrism,party,mask,prior:!!mask,fresh,pressure,dragonMagic:boss==="aurelius",strategy:"adaptive",fullBattle:true,rounds:20,seed});
 assert(stats.combatRounds<=20);assert(s.round<=21);assert.equal(s.turn,null);assert(stats.deaths<=4&&stats.slots>=0&&stats.slots<=64&&stats.lay<=55);
 assert(stats.sealExpired<=stats.issued&&stats.activation<=2);
 assert.equal(stats.deaths,Object.values(s.actors).filter(a=>a.side==="party"&&a.dead).length);
 assert.equal(s.devices.westCabinet.stock+s.devices.eastCabinet.stock,6-stats.issued);
 for(const a of Object.values(s.actors)){assert(a.hp>=0&&a.hp<=a.max);assert(a.slots.every(x=>x>=0));if(a.dead)assert.equal(a.hp,0);if(a.stable)assert.equal(a.hp,0)}
 if(boss==="aurelius")assert(s.reserveTokens>=0&&s.reserveTokens<=3);
 if(stats.outcome.startsWith("boss-defeated"))assert.equal(s.actors.boss.hp,0);
 if(stats.outcome==="party-incapacitated")assert.equal(stats.consciousOutside,0);
 if(stats.outcome==="round-limit")assert.equal(stats.combatRounds,20);
 const key=[label,mask,fresh?"fresh":"depleted",pressure].join("/"),v=summary[key]??={n:0,bossDown:0,standingWin:0,allStanding:0,damage:0,deaths:0,revived:0,deathSaves:0,rounds:0,sealExpired:0,exposureExpired:0,interruptExpired:0,slots:0,lay:0,smite:0,limit:0};
 v.n++;v.bossDown+=Number(!s.actors.boss.hp);v.standingWin+=Number(stats.outcome==="boss-defeated");v.allStanding+=Number(stats.outcome==="boss-defeated"&&stats.consciousOutside===4);v.limit+=Number(stats.outcome==="round-limit");
 v.damage+=bossDamage;v.deaths+=stats.deaths;v.revived+=stats.revived;v.deathSaves+=stats.deathSaves;v.rounds+=stats.combatRounds;v.sealExpired+=stats.sealExpired;v.exposureExpired+=stats.exposureExpired;v.interruptExpired+=stats.interruptExpired;v.slots+=stats.slots;v.lay+=stats.lay;v.smite+=stats.smite;n++;
}
for(const [boss,clearPrism,label] of boards)for(const party of ["balanced","martial","caster"])for(const mask of [0,7])for(const seed of [1,2])trial(boss,clearPrism,label,party,mask,true,"counterplay",seed);
for(const [boss,clearPrism,label] of boards)for(const party of ["balanced","martial","caster"])for(const seed of [1,2])trial(boss,clearPrism,label,party,7,false,"counterplay",seed);
for(const [boss,clearPrism,label] of boards)for(const party of ["balanced","martial","caster"])trial(boss,clearPrism,label,party,7,true,"abilities",1);
assert(Object.values(summary).some(v=>v.bossDown>0));assert(Object.values(summary).some(v=>v.deaths>0&&v.revived>0));assert(Object.values(summary).some(v=>v.sealExpired>0&&v.exposureExpired>0&&v.interruptExpired>0));
console.log(JSON.stringify(summary));console.log(n+" conditional full-duration battles; death save, healing, smite, spell line and resource checks passed");
