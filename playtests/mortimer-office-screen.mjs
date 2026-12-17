// Conditional office-board extension. Does not infer permission or offsite travel.
import {createMortimer,step,endpoints} from './mortimer-turn-screen.mjs';
import {parties} from './mixed-party-screen.mjs';
import {shortest} from '../finale/routes/route-engine.mjs';
import {readFileSync} from 'node:fs';
const OFFICE=endpoints.M2;
const world=JSON.parse(readFileSync(new URL('../world/locations.json',import.meta.url)));
const travel=JSON.parse(readFileSync(new URL('../world/travel.json',import.meta.url)));
const check=(x,m)=>{if(!x)throw Error(m)};
const key=p=>p.join(",");
const eq=(a,b)=>a&&b&&key(a)===key(b);
const dist=(a,b)=>Math.max(Math.abs(a[0]-b[0]),Math.abs(a[1]-b[1]));
export const objects={capacitor:[20,25],rack:[5,25],switchboard:[35,15],M2:[35,30]};
const furniture=[[20,25],[10,15],[35,15],[35,30]];
const shelves=Array.from({length:7},(_,i)=>[5,5*(i+1)]);
const blocked=p=>[...furniture,...shelves].some(q=>eq(p,q));
const grid=p=>Array.isArray(p)&&p.length===2&&p.every(v=>Number.isInteger(v)&&v>=5&&v<=35&&v%5===0);
const actors=s=>[["boss",s.boss],...Object.entries(s.pcs)];
const here=(s,id)=>id==="boss"?s.boss:s.pcs[id];
const at=(s,id)=>here(s,id)?.location===OFFICE?s.office.pos[id]:null;
const living=(s,id)=>here(s,id)?.hp>0;
const occupied=(s,p,id)=>actors(s).some(([x,a])=>x!==id&&a.location===OFFICE&&(x==="boss"?a.status!=="dead":!a.dead)&&eq(at(s,x),p));
const legal=(s,p,id)=>grid(p)&&!blocked(p)&&!occupied(s,p,id);
function ray(a,b){
 const n=dist(a,b)/5,out=[];
 for(let i=1;i<n;i++){const p=a.map((v,j)=>5*Math.round((v+(b[j]-v)*i/n)/5));if(!eq(p,a)&&!eq(p,b)&&!out.some(q=>eq(p,q)))out.push(p)}
 return out;
}
function sight(s,a,b,from,to){
 if(!a||!b)return {distance:Infinity,visible:false,cover:0};
 const between=ray(a,b),visible=!between.some(p=>shelves.some(q=>eq(p,q)));
 const cover=between.some(p=>furniture.some(q=>eq(p,q))||actors(s).some(([id,a])=>id!==from&&id!==to&&a.location===OFFICE&&(id==="boss"?a.status!=="dead":!a.dead)&&eq(p,at(s,id))))?2:0;
 return {distance:dist(a,b),visible,cover};
}
export const measure=(s,from,to)=>sight(s,at(s,from),at(s,to),from,to);
export const toObject=(s,id,k)=>sight(s,at(s,id),objects[k],id,null);
export function createOffice(options){
 const s=createMortimer(options);
 s.office={pos:{boss:[20,30],...Object.fromEntries(options.party.map(p=>[p.id,[...p.pos]]))}};
 for(const [id,p] of Object.entries(s.office.pos))check(legal(s,p,id),"invalid office position "+id);
 return s;
}
function ready(s,id){check(s.turn?.id===id&&living(s,id)&&at(s,id),"not active in office");return s.turn}
function enemies(s,id){return actors(s).filter(([x])=>(x==="boss")!==(id==="boss")&&living(s,x)&&at(s,x)).map(([x])=>x)}
// Selected safe walking policy does not adjudicate opportunity attacks: it rejects
// leaving a threatened square unless Disengaged or teleporting. No free escape.
function safeStep(s,id,a,b,disengaged){return disengaged||!enemies(s,id).some(x=>dist(a,at(s,x))<=5&&dist(b,at(s,x))>5)}
export function approach(s,id,goal,range=5){
 const start=at(s,id),t=ready(s,id),queue=[{p:start,path:[]}],seen=new Set([key(start)]);
 while(queue.length){
  const cur=queue.shift(),m=sight(s,cur.p,goal,id,null);
  if(m.visible&&m.distance<=range)return cur.path;
  if(cur.path.length*5>=t.move)continue;
  for(const dx of [-5,0,5])for(const dy of [-5,0,5]){
   if(!dx&&!dy)continue;const p=[cur.p[0]+dx,cur.p[1]+dy];
   if(!legal(s,p,id)||seen.has(key(p))||!safeStep(s,id,cur.p,p,t.disengaged))continue;
   seen.add(key(p));queue.push({p,path:[...cur.path,p]});
  }
 }
 return null;
}
function area(s,spell,dir){
 const origin=at(s,"boss"),norm=Math.hypot(...dir);check(norm>0&&Number.isFinite(norm),"invalid direction");const u=dir.map(v=>v/norm);
 return Object.keys(s.pcs).filter(id=>{const p=at(s,id);if(!p||s.pcs[id].dead||!measure(s,"boss",id).visible)return false;
  const q=p.map((v,i)=>v-origin[i]),f=q[0]*u[0]+q[1]*u[1],side=Math.abs(q[0]*u[1]-q[1]*u[0]);
  return f>0&&f<=(spell==="cone"?60:100)&&(spell==="cone"?side<=f/2+1e-8:side<=2.5+1e-8)
 });
}
export const areaTargets=area;
function consume(s,id,kind){const t=ready(s,id);check(t[kind],"resource action spent");t[kind]=false}
function damageLifecycle(s,before){
 for(const [id,p] of Object.entries(s.pcs)){
  if(p.dead)continue;
  if(before[id]>0&&p.hp===0&&!p.dead){p.fails=0;p.success=0;p.stable=false;p.prone=true}
 }
}
function apply(s,e){
 const p=here(s,e.id),t=s.turn;
 if(e.type==="start"){
  const prior=s.boss.body;step(s,e);
  if(e.id==="boss"&&s.boss.body!==prior){
   if(s.boss.location===OFFICE){const pos=[[30,30],[35,25],[30,35],[35,35],[30,25]].find(x=>legal(s,x,"boss"));check(pos,"no verified return square");s.office.pos.boss=pos}
   else s.office.pos.boss=null;
  }
  s.turn.move=30;s.turn.slotted=false;s.turn.disengaged=false;return;
 }
 if(e.type==="move"){
  const turn=ready(s,e.id);check(!p.prone,"stand before walking");check(Array.isArray(e.path)&&e.path.length*5<=turn.move,"movement budget");
  for(const dest of e.path){const old=at(s,e.id);check(legal(s,dest,e.id)&&dist(old,dest)===5&&safeStep(s,e.id,old,dest,turn.disengaged),"illegal movement or unresolved opportunity");s.office.pos[e.id]=dest;turn.move-=5}
  return;
 }
 if(e.type==="stand"){check(p.prone&&ready(s,e.id).move>=15,"stand unavailable");p.prone=false;t.move-=15;return}
 if(e.type==="disengage"){consume(s,e.id,"action");t.disengaged=true;return}
 if(e.type==="misty"){
  check(e.id==="boss"&&s.boss.uses.misty>0&&legal(s,e.pos,"boss")&&sight(s,at(s,"boss"),e.pos,"boss",null).visible&&dist(at(s,"boss"),e.pos)<=30,"misty step unavailable");
  consume(s,"boss","bonus");s.boss.uses.misty--;s.office.pos.boss=e.pos;return;
 }
 if(e.type==="heal"){
  const target=s.pcs[e.target],m=measure(s,e.id,e.target);
  check(p&&target&&!target.dead&&m.visible&&Number.isInteger(e.amount)&&e.amount>0,"healing unavailable");
  if(e.kind==="wind"){check(e.id===e.target&&p.role==="fighter"&&p.wind>0&&e.amount>=12&&e.amount<=21,"wind unavailable");consume(s,e.id,"bonus");p.wind--}
  else if(e.kind==="lay"){check(p.role==="paladin"&&p.lay>=e.amount&&m.distance<=5,"lay unavailable");consume(s,e.id,"bonus");p.lay-=e.amount}
  else {check(e.kind==="word"&&p.role==="cleric"&&[1,2,3].includes(e.slot)&&p.slots[e.slot]>0&&!t.slotted&&m.distance<=60&&e.amount>=2*e.slot+5&&e.amount<=8*e.slot+5,"word unavailable");consume(s,e.id,"bonus");p.slots[e.slot]--;t.slotted=true}
  const down=!target.hp;target.hp=Math.min(target.max,target.hp+e.amount);
  if(down){target.fails=0;target.success=0;target.stable=false;s.log.push({type:"revived",id:e.target,round:s.round})}return;
 }
 if(e.type==="calibration"){
  // Actual five-minute agreement already completed in the external ledger.
  check(!s.turn&&e.verified===true&&e.elapsed>=300&&e.consent===true&&s.boss.location===OFFICE&&s.boss.status==="alive"&&!s.office.calibration,"calibration not agreed");
  s.office.calibration={until:null};return;
 }
 if(e.type==="reconnect"){
  const f=s.fixtures[e.key],c=s.office.calibration,m=toObject(s,e.id,e.key);
  check(f&&["capacitor","rack"].includes(e.key)&&!f.connected&&f.hp>0&&c?.until!==null&&c?.until!==undefined&&s.clock>=c.until&&f.calibrated===true&&m.visible&&m.distance<=5&&(e.id==="boss"||e.authorized===true),"reconnection unavailable");
  consume(s,e.id,"action");f.reconnect=(f.reconnect??0)+1;if(f.reconnect===2){f.connected=true;f.calibrated=false;f.reconnect=0}return;
 }
 if(e.type==="repair"){
  const f=s.fixtures[e.key],m=toObject(s,"boss",e.key);
  check(!s.turn&&f&&f.hp>0&&!f.connected&&s.boss.status==="alive"&&m.visible&&m.distance<=5&&e.verified===true&&e.elapsed>=900&&e.tools===true,"repair not established");
  f.connected=true;f.progress=0;f.calibrated=false;f.reconnect=0;return;
 }
 if(e.type==="deathSave"){
  check(p&&e.id!=="boss"&&t?.id===e.id&&!p.hp&&!p.dead&&!p.stable&&!t.deathSaved&&Number.isInteger(e.roll)&&e.roll>=1&&e.roll<=20,"death save unavailable");t.deathSaved=true;
  if(e.roll===20){p.hp=1;p.fails=0;p.success=0;t.action=true;t.bonus=true}
  else if(e.roll<10){p.fails+=(e.roll===1?2:1);if(p.fails>=3)p.dead=true}
  else if(++p.success>=3){p.stable=true;p.fails=0;p.success=0}
  return;
 }
 if(e.type==="end"&&e.id!=="boss"&&!p.hp&&!p.dead&&!p.stable)check(t.deathSaved,"death save required");
 if(e.type==="pcMulti"||e.type==="pcAttack"){
  const m=measure(s,e.id,"boss");
  if(e.type==="pcMulti")e={...e,attacks:e.attacks.map(a=>({...a,...m}))};else e={...e,...m};
 }else if(e.type==="pcSpell"){
  const m=measure(s,e.id,"boss");
  check(m.visible&&m.distance<=e.range&&[60,100,150].includes(e.range),"spell range");
  if(e.slot){check(p.slots[e.slot]>0&&!t.slotted,"spell slot unavailable")}
  e={...e,...m};const i=s.log.length;step(s,e);
  if(e.slot&&!s.log.slice(i).some(x=>x.type==="counterspell"&&x.success)){s.pcs[e.id].slots[e.slot]--;s.turn.slotted=true}return;
 }else if(e.type==="burst"){const m=measure(s,"boss",e.target);e={...e,...m,halfCover:m.cover===2}}
 else if(e.type==="cut"||e.type==="destroy"){const m=toObject(s,e.id,e.key);check(m.visible,"fixture not visible");e={...e,distance:m.distance}}
 else if(e.type==="study"){const m=measure(s,e.id,"boss");e={...e,...m,allyDistance:e.ally?measure(s,e.id,e.ally).distance:undefined}}
 else if(e.type==="areaSpell"){
  const ids=area(s,e.spell,e.direction);check(ids.length&&Object.keys(e.saves).length===ids.length&&ids.every(x=>Number.isInteger(e.saves[x])),"area targets mismatch");
  e={...e,targets:ids.map(id=>({id,...measure(s,"boss",id),inArea:true,total:e.saves[id]}))};
 }
 const before=Object.fromEntries(Object.entries(s.pcs).map(([id,p])=>[id,p.hp]));
 if(e.type==="cut"&&e.calibration===true)check(s.office.calibration&&s.office.calibration.until===null&&["capacitor","rack"].includes(e.key)&&(e.id==="boss"||e.authorized===true),"calibration cutoff unavailable");
 step(s,e);
 if(e.type==="cut"&&e.calibration===true&&!s.fixtures[e.key].connected){
  s.fixtures[e.key].calibrated=true;
  if(["capacitor","rack"].every(k=>s.fixtures[k].calibrated))s.office.calibration.until=s.clock+600;
 }
 if(e.type==="areaSpell")for(const x of e.targets){const p=s.pcs[x.id],amount=x.total>=17?Math.floor(e.damage/2):e.damage;if(p.dead)continue;if(amount-before[x.id]>=p.max){p.dead=true;p.hp=0;p.stable=false}else if(!before[x.id]){p.stable=false;if(++p.fails>=3)p.dead=true}}
 if(e.type==="burst"&&s.log.at(-1)?.hit){const p=s.pcs[e.target],amount=e.damage+(s.log.at(-1).rack?e.rack:0);if(amount-before[e.target]>=p.max){p.dead=true;p.hp=0;p.stable=false}}
 damageLifecycle(s,before);
}
export function officeStep(s,e){const next=structuredClone(s);apply(next,e);Object.assign(s,next);return s}
export function pursuitBounds(flags=[]){return Object.fromEntries(Object.entries(endpoints).map(([k,loc])=>[k,shortest(travel,world,OFFICE,loc,flags)]))}

