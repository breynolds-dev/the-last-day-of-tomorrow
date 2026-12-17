// Conditional reception-only spatial fixture; not a complete 3D tabletop engine.
import {createExecutioner,step,allowed,portfolios} from "./executioner-turn-screen.mjs";
const check=(x,m)=>{if(!x)throw Error(m)};
const room="LOC-TE-07/reception", outside="LOC-TE-07/south-boundary";
const same=(a,b)=>a&&b&&a.every((n,i)=>n===b[i]);
const dist=(a,b)=>Math.max(...a.map((n,i)=>Math.abs(n-b[i])));
const actor=(s,id)=>id==="boss"?s.boss:s.pcs[id];
const ids=s=>["boss",...Object.keys(s.pcs)];
const at=(s,id)=>actor(s,id)?.scene===room?s.space.pos[id]:null;
const live=(s,id)=>actor(s,id)?.hp>0&&!actor(s,id).dead;
const grid=(p,id)=>Array.isArray(p)&&p.length===3&&p.every(n=>Number.isInteger(n)&&n%5===0)&&p[0]>=5&&p[0]<=55&&p[1]>=0&&p[1]<=35&&p[2]>=0&&p[2]<=(id==="boss"?20:0)&&(p[1]!==0||p[0]>=20&&p[0]<=40);
// Selected noncanonical screen orientations/handle cells, 10-ft-high pillars.
const specs={west:{x:15,lo:20,hi:30,handle:[10,20,0]},east:{x:45,lo:20,hi:30,handle:[50,20,0]}};
const pillars=[[15,15],[45,15]];
function crosses(a,b,x,lo,hi,height){
 if(a[0]===b[0])return false;
 const t=(x-a[0])/(b[0]-a[0]);if(t<0||t>1)return false;
 const y=a[1]+t*(b[1]-a[1]),z=a[2]+t*(b[2]-a[2]);
 return y>=lo&&y<=hi&&z<=height;
}
const eye=p=>[p[0],p[1],p[2]+5];
function opaque(s,a,b,ignore){
 return Object.entries(specs).some(([k,v])=>k!==ignore&&s.space.screens[k].deployed&&s.space.screens[k].hp>0&&crosses(a,b,v.x,v.lo,v.hi,10))
 ||pillars.some(([x,y])=>crosses(a,b,x,y-2.5,y+2.5,10));
}
function measurePoints(s,a,b,ignore){
 return a&&b?{distance:dist(a,b),visible:!opaque(s,eye(a),eye(b),ignore),cover:0}:{distance:Infinity,visible:false,cover:0};
}
export const measure=(s,from,to)=>measurePoints(s,at(s,from),at(s,to));
const legal=(s,p,id)=>grid(p,id)&&!pillars.some(([x,y])=>p[0]===x&&p[1]===y&&p[2]<10)&&!Object.entries(specs).some(([k,v])=>s.space.screens[k].deployed&&s.space.screens[k].hp>0&&p[0]===v.x&&p[1]>=v.lo&&p[1]<=v.hi&&p[2]<10)&&!ids(s).some(k=>k!==id&&at(s,k)&&!actor(s,k).dead&&same(at(s,k),p));
export function createReception({bossPos=[30,25,0],screenAccess=false,predeployed=[],...options}){
 const s=createExecutioner(options);
 check(s.boss.scene===room&&(!predeployed.length||screenAccess)&&predeployed.every(k=>specs[k]),"invalid reception setup");
 s.space={pos:{boss:[...bossPos],...Object.fromEntries(options.party.map(p=>[p.id,[...p.pos]]))},screenAccess,screens:Object.fromEntries(Object.keys(specs).map(k=>[k,{hp:45,progress:predeployed.includes(k)?2:0,deployed:predeployed.includes(k)}]))};
 for(const id of ids(s))check(at(s,id)&&legal(s,at(s,id),id),"invalid starting cell "+id);return s;
}
function ready(s,id){check(s.turn?.id===id&&live(s,id)&&at(s,id),"not active in reception");return s.turn}
function consume(s,id){const t=ready(s,id);check(t.action,"action spent");t.action=false}
function safe(s,id,a,b){
 return s.turn.disengaged||!ids(s).some(k=>(k==="boss")!==(id==="boss")&&live(s,k)&&at(s,k)&&dist(a,at(s,k))<=(k==="boss"?10:5)&&dist(b,at(s,k))>(k==="boss"?10:5));
}
function traversable(s,id,a,b){return legal(s,b,id)&&!opaque(s,a,b)&&safe(s,id,a,b)}
// BFS only for selected safe movement; no opportunity attack dice are invented.
export function approach(s,id,goal,range){
 const start=at(s,id),t=ready(s,id),q=[{p:start,path:[]}],seen=new Set([start.join()]);
 for(let i=0;i<q.length;i++){
  const {p,path}=q[i],m=measurePoints(s,p,goal);if(m.visible&&m.distance<=range)return path;
  if(path.length*5>=t.move)continue;
  for(const dx of [-5,0,5])for(const dy of [-5,0,5])for(const dz of id==="boss"?[-5,0,5]:[0]){
   if(!dx&&!dy&&!dz)continue;const b=[p[0]+dx,p[1]+dy,p[2]+dz];
   if(seen.has(b.join())||!traversable(s,id,p,b))continue;seen.add(b.join());q.push({p:b,path:[...path,b]});
  }
 }return null;
}
export function teleportTargets(s,p){
 return Object.keys(s.pcs).filter(id=>at(s,id)&&!s.pcs[id].dead&&measurePoints(s,p,at(s,id)).visible&&dist(p,at(s,id))<=10);
}
function apply(s,e){
 const id=e.id,t=s.turn;
 switch(e.type){
 case "start":step(s,e);s.turn.move=id==="boss"?150:30;s.turn.disengaged=false;return;
 case "move":{
  const turn=ready(s,id);check(!actor(s,id).prone&&Array.isArray(e.path)&&e.path.length*5<=turn.move,"movement unavailable");
  for(const p of e.path){const a=at(s,id);check(dist(a,p)===5&&traversable(s,id,a,p),"blocked movement or unresolved opportunity");s.space.pos[id]=[...p];turn.move-=5}return;
 }
 case "stand":check(actor(s,id).prone&&ready(s,id).move>=15,"stand unavailable");actor(s,id).prone=false;t.move-=15;return;
 case "disengage":consume(s,id);t.disengaged=true;return;
 case "dash":consume(s,id);t.move+=id==="boss"?150:30;return;
 case "exit":check(id!=="boss"&&ready(s,id).move>=5&&at(s,id)[1]===0&&!actor(s,id).prone&&safe(s,id,at(s,id),[at(s,id)[0],-5,0]),"exit unavailable");t.move-=5;actor(s,id).scene=outside;return;
 case "deploy":{
  const screen=s.space.screens[e.key],spec=specs[e.key];
  check(id!=="boss"&&s.space.screenAccess&&screen?.hp>0&&!screen.deployed&&same(at(s,id),spec.handle),"screen deployment unavailable");
  check(!ids(s).some(k=>{const p=at(s,k);return p&&!actor(s,k).dead&&p[0]===spec.x&&p[1]>=spec.lo&&p[1]<=spec.hi&&p[2]<10}),"screen line occupied");
  consume(s,id);if(++screen.progress===2)screen.deployed=true;return;
 }
 case "screenSword":{
  const screen=s.space.screens[e.key],spec=specs[e.key],turn=ready(s,"boss");
  const m=measurePoints(s,at(s,"boss"),[spec?.x,(spec?.lo+spec?.hi)/2,0],e.key);
  check(screen?.deployed&&screen.hp>0&&m.visible&&m.distance<=120&&Object.keys(s.pcs).some(k=>allowed(s,k,"sword")),"screen attack unavailable");
  check(turn.attacks<2&&(turn.action||turn.attacks>0)&&Number.isInteger(e.roll)&&e.roll>=1&&e.roll<=20&&Number.isInteger(e.slash)&&e.slash>=12&&e.slash<=(e.roll===20?56:32)&&Number.isInteger(e.radiant)&&e.radiant>=8&&e.radiant<=(e.roll===20?128:64),"invalid screen sword");
  if(!turn.attacks)consume(s,"boss");turn.attacks++;const n=e.slash+e.radiant;if(e.roll!==1&&(e.roll===20||e.roll+15>=17)&&n>=5)screen.hp=Math.max(0,screen.hp-n);return;
 }
 case "teleport":{
  const p=e.destination,m=measurePoints(s,at(s,"boss"),p);
  check(legal(s,p,"boss")&&!same(p,at(s,"boss"))&&m.visible&&Array.isArray(e.saves),"invalid spatial destination");
  const targets=teleportTargets(s,p);check(e.saves.length===targets.length&&new Set(e.saves.map(x=>x.id)).size===targets.length&&targets.every(k=>e.saves.some(x=>x.id===k)),"area saves incomplete");
  step(s,{...e,...m,scene:room,destination:p.slice(0,2),unoccupied:true,exactArea:true,targets:targets.map(k=>({...e.saves.find(x=>x.id===k),id:k,inArea:true,distance:dist(p,at(s,k))}))});s.space.pos.boss=[...p];return;
 }
 case "sword":case "bow":case "gaze":step(s,{...e,...measure(s,"boss",e.target)});return;
 case "pcAttack":case "pcSpell":step(s,{...e,...measure(s,id,"boss")});return;
 case "heal":case "ward":step(s,{...e,...measure(s,id,e.target)});return;
 case "study":{
  const m=measure(s,id,"boss"),a=e.ally===undefined?{}:measure(s,id,e.ally);
  step(s,{...e,distance:m.distance,seesOrHears:m.visible,allyDistance:a.distance,hears:a.visible});return;
 }
 case "present":case "pause":step(s,{...e,received:measure(s,id,"boss").visible&&e.received===true});return;
 case "removeGear":step(s,{...e,distance:measure(s,id,"boss").distance});return;
 case "notice":case "end":case "deathSave":case "aid":case "cease":case "actualDeath":case "charter":case "bell":case "gearSuppression":step(s,e);return;
 default:throw Error("unsupported spatial event");
 }
}
export function spatialStep(s,e){const n=structuredClone(s);apply(n,e);Object.assign(s,n);return s}

