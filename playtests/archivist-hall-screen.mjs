// Selected hall geometry; not world access, full creature footprints or full 3D combat.
import {createArchivist,archivistStep} from "./archivist-turn-screen.mjs";
const check=(x,m)=>{if(!x)throw Error(m)},int=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const hall="LOC-AR-02",outside="LOC-AR-02/south-boundary";
const actor=(s,id)=>id==="boss"?s.boss:s.pcs[id],ids=s=>["boss",...Object.keys(s.pcs)];
const at=(s,id)=>actor(s,id)?.scene===hall?s.hall.pos[id]:null;
const alive=(s,id)=>actor(s,id)?.hp>0&&!actor(s,id).dead;
const enemy=(s,id)=>at(s,id)&&s.pcs[id].hostile&&!s.pcs[id].dead&&(!s.pcs[id].duty||s.pcs[id].attacked);
const active=(s,id)=>alive(s,id)&&at(s,id);
const same=(a,b)=>a&&b&&a.every((v,i)=>v===b[i]),dist=(a,b)=>Math.max(...a.map((v,i)=>Math.abs(v-b[i])));
const eye=p=>[p[0],p[1],p[2]+5];
const rect=(x1,x2,y1,y2,h)=>({lo:[x1,y1,0],hi:[x2,y2,h]});
// The canonical central bay overlaps the desk and starting position. Hypothesis:
// a central service recess at y30–50, retaining the surrounding shelf rows.
const shelves=[rect(10,20,15,50,10),rect(35,45,15,25,10),rect(60,70,15,50,10)];
const objects={west:{box:rect(0,10,15,15,8),handle:[5,10,0],ac:15,hp:35,kind:"screen"},east:{box:rect(70,80,15,15,8),handle:[75,10,0],ac:15,hp:35,kind:"screen"},guideW:{box:rect(22.5,27.5,50,50,10),handle:[25,45,0],ac:17,hp:30,kind:"guide"},guideE:{box:rect(52.5,57.5,50,50,10),handle:[55,45,0],ac:17,hp:30,kind:"guide"}};
const panels={shield:[40,45,0],regulator:[5,30,0]}; // binding plate is in AR-03
const inside=(p,b)=>p.every((v,i)=>v>=b.lo[i]&&v<=b.hi[i]);
// Segment-box intersection, including zero-thickness physical lines.
function crosses(a,b,box){
 let lo=0,hi=1;
 for(let i=0;i<3;i++){
  const d=b[i]-a[i];if(!d){if(a[i]<box.lo[i]||a[i]>box.hi[i])return false;continue}
  const u=(box.lo[i]-a[i])/d,v=(box.hi[i]-a[i])/d;lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));if(lo>hi)return false;
 }return true;
}
const erected=(s,k)=>s.hall.objects[k].closed&&s.hall.objects[k].hp>0;
function solids(s,ignore,includeScreens=false){
 return [...shelves,...Object.entries(objects).filter(([k,o])=>k!==ignore&&erected(s,k)&&(includeScreens||o.kind==="guide")).map(([,o])=>o.box)];
}
function measurePoints(s,a,b,ignore){
 if(!a||!b)return {distance:Infinity,visible:false,cover:0,screened:false};
 const visible=!solids(s,ignore).some(v=>crosses(eye(a),eye(b),v));
 // Selected slatted/partially porous acoustic screen: half cover plus ENC-07 sound
 // damping. Solid shelf/guide blocks total-cover paths, including emanations.
 const screened=Object.entries(objects).some(([k,o])=>k!==ignore&&o.kind==="screen"&&erected(s,k)&&crosses(eye(a),eye(b),o.box));
 return {distance:dist(a,b),visible,cover:visible&&screened?2:0,screened:visible&&screened};
}
export const hallMeasure=(s,a,b)=>measurePoints(s,at(s,a),at(s,b));
const grid=(p,id)=>Array.isArray(p)&&p.length===3&&p.every(n=>Number.isInteger(n)&&n%5===0)&&p[0]>=5&&p[0]<=75&&p[1]>=0&&p[1]<=55&&p[2]>=0&&p[2]<=(id==="boss"?20:0)&&(p[1]!==0||p[0]>=35&&p[0]<=45);
const legal=(s,p,id)=>grid(p,id)&&!solids(s,null,true).some(b=>inside(p,b))&&!ids(s).some(k=>k!==id&&at(s,k)&&!actor(s,k).dead&&same(p,at(s,k)));
export function createHall({bossPos=[40,35,0],service=false,predeployed=[],...options}){
 const s=createArchivist(options);check(s.boss.scene===hall&&(!predeployed.length||service)&&predeployed.every(k=>objects[k]?.kind==="screen"),"invalid hall setup");
 s.hall={service,pos:{boss:[...bossPos],...Object.fromEntries(options.party.map(p=>[p.id,[...p.pos]]))},objects:Object.fromEntries(Object.entries(objects).map(([k,o])=>[k,{hp:o.hp,closed:predeployed.includes(k),progress:predeployed.includes(k)?2:0}]))};
 for(const id of ids(s))check(at(s,id)&&legal(s,at(s,id),id),"invalid cell "+id);return s;
}
const restrained=(s,id)=>actor(s,id)?.paper?.hp>0;
function ready(s,id){check(s.turn?.id===id&&active(s,id)&&(id==="boss"||actor(s,id).paralyzedUntil<=s.clock),"not active in hall");return s.turn}
function spend(s,id){const t=ready(s,id);check(t.action,"action spent");t.action=false}
const safe=(s,id,a,b)=>s.turn.disengaged||!ids(s).some(k=>k!==id&&((k==="boss")!==(id==="boss"))&&active(s,k)&&(id==="boss"?enemy(s,k):enemy(s,id))&&dist(a,at(s,k))<=5&&dist(b,at(s,k))>5);
const canMove=(s,id)=>id==="boss"||(!restrained(s,id)&&actor(s,id).paralyzedUntil<=s.clock);
function traversable(s,id,a,b){
 if(!legal(s,b,id)||solids(s,null,true).some(v=>crosses(a,b,v))||!safe(s,id,a,b))return false;
 return id==="boss"||actor(s,id).frightenedUntil<=s.clock||!at(s,"boss")||dist(b,at(s,"boss"))>=dist(a,at(s,"boss"));
}
export function pathTo(s,id,goal,range,partial=false){
 const t=ready(s,id),start=at(s,id);if(!canMove(s,id)||actor(s,id).prone)return null;
 const q=[{p:start,path:[]}],seen=new Set([start.join()]);let best=q[0];
 for(let i=0;i<q.length;i++){
  const {p,path}=q[i],m=measurePoints(s,p,goal);if(m.visible&&m.distance<=range)return path;
  if(dist(p,goal)<dist(best.p,goal))best=q[i];if(path.length*5>=t.move)continue;
  for(const dx of [-5,0,5])for(const dy of [-5,0,5])for(const dz of id==="boss"?[-5,0,5]:[0]){
   if(!dx&&!dy&&!dz)continue;const b=[p[0]+dx,p[1]+dy,p[2]+dz];
   if(seen.has(b.join())||!traversable(s,id,p,b))continue;seen.add(b.join());q.push({p:b,path:[...path,b]});
  }
 }return partial?best.path:null;
}
export const roarArea=s=>Object.keys(s.pcs).filter(k=>at(s,k)&&!s.pcs[k].dead&&hallMeasure(s,"boss",k).visible&&hallMeasure(s,"boss",k).distance<=500);
const objectPoint=k=>objects[k].box.lo.map((v,i)=>i===2?0:(v+objects[k].box.hi[i])/2);
function apply(s,e){
 const id=e.id,t=s.turn,a=actor(s,id),boss=s.boss;
 switch(e.type){
 case "start":archivistStep(s,e);s.turn.move=id==="boss"?60:Math.max(0,30-5*a.exhaustion);s.turn.disengaged=false;return;
 case "move":{
  const turn=ready(s,id);check(canMove(s,id)&&!a.prone&&Array.isArray(e.path)&&e.path.length*5<=turn.move,"movement unavailable");
  for(const p of e.path){const old=at(s,id);check(dist(old,p)===5&&traversable(s,id,old,p),"blocked movement/fear/unresolved opportunity");s.hall.pos[id]=[...p];turn.move-=5}return;
 }
 case "disengage":spend(s,id);t.disengaged=true;return;
 case "dash":spend(s,id);check(canMove(s,id),"speed zero");t.move+=id==="boss"?60:Math.max(0,30-5*a.exhaustion);return;
 case "stand":{const turn=ready(s,id),cost=Math.ceil(Math.max(0,30-5*a.exhaustion)/2/5)*5;check(id!=="boss"&&canMove(s,id)&&cost>0&&turn.move>=cost,"stand unavailable");archivistStep(s,{...e,movementAvailable:true});s.turn.move-=cost;return}
 case "exit":{const turn=ready(s,id),p=at(s,id);check(id!=="boss"&&canMove(s,id)&&!a.prone&&p[1]===0&&turn.move>=5&&safe(s,id,p,[p[0],-5,0])&&(a.frightenedUntil<=s.clock||dist([p[0],-5,0],at(s,"boss"))>=dist(p,at(s,"boss"))),"exit unavailable");turn.move-=5;a.scene=outside;return}
 case "deploy":case "guide":{
  const o=objects[e.key],v=s.hall.objects[e.key];check(id!=="boss"&&s.hall.service&&v?.hp>0&&same(at(s,id),o.handle)&&((e.type==="deploy"&&o.kind==="screen"&&!v.closed)||(e.type==="guide"&&o.kind==="guide")),"object operation unavailable");
  if(!v.closed)check(!ids(s).some(k=>at(s,k)&&!actor(s,k).dead&&inside(at(s,k),o.box)),"occupied line");
  spend(s,id);if(e.type==="deploy"){if(++v.progress===2)v.closed=true}else v.closed=!v.closed;return;
 }
 case "objectClaw":{
  const o=objects[e.key],v=s.hall.objects[e.key],turn=ready(s,"boss"),m=measurePoints(s,at(s,"boss"),objectPoint(e.key),e.key);
  check(v?.closed&&v.hp>0&&m.visible&&m.distance<=5&&Object.keys(s.pcs).some(k=>enemy(s,k))&&turn.attacks<2&&(turn.action||turn.attacks>0)&&!turn.roar,"object claw unavailable");
  check(int(e.roll,1,20)&&int(e.damage,e.roll===20?14:10,e.roll===20?54:30),"invalid object attack dice");
  if(!turn.attacks)spend(s,"boss");turn.attacks++;if(e.roll!==1&&(e.roll===20||e.roll+12>=o.ac)&&e.damage>=5)v.hp=Math.max(0,v.hp-e.damage);return;
 }
 case "roar":{
  const area=roarArea(s),target=area.filter(k=>enemy(s,k));
  check(Array.isArray(e.saves)&&e.saves.length===target.length&&new Set(e.saves.map(x=>x.id)).size===target.length&&target.every(k=>e.saves.some(x=>x.id===k)),"incomplete spatial roar saves");
  archivistStep(s,{...e,exactArea:true,area,saves:target.map(k=>({...e.saves.find(x=>x.id===k),screened:hallMeasure(s,"boss",k).screened}))});return;
 }
 case "prowl":{
  const p=e.destination??at(s,"boss"),from=at(s,"boss"),m=measurePoints(s,from,p);
  check(p&&(same(p,from)||legal(s,p,"boss")&&m.visible&&m.distance<=30),"invalid prowl destination");
  const target=measurePoints(s,p,at(s,e.target));
  archivistStep(s,{...e,...target,teleportDistance:m.distance,destinationVisible:m.visible,unoccupied:true});s.hall.pos.boss=[...p];return;
 }
 case "claw":case "years":case "paper":{
  const m=hallMeasure(s,"boss",e.target);archivistStep(s,{...e,...m,mod:e.type==="paper"?e.mod+m.cover:e.mod});return;
 }
 case "repeat":archivistStep(s,{...e,screened:hallMeasure(s,"boss",id).screened});return;
 case "attack":case "spell":{
  const m=hallMeasure(s,id,"boss"),counter=e.counter?{...e.counter,...m}:undefined;
  archivistStep(s,{...e,...m,counter});return;
 }
 case "heal":case "cutPaper":{
  const m=hallMeasure(s,id,e.target),counter=e.counter?{...e.counter,...hallMeasure(s,id,"boss")}:undefined;
  archivistStep(s,{...e,...m,counter,seesBoss:hallMeasure(s,id,"boss").visible});return;
 }
 case "disconnect":case "controlDamage":{
  const m=measurePoints(s,at(s,id),panels[e.key]);check(m.visible&&m.distance<=5&&s.hall.service,"panel inaccessible in hall");archivistStep(s,{...e,distance:m.distance,access:true,seesBoss:hallMeasure(s,id,"boss").visible});return;
 }
 case "study":{
  const m=hallMeasure(s,id,"boss"),ally=e.ally===undefined?{}:hallMeasure(s,id,e.ally);
  archivistStep(s,{...e,distance:m.distance,seesOrHears:m.visible,allyDistance:ally.distance,signal:ally.visible===true});return;
 }
 case "proposal":case "credential":check(hallMeasure(s,id,"boss").visible,"receipt unestablished");archivistStep(s,e);return;
 case "end":case "deathSave":case "escapePaper":case "suppress":case "undertaking":case "cease":case "warning":case "misconduct":archivistStep(s,e);return;
 default:throw Error("unsupported spatial event");
 }
}
export function hallStep(s,e){const n=structuredClone(s);apply(n,e);Object.assign(s,n);return s}

