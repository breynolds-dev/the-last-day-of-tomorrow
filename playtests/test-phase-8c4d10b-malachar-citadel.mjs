import assert from 'node:assert/strict';
import {createCitadel,citadelStep,measure,coneTargets,pathTo,housings,G,T,E} from './malachar-citadel-screen.mjs';
import {anchorActive} from './malachar-turn-screen.mjs';
import {safe,assertEnergy} from '../dm/runtime/state.mjs';
const party=[{id:'a',hp:103,ac:19,role:'fighter',attackLimit:3,wind:4,scene:G,pos:[15,10,0]},{id:'b',hp:103,ac:20,role:'paladin',attackLimit:2,lay:55,scene:G,pos:[65,10,0]},{id:'c',hp:91,ac:18,role:'cleric',slots:[0,4,3,3,3,2,1],scene:E,pos:[30,25,0]},{id:'d',hp:68,ac:15,role:'wizard',slots:[0,4,3,3,3,2,1],scene:E,pos:[25,30,0]}];
const make=(opts={})=>createCitadel({party,bossPos:[40,30,0],scene:G,verified:true,...opts});
const go=(s,type,e={})=>citadelStep(s,{type,...e});
const start=(s,id)=>go(s,'start',{id,recharge:1}),end=(s,id)=>go(s,'end',{id});
const reject=(s,f)=>{const old=structuredClone(s);assert.throws(f);assert.deepEqual(s,old)};
const round=(s,fn=()=>{})=>{for(const id of s.combat.order){start(s,id);const p=id==='boss'?s.combat.boss:s.combat.pcs[id];if(p.hp&&!p.dead)fn(id);else if(id!=='boss'&&!p.dead&&!p.stable)go(s,'deathSave',{id,roll:20});end(s,id)}go(s,'roundBoundary')};
const cut=(s,id,key)=>go(s,'disconnect',{id,key,access:true,distance:0});
const op=(s,id,operation,extra={})=>go(s,'control',{id,operation,...extra});
{
 const s=make({party:party.map(p=>p.id==='a'?{...p,pos:[20,20,0]}:p),bossPos:[40,20,0]});
 assert.equal(measure(s,'boss','a').visible,false);assert.equal(measure(s,'boss','c').distance,Infinity);
 assert(!coneTargets(s,[10,20,0]).includes('a'));
 start(s,'boss');reject(s,()=>go(s,'pwk',{target:'a',distance:0,visible:true}));reject(s,()=>go(s,'pwk',{target:'c',distance:0,visible:true}));
 reject(s,()=>go(s,'move',{id:'boss',path:[[35,20,0],[30,20,0],[25,20,0]]}));go(s,'move',{id:'boss',path:[[40,20,5],[40,20,10],[40,20,15],[40,20,20],[40,25,20],[40,30,20]]});
 assert(measure(s,'boss','a').visible);end(s,'boss');
 start(s,'a');reject(s,()=>go(s,'travel',{id:'a',scene:E,verified:true,actualTravel:true}));reject(s,()=>go(s,'attack',{id:'a',range:5,visible:true,distance:0,hits:[{rolls:[20,20],bonus:9,damage:100}]}));end(s,'a');
 reject(s,()=>go(s,'teleport',{destination:[40,30,0],scene:E}));
 go(s,'teleport',{destination:[40,35,0],scene:G});assert.deepEqual(s.pos.boss,[40,35,0]);
}
{
 const s=make({bossPos:[40,5,0],party:party.map(p=>p.id==='a'?{...p,pos:[40,20,0]}:p.id==='b'?{...p,pos:[45,25,0]}:p)});
 assert.deepEqual(coneTargets(s,[40,40,0]),['a','b']);start(s,'boss');
 reject(s,()=>go(s,'catastrophe',{aim:[40,40,0],telegraphed:true,damage:20,saves:[{id:'a',rolls:[1,1],mod:0}]}));
 go(s,'catastrophe',{aim:[40,40,0],telegraphed:true,damage:20,saves:['a','b'].map(id=>({id,rolls:[1,1],mod:0}))});assert.equal(s.combat.pcs.a.hp,83);assert.equal(s.combat.pcs.c.hp,91);
}
{
 const s=make({cut:['form','life'],swordHolder:'a',bossPos:[20,10,0]});
 round(s,id=>{if(id==='a')go(s,'attack',{id,range:5,attuned:true,hits:[{rolls:[20,20],bonus:9,damage:0,execute:true}]});if(id==='c')op(s,id,'source-off')});
 assert(s.combat.boss.dead&&s.runtime.energy.sourceConnected&&s.runtime.energy.stored===9004);
 reject(s,()=>start(s,'a'));round(s,id=>{if(id==='c')op(s,id,'source-off')});
 assert(!s.runtime.energy.sourceConnected&&!s.combat.sourceConnected&&s.runtime.energy.stored===9008&&anchorActive(s.combat,'power'));
 round(s,id=>{if(id==='c')op(s,id,'release',{consent:true,warned:true})});assert.equal(s.runtime.status,'active');
 for(let i=0;i<100;i++)round(s,id=>{if(id==='c')op(s,id,'outlet',{sink:'contain'})});
 assert.equal(s.runtime.energy.transfer,'contain');assert.equal(s.runtime.energy.stored,9008);assert(!safe(s.runtime));
 while(!safe(s.runtime))round(s);
 assert.equal(s.runtime.energy.contained,9008);assert.equal(s.runtime.energy.stored,0);assert.equal(s.runtime.status,'active');
 round(s,id=>{if(id==='d')op(s,id,'release',{consent:true,warned:true})});
 assert.equal(s.runtime.status,'victory');assert.equal(s.operations,104);assertEnergy(s.runtime);assert.equal(s.runtime.clock,s.start+s.completed*6);
}
{
 const s=make({scene:E,bossPos:[30,35,0]});
 round(s,id=>{if(id==='c')op(s,id,'source-off')});assert(s.job);
 start(s,'boss');go(s,'pwk',{target:'c'});assert(s.combat.pcs.c.dead&&s.runtime.world.pcs.find(p=>p.id==='c').dead&&!s.job&&!s.runtime.pending.length);end(s,'boss');
 for(const id of ['a','b','c','d']){start(s,id);if(id==='d')op(s,id,'source-off');end(s,id)}go(s,'roundBoundary');assert(s.runtime.energy.sourceConnected);
 round(s,id=>{if(id==='d')op(s,id,'source-off')});assert(!s.runtime.energy.sourceConnected&&s.runtime.energy.stored===9012);
}
{
 const s=make({scene:T,bossPos:[50,55,0],party:party.map(p=>p.id==='a'?{...p,scene:T,pos:[50,30,0]}:p)});
 round(s,id=>{if(id==='a')op(s,id,'source-off')});
 start(s,'boss');end(s,'boss');start(s,'a');go(s,'move',{id:'a',path:[[50,25,0],[50,20,0]]});reject(s,()=>op(s,'a','source-off'));end(s,'a');
 for(const id of ['b','c','d']){start(s,id);end(s,id)}reject(s,()=>go(s,'roundBoundary'));assert(s.runtime.energy.sourceConnected);
}
{
 const s=make({bossPos:[20,10,0],bellHolder:'b',swordHolder:'a',party:party.map(p=>p.id==='b'?{...p,pos:[35,10,0]}:p)});
 round(s,id=>{if(id==='b')go(s,'bell',{id,magicLegal:true});});
 assert(!anchorActive(s.combat,'form'));start(s,'boss');end(s,'boss');start(s,'a');go(s,'attack',{id:'a',range:5,attuned:true,hits:[{rolls:[20,20],bonus:9,damage:0,execute:true}]});end(s,'a');
 start(s,'b');go(s,'move',{id:'b',path:[[40,10,0],[45,10,0],[50,10,0],[55,10,0]]});assert(anchorActive(s.combat,'life'));end(s,'b');
 for(const id of ['c','d']){start(s,id);end(s,id)}go(s,'roundBoundary');start(s,'boss');assert.equal(s.combat.boss.body,2);assert.deepEqual(s.pos.boss,[40,30,0]);
}
{
 const s=make({scene:T,bossPos:[50,40,0],cut:['form'],party:party.map(p=>p.id==='a'?{...p,scene:T,pos:[50,30,0]}:p.id==='b'?{...p,scene:T,pos:[55,40,0]}:p)});
 round(s,id=>{if(id==='a')op(s,id,'source-off');if(id==='b')go(s,'attack',{id,range:5,hits:[{rolls:[20,20],bonus:9,damage:150}]})});
 assert.equal(s.combat.boss.hp,300);assert(s.combat.sourceConnected);
 start(s,'boss');assert.equal(s.combat.boss.hp,400);end(s,'boss');
 for(const id of ['a','b','c','d']){start(s,id);if(id==='a')op(s,id,'source-off');end(s,id)}go(s,'roundBoundary');
 assert(!s.combat.sourceConnected&&anchorActive(s.combat,'power'));
 start(s,'boss');assert.equal(s.combat.boss.hp,400);
}