export function receptionBattle({seed=1,portfolio="raw",shelter=false,withdraw=false,fresh=true}={}){
 const cfg=portfolios[portfolio];check(cfg,"unknown portfolio");
 let rng=seed>>>0;const die=n=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return 1+Math.floor(rng/4294967296*n)},dice=(n,d)=>Array.from({length:n},()=>die(d)).reduce((a,b)=>a+b,0);
 const party=["fighter","paladin","cleric","wizard"].map((role,i)=>({id:"p"+i,role,hp:[103,103,91,68][i],ac:[19,20,18,15][i],pos:[[10,20,0],[10,25,0],[50,20,0],[50,25,0]][i],attackLimit:[3,2,1,1][i],wind:fresh?4:2,lay:fresh?55:27,slots:(i>=2?[0,4,3,3,3,2,1]:[0,0,0,0,0,0,0]).map(n=>fresh?n:Math.floor(n/2))}));
 const names=party.map(p=>p.id),preWard=cfg.ward?["p2","p3"].slice(0,party[2].slots[4]):[];party[2].slots[4]-=preWard.length;
 const s=createReception({party,screenAccess:shelter,predeployed:[],verifiedPrepared:true,withheld:cfg.withheld,charter:cfg.charter,restricted:cfg.restrict?names:[],noticeLearned:cfg.study?names:[],preWard});
 if(!fresh)for(const p of Object.values(s.pcs))p.hp=Math.floor(p.max/2);
 const go=(type,e={})=>spatialStep(s,{type,...e}),p=id=>s.pcs[id],local=id=>at(s,id)&&live(s,id);
 const targets=method=>names.filter(id=>allowed(s,id,method)&&measure(s,"boss",id).visible).sort((a,b)=>p(a).hp-p(b).hp||a.localeCompare(b));
 const save=(id,kind)=>({rolls:[die(20),die(20)],mod:kind==="gaze"?(p(id).role==="fighter"?7:3):p(id).role==="wizard"?2:1});
 const roll=(adv=0)=>{const a=die(20),b=die(20);return adv>0?Math.max(a,b):adv<0?Math.min(a,b):a};
 let moves=0,teleports=0,destroyed=0,deployments=0,exits=0,bodyDamage=0,processed=0;
 const walk=(id,path)=>{if(path?.length){go("move",{id,path});moves+=path.length}};
 function bossTurn(){
  if(s.noticeUntil===null){go("notice",{audible:true});return}
  if(s.boss.hp<=250&&s.boss.aid)go("aid",{amount:dice(4,8)+10});
  for(let i=0;i<2;i++){
   const bow=i===0?targets("bow")[0]:null;
   if(bow){go("bow",{target:bow,...save(bow,"bow"),piercing:dice(4,8)+6,radiant:dice(8,8)});continue}
   let id=targets("sword")[0];
   if(!id){
    for(const k of names.filter(k=>allowed(s,k,"sword"))){
     const path=approach(s,"boss",at(s,k),120);if(path){walk("boss",path);id=targets("sword")[0];if(id)break}
    }
   }
   if(!id){
    const key=Object.keys(s.space.screens).find(k=>s.space.screens[k].deployed&&s.space.screens[k].hp>0);
    if(key&&names.some(k=>allowed(s,k,"sword"))&&measurePoints(s,at(s,"boss"),[specs[key].x,20,0],key).visible){
     const r=roll(),m=r===20?2:1;go("screenSword",{key,roll:r,slash:dice(4*m,6)+8,radiant:dice(8*m,8)});if(!s.space.screens[key].hp)destroyed++;continue;
    }break;
   }
   const r=roll(p(id).blindUntil>s.clock?1:0),m=r===20?2:1;go("sword",{target:id,ranged:measure(s,"boss",id).distance>10,roll:r,slash:dice(4*m,6)+8,radiant:dice(8*m,8)});
  }
 }
 function pcTurn(id){
  const a=p(id),role=a.role;if(a.prone)go("stand",{id});
  if(role==="fighter"&&a.wind&&a.max-a.hp>=20)go("heal",{id,target:id,kind:"wind",amount:11+die(10)});
  const heal=names.filter(k=>at(s,k)&&!p(k).dead&&p(k).hp<=35&&measure(s,id,k).visible).sort((x,y)=>p(x).hp-p(y).hp);
  if(role==="paladin"&&a.lay){const target=heal.find(k=>measure(s,id,k).distance<=5);if(target)go("heal",{id,target,kind:"lay",amount:Math.min(a.lay,25,p(target).max-p(target).hp)})}
  if(role==="cleric"){const target=heal.find(k=>measure(s,id,k).distance<=60),slot=[3,2,1].find(n=>a.slots[n]);if(target&&slot)go("heal",{id,target,kind:"word",slot,amount:dice(2*slot,4)+5})}
  if(withdraw){
   const goal=[id.endsWith("0")||id.endsWith("1")?25:35,0,0];
   go("disengage",{id});walk(id,approach(s,id,goal,0));if(at(s,id)[1]===0&&s.turn.move>=5){go("exit",{id});exits++}return;
  }
  const key=id==="p0"?"west":id==="p2"?"east":null;
  if(shelter&&key&&s.space.screens[key].hp>0&&!s.space.screens[key].deployed&&same(at(s,id),specs[key].handle)){go("deploy",{id,key});if(s.space.screens[key].deployed)deployments++;return}
  if(s.clock<s.noticeUntil){
   if(cfg.study&&measure(s,id,"boss").visible){const ally=names.find(k=>k!==id&&local(k)&&measure(s,id,k).visible&&measure(s,id,k).distance<=30);go("study",{id,ally})}return;
  }
  const ranged=role!=="paladin",range=role==="wizard"?120:role==="cleric"?80:ranged?150:5;
  if(!measure(s,id,"boss").visible||measure(s,id,"boss").distance>range)walk(id,approach(s,id,at(s,"boss"),range));
  const m=measure(s,id,"boss");if(!m.visible||m.distance>range)return;
  if(role==="wizard"&&a.slots[4]&&m.distance<=30&&a.blindUntil<=s.clock){
   const rolls=[die(20),die(20)],mod=8;go("pcSpell",{id,dc:17,rolls,mod,slot:4,half:true,useLR:Math.max(...rolls)+mod<17&&s.boss.lr>0,parts:[["necrotic",dice(8,8)]],lethal:true});return;
  }
  // Selected abstraction: simple weapon/cantrip attacks, not optimized full builds.
  const hits=Array.from({length:a.attackLimit},()=>{const r=roll(a.blindUntil>s.clock||ranged&&m.distance<=5?-1:0),c=r===20?2:1;return {roll:r,bonus:role==="cleric"?6:9,parts:[[role==="wizard"?"fire":role==="paladin"?"slashing":"piercing",dice(c*(role==="wizard"?3:1),role==="wizard"?10:8)+(role==="wizard"?0:role==="cleric"?2:5)]],lethal:true}});
  go("pcAttack",{id,range:role==="cleric"?120:range,hits});
 }
 let outcome="round-limit";
 outer:for(let round=0;round<20;round++){
  for(const id of s.order){
   go("start",{id});
   if(!at(s,"boss")){outcome="restored-offstage";break outer}
   if(!live(s,"boss")){outcome="boss-defeated";break outer}
   if(id==="boss")bossTurn();else if(local(id))pcTurn(id);
   else if(!p(id).dead&&!p(id).hp&&!p(id).stable)go("deathSave",{id,roll:die(20)});
   go("end",{id});
   if(!at(s,"boss")){outcome="restored-offstage";break outer}
   if(!live(s,"boss")){outcome="boss-defeated";break outer}
   if(!names.some(local)){outcome=exits?"local-withdrawal":"incapacitated";break outer}
   if(id!=="boss"&&s.after&&s.boss.legendary&&s.clock>=s.noticeUntil){
    const target=targets("gaze")[0];
    if(target&&!s.boss.gazeUsed)go("gaze",{target,...save(target,"gaze")});
    else {
     const dest=[[30,15,10],[30,25,15],[25,10,0],[35,10,0]].find(q=>legal(s,q,"boss")&&!same(q,at(s,"boss"))&&measurePoints(s,at(s,"boss"),q).visible&&teleportTargets(s,q).length&&teleportTargets(s,q).every(k=>allowed(s,k,"sword")));
     if(dest){go("teleport",{destination:dest,saves:teleportTargets(s,dest).map(k=>({id:k,...save(k,"teleport")})),damage:dice(2,10)});teleports++}
    }
   }
   for(;processed<s.log.length;processed++)if(s.log[processed].type==="boss-damage")bodyDamage+=s.log[processed].hp;
  }
 }
 for(;processed<s.log.length;processed++)if(s.log[processed].type==="boss-damage")bodyDamage+=s.log[processed].hp;
 return {outcome,rounds:s.round,deaths:names.filter(k=>p(k).dead).length,exits,moves,teleports,destroyed,deployments,bodyDamage};
}
