import assert from "node:assert/strict";
import {createExecutioner,step,allowed,eligible,battle,portfolios} from "./executioner-turn-screen.mjs";
const pc=(id,hp=103,extra={})=>({id,hp,ac:19,role:"fighter",attackLimit:3,wind:4,...extra});
const make=(o={})=>createExecutioner({party:[pc("a"),pc("b")],verifiedPrepared:true,...o});
const ev=(s,type,data={})=>step(s,{type,...data});
const turn=(s,id,fn=()=>{})=>{ev(s,"start",{id});fn();ev(s,"end",{id})};
const notice=s=>turn(s,"boss",()=>ev(s,"notice",{audible:true}));
const bow=(s,t="a",o={})=>ev(s,"bow",{target:t,visible:true,distance:5,rolls:[1,1],mod:0,piercing:24,radiant:36,...o});
const kill=(s,id="a",o={})=>ev(s,"pcAttack",{id,visible:true,distance:5,range:5,hits:[{roll:20,bonus:9,parts:[["force",300],["slashing",100]],lethal:true}],...o});
const reject=(s,e,pattern)=>{const old=structuredClone(s);assert.throws(()=>step(s,e),pattern);assert.deepEqual(s,old)};
{
 const s=make();ev(s,"start",{id:"boss"});ev(s,"notice",{audible:true});
 reject(s,{type:"bow",target:"a",visible:true,distance:5,rolls:[1,1],mod:0},/authorized/);ev(s,"end",{id:"boss"});
 turn(s,"a",()=>ev(s,"present",{id:"a",received:true,authenticated:true,actualDocument:true,kind:"resign",targets:["a"]}));
 turn(s,"b",()=>ev(s,"present",{id:"b",received:true,authenticated:false,actualDocument:true,kind:"standdown",targets:["b"]}));
 ev(s,"start",{id:"boss"});assert(!eligible(s,"a")&&eligible(s,"b"));assert(!allowed(s,"a","sword")&&allowed(s,"b","bow"));ev(s,"end",{id:"boss"});
 turn(s,"a",()=>ev(s,"present",{id:"a",received:true,authenticated:true,actualDocument:true,kind:"restrict",targets:["b"]}));
 turn(s,"b");ev(s,"start",{id:"boss"});assert(!allowed(s,"b","bow")&&allowed(s,"b","sword"));ev(s,"end",{id:"boss"});
 turn(s,"a",()=>ev(s,"present",{id:"a",received:true,authenticated:true,actualDocument:true,kind:"standdown",targets:["a","b"]}));turn(s,"b");ev(s,"start",{id:"boss"});assert(!allowed(s,"b","sword")&&s.charter&&s.gear.clasp.issued);
}
{
 const s=make({party:[pc("a",100,{temp:40}),pc("b")],preWard:["a"]});notice(s);turn(s,"a");turn(s,"b");
 ev(s,"start",{id:"boss"});bow(s);assert.equal(s.pcs.a.hp,100);assert.equal(s.pcs.a.temp,40);assert.equal(s.pcs.a.wardUntil,0);
 reject(s,{type:"bow",target:"a",visible:true,distance:5,rolls:[1,1],mod:0},/multiattack/);
 ev(s,"sword",{target:"a",visible:true,distance:5,roll:20,slash:40,radiant:60});
 assert.equal(s.pcs.a.hp,40);ev(s,"end",{id:"boss"});
}
{
 const s=make({party:[pc("a",100),pc("b")],noticeLearned:["a"]});notice(s);turn(s,"a",()=>ev(s,"study",{id:"a",seesOrHears:true,distance:100,ally:"b",hears:true,allyDistance:5}));turn(s,"b");
 ev(s,"start",{id:"boss"});bow(s,"a",{rolls:[1,20],mod:5});assert.equal(s.pcs.a.hp,100);assert(!s.warnings.a&&s.warnings.b);
 ev(s,"end",{id:"boss"});turn(s,"a");
 ev(s,"gaze",{target:"b",visible:true,distance:120,rolls:[1,20],mod:5});assert.equal(s.pcs.b.blindUntil,66);assert(!s.warnings.b);assert.equal(s.boss.legendary,2);
 turn(s,"b");reject(s,{type:"gaze",target:"a",visible:true,distance:5,rolls:[1,1],mod:0},/gaze unavailable/);
 ev(s,"teleport",{scene:s.boss.scene,visible:true,unoccupied:true,distance:90,destination:[60,20],exactArea:true,damage:10,targets:[{id:"a",inArea:true,distance:5,rolls:[20,20],mod:5}]});
 assert.equal(s.pcs.a.hp,95);assert.equal(s.boss.legendary,1);assert.deepEqual(s.boss.position,[60,20]);
 reject(s,{type:"teleport",scene:s.boss.scene,visible:true,unoccupied:true,distance:5,destination:[30,20],exactArea:true,damage:10,targets:[]},/legendary/);
}
{
 const s=make();notice(s);turn(s,"a");turn(s,"b");ev(s,"start",{id:"boss"});assert.equal(s.boss.temp,40);
 ev(s,"gearSuppression",{key:"clasp",verified:true,on:true});assert.equal(s.boss.temp,0);ev(s,"gearSuppression",{key:"clasp",verified:true,on:false});assert.equal(s.boss.temp,0);
 ev(s,"aid",{amount:30});assert.equal(s.boss.aid,2);ev(s,"end",{id:"boss"});
 turn(s,"a",()=>kill(s));assert.equal(s.boss.body,2);assert.equal(s.boss.hp,297);assert.equal(s.boss.aid,2);assert.equal(s.boss.scene,"LOC-TE-07/alcove");assert.equal(s.boss.legendary,0);turn(s,"b",()=>reject(s,{type:"pcAttack",id:"b",visible:true,distance:5,range:5,hits:[{roll:20,bonus:9,parts:[["force",300]],lethal:true}]},/locally/));
}
{
 const s=make();notice(s);ev(s,"bell",{verified:true,inRange:true,until:60});turn(s,"a",()=>kill(s));assert(s.pending&&s.boss.dead);turn(s,"b");
 ev(s,"bell",{verified:true,inRange:false,until:60});assert.equal(s.boss.body,2);assert(!s.pending);
 reject(s,{type:"bell",verified:true,inRange:true,until:61},/bell state/);
}
{
 const s=make();notice(s);ev(s,"bell",{verified:true,inRange:true,until:60});turn(s,"a",()=>kill(s));turn(s,"b");
 ev(s,"charter",{verified:true,authorized:true,elapsed:900});assert(s.boss.dead&&!s.pending);
 ev(s,"bell",{verified:true,inRange:false,until:60});assert.equal(s.boss.body,1);
}
{
 const s=make({location:"LOC-TE-07/alcove"});notice(s);turn(s,"a",()=>kill(s));assert(s.boss.dead&&!s.pending&&s.charter);turn(s,"b");
}
{
 const s=make();notice(s);turn(s,"a",()=>ev(s,"pause",{id:"a",received:true,evidence:true}));turn(s,"b");ev(s,"start",{id:"boss"});assert(!allowed(s,"a","sword")&&allowed(s,"b","sword"));ev(s,"end",{id:"boss"});turn(s,"a",()=>reject(s,{type:"pause",id:"a",received:true,evidence:true},/unavailable/));turn(s,"b");
}
{
 const s=make({party:[pc("a"),pc("b",103,{scene:"LOC-TE-07/alcove"})]});notice(s);turn(s,"a");turn(s,"b",()=>ev(s,"alcoveAttack",{id:"b",access:true,distance:5,roll:20,bonus:9,damage:60,damageType:"slashing"}));assert.equal(s.alcove.hp,0);
 turn(s,"boss");turn(s,"a",()=>kill(s));assert(s.boss.dead&&!s.pending);
}
{
 const s=make({party:[pc("a")]});notice(s);ev(s,"bell",{verified:true,inRange:true,until:60});turn(s,"a",()=>kill(s));
 while(s.clock<54){turn(s,"boss");turn(s,"a")}
 assert(s.boss.dead&&s.pending);
 turn(s,"boss",()=>{assert.equal(s.clock,60);assert.equal(s.boss.body,2);assert(!s.pending)});
}
{
 const s=make({party:[pc("a",40)],preWard:["a"]});notice(s);turn(s,"a");ev(s,"start",{id:"boss"});
 ev(s,"sword",{target:"a",roll:20,visible:true,distance:5,slash:40,radiant:60});assert.equal(s.pcs.a.hp,1);assert(!s.pcs.a.wardUntil&&!s.pcs.a.dead);
 ev(s,"sword",{target:"a",roll:20,visible:true,distance:5,slash:40,radiant:60});assert(s.pcs.a.dead);
}
{
 const cleric=pc("a",91,{role:"cleric",slots:[0,4,3,3,3]});
 const s=make({party:[cleric,pc("b")],noticeLearned:["a"]});notice(s);turn(s,"a",()=>ev(s,"ward",{id:"a",target:"b",visible:true,distance:5}));assert.equal(s.pcs.a.slots[4],2);assert(s.pcs.b.wardUntil>s.clock);turn(s,"b");
 turn(s,"boss");turn(s,"a",()=>ev(s,"study",{id:"a",seesOrHears:true,distance:5,ally:"b",hears:true,allyDistance:5}));
 ev(s,"gaze",{target:"b",visible:true,distance:5,rolls:[1,20],mod:5});assert.equal(s.pcs.b.blindUntil,0);
 turn(s,"b");ev(s,"gearSuppression",{key:"brooch",verified:true,on:true});
 reject(s,{type:"teleport",scene:s.boss.scene,visible:true,unoccupied:true,distance:65,destination:[65,5],exactArea:true,damage:10,targets:[]},/invalid teleport/);
}
{
 const s=make({party:[pc("a")]});notice(s);turn(s,"a",()=>ev(s,"removeGear",{id:"a",key:"calibrator",distance:5,cooperation:true}));assert(s.gear.calibrator.issued);
 turn(s,"boss");turn(s,"a",()=>ev(s,"removeGear",{id:"a",key:"calibrator",distance:5,cooperation:true}));assert(!s.gear.calibrator.issued);
}
let profiles=0;
for(const hp of [100,101])for(const temp of [0,40])for(const ward of [false,true])for(const calibrated of [false,true])for(const warning of [false,true])for(const mod of [1,8])for(const rolls of [[3,20],[20,3],[3,4],[20,20]]){
 const s=make({party:[pc("a",hp,{temp})],withheld:calibrated?[]:["calibrator"],preWard:ward?["a"]:[],noticeLearned:warning?["a"]:[]});
 notice(s);turn(s,"a",()=>{if(warning)ev(s,"study",{id:"a",seesOrHears:true,distance:5})});
 ev(s,"start",{id:"boss"});bow(s,"a",{rolls,mod,piercing:24,radiant:36});
 const fail=(warning?Math.max(...rolls):rolls[0])+mod<(calibrated?24:21),p=s.pcs.a;
 assert.equal(p.dead,fail&&hp<=100&&!ward);
 if(fail&&hp<=100&&ward){assert.equal(p.hp,hp);assert.equal(p.temp,temp);assert(!p.wardUntil)}
 if(fail&&hp>100){assert.equal(p.hp,hp-Math.max(0,60-temp));assert.equal(p.temp,Math.max(0,temp-60))}
 if(!fail){assert.equal(p.hp,hp);assert.equal(p.temp,temp)}profiles++;
}
const totals={};let trials=0;
for(const portfolio of Object.keys(portfolios))for(const composition of ["balanced","martial","caster"])for(const fresh of [true,false])for(const seed of [1,2,3,4,5,6]){
 const {s,stats}=battle({portfolio,composition,fresh,seed});assert.equal(s.turn,null);assert(s.round<=20&&s.boss.aid>=0&&s.boss.lr>=0);
 for(const p of Object.values(s.pcs)){assert(p.hp>=0&&p.hp<=p.max&&p.slots.every(x=>x>=0));if(p.dead)assert(!p.hp)}
 if(stats.outcome==="restored-offsite")assert.equal(s.boss.scene,"LOC-TE-07/alcove");
 if(stats.outcome==="permanent-defeat")assert(s.boss.dead&&!s.pending);
 const k=portfolio+"/"+(fresh?"fresh":"depleted"),v=totals[k]??={n:0,first:0,restored:0,permanent:0,incapacitated:0,limit:0,standing:0,deaths:0,ward:0,bow:0,damage:0,rounds:0,aid:0};
 v.n++;v.first+=Number(stats.firstDeath);v.restored+=Number(stats.outcome==="restored-offsite");v.permanent+=Number(stats.outcome==="permanent-defeat");v.incapacitated+=Number(stats.outcome==="party-incapacitated");v.limit+=Number(stats.outcome==="round-limit");v.standing+=stats.standing;v.deaths+=stats.deaths;v.ward+=s.log.filter(e=>e.type==="ward").length;v.bow+=s.log.filter(e=>e.type==="save"&&e.kind==="bow").length;v.damage+=s.log.filter(e=>e.type==="boss-damage").reduce((n,e)=>n+e.hp,0);v.rounds+=stats.rounds;v.aid+=3-s.boss.aid;trials++;
}
assert(totals["raw/fresh"].bow>0);assert.equal(totals["method/fresh"].bow,0);
console.log(JSON.stringify(totals));console.log(profiles+" actual Bow threshold profiles; "+trials+" conditional four-PC turns; directed mandate, gear, legend, lifecycle and restoration checks passed");