const HP={fighter:103,paladin:103,cleric:91,wizard:68},AC={fighter:19,paladin:20,cleric:18,wizard:15};
const starts=[[15,5],[20,5],[25,5],[25,10]];
export const portfolios={
 none:{disabled:[],fixturesOff:[],study:false},
 inFight:{disabled:[],fixturesOff:[],study:true,cut:true},
 fixtures:{disabled:[],fixturesOff:["capacitor","rack","switchboard"],study:true},
 localReturn:{disabled:["M1"],fixturesOff:["capacitor","rack","switchboard"],study:true},
 isolated:{disabled:Object.keys(endpoints),fixturesOff:["capacitor","rack","switchboard"],study:true}
};
export function battle({composition="balanced",portfolio="none",fresh=true,seed=1,rounds=20}={}){
 check(parties[composition]&&portfolios[portfolio]&&Number.isInteger(rounds)&&rounds>0&&rounds<=20,"invalid trial");
 let rng=seed>>>0;const die=n=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return 1+Math.floor(rng/4294967296*n)},dice=(n,s)=>Array.from({length:n},()=>die(s)).reduce((a,b)=>a+b,0);
 const roll=(dis=false,adv=false)=>{const a=die(20);return dis===adv?a:dis?Math.min(a,die(20)):Math.max(a,die(20))};
 const profile=portfolios[portfolio],party=parties[composition].map((role,i)=>({id:"p"+i,role,location:OFFICE,pos:starts[i],hp:HP[role],ac:AC[role],attackLimit:role==="fighter"?3:role==="paladin"?2:1,initiative:die(20)+(role==="wizard"?2:1),slots:(role==="cleric"||role==="wizard"?[0,4,3,3,3,2,1]:[0,0,0,0,0,0,0]).map((x,i)=>Math.max(0,(fresh?x:Math.floor(x/2))-(role==="wizard"&&i===1?1:0))),wind:role==="fighter"?(fresh?4:2):0,lay:role==="paladin"?(fresh?55:27):0,fails:0,success:0,stable:false,dead:false}));
 const order=[{id:"boss",initiative:17},...party].sort((a,b)=>b.initiative-a.initiative||a.id.localeCompare(b.id)).map(x=>x.id);
 const s=createOffice({party,order,disabled:profile.disabled,fixturesOff:profile.fixturesOff,studyKnown:profile.study?party.map(p=>p.id):[]});
 if(!fresh)for(const p of Object.values(s.pcs))p.hp=Math.floor(p.max/2);
 const ids=party.map(p=>p.id),a=id=>here(s,id),go=(type,e)=>officeStep(s,{type,...e}),available=id=>living(s,id)&&at(s,id),targets=()=>ids.filter(available).sort((x,y)=>a(x).hp-a(y).hp||x.localeCompare(y));
 let outcome="round-limit",walk=0,firstBody=false;
 const walkTo=(id,point,range)=>{const path=approach(s,id,point,range);if(path?.length){go("move",{id,path});walk+=path.length*5}return path!==null};
 function bossTurn(){
  if(!targets().length)return;
  // If adjacent opponents threaten ranged attacks, use real finite bonus teleport
  // to a legal clear square with greater separation, not an invented exit.
  if(targets().some(id=>measure(s,"boss",id).distance<=5)&&s.boss.uses.misty){
   const old=at(s,"boss"),cells=[];for(let x=5;x<=35;x+=5)for(let y=5;y<=35;y+=5){const p=[x,y];if(legal(s,p,"boss")&&sight(s,old,p,"boss",null).visible&&dist(old,p)<=30&&targets().every(id=>dist(p,at(s,id))>5))cells.push(p)}
   if(cells.length){cells.sort((a,b)=>Math.min(...targets().map(id=>dist(b,at(s,id))))-Math.min(...targets().map(id=>dist(a,at(s,id)))));go("misty",{id:"boss",pos:cells[0]})}
  }
  const directions=ids.filter(id=>at(s,id)).map(id=>at(s,id).map((v,i)=>v-at(s,"boss")[i])).filter(d=>d.some(Boolean));
  let best=null;
  for(const spell of ["cone","lightning"])if(s.boss.uses[spell])for(const direction of directions){
   const hit=area(s,spell,direction),n=hit.filter(available).length;
   if(n>=2&&(!best||n>best.n))best={spell,direction,hit,n}
  }
  if(best){
   const saves=Object.fromEntries(best.hit.map(id=>[id,best.spell==="lightning"&&!a(id).hp?0:die(20)+(best.spell==="lightning"?(a(id).role==="wizard"?2:1)+(measure(s,"boss",id).cover?2:0):a(id).role==="fighter"?7:a(id).role==="wizard"?2:3)]));
   go("areaSpell",{spell:best.spell,direction:best.direction,saves,damage:dice(12,best.spell==="cone"?8:6)});return;
  }
  for(let i=0;i<4;i++){
   const id=targets().find(id=>measure(s,"boss",id).visible);if(!id)break;
   const close=measure(s,"boss",id).distance<=5,dis=!close&&(targets().some(x=>measure(s,"boss",x).distance<=5)||a(id).prone===true),d=roll(dis,close&&a(id).prone===true),m=d===20?2:1;
   go("burst",{target:id,roll:d,damage:dice(4*m,10)+5,rack:dice(m,10)});
  }
 }
 function partyTurn(id){
  if(!available(id))return;const role=a(id).role;if(a(id).prone)go("stand",{id});
  if(role==="fighter"&&a(id).wind&&a(id).max-a(id).hp>=20)go("heal",{id,target:id,kind:"wind",amount:11+die(10)});
  if(role==="cleric"){
   const target=ids.filter(x=>!a(x).dead&&a(x).hp<=35&&measure(s,id,x).visible&&measure(s,id,x).distance<=60).sort((x,y)=>a(x).hp-a(y).hp)[0],slot=[3,2,1].find(n=>a(id).slots[n]);
   if(target&&slot)go("heal",{id,target,kind:"word",slot,amount:dice(2*slot,4)+5});
  }
  if(role==="paladin"&&a(id).lay){
   const target=ids.filter(x=>!a(x).dead&&a(x).hp<=35).sort((x,y)=>a(x).hp-a(y).hp)[0];
   if(target&&walkTo(id,at(s,target),5))go("heal",{id,target,kind:"lay",amount:Math.min(a(id).lay,a(target).max-a(target).hp,25)});
  }
  if(s.boss.status!=="alive"||s.boss.location!==OFFICE)return;
  if(profile.cut&&s.round<=4){
   const k={p0:"capacitor",p1:"rack",p2:"switchboard"}[id];
   if(k&&s.fixtures[k].connected&&walkTo(id,objects[k],5)){go("cut",{id,key:k,access:true});return}
  }
  if(profile.study&&role==="cleric"&&s.round===1&&measure(s,id,"boss").visible){
   const ally=ids.filter(x=>x!==id&&available(x)&&measure(s,id,x).distance<=30).sort((x,y)=>a(x).hp-a(y).hp)[0];
   go("study",{id,ally,hears:true});return;
  }
  if(role==="fighter"||role==="paladin"){
   if(!walkTo(id,at(s,"boss"),5))return;
   const attacks=Array.from({length:a(id).attackLimit},()=>{const d=die(20),m=d===20?2:1;return {range:5,roll:d,bonus:9,damage:role==="fighter"?dice(2*m,6)+5:dice(m,8)+7+dice(m,8),lethal:true}});
   go("pcMulti",{id,attacks});return;
  }
  if(!measure(s,id,"boss").visible&&!walkTo(id,at(s,"boss"),60))return;
  if(role==="cleric"){
   // Sacred Flame, Magic Resistance is advantage on the boss's Dex save.
   const total=Math.max(die(20),die(20))+2;go("pcSpell",{id,range:60,damage:total>=17?0:dice(3,8),lethal:true});return;
  }
  if(a(id).slots[6]){
   const total=Math.max(die(20),die(20))+2,n=dice(10,8);go("pcSpell",{id,range:150,slot:6,damage:total>=17?Math.floor(n/2):n,lethal:true,counter:s.boss.reaction&&s.boss.uses.protective>0,perceptible:true,conTotal:die(20)+2});return;
  }
  // Fire Bolt is a ranged spell attack, no slot; adjacent hostile imposes disadvantage.
  const d=roll(measure(s,id,"boss").distance<=5);go("pcAttack",{id,range:120,roll:d,bonus:9,damage:dice(d===20?6:3,10),lethal:true});
 }
 outer:for(let i=0;i<rounds;i++){
  for(const id of order){
   go("start",{id});
   if(id==="boss"&&s.boss.location!==OFFICE){go("end",{id});outcome="offsite-return";break outer}
   if(id==="boss"&&s.boss.status==="alive")bossTurn();
   else if(id!=="boss"){
    if(!a(id).hp&&!a(id).dead&&!a(id).stable)go("deathSave",{id,roll:die(20)});
    if(a(id).hp)partyTurn(id);
   }
   if(s.corpses.length)firstBody=true;
   go("end",{id});
   if(s.boss.status==="dead"&&!s.pending){outcome=targets().length?"network-exhausted":"no-standing";break outer}
  }
  if(ids.every(id=>a(id).dead||!a(id).hp&&a(id).stable)){outcome="party-incapacitated";break}
 }
 return {s,outcome,firstBody,walk,standing:ids.filter(available).length,down:ids.filter(id=>!a(id).hp).length,deaths:ids.filter(id=>a(id).dead).length};
}