// Selected finite tactical policy, no arbitrary teleport ally or remote target.
const rows=[];
for(const policy of ['raw','local-cut','prior-cut','split'])for(const fresh of [true,false])for(let seed=1;seed<=8;seed++){
 let rng=seed;const die=n=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return 1+Math.floor(rng/4294967296*n)},dice=(n,d)=>Array.from({length:n},()=>die(d)).reduce((a,b)=>a+b,0),rolls=()=>[die(20),die(20)];
 const ps=party.map((p,i)=>({...p,hp:fresh?p.hp:Math.floor(p.hp/2),scene:policy==='split'&&i>=2?E:G,pos:policy==='split'||i<2?p.pos:i===2?[10,45,0]:[60,45,0]}));
 const s=make({party:ps,cut:policy==='prior-cut'||policy==='split'?['life','form',...(policy==='prior-cut'?['power']:[])]:[]});
 const c=()=>s.combat,p=id=>c().pcs[id],alive=id=>p(id).hp>0&&!p(id).dead,local=()=>Object.keys(c().pcs).filter(id=>alive(id)&&p(id).scene===c().boss.scene);
 function eligible(id,max){const m=measure(s,'boss',id);return m.visible&&m.distance<=max}
 const move=(id,goal,range)=>{const path=pathTo(s,id,goal,range);if(path.length)go(s,'move',{id,path})};
 const attack=(type,id)=>{const rr=rolls();const crit=(p(id).prone&&measure(s,'boss',id).distance<=5?Math.max(...rr):rr[0])===20;go(s,type,{target:id,rolls:rr,damage:dice(crit?18:9,8)+8})};
 let outcome='cap';
 for(let i=0;i<20;i++){
  for(const id of c().order){
   if(s.runtime.status!=='active')break;
   go(s,'start',{id,recharge:die(6)});const a=id==='boss'?c().boss:p(id);
   if(a.hp&&!a.dead&&c().turn.action){
    if(id==='boss'){
     let targets=local().sort((a,b)=>p(a).hp-p(b).hp);
     if(targets.length){
      move(id,s.pos[targets[0]],10);
      targets=targets.filter(k=>eligible(k,60));
      const k=targets[0],areas=targets.map(k=>({aim:s.pos[k],ids:coneTargets(s,s.pos[k])})).sort((a,b)=>b.ids.length-a.ids.length);
      if(k&&c().boss.spells.pwk&&p(k).hp<=100)go(s,'pwk',{target:k});
      else if(c().boss.catastrophe&&areas[0]?.ids.length>=2)go(s,'catastrophe',{aim:areas[0].aim,telegraphed:true,damage:dice(20,6),saves:areas[0].ids.map(id=>({id,rolls:rolls(),mod:2}))});
      else if(k&&c().boss.spells.disintegrate)go(s,'disintegrate',{target:k,rolls:rolls(),mod:2,damage:dice(10,6)+40});
      else for(let j=0;j<2;j++){const k=local().find(k=>eligible(k,10));if(k)attack('scepter',k)}
     }
    }else{
     if(a.prone)go(s,'stand',{id});
     if(policy==='split'&&a.scene===E&&s.runtime.energy.sourceConnected&&(!s.job||s.job.actor===id)){move(id,[30,30,0],5);if(measure(s,id,id).visible&&Math.max(...s.pos[id].map((n,i)=>Math.abs(n-[30,30,0][i])))<=5)op(s,id,'source-off')}
     else if(policy==='local-cut'&&a.scene===G&&c().anchors[{a:'life',b:'form',c:'power',d:'rule'}[id]].connected){const key={a:'life',b:'form',c:'power',d:'rule'}[id];move(id,housings[key],5);if(Math.max(...s.pos[id].map((n,i)=>Math.abs(n-housings[key][i])))<=5)cut(s,id,key)}
     else if(c().boss.hp&&a.scene===c().boss.scene){const range=a.role==='wizard'?150:a.role==='cleric'?80:5;move(id,s.pos.boss,range);if(eligible(id,range))go(s,'attack',{id,range,hits:Array.from({length:a.attackLimit??1},()=>{const rr=rolls();return {rolls:rr,bonus:a.role==='fighter'||a.role==='paladin'?9:6,damage:dice(rr[0]===20?2:1,8)+5}})})}
    }
   }else if(id!=='boss'&&!a.dead&&!a.hp&&!a.stable)go(s,'deathSave',{id,roll:die(20)});
   if(s.runtime.status!=='active')break;
   end(s,id);
   if(id!=='boss'&&c().after&&c().boss.hp&&c().boss.legendary){const k=local().find(k=>eligible(k,10));const far=local().find(k=>eligible(k,60));if(k&&!c().boss.legendaryScepter)attack('legendScepter',k);else if(far)go(s,'rebuke',{target:far,rolls:rolls(),mod:3,damage:dice(6,8)})}
  }
  if(s.runtime.status!=='active'){outcome=s.runtime.status;break}
  go(s,'roundBoundary');
  if(!c().boss.hp&&!c().boss.pending){outcome='body-defeat';break}
  if(!local().length&&(policy!=='split'||!s.runtime.energy.sourceConnected||!['c','d'].some(alive))){outcome='no-local-standing';break}
 }
 assertEnergy(s.runtime);assert.equal(s.runtime.clock,s.start+s.completed*6);
 rows.push({policy,fresh,outcome,off:!s.runtime.energy.sourceConnected,damage:c().log.filter(x=>x.type==='boss-damage').reduce((n,x)=>n+x.hp,0),cuts:Object.values(c().anchors).filter(x=>!x.connected).length});
}
console.log(JSON.stringify(Object.fromEntries(['raw','local-cut','prior-cut','split'].flatMap(policy=>[true,false].map(fresh=>{const rr=rows.filter(x=>x.policy===policy&&x.fresh===fresh);return [policy+'-'+fresh,{off:rr.filter(x=>x.off).length,damage:rr.reduce((n,x)=>n+x.damage,0),cuts:rr.reduce((n,x)=>n+x.cuts,0),outcomes:rr.map(x=>x.outcome)}]})))));
console.log('64 conditional spatial trials; synchronized control actions, energy transfer and release passed');
