import assert from 'node:assert/strict';
import * as g from './spatial-combat-screen.mjs';
import {opening} from './spatial-party-opening.mjs';
const make=()=>{const s=g.create("kevin",{lifeCycle:true,tacticalSeed:1,pcs:[{id:"w",pos:[60,55],ac:15,initiative:10},{id:"c",pos:[55,55],initiative:9},{id:"p",pos:[55,60],initiative:8}]});s.actors.w.role="wizard";s.actors.c.role="cleric";s.actors.p.role="paladin";return s};
{
 const s=make();g.beginRound(s);g.startTurn(s,"boss");
 // Natural 1 always misses; a reachable noncritical hit against AC 15
 // cannot be shielded versus Kevin's +19 unless explicit cover applies.
 // Use Aurelius guiding roll or selected cover to make a real Shield window.
 g.bossMultiattack(s,[{name:"bite",target:"w",roll:2,damage:14,coverBonus:5},{name:"tail",target:"w",roll:2,damage:13,coverBonus:5}]);
 assert.equal(s.actors.w.hp,100);assert.equal(s.actors.w.slots[1],3);assert(!s.actors.w.reaction);assert.equal(s.log.filter(e=>e.type==="shield").length,1);
 g.endTurn(s);g.startTurn(s,"w");assert(!s.actors.w.shield&&s.actors.w.reaction);g.endTurn(s);
 g.startTurn(s,"c");assert.throws(()=>g.castBless(s,"c",["w","w"]),/targets/);assert.equal(s.actors.c.slots[1],4);
 g.castBless(s,"c",["w","c","p"]);assert(g.blessed(s,"w"));assert.throws(()=>g.selectedHeal(s,"c","w",{slot:1,bonus:true,range:60,amount:8}),/resource/);assert.equal(s.actors.c.slots[1],3);assert.equal(g.aura(s,"w"),3);g.endTurn(s);
 g.startTurn(s,"p");g.endTurn(s);
 g.beginRound(s);g.startTurn(s,"boss");s.actors.c.hp=10;
 g.bossMultiattack(s,[{name:"bite",target:"c",roll:20,damage:14}]);assert(!g.blessed(s,"w"));assert(!s.actors.c.conc);
}
{
 const s=make();g.beginRound(s);g.startTurn(s,"boss");g.endTurn(s);g.startTurn(s,"w");g.endTurn(s);g.startTurn(s,"c");g.castBless(s,"c",["w","c"]);g.endTurn(s);g.startTurn(s,"p");g.endTurn(s);
 // Actual expiry, concentration damage including temporary HP, capped DC.
 g.beginRound(s);g.startTurn(s,"boss");s.actors.c.temp=100;
 g.bossMultiattack(s,[{name:"bite",target:"c",roll:20,damage:100}]);assert.equal(s.actors.c.hp,100);assert(s.log.some(e=>e.type==="concentration-save"&&e.dc===30));assert(!g.blessed(s,"w"));
}
{
 const s=make();g.beginRound(s);g.startTurn(s,"boss");g.endTurn(s);g.startTurn(s,"w");g.endTurn(s);g.startTurn(s,"c");g.castBless(s,"c",["w","c"]);g.endTurn(s);g.startTurn(s,"p");g.endTurn(s);
 for(let i=2;i<=11;i++)g.beginRound(s);
 assert(!g.blessed(s,"w")&&!s.actors.c.conc);assert(s.log.some(e=>e.type==="bless-expired"));
 s.actors.p.pos=[30,55];assert.equal(g.aura(s,"w"),0);s.actors.p.pos=[55,60];s.actors.p.hp=0;assert.equal(g.aura(s,"w"),0);
}
assert.throws(()=>opening({tactics:true}),/full battle/);
const totals={};let n=0;
for(const [boss,clearPrism,label] of [["kevin",false,"Kevin"],["aurelius",false,"Aurelius default"],["aurelius","south","Aurelius south"]])
 for(const party of ["balanced","martial","caster"])for(const [mask,fresh,pressure,seeds] of [[0,true,"counterplay",[1,2]],[7,true,"counterplay",[1,2]],[7,false,"counterplay",[1,2]],[7,true,"abilities",[1]]])
 for(const seed of seeds)for(const tactics of [false,true]){
 const {s,stats,bossDamage}=opening({boss,clearPrism,party,mask,prior:!!mask,fresh,pressure,dragonMagic:boss==="aurelius",strategy:"adaptive",fullBattle:true,tactics,rounds:20,seed});
 const key=[label,mask,fresh?"fresh":"depleted",pressure,tactics?"enhanced":"baseline"].join("/");
 const v=totals[key]??={n:0,win:0,all:0,damage:0,deaths:0,revived:0,shields:0,bless:0,conc:0,limit:0,slots:0};
 v.n++;v.win+=Number(stats.outcome==="boss-defeated");v.all+=Number(stats.outcome==="boss-defeated"&&stats.consciousOutside===4);v.damage+=bossDamage;v.deaths+=stats.deaths;v.revived+=stats.revived;v.limit+=Number(stats.outcome==="round-limit");v.slots+=stats.slots;
 for(const e of s.log){if(e.type==="shield")v.shields++;if(e.type==="bless")v.bless++;if(e.type==="concentration-save")v.conc++}
 assert(s.turn===null&&stats.combatRounds<=20);assert(Object.values(s.actors).every(a=>a.slots.every(x=>x>=0)&&a.hp>=0&&a.hp<=a.max));n++;
 }
const values=Object.entries(totals),sum=(mode,field)=>values.filter(([k])=>k.endsWith(mode)).reduce((n,[,v])=>n+v[field],0);
assert.equal(sum("baseline","win"),7);assert.equal(sum("baseline","all"),1);assert.equal(sum("baseline","bless"),0);assert(sum("enhanced","bless")>0&&sum("enhanced","conc")>0);
console.log(JSON.stringify(totals));console.log(n+" paired tactical battles; resource and support checks passed");