export const hallPortfolios={
 raw:{service:false,disabled:[],learned:false,deploy:false,sabotage:false,withdraw:false},
 deploy:{service:true,disabled:[],learned:true,deploy:true,sabotage:false,withdraw:false},
 sabotage:{service:true,disabled:[],learned:true,deploy:false,sabotage:true,withdraw:false},
 prior:{service:true,disabled:["shield","regulator"],learned:true,deploy:false,sabotage:false,withdraw:false},
 withdraw:{service:false,disabled:[],learned:false,deploy:false,sabotage:false,withdraw:true}
};
export function hallBattle({portfolio="raw",fresh=true,seed=1}={}){
 const cfg=hallPortfolios[portfolio];check(cfg,"invalid policy");
 let rng=seed>>>0;const die=n=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return 1+Math.floor(rng/4294967296*n)},dice=(n,d)=>Array.from({length:n},()=>die(d)).reduce((a,b)=>a+b,0),rolls=()=>[die(20),die(20)];
 const party=["fighter","paladin","cleric","wizard"].map((role,i)=>({id:"p"+i,role,hp:[103,103,91,68][i],ac:[19,20,18,15][i],pos:[[5,10,0],[40,10,0],[75,10,0],[45,5,0]][i],attackLimit:[3,2,1,1][i],wind:fresh?4:2,lay:fresh?55:27,slots:(i>=2?[0,4,3,3,3,2,1]:[0,0,0,0,0,0,0]).map(n=>fresh?n:Math.floor(n/2))}));
 const names=party.map(p=>p.id),s=createHall({party,verified:true,hostilities:true,service:cfg.service,disabled:cfg.disabled,learned:cfg.learned?names:[]});
 if(!fresh)for(const p of Object.values(s.pcs))p.hp=Math.floor(p.max/2);
 const pc=id=>s.pcs[id],go=(type,e={})=>hallStep(s,{type,...e});
 const targets=()=>names.filter(k=>enemy(s,k)&&alive(s,k)).sort((a,b)=>pc(a).hp-pc(b).hp||a.localeCompare(b));
 const close=()=>targets().filter(k=>hallMeasure(s,"boss",k).visible&&hallMeasure(s,"boss",k).distance<=5);
 const save=(id,kind)=>({rolls:rolls(),mod:kind==="wis"?[1,3,8,5][names.indexOf(id)]:kind==="dex"?[2,1,1,2][names.indexOf(id)]:[7,3,3,2][names.indexOf(id)]});
 let moves=0,prowls=0,teleports=0,deployments=0,cutoffs=0,exits=0,objectHits=0;
 const walk=(id,path)=>{if(path?.length){go("move",{id,path});moves+=path.length}};
 function claw(type,id,destination){
  const rr=rolls(),q=pc(id),m=measurePoints(s,destination??at(s,"boss"),at(s,id)),r=q.paralyzedUntil>s.clock||q.prone||restrained(s,id)?Math.max(...rr):rr[0],crit=r===20||q.paralyzedUntil>s.clock&&r!==1&&r+12>=q.ac+m.cover;
  go(type,{target:id,rolls:rr,damage:dice(crit?8:4,6)+6,destination});
 }
 function bossTurn(){
  for(let i=0;i<2;i++){
   let id=close()[0];if(!id)for(const k of targets()){
    const path=pathTo(s,"boss",at(s,k),5);if(path){walk("boss",path);id=close()[0];if(id)break}
   }
   if(id){claw("claw",id);continue}
   const key=Object.keys(objects).find(k=>erected(s,k)&&measurePoints(s,at(s,"boss"),objectPoint(k),k).visible&&dist(at(s,"boss"),objectPoint(k))<=5);
   if(key&&targets().length){const r=die(20);go("objectClaw",{key,roll:r,damage:dice(r===20?8:4,6)+6});objectHits++;continue}
   break;
  }
  const area=roarArea(s).filter(k=>enemy(s,k));if(bossAlive()&&s.boss.roars<3&&area.length){
   const n=s.boss.roars+1;go("roar",{saves:area.map(k=>({id:k,...save(k,n===3?"con":"wis")})),damage:dice(8,10)});
  }
 }
 function bossAlive(){return alive(s,"boss")}
 function counter(id){const m=hallMeasure(s,"boss",id);return s.boss.counter&&s.boss.reaction&&m.visible&&m.distance<=60?{...save(id,"con"),components:true}:undefined}
 function pcTurn(id){
  const a=pc(id),role=a.role;
  if(a.prone&&!restrained(s,id)&&s.turn.move>=Math.ceil(Math.max(0,30-5*a.exhaustion)/2/5)*5&&s.turn.move>0)go("stand",{id});
  if(role==="fighter"&&a.wind&&a.max-a.hp>=20)go("heal",{id,target:id,kind:"wind",amount:11+die(10)});
  const needy=names.filter(k=>at(s,k)&&!pc(k).dead&&pc(k).hp<=35&&hallMeasure(s,id,k).visible).sort((x,y)=>pc(x).hp-pc(y).hp);
  if(role==="paladin"&&a.lay){const k=needy.find(k=>hallMeasure(s,id,k).distance<=5);if(k)go("heal",{id,target:k,kind:"lay",amount:Math.min(a.lay,pc(k).max-pc(k).hp,25)})}
  if(role==="cleric"){const k=needy.find(k=>hallMeasure(s,id,k).distance<=60),slot=[3,2,1].find(n=>a.slots[n]);if(k&&slot)go("heal",{id,target:k,kind:"word",slot,amount:dice(2*slot,4)+5,counter:counter(id)})}
  if(restrained(s,id)){go("escapePaper",{id,mod:role==="fighter"||role==="paladin"?9:2,rolls:rolls()});return}
  if(cfg.withdraw){
   if(a.prone)return;go("disengage",{id});walk(id,pathTo(s,id,[40,0,0],0,true));if(at(s,id)[1]===0&&s.turn.move>=5){go("exit",{id});exits++}return;
  }
  const key=id==="p0"?"west":id==="p2"?"east":null;
  if(cfg.deploy&&key&&s.hall.objects[key].hp>0&&!s.hall.objects[key].closed&&same(at(s,id),objects[key].handle)){go("deploy",{id,key});if(s.hall.objects[key].closed)deployments++;return}
  const panel=id==="p0"?"regulator":id==="p1"?"shield":null;
  if(cfg.sabotage&&panel&&s.controls[panel].connected){
   walk(id,pathTo(s,id,panels[panel],5,true));const m=measurePoints(s,at(s,id),panels[panel]);if(m.visible&&m.distance<=5){go("disconnect",{id,key:panel});if(!s.controls[panel].connected)cutoffs++;return}
  }
  if(cfg.learned&&s.boss.roars===1&&!s.warnings[id]&&hallMeasure(s,id,"boss").visible&&hallMeasure(s,id,"boss").distance<=60){
   const ally=names.find(k=>k!==id&&active(s,k)&&!s.warnings[k]&&hallMeasure(s,id,k).visible&&hallMeasure(s,id,k).distance<=30);go("study",{id,ally});return;
  }
  const range=role==="paladin"?5:role==="cleric"?80:role==="wizard"?120:150;
  let m=hallMeasure(s,id,"boss");
  if(!m.visible||m.distance>range){walk(id,pathTo(s,id,at(s,"boss"),range,true));m=hallMeasure(s,id,"boss")}
  if(!m.visible||m.distance>range)return;
  if(role==="wizard"&&a.slots[4]&&!s.turn.slotted&&m.distance<=30){
   const rr=rolls();go("spell",{id,range:30,slot:4,dc:17,mod:11,rolls:rr,useLR:rr[0]+11<17&&s.boss.lr>0,half:true,parts:[["necrotic",dice(8,8)]],counter:counter(id)});return;
  }
  const hits=Array.from({length:a.attackLimit},()=>{const rr=rolls(),dis=a.frightenedUntil>s.clock||a.prone||role!=="paladin"&&m.distance<=5,r=dis?Math.min(...rr):rr[0],c=r===20?2:1;
    return {rolls:rr,dis,bonus:role==="cleric"?6:9,parts:[[role==="wizard"?"fire":role==="paladin"?"slashing":"piercing",dice(c*(role==="wizard"?3:1),role==="wizard"?10:8)+(role==="wizard"?0:role==="cleric"?2:5)]]}});
  go("attack",{id,range:role==="wizard"?150:range,hits});
 }
 function legendary(){
  const visible=targets().filter(k=>hallMeasure(s,"boss",k).visible);
  const y=visible.find(k=>hallMeasure(s,"boss",k).distance<=120);
  if(y&&!s.boss.years){go("years",{target:y,...save(y,"con")});return}
  const p=visible.find(k=>hallMeasure(s,"boss",k).distance<=60&&!restrained(s,k)&&pc(k).paralyzedUntil<=s.clock);
  const cost=s.controls.binding.connected&&!s.controls.binding.suppressed?1:2;
  if(p&&!s.boss.paper&&s.boss.legendary>=cost){go("paper",{target:p,...save(p,"dex")});return}
  const from=at(s,"boss");
  for(const k of targets()){
   const g=at(s,k);
   const candidates=[from];for(const dx of [-5,0,5])for(const dy of [-5,0,5])for(const z of [0,5])candidates.push([g[0]+dx,g[1]+dy,z]);
   const dest=candidates.find(q=>(same(q,from)||legal(s,q,"boss"))&&measurePoints(s,from,q).visible&&dist(from,q)<=30&&measurePoints(s,q,g).visible&&dist(q,g)<=5);
   if(dest){claw("prowl",k,dest);prowls++;if(!same(from,dest))teleports++;return}
  }
 }
 let outcome="round-limit";
 outer:for(let r=0;r<20;r++)for(const id of s.order){
  go("start",{id});
  if(id==="boss")bossTurn();
  else if(active(s,id)&&pc(id).paralyzedUntil<=s.clock)pcTurn(id);
  else if(!pc(id).dead&&!pc(id).hp&&!pc(id).stable)go("deathSave",{id,roll:die(20)});
  if(id!=="boss"&&!pc(id).dead&&pc(id).paralyzedUntil>s.clock)go("repeat",{id,...save(id,"wis")});
  go("end",{id});
  if(!bossAlive()){outcome="boss-defeated";break outer}
  if(!names.some(k=>active(s,k))){outcome=exits?"local-withdrawal":"incapacitated";break outer}
  if(id!=="boss"&&s.after&&s.boss.legendary)legendary();
  if(!names.some(k=>active(s,k))){outcome=exits?"local-withdrawal":"incapacitated";break outer}
 }
 return {outcome,rounds:s.round,deaths:names.filter(k=>pc(k).dead).length,standing:names.filter(k=>alive(s,k)).length,damage:s.log.filter(x=>x.type==="boss-damage").reduce((n,x)=>n+x.hp,0),moves,prowls,teleports,deployments,cutoffs,exits,objectHits,roars:s.boss.roars};
}
